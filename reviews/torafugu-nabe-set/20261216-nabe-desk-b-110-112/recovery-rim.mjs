import {seed, matchPoint} from '../20261209-nabe-desk-b-082-084/wood-patches.mjs';

// During desk-only tracking the pose may switch solvers. Estimate a small
// camera correction from the residual motion of the same points in the table.
// Unknowns are camera-local translation and roll, never the model transform.
function solve(rows) {
    const m=Array.from({length:4},()=>[0,0,0,0,0]);
    for(const h of rows)for(const a of [h.u,h.v])for(let i=0;i<4;i++)
        for(let j=0;j<=4;j++)m[i][j]+=a[i]*a[j];
    for(let i=0;i<4;i++){
        let pivot=i;
        for(let j=i+1;j<4;j++)if(Math.abs(m[j][i])>Math.abs(m[pivot][i]))pivot=j;
        [m[pivot],m[i]]=[m[i],m[pivot]];
        const d=m[i][i];if(Math.abs(d)<1e-7)return null;
        for(let j=i;j<=4;j++)m[i][j]/=d;
        for(let j=0;j<4;j++)if(i!==j){
            const factor=m[j][i];
            for(let l=i;l<=4;l++)m[j][l]-=factor*m[i][l];
        }
    }
    return m.map(r=>r[4]);
}
function residual(a,x){return a[0]*x[0]+a[1]*x[1]+a[2]*x[2]+a[3]*x[3]-a[4];}
function fit(matches) {
    const minimum=Math.max(6,Math.ceil(matches.length*.7));
    let rows=matches;
    while(rows.length>=minimum){
        const x=solve(rows);
        if(!x||x.some(v=>!Number.isFinite(v)))return null;
        let error=0,reject=-1;
        for(let i=0;i<rows.length;i++){
            const e=Math.hypot(residual(rows[i].u,x),residual(rows[i].v,x));
            if(e>error){error=e;reject=i;}
        }
        if(error<1.15){
            if(new Set(rows.map(r=>r.sector)).size<3)return null;
            return {x,count:rows.length,error};
        }
        rows=rows.filter((_,i)=>i!==reject);
    }
    return null;
}
function points(image,k,camera,stage){
    const grid=[];
    for(let i=0;i<5;i++)for(let j=0;j<5;j++)
        grid.push([image.width*(.12+.19*i),image.height*(.12+.19*j)]);
    return seed(image,k,camera,stage,grid);
}
export class RecoveryRim {
    constructor(log={}){
        this.log=log;
        log.frames??=0;log.applied??=0;log.sourceChanges??=0;
        this.reset();
    }
    reset(){
        this.refs=null;this.last=-Infinity;this.since=-Infinity;
        this.source=null;this.missed=0;
    }
    apply(image,k,camera,stage,meters,exposure,source){
        const log=this.log;
        if(!Number.isFinite(meters)||meters<=0||exposure<=this.last)return;
        log.frames++;
        if(this.source&&this.source!==source)log.sourceChanges++;
        this.source=source;
        const age=exposure-this.last;
        this.last=exposure;
        log.latest={exposure,source,applied:false};
        if(!this.refs||age>120||exposure-this.since>1300||this.missed>=3){
            this.refs=points(image,k,camera,stage);
            this.since=exposure;this.missed=0;return;
        }
        const view=camera.getWorldTransform().clone().invert();
        const rows=[];
        for(const ref of this.refs){
            const h=matchPoint(ref,image,k,view);
            if(!h)continue;
            const x=h.x-k.cx,y=h.y-k.cy,z=-view.transformPoint(ref.points[6]).z;
            if(!(z>0))continue;
            rows.push({sector:(x>=0?1:0)+(y>=0?2:0),
                u:[-k.fx/z,0,-x/z,-y*k.fx/k.fy,h.dx],
                v:[0,k.fy/z,-y/z,x*k.fy/k.fx,h.dy]});
        }
        const result=fit(rows);
        log.latest.matches=rows.length;
        this.missed++;
        if(!result)return;
        const [dx,dy,dz,roll]=result.x;
        if(Math.hypot(dx,dy,dz)*meters>.018||Math.abs(roll)>.025)return;
        this.missed=0;
        if(Math.hypot(dx,dy,dz)*meters<.00015&&Math.abs(roll)<.0003)return;
        camera.translateLocal(dx,dy,dz);
        camera.rotateLocal(0,0,roll*180/Math.PI);
        log.applied++;
        Object.assign(log.latest,{applied:true,inliers:result.count,maxPx:result.error,shiftMm:1000*meters*Math.hypot(dx,dy,dz),roll});
    }
}
