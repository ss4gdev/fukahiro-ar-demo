// On a uniform clock, a second difference of position is the acceleration
// averaged with a triangular kernel. It cancels camera offset and velocity.
// Fit that identity on a short movement, profiling the camera/IMU clock offset.
const step = 20;
const maxLag = 4;
const dot = (a,b) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const length = v => Math.sqrt(dot(v,v));
const difference = (a,b) => a.map((v,i)=>v-b[i]);
const quaternionDot = (a,b) => dot(a,b)+a[3]*b[3];

function rotate([x,y,z,w],[a,b,c]) {
    const tx=2*(y*c-z*b),ty=2*(z*a-x*c),tz=2*(x*b-y*a);
    return [a+w*tx+y*tz-z*ty,b+w*ty+z*tx-x*tz,c+w*tz+x*ty-y*tx];
}

function resample(rows,times,maxGap,key,orientation=false) {
    const out=[];
    let j=rows.length-2;
    while(j>0 && rows[j].time>times[0])j--;
    for(const time of times) {
        while(j+1<rows.length-1 && rows[j+1].time<time)j++;
        const a=rows[j],b=rows[j+1],gap=b.time-a.time;
        if(time<a.time || time>b.time || gap<=0 || gap>maxGap)return null;
        const u=(time-a.time)/gap;
        const sign=orientation && quaternionDot(a[key],b[key])<0?-1:1;
        const value=a[key].map((v,k)=>v+u*(sign*b[key][k]-v));
        if(orientation){
            const norm=Math.hypot(...value);
            if(!(norm>.98))return null;
            for(let k=0;k<4;k++)value[k]/=norm;
        }
        out.push(value);
    }
    return out;
}

function fitOffset(rows,lag,axis,weak){
    const moments=[];
    let vv=0,va=0,aa=0,orthogonal=0,visualPower=0;
    for(const row of rows){
        const v=row.visual,a=row.acceleration[lag+maxLag];
        const x=dot(v,axis),y=dot(a,axis);
        moments.push({x,y});
        vv+=x*x;va+=x*y;aa+=y*y;
        orthogonal+=Math.max(0,dot(a,a)-y*y);
        visualPower+=dot(v,v);
    }
    const n=moments.length;
    if(vv<=0 || aa/n<(weak?.05:.12)**2 || vv<(weak?.40:.70)*visualPower || orthogonal>(weak?.5:.20)*aa)return null;
    // The origin of this fit is physically meaningful. Compare to an affine
    // fit as an independent check against constant acceleration bias.
    const meanV=moments.reduce((s,m)=>s+m.x,0)/n;
    const meanA=moments.reduce((s,m)=>s+m.y,0)/n;
    const varV=vv-n*meanV*meanV,varA=aa-n*meanA*meanA;
    if(varV<=0 || varA/n<(weak?.04:.08)**2)return null;
    const centered=(va-n*meanV*meanA)/varV,gain=va/vv;
    if(!Number.isFinite(gain) || !gain || Math.abs(centered/gain-1)>.12)return null;
    const error=Math.sqrt(Math.max(0,aa-va*gain)/aa);
    if(error>(weak?.22:.15))return null;
    return {gain,error,moments};
}

function halfGain(moments,start,end,weak){
    let xx=0,xy=0,yy=0;
    for(let i=start;i<end;i++){
        const {x,y}=moments[i];
        xx+=x*x;xy+=x*y;yy+=y*y;
    }
    if(xx<=0 || yy/(end-start)<(weak?.045:.10)**2 || xy*xy<.96*xx*yy)return null;
    return xy/xx;
}

function smooth(data,width) {
    return data.map((v,i)=>{
        if(i<width||i+width>=data.length)return v;
        const sum=[0,0,0];
        for(let j=-width;j<=width;j++){
            const weight=(width+1-Math.abs(j))/(width+1)**2;
            for(let k=0;k<3;k++)sum[k]+=data[i+j][k]*weight;
        }
        return sum;
    });
}

