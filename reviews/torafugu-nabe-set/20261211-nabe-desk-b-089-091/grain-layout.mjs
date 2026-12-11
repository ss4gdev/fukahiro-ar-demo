import {pc} from '../20261121-brush-alva-blippar-v007/model.mjs';
import {templates,project,fitFrame} from './patches.mjs';

// A whole piece of wood can be distinctive even when each small grain is
// repeated. Score their layout together, then verify independent subpixel
// correspondences against the original desk plane.
const taps=[[6,-2,-2],[8,2,-2],[12,0,0],[16,-2,2],[18,2,2]];
function layout(ref,inverse,k,frame){
    const points=[];
    for(const t of templates(ref,k)){
        const center=project(inverse,t.point,k),right=project(inverse,t.right,k),down=project(inverse,t.down,k);
        if(!center||!right||!down)continue;
        const [x,y]=center, ax=right[0]-x,ay=right[1]-y,bx=down[0]-x,by=down[1]-y;
        const area=ax*by-ay*bx;
        if(area<.25||area>4)continue;
        const values=taps.map(([i])=>t.pattern[i]);
        const mean=values.reduce((a,b)=>a+b,0)/values.length;
        const centered=values.map(v=>v-mean),energy=Math.hypot(...centered);
        if(energy<.13)continue;
        const samples=taps.map(([,dx,dy],i)=>{
            const u=x+dx*ax+dy*bx,v=y+dx*ay+dy*by;
            return {u:Math.round(u),v:Math.round(v),weight:centered[i]/energy};
        });
        const us=samples.map(t=>t.u),vs=samples.map(t=>t.v);
        const local=inverse.transformPoint(t.point),depth=-local.z;
        points.push({samples:samples.map(t=>({...t,index:t.v*frame.w+t.u})),
            depth,nx:local.x/depth,ny:local.y/depth,
            left:-Math.min(...us),right:frame.w-1-Math.max(...us),top:-Math.min(...vs),bottom:frame.h-1-Math.max(...vs)});
        if(points.length===18)break;
    }
    return points;
}
// For a proposed displacement of the table origin, solve the camera shift
// tangent to the table. Near and far wood then move by different pixel amounts.
// Final subpixel fitting independently solves all three translation components.
function cameraShift(pivot,normal,k,x,y){
    const u=-pivot.x/pivot.z+4*x/k.fx,v=-pivot.y/pivot.z-4*y/k.fy;
    const depth=normal.dot(pivot)/(normal.x*u+normal.y*v-normal.z);
    return depth>0?{x:pivot.x-u*depth,y:pivot.y-v*depth,z:pivot.z+depth}:null;
}
function shiftScore(points,frame,k,translation){
    if(!translation)return -1;
    const gray=frame.gray;
    let count=0,score=0;
    for(const t of points){
        const depth=t.depth+translation.z;
        if(depth<=0)continue;
        const x=Math.round((-translation.x-t.nx*translation.z)*k.fx/(4*depth));
        const y=Math.round((translation.y+t.ny*translation.z)*k.fy/(4*depth));
        if(x<t.left||x>t.right||y<t.top||y>t.bottom)continue;
        const shift=y*frame.w+x;
        let sum=0,square=0,dot=0;
        for(const s of t.samples){
            const v=gray[s.index+shift];
            sum+=v;square+=v*v;dot+=s.weight*v;
        }
        const variance=square-sum*sum/5;
        if(variance<35)continue;
        score+=Math.max(-.4,dot/Math.sqrt(variance));count++;
    }
    return count>=8 ? score/count-.013*Math.max(0,14-count) : -1;
}
function peaks(points,frame,k,wide,pivot,normal){
    const rx=wide?Math.min(45,Math.round(frame.w*.48)):6,ry=wide?Math.min(32,Math.round(frame.h*.24)):6;
    const candidates=[];
    for(let y=-ry;y<=ry;y+=2)for(let x=-rx;x<=rx;x+=2){
        const shift=cameraShift(pivot,normal,k,x,y),score=shiftScore(points,frame,k,shift);
        if(score>.33)candidates.push({x,y,score,shift});
    }
    candidates.sort((a,b)=>b.score-a.score);
    const peaks=[];
    for(const p of candidates){
        if(peaks.some(q=>Math.hypot(q.x-p.x,q.y-p.y)<6))continue;
        let best=p;
        for(let y=p.y-1;y<=p.y+1;y++)for(let x=p.x-1;x<=p.x+1;x++){
            const shift=cameraShift(pivot,normal,k,x,y),score=shiftScore(points,frame,k,shift);
            if(score>best.score)best={x,y,score,shift};
        }
        peaks.push(best);if(peaks.length===3)break;
    }
    return peaks.sort((a,b)=>b.score-a.score);
}
export function solveLayout(refs,frame,k,position,rotation,meters,{wide,measured,rejects}){
    const reject=reason=>{rejects[reason]=(rejects[reason]||0)+1;};
    const view=new pc.Mat4().setTRS(position,rotation,pc.Vec3.ONE).invert();
    for(const ref of refs){
        const points=layout(ref,view,k,frame);
        if(points.length<9){reject('fewPatches');continue;}
        const pivot=view.transformPoint(ref.origin),normal=view.transformVector(ref.normal);
        if(pivot.z>=-1e-5)continue;
        const [best,next]=peaks(points,frame,k,wide,pivot,normal);
        if(!best||best.score<.48){reject('weakLayout');continue;}
        if(next&&best.score-next.score<.040){reject('ambiguousLayout');continue;}
        const shift=new pc.Vec3(best.shift.x,best.shift.y,best.shift.z);
        const guess=position.clone().add(rotation.transformVector(shift));
        const pose=fitFrame([ref],frame,k,guess,rotation,wide?6:4,meters,measured,measured);
        if(pose && pose.count>=10 && pose.medianErrorPx<=1.65){
            return {...pose,source:'desk-layout',layoutScore:best.score,offset:[best.x,best.y]};
        }
        reject('geometry');
    }
    return null;
}
