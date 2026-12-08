// The desk's coordinates come only from a confirmed native pose and the placed
// plane. A recovery image may update the camera, but never creates new landmarks.
import {pc} from '../20261121-brush-alva-blippar-v007/model.mjs';
import {sampleImage,features} from '../20261207-nabe-startup-070-072/corners.mjs';
import {photoPose} from '../20261208-nabe-iphone-grain-anchor-v073/photo-pose.mjs';
const stride=4,vec=(x,y,z)=>new pc.Vec3(x,y,z);
function patchMatch(f,frame,u,v,radius){
    const {w,h,gray}=frame,x0=Math.round((u-1)/stride),y0=Math.round((v-1)/stride);
    const side=2*radius+1,scores=new Float32Array(side*side).fill(-2);
    let peak=-2,ix=0,iy=0;
    for(let dy=-radius;dy<=radius;dy++)for(let dx=-radius;dx<=radius;dx++){
        const x=x0+dx,y=y0+dy;
        if(x<2||x>=w-2||y<2||y>=h-2)continue;
        let sum=0,sq=0,ab=0,n=0;
        for(let j=-2;j<=2;j++)for(let i=-2;i<=2;i++){
            const val=gray[(y+j)*w+x+i];sum+=val;sq+=val*val;ab+=val*f.pattern[n++];
        }
        const e=sq-sum*sum/25,s=e>40?ab/Math.sqrt(f.energy*e):-2;
        scores[(dy+radius)*side+dx+radius]=s;
        if(s>peak){peak=s;ix=dx;iy=dy;}
    }
    if(peak<.84)return null;
    let alt=-2;
    for(let j=-radius;j<=radius;j++)for(let i=-radius;i<=radius;i++)
        if((i-ix)**2+(j-iy)**2>2)alt=Math.max(alt,scores[(j+radius)*side+i+radius]);
    if(peak-alt<.055)return null;
    function offset(a,b){
        const curve=a+b-2*peak;
        return a>-1&&b>-1&&curve<-.002?Math.max(-.5,Math.min(.5,(a-b)/(2*curve))):0;
    }
    const p=(iy+radius)*side+ix+radius;
    const sx=Math.abs(ix)<radius?offset(scores[p-1],scores[p+1]):0,sy=Math.abs(iy)<radius?offset(scores[p-side],scores[p+side]):0;
    return {u:(x0+ix+sx)*stride+1,v:(y0+iy+sy)*stride+1};
}
// Keep additional separated real corners for partial occlusion or foreshortening.
// They still refer to the same native reference photograph and fixed desk plane.
function reserveCorners(frame, used) {
    const {w,h,gray}=frame,cw=Math.floor(w*.62),ch=Math.floor(h*.62);
    const all=[];
    for (const oy of [0,h-ch]) for (const ox of [0,w-cw]) {
        const crop=new Uint8Array(cw*ch);
        for (let y=0;y<ch;y++) crop.set(gray.subarray((y+oy)*w+ox,(y+oy)*w+ox+cw),y*cw);
        for (const f of features({w:cw,h:ch,gray:crop},true)) {
            const x=f.x+ox,y=f.y+oy;
            all.push({...f,x,y,quadrant:(x>=w/2?1:0)+(y>=h/2?2:0),reserve:true});
        }
    }
    const fresh=[],counts=[0,0,0,0];
    for (const f of all.sort((a,b)=>b.energy-a.energy)) {
        if (counts[f.quadrant]>=9) continue;
        const near=p=>(p.x-f.x)**2+(p.y-f.y)**2<30;
        if (used.some(near)||fresh.some(near)) continue;
        fresh.push(f);counts[f.quadrant]++;
    }
    return fresh;
}
function photograph(image,k,camera,stage,meters){
    const eye=camera.getPosition(),origin=stage.getPosition().clone(),normal=stage.up.clone().normalize();
    const ex=stage.right.clone().normalize(),ey=normal.clone().cross(normal,ex).normalize();
    const depth=origin.distance(eye),height=origin.clone().sub(eye).dot(normal),world=camera.getWorldTransform();
    if(!(depth>0&&height<0&&meters>0))return null;
    const frame=sampleImage(image),main=features(frame,true),points=[],reserve=[];
    for(const f of [...main,...reserveCorners(frame,main)]){
        const u=f.x*stride+1,v=f.y*stride+1,ray=world.transformVector(vec((u-k.cx)/k.fx,(k.cy-v)/k.fy,-1));
        const distance=height/normal.dot(ray);
        if(!(distance>0&&distance<depth*2.5))continue;
        const point=eye.clone().addScaled(ray,distance),off=point.clone().sub(origin);
        if(off.length()*meters>.55)continue;
        (f.reserve?reserve:points).push({f,point,X:off.dot(ex)/depth,Y:off.dot(ey)/depth,sector:f.quadrant});
    }
    if(points.length+reserve.length<8||new Set([...points,...reserve].map(p=>p.sector)).size<3)return null;
    return {origin,ex,ey,normal,depth,points,reserve,frame};
}
export function unpack(ref,pose){
    const {r1,r2,r3,t}=pose;
    const map=(a,b,c)=>ref.ex.clone().mulScalar(a).addScaled(ref.ey,b).addScaled(ref.normal,c);
    const mul=(r,v)=>r[0]*v[0]+r[1]*v[1]+r[2]*v[2];
    const pos=ref.origin.clone().addScaled(map(-mul(r1,t),-mul(r2,t),-mul(r3,t)),ref.depth);
    const right=map(r1[0],r2[0],r3[0]),up=map(-r1[1],-r2[1],-r3[1]),back=map(-r1[2],-r2[2],-r3[2]);
    const matrix=new pc.Mat4();matrix.set([right.x,right.y,right.z,0,up.x,up.y,up.z,0,back.x,back.y,back.z,0,pos.x,pos.y,pos.z,1]);
    return {p:pos,q:new pc.Quat().setFromMat4(matrix),inv:matrix.clone().invert()};
}
// With an independently observed rotation, matching points constrain translation
// through two calibrated ray equations per point. Reproject in the current exposure.
export function rotatedPose(matches,q,last,k){
    if(!q||matches.length<7)return null;
    const inverse=q.clone().invert(),points=matches.map(m=>{
        const ray=inverse.transformVector(m.point.clone().sub(last.p));
        const x=(m.u-k.cx)/k.fx,y=(k.cy-m.v)/k.fy;
        return {...m,ray,x,y,bx:ray.x+x*ray.z,by:ray.y+y*ray.z};
    });
    function translation(p){
        const n=p.length,mean=key=>p.reduce((s,g)=>s+g[key],0)/n;
        const x=mean('x'),y=mean('y'),bx=mean('bx'),by=mean('by');
        let a=0,b=0;
        for(const r of p){a+=(r.x-x)*(r.bx-bx)+(r.y-y)*(r.by-by);b+=(r.x-x)**2+(r.y-y)**2;}
        if(b/n<.006)return null;
        const dz=a/b;return vec(bx-x*dz,by-y*dz,dz);
    }
    const residual=(p,d)=>{const z=d.z-p.ray.z;return z>0?Math.hypot(k.fx*((p.ray.x-d.x)/z-p.x),k.fy*((p.ray.y-d.y)/z-p.y)):Infinity;};
    let best=[],cost=Infinity;
    function check(p){
        const d=translation(p);if(!d)return;
        const ok=points.filter(v=>residual(v,d)<2.5),sum=ok.reduce((s,v)=>s+residual(v,d),0);
        if(ok.length>best.length||ok.length===best.length&&sum<cost){best=ok;cost=sum;}
    }
    check(points);
    if(best.length<points.length)for(let a=0;a<points.length;a+=2)for(let b=a+1;b<points.length;b+=3){
        if(points[a].sector!==points[b].sector)check([points[a],points[b]]);
    }
    if(best.length<Math.max(7,Math.ceil(points.length*.68))||new Set(best.map(p=>p.sector)).size<3)return null;
    const d=translation(best);if(!d)return null;
    const errors=best.map(p=>residual(p,d)).sort((a,b)=>a-b),mid=errors[errors.length>>1];
    if(mid>1.5||errors[Math.floor(errors.length*.8)]>2.3)return null;
    const p=last.p.clone().add(q.transformVector(d)),inv=new pc.Mat4().setTRS(p,q,pc.Vec3.ONE).invert();
    return {p,q,inv,count:best.length,medianErrorPx:mid};
}
export class LocalDesk{
    constructor(stats){this.stats=stats;this.refs=[];this.last=null;this.lastPhoto=-Infinity;}
    retain(ref){
        ref.view=this.last;
        const pool=[...this.refs,ref];
        if(pool.length===1){this.refs=pool;return;}
        const kept=new Set([pool[0],ref]);
        // Preserve different measured viewpoints, including the left edge of
        // a sweep after the phone has lingered on the right. Always keep the
        // first placement and the most recent native reference.
        const distance=(a,b)=>a.p.distance(b.p)*this.meters+
            .45*Math.acos(Math.min(1,Math.abs(a.q.dot(b.q))));
        while(kept.size<5){
            let next=null,best=.035;
            for(const item of pool){
                if(kept.has(item))continue;
                const nearest=Math.min(...Array.from(kept,r=>distance(item.view,r.view)));
                if(nearest>best){next=item;best=nearest;}
            }
            if(!next)break;
            kept.add(next);
        }
        this.refs=pool.filter(r=>kept.has(r));
    }
    observe(image,k,camera,stage,meters,now,attitude){
        this.meters=meters;
        this.last={p:camera.getPosition().clone(),q:camera.getRotation().clone(),inv:camera.getWorldTransform().clone().invert(),time:now};
        this.registration=attitude?{id:attitude.id,q:this.last.q.clone().mul(attitude.q.clone().invert())}:null;
        if(now-this.lastPhoto<(this.refs.length?245:85))return;
        this.lastPhoto=now;
        const ref=photograph(image,k,camera,stage,meters);
        if(ref){
            this.retain(ref);this.stats.captured++;this.stats.maxPatches=Math.max(this.stats.maxPatches,ref.points.length);
        }
    }
    registeredAttitude(attitude){
        return attitude && this.registration?.id===attitude.id ?
            this.registration.q.clone().mul(attitude.q).normalize() : null;
    }
    locate(ref,frame,k,width,height,last,dt,q,detail,minPoints=7){
        const predicted=q?new pc.Mat4().setTRS(last.p,q,pc.Vec3.ONE).invert():last.inv;
        const found=[];
        for(const group of [ref.points,ref.reserve]){
            for(const p of group){
                const v=predicted.transformPoint(p.point);
                if(v.z>=-.01*ref.depth)continue;
                const u=k.cx-k.fx*v.x/v.z,y=k.cy+k.fy*v.y/v.z;
                const match=patchMatch(p.f,frame,u,y,group===ref.reserve?8:(dt>90?8:5));
                if(match)found.push({X:p.X,Y:p.Y,sector:p.sector,point:p.point,...match});
            }
            const sectors=new Set(found.map(p=>p.sector)).size;
            if(found.length>=detail.points){detail.points=found.length;detail.sectors=sectors;}
            if(found.length<minPoints || sectors<3)continue;
            if(minPoints>=10){
                const u=found.map(v=>v.u),v=found.map(v=>v.v);
                if(Math.max(...u)-Math.min(...u)<=.24*width||Math.max(...v)-Math.min(...v)<=.20*height)continue;
            }
            detail.reason='geometry';
            const fit=photoPose(found,k,width,height);
            let pose=fit?{...unpack(ref,fit),count:fit.count,medianErrorPx:fit.medianErrorPx}:null;
            if(q&&(!pose||Math.abs(pose.q.dot(q))<.9997))pose=rotatedPose(found,q,last,k);
            if(!pose||pose.count<minPoints)continue;
            detail.reason='pose-distance';
            const turn=Math.abs(pose.q.dot(last.q)),shift=pose.p.distance(last.p)*this.meters;
            if(!(turn>.985&&shift<Math.min(.15,.028+.0010*dt)&&pose.p.clone().sub(ref.origin).dot(ref.normal)>0))continue;
            pose.usedReserve=group===ref.reserve;
            return pose;
        }
        return null;
    }
}
