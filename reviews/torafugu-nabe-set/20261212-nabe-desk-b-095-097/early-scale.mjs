import {trajectory,fit} from '../20261211-nabe-desk-b-086-088/curvature.mjs';

// A short segment is informative only if acceleration changes direction.
// Compare the map and IMU after removing position, velocity, and constant bias.
function estimate(poses, motion, lag) {
    const rows=trajectory(poses,motion,lag);
    if(!rows)return null;
    const n=rows.length,full=fit(rows,0,n);
    if(!full || full.quality<.75 || full.freeQuality<.90 || full.freeSignal<.0006 ||
        full.signal<.0013)return null;
    const edge=Math.max(2,Math.floor(n/5));
    const earlier=fit(rows,0,n-edge),later=fit(rows,edge,n);
    if(!earlier||!later||Math.min(earlier.freeQuality,later.freeQuality)<.85 ||
        Math.abs(earlier.free/full.free-1)>.085 || Math.abs(later.free/full.free-1)>.085)return null;
    const gain=Math.abs(full.free);
    if(!(gain>.001 && gain<12) || Math.hypot(...full.freeBias)>.85)return null;
    return {gain,sign:Math.sign(full.free),quality:full.freeQuality,lag};
}

export class EarlyScale {
    constructor(log){this.log=log;this.reset();}
    reset(){this.last=null;this.previous=null;this.origin=null;}
    choose(poses,motion,now) {
        if(poses.length<11 || motion.length<14)return null;
        const end=poses.at(-1).time;
        if(this.last!=null && (end<this.last || end-this.last>160))this.reset();
        if(this.last!=null && end-this.last<65)return null;
        this.last=end;
        const maxTime=Math.min(end,motion.at(-1).time-24);
        const recent=poses.filter(r=>r.time<=maxTime && r.time>=maxTime-760 && r.time>=motion[0].time+24);
        if(recent.length<10 || recent.at(-1).time-recent[0].time<320 || now-recent.at(-1).time>155)return null;
        const fits=[-24,0,24].map(lag=>estimate(recent,motion,lag)).filter(Boolean).sort((a,b)=>b.quality-a.quality);
        if(!fits.length)return null;
        const fit=fits[0];
        if(fits.some(f=>f.quality>fit.quality-.00008 && Math.abs(f.gain/fit.gain-1)>.045))return null;
        const old=this.previous;this.previous={...fit,time:end};
        this.log.candidates++;
        if(!old||old.sign!==fit.sign||end-old.time>350||Math.abs(fit.gain/old.gain-1)>.035)return null;
        this.log.confirmed={lag:fit.lag,quality:fit.quality,frames:recent.length,spanMs:Math.round(recent.at(-1).time-recent[0].time)};
        return {method:'short-bias-checked-motion',metersPerMapUnit:(fit.gain+old.gain)/2};
    }
}
