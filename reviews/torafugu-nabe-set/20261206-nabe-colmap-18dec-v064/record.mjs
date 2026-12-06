export * from '../20261130-brush-ply-gzip-v062/ar-record.mjs';
import {beginTrial as begin, updateRecord as update} from '../20261130-brush-ply-gzip-v062/ar-record.mjs';
import {sourceHash} from './asset.mjs';

export function beginTrial(t,mode) {
    begin(t,mode);
    t.log.appTrial={study:'colmap-18dec',algorithm:'v064',mode:'spread',changes:{jointScale:true,threeFramePlane:true},packageBytes:6117243,sourceSha256:sourceHash};
    document.querySelector('#interrupted').checked=false;
}
export function updateRecord(id,values) {
    if (values.manual) values.manual.interrupted=document.querySelector('#interrupted').checked;
    return update(id,values);
}