function estimate(poses,motion,weak) {
    // A longer kernel bounds position jitter when the travel is only a few
    // centimetres. Short, well-excited motion can use the early direct fit.
    const radius=weak?13:7,width=weak?4:1;
    const end=Math.min(poses.at(-1).time,motion.at(-1).time);
    const begin=Math.max(end-(weak?2500:1540),poses[0].time,motion[0].time);
    const count=Math.floor((end-begin)/step)+1;
    if(count<(weak?84:48))return null;
    const times=Array.from({length:count},(_,i)=>end-(count-1-i)*step);
    const p=resample(poses,times,105,'p'),q=resample(poses,times,105,'q',true);
    const a=resample(motion,times,63,'a');
    if(!p || !q || !a || q.some(v=>Math.abs(quaternionDot(v,q[0]))<.998))return null;
    const world=smooth(a.map((v,i)=>rotate(q[i],v)),width);
    const smoothed=smooth(p,width);
    const forces=[];
    for(let i=radius;i<count-radius;i++){
        const sum=[0,0,0];
        for(let j=1-radius;j<radius;j++){
            const weight=(radius-Math.abs(j))/(radius*radius);
            for(let k=0;k<3;k++)sum[k]+=world[i+j][k]*weight;
        }
        forces[i]=sum;
    }
    const rows=[];
    const h2=(radius*step/1000)**2;
    for(let i=radius+maxLag+width;i<count-radius-maxLag-width;i++){
        const visual=smoothed[i].map((x,k)=>(smoothed[i-radius][k]-2*x+smoothed[i+radius][k])/h2);
        rows.push({visual,acceleration:forces.slice(i-maxLag,i+maxLag+1)});
    }
    // Dominant observed acceleration supplies the slide axis; retain both
    // perpendicular energies in fitOffset so a bad axis cannot make a match.
    if(weak){
        // A phone's motion signal can retain a constant bias even at fixed
        // attitude. Center the filtered accelerations and visual curvatures;
        // the centered fit requires time-varying acceleration to set scale.
        for(let k=0;k<3;k++){
            const pv=rows.reduce((sum,r)=>sum+r.visual[k],0)/rows.length;
            const av=rows.reduce((sum,r)=>sum+r.acceleration[maxLag][k],0)/rows.length;
            for(const row of rows)row.visual[k]-=pv;
            for(let i=radius;i<count-radius;i++)forces[i][k]-=av;
        }
    }
    const signals=rows.map(row=>row.acceleration[maxLag]);
    const strongest=signals.reduce((a,b)=>dot(a,a)>dot(b,b)?a:b);
    const peak=length(strongest);
    if(peak<(weak?.08:.22))return null;
    let axis=strongest.map(v=>v/peak);
    for(let pass=0;pass<4;pass++){
        const next=[0,0,0];
        for(const v of signals){
            const projection=dot(v,axis);
            for(let k=0;k<3;k++)next[k]+=projection*v[k];
        }
        const norm=length(next);
        if(!(norm>0))return null;
        axis=next.map(v=>v/norm);
    }
    const fits=[];
    for(let lag=-maxLag;lag<=maxLag;lag++){
        const trial=fitOffset(rows,lag,axis,weak);
        if(trial)fits.push({...trial,lag});
    }
    fits.sort((a,b)=>a.error-b.error);
    if(!fits.length)return null;
    const best=fits[0];
    // Absolute clock offsets at the search boundary are not constrained.
    if(Math.abs(best.lag)===maxLag || best.error>(weak?.15:.085))return null;
    if(fits.some(f=>f.error<=best.error+.018 && Math.abs(f.gain/best.gain-1)>.035))return null;
    const spacing=2*(radius+width);
    const half=Math.floor((rows.length-spacing)/2);
    if(half<4)return null;
    const first=halfGain(best.moments,0,half,weak);
    const last=halfGain(best.moments,rows.length-half,rows.length,weak);
    if(first===null || last===null || Math.abs(first/best.gain-1)>.045 || Math.abs(last/best.gain-1)>.045 ||
        Math.abs(first-last)>.055*Math.abs(best.gain))return null;
    const travel=Math.max(...p.map(v=>length(difference(v,p[0]))))*Math.abs(best.gain);
    if(travel<(weak?.012:.022))return null;
    return {gain:best.gain,error:best.error,lag:best.lag*step,start:times[0],end,weak};
}

function displacementWitness(estimator,now,match){
    // Weak motion is vulnerable to residual optical or accelerometer bias.
    // Corroborate it with the parent solver's independent displacement fit.
    // Use the median of the active cluster, rather than picking the one arc
    // that happens to agree with the candidate.
    const pairs=[...(estimator.pairs||[]),...(estimator.windowPairs||[])].filter(p=>now-p.time<280);
    if(!pairs.length)return null;
    const gains=pairs.map(p=>p.gain).sort((a,b)=>a-b);
    const middle=Math.floor(gains.length/2);
    const gain=gains.length%2?gains[middle]:(gains[middle-1]+gains[middle])/2;
    if(Math.abs((gains.at(-1)-gains[0])/gain)>.04 || Math.abs(gain/match.gain-1)>.033)return null;
    return gain;
}

export function withShortScale(Parent){
    return class ShortScale extends Parent {
        reset(){super.reset();this.shortLast=-Infinity;this.shortMatch=null;this.shortConfirmed=[];}
        solve(now){
            const known=super.solve(now);
            if(known || this.windowLock || this.adaptiveLock || !this.poses.length || !this.motion.length)return known;
            const last=this.poses.at(-1).time;
            if(now-last>150 || last-this.shortLast<65)return known;
            this.shortLast=last;
            const match=estimate(this.poses,this.motion,false)||estimate(this.poses,this.motion,true);
            this.shortConfirmed=this.shortConfirmed.filter(c=>now-c.end<3700);
            if(match){
                const prev=this.shortMatch;
                if(!prev || match.weak!==prev.weak || match.end-prev.end>350 || Math.abs(match.gain/prev.gain-1)>.035 || Math.abs(match.lag-prev.lag)>20){
                    this.shortMatch=match;
                } else if(match.end-prev.end>=100){
                    this.shortConfirmed.push({...match,start:prev.start,gain:(match.gain+prev.gain)/2});
                }
            }
            for(const confirmed of this.shortConfirmed){
                const other=confirmed.weak?displacementWitness(this,now,confirmed):confirmed.gain;
                if(other===null)continue;
                this.mapMeters=Math.abs(other);
                this.diagnostics.lastAccepted={method:'lag-profiled-curvature',metersPerMapUnit:this.mapMeters,
                    quality:1-confirmed.error**2,offsetMs:confirmed.lag};
                return this.mapMeters;
            }
            return known;
        }
    };
}
