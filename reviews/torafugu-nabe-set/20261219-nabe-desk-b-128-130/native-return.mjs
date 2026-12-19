import {pc,seed,matchPoint,project} from '../20261209-nabe-desk-b-082-084/wood-patches.mjs';

// The six-axis fit and withheld-patch check are shared with the angle test.
const minSupport=8, minVerified=9;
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

const rad=180/Math.PI;
function rotation(a,b){return 2*Math.acos(Math.min(1,Math.abs(a.dot(b))))}
function snapshot(c,ms){
    return {p:c.getPosition().clone(),q:c.getRotation().clone(),ms};
}
function progress(seed,current,pred){
    const c=new pc.GraphNode(),delta=pred.q.clone().mul(seed.q.clone().invert());
    c.setPosition(pred.p.clone().add(delta.transformVector(current.p.clone().sub(seed.p))));
    c.setRotation(delta.mul(current.q));
    return c;
}
function nearPose(k,image,key,start,meters){
    const hit=fitMotion(key.features,image,k,start);
    if(!hit)return null;
    const [x,y,z,a,b,c]=hit.fit;
    if(Math.hypot(x,y,z)*meters>.05||Math.hypot(a,b,c)>.10)return null;
    start.translateLocal(x,y,z);start.rotateLocal(a*rad,b*rad,c*rad);
    const seen=checkIndependent(key.checks,image,k,start);
    if(!seen)return null;
    return {camera:start,seen,inliers:hit.inliers};
}
export class NativeReturn {
    constructor(log={}){
        this.log=log;
        log.trials??=0;log.hits??=0;log.applied??=0;log.samples??=[];
        this.reset();
    }
    reset(){
        this.last=this.key=this.proposal=null;
        this.active=false;this.until=0;this.fast=-Infinity;
    }
    apply(image,k,camera,stage,meters,ms){
        if(!(meters>0&&Number.isFinite(ms)))return false;
        const old=this.last,current=snapshot(camera,ms);
        if(old&&ms<=old.ms)return false;
        if(old&&ms-old.ms>250)this.reset();
        const prev=this.last;
        this.last=current;
        const dt=prev?(ms-prev.ms)*.001:1;
        const travel=prev?current.p.distance(prev.p)*meters/dt:0;
        const turn=prev?rotation(current.q,prev.q)/dt:0;
        if(travel>.32||turn>1.15){
            this.fast=ms;this.proposal=null;
            if(this.key){this.active=true;this.until=ms+2400}
            return false;
        }
        if(!this.active||ms>this.until){
            this.active=false;this.proposal=null;
            if((!this.key||ms-this.key.ms>350)&&travel<.095&&turn<.37){
                // A physical observation only, never a predicted or corrected pose.
                this.key={...current,features:seed(image,k,camera,stage,sites(image,9,9,.1)),
                    checks:seed(image,k,camera,stage,sites(image,8,8,.15))};
            }
            return false;
        }
        const key=this.key;
        if(!key||key.features.length<16||key.checks.length<12||ms-this.fast<65||
           travel>.17||turn>.55||rotation(key.q,current.q)>.25)return false;
        // Allow an approach past the acquisition radius only while the
        // same wood has continuously passed both independent checks.
        const tracking=this.proposal?.confirmed&&ms-this.proposal.current.ms<=180;
        if(current.p.distance(key.p)*meters>(tracking?.24:.13))return false;
        const previous=this.proposal;
        const prior=previous&&ms-previous.current.ms<=180?progress(previous.current,current,previous.fitted):null;
        let start=prior??progress(key,key,key);
        this.log.trials++;
        let result=nearPose(k,image,key,start,meters);
        if(!prior&&!result){
            // A real return is seldom exactly centered. Move the starting
            // point along the desk before fitting the full pose again.
            const across=key.q.transformVector(pc.Vec3.RIGHT);
            across.addScaled(stage.up,-across.dot(stage.up)).normalize();
            for(const dx of [-.017,.017]){
                const near=progress(key,key,key);
                near.setPosition(key.p.clone().addScaled(across,dx/meters));
                result=nearPose(k,image,key,near,meters);
                if(result)break;
            }
        }
        if(!result){this.proposal=null;return false;}
        const fitted=snapshot(result.camera,ms);
        const distance=current.p.distance(fitted.p)*meters,angle=rotation(current.q,fitted.q);
        if(distance>.095||angle>.17||(distance<.007&&angle<.015)){this.proposal=null;return false}
        this.log.hits++;
        this.proposal={current,fitted};
        if(!prior)return false;
        const check=progress(previous.current,current,previous.fitted);
        if(check.getPosition().distance(fitted.p)*meters>.008||rotation(check.getRotation(),fitted.q)>.013)return false;
        this.proposal.confirmed=true;camera.setPosition(fitted.p);camera.setRotation(fitted.q);
        // Keep testing the original wood while the live view still verifies it.
        this.until=ms+2400;
        this.log.applied++;
        if(this.log.samples.length<60)this.log.samples.push({ms,mm:distance*1000,degrees:angle*rad,seen:result.seen,inliers:result.inliers});
        return true;
    }
}
