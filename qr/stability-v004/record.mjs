import {newTrial as originalTrial, summary, stageAt, mark, ObservationLog, dishes} from '../compare-v003/record.mjs';
import {variants} from './comparison.mjs';
export {summary,stageAt,mark,ObservationLog,dishes};
export const series=['inputs','updates','frames','marks'];
export const methods=Object.fromEntries(Object.entries(variants).map(([key,row])=>[key,row.label]));
export const modelHashes={nabe:'b71245ab113f990b14effc9d569e983d2861bc9ac207e2a89d55a5c46337ecd9',
    tessa:'1d7a2a0c1e6103857d30d0e158179b20a78864d21836a72a929ef8e417fcf69d'};
export function newTrial(method,dish,device,measured,load,protocol,retryOf) {
    const t=originalTrial(method,dish,device,measured);
    return Object.assign(t,{schema:'fukahiro.qr.stability/1',version:'20261212-qr-stability-v004',build:'v004-'+method,
        methodName:methods[method],baseline:'v002.1 / auto',load:{requested:load,observed:null},
        protocol,retryOf:retryOf||null,expectedModelSHA256:modelHashes[dish],loadedModelSHA256:null,
        milestones:{cameraPermissionTapMs:null,cameraStreamResolvedMs:null,trackerReadyMs:null,modelReadyMs:null,
            firstDishDrawnMs:null,placeButtonVisibleMs:null,placeButtonEnabledMs:null}});
}
export function jsonFile(trial) {
    const original=summary(trial);
    const firstPose=trial.inputs.find(e=>e.kind==='pose');
    const report={...trial,summary:{...original,completedWithDisplay:trial.status==='completed'&&trial.milestones.firstDishDrawnMs!==null,
        firstAcceptedPoseMs:firstPose?.atMs??null,lastRejection:trial.inputs.findLast(e=>e.kind==='rejected')?.reason??null},
        definitions:{clock:'performance.now() ms. Null means not observed. cameraStreamResolvedMs is getUserMedia resolution; the native Safari permission tap is unavailable.',
            placeButton:'Not applicable: placement follows the printed QR automatically. firstDishDrawnMs is the first completed PlayCanvas render with the loaded dish and a valid pose.',
            inputs:'observationId identifies a legacy/raw observation; accepted pose inputs link it via inputId. frames.updateId links the exact pose passed to the renderer.',
            landmarks:'CSS px from top left; nominal 25 cm plate on QR plane, centre, left, right, top, bottom. Position metres, camera -Z forward. Manual observations are separate.',
            recovery:'Cue and manual QR-return timestamps are independent. Inspect display-hidden/resumed and detector rejections. The stress protocol removes the QR from view during the covered stage.'}};
    const name='fukahiro-qr-'+trial.build+'-'+trial.dish+'-'+trial.startedAt.replace(/[:.]/g,'-')+'-'+trial.id+'.json';
    return new File([JSON.stringify(report)],name,{type:'application/json'});
}
