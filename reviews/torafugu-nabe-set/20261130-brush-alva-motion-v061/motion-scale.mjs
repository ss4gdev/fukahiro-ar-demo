// Sample camera translations and the independent gravity-free acceleration at
// the same instants. Differences across three exposures remove initial velocity.
const step = 20;
const dot = (a,b) => a[0]*b[0] + a[1]*b[1] + a[2]*b[2];

function world(q,a) {
    const [x,y,z,w] = q, [u,v,s] = a;
    const i=2*(y*s-z*v), j=2*(z*u-x*s), k=2*(x*v-y*u);
    return [u+w*i+y*k-z*j, v+w*j+z*i-x*k, s+w*k+x*j-y*i];
}

function sampler(rows, maxGap) {
    let j=0;
    return (time,key) => {
        while (j+1<rows.length-1 && rows[j+1].time<time) j++;
        const a=rows[j], b=rows[j+1];
        if (!a || !b || a.time>time || b.time<time || b.time-a.time>maxGap || a.time>=b.time) return null;
        const f=(time-a.time)/(b.time-a.time);
        const sign=key==='q' && a.q.reduce((v,e,i)=>v+e*b.q[i],0)<0 ? -1 : 1;
        const v=a[key].map((n,i)=>n+(sign*b[key][i]-n)*f);
        if (key!=='q') return v;
        const len=Math.hypot(...v);
        return v.map(n=>n/len);
    };
}

function moments(list) {
    if (list.length<5) return null;
    let pp=0,pa=0,aa=0;
    const mp=[0,0,0], ma=[0,0,0];
    for (const {p,a} of list) {
        pp+=dot(p,p); pa+=dot(p,a); aa+=dot(a,a);
        for(let k=0;k<3;k++){mp[k]+=p[k];ma[k]+=a[k];}
    }
    const n=list.length, pr=pp-dot(mp,mp)/n, ar=aa-dot(ma,ma)/n, cross=pa-dot(mp,ma)/n;
    if (!(pr>0 && ar>0 && pp>0 && aa>0)) return null;
    return {scale:cross/pr, raw:pa/pp, signal:Math.sqrt(ar/n),
        quality:cross*cross/(ar*pr), rawQuality:pa*pa/(aa*pp)};
}

function observe(positions, force, span) {
    const triples=[];
    // The triangular kernel is the double integral of acceleration between
    // equal-duration endpoints. Divide both sides by duration squared.
    for (let i=span+1;i+span+1<positions.length;i+=2) {
        const a=[0,0,0],p=[0,0,0];
        for(let j=1-span;j<span;j++){
            const weight=(span-Math.abs(j))/(span*span);
            for(let k=0;k<3;k++)a[k]+=force[i+j][k]*weight;
        }
        const h=span*step/1000;
        for(let k=0;k<3;k++){
            for(const [offset,w] of [[-1,.25],[0,.5],[1,.25]]){
                const j=i+offset;
                p[k]+=w*(positions[j-span][k]-2*positions[j][k]+positions[j+span][k])/(h*h);
            }
        }
        triples.push({a,p});
    }
    return triples;
}

function gainAtOffset(p, q, accelerations, start, lag) {
    const read=sampler(accelerations,65), forces=[];
    for(let i=0;i<p.length;i++){
        const sample=read(start+i*step+lag,'a');
        if(!sample)return null;
        forces.push(world(q[i],sample));
    }
    // Project both independent measurements onto the lateral movement of the handset.
    const right=world(q[Math.floor(q.length/2)],[1,0,0]);
    const lateral=rows=>rows.map(({a,p})=>({a:[dot(a,right),0,0],p:[dot(p,right),0,0]}));
    const vectors=observe(p,forces,10);
    let lateralEnergy=0, total=0;
    for(const {a} of vectors){lateralEnergy+=dot(a,right)**2;total+=dot(a,a);}
    if(lateralEnergy<total*.68)return null;
    const short=lateral(observe(p,forces,8)),long=lateral(observe(p,forces,13));
    const fit=moments(long), independent=moments(short);
    if(!fit || !independent || fit.signal<.075 || fit.quality<.965 || fit.rawQuality<.945 ||
        independent.quality<.86 || Math.abs(independent.scale/fit.scale-1)>.035 ||
        Math.abs(fit.raw/fit.scale-1)>.055) return null;
    // A single change in speed cannot decide scale: the first and last
    // groups must both have observable changes and return compatible scales.
    const half=Math.floor(short.length/2);
    const first=moments(short.slice(0,half)), last=moments(short.slice(half));
    if(!first || !last || Math.min(first.signal,last.signal)<.035 ||
        Math.min(first.quality,last.quality)<.82 ||
        Math.max(Math.abs(first.scale/fit.scale-1),Math.abs(last.scale/fit.scale-1))>.075)return null;
    return {gain:Math.abs(fit.scale),lag,quality:fit.quality};
}

export function motionScale(poses,accelerations) {
    if(poses.length<15 || accelerations.length<18)return null;
    const end=Math.min(poses.at(-1).time,accelerations.at(-1).time-60);
    const start=Math.max(poses[0].time,accelerations[0].time+60,end-1550);
    if(end-start<920)return null;
    const pos=sampler(poses,105),rot=sampler(poses,105),p=[],q=[];
    for(let t=start;t<=end;t+=step){
        const v=pos(t,'p'), orientation=rot(t,'q');
        if(!v || !orientation)return null;
        if(q.length && Math.abs(orientation.reduce((n,x,k)=>n+x*q[0][k],0))<.993)return null;
        p.push(v);q.push(orientation);
    }
    const fits=[-60,-30,0,30,60].map(lag=>gainAtOffset(p,q,accelerations,start,lag))
        .filter(Boolean).sort((a,b)=>b.quality-a.quality);
    const best=fits[0];
    if(!best || !Number.isFinite(best.gain) || best.gain<=0 ||
        Math.abs(best.lag)===60 || fits.some(f=>f.quality>best.quality-.012 && Math.abs(f.gain/best.gain-1)>.025))return null;
    return {...best,end};
}

export function withMotionScale(Base) {
    return class MotionScale extends Base {
        reset(){super.reset();this.motionWitness=null;this.lastMotionFit=-Infinity;}
        interrupt(){super.interrupt();this.motionWitness=null;}
        solve(now){
            const prior=super.solve(now);
            if(prior || this.adaptiveLock || this.windowLock || now-this.lastMotionFit<80)return prior;
            this.lastMotionFit=now;
            if(!this.poses.length || now-this.poses.at(-1).time>150)return prior;
            const fit=motionScale(this.poses,this.motion);
            if(!fit)return prior;
            const other=this.motionWitness;
            if(!other || fit.end-other.end>360 || Math.abs(other.gain/fit.gain-1)>.022 || Math.abs(other.lag-fit.lag)>30){
                this.motionWitness=fit;
                return prior;
            }
            if(fit.end-other.end<100)return prior;
            this.mapMeters=(other.gain+fit.gain)/2;
            this.diagnostics.lastAccepted={method:'lateral-camera-imu-triples',offsetMs:fit.lag,quality:fit.quality,metersPerMapUnit:this.mapMeters};
            return this.mapMeters;
        }
    };
}
