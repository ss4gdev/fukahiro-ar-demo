import {PairedSlide} from '../20261208-nabe-desk-b-076-078/paired-slide.mjs';
import {rotate,trajectory,fit} from '../20261207-nabe-startup-070-072/inertial-fit.mjs';

const dot=(a,b)=>a.reduce((v,x,i)=>v+x*b[i],0);
const sub=(a,b)=>a.map((v,i)=>v-b[i]);
const inv=q=>[-q[0],-q[1],-q[2],q[3]];
function product([x,y,z,w],[a,b,c,d]){
    return [w*a+x*d+y*c-z*b,w*b+y*d+z*a-x*c,w*c+z*d+x*b-y*a,w*d-x*a-y*b-z*c];
}
const rounded=n=>Math.round(n*10000)/10000;
const radians=Math.PI/180;
function planeNormal(attitude){
    const b=attitude.beta*radians,g=attitude.gamma*radians,s=attitude.screen*radians;
    const x=-Math.cos(b)*Math.sin(g),y=Math.sin(b);
    return [x*Math.cos(s)-y*Math.sin(s),x*Math.sin(s)+y*Math.cos(s),Math.cos(b)*Math.cos(g)];
}

// Each matched ray supplies two equations for the same camera translation in
// units of the first photo's axial table depth. No direction of travel is assumed.
function translation(rays,k) {
    if(rays.length<6)return null;
    let x=0,y=0,a=0,b=0;
    for(const p of rays){x+=p.rx;y+=p.ry;a+=p.ax;b+=p.ay;}
    const n=rays.length;x/=n;y/=n;a/=n;b/=n;
    let variance=0,cov=0;
    for(const p of rays){
        variance+=(p.rx-x)**2+(p.ry-y)**2;
        cov+=(p.rx-x)*(p.ax-a)+(p.ry-y)*(p.ay-b);
    }
    if(variance/n<.008)return null;
    const dz=cov/variance,dx=a-x*dz,dy=b-y*dz,errors=[];
    for(const p of rays){
        if(!(p.depth+dz>.20))return null;
        errors.push(Math.hypot(k.fx*(dx+p.rx*dz-p.ax),k.fy*(dy+p.ry*dz-p.ay))/(p.depth+dz));
    }
    errors.sort((a,b)=>a-b);
    if(errors[n>>1]>.9||errors[Math.ceil(.85*n)-1]>1.7)return null;
    return [dx,dy,dz];
}
function flow(origin,row,k) {
    const start=origin.orientation,end=row.orientation;
    if(!start?.q||!end?.q||start.source!==end.source)return null;
    const q=product(inv(start.q),end.q),normal=planeNormal(start);
    if(Math.abs(q[3])<.998||!(normal[2]>.24))return null;
    if(!origin.obliqueCorners)origin.obliqueCorners=new Map(origin.matches.map(m=>[m[0]+','+m[1],m]));
    const rays=[],sides=[[],[]],sectors=new Set();
    for(const [u,v,du,dv,sector] of row.matches){
        const old=origin.obliqueCorners.get(u+','+v);
        if(!old)continue;
        const refU=u+old[2],refV=v+old[3],x=(refU-k.cx)/k.fx,y=(k.cy-refV)/k.fy;
        const depth=normal[2]/(normal[2]-normal[0]*x-normal[1]*y);
        const ray=rotate(q,[(u+du-k.cx)/k.fx,(k.cy-v-dv)/k.fy,-1]);
        if(!(depth>.35&&depth<2.5&&ray[2]<-.7))continue;
        const rx=-ray[0]/ray[2],ry=-ray[1]/ray[2];
        const p={rx,ry,depth,ax:depth*(x-rx),ay:depth*(y-ry)};
        rays.push(p);sides[refU<k.cx?0:1].push(p);sectors.add(sector);
    }
    if(sectors.size<3)return null;
    const both=translation(rays,k),left=translation(sides[0],k),right=translation(sides[1],k);
    if(!both||!left||!right)return null;
    return {time:row.time,q,p:both,sides:[left,right],count:rays.length};
}
function depthSlope(rows,map,select) {
    const first=select(rows[0]);
    let pp=0,mm=0,pm=0;
    for(let i=0;i<rows.length;i++){
        const d=sub(select(rows[i]),first);
        pp+=dot(d,d);mm+=dot(map[i],map[i]);pm+=dot(d,map[i]);
    }
    return pm>0&&pp>0&&mm>0?{depth:pm/pp,quality:pm*pm/(pp*mm)}:null;
}
function calibrate(rows,k){
    const m=rows.filter(r=>r.map&&r.mapQ);
    if(m.length<4||m.at(-1).time-m[0].time<95)return {reason:'need-four-poses'};
    const first=m[0],toReference=product(first.q,inv(first.mapQ));
    if(m.some(r=>Math.abs(dot(product(toReference,r.mapQ),r.q))<.99994))
        return {reason:'map-sensor-rotation'};
    const mapped=m.map(r=>rotate(toReference,sub(r.map,first.map)));
    const farthest=from=>m.reduce((best,r)=>dot(sub(r.p,from.p),sub(r.p,from.p))>dot(sub(best.p,from.p),sub(best.p,from.p))?r:best,from);
    const a=farthest(first),b=farthest(a),chord=sub(b.p,a.p),length=Math.hypot(...chord);
    if(length*k.fx<8)return {reason:'short-parallax'};
    const along=m.map(r=>dot(sub(r.p,a.p),chord)/length),lo=Math.min(...along),hi=Math.max(...along);
    const midPx=Math.max(...along.map(v=>Math.min(v-lo,hi-v)))*k.fx;
    if(new Set(along.map(v=>Math.min(3,Math.floor(4*(v-lo)/(hi-lo))))).size<3)return {reason:'need-three-viewpoints'};
    const all=depthSlope(m,mapped,r=>r.p),sides=[0,1].map(i=>depthSlope(m,mapped,r=>r.sides[i]));
    if(!all||all.quality<.99||sides.some(v=>!v||v.quality<.984||Math.abs(v.depth/all.depth-1)>.04))
        return {reason:'map-patch-depth-disagreement'};
    return {depth:all.depth,quality:all.quality,first,last:m.at(-1),m,toReference,rangePx:(hi-lo)*k.fx,midPx};
}
function metric(rows,imu,depth){
    const usable=rows.filter(r=>r.time>=imu[0]?.time+48&&r.time<=imu.at(-1)?.time-48);
    const n=usable.length;
    if(n<8||usable.at(-1).time-usable[0].time<275)return {reason:'short-imu-window'};
    const options=[];
    for(const lag of [-48,-32,-16,0,16,32,48]){
        const series=trajectory(usable,imu,lag);if(!series)continue;
        const f=fit(series,0,n);
        if(!f||!(f.s>.14&&f.s<1.9&&f.quality>.993&&f.signal>.002&&f.freeSignal>.0003&&
            f.freeQuality>.85&&Math.abs(f.free/f.s-1)<.09))continue;
        const edges=[fit(series,1,n),fit(series,0,n-1)];
        const sides=[0,1].map(i=>fit(series.map((r,j)=>({...r,p:usable[j].sides[i]})),0,n));
        if(edges.some(s=>!s||Math.abs(s.s/f.s-1)>.026)||sides.some(s=>!s||Math.abs(s.s/f.s-1)>.032))continue;
        options.push({lag,f});
    }
    if(!options.length)return {reason:'imu-patch-or-clock-disagreement'};
    const best=options.reduce((a,b)=>a.f.quality>b.f.quality?a:b);
    if(options.some(o=>o.f.quality>=best.f.quality-.001&&Math.abs(o.f.s/best.f.s-1)>.033))return {reason:'ambiguous-clock-offset'};
    return {gain:best.f.s/depth,depth:best.f.s,quality:best.f.quality,lag:best.lag,frames:n,end:usable.at(-1).time,span:usable.at(-1).time-usable[0].time};
}

