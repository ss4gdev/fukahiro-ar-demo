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
    t.log.appTrial={study:'desk-b-128-130',feedbackFormat:'free-text-v1',algorithm,mode:'spread',base:'v126',changes:{lowReturn:variant(algorithm).lowReturn,grainSteady:variant(algorithm).grainSteady,returnSteady:variant(algorithm).returnSteady,returnGuard:variant(algorithm).returnGuard,orbitWood:variant(algorithm).orbitWood,nativeReturn:variant(algorithm).nativeReturn,lateWood:variant(algorithm).lateWood,restLight:variant(algorithm).restLight,swing:variant(algorithm).swing,framing:variant(algorithm).framing,rest:variant(algorithm).rest,angle:variant(algorithm).angle,settle:variant(algorithm).settle,continuity:variant(algorithm).continuity,steadyReturn:variant(algorithm).steadyReturn,heightStable:variant(algorithm).heightStable,depthStable:variant(algorithm).depthStable,startupChanges:variant(algorithm).startupSpeed?["b1"]:[],rimJitter:variant(algorithm).rimJitter,startupSpeed:variant(algorithm).startupSpeed,lowContact:variant(algorithm).lowContact,reversalScale:variant(algorithm).reversalScale,viewContact:variant(algorithm).viewContact,fastScale:variant(algorithm).fastScale,earlyButton:variant(algorithm).earlyButton,nativeMotionGuard:variant(algorithm).motionGuard,placedGrainReturn:variant(algorithm).grainReturn,independentScale:variant(algorithm).scale,parallelModel:variant(algorithm).scale||variant(algorithm).startupSpeed,sideContact:variant(algorithm).contact,subpixelRim:true,wideGrainLayout:true,pairedExposureScale:true,obliqueMetric:false,alignedGrain:true,contactReview:true,tangentRim:true,shortHorizontal:false,multiViewRecovery:true,contactHeightCorrection:true,jointScale:true,threeFramePlane:true,initialScale:true,startupGrain:true,placedDeskPhotos:true,wideDeskRecovery:true,planeSupportedLandmarks:true},packageBytes:6117242,sourceSha256:sourceHash};
    t.log.displayedModels=[];
    const remember=e=>t.log.displayedModels.push({model:e.detail.model,sha256:e.detail.hash,ms:Math.round(performance.now()-t.began)});
    document.addEventListener('dish-change', remember);
    t.cleanup.push(()=>document.removeEventListener('dish-change', remember));
}
export function updateRecord(id,values) {
    return update(id,values);
}
