import {refinePlane} from '../../torafugu-nabe-set/20261211-nabe-desk-b-v085/plane-depth.mjs';
import {pc} from '../../torafugu-nabe-set/20261121-brush-alva-blippar-v007/model.mjs';
import {sampleImage,features} from '../../torafugu-nabe-set/20261207-nabe-startup-070-072/corners.mjs';

const vec=(x,y,z)=>new pc.Vec3(x,y,z);
const median=a=>a.slice().sort((x,y)=>x-y)[a.length>>1];
const mm=n=>Math.round(n*1000);
const rounded=n=>Math.round(n*10)/10;
const degrees=180/Math.PI;
function ray(view,k,x,y){
    return view.q.transformVector(vec((4*x+1-k.cx)/k.fx,(k.cy-4*y-1)/k.fy,-1)).normalize();
}
function project(view,k,point){
    const v=view.inv.transformPoint(point);
    if(v.z>=-.0001)return null;
    return [(k.cx-k.fx*v.x/v.z-1)/4,(k.cy+k.fy*v.y/v.z-1)/4];
}
function patchScore(f,frame,x,y){
    const {gray,w,h}=frame,ix=Math.floor(x),iy=Math.floor(y),fx=x-ix,fy=y-iy;
    if(ix<2||iy<2||ix>=w-3||iy>=h-3)return -2;
    let sum=0,sq=0,cross=0,j=0;
    for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){
        const i=(iy+dy)*w+ix+dx;
        const v=(1-fy)*((1-fx)*gray[i]+fx*gray[i+1])+fy*((1-fx)*gray[i+w]+fx*gray[i+w+1]);
        sum+=v;sq+=v*v;cross+=v*f.pattern[j++];
    }
    const e=sq-sum*sum/25;
    return e>40?cross/Math.sqrt(f.energy*e):-2;
}
// Use the whole visible table, including the narrow bands around a large dish.
function outerFeatures(frame){
    const {gray,w,h}=frame,cols=8,rows=8,best=new Array(cols*rows);
    for(let y=4;y<h-4;y+=2)for(let x=4;x<w-4;x+=2){
        let xx=0,xy=0,yy=0;
        for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){
            const k=(y+j)*w+x+i,dx=gray[k+1]-gray[k-1],dy=gray[k+w]-gray[k-w];
            xx+=dx*dx;xy+=dx*dy;yy+=dy*dy;
        }
        const score=(xx+yy-Math.hypot(xx-yy,2*xy))*.5;
        const tile=Math.floor(y*rows/h)*cols+Math.floor(x*cols/w);
        if(score>45&&(!best[tile]||score>best[tile].score))best[tile]={x,y,score};
    }
    const accepted=[];
    for(const f of best.filter(Boolean).sort((a,b)=>b.score-a.score)){
        if(accepted.some(t=>(t.x-f.x)**2+(t.y-f.y)**2<14))continue;
        const vals=[];let sum=0;
        for(let j=-2;j<=2;j++)for(let i=-2;i<=2;i++){const v=gray[(f.y+j)*w+f.x+i];vals.push(v);sum+=v;}
        f.pattern=vals.map(v=>v-sum/25);f.energy=f.pattern.reduce((s,v)=>s+v*v,0);
        if(f.energy>65)accepted.push(f);
    }
    return accepted;
}
// Search along the camera epipolar line over a range of depths. Neither the
// pixel match nor the intersection of its two rays is forced onto the anchor.
function stereo(f,from,to,k,meters){
    const u=f.ray;
    const at=d=>from.view.p.clone().addScaled(u,d);
    const first=project(to.view,k,at(f.range*.55)),last=project(to.view,k,at(f.range*1.7));
    if(!first||!last)return null;
    const dx=last[0]-first[0],dy=last[1]-first[1],len=Math.hypot(dx,dy);
    if(len<1.3||len>95)return null;
    const steps=Math.ceil(len/.65),scores=[];
    for(let j=0;j<=steps;j++){
        const x=first[0]+dx*j/steps,y=first[1]+dy*j/steps;
        scores.push(patchScore(f,to.frame,x,y));
    }
    const best=Math.max(...scores),i=scores.indexOf(best);
    if(i<1||i===steps||best<.82||scores.some((v,j)=>Math.abs(j-i)*len/steps>1.75&&v>best-.055))return null;
    const curve=scores[i-1]+scores[i+1]-2*best;
    const part=i+(curve<-.002?Math.max(-.5,Math.min(.5,(scores[i-1]-scores[i+1])/(2*curve))):0);
    const v=ray(to.view,k,first[0]+dx*part/steps,first[1]+dy*part/steps);
    const b=to.view.p.clone().sub(from.view.p),co=u.dot(v),den=1-co*co;
    if(den<.0005)return null;
    const d=(u.dot(b)-co*v.dot(b))/den,e=co*d-v.dot(b);
    if(d<=0||e<=0)return null;
    const p=at(d),q=to.view.p.clone().addScaled(v,e);
    return p.distance(q)*meters<.004?p.add(q).mulScalar(.5):null;
}
function fit3(a,b,c){
    const x=b.x-a.x,y=b.z-a.z,u=c.x-a.x,v=c.z-a.z,det=x*v-y*u;
    if(Math.abs(det)<.002)return null;
    const sx=((b.y-a.y)*v-(c.y-a.y)*y)/det,sz=(x*(c.y-a.y)-u*(b.y-a.y))/det;
    if(Math.hypot(sx,sz)>.40)return null;
    return {sx,sz,h:a.y-sx*a.x-sz*a.z};
}
export function fitWoodPlane(points){
    if(points.length<6)return null;
    let best=[];
    const error=(p,m)=>Math.abs(p.y-m.h-m.sx*p.x-m.sz*p.z);
    function consider(i,j,k){
        const m=fit3(points[i],points[j],points[k]);if(!m)return;
        const inliers=points.filter(p=>error(p,m)<.005);
        if(inliers.length>best.length)best=inliers;
    }
    if(points.length<=16){
        for(let i=0;i<points.length-2;i++)for(let j=i+1;j<points.length-1;j++)for(let k=j+1;k<points.length;k++)consider(i,j,k);
    }else{
        let state=43791;
        const index=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return Math.floor(state/4294967296*points.length);};
        for(let n=0;n<150;n++)consider(index(),index(),index());
    }
    if(best.length<6||best.length<points.length*.70||new Set(best.map(p=>p.sector)).size<3)return null;
    const avg=f=>best.reduce((s,p)=>s+f(p),0)/best.length,x=avg(p=>p.x),z=avg(p=>p.z),y=avg(p=>p.y);
    const xx=avg(p=>(p.x-x)**2),zz=avg(p=>(p.z-z)**2),xz=avg(p=>(p.x-x)*(p.z-z));
    const xy=avg(p=>(p.x-x)*(p.y-y)),zy=avg(p=>(p.z-z)*(p.y-y)),det=xx*zz-xz*xz;
    if(det<.000015)return null;
    const sx=(xy*zz-zy*xz)/det,sz=(zy*xx-xy*xz)/det,h=y-sx*x-sz*z;
    if(Math.hypot(sx,sz)>.40)return null;
    const m={sx,sz,h},err=median(best.map(p=>error(p,m)));
    return {anchorAboveWoodMm:mm(-h),centralSilhouetteAboveWoodMm:rounded(-h*1000),
        tiltDeg:rounded(Math.atan(Math.hypot(sx,sz))*degrees),inliers:best.length,sectors:new Set(best.map(p=>p.sector)).size,
        medianResidualMm:rounded(err*1000)};
}
function independentPlane(live,history,k,stage,meters){
    const from=live.view,origin=stage.getPosition(),normal=stage.up;
    const options=history.filter(v=>v.frame.w===live.frame.w&&v.frame.h===live.frame.h&&Math.abs(v.view.q.dot(from.q))>.976&&
        v.view.p.distance(from.p)*meters>=.018&&v.view.p.distance(from.p)*meters<=.15);
    const nearest=options.at(-1);
    if(!nearest)return {reason:'need-independent-view'};
    const oldest=options.find(v=>v!==nearest&&nearest.view.p.distance(v.view.p)*meters>.012);
    if(!oldest)return {reason:'need-third-view'};
    function triangulate(corners,first,others,limit){
        const points=[];
        for(const f of corners){
            f.ray=ray(from,k,f.x,f.y);
            f.range=origin.clone().sub(from.p).dot(normal)/f.ray.dot(normal);
            if(!(f.range*meters>.10&&f.range*meters<2.2))continue;
            const predicted=from.p.clone().addScaled(f.ray,f.range).sub(origin);
            if(predicted.length()*meters<.131||predicted.length()*meters>.72)continue;
            const p=stereo(f,live,first,k,meters);if(!p)continue;
            let q=null;
            for(const b of others){
                const point=stereo(f,live,b,k,meters);
                if(point&&p.distance(point)*meters<=limit){q=point;break;}
            }
            if(!q)continue;
            const d=p.add(q).mulScalar(.5).sub(origin).mulScalar(meters);
            const x=d.dot(stage.right),z=d.dot(stage.forward);
            if(Math.hypot(x,z)<.13)continue;
            points.push({x,z,y:d.dot(normal),sector:(x>=0?1:0)+(z>=0?2:0)});
        }
        return fitWoodPlane(points)||{reason:'insufficient-consistent-wood',points:points.length};
    }
    const middle=triangulate(features(live.frame,true),nearest,[oldest],.016);
    if(!middle.reason)return middle;
    const byDistance=(x,y,d)=>Math.abs(x.view.p.distance(from.p)*meters-d)-Math.abs(y.view.p.distance(from.p)*meters-d);
    const a=options.slice().sort((x,y)=>byDistance(x,y,.050))[0];
    const backups=options.filter(v=>v!==a&&a.view.p.distance(v.view.p)*meters>.014).sort((x,y)=>byDistance(x,y,.085)).slice(0,2);
    if(!backups.length)return middle;
    const wide=triangulate(outerFeatures(live.frame),a,backups,.014);
    return wide.reason&&middle.points>wide.points?middle:wide;
}

