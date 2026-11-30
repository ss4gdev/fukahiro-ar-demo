export * from '../20261130-brush-ply-gzip-v062/ar-record.mjs';
import {beginTrial as begin, finish as end, savePlacement as placed, updateRecord as update}
    from '../20261130-brush-ply-gzip-v062/ar-record.mjs';
import {algorithms,conditions,study,packageBytes,sourceHash,reading,storeReading} from './comparison.mjs';

let last;
export function beginTrial(t,mode) {
    begin(t,mode);
    const id=document.body.dataset.algorithm;
    t.log.appTrial={study,algorithm:id,mode:algorithms[id].mode,changes:{jointScale:algorithms[id].scale,threeFramePlane:algorithms[id].plane},packageBytes,sourceSha256:sourceHash,
        permission:conditions(location.search).permission};
    document.querySelector('#interrupted').checked=false;
    last=t.log;
    storeReading(reading(last));
}
export function savePlacement(t) {
    placed(t);
    storeReading(reading(t.log));
}
export function finish(t,message) {
    end(t,message);
    last=t.log;
    storeReading(reading(t.log));
}
export function updateRecord(id,values) {
    if (last?.id===id && values.manual) {
        values.manual.interrupted=document.querySelector('#interrupted').checked;
        last.manual=values.manual;
        storeReading(reading(last));
    }
    return update(id,values);
}
