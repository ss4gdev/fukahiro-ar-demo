import {newTrial as singleTrial, ObservationLog, dishes} from '../compare-v003/record.mjs';
import {modelHashes} from '../stability-v004/record.mjs';
export {ObservationLog, dishes, modelHashes};
export const series = ['inputs', 'updates', 'frames', 'marks'];
export const methods = {base:'基準　v006-C', A:'A　隠した後の復帰', B:'B　静止中の震えを抑える', C:'C　復帰と震えの両方'};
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
export function stageAt(ms) {
    const st=stages.find(s=>ms>=s.start*1000 && ms<s.end*1000);
    return st && {...st,remaining:Math.ceil(st.end-ms/1000)};
}
export function mark(trial,kind,extra={}) {
    const atMs=performance.now();
    const stage=trial.measureStartedMs===null?null:stageAt(atMs-trial.measureStartedMs)?.key??null;
    trial.marks.push({kind,atMs,stage,...extra});
}
export function newTrial(method,dish,device,width,load,retryOf,angles='20/20') {
    const t=singleTrial(method,dish,device,width);
    const [movement,obliqueReturn]=angles.split('/').map(Number);
    const guide=stages.map(s=>{
        if(s.key==='oblique')return {...s,prompt:'紙全体を映したまま、机面から約'+movement+'度まで傾けてください。'};
        if(s.key==='cover-oblique'&&movement!==obliqueReturn)return {...s,prompt:'QR全体を覆い、覆ったまま机面から約'+obliqueReturn+'度まで下げてください。'};
        return s;
    });
    return Object.assign(t,{schema:'fukahiro.qr.recovery/1',version:'20261215-qr-recovery-v007',build:'v007-'+method,
        baseline:'v006-C / 8th Wall and QR recovery',methodName:methods[method],stages:guide,protocol:'front-and-oblique',
        features:{revision:2,frameNumber:method==='A'||method==='C',damping:method==='B'||method==='C'},
        guideAnglesDeg:{movement,obliqueReturn},retryOf:retryOf||null,
        load:{requested:load,observed:null},expectedModelSHA256:modelHashes[dish],loadedModelSHA256:null,
        milestones:{trackerReadyMs:null,modelReadyMs:null,firstDishDrawnMs:null}});
}
function returnEvents(trial,angle) {
    const cover='cover-'+angle,stage='return-'+angle;
    const cue=trial.marks.find(m=>m.kind==='cue' && m.stage===stage);
    const taps=trial.marks.filter(m=>m.kind==='user-qr-returned' && m.returnAngle===angle).map(m=>m.atMs);
    const hidden=trial.frames.some(f=>f.stage===cover && f.updateId===null);
    const end=(trial.measureStartedMs??0)+stages.find(s=>s.key===stage).end*1000+1;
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
        const until=angle==='front'?(trial.measureStartedMs??0)+20000:(trial.endedMs??Infinity);
        const previousDraw=trial.marks.findLast(m=>m.kind==='dish-rendered' && m.atMs<=atMs);
        const nextDraw=trial.marks.find(m=>m.kind==='dish-rendered' && m.atMs>=atMs && m.atMs<until);
        const source=nextDraw?trial.updates[nextDraw.updateId-1]:null;
        const manualRecovery=visibleAtTap===false&&nextDraw?{drawAtMs:nextDraw.atMs,delayMs:nextDraw.atMs-atMs,
            poseAtMs:source?.atMs??null,source:source?trial.inputs[source.eventId-1]?.source:null}:null;
        return {atMs,visibleAtTap,firstCueRenderMinusTapMs:cueRender==null?null:cueRender-atMs,
            visibleSinceMs:visibleAtTap?previousDraw?.atMs??null:null,manualRecovery,nextRender:after(atMs)};
    });
    return {cueAtMs:cue?.atMs??null,manualAtMs:taps,hiddenDuringCover:hidden,fromCue,fromManual:tapResults};
}
export function summary(t) {
    return {everDisplayed:t.milestones.firstDishDrawnMs!==null,front:returnEvents(t,'front'),oblique:returnEvents(t,'oblique'),
        stages:stages.map(s=>{const all=t.frames.filter(f=>f.stage===s.key);return {stage:s.key,frames:all.length,visibleFrames:all.filter(f=>f.updateId!==null).length};})};
}
export function jsonFile(t) {
    const record={...t,summary:summary(t),definitions:{
        time:'Document performance timeline in ms. cameraFrame.atMs is the observed video presentation time, readStartedAtMs is the pixel read start, and pose.atMs is acceptance. xrVideoTime and cameraFrame.mediaTime are media seconds. Manual taps, cues and completed renders are independent. Null means not observed.',
        geometry:'updates use camera metres and XYZW rotation. landmarksPx are CSS pixels: centre, left, right, top, bottom of nominal 25 cm plate.',
        rendering:'frames.updateId references the applied pose. dish-rendered is the first completed PlayCanvas draw of each visible interval. Captured pixels stay on the device.',
        input:'camera-frame records video callbacks. scan-sent and scan-skipped give the frame ID, clock, source and any exclusion reason. image-event is native tracking. qr-read and pattern-read describe current-frame URL or print agreement. A prior quadrilateral is only a search hint.',
        filtering:'pose.rawPose is the input in camera coordinates. filter.weight gives the applied fraction of the new pose for centre, depth and rotation, or 1 for a direct update. updates holds the displayed result.'}};
    const filename=['fukahiro-qr',t.build,t.dish,t.startedAt.replace(/[:.]/g,'-'),t.id].join('-')+'.json';
    return new File([JSON.stringify(record)],filename,{type:'application/json'});
}
