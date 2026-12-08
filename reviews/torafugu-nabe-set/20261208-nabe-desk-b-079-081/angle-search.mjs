import {searchSteps as standard} from '../20261208-nabe-desk-b-076-078/desk-search.mjs';
import {photoPose} from '../20261208-nabe-iphone-grain-anchor-v073/photo-pose.mjs';
import {rectify,viewTransform,currentPixel,hasSupport} from './angle-image.mjs';

export function* searchSteps(job){
    if(!job.relative)return yield* standard(job);
    const transform=viewTransform(job.relative,job.k);
    const rotated=yield* standard({...job,frame:rectify(job.frame,transform),basis:job.referenceBasis});
    const hits=(rotated.hits||[]).filter(h=>hasSupport(transform,h.u,h.v,42,job.frame.w,job.frame.h))
        .map(h=>({...h,...currentPixel(transform,h.u,h.v)}));
    const fit=hits.length>=10?photoPose(hits,job.k,job.width,job.height):null;
    if(fit?.count>=10){
        const span=key=>Math.max(...hits.map(h=>h[key]))-Math.min(...hits.map(h=>h[key]));
        return {reason:'angle-fit',hits,fit,summary:{...rotated.summary,points:hits.length,sectors:new Set(hits.map(h=>h.sector)).size,
            spanX:span('u')/job.width,spanY:span('v')/job.height,inliers:fit.count,residualPx:fit.medianErrorPx,angle:'fit'}};
    }
    // Some textured references still match the original orientation better.
    yield;
    const raw=yield* standard(job);
    raw.summary.angle=hits.length<10?'few-supported-points':'geometry';return raw;
}
