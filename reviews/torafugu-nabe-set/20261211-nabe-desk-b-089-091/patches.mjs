import {pc} from '../20261121-brush-alva-blippar-v007/model.mjs';
import {photoPose} from '../20261208-nabe-iphone-grain-anchor-v073/photo-pose.mjs';
import {rotatedPose, unpack} from '../20261208-nabe-desk-recovery-v074/local-desk.mjs';

const offsets = [];
for (let y = -4; y <= 4; y += 2) {
    for (let x = -4; x <= 4; x += 2) offsets.push([x, y]);
}
const dimensions = new WeakMap();

function planePoint(ref, k, x, y) {
    const ray = ref.view.q.transformVector(new pc.Vec3((4*x+1-k.cx)/k.fx, (k.cy-4*y-1)/k.fy, -1));
    const distance = ref.origin.clone().sub(ref.view.p).dot(ref.normal) / ray.dot(ref.normal);
    return distance > 0 ? ref.view.p.clone().addScaled(ray, distance) : null;
}

// Store the neighbourhood in desk coordinates so it can be sampled from a
// different angle. All centres already passed the native multiview desk check.
function templates(ref, k) {
    if (dimensions.has(ref)) return dimensions.get(ref);
    const {w,h,gray} = ref.frame;
    const groups = [[], [], [], []];
    for (const anchor of [...ref.points, ...ref.reserve]) {
        const {x,y} = anchor.f;
        if (x < 5 || y < 5 || x >= w-5 || y >= h-5) continue;
        const values = offsets.map(([dx,dy]) => gray[(y+dy)*w+x+dx]);
        const mean = values.reduce((sum,v) => sum+v,0) / values.length;
        const pattern = values.map(v => v-mean);
        const energy = Math.hypot(...pattern);
        if (energy < 18) continue;
        const right = planePoint(ref,k,x+1,y), down = planePoint(ref,k,x,y+1);
        if (!right || !down) continue;
        groups[anchor.sector].push({point:anchor.point, right, down, pattern:pattern.map(v => v/energy), energy, ref});
    }
    for (const group of groups) group.sort((a,b) => b.energy-a.energy);
    const result = [];
    for (let i=0; i<8; i++) for (const group of groups) if (group[i]) result.push(group[i]);
    dimensions.set(ref,result);
    return result;
}

function project(inverse, point, k) {
    const v = inverse.transformPoint(point);
    if (v.z >= -1e-5) return null;
    return [(k.cx-k.fx*v.x/v.z-1)/4, (k.cy+k.fy*v.y/v.z-1)/4];
}

