import {WoodContinuity} from './continuity.mjs';
import {pc,seed,matchPoint,project} from '../20261209-nabe-desk-b-082-084/wood-patches.mjs';

// A second, independent check against the last confirmed desk image.
// Never promote a projected view into a reference or draw from motion alone.
const dotQ=(a,b)=>a.w*b.w+a.x*b.x+a.y*b.y+a.z*b.z;
const windowMs=540, minSupport=8, minVerified=6;
function sites(image,cols,rows,margin){
    const result=[];
    for(let i=0;i<cols;i++)for(let j=0;j<rows;j++)
        result.push([image.width*(margin+(1-2*margin)*i/(cols-1)),image.height*(margin+(1-2*margin)*j/(rows-1))]);
    return result;
}
function solve(samples){
    const m=Array.from({length:6},()=>new Float64Array(7));
    for(const s of samples)for(const v of [s.a,s.b])
        for(let i=0;i<6;i++)for(let j=0;j<7;j++)m[i][j]+=v[i]*v[j];
    for(let i=0;i<6;i++){
        let k=i;
        for(let j=i+1;j<6;j++)if(Math.abs(m[j][i])>Math.abs(m[k][i]))k=j;
        [m[i],m[k]]=[m[k],m[i]];
        const scale=m[i][i];
        if(!(Math.abs(scale)>1e-7))return null;
        for(let j=i;j<7;j++)m[i][j]/=scale;
        for(let r=0;r<6;r++)if(r!==i){
            const v=m[r][i];
            for(let j=i;j<7;j++)m[r][j]-=v*m[i][j];
        }
    }
    const fit=m.map(r=>r[6]);
    return fit.every(Number.isFinite)?fit:null;
}
function residual(row,solution){
    let d=-row[6];
    for(let i=0;i<6;i++)d+=row[i]*solution[i];
    return d;
}
function fitMotion(refs,image,k,camera){
    const view=camera.getWorldTransform().clone().invert(),samples=[];
    for(const ref of refs){
        const hit=matchPoint(ref,image,k,view);
        if(!hit)continue;
        const x=hit.x-k.cx,y=hit.y-k.cy,z=-view.transformPoint(ref.points[6]).z;
        if(!(z>0))continue;
        samples.push({sector:(x>=0?1:0)+(y>=0?2:0),
            a:[-k.fx/z,0,-x/z,x*y/k.fy,k.fx+x*x/k.fx,-y*k.fx/k.fy,hit.dx],
            b:[0,k.fy/z,-y/z,k.fy+y*y/k.fy,x*y/k.fx,x*k.fy/k.fx,hit.dy]});
    }
    const total=samples.length, need=Math.max(minSupport,Math.ceil(total*.65));
    while(samples.length>=need){
        const fit=solve(samples);
        if(!fit)return null;
        let worst=0,max=0;
        for(const [i,s] of samples.entries()){
            const error=Math.hypot(residual(s.a,fit),residual(s.b,fit));
            if(error>max){worst=i;max=error;}
        }
        if(max<=1.25){
            if(new Set(samples.map(s=>s.sector)).size<3)return null;
            return {fit,matches:total,inliers:samples.length,maxPx:max};
        }
        samples.splice(worst,1);
    }
    return null;
}
function pixel(image,x,y){
    const u=x|0,v=y|0,i=4*(v*image.width+u)+1,stride=4*image.width,a=x-u,b=y-v,t=image.data;
    return (1-b)*((1-a)*t[i]+a*t[i+4])+b*((1-a)*t[i+stride]+a*t[i+stride+4]);
}
// Validate held-out patches exactly at the fitted pose. No search or extra
// optimization here: mismatches count against the motion hypothesis.
function checkIndependent(checks,image,k,camera){
    const view=camera.getWorldTransform().clone().invert();
    let n=0,inView=0,sectors=0;
    for (const c of checks){
        let dot=0,sum=0,sq=0,mask=0;
        for (let i=0;i<c.points.length;i++){
            const p=project(view.transformPoint(c.points[i]),k);
            if(!p||p.x<0||p.x>=image.width-1||p.y<0||p.y>=image.height-1){mask=0;break;}
            const v=pixel(image,p.x,p.y);
            if(i===6)mask=1<<((p.x>=k.cx?1:0)+(p.y>=k.cy?2:0));
            dot+=v*c.contrast[i];sum+=v;sq+=v*v;
        }
        if(!mask)continue;
        inView++;
        const power=sq-sum*sum/c.points.length;
        if(power>60&&dot>.84*Math.sqrt(c.energy*power)){n++;sectors|=mask;}
    }
    const spread=Number(!!(sectors&1))+Number(!!(sectors&2))+Number(!!(sectors&4))+Number(!!(sectors&8));
    return spread>=3&&n>=Math.max(minVerified,inView*.55)?n:0;
}

