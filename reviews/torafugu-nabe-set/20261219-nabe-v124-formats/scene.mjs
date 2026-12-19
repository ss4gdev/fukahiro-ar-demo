import {pc,createScene as createBaseScene,referenceMode} from '../20261211-nabe-desk-b-086-088/ar-model.mjs';
import {format} from './formats.mjs';
export {pc,referenceMode};

export function createScene(canvas) {
    const scene=createBaseScene(canvas);
    const frames={count:0,first:null,last:null,longestGapMs:null};
    // Count only PlayCanvas renders of the enabled dish. No extra render loop.
    scene.app.on('postrender',()=>{
        if(!scene.dish.enabled||!scene.dish.gsplat)return;
        const at=performance.now();
        frames.first??=at;
        if(frames.last!==null)frames.longestGapMs=Math.max(frames.longestGapMs??0,at-frames.last);
        frames.last=at;
        frames.count++;
    });
    return {...scene,frames,async load(onMetadata) {
        const config=await scene.load(onMetadata);
        if(config){
            const hash=config.modelDelivery.verifiedSha256;
            canvas.dataset.modelHash=hash;
            document.dispatchEvent(new CustomEvent('dish-change',{detail:{model:format,hash}}));
        }
        return config;
    }};
}
