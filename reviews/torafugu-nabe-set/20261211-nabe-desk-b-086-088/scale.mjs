import {trajectory, fit, dot, qdot} from './curvature.mjs';

// Compare two disjoint portions of the slide. Each fit removes its own
// position and velocity, so a single translational jump cannot set the scale.
function measure(rows, lag) {
    if (!rows) return null;
    const n = rows.length, mid = n >> 1;
    const spatial = fit(rows, 0, n);
    if (!spatial || Math.max(spatial.quality,spatial.freeQuality) < .84 || spatial.signal < .003) return null;
    const axis = spatial.a.slice();
    // A symmetric turn can have almost no mean acceleration. The longest
    // visual chord still identifies the direction of a mostly straight slide.
    let furthest = 0;
    for (const p of rows) {
        const d = p.p.map((v,k) => v-rows[0].p[k]), len = Math.hypot(...d);
        if (len > furthest) { furthest = len; for(let k=0;k<3;k++)axis[k]=d[k]/len; }
    }
    if (!furthest) return null;
    // Sensor coordinate conventions can reverse the measured specific force.
    // One polarity must explain the entire motion and both halves.
    const polarity=Math.sign(spatial.free);
    const axial = rows.map(r => ({time:r.time, p:[dot(r.p,axis),0,0], x:[polarity*dot(r.x,axis),0,0]}));
    const full = fit(axial,0,n);
    if (!full || full.freeQuality < .94 || full.freeSignal < .0011 ||
        !(full.free > .002 && full.free < 20) || Math.abs(full.free/Math.abs(spatial.free)-1)>.075 ||
        Math.abs(full.freeBias[0])>1.2) return null;
    // Estimate one constant accelerometer bias from the change in curvature.
    // The independent halves must then recover the same scale at two positions.
    const corrected = axial.map(r=>({...r,x:[r.x[0]-.5*full.freeBias[0]*((r.time-axial[0].time)/1000)**2,0,0]}));
    const left=fit(corrected,0,mid), right=fit(corrected,mid,n);
    if (!left || !right || Math.min(left.time,right.time)<.15 || Math.min(left.quality,right.quality)<.93 ||
        Math.min(left.signal,right.signal)<.00075 || Math.abs(left.a[0]-right.a[0])<.30) return null;
    const spread=Math.max(Math.abs(left.s/full.free-1),Math.abs(right.s/full.free-1),Math.abs(left.s/right.s-1));
    if (!(spread < .085)) return null;
    return {metersPerMapUnit:full.free,polarity,lagMs:lag,spread,quality:full.freeQuality,
        score:spread*.5+(1-full.freeQuality)+.00014*Math.abs(lag),
        intervals:[[rows[0].time,rows[mid-1].time,left.s],[rows[mid].time,rows[n-1].time,right.s]]};
}
function independent(poses,motion,history) {
    if(poses.length<14||motion.length<16)return null;
    const last=poses.at(-1).time, tail=motion.at(-1).time;
    let begin=Math.max(poses[0].time,motion[0].time+35,last-1450);
    for(let i=poses.length-1;i>0&&poses[i].time>begin;i--){
        if(poses[i].time-poses[i-1].time>110){begin=poses[i].time;break;}
    }
    for(let i=motion.length-1;i>0&&motion[i].time>begin;i--){
        if(motion[i].time-motion[i-1].time>65){begin=Math.max(begin,motion[i].time+35);break;}
    }
    const p=poses.filter(r=>r.time>=begin && r.time<=tail-35);
    if(p.length<14 || p.at(-1).time-p[0].time<495 || p.some(r=>Math.abs(qdot(p[0].q,r.q))<.993))return null;
    // A missing exposure can hide a turn between endpoints. Defer the early
    // fit on irregular video and leave the longer-window estimator available.
    const gaps=p.slice(1).map((r,i)=>r.time-p[i].time);
    if(gaps.filter(g=>g>50).length>Math.max(1,Math.floor(p.length/20)) ||
        (p.at(-1).time-p[0].time)/(p.length-1)>43)return null;
    const imu=motion.filter(r=>r.time>=p[0].time-110);
    const fits=[],arcSamples=[];
    const short=p.filter(r=>r.time>=p.at(-1).time-850);
    for(const window of (p.length-short.length>=4 && short.length>=14?[short,p]:[p])){
        for(const lag of [0,-30,30]){
            const rows=trajectory(window,imu,lag);
            const result=measure(rows,lag);
            if(result)fits.push(result);
            if(window===short || (window===p && p.length-short.length<4)){
                const arc=rows&&fit(rows,0,rows.length);
                if(arc && arc.freeQuality>.90 && arc.freeSignal>.00075 && Math.hypot(...arc.freeBias)<1.2 &&
                    Math.abs(arc.free)>.002 && Math.abs(arc.free)<20)
                    arcSamples.push({metersPerMapUnit:Math.abs(arc.free),polarity:Math.sign(arc.free),lagMs:lag,
                        start:rows[0].time,end:rows.at(-1).time,quality:arc.freeQuality});
            }
        }
    }
    // Slow hand movements need not yield two strongly curved half-slides in
    // one second. Remember complete, bias-corrected arcs and look for the
    // same gain in another arc with no shared camera or IMU samples.
    if(short.length>=14 && short.at(-1).time-short[0].time>=500){
        const samples=arcSamples;
        samples.sort((a,b)=>b.quality-a.quality);
        const arc=samples[0];
        if(arc && !samples.some(s=>s.quality>arc.quality-.025 && Math.abs(s.metersPerMapUnit/arc.metersPerMapUnit-1)>.065)){
            while(history.length && arc.end-history[0].end>3500)history.shift();
            const match=history.filter(a=>a.end+65<arc.start && a.polarity===arc.polarity &&
                Math.abs(a.metersPerMapUnit/arc.metersPerMapUnit-1)<.065).sort((a,b)=>b.quality-a.quality)[0];
            if(match){
                const spread=Math.abs(match.metersPerMapUnit/arc.metersPerMapUnit-1);
                fits.push({...arc,metersPerMapUnit:(match.metersPerMapUnit+arc.metersPerMapUnit)*.5,
                    spread,score:spread*.5+1-Math.min(match.quality,arc.quality),
                    intervals:[match,arc].map(a=>[a.start,a.end,a.metersPerMapUnit])});
            }
            history.push(arc);
        }
    }
    fits.sort((a,b)=>a.score-b.score);
    if(!fits.length || fits.some(f=>f.score<fits[0].score+.018 && Math.abs(f.metersPerMapUnit/fits[0].metersPerMapUnit-1)>.075))return null;
    return fits[0];
}

