import {pc} from '../20261121-brush-alva-blippar-v007/model.mjs';

const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x));
const offset=[[-4,-4],[0,-4],[4,-4],[-2,-2],[2,-2],[-4,0],[0,0],[4,0],[-2,2],[2,2],[-4,4],[0,4],[4,4]];
function light(image,x,y){
    if(x<0||y<0||x>=image.width-1||y>=image.height-1)return NaN;
    const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j,k=4*(j*image.width+i),stride=4*image.width,p=image.data;
    // The green channel is a cheap, consistent intensity sample on the tracking frames.
    return (1-v)*((1-u)*p[k+1]+u*p[k+5])+v*((1-u)*p[k+stride+1]+u*p[k+stride+5]);
}
function project(p,k){
    if(p.z>=0)return null;
    return {x:k.cx-k.fx*p.x/p.z,y:k.cy+k.fy*p.y/p.z};
}
function seed(image,k,camera,stage,sites=null){
    const eye=camera.getPosition(),up=stage.up,anchor=stage.getPosition(),height=anchor.clone().sub(eye).dot(up);
    const world=camera.getWorldTransform(),view=world.clone().invert(),center=project(view.transformPoint(anchor),k);
    if(!center)return [];
    const refs=[];
    for(const [cx,cy] of sites || [-1,0,1].flatMap(row=>[-1.5,-.5,.5,1.5].map(col=>[center.x+col*image.width*.095,center.y+row*image.height*.09]))){
        let best=null,energy=0;
        for(const dy of [-6,0,6])for(const dx of [-6,0,6]){
            const x=Math.round(cx)+dx,y=Math.round(cy)+dy;
            const values=offset.map(([a,b])=>light(image,x+a,y+b)),mean=values.reduce((a,b)=>a+b,0)/values.length;
            const contrast=values.map(v=>v-mean),sum=contrast.reduce((a,b)=>a+b*b,0);
            if(sum>energy&&sum>values.length*5**2){best={x,y,contrast,sum};energy=sum;}
        }
        if(!best)continue;
        const points=offset.map(([a,b])=>{
            const ray=world.transformVector(new pc.Vec3((best.x+a-k.cx)/k.fx,(k.cy-best.y-b)/k.fy,-1));
            const distance=height/ray.dot(up);
            if(!Number.isFinite(distance)||distance<=0||distance>3*eye.distance(anchor))return null;
            return eye.clone().add(ray.mulScalar(distance));
        });
        if(points.every(Boolean))refs.push({points,contrast:best.contrast,energy:best.sum});
    }
    return refs;
}
function matchPoint(ref,image,k,view){
    const pixels=ref.points.map(p=>project(view.transformPoint(p),k));
    if(pixels.some(p=>!p||p.x<17||p.y<17||p.x>image.width-18||p.y>image.height-18))return null;
    function score(dx,dy){
        let dot=0,sum=0,square=0;
        for(let i=0;i<pixels.length;i++){
            const p=pixels[i],v=light(image,p.x+dx,p.y+dy);
            sum+=v;square+=v*v;dot+=v*ref.contrast[i];
        }
        const energy=square-sum*sum/pixels.length;
        return energy>60?dot/Math.sqrt(energy*ref.energy):-1;
    }
    const choices=[];
    for(let dy=-12;dy<=12;dy+=2)for(let dx=-12;dx<=12;dx+=2)choices.push({dx,dy,s:score(dx,dy)});
    let best=choices.reduce((a,b)=>a.s>b.s?a:b);
    const coarse=best;
    for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
        const x=coarse.dx+dx,y=coarse.dy+dy,s=score(x,y);
        if(s>best.s)best={dx:x,dy:y,s};
    }
    if(best.s<.84||choices.some(v=>Math.hypot(v.dx-best.dx,v.dy-best.dy)>4&&v.s>best.s-.065))return null;
    if(best.s>=1-1e-5)return {...pixels[6],dx:best.dx,dy:best.dy};
    function peakOffset(before,after){
        const curvature=before-2*best.s+after;
        if(curvature>=-1e-5 || before>best.s || after>best.s)return 0;
        return clamp(.5*(before-after)/curvature,-.5,.5);
    }
    const x=best.dx,y=best.dy;
    const dx=x+peakOffset(score(x-1,y),score(x+1,y));
    const dy=y+peakOffset(score(x,y-1),score(x,y+1));
    return {...pixels[6],dx,dy};
}

export {pc,seed,matchPoint,project};
