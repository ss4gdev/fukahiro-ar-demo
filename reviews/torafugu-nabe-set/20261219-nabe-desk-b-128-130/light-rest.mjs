import {SettledRim} from './settle.mjs';

// Fit small image translation, scale and roll from the two green images.
// The grid is independent of the pose solvers and is used only while both
// frames have a valid wood pose. Release to the current estimate on motion.
function flow(a,b,k) {
    const {width:w,height:h}=b;
    if(a.width!==w||a.height!==h)return null;
    const p=a.data,q=b.data,row=4*w;
    const m=Array.from({length:5},()=>new Float64Array(6));
    let n=0,total=0,xx=0,xy=0,yy=0;
    for(let y=Math.floor(.15*h);y<.85*h;y+=12){
        for(let x=Math.floor(.10*w);x<.90*w;x+=12){
            const i=y*row+4*x+1;
            // Match spatial bandwidth of gradients and differences to reduce
            // subpixel aliasing when a distant wood texture appears denser.
            const gx=(p[i+4]-p[i-4]+q[i+4]-q[i-4])*.125+
                (p[i+row+4]-p[i+row-4]+q[i+row+4]-q[i+row-4]+
                 p[i-row+4]-p[i-row-4]+q[i-row+4]-q[i-row-4])*.0625;
            const gy=(p[i+row]-p[i-row]+q[i+row]-q[i-row])*.125+
                (p[i+row+4]-p[i-row+4]+q[i+row+4]-q[i-row+4]+
                 p[i+row-4]-p[i-row-4]+q[i+row-4]-q[i-row-4])*.0625;
            const d=(4*(p[i]-q[i])+2*(p[i+4]-q[i+4]+p[i-4]-q[i-4]+p[i+row]-q[i+row]+p[i-row]-q[i-row])+
                p[i+row+4]-q[i+row+4]+p[i+row-4]-q[i+row-4]+p[i-row+4]-q[i-row+4]+p[i-row-4]-q[i-row-4])*.0625;
            const u=(x-k.cx)/k.fx,v=(y-k.cy)/k.fy;
            const r=[gx,gy,gx*u+gy*v,gy*u-gx*v,1,d];
            for(let j=0;j<5;j++)for(let l=j;l<=5;l++)m[j][l]+=r[j]*r[l];
            n++;xx+=gx*gx;xy+=gx*gy;yy+=gy*gy;total+=d*d;
        }
    }
    if(n<150||xx*yy-xy*xy<n*(xx+yy)*.14)return null;
    const rhs=m.map(r=>r[5]);
    for(let j=0;j<5;j++)for(let l=0;l<j;l++)m[j][l]=m[l][j];
    for(let j=0;j<5;j++){
        const pivot=m[j][j];
        if(!(pivot>1e-5))return null;
        for(let l=j;l<=5;l++)m[j][l]/=pivot;
        for(let i=0;i<5;i++)if(i!==j){
            const coeff=m[i][j];
            for(let l=j;l<=5;l++)m[i][l]-=coeff*m[j][l];
        }
    }
    const z=m.map(r=>r[5]);
    const residual=total-z.reduce((acc,v,j)=>acc+v*rhs[j],0);
    const [x,y,s,r]=z;
    // A fixed intensity threshold rejects small movements at high contrast.
    // Allow subpixel residuals in units of the measured local gradients.
    const offset=z[4];
    if(Math.abs(offset)>10)return null;
    const limit=Math.min(n*8,n*1.8+.11*(xx+yy));
    if(residual>limit||residual>.40*Math.max(0,total-offset*offset*n)+n*.95||
        Math.hypot(x,y)>2||Math.hypot(s,r)>2)return null;
    return {x,y,scale:s/k.fx,angle:r/k.fx,rms:Math.sqrt(Math.max(0,residual/n))};
}

export class RestRim extends SettledRim {
    reset(){
        super.reset();
        this.rest=null;
    }
    apply(image,k,camera,stage,meters,exposure,source){
        if(!Number.isFinite(exposure)||exposure<=this.last||!(meters>0&&Number.isFinite(meters)))return;
        const ref=this.rest,age=exposure-this.last;
        // The wood fit may keep the bias from its seed until the grid changes.
        // Recenter on independent absolute observations, never a filtered seed.
        const rawP=camera.getPosition().clone(),rawQ=camera.getRotation().clone();
        super.apply(image,k,camera,stage,meters,exposure,source);
        const log=this.log;
        const keep=()=>{
            this.rest={image,p:camera.getPosition().clone(),q:camera.getRotation().clone(),exposure,
                d:-camera.getWorldTransform().clone().invert().transformPoint(stage.getPosition()).z};
        };
        if(!ref||!(ref.d>0)||age>120)return keep();
        const hit=flow(ref.image,image,k);
        if(!hit)return keep();
        const p=camera.getPosition().clone(),q=camera.getRotation().clone();
        camera.setPosition(ref.p);camera.setRotation(ref.q);
        camera.translateLocal(-hit.x*ref.d/k.fx,hit.y*ref.d/k.fy,-hit.scale*ref.d);
        camera.rotateLocal(0,0,hit.angle*180/Math.PI);
        const delta=p.distance(camera.getPosition())*meters;
        const angle=2*Math.acos(Math.min(1,Math.abs(q.dot(camera.getRotation()))));
        if(!(delta<=.012&&angle<=.025)){
            camera.setPosition(p);camera.setRotation(q);return keep();
        }
        // Continually converge on the independent absolute wood pose.
        // A hard periodic switch would introduce a jump at the reseed.
        if(rawP.distance(camera.getPosition())*meters>.012||
           Math.abs(rawQ.dot(camera.getRotation()))<Math.cos(.025/2)){
            camera.setPosition(p);camera.setRotation(q);return keep();
        }
        const weight=1-Math.exp(-age/1500);
        const next=camera.getPosition().clone().lerp(camera.getPosition(),rawP,weight);
        const turn=camera.getRotation().clone().slerp(camera.getRotation(),rawQ,weight);
        camera.setPosition(next);camera.setRotation(turn);
        log.latest.rest={applied:true,ageMs:exposure-ref.exposure,deltaMm:1000*delta,angle,rms:hit.rms};
        log.restApplied=(log.restApplied??0)+1;
        // Use the nearest input to avoid losing alignment from tiny hand movements.
        keep();
    }
}
