import {pc} from '../20261121-brush-alva-blippar-v007/model.mjs';

const stencil=[[-2,-2],[0,-2],[2,-2],[-1,-1],[1,-1],[-2,0],[0,0],[2,0],[-1,1],[1,1],[-2,2],[0,2],[2,2]];

function sample(data,w,x,y){
    const ix=Math.floor(x),iy=Math.floor(y),fx=x-ix,fy=y-iy,i=iy*w+ix;
    const a=data[i]+fx*(data[i+1]-data[i]),b=data[i+w]+fx*(data[i+w+1]-data[i+w]);
    return a+fy*(b-a);
}

// The intersection of a ray with a plane displaced along its normal is affine
// in height. Project the same physical neighbourhood into both older images.
function trajectory(view,previous,k,stage,meters,x,y){
    const ray=view.q.transformVector(new pc.Vec3((4*x+1-k.cx)/k.fx,(k.cy-4*y-1)/k.fy,-1));
    const den=ray.dot(stage.up);
    if(den>=-.12)return null;
    const range=stage.getPosition().clone().sub(view.p).dot(stage.up)/den;
    if(range*meters<.12 || range*meters>1.8)return null;
    const near=previous.inv.transformPoint(view.p.clone().addScaled(ray,range));
    const delta=previous.inv.transformVector(ray).mulScalar(.001/(meters*den));
    return [near.x,near.y,near.z,delta.x,delta.y,delta.z];
}
function correspondence(feature,live,older,k,stage,meters){
    const {x,y}=feature,{w,gray}=live.frame;
    const values=stencil.map(([dx,dy])=>gray[(y+dy)*w+x+dx]);
    const mean=values.reduce((a,b)=>a+b,0)/values.length;
    const pattern=values.map(v=>v-mean),norm=Math.hypot(...pattern);
    if(norm<14)return null;
    const paths=older.map(previous=>stencil.map(([dx,dy])=>trajectory(live.view,previous.view,k,stage,meters,x+dx,y+dy)));
    if(paths.some(group=>group.some(p=>p===null)))return null;
    function score(height,index){
        const {w,h,gray}=older[index].frame;
        let sum=0,sq=0,cross=0;
        for(let i=0;i<stencil.length;i++){
            const p=paths[index][i],z=p[2]+height*p[5];
            if(z>=-.001)return -1;
            const u=(k.cx-1-k.fx*(p[0]+height*p[3])/z)/4;
            const v=(k.cy-1+k.fy*(p[1]+height*p[4])/z)/4;
            if(u<0||v<0||u>=w-1||v>=h-1)return -1;
            const val=sample(gray,w,u,v);
            sum+=val;sq+=val*val;cross+=val*pattern[i];
        }
        const energy=sq-sum*sum/pattern.length;
        return energy>90?cross/(norm*Math.sqrt(energy)):-1;
    }
    const scores=[];
    for(let mm=-54;mm<=54;mm+=3){
        const a=score(mm,0),b=score(mm,1);
        scores.push(.5*(a+b)-.15*Math.abs(a-b));
    }
    const peak=Math.max(...scores),i=scores.indexOf(peak);
    if(peak<.89||i<1||i>=scores.length-1)return null;
    if(scores.some((s,j)=>Math.abs(j-i)>=5 && s>peak-.008))return null;
    const curve=scores[i-1]+scores[i+1]-2*peak;
    const sub=curve<-.00001?Math.max(-.5,Math.min(.5,(scores[i-1]-scores[i+1])/(2*curve))):0;
    return -54+(i+sub)*3;
}

export function refinePlane(live,history,k,stage,meters,features,fit){
    const viable=history.filter(v=>v.frame.w===live.frame.w&&v.frame.h===live.frame.h&&
        Math.abs(v.view.q.dot(live.view.q))>.966 && live.view.p.distance(v.view.p)*meters>=.048 &&
        live.view.p.distance(v.view.p)*meters<.23);
    if(viable.length<2)return null;
    const ranked=viable.sort((a,b)=>b.view.p.distance(live.view.p)-a.view.p.distance(live.view.p));
    const second=ranked.find(v=>v.view.p.distance(ranked[0].view.p)*meters>.023);
    if(!second)return null;
    const older=[ranked[0],second],origin=stage.getPosition(),normal=stage.up,points=[];
    for(const f of features(live.frame)){
        const ray=live.view.q.transformVector(new pc.Vec3((4*f.x+1-k.cx)/k.fx,(k.cy-4*f.y-1)/k.fy,-1));
        const den=ray.dot(normal);
        if(den>=-.12)continue;
        const base=origin.clone().sub(live.view.p).dot(normal)/den;
        const local=live.view.p.clone().addScaled(ray,base).sub(origin).mulScalar(meters);
        if(local.length()<.135 || local.length()>.65)continue;
        const height=correspondence(f,live,older,k,stage,meters);
        if(height===null)continue;
        local.addScaled(ray,.001*height/den);
        const x=local.dot(stage.right),z=local.dot(stage.forward);
        points.push({x,z,y:height*.001,sector:(x>=0?1:0)+(z>=0?2:0)});
    }
    if(points.length<10)return null;
    const result=fit(points);
    return result?.inliers>=9 && result.medianResidualMm<=3.2?{...result,method:'two-baseline-depth-sweep'}:null;
}
