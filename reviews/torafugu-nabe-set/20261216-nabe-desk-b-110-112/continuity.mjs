import {pc, seed, matchPoint} from '../20261209-nabe-desk-b-082-084/wood-patches.mjs';

// Short, visually confirmed poses after a desk solver misses a frame. A bridge
// never becomes a new keyframe, and never extends the expiry of the last pose.
const lifetime=300, minInliers=7, cols=5, rows=5, maxResidual=1.25;
const rimAngleLimit=.036, minFraction=.68, stepLimit=.018;

function solve(samples){
    // First-order reprojection of world points under local translation and
    // rotation of the camera. Six unknowns, two rows per image point.
    const m=Array.from({length:6},()=>new Float64Array(7));
    for(const sample of samples)for(const r of [sample.u,sample.v])
        for(let i=0;i<6;i++)for(let j=0;j<7;j++)m[i][j]+=r[i]*r[j];
    for(let i=0;i<6;i++){
        let p=i;
        for(let j=i+1;j<6;j++)if(Math.abs(m[j][i])>Math.abs(m[p][i]))p=j;
        [m[p],m[i]]=[m[i],m[p]];
        const scale=m[i][i];
        if(Math.abs(scale)<1e-7)return null;
        for(let j=i;j<7;j++)m[i][j]/=scale;
        for(let r=0;r<6;r++)if(r!==i){
            const mul=m[r][i];
            for(let j=i;j<7;j++)m[r][j]-=mul*m[i][j];
        }
    }
    return m.map(row=>row[6]);
}
function residual(row,x){
    let v=-row[6];
    for(let i=0;i<6;i++)v+=row[i]*x[i];
    return v;
}
function robustPose(matches){
    const required=Math.max(minInliers,Math.ceil(matches.length*minFraction));
    while(matches.length>=required){
        const fit=solve(matches);
        if(!fit||!fit.every(Number.isFinite))return null;
        let worst=0,max=0;
        for(let i=0;i<matches.length;i++){
            const r=matches[i],e=Math.hypot(residual(r.u,fit),residual(r.v,fit));
            if(e>max){worst=i;max=e;}
        }
        if(max<=maxResidual){
            if(new Set(matches.map(m=>m.region)).size<3)return null;
            return {fit,max,count:matches.length};
        }
        matches.splice(worst,1);
    }
    return null;
}

export class WoodContinuity {
    constructor(log={}){
        this.log=log;
        log.attempts??=0;log.accepted??=0;log.reasons??={};log.samples??=[];
        this.reference=new pc.GraphNode();
        this.predicted=new pc.GraphNode();
        this.reset();
    }
    reset(){this.frame=null;this.refs=null;this.origin=-Infinity;this.last=-Infinity;}
    remember(image,k,camera,stage,exposure){
        this.reset();
        if(!Number.isFinite(exposure))return;
        this.reference.setPosition(camera.getPosition());this.reference.setRotation(camera.getRotation());
        this.predicted.setPosition(camera.getPosition());this.predicted.setRotation(camera.getRotation());
        this.origin=this.last=exposure;
        this.frame=image;this.stage=stage;
    }
    bridge(image,k,camera,meters,exposure){
        const age=exposure-this.origin, log=this.log;
        log.attempts++;
        const reject=reason=>{log.reasons[reason]=(log.reasons[reason]??0)+1;return false;};
        if(!(age>0&&age<=lifetime&&exposure>this.last&&exposure-this.last<=115&&meters>0))return reject('expired');
        if(!this.refs){
            const sites=[];
            for(let i=0;i<cols;i++)for(let j=0;j<rows;j++)
                sites.push([image.width*(.12+.76*i/(cols-1)),image.height*(.12+.76*j/(rows-1))]);
            this.refs=seed(this.frame,k,this.reference,this.stage,sites);
            this.frame=null;
        }
        const cam=this.predicted, view=cam.getWorldTransform().clone().invert(), matches=[];
        for(const ref of this.refs){
            const h=matchPoint(ref,image,k,view);
            if(!h)continue;
            const x=h.x-k.cx,y=h.y-k.cy,d=-view.transformPoint(ref.points[6]).z;
            if(!(d>0))continue;
            matches.push({region:(x>=0?1:0)+(y>=0?2:0),
                u:[-k.fx/d,0,-x/d,x*y/k.fy,k.fx+x*x/k.fx,-y*k.fx/k.fy,h.dx],
                v:[0,k.fy/d,-y/d,k.fy+y*y/k.fy,x*y/k.fx,x*k.fy/k.fx,h.dy]});
        }
        const n=matches.length;
        const result=robustPose(matches);
        if(!result)return reject(n<minInliers?'few-points':'inconsistent');
        const [x,y,z,a,b,c]=result.fit;
        if(Math.hypot(x,y,z)*meters>stepLimit||Math.hypot(a,b,c)>rimAngleLimit)return reject('motion');
        const d=180/Math.PI;
        cam.translateLocal(x,y,z);cam.rotateLocal(a*d,b*d,c*d);
        if(cam.getPosition().distance(this.reference.getPosition())*meters>.045){
            this.reset();return reject('distance');
        }
        camera.setPosition(cam.getPosition());camera.setRotation(cam.getRotation());
        this.last=exposure;log.accepted++;
        if(log.samples.length<120)log.samples.push({exposure,ageMs:Math.round(age),matches:n,inliers:result.count,maxPx:result.max});
        return true;
    }
}
