// Candidate coordinates are pixels in the tracking image. Work in units
// of the reference depth; the sensor rotation leaves only translation unknown.
const tolerance=3.6;
function rays(record, basis, k) {
    const {anchor,options,unique}=record;
    const world=basis[0].map((v,i)=>v*anchor.X+basis[1][i]*anchor.Y);
    return {anchor,unique,world,options:options.map(hit=>{
        const x=(hit.u-k.cx)/k.fx, y=(k.cy-hit.v)/k.fy;
        return {hit,x,y,bx:world[0]+x*world[2],by:world[1]+y*world[2]};
    })};
}
function solve(points) {
    const n=points.length;
    let x=0,y=0,bx=0,by=0;
    for (const p of points) {x+=p.x;y+=p.y;bx+=p.bx;by+=p.by;}
    x/=n;y/=n;bx/=n;by/=n;
    let xx=0,xy=0;
    for (const p of points) {
        xx+=(p.x-x)**2+(p.y-y)**2; xy+=(p.x-x)*(p.bx-bx)+(p.y-y)*(p.by-by);
    }
    const z=xy/xx;
    if (!(z>.30 && z<2.8 && xx/n>.0015)) return null;
    return [bx-x*z,by-y*z,z];
}
function match(rows,pose,k) {
    const [tx,ty,tz]=pose, claims=new Map();
    for (const row of rows) {
        const [X,Y,Z]=row.world, depth=tz-Z;
        if (depth<.18) continue;
        const u=k.cx+k.fx*(X-tx)/depth, v=k.cy-k.fy*(Y-ty)/depth;
        let best=null,error=tolerance**2;
        for (const p of row.options) {
            const e=(p.hit.u-u)**2+(p.hit.v-v)**2;
            if (e<error) {error=e;best=p;}
        }
        if (!best) continue;
        // One photographed peak cannot stand for several reference landmarks.
        const cell=best.hit.cell;
        if (!claims.has(cell) || error<claims.get(cell).error) claims.set(cell,{p:best,error,unique:row.unique});
    }
    const items=Array.from(claims.values()).sort((a,b)=>a.error-b.error);
    return {pose,items,count:items.length,cost:items.length?items.reduce((s,c)=>s+c.error,0)/items.length:Infinity};
}
function coverage(fit,w,h) {
    const hits=fit.items.map(r=>r.p.hit), span=xs=>Math.max(...xs)-Math.min(...xs);
    return new Set(hits.map(r=>r.sector)).size>=3 && span(hits.map(r=>r.u))>.24*w && span(hits.map(r=>r.v))>.20*h;
}
const better=(a,b)=>a.count>b.count || (a.count===b.count && a.cost<b.cost);
export function* layoutSteps(records,job) {
    const stats={groups:records.length,ambiguous:records.filter(r=>!r.unique).length,proposals:0,inliers:0};
    const end=reason=>({reason,stats});
    if (!job.basis || !stats.ambiguous || records.length<10) return end('layout-insufficient');
    const rows=records.map(r=>rays(r,job.basis,job.k));
    // Round-robin across sectors so seed pairs span the table, preferring
    // distinctive points without requiring each texture to be unique alone.
    const buckets=[0,1,2,3].map(s=>rows.filter(r=>r.anchor.sector===s).sort((a,b)=>a.options.length-b.options.length));
    const seeds=[];
    for (let j=0;j<4;j++) for (const bucket of buckets) if (bucket[j]) seeds.push(bucket[j]);
    const poses=[];
    for (let i=0;i<seeds.length;i++) {
        const a=seeds[i];
        for (let j=0;j<i;j++) {
            const b=seeds[j];
            if (a.anchor.sector===b.anchor.sector) continue;
            for (const first of a.options) for (const second of b.options) {
                const p=solve([first,second]); if (!p) continue;
                stats.proposals++;
                const fit=match(rows,p,job.k);
                if (fit.count<9 || !coverage(fit,job.width,job.height)) continue;
                const refined=solve(fit.items.map(v=>v.p));
                if (!refined) continue;
                const final=match(rows,refined,job.k);
                if (final.count<10 || !coverage(final,job.width,job.height)) continue;
                const same=poses.findIndex(old=>Math.hypot(...old.pose.map((v,n)=>v-refined[n]))<.025);
                if (same<0) poses.push(final); else if (better(final,poses[same])) poses[same]=final;
            }
        }
        if (i%2===1) yield;
    }
    poses.sort((a,b)=>b.count-a.count || a.cost-b.cost);
    const win=poses[0];
    if (!win) return end('layout-no-consensus');
    stats.inliers=win.count;
    if (poses.slice(1).some(p=>p.count>=win.count-2 && p.cost<=win.cost+4)) return end('layout-competing-geometry');
    // With no distinctive corners a large majority must independently agree.
    if (win.count<Math.ceil(rows.length*.65) || (win.items.filter(v=>v.unique).length<2 && win.count<13))
        return end('layout-weak-support');
    return {reason:'layout-fit',stats,hits:win.items.map(c=>c.p.hit)};
}
