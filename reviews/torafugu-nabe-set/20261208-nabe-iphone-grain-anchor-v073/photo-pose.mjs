// Calibrated planar pose from a photographed, metric tabletop. X and Y are desk
// coordinates divided by the reference viewing distance. u and v are pixels.
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const norm=a=>Math.hypot(...a);
const unit=a=>a.map(x=>x/norm(a));
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
function fit(points,k){
    const m=Array.from({length:8},()=>new Float64Array(9));
    function add(row,value){
        for(let i=0;i<8;i++)if(row[i]){
            for(let j=i;j<8;j++)m[i][j]+=row[i]*row[j];
            m[i][8]+=row[i]*value;
        }
    }
    for(const p of points){
        const {X,Y}=p,u=(p.u-k.cx)/k.fx,v=(p.v-k.cy)/k.fy;
        add([X,Y,1,0,0,0,-X*u,-Y*u],u);
        add([0,0,0,X,Y,1,-X*v,-Y*v],v);
    }
    for(let i=0;i<8;i++)for(let j=0;j<i;j++)m[i][j]=m[j][i];
    for(let i=0;i<8;i++){
        let pivot=i;for(let j=i+1;j<8;j++)if(Math.abs(m[j][i])>Math.abs(m[pivot][i]))pivot=j;
        if(Math.abs(m[pivot][i])<1e-9)return null;
        [m[pivot],m[i]]=[m[i],m[pivot]];
        const d=m[i][i];for(let j=i;j<=8;j++)m[i][j]/=d;
        for(let r=0;r<8;r++)if(r!==i){const c=m[r][i];for(let j=i;j<=8;j++)m[r][j]-=c*m[i][j];}
    }
    return m.map(row=>row[8]);
}
function distance(h,p,k){
    const z=1+h[6]*p.X+h[7]*p.Y;
    if(z<.08)return Infinity;
    return Math.hypot(k.cx+k.fx*(h[0]*p.X+h[1]*p.Y+h[2])/z-p.u,k.cy+k.fy*(h[3]*p.X+h[4]*p.Y+h[5])/z-p.v);
}
function coverage(points,w,h){
    if(points.length<8||new Set(points.map(p=>p.sector)).size<3)return false;
    const u=points.map(p=>p.u),v=points.map(p=>p.v);
    return Math.max(...u)-Math.min(...u)>.24*w&&Math.max(...v)-Math.min(...v)>.20*h;
}
export function photoPose(matches,k,w,h){
    if(!coverage(matches,w,h))return null;
    const groups=[0,1,2,3].map(d=>matches.filter(p=>p.sector===d));
    let state=0x2b3867a1,best=[],error=Infinity;
    function random(n){state=(Math.imul(1664525,state)+1013904223)>>>0;return Math.floor(state*n/4294967296);}
    function score(points){
        const H=fit(points,k);if(!H)return;
        const inliers=[],d=[];
        for(const p of matches){const e=distance(H,p,k);if(e<=2.25){inliers.push(p);d.push(e);}}
        const sum=d.reduce((a,b)=>a+b,0);
        if(inliers.length>best.length||(inliers.length===best.length&&sum<error)){best=inliers;error=sum;}
    }
    score(matches);
    if(best.length!==matches.length)for(let n=0;n<48;n++){
        const pick=groups.filter(g=>g.length).map(g=>g[random(g.length)]);
        while(pick.length<4){const p=matches[random(matches.length)];if(!pick.includes(p))pick.push(p);}
        score(pick);
        if(best.length===matches.length)break;
    }
    if(best.length<Math.ceil(matches.length*.64)||!coverage(best,w,h))return null;
    const H=fit(best,k);if(!H)return null;
    const c1=[H[0],H[3],H[6]],c2=[H[1],H[4],H[7]],l1=norm(c1),l2=norm(c2);
    if(!l1||!l2||Math.abs(l1/l2-1)>.065||Math.abs(dot(c1,c2)/(l1*l2))>.065)return null;
    const r1=unit(c1),d=dot(c2,r1),r2=unit(c2.map((x,i)=>x-d*r1[i])),r3=cross(r1,r2);
    const g=2/(l1+l2),t=[H[2]*g,H[5]*g,g];
    const rigid=[r1[0]/g,r2[0]/g,H[2],r1[1]/g,r2[1]/g,H[5],r1[2]/g,r2[2]/g];
    const errors=best.map(p=>distance(rigid,p,k)).sort((a,b)=>a-b);
    if(errors[errors.length>>1]>1.6||errors[Math.floor(errors.length*.8)]>2.8)return null;
    return {r1,r2,r3,t,count:best.length,medianErrorPx:errors[errors.length>>1]};
}
