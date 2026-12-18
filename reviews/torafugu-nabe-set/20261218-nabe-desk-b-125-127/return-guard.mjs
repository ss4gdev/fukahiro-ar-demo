import {SwingContinuity} from './orbit-wood.mjs';
import {sites,fitMotion,checkIndependent} from './angle.mjs';
import {seed} from '../20261209-nabe-desk-b-082-084/wood-patches.mjs';

// Reconfirm directly against the original desk pose. Never carry a visible
// frame across an unverified exposure or turn an estimate into a new anchor.
export class ReturnGuard extends SwingContinuity {
    constructor(log={}) {
        super(log);
        this.extra=log.returnGuard??={attempts:0,accepted:0,reasons:{},samples:[]};
    }
    reset(){super.reset();this.verifyGrid=null;this.keyGrid=null;}
    bridge(image,k,camera,meters,exposure){
        const old=this.log.reasons,previous={...old};
        if(super.bridge(image,k,camera,meters,exposure))return true;
        const age=exposure-this.origin,step=exposure-this.last;
        if(this.native||!this.key||!(meters>0&&age>0&&age<=1600&&step>0&&step<=170))return false;
        if(!(this.log.reasons['angle-expired']>(previous['angle-expired']??0)))return false;
        const d=this.extra;
        d.attempts++;
        const finish=(why,verified=0)=>{
            d.latest={exposure,age,step,why,verified};
            if(d.samples.length<100)d.samples.push(d.latest);
            if(why!=='verified'){d.reasons[why]=(d.reasons[why]??0)+1;return false;}
            this.log.reasons=previous;this.log.accepted++;d.accepted++;
            this.prior=null;this.last=exposure;
            this.predicted.setPosition(this.candidate.getPosition());this.predicted.setRotation(this.candidate.getRotation());
            camera.setPosition(this.candidate.getPosition());camera.setRotation(this.candidate.getRotation());
            return true;
        };
        this.keyGrid??=seed(this.key,k,this.reference,this.stage,sites(this.key,10,11,.11));
        this.verifyGrid??=seed(this.key,k,this.reference,this.stage,sites(this.key,7,6,.18));
        const pose=fitMotion(this.keyGrid,image,k,this.predicted);
        if(!pose||pose.inliers<12)return finish('match');
        const [x,y,z,a,b,c]=pose.fit;
        if(!pose.fit.every(Number.isFinite)||Math.hypot(x,y,z)*meters>.018||Math.hypot(a,b,c)>.036)return finish('motion');
        const cam=this.candidate,f=180/Math.PI;
        cam.setPosition(this.predicted.getPosition());cam.setRotation(this.predicted.getRotation());
        cam.translateLocal(x,y,z);cam.rotateLocal(f*a,f*b,f*c);
        if(cam.getPosition().distance(this.reference.getPosition())*meters>.055)return finish('range');
        const n=checkIndependent(this.verifyGrid,image,k,cam);
        return finish(n>=10?'verified':'holdout',n);
    }
}
