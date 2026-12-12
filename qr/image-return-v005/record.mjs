import {newTrial as singleTrial, ObservationLog, dishes} from '../compare-v003/record.mjs';
import {modelHashes} from '../stability-v004/record.mjs';
export {ObservationLog, dishes, modelHashes};
export const series = ['inputs', 'updates', 'frames', 'marks'];
export const methods = {base:'基準　8th Wall', A:'A　画面全体で再探索', B:'B　傾きを補正して再探索', C:'C　両方の再探索'};
const stages = [
    ['still', 4, '正面で静止', 'QRの真上から鍋の中心を確認してください。'],
    ['cover-front', 7, '正面でQRを完全に隠す', 'カメラを保ち、紙でQR全体を覆ってください。'],
    ['return-front', 11, '正面でQRを戻す', '覆いを外した瞬間に「QRを戻した」を押してください。'],
    ['oblique', 15, '斜めから見る', 'QR全体が見える角度までゆっくり傾けてください。'],
    ['lateral', 20, '横へ約30 cm移動', 'QRを映したまま横へ動かしてください。'],
    ['settle', 23, '移動後に静止', 'その角度で鍋の中心と皿底を見てください。'],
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
export function newTrial(method,dish,device,width,load,retryOf) {
    const t=singleTrial(method,dish,device,width);
    return Object.assign(t,{schema:'fukahiro.qr.image-return/1',version:'20261212-qr-image-return-v005',build:'v005-'+method,
        baseline:'v003 / image',methodName:methods[method],stages,protocol:'front-and-oblique',retryOf:retryOf||null,
        load:{requested:load,observed:null},expectedModelSHA256:modelHashes[dish],loadedModelSHA256:null,
        milestones:{trackerReadyMs:null,modelReadyMs:null,firstDishDrawnMs:null}});
}
function returnEvents(trial,angle) {
    const cover='cover-'+angle,stage='return-'+angle;
    const cue=trial.marks.find(m=>m.kind==='cue' && m.stage===stage);
    const taps=trial.marks.filter(m=>m.kind==='user-qr-returned' && (m.stage===stage||m.stage===cover)).map(m=>m.atMs);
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
        return {atMs,visibleAtTap:preceding?preceding.updateId!==null:null,firstCueRenderMinusTapMs:cueRender==null?null:cueRender-atMs,
            nextRender:after(atMs)};
    });
    return {cueAtMs:cue?.atMs??null,manualAtMs:taps,hiddenDuringCover:hidden,fromCue,fromManual:tapResults};
}
export function summary(t) {
    return {everDisplayed:t.milestones.firstDishDrawnMs!==null,front:returnEvents(t,'front'),oblique:returnEvents(t,'oblique'),
        stages:stages.map(s=>{const all=t.frames.filter(f=>f.stage===s.key);return {stage:s.key,frames:all.length,visibleFrames:all.filter(f=>f.updateId!==null).length};})};
}
export function jsonFile(t) {
    const record={...t,summary:summary(t),definitions:{
        time:'performance.now() in ms. Manual taps, prompts, observed QR and completed render transitions are independent. Null means not observed.',
        geometry:'updates use camera metres and XYZW rotation. landmarksPx are CSS pixels: centre, left, right, top, bottom of nominal 25 cm plate.',
        rendering:'frames.updateId references the applied pose. dish-rendered is the first completed PlayCanvas draw of each visible interval. Captured pixels stay on the device.',
        input:'image-event is native target tracking. qr-read describes live decode. pose.source identifies the accepted native or decoded pose. A prior quadrilateral is only a search hint.'}};
    const filename=['fukahiro-qr',t.build,t.dish,t.startedAt.replace(/[:.]/g,'-'),t.id].join('-')+'.json';
    return new File([JSON.stringify(record)],filename,{type:'application/json'});
}
