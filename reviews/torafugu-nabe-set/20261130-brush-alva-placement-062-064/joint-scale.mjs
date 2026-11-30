// Jointly fit metres per map unit and one accelerometer bias over several
// short bends. Each block has its own unknown start position and velocity.
import {withMotionScale as withV061} from '../20261130-brush-alva-motion-v061/motion-scale.mjs';

const dt = .025;
const step = dt * 1000;
const dot = (a, b) => a.reduce((s, x, k) => s + x * b[k], 0);
const zero = () => [0, 0, 0];

function bracket(series, t, cursor, maxGap) {
    while (cursor.i + 1 < series.length && series[cursor.i + 1].time < t) cursor.i++;
    const a = series[cursor.i], b = series[cursor.i + 1];
    if (!a || !b || a.time > t || b.time < t || b.time <= a.time || b.time - a.time > maxGap) return null;
    return {a, b, fraction: (t - a.time) / (b.time - a.time)};
}

function interpolate({a, b, fraction}, key, sign = 1) {
    return a[key].map((x, k) => x + fraction * (sign * b[key][k] - x));
}

function rotate([x, y, z, w], [a, b, c]) {
    const i = 2 * (y*c-z*b), j = 2 * (z*a-x*c), k = 2 * (x*b-y*a);
    return [a+w*i+y*k-z*j, b+w*j+z*i-x*k, c+w*k+x*j-y*i];
}

function alignedSamples(poses, motion, end, lag) {
    const rows = [], cp = {i:0}, ci = {i:0};
    const begin = Math.max(end - 2550, poses[0].time, motion[0].time - lag);
    for (let t = end - Math.floor((end-begin)/step)*step; t <= end; t += step) {
        const pose = bracket(poses, t, cp, 100), imu = bracket(motion, t+lag, ci, 65);
        if (!pose || !imu) { rows.length = 0; continue; }
        const q = interpolate(pose, 'q', dot(pose.a.q, pose.b.q) < 0 ? -1 : 1);
        const length = Math.hypot(...q);
        if (!(length > .98)) { rows.length = 0; continue; }
        const orientation = q.map(x=>x/length);
        rows.push({q:orientation, p:interpolate(pose,'p'), a:rotate(orientation,interpolate(imu,'a')),
            from:Math.min(pose.a.time,imu.a.time), to:Math.max(pose.b.time,imu.b.time)});
    }
    return rows;
}

// Sufficient statistics after removing a separate offset and slope in each
// coordinate. The quadratic time column models a constant acceleration bias.
function measureBlock(rows) {
    const n = rows.length, velocity = zero(), x = zero(), sx = zero(), sp = zero(), tx = zero(), tp = zero();
    const origin = rows[0].p, trajectory = [];
    let tt = 0, meanQ = 0, travel = 0;
    for (let i = 0; i < n; i++) {
        const row = rows[i], t = (i-(n-1)/2)*dt;
        if (Math.abs(dot(row.q,rows[0].q)) < .998) return null;
        const p = row.p.map((v,k)=>v-origin[k]);
        travel = Math.max(travel, Math.hypot(...p));
        for (let k=0; k<3; k++) {
            if (i) {
                const a = rows[i-1].a[k], b = row.a[k];
                x[k] += velocity[k]*dt + (2*a+b)*dt*dt/6;
                velocity[k] += (a+b)*dt/2;
            }
            sx[k] += x[k]/n; sp[k] += p[k]/n;
            tx[k] += t*x[k]; tp[k] += t*p[k];
        }
        tt += t*t; meanQ += t*t/(2*n);
        trajectory.push({p, x:x.slice(), t});
    }
    let pp=0, xx=0, px=0, qq=0;
    const pq=zero(), xq=zero();
    for (const row of trajectory) {
        const q=row.t*row.t/2-meanQ;
        qq+=q*q;
        for (let k=0;k<3;k++) {
            const p=row.p[k]-sp[k]-tp[k]*row.t/tt, x=row.x[k]-sx[k]-tx[k]*row.t/tt;
            pp+=p*p; xx+=x*x; px+=p*x; pq[k]+=p*q; xq[k]+=x*q;
        }
    }
    return {pp,xx,px,qq,pq,xq,n,travel};
}

function combine(blocks) {
    const total={pp:0,xx:0,px:0,qq:0,n:0,pq:zero(),xq:zero()};
    for (const b of blocks) {
        for (const key of ['pp','xx','px','qq','n']) total[key]+=b[key];
        for(let k=0;k<3;k++) {total.pq[k]+=b.pq[k];total.xq[k]+=b.xq[k];}
    }
    const {pp,xx,px,pq,xq,qq,n}=total;
    const vv=pp-dot(pq,pq)/qq, aa=xx-dot(xq,xq)/qq, va=px-dot(pq,xq)/qq;
    if (!(vv>0 && aa>0 && qq>0 && va*va/(vv*aa)>.94 && Math.sqrt(aa/n)>.00055)) return null;
    const gain=va/vv, bias=xq.map((v,k)=>(v-gain*pq[k])/qq);
    if (!Number.isFinite(gain) || Math.hypot(...bias)>.22) return null;
    return {gain,bias,quality:va*va/(vv*aa)};
}

