import {EarlyScale as Prior} from '../20261212-nabe-desk-b-095-097/early-scale.mjs';
import {trajectory,fit} from '../20261211-nabe-desk-b-086-088/curvature.mjs';

// Estimate scale across a reversal of translation. Removing the constant
// acceleration term allows a small sensor bias without treating it as motion.
export class EarlyScale {
    constructor(log){this.log=log;this.prior=new Prior(log);this.reset();}
    reset(){this.prior.reset();this.last=null;this.witnesses=[];}
    choose(poses,motion,now){
        const standard=this.prior.choose(poses,motion,now);
        if(standard || poses.length<11 || motion.length<18)return standard;
        const end=Math.min(poses.at(-1).time,motion.at(-1).time-24);
        if(this.last!=null && (this.last>end || end-this.last>160))this.witnesses=[];
        if(this.last!=null && end>=this.last && end-this.last<85)return null;
        this.last=end;
        const views=poses.filter(p=>p.time<=end && p.time>=end-1200 && p.time>=motion[0].time+24);
        if(views.length<10||now-views.at(-1).time>155)return null;
        let best=null;
        for(const lag of [-24,0,24]){
            const data=trajectory(views,motion,lag);
            if(!data)continue;
            for(const span of [550,850,1150]){
                const start=data.findIndex(r=>r.time>=end-span);
                if(start<0 || data.length-start<10 || end-data[start].time<span*.78)continue;
                const full=fit(data,start,data.length);
                if(!full||full.freeQuality<.84||full.freeSignal<.0011||full.signal<.002||
                    Math.hypot(...full.freeBias)>.62||!(Math.abs(full.free)>.001&&Math.abs(full.free)<12))continue;
                const cut=Math.max(2,Math.floor((data.length-start)/5));
                const halves=[fit(data,start+cut,data.length),fit(data,start,data.length-cut)];
                if(halves.some(f=>!f || f.freeQuality<.74 || Math.abs(f.free/full.free-1)>.15))continue;
                if(!best||full.freeQuality>best.quality)best={gain:full.free,quality:full.freeQuality,lag,span,end};
            }
        }
        this.witnesses=this.witnesses.filter(w=>end-w.end<=1800);
        if(!best)return null;
        const supporting=this.witnesses.filter(w=>end-w.end>=170 && Math.abs(w.gain/best.gain-1)<=.055);
        this.witnesses.push(best);
        if(!supporting.length)return null;
        const values=[...supporting,best].map(w=>Math.abs(w.gain)).sort((a,b)=>a-b);
        this.log.reversal={span:best.span,lag:best.lag,quality:best.quality,support:supporting.length+1};
        return {method:'corroborated-reversal',metersPerMapUnit:values[Math.floor(values.length/2)]};
    }
}
