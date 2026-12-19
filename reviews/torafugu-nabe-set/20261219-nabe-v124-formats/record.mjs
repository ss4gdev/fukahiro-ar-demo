import {spec,study} from './formats.mjs';
import {beginMetrics,finishMetrics} from './metrics.mjs';
import {finish as finishBase} from '../20261130-brush-ply-gzip-v062/ar-record.mjs';
export function finish(t,msg){finishMetrics(t,msg);return finishBase(t,msg);}
import {variant} from '../20261218-nabe-desk-b-122-124/variants.mjs';
import {reviewMetrics} from '../20261207-nabe-startup-070-072/review-metrics.mjs';
export * from '../20261130-brush-ply-gzip-v062/ar-record.mjs';
import {beginTrial as begin, updateRecord as update} from '../20261130-brush-ply-gzip-v062/ar-record.mjs';
import {sourceHash} from '../20261207-nabe-startup-070-072/asset.mjs';

export function beginTrial(t,mode) {
    begin(t,mode);
    t.log.review=reviewMetrics();
    const algorithm=document.body.dataset.algorithm;
    t.log.loadCondition=new URLSearchParams(location.search).get('load')||'warm';
    t.log.appTrial={study,trackingBaseline:'v124-C',feedbackFormat:'free-text-v1',algorithm,mode:'spread',base:'v120',changes:{orbitWood:variant(algorithm).orbitWood,nativeReturn:variant(algorithm).nativeReturn,lateWood:variant(algorithm).lateWood,restLight:variant(algorithm).restLight,swing:variant(algorithm).swing,framing:variant(algorithm).framing,rest:variant(algorithm).rest,angle:variant(algorithm).angle,settle:variant(algorithm).settle,continuity:variant(algorithm).continuity,steadyReturn:variant(algorithm).steadyReturn,heightStable:variant(algorithm).heightStable,depthStable:variant(algorithm).depthStable,startupChanges:variant(algorithm).startupSpeed?["b1"]:[],rimJitter:variant(algorithm).rimJitter,startupSpeed:variant(algorithm).startupSpeed,lowContact:variant(algorithm).lowContact,reversalScale:variant(algorithm).reversalScale,viewContact:variant(algorithm).viewContact,fastScale:variant(algorithm).fastScale,earlyButton:variant(algorithm).earlyButton,nativeMotionGuard:variant(algorithm).motionGuard,placedGrainReturn:variant(algorithm).grainReturn,independentScale:variant(algorithm).scale,parallelModel:variant(algorithm).scale||variant(algorithm).startupSpeed,sideContact:variant(algorithm).contact,subpixelRim:true,wideGrainLayout:true,pairedExposureScale:true,obliqueMetric:false,alignedGrain:true,contactReview:true,tangentRim:true,shortHorizontal:false,multiViewRecovery:true,contactHeightCorrection:true,jointScale:true,threeFramePlane:true,initialScale:true,startupGrain:true,placedDeskPhotos:true,wideDeskRecovery:true,planeSupportedLandmarks:true},packageBytes:spec.bytes,sourceSha256:sourceHash};
    beginMetrics(t);
    t.log.displayedModels=[];
    const remember=e=>t.log.displayedModels.push({model:e.detail.model,sha256:e.detail.hash,ms:Math.round(performance.now()-t.began)});
    document.addEventListener('dish-change', remember);
    t.cleanup.push(()=>document.removeEventListener('dish-change', remember));
}
export function updateRecord(id,values) {
    return update(id,values);
}
