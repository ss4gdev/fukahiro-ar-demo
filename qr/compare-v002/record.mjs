import {modes} from './poses.mjs';

export const version = '20261211-qr-compare-v002';
export const stages = [
    {key:'still', seconds:10, label:'正面で静止', prompt:'QRの四隅を映し、iPhoneを止めます。'},
    {key:'oblique', seconds:5, label:'斜めから見る', prompt:'皿底が見える角度まで、ゆっくり傾けます。'},
    {key:'lateral', seconds:5, label:'横に約30 cm移動', prompt:'QRを映したまま、横へ移動します。'},
    {key:'settle', seconds:4, label:'移動後に静止', prompt:'その位置でiPhoneを止めます。'},
    {key:'covered', seconds:3, label:'QRを隠す', prompt:'紙の黒い部分を完全に覆います。'},
    {key:'recovery', seconds:5, label:'QRを再び映す', prompt:'覆いを外し、復帰した皿の中心を見ます。'}
];
export const durationMs = stages.reduce((sum,s)=>sum+s.seconds*1000,0);
export function stageAt(elapsedMs) {
    let start=0;
    for (const s of stages) {
        const end=start+s.seconds*1000;
        if (elapsedMs<end) return {...s, remaining:Math.ceil((end-elapsedMs)/1000)};
        start=end;
    }
    return null;
}

export const series = ['inputs','updates','frames','marks'];
export function newTrial(metadata, comparison, preview) {
    const startedMs=performance.now();
    const trial={schema:'fukahiro.qr.pose-comparison/1',version,baseline:'20261210-qr-two-dishes-v001@b18e315',
        id:crypto.randomUUID(), startedAt:new Date().toISOString(), timeOriginUnixMs:performance.timeOrigin,
        startedMs, endedMs:null, status:'recording', ...metadata, notes:{}, stages,
        inputs:[],updates:[],frames:[],marks:[{kind:'start',atMs:startedMs,preview}]};
    // A trial can begin after acquisition. Keep the inputs of the visible poses.
    const seeds=new Map();
    for(const e of [comparison.lastCorner,comparison.confirmed,comparison.urlSeen]) if(e) seeds.set(e.id,e);
    for(const mode of modes) {
        const lane=comparison.lanes[mode];
        if (!lane.pose) continue;
        for(const e of [lane.input,lane.confirmation,lane.urlCheck]) if(e) seeds.set(e.id,e);
        trial.updates.push(lane.pose);
    }
    trial.inputs=[...seeds.values()].sort((a,b)=>a.id-b.id);
    return trial;
}

export function captureFrame(trial, comparison, now, sdkFrame, preview, outlines, width, height) {
    const stage=stageAt(now-trial.startedMs);
    if (!stage) return false;
    const last=trial.frames.at(-1);
    trial.frames.push({frame:trial.frames.length+1, atMs:now, intervalMs:last ? now-last.atMs : null,
        stage:stage.key, sdkFrame, preview, outlines, viewPx:[width,height],
        referenceInputId:comparison.lastCorner?.id ?? null,
        modes:Object.fromEntries(modes.map(key=>[key,comparison.lanes[key].pose?.id ?? null]))});
    return true;
}