function match(t, inverse, frame, k, radius) {
    const center=project(inverse,t.point,k), right=project(inverse,t.right,k), down=project(inverse,t.down,k);
    if (!center || !right || !down) return null;
    const [u,v]=center, {w,h,gray}=frame;
    if (u < -radius || v < -radius || u > w+radius || v > h+radius) return null;
    const ax=right[0]-u, ay=right[1]-v, bx=down[0]-u, by=down[1]-v;
    const determinant=ax*by-ay*bx;
    if (determinant < .20 || determinant > 5) return null;
    const mx=Math.ceil(4*(Math.abs(ax)+Math.abs(bx)))+1, my=Math.ceil(4*(Math.abs(ay)+Math.abs(by)))+1;
    const x0=Math.max(mx,Math.round(u)-radius), x1=Math.min(w-1-mx,Math.round(u)+radius);
    const y0=Math.max(my,Math.round(v)-radius), y1=Math.min(h-1-my,Math.round(v)+radius);
    if (x1 < x0 || y1 < y0) return null;
    const warp=offsets.map(([x,y])=>{
        const sx=ax*x+bx*y, sy=ay*x+by*y, ix=Math.floor(sx), iy=Math.floor(sy);
        return [iy*w+ix,sx-ix,sy-iy];
    });
    function score(x,y) {
        let sum=0, square=0, dot=0;
        const base=y*w+x;
        for (let i=0;i<warp.length;i++) {
            const [pos,fx,fy]=warp[i], p=base+pos;
            const a=gray[p]+fx*(gray[p+1]-gray[p]), b=gray[p+w]+fx*(gray[p+w+1]-gray[p+w]);
            const val=a+fy*(b-a);
            sum+=val; square+=val*val; dot+=t.pattern[i]*val;
        }
        const variance=square-sum*sum/warp.length;
        return variance>100 ? dot/Math.sqrt(variance) : -1;
    }
    let best=-1, second=-1, bestX=0, bestY=0;
    const stride=radius>8?2:1;
    const peaks=[];
    for (let y=y0;y<=y1;y+=stride) {
        for (let x=x0;x<=x1;x+=stride) {
            const s=score(x,y);
            if(s>.55) peaks.push([x,y,s]);
            if(s>best){best=s;bestX=x;bestY=y;}
        }
    }
    if(best<.65)return null;
    const cx=bestX,cy=bestY;
    if(stride>1)for(let y=Math.max(y0,cy-1);y<=Math.min(y1,cy+1);y++){
        for(let x=Math.max(x0,cx-1);x<=Math.min(x1,cx+1);x++){
            const s=score(x,y);
            if(s>best){best=s;bestX=x;bestY=y;}
        }
    }
    if(best<.82)return null;
    for(const [x,y,s] of peaks) if((x-bestX)**2+(y-bestY)**2>6)second=Math.max(second,s);
    if(best-second<.055)return null;
    function subpixel(a,b) {
        const curve=a+b-2*best;
        return curve<-.008?Math.max(-.5,Math.min(.5,(a-b)/(2*curve))):0;
    }
    const x=bestX+(bestX>x0&&bestX<x1?subpixel(score(bestX-1,bestY),score(bestX+1,bestY)):0);
    const y=bestY+(bestY>y0&&bestY<y1?subpixel(score(bestX,bestY-1),score(bestX,bestY+1)):0);
    return {u:4*x+1,v:4*y+1,sector:(x>w/2?1:0)+(y>h/2?2:0),point:t.point,ref:t.ref,score:best};
}

function fitFrame(refs, frame, k, position, rotation, radius, meters, sensorRotation, fixedRotation=false) {
    const inverse=new pc.Mat4().setTRS(position,rotation,pc.Vec3.ONE).invert();
    const hits=[];
    for(const ref of refs) {
        for(const template of templates(ref,k)) {
            const hit=match(template,inverse,frame,k,radius);
            if(hit)hits.push(hit);
        }
    }
    hits.sort((a,b)=>b.score-a.score);
    const unique=[];
    for(const h of hits){
        if(unique.some(p=>p.point.distance(h.point)*meters<.009 || (p.u-h.u)**2+(p.v-h.v)**2<36))continue;
        unique.push(h);
    }
    if(unique.length<9)return null;
    const base=refs[0];
    for(const h of unique){
        const delta=h.point.clone().sub(base.origin);
        h.X=delta.dot(base.ex)/base.depth;
        h.Y=delta.dot(base.ey)/base.depth;
    }
    const fit=fixedRotation?null:photoPose(unique,k,frame.w*4,frame.h*4);
    let pose=fit?{...unpack(base,fit),count:fit.count,medianErrorPx:fit.medianErrorPx}:null;
    if(sensorRotation && (!pose || Math.abs(pose.q.dot(rotation))<.9995)) {
        const constrained=rotatedPose(unique,rotation,{p:position},k);
        if(constrained)pose=constrained;
        else if(fixedRotation || !pose || Math.abs(pose.q.dot(rotation))<.9962)return null;
    }
    if(!pose || pose.p.clone().sub(base.origin).dot(base.normal)<=0)return null;
    // Validate the actual returned pose, including its support in distinct
    // native photographs. A repeated patch or a moving foreground is insufficient.
    const inliers=unique.filter(h=>{
        const uv=project(pose.inv,h.point,k);
        return uv && Math.hypot(4*uv[0]+1-h.u,4*uv[1]+1-h.v)<2.7;
    });
    const sources=new Set(inliers.map(h=>h.ref)).size;
    const span=key=>Math.max(...inliers.map(h=>h[key]))-Math.min(...inliers.map(h=>h[key]));
    if(inliers.length<9 || inliers.length<unique.length*.67 || sources<Math.min(2,refs.length) ||
        new Set(inliers.map(h=>h.sector)).size<3 || span('u')<frame.w*.85 || span('v')<frame.h*.73)return null;
    return {...pose,source:'desk-multiview',count:inliers.length,views:sources};
}


export {fitFrame,project,templates};
