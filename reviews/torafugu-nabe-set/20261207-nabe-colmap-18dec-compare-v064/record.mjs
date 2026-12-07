export * from '../20261130-brush-ply-gzip-v062/ar-record.mjs';
import {beginTrial as begin, updateRecord as update} from '../20261130-brush-ply-gzip-v062/ar-record.mjs';
import {sourceHash} from './asset.mjs';

export function beginTrial(t,mode) {
    begin(t,mode);
    t.log.appTrial={study:'colmap-18dec-compare',algorithm:'v064',mode:'spread',changes:{jointScale:true,threeFramePlane:true},packageBytes:6117242,sourceSha256:sourceHash};
    t.log.displayedModels=[];
    const remember=e=>t.log.displayedModels.push({model:e.detail.model,sha256:e.detail.hash,ms:Math.round(performance.now()-t.began)});
    document.addEventListener('dish-change', remember);
    t.cleanup.push(()=>document.removeEventListener('dish-change', remember));
    document.querySelector('#interrupted').checked=false;
}
export function updateRecord(id,values) {
    if (values.manual) values.manual.interrupted=document.querySelector('#interrupted').checked;
    return update(id,values);
}