export class ObliqueSlide extends PairedSlide{
    constructor(...args){
        super(...args);
        this.log.oblique={calibrated:0,planeCandidates:0,numeric:0,accepted:0,reasons:{},samples:[]};
    }
    reset(){super.reset();this.obliqueCandidate=null;this.obliqueCache=null;}
    missingPose(){super.missingPose();this.obliqueCandidate=null;this.obliqueCache=null;}
    pose(...args){super.pose(...args);this.obliqueCache=null;}
    end(){super.end();this.obliqueCandidate=null;this.obliqueCache=null;}
    note(time,reason,details={}){
        const stats=this.log.oblique,ms=Math.round(time-this.began),prior=stats.samples.at(-1);
        stats.reasons[reason]=(stats.reasons[reason]||0)+1;
        if(stats.samples.length<120&&(!prior||prior.reason!==reason||ms-prior.ms>=150))stats.samples.push({ms,reason,...details});
    }
    vectorEvidence(){
        const track=this.track,newest=track?.rows.at(-1),k=this.k;
        if(!this.active||!newest?.q||newest.time!==this.lastTime||!k)return null;
        if(this.obliqueCache?.track===track&&this.obliqueCache.time===newest.time)return this.obliqueCache.value;
        const origins=[track.rows[0]];
        for(const r of track.rows)if(r.time-origins.at(-1).time>=160&&newest.time-r.time>=95)origins.push(r);
        let value=null,reason='insufficient-shared-grain';
        for(const origin of [origins[0],...origins.slice(1).slice(-3)]){
            const rows=[];let missed=0;
            for(const row of track.rows){
                if(row.time<origin.time)continue;
                const cache=row.obliqueFlow??=new Map();
                if(!cache.has(origin.time))cache.set(origin.time,flow(origin,row,k));
                const item=cache.get(origin.time);
                if(!item){missed++;continue;}
                if(missed>1||(rows.length&&row.time-rows.at(-1).time>110))rows.length=0;
                missed=0;rows.push({...item,map:row.p,mapQ:row.q});
            }
            if(missed||rows.length<4)continue;
            const cal=calibrate(rows,k);
            if(cal.reason){reason=cal.reason;continue;}
            value={cal,rows,origin,track};this.log.oblique.calibrated++;break;
        }
        if(!value)this.note(this.lastTime,reason);
        this.obliqueCache={track,time:newest.time,value};
        return value;
    }
    hasPlaneEvidence(){return !!(super.evidence()?.cal||this.vectorEvidence());}
    plane(camera,up,time){
        const previous=super.plane(camera,up,time);
        if(previous||!this.grain||!up)return previous;
        const c=this.vectorEvidence()?.cal;
        if(!c||c.m.length<5||c.rangePx<14||c.midPx<4||c.last.time<this.lastTime-4)return null;
        const n=camera.forward.dot(up);
        if(n>=-.24)return null;
        const offset=rotate(inv(c.toReference),sub([0,0,-1],c.first.p));
        const contact=c.first.map.map((v,i)=>v+c.depth*offset[i]),pos=camera.getPosition();
        const depth=dot(sub(contact,[pos.x,pos.y,pos.z]),[up.x,up.y,up.z])/n;
        if(!(depth>0&&Number.isFinite(depth)))return null;
        this.log.oblique.planeCandidates++;
        return {point:pos.clone().add(camera.forward.clone().mulScalar(depth)),up:up.clone(),depth,visual:true,
            multiview:true,threeFrameGrain:true,referenceCount:c.m.length-1,parallaxPx:[c.rangePx,c.midPx],
            commonPatches:Math.min(...c.m.map(r=>r.count)),score:c.quality,startupGrain:true,oblique:true};
    }
    estimate(time){
        const previous=super.estimate(time);
        if(previous||!this.scale||!this.active)return previous;
        const e=this.vectorEvidence();if(!e)return null;
        const m=metric(e.rows,this.imu,e.cal.depth);
        if(m.reason){this.note(time,m.reason);return null;}
        const s=this.log.oblique;s.numeric++;s.firstNumericMs??=Math.round(time-this.began);
        const details={frames:m.frames,lagMs:m.lag,depthMeters:rounded(m.depth),mapQuality:rounded(e.cal.quality),
            preMapFrames:e.rows.filter(r=>!r.map).length,parallaxPx:rounded(e.cal.rangePx),metersPerMapUnit:rounded(m.gain)};
        const prior=this.obliqueCandidate;
        if(!prior||prior.origin!==e.origin||prior.track!==e.track||time-prior.time>260||Math.abs(m.gain/prior.gain-1)>.033){
            this.obliqueCandidate={track:e.track,origin:e.origin,gain:m.gain,end:m.end,time};
            this.note(time,'await-distinct-exposure',details);this.reason(time,'oblique-await-distinct-exposure',m.gain,details);return null;
        }
        if(m.end-prior.end<60)return null;
        s.accepted++;s.acceptedMs=Math.round(time-this.began);
        const gain=(m.gain+prior.gain)/2;
        this.note(time,'accepted',details);this.reason(time,'oblique-accepted',gain,{...details,metersPerMapUnit:rounded(gain)});
        return {metersPerMapUnit:gain,method:'oblique-image-imu',durationsMs:[Math.round(m.span)]};
    }
}
