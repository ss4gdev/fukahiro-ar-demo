import {ViewContact} from '../20261212-nabe-desk-b-095-097/view-contact.mjs';

// At a grazing angle a third stereo match can disappear. Two strong
// measurements from separated viewpoints may already justify lifting a sunk dish.
export class LowContact extends ViewContact {
    reset(){super.reset();this.lowSample=null;}
    gap(){super.gap();this.lowSample=null;}
    observe(image,k,camera,stage,meters,time,exposure,source='native'){
        super.observe(image,k,camera,stage,meters,time,exposure,source);
        const row=this.pending?.row,eye=camera.getPosition();
        const line=eye.clone().sub(stage.getPosition()).normalize();
        if(!row||source!=='native'||line.dot(stage.up)>.63)return;
        const height=row.centralSilhouetteAboveWoodMm;
        if(!(height< -3 && height>=-32 && row.inliers>=8 && row.sectors>=3 && row.medianResidualMm<=2.5))return;
        const previous=this.lowSample;
        this.lowSample={height,time:exposure,eye:eye.clone()};
        const repeated=previous && exposure-previous.time>=120 && exposure-previous.time<=650 &&
            previous.eye.distance(eye)*meters>=.018 && Math.abs(height-previous.height)<=2.5;
        // Each depth-sweep feature has already matched in two older images.
        // A broad, tight fit across all four quadrants supplies independent support.
        const stereo=row.method==='two-baseline-depth-sweep' && row.inliers>=14 &&
            row.sectors===4 && row.medianResidualMm<=1.8;
        if(!repeated&&!stereo)return;
        this.target=repeated?-(height+previous.height)/2:-height;
        this.lastAccepted=exposure;
        row.obliqueLiftTargetMm=this.target;
    }
}
