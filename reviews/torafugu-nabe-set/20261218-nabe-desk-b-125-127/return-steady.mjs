import {RestRim} from './light-rest.mjs';
import {reduce,points,align} from './orbit-wood.mjs';
import {pc} from '../20261209-nabe-desk-b-082-084/wood-patches.mjs';

// A wide match may be followed by a different pose solver on each frame.
// Reproject the same table patches across those transitions. This module
// never decides to draw the dish or to extend the tracking lifetime.
export class ReturnSteady extends RestRim {
    reset(){
        super.reset();
        this.wide=null;
    }
    apply(image,k,camera,stage,meters,exposure,source){
        if(!Number.isFinite(exposure)||exposure<=this.last||!(meters>0&&Number.isFinite(meters)))return;
        const rawP=camera.getPosition().clone(),rawQ=camera.getRotation().clone();
        const gap=exposure-this.last;
        super.apply(image,k,camera,stage,meters,exposure,source);
        const ref=this.wide;
        if(gap>300)this.wide=null;
        if(!this.wide){
            if(source==='desk-wide')this.seedWide(image,k,camera,stage,meters,exposure);
            return;
        }
        const log=this.log.steady??={attempts:0,accepted:0,samples:[]};
        log.attempts++;
        const small=reduce(image),pose=new pc.GraphNode();
        if(!small)return;
        const inv=ref.q.clone().invert();
        pose.setPosition(inv.transformVector(rawP.clone().sub(ref.p)).mulScalar(meters));
        pose.setRotation(inv.clone().mul(rawQ));
        const full={a:image.data,w:image.width,h:image.height,scale:1,f:4};
        // The absolute estimate can be outside the basin of the image fit.
        // A recent accepted pose supplies a second seed, never a blind hold.
        const prior=ref.prior;
        for(let attempt=0;attempt<2;attempt++){
            if(attempt){
                if(!prior||exposure-prior.exposure>200)return;
                pose.setPosition(prior.p);pose.setRotation(prior.q);
            }
            if(align(ref.grid.small,small,k,pose,7)<.55)continue;
            const fit=align(ref.grid.full,full,k,pose,6);
            if(fit<.84)continue;
            const verified=align(ref.grid.verify,full,k,pose,0);
            if(verified<.83)continue;
            const eye=ref.p.clone().add(ref.q.transformVector(pose.getPosition()).mulScalar(1/meters));
            const turn=ref.q.clone().mul(pose.getRotation());
            const shiftMm=eye.distance(rawP)*meters*1000;
            const angle=2*Math.acos(Math.min(1,Math.abs(turn.dot(rawQ))));
            if(!(shiftMm<12&&angle<.025))continue;
            camera.setPosition(eye);camera.setRotation(turn);
            ref.prior={p:pose.getPosition().clone(),q:pose.getRotation().clone(),exposure};
            if(this.rest){
                this.rest.p.copy(eye);this.rest.q.copy(turn);
                this.rest.d=-camera.getWorldTransform().clone().invert().transformPoint(stage.getPosition()).z;
            }
            log.accepted++;
            if(log.samples.length<100)log.samples.push({exposure,source,gap,shiftMm,angle,fit,verified,attempt});
            return;
        }
    }
    seedWide(image,k,camera,stage,meters,exposure){
        const grid=points(camera,stage,meters,image,k);
        // Avoid fitting fine detail beyond the depth validated separately.
        if(grid)grid.full=grid.full.filter(point=>point.z>=-1);
        this.wide=grid?{grid,p:camera.getPosition().clone(),q:camera.getRotation().clone(),exposure}:null;
    }
}
