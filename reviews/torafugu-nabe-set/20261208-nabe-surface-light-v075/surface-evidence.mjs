import {DeskPhotos as Previous} from '../20261208-nabe-desk-recovery-v074/desk-recovery.mjs';
import {pc} from '../20261121-brush-alva-blippar-v007/model.mjs';
import {solveLayout} from './point-layout.mjs';
import {sampleImage} from '../20261207-nabe-startup-070-072/corners.mjs';
const stride=4;
const vec=(x,y,z)=>new pc.Vec3(x,y,z);

export function rememberView(t,image,camera,now){
    const history=t.deskStartViews??=[];
    if(history.length&&now-history.at(-1).view.time<150)return;
    const p=camera.getPosition().clone(),q=camera.getRotation().clone();
    history.push({frame:sampleImage(image),view:{p,q,time:now,inv:camera.getWorldTransform().clone().invert()}});
    while(history.length>10||now-history[0].view.time>1900)history.shift();
}

// Reproject an independent native view into the current view assuming a fixed
// desk plane. The pixel mapping is a homography, including changes in tilt.
function align(ref,view,other,k){
    const {w,h}=ref.frame,old=other.frame,previous=other.view.inv;
    const base=previous.transformPoint(view.p),height=ref.origin.clone().sub(view.p).dot(ref.normal);
    function column(x,y){
        const ray=view.q.transformVector(vec((stride*x+1-k.cx)/k.fx,(k.cy-stride*y-1)/k.fy,-1));
        const v=previous.transformVector(ray).mulScalar(height).addScaled(base,ref.normal.dot(ray));
        return [(k.cx-1)*v.z-k.fx*v.x,(k.cy-1)*v.z+k.fy*v.y,stride*v.z];
    }
    const c=column(0,0),a=column(1,0).map((v,i)=>v-c[i]),b=column(0,1).map((v,i)=>v-c[i]);
    const pixels=new Float32Array(w*h).fill(NaN);
    for(let y=0;y<h;y++){
        let u=c[0]+b[0]*y,v=c[1]+b[1]*y,d=c[2]+b[2]*y;
        for(let x=0;x<w;x++,u+=a[0],v+=a[1],d+=a[2]){
            if(d<=1e-8)continue;
            const sx=u/d,sy=v/d,ix=Math.floor(sx),iy=Math.floor(sy);
            if(ix<0||iy<0||ix>=old.w-1||iy>=old.h-1)continue;
            const i=iy*old.w+ix,fx=sx-ix,fy=sy-iy,g=old.gray;
            pixels[y*w+x]=(1-fy)*((1-fx)*g[i]+fx*g[i+1])+fy*((1-fx)*g[i+old.w]+fx*g[i+old.w+1]);
        }
    }
    return pixels;
}
function compare(f,source,aligned){
    const {w,gray}=source,p=f.y*w+f.x;
    const stencil=[];
    let mean=0;
    for(let j=-3;j<=3;j++)for(let i=-3;i<=3;i++){
        const v=gray[p+j*w+i];mean+=v;stencil.push(v);
    }
    mean/=stencil.length;
    let energy=0;
    for(let i=0;i<stencil.length;i++){stencil[i]-=mean;energy+=stencil[i]*stencil[i];}
    if(energy<50)return 'weak';
    function corr(dx,dy){
        let sum=0,sq=0,dot=0,n=0;
        for(let j=-3;j<=3;j++)for(let i=-3;i<=3;i++){
            const v=aligned[p+(j+dy)*w+i+dx];
            sum+=v;sq+=v*v;dot+=v*stencil[n++];
        }
        const e=sq-sum*sum/n;
        return Number.isFinite(e)&&e>energy*.16&&e<energy*6.25?dot/Math.sqrt(e*energy):-2;
    }
    const at=corr(0,0);
    if(at<.73)return 'appearance';
    for(const [dx,dy] of [[-2,0],[2,0],[0,-2],[0,2],[-2,-2],[2,-2],[-2,2],[2,2]]){
        if(corr(dx,dy)>at+.035)return 'different-motion';
    }
    return 'supported';
}
// Sample separated real corners throughout each tile. The brightest corner
// in a tile may belong to an overhead light, so keep other options for the
// surface-consistency check before selecting the final landmarks.
function corners(frame,supported){
    const {w,h,gray}=frame,rows=[];
    for(let y=7;y<h-7;y+=2)for(let x=7;x<w-7;x+=2){
        let xx=0,xy=0,yy=0;
        for(let j=-2;j<=2;j++)for(let i=-2;i<=2;i++){
            const n=(y+j)*w+x+i,gx=gray[n+1]-gray[n-1],gy=gray[n+w]-gray[n-w];
            xx+=gx*gx;xy+=gx*gy;yy+=gy*gy;
        }
        const score=(xx+yy-Math.hypot(xx-yy,2*xy))/2;
        if(score>33)rows.push({x,y,score,tile:Math.floor(x*8/w)+8*Math.floor(y*8/h),quadrant:(x>=w/2?1:0)+(y>=h/2?2:0)});
    }
    const tiles=new Map(),attempts=new Map(),out=[];
    for(const f of rows.sort((a,b)=>b.score-a.score)){
        const group=tiles.get(f.tile)||[];
        if(group.length>=2||group.some(g=>(g.x-f.x)**2+(g.y-f.y)**2<22))continue;
        const tries=attempts.get(f.tile)??0;
        if(tries>=24)continue;
        attempts.set(f.tile,tries+1);
        if(!supported(f))continue;
        const values=[];
        for(let j=-2;j<=2;j++)for(let i=-2;i<=2;i++)values.push(gray[(f.y+j)*w+f.x+i]);
        const mean=values.reduce((s,v)=>s+v,0)/25;
        f.pattern=values.map(v=>v-mean);f.energy=f.pattern.reduce((s,v)=>s+v*v,0);
        if(f.energy<40)continue;
        group.push(f);tiles.set(f.tile,group);out.push(f);
    }
    return out;
}
function landmark(f,ref,view,k,meters){
    const ray=view.q.transformVector(vec((f.x*stride+1-k.cx)/k.fx,(k.cy-f.y*stride-1)/k.fy,-1));
    const distance=ref.origin.clone().sub(view.p).dot(ref.normal)/ref.normal.dot(ray);
    if(!(distance>0&&distance<ref.depth*2.5))return null;
    const point=view.p.clone().addScaled(ray,distance),off=point.clone().sub(ref.origin);
    if(off.length()*meters>.55)return null;
    return {f,point,X:off.dot(ref.ex)/ref.depth,Y:off.dot(ref.ey)/ref.depth,sector:f.quadrant};
}
export class SurfaceDesk extends Previous{
    constructor(stats,began,report){
        super(stats,began,report);
        this.views=[];this.lastWitness=-Infinity;
        this.extensions=[];this.rootViews=[];
        this.surface=report.surfaceEvidence={examined:0,captured:0,noBaseline:0,tooFew:0,checked:0,supported:0,
            appearance:0,moved:0,latest:[],maxRetained:0,extensions:0,extensionFrames:0,
            firstNativeReferenceMs:null,unwitnessedFrames:0,maxSelectionMs:0};
    }
    observe(image,k,camera,stage,meters,now,attitude){
        this.k=k;
        if(this.lost){this.interrupt();this.lost=false;}
        this.meters=meters;
        const p=camera.getPosition().clone(),q=camera.getRotation().clone();
        this.last={p,q,inv:camera.getWorldTransform().clone().invert(),time:now};
        this.registration=attitude?{id:attitude.id,q:q.clone().mul(attitude.q.clone().invert())}:null;
        if(this.primeOne(now))return;
        if(now-this.lastPhoto<(this.refs.length?245:120))return;
        this.lastPhoto=now;
        const origin=stage.getPosition().clone(),normal=stage.up.clone().normalize(),depth=origin.distance(p);
        if(!(depth>0&&meters>0&&origin.clone().sub(p).dot(normal)<0))return;
        const ex=stage.right.clone().normalize(),ey=normal.clone().cross(normal,ex).normalize();
        const started=performance.now();
        this.retain({origin,ex,ey,normal,depth,frame:sampleImage(image)});
        this.surface.maxSelectionMs=Math.max(this.surface.maxSelectionMs,Math.round(performance.now()-started));
    }
    retain(ref){
        const view=this.last;
        const supported=this.select(ref,view,this.views);
        if(view.time-this.lastWitness>=120){
            this.views.push({frame:ref.frame,view});
            if(this.views.length>7)this.views.splice(1,1);
            this.lastWitness=view.time;
        }
        if(supported)this.storeReference(ref,view,view.time);
    }
    storeReference(ref,view,now){
        this.surface.captured++;this.stats.captured++;this.stats.maxPatches=Math.max(this.stats.maxPatches,ref.points.length);
        this.surface.firstNativeReferenceMs??=Math.round(now-this.began);
        const live=this.last;
        this.last=view;
        try{super.retain(ref);}finally{this.last=live;}
    }
    prime(history,k,stage,meters,now){
        this.k=k;this.meters=meters;
        const origin=stage.getPosition().clone(),normal=stage.up.clone().normalize(),ex=stage.right.clone().normalize();
        this.plane={origin,normal,ex,ey:normal.clone().cross(normal,ex).normalize()};
        this.views=(history??[]).filter(s=>now-s.view.time<=1900&&s.view.p.clone().sub(origin).dot(normal)>0);
        const queue=[];
        for(const item of [...this.views].reverse()){
            if(queue.every(s=>s.view.p.distance(item.view.p)*meters>=.028))queue.push(item);
            if(queue.length===3)break;
        }
        this.seedQueue=queue;this.nextSeedAt=now;
        this.surface.prePlacementViews=this.views.length;this.surface.prePlacementReferences=0;
    }
    primeOne(now){
        if(!this.seedQueue?.length||now<this.nextSeedAt)return false;
        const {view,frame}=this.seedQueue.shift(),ref={...this.plane,depth:view.p.distance(this.plane.origin),frame};
        const start=performance.now();
        if(this.select(ref,view,this.views)){this.storeReference(ref,view,now);this.surface.prePlacementReferences++;}
        this.surface.maxSelectionMs=Math.max(this.surface.maxSelectionMs,Math.round(performance.now()-start));
        this.nextSeedAt=now+70;
        return true;
    }
    select(ref,view,views){
        const k=this.k,stats=this.surface;
        const recent=views.filter(r=>r.frame.w===ref.frame.w&&r.frame.h===ref.frame.h);
        const witnesses=recent.map(r=>{
            const delta=view.p.clone().sub(r.view.p);
            const baseline=this.meters*Math.hypot(delta.dot(ref.ex),delta.dot(ref.ey));
            return {r,baseline};
        }).filter(w=>w.baseline>=.025&&w.baseline<=.20&&w.baseline*k.fx/(ref.depth*this.meters)>=9)
          .sort((a,b)=>Math.abs(a.baseline-.055)-Math.abs(b.baseline-.055)).slice(0,2);
        stats.examined++;
        if(!witnesses.length){stats.noBaseline++;return;}
        const aligned=witnesses.map(w=>align(ref,view,w.r,k));
        const byTile=new Map(),kept=[],rejected={appearance:0,moved:0};
        const candidates=corners(ref.frame,f=>{
            const results=aligned.map(pixels=>compare(f,ref.frame,pixels));
            stats.checked++;
            if(!results.includes('supported')){
                if(results.includes('different-motion'))rejected.moved++;else rejected.appearance++;
                return false;
            }
            return true;
        });
        for(const f of candidates){
            const p=landmark(f,ref,view,k,this.meters);
            if(!p)continue;
            const area=byTile.get(f.tile)||[];
            if(area.length>=2||kept.some(o=>(o.f.x-f.x)**2+(o.f.y-f.y)**2<22))continue;
            area.push(p);byTile.set(f.tile,area);kept.push(p);
        }
        stats.appearance+=rejected.appearance;stats.moved+=rejected.moved;stats.supported+=kept.length;
        const sectors=new Set(kept.map(p=>p.sector)).size;
        const sample={ms:Math.round(view.time-this.began),baseCm:witnesses.map(w=>Math.round(1000*w.baseline)/10),
            supported:kept.length,sectors,...rejected};
        stats.latest.push(sample);if(stats.latest.length>16)stats.latest.shift();
        if(kept.length<10||sectors<3){stats.tooFew++;return;}
        // Interleave spatial tiles so a cluster of bright edges cannot fill all slots.
        const first=[...byTile.values()].map(a=>a[0]),rest=[...byTile.values()].map(a=>a[1]).filter(Boolean);
        const ordered=[...first,...rest].slice(0,64),points=[],reserve=[];
        for(const sector of [0,1,2,3]){
            const part=ordered.filter(p=>p.sector===sector);
            points.push(...part.slice(0,7));reserve.push(...part.slice(7,16));
        }
        ref.points=points;ref.reserve=reserve;
        stats.maxRetained=Math.max(stats.maxRetained,points.length+reserve.length);
        return true;
    }
    estimate(image,k,now,attitude,exposure=now){
        if(!this.refs.length)this.primeOne(now);
        if(!this.refs.length)this.surface.unwitnessedFrames++;
        const pose=super.estimate(image,k,now,attitude,exposure);
        if(!pose||pose.extension||pose.count<10||pose.medianErrorPx>1.3||!this.refs.length)return pose;
        // Both camera poses must be supported by the original native landmarks.
        // A derived view is never used to create another derived view.
        const old=this.rootViews.at(-1)?.view;
        if(old&&(now-old.time<170||old.p.distance(pose.p)*this.meters<.023))return pose;
        const base=this.refs[0],view=this.last,frame=sampleImage(image);
        const ref={origin:base.origin,normal:base.normal,ex:base.ex,ey:base.ey,
            depth:view.p.distance(base.origin),view,frame};
        const independent=this.rootViews.filter(w=>now-w.view.time<900);
        const started=performance.now();
        if(independent.length&&this.select(ref,view,independent)){
            this.extensions.push(ref);if(this.extensions.length>3)this.extensions.shift();
            this.surface.extensions++;
        }
        this.surface.maxSelectionMs=Math.max(this.surface.maxSelectionMs,Math.round(performance.now()-started));
        this.rootViews.push({frame,view});if(this.rootViews.length>4)this.rootViews.shift();
        return pose;
    }
    locate(ref,frame,k,width,height,last,dt,q,detail,minPoints=7){
        const single=super.locate(ref,frame,k,width,height,last,dt,q,detail,minPoints);
        if(single||!q||(minPoints===7&&ref!==this.refs[0]))return single;
        if(minPoints===7){
            for(let i=this.extensions.length-1;i>=0;i--){
                const extra=super.locate(this.extensions[i],frame,k,width,height,last,dt,q,detail,10);
                if(extra){extra.extension=true;this.surface.extensionFrames++;return extra;}
            }
        }
        const direct=this.pooled(this.refs,ref,frame,k,width,height,last,dt,q,detail);
        if(direct){this.surface.joined=(this.surface.joined??0)+1;return direct;}
        if(!this.extensions.length||minPoints!==7)return null;
        const mixed=this.pooled([...this.refs,...this.extensions],ref,frame,k,width,height,last,dt,q,detail);
        if(mixed){mixed.extension=true;this.surface.extensionFrames++;}
        return mixed;
    }
    pooled(sources,ref,frame,k,width,height,last,dt,q,detail){
        if(sources.length<2)return null;
        // A moving reflection can cover different grains in each reference.
        // Combine only distinct desk coordinates validated in native views.
        // Re-express them in one saved plane so both pose solvers use one map.
        const inv=new pc.Mat4().setTRS(last.p,q,pc.Vec3.ONE).invert();
        const bins=Array.from({length:48},()=>[]),kept=[];
        const views=[...sources].sort((a,b)=>a.view.p.distance(last.p)-b.view.p.distance(last.p));
        for(const saved of views)for(const p of [...saved.points,...saved.reserve]){
            const v=inv.transformPoint(p.point);
            if(v.z>=-.01*ref.depth)continue;
            const u=k.cx-k.fx*v.x/v.z, y=k.cy+k.fy*v.y/v.z;
            if(u<10||u>=width-10||y<10||y>=height-10)continue;
            const tile=Math.floor(u*6/width)+6*Math.floor(y*8/height),bucket=bins[tile];
            if(bucket.length>=4||kept.some(i=>(i.u-u)**2+(i.y-y)**2<100))continue;
            const offset=p.point.clone().sub(ref.origin);
            const item={f:p.f,point:p.point,u,y,X:offset.dot(ref.ex)/ref.depth,Y:offset.dot(ref.ey)/ref.depth,
                sector:(u>=width/2?1:0)+(y>=height/2?2:0)};
            bucket.push(item);kept.push(item);
        }
        const all=[];
        for(let rank=0;rank<4;rank++)for(const bucket of bins)if(bucket[rank])all.push(bucket[rank]);
        if(all.length<10)return null;
        const joined={...ref,points:all.slice(0,32),reserve:all.slice(32,98)};
        return super.locate(joined,frame,k,width,height,last,dt,q,detail,10)||
            solveLayout([...joined.points,...joined.reserve],frame,k,last,q,dt,ref,this.meters);
    }
    close(){
        super.close();this.views.length=0;this.rootViews.length=0;this.extensions.length=0;this.seedQueue=[];
    }
}
