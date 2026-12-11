import {MultiViewDesk} from '../20261211-nabe-desk-b-v085/recovery.mjs';
import {sampleImage} from '../20261207-nabe-startup-070-072/corners.mjs';
import {solveLayout} from './grain-layout.mjs';

const round=x=>Math.round(10*x)/10;
const angle=(a,b)=>2*Math.acos(Math.min(1,Math.abs(a.dot(b))))*180/Math.PI;
const sample=(a,row)=>{if(a.length<160)a.push(row);};

export class MotionDesk extends MultiViewDesk {
    constructor(stats,began,report,mode){
        super(stats,began,report);
        this.mode=mode;
        this.audit=report.motionReview={guardEnabled:mode.motionGuard,returnEnabled:mode.grainReturn,
            guardChecks:0,guardApplied:0,layoutChecks:0,layoutCandidates:0,layoutDrawn:0,nativeRejoined:0,rejects:{},samples:[],marks:[]};
        this.corrected=false;
        this.mapViews=[];
    }
    hasMap(){return !!(this.refs.length||this.mapViews.length);}
    rememberRoots(){
        // All references passed the inherited two-view desk-plane check. Pin
        // the placement and keep views on both sides, even after a reversal.
        if(!this.refs.length)return;
        const map=this.mapViews;
        for(const ref of this.refs){
            if(map.includes(ref))continue;
            if(!map.length){map.push(ref);continue;}
            const spread=(a,b)=>this.meters*a.view.p.distance(b.view.p)+.003*angle(a.view.q,b.view.q);
            if(map.every(a=>spread(a,ref)>.035)){
                map.push(ref);
                if(map.length>6){
                    let remove=1,nearest=Infinity;
                    for(let i=1;i<map.length-1;i++){
                        const d=Math.min(...map.filter((_,j)=>j!==i).map(a=>spread(a,map[i])));
                        if(d<nearest){nearest=d;remove=i;}
                    }
                    map.splice(remove,1);
                }
            }
        }
    }
    measured(attitude){
        return attitude && this.alignment?.id===attitude.id ?
            this.alignment.q.clone().mul(attitude.q).normalize() : null;
    }
    find(image,k,p,q,wide,measured){
        const rank=r=>angle(r.view.q,q)*.003+this.meters*r.view.p.distance(p);
        const refs=[...new Set([...this.mapViews,...this.refs])].sort((a,b)=>rank(a)-rank(b)).slice(0,wide?3:2);
        if(this.inputImage!==image){
            this.inputImage=image;
            this.inputFrame=sampleImage(image);
            let low=255,high=0;
            for(let i=0;i<this.inputFrame.gray.length;i+=19){
                const value=this.inputFrame.gray[i];low=Math.min(low,value);high=Math.max(high,value);
            }
            this.inputTextured=high-low>=7;
        }
        if(!this.inputTextured)return null;
        const frame=this.inputFrame,options={wide,measured:!!measured,rejects:this.audit.rejects};
        const direct=solveLayout(refs,frame,k,p,q,this.meters,options);
        if(direct||!wide)return direct;
        // After a sharp lateral reversal the last camera position can be on
        // the opposite side. Restart the warp from each measured native view.
        for(const ref of refs){
            if(ref.view.p.distance(p)*this.meters<.025)continue;
            const pose=solveLayout([ref],frame,k,ref.view.p,q,this.meters,options);
            if(pose)return pose;
        }
        return null;
    }
    stabilizeNativeHeight(image,k,camera,stage,meters,now,exposure,attitude){
        const p=camera.getPosition().clone(),q=camera.getRotation().clone(),sensor=this.measured(attitude);
        this.corrected=false;this.skipLearning=false;
        if(!this.mode.motionGuard || !this.last || !this.hasMap()){
            super.stabilizeNativeHeight(image,k,camera,stage,meters,now,exposure);return;
        }
        const dt=Math.max(1,exposure-(this.nativeExposure??exposure-33));
        const delta=p.clone().sub(this.nativePosition??this.last.p).mulScalar(meters),normal=stage.up;
        this.nativeExposure=exposure;this.nativePosition=p.clone();
        const height=delta.dot(normal),speed=delta.addScaled(normal,-height).length()*1000/dt;
        const disagreement=sensor?angle(q,sensor):0;
        const suspect=disagreement>1.35 || Math.abs(height)>.005 || speed>.42;
        if(suspect)this.guardUntil=exposure+150;
        if(!suspect && !(exposure<=this.guardUntil)){
            super.stabilizeNativeHeight(image,k,camera,stage,meters,now,exposure);return;
        }
        this.audit.guardChecks++;
        let pose=this.find(image,k,p,sensor||q,false,sensor);
        if(!pose){
            // A bad height changes the apparent scale of every patch. Retry the
            // search from the last verified height and solve the current height
            // again from this exposure, allowing the real phone to rise or dip.
            const step=this.last.p.clone().sub(p).dot(normal)*meters;
            if(Math.abs(step)>.004&&Math.abs(step)<.095){
                const guess=p.clone().addScaled(normal,step/meters);
                pose=this.find(image,k,guess,sensor||q,false,sensor);
            }
        }
        if(!pose){
            this.skipLearning=true;
            super.stabilizeNativeHeight(image,k,camera,stage,meters,now,exposure);return;
        }
        const normalMm=1000*pose.p.clone().sub(p).dot(normal)*meters,turn=angle(q,pose.q);
        if(Math.abs(normalMm)>65||turn>18||pose.p.distance(p)*meters>.11){this.skipLearning=true;return;}
        if(Math.abs(normalMm)<2.5&&turn<.9){super.stabilizeNativeHeight(image,k,camera,stage,meters,now,exposure);return;}
        // Keep the native lateral motion. Only use measured attitude and the
        // observed table-normal component, including real phone lifts.
        camera.setPosition(p.addScaled(normal,normalMm/(1000*meters)));camera.setRotation(pose.q);
        this.corrected=true;this.audit.guardApplied++;
        this.recordEvidence('guard',now,{normalMm:round(normalMm),degrees:round(turn),points:pose.count});
    }
    observe(image,k,camera,stage,meters,now,attitude){
        if(this.skipLearning)return;
        if(this.corrected){
            this.last={p:camera.getPosition().clone(),q:camera.getRotation().clone(),inv:camera.getWorldTransform().clone().invert(),time:now};
            this.pendingLayout=null;return;
        }
        super.observe(image,k,camera,stage,meters,now,attitude);
        this.rememberRoots();
        if(attitude){
            const q=camera.getRotation().clone().mul(attitude.q.clone().invert());
            if(this.alignment?.id!==attitude.id)this.alignment={id:attitude.id,q};
            else if(!this.corrected && angle(q,this.alignment.q)<2)this.alignment.q.slerp(this.alignment.q,q,.05);
        }
        this.pendingLayout=null;
    }
    recordEvidence(kind,now,values){
        this.latest={ms:Math.round(now-this.began),kind,...values};
        sample(this.audit.samples,this.latest);
    }
    mark(kind,now){sample(this.audit.marks,{ms:Math.round(now-this.began),kind,lastEvidence:this.latest??null});}
    nativeAgrees(pose,camera,meters,exposure){
        const normal=this.refs[0]?.normal??this.mapViews[0]?.normal;
        const delta=pose&&pose.p.clone().sub(camera.getPosition()).mulScalar(meters);
        if(!delta||!normal||delta.length()>.020||Math.abs(delta.dot(normal))>.008||angle(pose.q,camera.getRotation())>2){
            this.agreeExposure=null;return false;
        }
        const previous=this.agreeExposure;
        this.agreeExposure=exposure;
        const consistent=previous!=null&&exposure>previous&&exposure-previous<240;
        if(consistent){this.audit.nativeRejoined++;this.agreeExposure=null;}
        return consistent;
    }
    interrupt(){
        super.interrupt();this.pendingLayout=null;this.guardUntil=-Infinity;this.nativeExposure=null;this.nativePosition=null;
        this.skipLearning=false;this.corrected=false;
    }
    estimate(image,k,now,attitude,exposure=now){
        if(!this.mode.grainReturn||!this.hasMap()||!this.last)return super.estimate(image,k,now,attitude,exposure);
        const measured=this.measured(attitude),prior=this.pendingLayout,age=prior?exposure-prior.exposure:Infinity;
        const fresh=age>0&&age<=360,guess=fresh?prior.pose:this.last;
        this.audit.layoutChecks++;
        const rotation=measured||guess.q;
        const nearby=fresh&&this.find(image,k,guess.p,rotation,false,measured);
        const found=nearby||this.find(image,k,guess.p,rotation,true,measured);
        if(found){
            this.audit.layoutCandidates++;
            this.pendingLayout={pose:found,exposure};
            if(fresh&&found.p.distance(prior.pose.p)*this.meters<.018+.0011*age && angle(found.q,prior.pose.q)<35){
                this.lost=true;this.stats.attempts++;this.audit.layoutDrawn++;
                this.recordEvidence('return',now,{points:found.count,errorPx:round(found.medianErrorPx),offset:found.offset});
                const accepted=this.accept(found,now);
                this.pendingLayout={pose:found,exposure};
                return accepted;
            }
        }else this.pendingLayout=null;
        const fallback=super.estimate(image,k,now,attitude,exposure);
        if(found)this.pendingLayout={pose:found,exposure};
        return fallback;
    }
}