function percentile(values, q) {
    if (!values.length) return null;
    const sorted=[...values].sort((a,b)=>a-b);
    return sorted[Math.min(sorted.length-1,Math.floor(q*(sorted.length-1)))];
}
function spread(residuals) {
    if (residuals.length<2) return null;
    const mx=percentile(residuals.map(p=>p[0]),0.5), my=percentile(residuals.map(p=>p[1]),0.5);
    return percentile(residuals.map(p=>Math.hypot(p[0]-mx,p[1]-my)),0.95);
}
function modeSummary(frames, mode, inputs, updates, start) {
    const residuals=Array.from({length:5},()=>[]);
    const errors=[], switchAngles=[];
    let visible=0, firstVisible=null, firstHidden=null, losses=0, reacquisitions=0;
    let previous=null, lastUpdate=null;
    for (const f of frames) {
        const pose=updates.get(f.modes[mode]);
        if (pose) {visible++; firstVisible ??= f.atMs-start;}
        else firstHidden ??= f.atMs-start;
        if (previous===true && !pose) losses++;
        if (previous===false && pose) reacquisitions++;
        previous=Boolean(pose);
        if (!pose) continue;
        if (pose.id!==lastUpdate && pose.switchedAngleDeg!==null) switchAngles.push(pose.switchedAngleDeg);
        lastUpdate=pose.id;
        const ref=inputs.get(f.referenceInputId);
        if (!ref?.referencePx || f.atMs-ref.sampledAtMs>200 ||
            ref.viewPx[0]!==f.viewPx[0] || ref.viewPx[1]!==f.viewPx[1] ||
            pose.projection.width!==f.viewPx[0] || pose.projection.height!==f.viewPx[1]) continue;
        for(let i=0;i<5;i++) {
            const p=pose.landmarksPx[i], r=ref.referencePx[i];
            if (!p || !r) continue;
            const delta=[p[0]-r[0],p[1]-r[1]];
            residuals[i].push(delta);
            if(i===0) errors.push(Math.hypot(...delta));
        }
    }
    return {visibleFrames:visible,frames:frames.length,firstVisibleAfterCueMs:firstVisible,firstHiddenAfterCueMs:firstHidden,
        lossesWithinStage:losses,reacquisitionsWithinStage:reacquisitions,
        referenceFrames:errors.length,centerErrorP95Px:percentile(errors,0.95),
        jitterP95Px:residuals.map(spread),observedSwitches:switchAngles.length,
        largestDisplayedSwitchDeg:switchAngles.length ? Math.max(...switchAngles) : null};
}
export function summarize(trial) {
    const inputs=new Map(trial.inputs.map(e=>[e.id,e])), updates=new Map(trial.updates.map(u=>[u.id,u]));
    let start=trial.startedMs;
    return stages.map(s=>{
        const frames=trial.frames.filter(f=>f.stage===s.key);
        const result={stage:s.key,frames:frames.length,renderIntervalP95Ms:percentile(frames.map(f=>f.intervalMs).filter(Number.isFinite),0.95),
            modes:Object.fromEntries(modes.map(m=>[m,modeSummary(frames,m,inputs,updates,start)]))};
        start+=s.seconds*1000;
        return result;
    });
}

export function jsonFile(trial) {
    const report={...trial,summary:summarize(trial),definitions:{
        clock:'atMs and sampledAtMs are performance.now() milliseconds on one page clock. A seed can precede startedMs.',
        frames:'One PlayCanvas prerender callback for all three modes. modes references update IDs. null means hidden. preview identifies the rendered 3D model.',
        modes:'auto follows v001 selection, smoothing, center gate and expiry. sdk uses only native poses, a fresh decoded target URL and independent smoothing, with no corner-pose center gate. corners uses only accepted squarePose results and independent smoothing. All use the one auto-scheduled QR reader.',
        inputs:'One SDK instance and one videoCanvas. sdkFrame is the last delivered SDK FRAME callback, not a sensor frame ID. SDK exposure timestamps are unavailable. Corner sampleId, sampledAtMs, decodeMs and atMs identify the sampled image and delivery.',
        units:'Metres, camera GL axes, rotation quaternion [x,y,z,w]. Screen coordinates are CSS pixels from the top left.',
        landmarks:'QR center and four nominal 25 cm plate rim points [center,left,right,top,bottom] on the printed plane. referencePx is a homography from detected QR corners, not an independent ruler measurement.',
        jitter:'Per stage, p95 length of landmark residual about its componentwise median relative to the latest decoded QR. Reference max age 200 ms, matching viewport. At least two comparable frames needed. Missing observations are null.',
        stages:'Times describe on-screen motion cues. Actual physical movement, contact and ruler width are user observations. Partial trials retain only acquired data.'
    }};
    const filename='fukahiro-qr-v002-'+trial.dish+'-'+trial.startedAt.replace(/[:.]/g,'-')+'-'+trial.id.slice(0,8)+'.json';
    const json=JSON.stringify(report,(_k,v)=>typeof v==='number' && Math.abs(v)<1e8 ? Math.round(v*1e6)/1e6 : v);
    return new File([json],filename,{type:'application/json'});
}