function agrees(b, fit, tolerance) {
    const {gain,bias}=fit;
    const aa=b.xx-2*dot(bias,b.xq)+dot(bias,bias)*b.qq;
    const va=b.px-dot(bias,b.pq);
    if (!(aa>0 && b.pp>0 && Math.sqrt(aa/b.n)>.0005 && b.travel*Math.abs(gain)>.006)) return false;
    const error=Math.max(0,aa-2*gain*va+gain*gain*b.pp);
    return Math.abs(va/(b.pp*gain)-1)<=tolerance && error/aa<.085;
}

// Store real portions of camera movement, so that a pause between a start
// and a return does not have to coincide with a fixed partition of the stream.
export class ShortMoves {
    constructor(){this.blocks=[];this.confirmations=[];this.lastPoseTime=null;}
    update(poses,motion,arcs) {
        if(poses.length<10 || motion.length<14)return null;
        const end=Math.min(poses.at(-1).time,motion.at(-1).time);
        if(this.lastPoseTime!==null && end-this.lastPoseTime>230){this.blocks=[];this.confirmations=[];}
        this.lastPoseTime=end;
        const recentPos=poses.filter(p=>p.time>=end-1150);
        const recentImu=motion.filter(a=>a.time>=end-1150);
        if(recentPos.length<10 || recentImu.length<12)return null;
        const grid=alignedSamples(recentPos,recentImu,end,0);
        this.blocks=this.blocks.filter(b=>end-b.end<5000);
        this.confirmations=this.confirmations.filter(c=>end-c.end<1400);
        const fresh=[];
        for(const length of [15,23,31]){
            if(grid.length<length)continue;
            const slice=grid.slice(-length), info=measureBlock(slice);
            if(info && Math.sqrt(info.xx/info.n)>.00056){
                fresh.push({...info,start:slice[0].from,end:slice.at(-1).to});
            }
        }
        const fits=[];
        const witnesses=[];
        for(const arc of arcs) {
            if(!Number.isFinite(arc.gain) || arc.quality<.955 || end-arc.end>4500)continue;
            const last=witnesses.at(-1);
            if(last && Math.abs(arc.end-last.end)<90) {
                if(arc.quality>last.quality)witnesses[witnesses.length-1]=arc;
            } else witnesses.push(arc);
        }
        // Two bends estimate the common scale and bias. An independently
        // measured arc can validate that fit even if the hand paused in between.
        if(witnesses.length)for(const a of this.blocks) {
            for(const b of fresh) {
                if(a.end>=b.start)continue;
                const fit=combine([a,b]);
                if(!fit || !agrees(a,fit,.09) || !agrees(b,fit,.09))continue;
                for(const arc of witnesses) {
                    const apart=x=>x.end<arc.from || x.start>arc.to;
                    if(!apart(a) || !apart(b) || Math.abs(arc.gain/fit.gain-1)>.03)continue;
                    fits.push({...fit,gain:(arc.gain+fit.gain)/2,start:Math.min(a.start,arc.from),end:b.end,
                        blocks:3,blockMs:b.end-b.start,witnessMs:arc.end-arc.start});
                    break;
                }
            }
        }
        this.blocks.push(...fresh);
        if(!fits.length)return null;
        fits.sort((a,b)=>a.gain-b.gain);
        const fit=fits[Math.floor(fits.length/2)];
        if(fits.some(f=>f.quality>=fit.quality-.008 && Math.abs(f.gain/fit.gain-1)>.045))return null;
        const long=alignedSamples(poses,motion,end,0).slice(-75);
        if(long.length<53)return null;
        const info=measureBlock(long);
        const span=info && combine([info]);
        if(!span || Math.abs(span.gain/fit.gain-1)>.028)return null;
        const earlier=this.confirmations.find(v=>fit.end-v.end>=350 && Math.abs(v.gain/fit.gain-1)<.022);
        this.confirmations.push(fit);
        return earlier?{...fit,gain:(fit.gain+earlier.gain)/2}:null;
    }
}

export function withJointScale(Baseline) {
    return class JointScale extends Baseline {
        reset(){super.reset();this.jointLast=-Infinity;this.shortMoves=new ShortMoves();}
        interrupt(){super.interrupt();this.jointLast=-Infinity;this.shortMoves=new ShortMoves();}
        solve(now) {
            const prior=super.solve(now);
            if(prior || this.adaptiveLock || this.windowLock || now-this.jointLast<105)return prior;
            if(!this.poses.length || now-this.poses.at(-1).time>150)return prior;
            this.jointLast=now;
            const fit=this.shortMoves.update(this.poses,this.motion,this.arcs);
            if(!fit)return prior;
            this.mapMeters=Math.abs(fit.gain);
            this.diagnostics.lastAccepted={method:'joint-short-motion-blocks',metersPerMapUnit:this.mapMeters,
                blocks:fit.blocks,shortBlockMs:Math.round(fit.blockMs),heldOutMs:Math.round(fit.witnessMs),quality:fit.quality,biasWorld:fit.bias};
            return this.mapMeters;
        }
    };
}

export const withMotionScale=Base=>withJointScale(withV061(Base));
