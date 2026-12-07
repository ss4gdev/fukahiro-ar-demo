// Feature coordinates and sensor samples refer to the exposure, not to the later map callback.
import {sampleImage,features,match} from './corners.mjs';
import {trajectory,fit,rotate} from './inertial-fit.mjs';
const identity=[0,0,0,1], radians=Math.PI/180;
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
const inv=q=>[-q[0],-q[1],-q[2],q[3]];
function product([x,y,z,w],[a,b,c,d]){
    return [w*a+x*d+y*c-z*b,w*b+y*d+z*a-x*c,w*c+z*d+x*b-y*a,w*d-x*a-y*b-z*c];
}
function axis(i,degrees){
    const q=[0,0,0,Math.cos(degrees*radians/2)];q[i]=Math.sin(degrees*radians/2);return q;
}
function attitude(e,screen){
    if(![e.alpha,e.beta,e.gamma,screen].every(Number.isFinite))return null;
    return product(product(product(axis(2,e.alpha),axis(0,e.beta)),axis(1,e.gamma)),axis(2,-screen));
}
const median=a=>{const s=a.slice().sort((x,y)=>x-y),i=s.length>>1;return s.length%2?s[i]:(s[i-1]+s[i])/2;};
const span=a=>Math.max(...a)-Math.min(...a);
const round=x=>Math.round(x*10000)/10000;
function regression(x,y){
    const mx=x.reduce((a,b)=>a+b,0)/x.length,my=y.reduce((a,b)=>a+b,0)/y.length;
    let xx=0,xy=0,yy=0;
    for(let i=0;i<x.length;i++){const a=x[i]-mx,b=y[i]-my;xx+=a*a;xy+=a*b;yy+=b*b;}
    if(!(xx>0&&yy>0&&xy>0))return null;
    return {s:xy/xx,quality:xy*xy/(xx*yy)};
}
export class FirstSlide {
    constructor(version,began,log){
        this.scale=version==='v070'||version==='v072';
        this.grain=version==='v071'||version==='v072';
        this.began=began;this.log=log;
        Object.assign(log,{scale:this.scale,grain:this.grain,candidates:[],reasons:{},samples:[],segments:0});
        this.imu=[];this.reset();
    }
    reset(){
        this.track=null;this.photo=null;this.poseSeen=false;this.nativeStarted=false;
        this.lastTime=-Infinity;this.lastCandidate=null;this.poseFrame=null;this.active=true;this.imu.length=0;
        this.lastReason=null;this.orientation=null;this.gyro=null;this.gyroEpoch=0;this.log.segments++;
    }
    end(){this.active=false;this.poseFrame=false;this.track=null;this.photo=null;this.imu.length=0;}
    sensor(time,a,rate,screen){
        if(!this.active)return;
        this.imu.push({time,a});while(this.imu.length>210)this.imu.shift();
        if(!rate||![rate.beta,rate.gamma,rate.alpha].every(Number.isFinite))return;
        const s=screen*radians,omega=[rate.beta*Math.cos(s)-rate.gamma*Math.sin(s),
            rate.beta*Math.sin(s)+rate.gamma*Math.cos(s),rate.alpha].map(v=>v*radians);
        const old=this.gyro,dt=old?(time-old.time)/1000:0;
        if(!old||dt<=0||dt>.085||old.screen!==screen){
            this.gyro={time,q:identity,omega,screen,epoch:++this.gyroEpoch};return;
        }
        const v=omega.map((w,i)=>(old.omega[i]+w)*dt/2),theta=Math.hypot(...v);
        const f=theta?Math.sin(theta/2)/theta:.5;
        const next=product(old.q,[v[0]*f,v[1]*f,v[2]*f,Math.cos(theta/2)]);
        this.gyro={time,q:next,omega,screen,epoch:old.epoch};
    }
    orient(time,e,screen){
        if(this.active)this.orientation={time,q:attitude(e,screen),beta:e.beta,gamma:e.gamma,screen,source:'attitude'};
    }
    reason(time,why,gain=null,details={}){
        const ms=Math.round(time-this.began),log=this.log;
        log.reasons[why]=(log.reasons[why]||0)+1;
        if(gain!==null)log.firstCandidateMs??=ms;
        if((why!==this.lastReason||gain!==null) && log.candidates.length<180)
            log.candidates.push({ms,reason:why,metersPerMapUnit:gain===null?null:round(gain),...details});
        this.lastReason=why;
    }
    capture(image,time){
        if(!this.active||time<=this.lastTime+3)return;
        const gap=time-this.lastTime;this.lastTime=time;
        if(time-this.began>6500){this.reason(time,'startup-deadline');this.end();return;}
        const base=this.track,frame=sampleImage(image);
        this.log.firstExposureMs??=Math.round(time-this.began);
        const o=this.orientation;
        let orientation=o&&Math.abs(time-o.time)<=100?o:null;
        if(orientation&&!o.q&&this.gyro&&Math.abs(time-this.gyro.time)<=65)
            orientation={...o,q:this.gyro.q,source:'gyro-'+this.gyro.epoch};
        if(!base||gap>125||base.w!==frame.w||base.h!==frame.h||time-base.start>1400){
            this.startTrack(frame,time,orientation,image);return;
        }
        const good=[];
        for(const p of base.points){
            const m=match(p,frame,Math.round(p.dx),Math.round(p.dy));
            if(m)good.push(m);
        }
        if(good.length<6||new Set(good.map(m=>m.feature.quadrant)).size<3){
            this.reason(time,'insufficient-distinct-patches');this.startTrack(frame,time,orientation,image);return;
        }
        for(const m of good){m.feature.dx=m.dx;m.feature.dy=m.dy;}
        const step=median(good.map(m=>m.dx))*4;
        const row={time,orientation,matches:good.map(m=>[m.feature.x*4+1,m.feature.y*4+1,m.dx*4,m.dy*4,m.feature.quadrant])};
        base.rows.push(row);base.lastStep=step;
        this.log.firstWoodMs??=Math.round(time-this.began);
        if(this.log.samples.length<100)this.log.samples.push({ms:Math.round(time-this.began),patches:good.length,shiftPx:round(step),preMap:!this.poseSeen});
    }
    startTrack(frame,time,orientation,image){
        this.photo=null;this.lastCandidate=null;
        const points=features(frame,this.grain);
        this.track=points.length>=6?{start:time,orientation,points,rows:[],w:frame.w,h:frame.h,lastStep:0}:null;
        if(this.track){
            this.track.rows.push({time,orientation,matches:points.map(p=>[p.x*4+1,p.y*4+1,0,0,p.quadrant])});
            if(this.grain&&!this.nativeStarted)this.photo=image;
        }
    }
    warmReference(exposure){
        this.nativeStarted=true;
        const t=this.track,photo=this.photo;this.photo=null;
        if(!this.grain||!photo||!t||t.start>=exposure-30||exposure-t.start>270)return null;
        const match=t.rows.find(r=>Math.abs(exposure-r.time)<4),q=t.orientation?.q,h=match?.orientation?.q;
        if(!q||!h||t.orientation.source!==match.orientation.source||Math.abs(dot(q,h))<.99991||
           match.matches.length<8||Math.abs(median(match.matches.map(p=>p[2])))<7)return null;
        this.log.seedPairMs=Math.round(exposure-this.began);
        return {image:photo,time:t.start};
    }
    pose(time,p,q,k){
        if(!this.active)return;
        this.poseSeen=true;
        const t=this.track,row=t?.rows.findLast(r=>Math.abs(time-r.time)<4);
        if(!row)return;
        row.p=p;row.q=q;this.k=k;
    }
    optical(t,row,k){
        if(!t.orientation?.q||!row.orientation?.q||t.orientation.source!==row.orientation.source)return null;
        const anchor=t.orientation,rel=product(inv(anchor.q),row.orientation.q);
        // The dot product also rejects discontinuous compass corrections.
        if(Math.abs(rel[3])<.998)return null;
        const b=anchor.beta*radians,g=anchor.gamma*radians,s=anchor.screen*radians;
        const gx=-Math.cos(b)*Math.sin(g),gy=Math.sin(b);
        const n=[gx*Math.cos(s)-gy*Math.sin(s),gx*Math.sin(s)+gy*Math.cos(s),Math.cos(b)*Math.cos(g)];
        if(n[2]<.24)return null;
        const flow=[],vertical=[],split=[[],[]];
        for(const [u,v,dx,dy,sector] of row.matches){
            const x=(u-k.cx)/k.fx,y=(k.cy-v)/k.fy;
            const ray=rotate(rel,[x+dx/k.fx,y-dy/k.fy,-1]);
            const f=-n[2]/(n[0]*x+n[1]*y-n[2]);
            if(f<=.35||f>2.5||ray[2]>=-.7)continue;
            const h=f*(x+ray[0]/ray[2]),w=f*(y+ray[1]/ray[2]);
            flow.push(h);vertical.push(w);split[(sector===0||sector===3)?0:1].push(h);
        }
        if(flow.length<6||split.some(a=>a.length<2))return null;
        const value=median(flow),sigma=median(flow.map(x=>Math.abs(x-value)))*k.fx;
        if(sigma>1.5||Math.abs(median(vertical))*k.fy>Math.max(2.1,Math.abs(value)*k.fx*.10))return null;
        return {time:row.time,q:rel,p:[value,0,0],halves:split.map(median),map:row.p,mapQ:row.q,count:flow.length};
    }
    calibration(rows,k){
        const m=rows.filter(r=>r.map);
        this.calibrationReason='need-four-map-exposures';
        if(m.length<4||m.at(-1).time-m[0].time<95)return null;
        const first=m[0],toReference=product(first.q,inv(first.mapQ));
        const xyz=m.map(r=>rotate(toReference,r.map.map((p,i)=>p-first.map[i])));
        // Camera map and inertial orientation must agree throughout the same exposure sequence.
        this.calibrationReason='map-and-sensor-rotation-disagree';
        if(m.some(r=>Math.abs(dot(product(toReference,r.mapQ),r.q))<.99994))return null;
        const x=xyz.map(p=>p[0]),optical=m.map(r=>r.p[0]),range=span(optical);
        this.calibrationReason='short-or-nonlateral-parallax';
        if(range*k.fx<8||span(x)<=1e-6||Math.max(...[1,2].map(i=>span(xyz.map(p=>p[i]))))>span(x)*.11)return null;
        const all=regression(optical,x),halves=[0,1].map(i=>regression(m.map(r=>r.halves[i]),x));
        this.calibrationReason='independent-patches-disagree-on-map-depth';
        if(!all||all.quality<.995||halves.some(h=>!h||h.quality<.984||Math.abs(h.s/all.s-1)>.04))return null;
        const levels=new Set(optical.map(v=>Math.min(3,Math.floor(4*(v-Math.min(...optical))/range))));
        this.calibrationReason='need-three-distinct-viewpoints';
        if(levels.size<3)return null;
        const lo=Math.min(...optical),hi=Math.max(...optical);
        const midPx=Math.max(...optical.map(v=>Math.min(v-lo,hi-v)))*k.fx;
        return {depth:all.s,first,last:m.at(-1),rangePx:range*k.fx,midPx,quality:all.quality,m,toReference};
    }
    evidence(){
        const t=this.track,k=this.k;
        if(!t||!k||!t.rows.at(-1)?.q)return null;
        if(t.cacheTime===t.rows.at(-1).time)return t.cache;
        const rows=[];
        for(const row of t.rows){
            if(row.flow===undefined)row.flow=this.optical(t,row,k);
            const item=row.flow&&{...row.flow,map:row.p,mapQ:row.q};
            if(!item){rows.length=0;continue;}
            rows.push(item);
        }
        t.cacheTime=t.rows.at(-1).time;
        return t.cache={rows,cal:this.calibration(rows,k)};
    }
    plane(camera,up,time){
        if(!this.grain||!this.active||!up)return null;
        const e=this.evidence(),c=e?.cal;
        if(!c||c.m.length<5||c.rangePx<14||c.midPx<4||c.last.time<this.lastTime-4)return null;
        const n=camera.forward.dot(up);
        if(n>=-.24)return null;
        // Convert axial depth at the first photograph into the current ray/plane intersection.
        const refToMap=inv(c.toReference),forward=rotate(refToMap,[0,0,-1]);
        const vertical=[up.x,up.y,up.z],first=c.first;
        // Point in the first exposure's coordinate system, then account for motion up to the first map pose.
        const eye=first.map,center=eye.map((v,i)=>v+c.depth*(forward[i]-first.p[0]*rotate(refToMap,[1,0,0])[i]));
        const pos=camera.getPosition(),depth=dot([center[0]-pos.x,center[1]-pos.y,center[2]-pos.z],vertical)/n;
        if(!(depth>0&&Number.isFinite(depth)))return null;
        this.log.firstStartupPlaneMs??=Math.round(time-this.began);
        return {point:pos.clone().add(camera.forward.clone().mulScalar(depth)),up:up.clone(),depth,visual:true,
            multiview:true,threeFrameGrain:true,referenceCount:c.m.length-1,parallaxPx:[c.rangePx,c.midPx],
            commonPatches:Math.min(...c.m.map(r=>r.count)),score:c.quality,startupGrain:true};
    }
    estimate(time){
        if(!this.scale||!this.active)return null;
        const e=this.evidence(),c=e?.cal;
        if(!c){this.reason(time,!this.track?.orientation?.q?'waiting-for-synchronized-orientation':
            this.calibrationReason||'waiting-for-calibrated-sideways-parallax');return null;}
        const rows=e.rows.filter(r=>r.time>=this.imu[0]?.time+48&&r.time<=this.imu.at(-1)?.time-48);
        if(rows.length<8||rows.at(-1).time-rows[0].time<275){this.reason(time,'short-exposure-or-imu-span');return null;}
        // The latency between a decoded exposure and its motion event is unknown.
        // Compare a common set of exposures at each lag, with two patch groups
        // and endpoint perturbations. A flat optimum is usable only if distance agrees.
        const n=rows.length,options=[];
        for(const lag of [-48,-32,-16,0,16,32,48]){
            const integrated=trajectory(rows,this.imu,lag);
            if(!integrated)continue;
            const axial=integrated.map(r=>({...r,x:[r.x[0],0,0]})),full=fit(axial,0,n),spatial=fit(integrated,0,n);
            if(!full||!spatial||!(full.s>0&&Number.isFinite(full.s))||spatial.quality<.93)continue;
            const edge=[fit(axial,1,n),fit(axial,0,n-1)];
            if(edge.some(f=>!f||Math.abs(f.s/full.s-1)>.026))continue;
            const halves=[0,1].map(i=>fit(axial.map((r,j)=>({...r,p:[rows[j].halves[i],0,0]})),0,n));
            if(halves.some(f=>!f||Math.abs(f.s/full.s-1)>.032))continue;
            options.push({lag,full});
        }
        if(!options.length){this.reason(time,'clock-coverage-or-patch-disagreement');return null;}
        const best=options.reduce((a,b)=>a.full.quality>=b.full.quality?a:b),full=best.full;
        const gain=full.s/c.depth,details={depthMeters:round(full.s),frames:n,preMapFrames:rows.filter(r=>!r.map).length,
            parallaxPx:round(c.rangePx),quality:round(full.quality),signalMm:round(full.signal*1000),clockOffsetMs:best.lag};
        const near=options.filter(o=>o.full.quality>=full.quality-.001);
        if(full.signal<.002||full.quality<.993||full.freeSignal<.00030||
           !Number.isFinite(full.free)||full.freeQuality<.85||Math.abs(full.free/full.s-1)>.09||
           near.some(o=>Math.abs(o.full.s/full.s-1)>.033)||
           full.s<.14||full.s>1.90){
            this.reason(time,'clock-depth-or-curvature-ambiguous',gain,details);return null;
        }
        const old=this.lastCandidate;
        if(!old||time-old.time>260||Math.abs(gain/old.gain-1)>.033){
            this.lastCandidate={time,gain,end:rows.at(-1).time};this.reason(time,'awaiting-distinct-exposure',gain,details);return null;
        }
        if(rows.at(-1).time-old.end<48)return null;
        this.reason(time,'accepted',gain,details);this.log.acceptedMs=Math.round(time-this.began);
        return {metersPerMapUnit:(gain+old.gain)/2,method:'first-slide-image-imu',durationsMs:[Math.round(rows.at(-1).time-rows[0].time)]};
    }
}
