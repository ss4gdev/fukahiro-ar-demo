import {pc} from '../20261121-brush-alva-blippar-v007/model.mjs';
const x=new pc.Vec3(1,0,0),y=new pc.Vec3(0,1,0),z=new pc.Vec3(0,0,1);
const axis=(v,a)=>new pc.Quat().setFromAxisAngle(v,a);
export class DeskAttitude{
    orient(time,e,screen){
        if([e.alpha,e.beta,e.gamma].every(Number.isFinite))
            this.absolute={time,id:'orientation-'+screen,q:axis(z,e.alpha).mul(axis(x,e.beta)).mul(axis(y,e.gamma)).mul(axis(z,-screen))};
    }
    motion(time,rate,screen){
        if(!rate||![rate.alpha,rate.beta,rate.gamma].every(Number.isFinite))return;
        const a=screen*Math.PI/180;
        const w=new pc.Vec3(rate.beta*Math.cos(a)-rate.gamma*Math.sin(a),rate.beta*Math.sin(a)+rate.gamma*Math.cos(a),rate.alpha);
        const old=this.gyro,dt=old?(time-old.time)/1000:0;
        if(!old||!(dt>0&&dt<=.085)||old.screen!==screen){
            this.gyro={time,id:'gyro-'+time,q:new pc.Quat(),w,screen};return;
        }
        const avg=w.clone().add(old.w).mulScalar(.5),m=avg.length(),q=old.q.clone();
        if(m>0)q.mul(axis(avg.mulScalar(1/m),m*dt)).normalize();
        this.gyro={time,id:old.id,q,w,screen};
    }
    at(time){
        for(const s of [this.absolute,this.gyro])if(s&&Math.abs(time-s.time)<=85)return s;
        return null;
    }
}