export class ScaleAgreement {
    constructor(log={}) { this.log=log; this.reset(); }
    reset() { this.last=-Infinity;this.candidate=null;this.fallback=null;this.lastIMU=null;this.arcs=[]; }
    choose(poses,motion,now,previous) {
        if(!poses.length || !motion.length)return null;
        const end=poses.at(-1).time;
        if(Number.isFinite(this.last) && (poses[0].time>this.last || end-this.last>145 ||
            (this.lastIMU!==null && motion[0].time>this.lastIMU)))this.reset();
        for(let i=motion.length-1;this.lastIMU!==null && i>0 && motion[i].time>this.lastIMU;i--){
            if(motion[i].time-motion[i-1].time>65){this.reset();break;}
        }
        this.lastIMU=motion.at(-1).time;
        if(end-this.last>=55){
            this.last=end;
            const fit=independent(poses,motion,this.arcs);
            if(fit){
                const old=this.candidate;
                if(old && old.fit.polarity===fit.polarity && end-old.time>=55 && end-old.time<=320 &&
                    Math.abs(fit.metersPerMapUnit/old.fit.metersPerMapUnit-1)<.04){
                    const scale=.5*(fit.metersPerMapUnit+old.fit.metersPerMapUnit);
                    Object.assign(this.log,{route:'independent',previous:previous?.metersPerMapUnit??null,
                        polarity:fit.polarity,lagMs:fit.lagMs,intervals:fit.intervals,spread:fit.spread,quality:fit.quality});
                    return {method:'independent-motion-windows',metersPerMapUnit:scale};
                }
                this.candidate={time:end,fit};
            }
        }
        if(previous && !this.fallback)this.fallback={at:now,lock:previous};
        if(!this.fallback)return null;
        const witness=this.candidate && end-this.candidate.time<420?this.candidate.fit:null;
        // A supported legacy estimate can be used immediately when independently
        // corroborated. Give conflicting or missing evidence a bounded recheck.
        const agreement=witness&&Math.abs(witness.metersPerMapUnit/this.fallback.lock.metersPerMapUnit-1)<.04;
        if(witness && !agreement && now-this.fallback.at < 320)return null;
        Object.assign(this.log,{route:'previous',corroborated:!!agreement,recheckMs:Math.round(now-this.fallback.at),
            measuredScale:witness?.metersPerMapUnit??null});
        return this.fallback.lock;
    }
}
