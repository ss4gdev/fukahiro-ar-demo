import {FirstSlide} from '../20261208-nabe-iphone-grain-anchor-v073/startup-observation.mjs';

const key = (x,y) => x + ',' + y;
function relativeMatches(origin, row) {
    if (!origin.byCorner) origin.byCorner = new Map(origin.matches.map(p => [key(p[0],p[1]),p]));
    const shared = [];
    for (const [x,y,dx,dy,sector] of row.matches) {
        const p = origin.byCorner.get(key(x,y));
        if (p) shared.push([x+p[2],y+p[3],dx-p[2],dy-p[3],sector]);
    }
    return shared;
}

export class PairedSlide extends FirstSlide {
    constructor(...args) {
        super(...args);
        this.log.pairedExposure = {captured:0, paired:0, duplicate:0, unmatched:0, mapEpochs:0,
            referenceGaps:0, windows:0, rebased:0, bridged:0, reasons:{}, samples:[]};
    }
    reset() { super.reset(); this.mapInterrupted = false; }
    capture(image,time) {
        const before = this.lastTime;
        super.capture(image,time);
        if (time === this.lastTime && before !== time) this.log.pairedExposure.captured++;
    }
    startTrack(frame,time,attitude,image) {
        const t=this.track, last=t?.rows.at(-1);
        // Keep a reference through one unmatched photo. Only actual matches to
        // its original corners on the next exposure can continue this segment.
        if (t && !t.skipped && time-last.time<=88 && time-t.start<=1400 &&
                frame.w===t.w && frame.h===t.h && attitude?.q && last.orientation?.q &&
                attitude.source===last.orientation.source) {
            t.skipped=time; this.log.pairedExposure.referenceGaps++; return;
        }
        super.startTrack(frame,time,attitude,image);
    }
    missingPose() {
        if (this.mapInterrupted) return;
        this.mapInterrupted=true; this.log.pairedExposure.mapEpochs++;
        // The tracker may restart at another origin. Photographs and sensor
        // samples are independent of that origin; native coordinates are not.
        for (const row of this.track?.rows || []) { delete row.p; delete row.q; }
        if (this.track) delete this.track.pairedCache;
        this.lastCandidate=null; this.poseFrame=false;
    }
    pose(time,p,q,k,exposure=time) {
        if (!this.active) return;
        this.poseSeen=true;
        const s=this.log.pairedExposure, t=this.track;
        const row=t?.rows.findLast(r=>r.time===exposure);
        if (!row) { s.unmatched++; return; }
        if (row.q) { s.duplicate++; return; }
        s.paired++; this.mapInterrupted=false; this.k=k;
        row.p=p.slice(); row.q=q.slice(); delete t.pairedCache;
        if (t.skipped && row.time>t.skipped) t.skipped=null;
    }
    window(t, origin, k) {
        const rows=[];
        let bridged=0,missing=0;
        for (const row of t.rows) {
            if (row.time<origin.time) continue;
            const cache=row.relativeFlow ??= new Map();
            if (!cache.has(origin.time)) cache.set(origin.time,
                this.optical(origin,{orientation:row.orientation,time:row.time,
                    matches:relativeMatches(origin,row)},k));
            const flow=cache.get(origin.time);
            if (!flow) {missing++; continue;}
            if (rows.length && (missing>1 || row.time-rows.at(-1).time>112)) {
                rows.length=0;bridged=0;
            } else if (missing && rows.length) bridged++;
            missing=0;
            rows.push({...flow,map:row.p,mapQ:row.q});
        }
        // A fit returned to the placer must include the current registered exposure.
        if (missing || rows.at(-1)?.time!==this.lastTime) return null;
        const cal=this.calibration(rows,k);
        if (!cal) return null;
        return {cal,rows,bridged,origin:origin.time};
    }
    evidence() {
        const t=this.track, k=this.k, newest=t?.rows.at(-1);
        if (!k || !newest?.q || newest.time!==this.lastTime) return null;
        if (t.pairedCache?.time===newest.time) return t.pairedCache.result;
        // A change in viewing angle can invalidate a plane fit to the first
        // photo. Try recent photographed origins with shared corner identities.
        const origins=[t.rows[0]];
        for (const row of t.rows) {
            if (row.time-origins.at(-1).time>=100 && newest.time-row.time>=95) origins.push(row);
        }
        const candidates=[origins[0],...origins.slice(1).slice(-5)];
        let evidence=null;
        const s=this.log.pairedExposure;
        for (const origin of candidates) {
            s.windows++;
            evidence=this.window(t,origin,k);
            if (evidence) break;
            const why=this.calibrationReason || 'missing-optical-evidence';
            s.reasons[why]=(s.reasons[why]||0)+1;
        }
        if (evidence) {
            if (evidence.origin!==t.start) s.rebased++;
            if (evidence.bridged) s.bridged++;
        }
        if (s.samples.length<95 && (!s.samples.length || newest.time-this.began-s.samples.at(-1).ms>=85)) {
            s.samples.push({ms:Math.round(newest.time-this.began),paired:t.rows.filter(r=>r.q).length,
                firstMs:evidence?Math.round(evidence.origin-this.began):null, mapped:evidence?.cal.m.length??0,
                reason:evidence?'calibrated':this.calibrationReason||'missing-optical-evidence'});
        }
        t.pairedCache={time:newest.time,result:evidence};
        return evidence;
    }
}
