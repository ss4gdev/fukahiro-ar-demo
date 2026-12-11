// Twice-integrate the measured gravity-free acceleration at each exposure.
// Differences from a chord remove an unknown translation and initial velocity.
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const norm=a=>Math.hypot(...a);
const delta=(a,b)=>a.map((v,k)=>v-b[k]);
const qdot=(a,b)=>dot(a,b)+a[3]*b[3];
function rotate(q,v){
    const [x,y,z,w]=q,[a,b,c]=v;
    const tx=2*(y*c-z*b),ty=2*(z*a-x*c),tz=2*(x*b-y*a);
    return [a+w*tx+y*tz-z*ty,b+w*ty+z*tx-x*tz,c+w*tz+x*ty-y*tx];
}
function trajectory(poses,imu,lag){
    let j=0;
    const v=[0,0,0],x=[0,0,0],rows=[{...poses[0],x:x.slice()}];
    for(let i=1;i<poses.length;i++){
        const prev=poses[i-1],p=poses[i],lo=prev.time+lag,hi=p.time+lag;
        const same=qdot(prev.q,p.q);
        if(hi-lo>110||hi<=lo||Math.abs(same)<.999)return null;
        while(j+1<imu.length && imu[j+1].time<=lo)j++;
        let t=lo;
        while(t<hi){
            const a=imu[j],b=imu[j+1];
            if(!b || a.time>t || b.time-a.time>65||b.time<=a.time)return null;
            const end=Math.min(b.time,hi);
            const sample=time=>{
                const u=(time-a.time)/(b.time-a.time),w=(time-lo)/(hi-lo),sign=same<0?-1:1;
                const q=prev.q.map((val,k)=>val+(sign*p.q[k]-val)*w);
                const len=norm(q);
                return rotate(q.map(val=>val/len),a.a.map((val,k)=>val+(b.a[k]-val)*u));
            };
            const g=sample(t),h=sample(end),dt=(end-t)/1000;
            for(let k=0;k<3;k++){
                x[k]+=v[k]*dt+dt*dt*(2*g[k]+h[k])/6;
                v[k]+=(g[k]+h[k])*dt/2;
            }
            t=end;
            if(t===b.time && t<hi)j++;
        }
        rows.push({...p,x:x.slice()});
    }
    return rows;
}

// Fit a scale in the presence of unknown position and linear velocity.
// A separate calculation also estimates a constant acceleration error.
function fit(rows,from,to){
    const n=to-from;
    if(n<6)return null;
    const t0=rows[from].time,dt=(rows[to-1].time-t0)/1000;
    let meanU=0;
    const mp=[0,0,0],mx=[0,0,0];
    for(let i=from;i<to;i++){
        const r=rows[i]; meanU+=(r.time-t0)/1000/n;
        for(let k=0;k<3;k++){mp[k]+=r.p[k]/n;mx[k]+=r.x[k]/n;}
    }
    let uu=0,uq=0,meanQ=0;
    const vp=[0,0,0],vx=[0,0,0];
    for(let i=from;i<to;i++){
        const r=rows[i],u=(r.time-t0)/1000-meanU,q=u*u*.5;
        uu+=u*u; uq+=u*q; meanQ+=q/n;
        for(let k=0;k<3;k++){vp[k]+=u*(r.p[k]-mp[k]);vx[k]+=u*(r.x[k]-mx[k]);}
    }
    if(!uu)return null;
    let pp=0,xx=0,px=0,qq=0;
    const qp=[0,0,0],qx=[0,0,0];
    for(let i=from;i<to;i++){
        const r=rows[i],u=(r.time-t0)/1000-meanU,q=.5*u*u-meanQ-u*uq/uu;
        for(let k=0;k<3;k++){
            const p=r.p[k]-mp[k]-u*vp[k]/uu, x=r.x[k]-mx[k]-u*vx[k]/uu;
            pp+=p*p;xx+=x*x;px+=p*x;
            qp[k]+=q*p;qx[k]+=q*x;
        }
        qq+=q*q;
    }
    if(!pp || !xx || !qq)return null;
    const s=px/pp;
    const variableP=pp-dot(qp,qp)/qq,variableX=xx-dot(qx,qx)/qq,variablePX=px-dot(qp,qx)/qq;
    return {s,time:dt,signal:Math.sqrt(xx/n),error:Math.sqrt(Math.max(0,xx-px*s)/n),
        strength:norm(qx)/qq,a:qx.map(z=>z/qq),quality:px*px/(pp*xx),free:variablePX/variableP,
        freeSignal:Math.sqrt(Math.max(0,variableX)/n),
        freeQuality:variablePX*variablePX/(variableP*variableX),
        bias:qx.map((z,k)=>(z-s*qp[k])/qq),freeBias:qx.map((z,k)=>(z-(variablePX/variableP)*qp[k])/qq)};
}

export {trajectory, fit, dot, qdot};
