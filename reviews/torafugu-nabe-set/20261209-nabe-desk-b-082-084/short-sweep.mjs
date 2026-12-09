import {features,match,sampleImage} from '../20261207-nabe-startup-070-072/corners.mjs';
import {fit,trajectory,rotate} from '../20261207-nabe-startup-070-072/inertial-fit.mjs';

const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
const inv=q=>[-q[0],-q[1],-q[2],q[3]];
const median=v=>v.slice().sort((a,b)=>a-b)[v.length>>1];
function observedStep(prev,frame,q,k){
    const sides=[[],[]],vertical=[];
    for(const f of prev.features){
        const x=4*f.x+1,y=4*f.y+1;
        const r=rotate(inv(q),rotate(prev.q,[(x-k.cx)/k.fx,(k.cy-y)/k.fy,-1]));
        if(r[2]>-.5)continue;
        const dx=(k.cx-k.fx*r[0]/r[2]-x)/4,dy=(k.cy+k.fy*r[1]/r[2]-y)/4;
        const hit=match(f,frame,Math.round(dx),Math.round(dy));if(!hit)continue;
        sides[x<k.cx?0:1].push(4*(hit.dx-dx));vertical.push(4*(hit.dy-dy));
    }
    if(sides.some(a=>a.length<2))return null;
    const [left,right]=sides.map(median);
    if(Math.abs(left-right)>2.4+.38*Math.abs(left+right)||Math.abs(median(vertical))>1.6+.29*Math.abs(left+right))return null;
    return {left,right};
}
function imageAgreement(rows){
    const axis=rotate(rows[0].q,[1,0,0]);
    let energy=0,verticalEnergy=0;
    const sides=[{pv:0,vv:0},{pv:0,vv:0}];
    for(let i=1;i<rows.length;i++){
        const row=rows[i],prev=rows[i-1],step=row.step;
        const d=row.p.map((x,k)=>x-prev.p[k]),x=dot(d,axis);
        energy+=x*x;verticalEnergy+=Math.max(0,dot(d,d)-x*x);
        if(!step)continue;
        for(const [j,field] of ['left','right'].entries()){const v=-step[field];sides[j].pv+=x*v;sides[j].vv+=v*v;}
    }
    const good=rows.slice(1).filter(r=>r.step);
    if(good.length<(rows.length-1)*.72||energy<=0||verticalEnergy>energy*.16)return false;
    return sides.every(s=>s.vv>6&&s.pv>0&&s.pv*s.pv/(s.vv*energy)>.68);
}
export class ShortSweep {
    constructor(log,began){this.log=log;this.began=began;this.imu=[];this.reset();}
    reset(){this.rows=[];this.prev=null;this.candidate=null;this.started=null;this.lastFit=-Infinity;this.imu=[];}
    acceleration(time,a){
        const last=this.imu.at(-1);if(last&&time<=last.time)return;
        this.imu.push({time,a});while(this.imu.length&&time-this.imu[0].time>2200)this.imu.shift();
    }
    reject(reason){const out=this.log.reasons;out[reason]=(out[reason]||0)+1;return null;}
    frame(image,k,time,p,q){
        if(this.prev&&time<=this.prev.time)return;
        if(this.prev&&time-this.prev.time>105)this.reset();
        this.started??=time;if(time-this.started>4300)return;
        if(this.prev&&time-this.prev.time<23)return;
        const frame=sampleImage(image),step=this.prev?observedStep(this.prev,frame,q,k):null;
        this.prev={q,time,features:features(frame,true)};
        this.rows.push({time,p,q,step});
        while(this.rows.length&&time-this.rows[0].time>1300)this.rows.shift();
        if(step)this.log.supportedIntervals++;
    }
    estimate(now){
        if(now-this.lastFit<52||this.rows.length<10||this.imu.length<12)return null;
        this.lastFit=now;
        const end=this.imu.at(-1).time-32;
        const usable=this.rows.filter(r=>r.time<=end&&r.time>=this.imu[0].time+32);
        const last=usable.at(-1);if(!last||now-last.time>145)return this.reject('exposure-or-sensor-gap');
        let reason='short-window';
        for(const ms of [520,720,940,1120]){
            const r=usable.filter(x=>last.time-x.time<=ms);
            if(r.length<10||last.time-r[0].time<365)continue;
            if(!imageAgreement(r)){reason='image-and-map';continue;}
            const right=rotate(r[0].q,[1,0,0]),speeds=this.imu.filter(v=>v.time>=r[0].time&&v.time<=last.time)
                .map(v=>dot(rotate(r[0].q,v.a),right));
            if(!speeds.some(v=>v>.22)||!speeds.some(v=>v<-.22)){reason='need-acceleration-and-braking';continue;}
            const options=[];
            for(const lag of [-32,-16,0,16,32]){
                const x=trajectory(r,this.imu,lag);if(!x)continue;
                const f=fit(x,0,x.length);
                if(!(f?.s>.0001&&f.s<8&&f.quality>.977&&f.signal>.00145&&f.freeSignal>.00042&&
                    f.freeQuality>.92&&Math.abs(f.free/f.s-1)<.055&&Math.hypot(...f.bias)<.50))continue;
                const edge=Math.max(2,Math.round(x.length*.17));
                if([fit(x,edge,x.length),fit(x,0,x.length-edge)].some(g=>!g||Math.abs(g.s/f.s-1)>.048))continue;
                options.push({lag,f});
            }
            if(!options.length){reason='scale-or-bias-disagreement';continue;}
            const best=options.reduce((a,b)=>a.f.quality>b.f.quality?a:b);
            if(options.some(o=>o.f.quality>=best.f.quality-.003&&Math.abs(o.f.s/best.f.s-1)>.04)){reason='ambiguous-time-offset';continue;}
            const gain=best.f.s,c=this.candidate,span=Math.round(last.time-r[0].time);
            const evidence={ms:Math.round(now-this.began),gain,spanMs:span,lagMs:best.lag,quality:best.f.quality,frames:r.length};
            this.log.numeric++;this.log.firstNumericMs??=evidence.ms;
            if(this.log.candidates.length<32)this.log.candidates.push(evidence);
            if(!c||last.time-c.end>260||Math.abs(gain/c.gain-1)>.038){this.candidate={end:last.time,gain};return this.reject('confirm-next-exposure');}
            if(last.time-c.end<60)return null;
            this.log.accepted=evidence;
            return {method:'short-horizontal-image-imu',metersPerMapUnit:(gain+c.gain)/2,durationsMs:[span]};
        }
        return this.reject(reason);
    }
}
