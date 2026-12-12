// Fit a rigid square in camera space to all four measured corners in CSS pixels.
// Rotation increments are about the QR centre, independent of its translation.
const norm = v => Math.hypot(...v);
const unit = v => v.map(x => x / norm(v));
const cross = (a,b) => [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
function rotate(q,v) {
    const t=cross(q,v).map(x=>2*x), u=cross(q,t);
    return v.map((x,i)=>x+q[3]*t[i]+u[i]);
}
function turn(q,step) {
    const angle=norm(step);
    if (!angle) return q;
    const d=step.map(x=>x*Math.sin(angle/2)/angle), w=Math.cos(angle/2), c=cross(d,q);
    return unit([...c.map((v,i)=>v+w*q[i]+q[3]*d[i]),w*q[3]-d.reduce((s,x,i)=>s+x*q[i],0)]);
}
function corners(pose,side,k) {
    return [[-1,1],[1,1],[1,-1],[-1,-1]].map(([x,y])=>{
        const v=rotate(pose.rotation,[x*side/2,y*side/2,0]);
        const [X,Y,Z]=v.map((n,i)=>n+pose.position[i]), depth=-Z;
        return {v,X,Y,depth,px:[k.cx+k.fx*X/depth,k.cy-k.fy*Y/depth]};
    });
}
function solve(matrix,rhs) {
    const a=matrix.map((row,i)=>[...row,rhs[i]]);
    for (let i=0;i<6;i++) {
        let pivot=i;
        for (let j=i+1;j<6;j++) if(Math.abs(a[j][i])>Math.abs(a[pivot][i]))pivot=j;
        if(Math.abs(a[pivot][i])<1e-9)return null;
        [a[i],a[pivot]]=[a[pivot],a[i]];
        const divisor=a[i][i];
        for(let k=i;k<=6;k++)a[i][k]/=divisor;
        for(let j=0;j<6;j++)if(j!==i){
            const f=a[j][i];
            for(let k=i;k<=6;k++)a[j][k]-=f*a[i][k];
        }
    }
    return a.map(row=>row[6]);
}
function error(projected,measured) {
    return projected.reduce((sum,p,i)=>sum+(p.px[0]-measured[i][0])**2+(p.px[1]-measured[i][1])**2,0);
}
function fitSquare(initial,side,k,measured) {
    let pose=initial, points=corners(pose,side,k), cost=error(points,measured);
    for(let iter=0;iter<6 && cost>0.001;iter++) {
        const matrix=Array.from({length:6},()=>Array(6).fill(0)), rhs=Array(6).fill(0);
        for(let i=0;i<4;i++){
            const {v:[x,y,z],X,Y,depth,px}=points[i];
            if(depth<=0.003)return initial;
            const dx=k.fx/depth,dy=-k.fy/depth, zx=dx*X/depth,zy=dy*Y/depth;
            const rows=[[side*dx,0,side*zx,y*zx,z*dx-x*zx,-y*dx],
                [0,side*dy,side*zy,-z*dy+y*zy,-x*zy,x*dy]];
            for(let r=0;r<2;r++)for(let j=0;j<6;j++){
                rhs[j]+=rows[r][j]*(measured[i][r]-px[r]);
                for(let l=0;l<6;l++)matrix[j][l]+=rows[r][j]*rows[r][l];
            }
        }
        for(let j=0;j<6;j++)matrix[j][j]+=Math.max(0.01,matrix[j][j]*0.0001);
        const step=solve(matrix,rhs);
        if(!step||!step.every(Number.isFinite))break;
        const damp=Math.min(1,0.2/(norm(step.slice(3))||1e-9),0.4/(norm(step.slice(0,3))||1e-9));
        const next={position:pose.position.map((n,i)=>n+side*step[i]*damp),rotation:turn(pose.rotation,step.slice(3).map(x=>x*damp))};
        const projected=corners(next,side,k), nextCost=error(projected,measured);
        if(!(nextCost<cost) || projected.some(p=>p.depth<=0.003))break;
        pose=next;points=projected;cost=nextCost;
    }
    return pose;
}
// Average the image shape before solving depth/tilt. A near-frontal square can
// have little corner error but a large normal change after pose decomposition.
export class PaperReference {
    reset(){ this.last=null;this.pose=null; }
    update(ref,side) {
        if(!ref?.cornersPx || !ref.projection || !ref.rotation)return;
        if(this.last?.id===ref.id)return;
        const input=ref.cornersPx;
        const center=q=>[0,1].map(i=>q.reduce((s,p)=>s+p[i],0)/4);
        const nowCenter=center(input);
        let filtered=input;
        const dt=ref.sampledAtMs-(this.last?.sampledAtMs??-Infinity);
        if(this.last && dt>0 && dt<240 && ref.projection.width===this.last.projection.width && ref.projection.height===this.last.projection.height){
            const old=this.last.cornersPx, oldCenter=center(old);
            const movement=Math.sqrt(input.reduce((s,p,i)=>s+(p[0]-old[i][0])**2+(p[1]-old[i][1])**2,0)/4);
            const edge=norm(input[0].map((x,i)=>x-input[1][i]));
            const motion=Math.min(1,Math.max(0,(movement-1.5)/Math.max(2,edge*.035)));
            const gain=tau=>1-Math.exp(-dt/(tau*(1-motion)+12*motion));
            const shapeGain=gain(370),centerGain=gain(65);
            filtered=input.map((p,i)=>p.map((v,j)=>{
                const previousShape=old[i][j]-oldCenter[j];
                return oldCenter[j]+centerGain*(nowCenter[j]-oldCenter[j])+previousShape+
                    shapeGain*(v-nowCenter[j]-previousShape);
            }));
        }
        this.last={id:ref.id,sampledAtMs:ref.sampledAtMs,projection:ref.projection,cornersPx:filtered};
        this.pose=fitSquare(ref,side,ref.projection,filtered);
    }
}
export function stablePose(event,reference,previous,side,paper) {
    const k=event.projection, raw={position:event.position,rotation:event.rotation};
    let target=raw;
    const compatible=reference?.cornersPx && reference.projection?.width===k.width && reference.projection?.height===k.height;
    if(compatible)paper.update(reference,side);
    if(compatible && paper.pose && (reference===event || (event.atMs-reference.sampledAtMs<=180 &&
        error(corners(event,side,k),reference.cornersPx)<196))) {
        const fitted=paper.pose;
        target={position:fitted.position,rotation:fitted.rotation};
    }
    const dt=previous?event.atMs-previous.atMs:Infinity;
    if(dt>220 || !previous || previous.projection.width!==k.width || previous.projection.height!==k.height)return target;
    // Keep the last rendered rigid pose while the whole printed square still
    // agrees with it. The footprint (including translation) releases the hold
    // on a camera movement; time and field-of-view checks exclude stale frames.
    if(compatible && paper.last && event.atMs-paper.last.sampledAtMs<180){
        const prior=corners(previous,side,k),ref=paper.last.cornersPx;
        const edge=norm(ref[0].map((v,i)=>v-ref[1][i]));
        const threshold=Math.max(1.25,Math.min(2.5,edge*.012));
        if(error(prior,ref)<4*threshold**2 && (reference===event||error(corners(raw,side,k),ref)<256))
            return {position:previous.position,rotation:previous.rotation};
    }
    const before=corners(previous,side,k), after=corners(target,side,k);
    const displacement=Math.sqrt(error(before,after.map(p=>p.px))/4);
    const edge=norm(after[0].px.map((x,i)=>x-after[1].px[i]));
    const motion=Math.min(1,Math.max(0,(displacement-Math.max(1.4,edge*0.014))/Math.max(2,edge*0.045)));
    const gain=tau=>1-Math.exp(-Math.max(1,dt)/(tau*(1-motion)+9*motion));
    const pGain=gain(130), qGain=gain(270);
    const sign=previous.rotation.reduce((s,x,i)=>s+x*target.rotation[i],0)<0?-1:1;
    return {position:previous.position.map((x,i)=>x+pGain*(target.position[i]-x)),
        rotation:unit(previous.rotation.map((x,i)=>x+qGain*(sign*target.rotation[i]-x)))};
}
