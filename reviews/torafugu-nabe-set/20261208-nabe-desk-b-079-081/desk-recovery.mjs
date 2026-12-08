import {sampleImage} from '../20261207-nabe-startup-070-072/corners.mjs';
import {LocalDesk,unpack,rotatedPose} from '../20261208-nabe-desk-recovery-v074/local-desk.mjs';
import {contextImage,contextPattern} from '../20261208-nabe-desk-b-076-078/desk-search.mjs';
import {searchSteps} from './angle-search.mjs';
import {relativeAttitude} from './angle-image.mjs';
import {localAligned} from './angle-local.mjs';

const degreesDot=degrees=>Math.cos(degrees*Math.PI/360);
const brief=()=>({points:0,sectors:0,reason:'few-points'});
const round=x=>Math.round(x*100)/100;

class SearchRunner {
    constructor(stats,receive) {
        this.stats=stats;this.receive=receive;
        this.job=null;this.timer=null;this.closed=false;
        try{
            this.worker=new Worker(new URL('./desk-worker.mjs',import.meta.url),{type:'module'});
            this.worker.onmessage=event=>this.finish(event.data);
            this.worker.onerror=event=>{
                event.preventDefault();
                this.worker?.terminate();this.worker=null;this.job=null;
                stats.backend='sliced';stats.workerErrors++;
            };
            stats.backend='worker';
        }catch{
            this.worker=null;stats.backend='sliced';stats.workerErrors++;
        }
    }
    submit(job,context) {
        if(this.closed||this.job)return;
        this.job=context;
        if(this.worker){
            try{this.worker.postMessage(job,[job.frame.gray.buffer]);return;}
            catch{this.worker.terminate();this.worker=null;this.stats.backend='sliced';this.stats.workerErrors++;}
        }
        const steps=searchSteps(job);
        let cpu=0;
        const tick=()=>{
            if(this.closed||this.job!==context)return;
            const start=performance.now();
            let next;
            do{next=steps.next();}while(!next.done&&performance.now()-start<3);
            cpu+=performance.now()-start;
            if(next.done)this.finish({...next.value,workMs:cpu});
            else this.timer=setTimeout(tick,0);
        };
        this.timer=setTimeout(tick,0);
    }
    finish(result){
        const job=this.job;
        this.job=null;
        if(!this.closed&&job)this.receive(job,result);
    }
    close(){
        this.closed=true;this.job=null;clearTimeout(this.timer);
        this.worker?.terminate();this.worker=null;
    }
}