export class ContactReview{
    constructor(log,began){this.log=log;this.began=began;this.current=null;}
    reset(){this.current=null;this.history=[];this.eye=null;this.latest=null;this.pose=null;this.pending=null;}
    gap(){this.history=[];this.latest=null;this.pending=null;}
    placed(history,camera,stage,time){
        this.reset();
        this.history=history.slice(-9);
        this.eye=camera.getPosition().clone();
        this.sight=this.eye.clone().sub(stage.getPosition()).normalize();
        this.at=time;this.last=-Infinity;
        this.current={placedMs:Math.round(time-this.began),anchorUp:[stage.up.x,stage.up.y,stage.up.z],initial:{status:'unmeasured'},side:{status:'unmeasured'},spotMarks:[],samples:[]};
        this.log.placements.push(this.current);
    }
    observe(image,k,camera,stage,meters,time,exposure,source='native'){
        if(!this.current)return;
        const p=camera.getPosition(),delta=p.clone().sub(this.eye),up=stage.up;
        const sideCm=delta.clone().addScaled(up,-delta.dot(up)).length()*meters*100;
        const line=p.clone().sub(stage.getPosition()).normalize();
        const angle=degrees*Math.acos(Math.min(1,Math.max(-1,line.dot(this.sight))));
        const phase=time-this.at<=900&&sideCm<6?'initial':sideCm>=8&&angle>=12?'side':'between';
        this.pose={phase,sideCm:rounded(sideCm),viewAngleDeg:rounded(angle),source};
        this.pending=null;
        if(time-this.last<135)return;
        this.last=time;
        const view={p:p.clone(),q:camera.getRotation().clone(),inv:camera.getWorldTransform().clone().invert(),time:exposure};
        const live=source==='native'?{frame:sampleImage(image),view}:null;
        const result=live?(refinePlane(live,this.history,k,stage,meters,outerFeatures,fitWoodPlane)??independentPlane(live,this.history,k,stage,meters)):{reason:live?'changing-view':'wood-recovery-pose'};
        if(live){this.history.push(live);this.history=this.history.filter(f=>exposure-f.view.time<1800).slice(-12);}
        const row={...this.pose,ms:Math.round(time-this.began),...result,status:result.reason?'unmeasured':'estimated'};
        this.latest=row;
        if(row.status==='estimated')this.pending={row,raw:view,k,exposure};
        if(phase==='between')return;
        const current=this.current[phase];
        if(current.status==='unmeasured'||(phase==='side'&&row.status==='estimated'&&row.sideCm>current.sideCm))this.current[phase]=row;
        if(this.current.samples.length<160)this.current.samples.push(row);
    }
    rendered(camera,stage,meters,exposure,offsetMm=0){
        const p=this.pending;this.pending=null;
        if(!p||p.exposure!==exposure)return;
        const o=stage.getPosition(),up=stage.up;
        const wood=o.clone().addScaled(up,-p.row.anchorAboveWoodMm/(1000*meters));
        const bottom=o.clone().addScaled(up,(offsetMm)/(1000*meters));
        const displayed={inv:camera.getWorldTransform().clone().invert()};
        const a=project(p.raw,p.k,wood),b=project(displayed,p.k,bottom),c=project(p.raw,p.k,bottom);
        if(a&&b&&c){
            p.row.silhouetteToWoodPx=[rounded(4*(b[0]-a[0])),rounded(4*(b[1]-a[1]))];
            p.row.displayCameraShiftPx=[rounded(4*(b[0]-c[0])),rounded(4*(b[1]-c[1]))];
        }
    }
    mark(time){
        if(this.current&&this.current.spotMarks.length<24)this.current.spotMarks.push({ms:Math.round(time-this.began),...this.pose,woodEstimate:this.latest});
    }
}
