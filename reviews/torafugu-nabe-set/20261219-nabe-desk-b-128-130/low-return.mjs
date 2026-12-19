import {ReturnGuard} from './return-guard.mjs';
import {points,reduce,align} from './orbit-wood.mjs';
import {pc} from '../20261209-nabe-desk-b-082-084/wood-patches.mjs';

// Fit the current low view directly to the last native image. Neither a
// reprojected frame nor this pose can become the next reference image.
export class LowReturn extends ReturnGuard {
    reset(){super.reset();this.lowGrid=null;}
    bridge(image,k,camera,meters,exposure){
        const previous={...this.log.reasons};
        if(super.bridge(image,k,camera,meters,exposure))return true;
        const age=exposure-this.origin,step=exposure-this.last;
        if(!(this.native&&this.key&&age>0&&age<=540&&step>0&&step<=(age<=460?145:115)&&meters>0&&Number.isFinite(meters)))return false;
        const base=this.reference.getPosition(),rotation=this.reference.getRotation();
        const slope=base.clone().sub(this.stage.getPosition()).normalize().dot(this.stage.up);
        if(!(slope>0&&slope<=.5))return false;
        const log=this.log.lowReturn??={attempts:0,accepted:0,reasons:{},samples:[]};
        log.attempts++;
        const finish=(why,fit=null,verified=null)=>{
            log.latest={exposure,age,step,why,fit,verified};
            if(log.samples.length<100)log.samples.push(log.latest);
            if(why==='verified'){log.accepted++;return true;}
            log.reasons[why]=(log.reasons[why]??0)+1;
            return false;
        };
        const grid=this.lowGrid??=points(this.reference,this.stage,meters,this.key,k);
        const small=reduce(image);
        if(!grid||!small)return finish('texture');
        const full={a:image.data,w:image.width,h:image.height,scale:1,f:4};
        const p=this.predicted.getPosition().clone(),q=this.predicted.getRotation().clone();
        const inv=rotation.clone().invert(),pose=new pc.GraphNode();
        pose.setPosition(inv.transformVector(p.clone().sub(base)).mulScalar(meters));
        pose.setRotation(inv.clone().mul(q));
        const coarse=align(grid.small,small,k,pose,8);
        if(!(coarse>=.55))return finish('coarse',coarse);
        const fit=align(grid.full,full,k,pose,7);
        if(!(fit>=.84))return finish('fit',fit);
        const verified=align(grid.verify,full,k,pose,0);
        if(!(verified>=.83))return finish('holdout',fit,verified);
        const eye=base.clone().add(rotation.transformVector(pose.getPosition()).mulScalar(1/meters));
        const turn=rotation.clone().mul(pose.getRotation()).normalize();
        if(!(eye.distance(base)*meters<=.055&&eye.distance(p)*meters<=.018&&Math.abs(q.dot(turn))>=Math.cos(.036/2)))return finish('motion',fit,verified);
        this.prior={p,q,ms:this.last};
        this.last=exposure;
        this.predicted.setPosition(eye);this.predicted.setRotation(turn);
        camera.setPosition(eye);camera.setRotation(turn);
        this.log.reasons=previous;this.log.accepted++;
        return finish('verified',fit,verified);
    }
}
