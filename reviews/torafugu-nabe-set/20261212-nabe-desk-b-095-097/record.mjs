import {variant} from './variants.mjs';
import {reviewMetrics} from '../20261207-nabe-startup-070-072/review-metrics.mjs';
export * from '../20261130-brush-ply-gzip-v062/ar-record.mjs';
import {beginTrial as begin, updateRecord as update} from '../20261130-brush-ply-gzip-v062/ar-record.mjs';
import {sourceHash} from '../20261207-nabe-startup-070-072/asset.mjs';

export function beginTrial(t,mode) {
    begin(t,mode);
    t.log.review=reviewMetrics();
    const algorithm=document.body.dataset.algorithm;
    t.log.loadCondition=new URLSearchParams(location.search).get('load')||'warm';
    document.querySelector('#angle-result').value='';
    document.querySelector('#rim-stability').value='';
    document.querySelector('#reflected-light').value='';
    t.log.appTrial={study:'desk-b-095-097',algorithm,mode:'spread',base:'v094',changes:{viewContact:variant(algorithm).viewContact,fastScale:variant(algorithm).fastScale,earlyButton:variant(algorithm).earlyButton,nativeMotionGuard:variant(algorithm).motionGuard,placedGrainReturn:variant(algorithm).grainReturn,independentScale:variant(algorithm).scale,parallelModel:variant(algorithm).scale,sideContact:variant(algorithm).contact,subpixelRim:true,wideGrainLayout:true,pairedExposureScale:true,obliqueMetric:false,alignedGrain:true,contactReview:true,tangentRim:true,shortHorizontal:false,multiViewRecovery:true,contactHeightCorrection:true,jointScale:true,threeFramePlane:true,initialScale:true,startupGrain:true,placedDeskPhotos:true,wideDeskRecovery:true,planeSupportedLandmarks:true},packageBytes:6117242,sourceSha256:sourceHash};
    t.log.displayedModels=[];
    const remember=e=>t.log.displayedModels.push({model:e.detail.model,sha256:e.detail.hash,ms:Math.round(performance.now()-t.began)});
    document.addEventListener('dish-change', remember);
    t.cleanup.push(()=>document.removeEventListener('dish-change', remember));
    document.querySelector('#interrupted').checked=false;
}
export function updateRecord(id,values) {
    if (values.manual) values.manual.interrupted=values.manual.interrupted||document.querySelector('#interrupted').checked;
    return update(id,values);
}