export class DeskPhotos extends LocalDesk {
    constructor(stats,began,report) {
        super(stats);
        this.began=began;
        this.log=report;
        Object.assign(report,{backend:null,workerErrors:0,requested:0,finished:0,discarded:0,
            candidates:0,confirmed:0,firstRequestMs:null,firstCandidateMs:null,firstConfirmedMs:null,
            maxWorkerMs:0,localRejects:{},wideOutcomes:{},confirmRejects:{},samples:[]});
        this.runner=new SearchRunner(report,(job,result)=>this.receive(job,result));
        this.epoch=0;this.cursor=0;this.nextAt=-Infinity;this.exposureSerial=0;
        this.anchorPatterns=new WeakMap();this.alignedFrames=new WeakMap();
        this.angle=report.angleRecovery={localTests:0,localCandidates:0,workerTests:0,workerFits:0,confirmed:0,continued:0,outcomes:{}};
        this.angleChain=null;
    }
    note(now,event,details={}){
        if(this.log.samples.length<160)this.log.samples.push({ms:Math.round(now-this.began),event,...details});
        this.log.latest={ms:Math.round(now-this.began),event,...details};
    }
    count(group,name){group[name]=(group[name]||0)+1;}
    interrupt(){
        this.angleChain=null;this.epoch++;this.pending=null;this.nextAt=-Infinity;this.cursor=0;
    }
    close(){this.interrupt();this.runner.close();}
    observe(image,k,camera,stage,meters,now,attitude){
        // A trusted native exposure supersedes any result from a preceding gap.
        if(this.lost){this.interrupt();this.lost=false;}
        super.observe(image,k,camera,stage,meters,now,attitude);
    }
    patterns(ref){
        let anchors=this.anchorPatterns.get(ref);
        if(!anchors){
            const context=contextImage(ref.frame);
            anchors=[...ref.points,...ref.reserve].map((p,id)=>({
                id,X:p.X,Y:p.Y,sector:p.sector,pattern:Float32Array.from(p.f.pattern,v=>v/Math.sqrt(p.f.energy)),
                context:contextPattern(context,p.f.x,p.f.y)
            }));
            this.anchorPatterns.set(ref,anchors);
        }
        return anchors;
    }
    request(frame,image,k,now,exposure,sequence,attitude){
        if(this.runner.job||now<this.nextAt||!this.refs.length)return;
        const index=this.refs.length-1-(this.cursor++%this.refs.length),ref=this.refs[index];
        const params={fx:k.fx,fy:k.fy,cx:k.cx,cy:k.cy};
        const data={width:image.width,height:image.height,frame,k:params,anchors:this.patterns(ref)};
        const context={epoch:this.epoch,ref,index,now,exposure,sequence,k:params,
            q:this.registeredAttitude(attitude),last:this.last,width:image.width,height:image.height};
        this.log.requested++;this.log.firstRequestMs??=Math.round(now-this.began);
        if(this.log.requested===1||this.log.requested%12===0)this.note(now,'wide-start',{reference:index,localAgeMs:Math.round(now-this.last.time)});
        this.nextAt=now+70;
        const relative=relativeAttitude(ref,context.q);
        // A saved native viewpoint can still be near the camera after the
        // last live pose is far away. It proposes a pose for the same two-image
        // check as the image-wide search. It never draws from the saved photo.
        const near=brief();
        const pose=this.locate(ref,frame,k,image.width,image.height,ref.view,140,context.q,near,10);
        if(pose){
            this.queuePose(context,pose,now,{reference:index,method:'reference-view',
                points:near.points,sectors:near.sectors,inliers:pose.count,residualPx:round(pose.medianErrorPx)});
            this.count(this.log.wideOutcomes,'reference-view');
            return;
        }
        if(relative){
            this.angle.localTests++;
            const aligned=localAligned(this,ref,frame,k,image.width,image.height,ref.view,140,context.q,near);
            if(aligned){
                this.angle.localCandidates++;
                this.queuePose(context,aligned,now,{reference:index,angle:true,method:'angle-reference-view',inliers:aligned.count});
                return;
            }
            data.relative=relative;
            const saved=ref.view.q.clone().invert();
            data.referenceBasis=[ref.ex,ref.ey].map(axis=>{const v=saved.transformVector(axis);return [v.x,v.y,v.z];});
            this.angle.workerTests++;
        }
        if(context.q) {
            const view=context.q.clone().invert();
            data.basis=[ref.ex,ref.ey].map(axis=>{const v=view.transformVector(axis);return [v.x,v.y,v.z];});
        }
        this.runner.submit(data,context);
    }
    receive(job,result){
        this.log.finished++;this.log.maxWorkerMs=Math.max(this.log.maxWorkerMs,round(result.workMs));
        if(job.epoch!==this.epoch||!this.refs.includes(job.ref)){this.log.discarded++;return;}
        if(result.summary.angle){
            this.count(this.angle.outcomes,result.summary.angle);
            if(result.summary.angle==='fit')this.angle.workerFits++;
        }
        const {ref,q}=job;
        const {fit}=result;
        let pose=null,source=result.reason;
        if(fit&&fit.count>=10)pose={...unpack(ref,fit),count:fit.count,medianErrorPx:fit.medianErrorPx};
        // If the planar decomposition is unstable, the registered sensor rotation
        // and independently matched points still constrain all three translations.
        if(q&&result.hits&&(!pose||Math.abs(pose.q.dot(q))<degreesDot(4))){
            const points=[...ref.points,...ref.reserve];
            const found=result.hits.map(h=>({...h,point:points[h.id].point}));
            const constrained=rotatedPose(found,q,job.last,job.k);
            pose=constrained&&constrained.count>=10?constrained:null;
            source=pose?'attitude-fit':'geometry';
        }
        if(pose&&!(pose.p.clone().sub(ref.origin).dot(ref.normal)>0))pose=null;
        const now=performance.now(),latency=now-job.now;
        this.count(this.log.wideOutcomes,source);
        if(result.summary.layout){const reasons=this.log.layoutOutcomes??={};this.count(reasons,result.summary.layout.reason);}
        const details={angle:result.summary.angle==="fit",layout:result.summary.layout??null,reference:job.index,points:result.summary.points,sectors:result.summary.sectors,
            spanX:round(result.summary.spanX),spanY:round(result.summary.spanY),inliers:pose?.count??result.summary.inliers,
            residualPx:pose?round(pose.medianErrorPx):null,workMs:round(result.workMs),latencyMs:round(latency)};
        if(!pose||latency>420){
            if(pose)this.count(this.log.confirmRejects,'worker-result-aged');
            if(this.log.finished<6||this.log.finished%10===0)this.note(now,pose?'result-aged':source,details);
            return;
        }
        this.queuePose(job,pose,now,details);
    }
    queuePose(job,pose,now,details){
        this.pending={...job,pose,details};this.log.candidates++;
        this.log.firstCandidateMs??=Math.round(now-this.began);
        this.note(now,'wide-candidate',details);
    }
    confirm(frame,image,k,now,exposure,sequence,attitude) {
        const c=this.pending;
        const age=exposure-c.exposure;
        if(c.epoch!==this.epoch||age>420||c.width!==image.width||c.height!==image.height){
            this.pending=null;this.count(this.log.confirmRejects,'expired-or-new-stream');return null;
        }
        if(age<50||sequence<=c.sequence)return null;
        const detail=brief();
        const currentQ=this.registeredAttitude(attitude);
        let pose=this.locate(c.ref,frame,k,image.width,image.height,c.pose,age,currentQ,detail,10);
        if(!pose&&currentQ)pose=localAligned(this,c.ref,frame,k,image.width,image.height,c.pose,age,currentQ,detail);
        const shift=pose?pose.p.distance(c.pose.p)*this.meters:null;
        const agrees=pose&&shift<=.035&&Math.abs(pose.q.dot(c.pose.q))>=degreesDot(4);
        if(!agrees){
            this.count(this.log.confirmRejects,pose?'two-poses-disagree':detail.reason);
            this.note(now,'confirmation-miss',{points:detail.points,sectors:detail.sectors,reason:pose?'two-poses-disagree':detail.reason});
            this.pending=null;return null;
        }
        this.log.confirmed++;this.log.firstConfirmedMs??=Math.round(now-this.began);
        this.note(now,'confirmed',{reference:c.index,frameSeparationMs:round(age),inliers:pose.count,
            firstInliers:c.pose.count,residualPx:round(pose.medianErrorPx),betweenCm:round(100*shift)});
        if(c.details.angle||pose.source==='desk-angle'){
            this.angle.confirmed++;pose.source='desk-angle';pose.angleConfirmed=true;pose.alignedReference=c.ref;pose.exposure=exposure;
        }else{pose.source='desk-wide';}
        return pose;
    }
    accept(pose,now){
        this.last={...pose,time:now};
        this.stats.matched++;this.stats.lastInliers=pose.count;this.stats.lastErrorPx=round(pose.medianErrorPx);
        if(pose.usedReserve)this.stats.reserveFrames=(this.stats.reserveFrames||0)+1;
        this.interrupt();
        if(pose.alignedReference)this.angleChain={ref:pose.alignedReference,exposure:pose.exposure};
        return pose;
    }
    estimate(image,k,now,attitude,exposure=now) {
        if(!this.last||!this.refs.length)return null;
        // watchCameraFrames delivers each decoded picture once, including its
        // checked fallback on Safari. Worker replies never render a cached exposure.
        const sequence=++this.exposureSerial,dt=now-this.last.time;
        this.lost=true;this.stats.attempts++;
        const frame=sampleImage(image),detail=brief();
        if(dt>=0&&dt<=420){
            const q=this.registeredAttitude(attitude);
            for(let j=this.refs.length-1;j>=0;j--){
                const near=this.locate(this.refs[j],frame,k,image.width,image.height,this.last,dt,q,detail);
                if(near)return this.accept(near,now);
            }
            const chain=this.angleChain;this.angleChain=null;
            if(chain&&q&&exposure>chain.exposure&&exposure-chain.exposure<=110&&this.refs.includes(chain.ref)){
                const aligned=localAligned(this,chain.ref,frame,k,image.width,image.height,this.last,dt,q,detail);
                if(aligned){this.angle.continued++;aligned.alignedReference=chain.ref;aligned.exposure=exposure;return this.accept(aligned,now);}
            }
            this.stats.unmatched++;
        }else{this.stats.gaps++;detail.reason='local-age';}
        this.count(this.log.localRejects,detail.reason);
        if(this.log.requested===0||this.stats.attempts%20===0)this.note(now,'near-miss',{...detail,ageMs:Math.round(dt)});
        if(this.pending){
            const pose=this.confirm(frame,image,k,now,exposure,sequence,attitude);
            if(pose)return this.accept(pose,now);
        }
        if(!this.pending)this.request(frame,image,k,now,exposure,sequence,attitude);
        return null;
    }
}