export class AngleContinuity extends WoodContinuity {
    constructor(log={}){
        super(log);
        this.diagnostics=log.angle??={attempts:0,accepted:0,reasons:{},samples:[]};
        this.candidate=new pc.GraphNode();this.search=new pc.GraphNode();
    }
    reset(){
        super.reset();
        this.crossCheck=null;this.key=this.features=this.checks=this.dense=null;
        this.native=false;this.prior=null;
    }
    remember(image,k,camera,stage,exposure,source){
        super.remember(image,k,camera,stage,exposure);
        this.key=image;this.native=source==='native';
    }
    bridge(image,k,camera,meters,exposure){
        const previous={p:this.predicted.getPosition().clone(),q:this.predicted.getRotation().clone(),ms:this.last};
        const ok=this.attempt(image,k,camera,meters,exposure);
        if(ok)this.prior=previous;
        return ok;
    }
    attempt(image,k,camera,meters,exposure){
        const age=exposure-this.origin;
        if(!this.native&&age<=300){
            const reasons={...this.log.reasons};
            if(super.bridge(image,k,camera,meters,exposure))return true;
            // Count one outcome per exposure, including fallback decisions.
            this.log.reasons=reasons;
        }else this.log.attempts++;
        const d=this.diagnostics;
        d.attempts++;
        const reject=reason=>{
            d.reasons[reason]=(d.reasons[reason]??0)+1;
            const key='angle-'+reason;
            this.log.reasons[key]=(this.log.reasons[key]??0)+1;
            return false;
        };
        if(!(age>0&&age<=windowMs&&exposure>this.last&&exposure-this.last<=(!this.native&&this.last===this.origin?175:115)&&meters>0))return reject('expired');
        if(!this.features){
            if(!this.key)return reject('no-reference');
            this.features=seed(this.key,k,this.reference,this.stage,sites(image,7,6,.11));
            this.checks=seed(this.key,k,this.reference,this.stage,sites(image,6,5,.18));
            // Keep the immutable reference for the fallback search.
        }
        const cam=this.candidate,f=180/Math.PI;
        let pose,verified;
        const fitAndVerify=(references,start)=>{
            pose=fitMotion(references,image,k,start);
            if(!pose)return 'match';
            const [x,y,z,a,b,c]=pose.fit;
            if(Math.hypot(x,y,z)*meters>.018||Math.hypot(a,b,c)>.036)return 'step';
            cam.setPosition(start.getPosition());cam.setRotation(start.getRotation());
            cam.translateLocal(x,y,z);cam.rotateLocal(f*a,f*b,f*c);
            if(cam.getPosition().distance(this.predicted.getPosition())*meters>.018||
               Math.abs(dotQ(cam.getRotation(),this.predicted.getRotation()))<Math.cos(.036/2))return 'motion';
            if(cam.getPosition().distance(this.reference.getPosition())*meters>.055)return 'range';
            verified=checkIndependent(this.checks,image,k,cam);
            if(!verified)return 'holdout';
            if(exposure-this.last>115){
                this.crossCheck??=seed(this.key,k,this.reference,this.stage,sites(image,8,7,.14));
                if(checkIndependent(this.crossCheck,image,k,cam)<10)return 'holdout';
            }
            return null;
        };
        let issue=fitAndVerify(this.features,this.predicted);
        // Before the first successful match there is no velocity to extrapolate.
        // Confirm a denser grid from the original pose, with the same holdout.
        if(issue==='match'&&!this.prior){
            this.dense??=seed(this.key,k,this.reference,this.stage,sites(image,10,11,.11));
            issue=fitAndVerify(this.dense,this.reference);
        }
        if((issue==='match'||issue==='holdout')&&this.prior&&this.last>this.prior.ms){
            // A rejected pose is discarded. Search near the latest relative
            // displacement, then recheck the new fit against the original wood.
            const u=1+Math.min(1.5,(exposure-this.last)/(this.last-this.prior.ms));
            const start=this.search;
            start.setPosition(new pc.Vec3().lerp(this.prior.p,this.predicted.getPosition(),u));
            start.setRotation(new pc.Quat().slerp(this.prior.q,this.predicted.getRotation(),u).normalize());
            this.dense??=seed(this.key,k,this.reference,this.stage,sites(image,10,11,.11));
            issue=fitAndVerify(this.dense,start);
        }
        if(issue&&!this.native&&exposure-this.last>115){
            for(const pitch of [-1.3,1.3]){
                const start=this.search;
                start.setPosition(this.predicted.getPosition());start.setRotation(this.predicted.getRotation());
                start.rotateLocal(pitch,0,0);
                issue=fitAndVerify(this.features,start);
                if(!issue)break;
            }
        }
        if(issue)return reject(issue);
        this.predicted.setPosition(cam.getPosition());this.predicted.setRotation(cam.getRotation());
        camera.setPosition(cam.getPosition());camera.setRotation(cam.getRotation());
        this.last=exposure;d.accepted++;this.log.accepted++;
        const sample={exposure,ageMs:Math.round(age),native:this.native,matches:pose.matches,inliers:pose.inliers,maxPx:pose.maxPx,verified};
        if(d.samples.length<120)d.samples.push(sample);
        if(this.log.samples.length<120)this.log.samples.push(sample);
        return true;
    }
}
