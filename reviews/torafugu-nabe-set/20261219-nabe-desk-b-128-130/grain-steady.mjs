import {reduce,points,align} from './orbit-wood.mjs';
import {pc} from '../20261209-nabe-desk-b-082-084/wood-patches.mjs';

const angle=(a,b)=>2*Math.acos(Math.min(1,Math.abs(a.dot(b))));
const sources=new Set(['native','desk-wide','desk-photo','desk-multiview','desk-layout','desk-angle']);

// A short-baseline image estimate only. It does not supply a pose if tracking
// has failed. Always verify against the original frame rather than accumulating
// frame-to-frame deltas or forcing the previous camera transform onto the view.
export class GrainSteady {
    constructor(log={}){
        this.log=log;
        log.attempts??=0;log.accepted??=0;log.rejected??=0;log.samples??=[];log.reasons??={};
        this.reset();
    }
    reset(){
        this.ref=null;
        this.last=-Infinity;
    }
    apply(image,k,camera,stage,meters,exposure,source){
        if(!Number.isFinite(exposure)||exposure<=this.last)return false;
        if(!sources.has(source)||!image||!Number.isFinite(meters)||meters<=0){this.reset();return false;}
        const p=camera.getPosition().clone(),q=camera.getRotation().clone();
        const ref=this.ref,log=this.log,native=source==='native';
        const gap=exposure-this.last;
        this.last=exposure;
        const seed=()=>{
            const grid=points(camera,stage,meters,image,k);
            if(grid)grid.full=grid.full.filter(t=>t.z>=-1);
            this.ref=grid?{grid,p,q,native,meters,width:image.width,height:image.height,
                pose:new pc.GraphNode(),verified:exposure}:null;
            return false;
        };
        if(!ref||ref.native!==native||gap>260||ref.meters!==meters||
           ref.width!==image.width||ref.height!==image.height)return seed();
        log.attempts++;
        const record=(reason,extra={})=>{
            if(reason){
                log.rejected++;
                log.reasons[reason]=(log.reasons[reason]??0)+1;
            }else log.accepted++;
            if(log.samples.length<120)log.samples.push({exposure,source,gap,reason,...extra});
            return !reason;
        };
        if(p.distance(ref.p)*meters>.018||angle(q,ref.q)>.042||exposure-ref.verified>300){
            record('motion-or-gap');return seed();
        }
        const small=reduce(image);
        if(!small){this.ref=null;return record('contrast');}
        const pose=new pc.GraphNode();
        // For a resting hand, the last verified view is generally closer than
        // a new pose from a different tracker. Never accept that prediction alone.
        pose.setPosition(ref.pose.getPosition());pose.setRotation(ref.pose.getRotation());
        const full={a:image.data,w:image.width,h:image.height,scale:1,f:4};
        for(let pass=0;pass<2;pass++){
                if(pass){
                    const inv=ref.q.clone().invert();
                    pose.setPosition(inv.transformVector(p.clone().sub(ref.p)).mulScalar(meters));
                    pose.setRotation(inv.clone().mul(q));
                }
                const coarse=align(ref.grid.small,small,k,pose,7);
        if(coarse<.55){if(!pass)continue;return record('coarse');}
        const fit=align(ref.grid.full,full,k,pose,6);
        if(fit<.84){if(!pass)continue;return record('fit');}
        const check=align(ref.grid.verify,full,k,pose,0);
        if(check<.83){if(!pass)continue;return record('check');}
        const eye=ref.p.clone().add(ref.q.transformVector(pose.getPosition()).mulScalar(1/meters));
        const turn=ref.q.clone().mul(pose.getRotation());
        const shiftMm=p.distance(eye)*meters*1000,rotation=angle(q,turn);
        if(!(shiftMm<12&&rotation<.025))return record('disagreement');
        camera.setPosition(eye);camera.setRotation(turn);
        ref.pose=pose;ref.verified=exposure;
        return record(null,{shiftMm,rotation,fit,check,pass});
        }
    }
}
