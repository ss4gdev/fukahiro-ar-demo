import {AngleContinuity} from './late-angle.mjs';

// A short wide search against the last native image. Ray-plane crossings are
// expressed in that camera's coordinates and converted to metres per trial.
function anchors(image,k,ref,stage,meters,probe=false){
    const camera=ref.getWorldTransform().clone().invert(),up=camera.transformVector(stage.up);
    const height=ref.getPosition().clone().sub(stage.getPosition()).dot(stage.up)*meters;
    if(!(height>.09&&height<1.4&&Math.abs(up.x)<.5))return null;
    const u=ref.up.clone().cross(ref.up,stage.up).normalize();
    const dir=camera.transformVector(u);
    const study=[],verify=[];
    for(let j=0;j<17;j++)for(let i=0;i<14;i++){
        const px=Math.round(image.width*((probe ? .086:.065)+.87*(i+.31*Math.sin(17*i+j))/13));
        const py=Math.round(image.height*((probe ? .099:.12)+.8*(j+.32*Math.sin(3*j+i))/16));
        const a=(px-k.cx)/k.fx,b=(k.cy-py)/k.fy;
        const depth=height/(up.z-a*up.x-b*up.y);
        if(!(depth>.12&&depth<1.4))continue;
        const l=image.data[(py*image.width+px)*4+1];
        if(l<4||l>250)continue;
        ((i+j)%2?study:verify).push({x:a*depth,y:b*depth,z:-depth,l});
    }
    const v=u.clone().cross(stage.up,u);
    return {u,dir,v,other:camera.transformVector(v),study,verify};
}
// Score the proposed shift only from corresponding points in the current frame.
function correlate(samples,dir,im,k,x,angle,confirm=false){
    let n=0,a=0,b=0,ab=0,aa=0,bb=0,mask=0;
    const c=Math.cos(angle),s=Math.sin(angle),data=im.data,w=im.width,h=im.height;
    const vx=x*dir.x,vy=x*dir.y,vz=x*dir.z;
    for(let i=0;i<samples.length;i++){
        const t=samples[i],dx=t.x-vx,dz=t.z-vz,d=-s*dx-c*dz;
        if(d<.08)continue;
        const px=k.cx+k.fx*(c*dx-s*dz)/d,py=k.cy-k.fy*(t.y-vy)/d;
        if(px<2||px>w-3||py<2||py>h-3)continue;
        const p=t.l,z=4*((py|0)*w+(px|0))+1,ax=px%1,ay=py%1;
        const q=(1-ay)*((1-ax)*data[z]+ax*data[z+4])+ay*((1-ax)*data[z+4*w]+ax*data[z+4*w+4]);
        a+=p;b+=q;aa+=p*p;ab+=p*q;bb+=q*q;n++;
        if(confirm)mask|=1<<((px>=k.cx?1:0)+(py>=k.cy?2:0));
    }
    if(n<Math.max(32,samples.length*.32)||(confirm&&!(mask===15||mask===7||mask===11||mask===13||mask===14)))return -1;
    const A=n*aa-a*a,B=n*bb-b*b;
    return A>n*n*14&&B>n*n*14?(n*ab-a*b)/Math.sqrt(A*B):-1;
}
function estimate(set,im,k,range,slope,wide=false){
    const {dir,study,verify}=set;
    if(study.length<40||verify.length<40)return null;
    let top=-1,x=0,angle=0,drift=0;
    const trial=dir.clone();
    const attempt=(dx,yaw,dz=dx*slope)=>{
        const ratio=dx===0?0:dz/dx;
        trial.x=dir.x+set.other.x*ratio;trial.y=dir.y+set.other.y*ratio;trial.z=dir.z+set.other.z*ratio;
        const value=correlate(study,trial,im,k,dx,yaw);
        if(value>top){top=value;x=dx;angle=yaw;drift=dz;}
    };
    for(let dx=-range;dx<=range;dx+=.006)
        if(wide){
            // Outside the original sweep, only search a physically feasible
            // turn. Recheck the match with both independent point grids.
            for(let a=.46;a<=.60;a+=.012){attempt(dx,a);attempt(dx,-a);}
        }else for(let yaw=-.46;yaw<=.46;yaw+=.012)attempt(dx,yaw);
    // A small near-origin displacement can be missed between coarse steps.
    // Use a finer initial search here, with the same withheld verification.
    if(range<.16)for(let dx=-.06;dx<=.06;dx+=.003)
        for(let yaw=-.16;yaw<=.16;yaw+=.006)attempt(dx,yaw);
    if(top<.52)return null;
    for(const f of [.25,.0625]){
        const bx=x,ba=angle,bz=drift;
        for(let l=-3;l<=3;l++)
        for(let j=-4;j<=4;j++)for(let i=-4;i<=4;i++)attempt(bx+i*.006*f,ba+j*.012*f,bz+l*.004*f);
    }
    if(top<.86)return null;
    if(Math.abs(x)<.005)return null;
    trial.x=dir.x+set.other.x*drift/x;trial.y=dir.y+set.other.y*drift/x;trial.z=dir.z+set.other.z*drift/x;
    const second=correlate(verify,trial,im,k,x,angle,true);
    return second>.84 ? {x,angle,drift,score:top,verified:second}:null;
}
export class SwingContinuity extends AngleContinuity {
    constructor(log={}){super(log);this.swing=log.swing??={attempts:0,accepted:0,samples:[]};}
    reset(){super.reset();this.swingSet=null;this.extraSet=null;this.shift=0;this.yaw=0;this.slope=0;}
    bridge(image,k,camera,meters,exposure){
        const old={...this.log.reasons};
        if(super.bridge(image,k,camera,meters,exposure))return true;
        const age=exposure-this.origin,step=exposure-this.last;
        const delayed=age>460||step>145;
        if(!(this.native&&this.key&&age>0&&age<=550&&step>0&&step<=215&&meters>0))return false;
        // Only bridge a long gap inside an already confirmed sequence.
        if(delayed&&this.last<=this.origin)return false;
        const d=this.swing;
        d.attempts++;
        this.swingSet??=anchors(this.key,k,this.reference,this.stage,meters);
        if(!this.swingSet)return false;
        const range=Math.min(.31,.02+age*.0019);
        let result=estimate(this.swingSet,image,k,range,this.slope);
        if(!result&&step>145&&Math.abs(this.yaw)>.04)
            result=estimate(this.swingSet,image,k,range,this.slope,true);
        if(!result||Math.abs(result.x-this.shift)>.016+step*.0021||Math.abs(result.angle-this.yaw)>.05+step*.005)return false;
        if(delayed){
            // Never refresh the reference from a projected pose. Independently
            // recheck an offset grid of wood samples against the current image.
            this.extraSet??=anchors(this.key,k,this.reference,this.stage,meters,true);
            if(!this.extraSet)return false;
            const {dir,other,verify}=this.extraSet;
            const axis=dir.clone().add(other.clone().mulScalar(result.drift/result.x));
            const extra=correlate(verify,axis,image,k,result.x,result.angle,true);
            if(!(extra>.84))return false;
            result.extra=extra;
        }
        const eye=this.reference.getPosition().clone().add(this.swingSet.u.clone().mulScalar(result.x/meters)).add(this.swingSet.v.clone().mulScalar(result.drift/meters));
        camera.setPosition(eye);camera.setRotation(this.reference.getRotation());camera.rotateLocal(0,result.angle*180/Math.PI,0);
        this.predicted.setPosition(eye);this.predicted.setRotation(camera.getRotation());
        if(Math.abs(result.x)>.028)this.slope=Math.max(-.04,Math.min(.04,result.drift/result.x));
        this.last=exposure;this.prior=null;this.shift=result.x;this.yaw=result.angle;
        this.log.reasons=old;this.log.accepted++;d.accepted++;
        if(d.samples.length<90)d.samples.push({ageMs:age,...result});
        return true;
    }
}
