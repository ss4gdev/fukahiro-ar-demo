import {newTrial as singleTrial, ObservationLog, dishes} from '../compare-v003/record.mjs';
import {modelHashes} from '../stability-v004/record.mjs';
export {ObservationLog, dishes, modelHashes};
export const series = ['inputs', 'updates', 'frames', 'marks'];
export const methods = {base:'基準 v010-C', A:'A 低角度の復帰', B:'B 急移動の追従', C:'C 両方'};
const stages = [
    ['still', 4, '正面で静止', 'QRの真上から料理の中心を確認してください。'],
    ['cover-front', 7, '正面でQRを完全に隠す', 'カメラを保ち、紙でQR全体を覆ってください。'],
    ['return-front', 11, '正面でQRを戻す', '覆いを外した瞬間に「QRを戻した」を押してください。'],
    ['oblique', 15, '斜めから見る', '紙全体を映したまま、机面から約20度まで傾けてください。'],
    ['lateral', 20, '横へ約30 cm移動', '低い角度を保ち、QRを映したまま横へ約30 cm動いてください。'],
    ['settle', 23, '移動後に静止', 'その角度で料理の中心と皿底を見てください。'],
    ['cover-oblique', 26, '斜めでQRを完全に隠す', '角度を保ち、紙でQR全体を覆ってください。'],
    ['return-oblique', 32, '斜めでQRを戻す', '同じ角度で覆いを外し、「QRを戻した」を押してください。']
].map(([key,end,label,prompt],i,all)=>({key,start:i?all[i-1][1]:0,end,label,prompt}));
export function stageAt(ms,trial) {
    const st=(trial?.stages??stages).find(s=>ms>=s.start*1000 && ms<s.end*1000);
    return st && {...st,remaining:Math.ceil(st.end-ms/1000)};
}
// Only guide timing changes. Camera and detection never see the user's tap.
export function setGuideWindow(trial,key,endMs,phase) {
    const ix=trial.stages.findIndex(x=>x.key===key);
    const slot=trial.stages[ix],end=(endMs-trial.measureStartedMs)/1000;
    if (!/^(cover|return)-(front|oblique)$/.test(key)||!slot||end<slot.start) throw Error('invalid guide boundary');
    const delta=end-slot.end;
    slot.end=end;slot.phase=phase;
    for(const step of trial.stages.slice(ix+1)){step.start+=delta;step.end+=delta;}
}
// Keep the synthetic 32 s course unchanged. Separate the hand movement
// back to overhead from the stationary baseline in the manual run.
export function prepareManual(trial) {
    if(trial.firstView!=='low')return;
    const i=trial.stages.findIndex(s=>s.key==='oblique'),start=trial.stages[i].start;
    for(const s of trial.stages.slice(i)){s.start+=6;s.end+=6;}
    trial.stages[i].label='低い角度まで傾ける';
    trial.stages[i].prompt='QR全体を映し、約'+trial.guideAnglesDeg.movement+'度まで下げます。';
    trial.stages.splice(i,0,
        {key:'to-front',start,end:start+3,label:'真上に移動',prompt:'QR全体を映しながら真上へ移動します。'},
        {key:'hold-front',start:start+3,end:start+6,label:'真上で3秒静止',prompt:'まだ傾けず、料理の向きと揺れを見てください。'});
}
export function mark(trial,kind,extra={}) {
    const atMs=performance.now();
    const stage=trial.measureStartedMs===null?null:trial.enduranceMinutes?'endurance':stageAt(atMs-trial.measureStartedMs,trial)?.key??null;
    trial.marks.push({kind,atMs,stage,...extra});
}
export function newTrial(method,dish,device,width,load,retryOf,angles='20/20',protocol='normal',distanceCm=null) {
    const t=singleTrial(method,dish,device,width);
    const [movement,obliqueReturn]=angles.split('/').map(Number);
    const guide=stages.map(s=>{
        if(protocol!=='normal'){
            if(s.key==='still')return {...s,label:'低い角度で静止',prompt:'机面から約'+movement+'度。QR全体が映るように保ちます。'};
            if(s.key==='cover-front')return {...s,label:'低い角度でQRを完全に隠す',prompt:'角度を保ったまま、QRを覆います。'};
            if(s.key==='return-front')return {...s,label:'その角度でQRを戻す',prompt:'覆いを外してすぐに「QRを戻した」を押します。'};
            if(s.key==='oblique')return {...s,label:'真上からもう一度傾ける',prompt:'一度真上から映し、QRを見ながら約'+movement+'度まで下げます。'};
            if(s.key==='lateral')return {...s,label:'左右に速く3往復',prompt:'QR全体を映し、左右30 cmを片道約0.4秒で3往復してください。'};
            if(protocol==='out'&&s.key==='cover-oblique')return {...s,label:'QRを画角外へ',prompt:'横を向き、QRを完全に画面の外に出します。'};
            if(protocol==='out'&&s.key==='return-oblique')return {...s,label:'QRを画面に戻す',prompt:'QR全体が入ったら「QRを戻した」を押します。'};
        }
        if(s.key==='oblique')return {...s,prompt:'紙全体を映したまま、机面から約'+movement+'度まで傾けてください。'};
        if(s.key==='cover-oblique'&&movement!==obliqueReturn)return {...s,prompt:'QR全体を覆い、覆ったまま机面から約'+obliqueReturn+'度まで下げてください。'};
        return {...s};
    });
    return Object.assign(t,{schema:'fukahiro.qr.recovery/1',version:'20261218-qr-follow-v011',build:'v011-'+method,
        baseline:'v010-C',methodName:methods[method],stages:guide,protocol,guideDistanceCm:distanceCm,firstView:protocol==='normal'?'front':'low',
        features:{revision:1,frameNumber:true,damping:true,shallow:true,motion:true,orientationGuard:true,lowVisibility:true,reacquire:true,continuity:true,
            zeroRegion:method==='A'||method==='C',motionSeed:method==='B'||method==='C'},
        guideAnglesDeg:{movement,obliqueReturn},retryOf:retryOf||null,
        load:{requested:load,observed:null},expectedModelSHA256:modelHashes[dish],loadedModelSHA256:null,
        milestones:{trackerReadyMs:null,modelReadyMs:null,firstDishDrawnMs:null}});
}
function returnEvents(trial,angle) {
    const cover='cover-'+angle,stage='return-'+angle;
    const cue=trial.marks.find(m=>m.kind==='cue' && m.stage===stage);
    const coveredAtMs=trial.marks.find(m=>m.kind==='user-qr-covered'&&m.stage===cover)?.atMs??null;
    const firstHiddenAfterCoverMs=coveredAtMs==null?null:trial.frames.find(f=>f.stage===cover&&f.atMs>=coveredAtMs&&f.updateId===null)?.postMs??null;
    const taps=trial.marks.filter(m=>m.kind==='user-qr-returned' && m.returnAngle===angle).map(m=>m.atMs);
    const hidden=trial.frames.some(f=>f.stage===cover && f.updateId===null);
    const end=(trial.measureStartedMs??0)+trial.stages.find(s=>s.key===stage).end*1000+1;
    function after(atMs) {
        if(atMs==null || !hidden)return null;
        const inWindow=e=>e.atMs>=atMs && e.atMs<end;
        const found=trial.inputs.find(e=>inWindow(e) && (e.kind==='redetected'||e.kind==='detected'));
        const rendered=trial.marks.find(e=>inWindow(e) && e.kind==='dish-rendered' && e.stage===stage);
        const update=rendered && trial.updates[rendered.updateId-1];
        return {targetAtMs:found?.atMs??null,firstRenderedAtMs:rendered?.atMs??null,delayMs:rendered?rendered.atMs-atMs:null,
            firstPoseAtMs:update?.atMs??null,source:update?trial.inputs[update.eventId-1]?.source:null};
    }
    const fromCue=after(cue?.atMs);
    const tapResults=taps.map(atMs=>{
        const preceding=trial.frames.findLast(f=>f.atMs<=atMs);
        const cueRender=fromCue?.firstRenderedAtMs;
        const visibleAtTap=preceding?preceding.updateId!==null:null;
        const until=Math.min(end,trial.endedMs??Infinity);
        const previousDraw=trial.marks.findLast(m=>m.kind==='dish-rendered' && m.atMs<=atMs);
        const nextDraw=trial.marks.find(m=>m.kind==='dish-rendered' && m.atMs>=atMs && m.atMs<until);
        const source=nextDraw?trial.updates[nextDraw.updateId-1]:null;
        const manualRecovery=visibleAtTap===false&&nextDraw?{drawAtMs:nextDraw.atMs,delayMs:nextDraw.atMs-atMs,
            poseAtMs:source?.atMs??null,source:source?trial.inputs[source.eventId-1]?.source:null}:null;
        const origin=source?trial.inputs[source.eventId-1]:null;
        const taken=origin?.sampledAtMs??origin?.atMs??null;
        const newImage=taken===null?null:taken>=atMs;
        const repeatedLoss=nextDraw&&trial.marks.find(m=>m.kind==='display-hidden'&&m.atMs>=nextDraw.atMs&&m.atMs<until);
        // The first render after a tap can use an image taken just before it.
        // Keep both events, without treating a repeated pose as a new sample.
        let freshDraw=null;
        for(const f of trial.frames){
            if(f.postMs==null||f.postMs<atMs||f.postMs>=until||f.updateId==null)continue;
            const u=trial.updates[f.updateId-1],event=trial.inputs[u?.eventId-1];
            const capture=event?.sampledAtMs??event?.cameraFrame?.atMs;
            if(!Number.isFinite(capture)||capture<atMs||capture>f.postMs)continue;
            const gone=trial.marks.find(m=>m.kind==='display-hidden'&&m.atMs>=f.postMs&&m.atMs<until);
            const span=(gone?.atMs??until)-f.postMs;
            freshDraw={sampledAtMs:capture,poseAtMs:u.atMs,drawAtMs:f.postMs,delayMs:f.postMs-atMs,updateId:f.updateId,
                source:event.source,kept3s:span>=3000?true:gone?false:null,hiddenAgainMs:gone?.atMs??null};
            break;
        }
        const observedMs=nextDraw?Math.min(until,repeatedLoss?.atMs??Infinity)-nextDraw.atMs:null;
        const kept3s=observedMs==null?null:observedMs>=3000?true:repeatedLoss?false:null;
        const evidence=cue==null||atMs<cue.atMs||atMs>=until?'outside-window':visibleAtTap===null?'no-frame-at-tap':visibleAtTap?'already-visible':
            !nextDraw?'not-redrawn':!newImage?'no-new-pose-after-tap':nextDraw.atMs-atMs>1000?'late':
            kept3s===false?'interrupted':kept3s==null?'short-observation':'redrawn';
        return {atMs,visibleAtTap,freshDraw,observedMs,kept3s,observedInputAtMs:taken,newImage,evidence,hiddenAgainMs:repeatedLoss?.atMs??null,
            firstCueRenderMinusTapMs:cueRender==null?null:cueRender-atMs,
            visibleSinceMs:visibleAtTap?previousDraw?.atMs??null:null,manualRecovery:evidence==='outside-window'?null:manualRecovery,nextRender:after(atMs)};
    });
    const shownBeforeCover=trial.frames.some(f=>f.stage===(angle==='front'?'still':'settle')&&f.updateId!==null);
    const response=trial.marks.filter(m=>m.stage===stage&&['display-hidden','dish-rendered'].includes(m.kind));
    return {coveredAtMs,firstHiddenAfterCoverMs,cueAtMs:cue?.atMs??null,manualAtMs:taps,shownBeforeCover,hiddenDuringCover:hidden,
        view:angle==='front'?trial.firstView:'low',action:angle!=='front'&&trial.protocol==='out'?'outside':'cover',
        events:response,fromCue,fromManual:tapResults};
}
export function summary(t) {
    return {everDisplayed:t.milestones.firstDishDrawnMs!==null,front:returnEvents(t,'front'),oblique:returnEvents(t,'oblique'),
        stages:t.stages.map(s=>{const all=t.frames.filter(f=>f.stage===s.key);return {stage:s.key,frames:all.length,visibleFrames:all.filter(f=>f.updateId!==null).length};})};
}
export function jsonFile(t) {
    const record={...t,summary:summary(t),definitions:{
        time:'Document performance timeline in ms. cameraFrame.atMs is the observed video presentation time, readStartedAtMs is the pixel read start, and pose.atMs is acceptance. xrVideoTime and cameraFrame.mediaTime are media seconds. Manual taps, cues and completed renders are independent. Null means not observed.',
        geometry:'updates use camera metres and XYZW rotation. landmarksPx are CSS pixels: centre, left, right, top, bottom of nominal 25 cm plate.',
        timing:'manual: cover tap, hold 3 seconds, return cue, return tap, then observe for 5 seconds. Each tap waits up to 45 seconds. auto: original 32s. freshDraw requires a recorded capture at or after the tap. kept3s reports visibility only, not pose freshness or correct location.',
        recovery:'front is slot one, oblique is slot two. See actual view and action. Guide angles and distance are instructions. notes.actualDistanceCm is self-reported, never inferred. A tap is an approximate reference only. Missing taps do not prove recovery time.',
        rendering:'frames.updateId references the applied pose. dish-rendered is the first completed PlayCanvas draw of each visible interval. Captured pixels stay on the device.',
        input:'camera-frame records video callbacks. scan-sent and scan-skipped give the frame ID, clock, source and any exclusion reason. image-event is native tracking. qr-read and pattern-read describe current-frame URL or print agreement. A prior quadrilateral is only a search hint.',
        filtering:'pose.rawPose is the input in camera coordinates. filter.weight gives the applied fraction of the new pose for centre, depth and rotation, or 1 for a direct update. updates holds the displayed result.'}};
    const filename=['fukahiro-qr',t.build,t.dish,t.startedAt.replace(/[:.]/g,'-'),t.id].join('-')+'.json';
    return new File([JSON.stringify(record)],filename,{type:'application/json'});
}
