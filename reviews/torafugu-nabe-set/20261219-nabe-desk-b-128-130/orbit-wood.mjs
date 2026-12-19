import {pc} from '../20261209-nabe-desk-b-082-084/wood-patches.mjs';

// Project a grid of physical desk locations into a downsampled image. Keep the
// original pixels for the final alignment and two independent spatial checks.
function reduce(im) {
    const w=im.width,h=im.height,width=w>>2,height=h>>2;
    const out=new Float32Array(width*height),a=im.data;
    let lo=255,hi=0;
    for(let y=0;y<height;y++)for(let x=0;x<width;x++){
        let v=0,i=(y*w+x)*16+1;
        for(let j=0;j<4;j++,i+=4*w)v+=a[i]+a[i+4]+a[i+8]+a[i+12];
        out[y*width+x]=v/16;
        if(v<lo)lo=v;if(v>hi)hi=v;
    }
    return hi-lo>16*12?{a:out,w:width,h:height,f:1,scale:4}:null;
}
function points(ref,stage,meters,key,k){
    const view=ref.getWorldTransform().clone().invert(),u=view.transformVector(stage.up);
    const height=ref.getPosition().clone().sub(stage.getPosition()).dot(stage.up)*meters;
    const coarse=reduce(key);if(!coarse)return null;
    const full=[],small=[],verify=[],coarseSeed=[];
    for(let j=0;j<40;j++)for(let i=0;i<28;i++){
        const x=Math.round(key.width*(.03+.93*(i+.38*Math.sin(i+17*j))/27));
        const y=Math.round(key.height*(.08+.88*(j+.37*Math.sin(8*i+j))/39));
        const raw=key.data[(y*key.width+x)*4+1];
        if(raw<5||raw>250)continue;
        const a=(x-k.cx)/k.fx,b=(k.cy-y)/k.fy,z=height/(u.z-a*u.x-b*u.y);
        if(!(z>.12&&z<1.38))continue;
        const point={x:a*z,y:b*z,z:-z,l:raw};
        if((i+2*j)%5===1){if(z<=1)verify.push(point);continue;}
        full.push(point);
        const X=x>>2,Y=y>>2,v=coarse.a[Y*coarse.w+X];
        const A=(4*X+1.5-k.cx)/k.fx,B=(k.cy-4*Y-1.5)/k.fy,Z=height/(u.z-A*u.x-B*u.y);
        if(!(Z>.12&&Z<1.38&&v>5&&v<250))continue;
        const p={x:A*Z,y:B*Z,z:-Z,l:v};
        small.push(p);if((i+3*j)%5===0)coarseSeed.push(p);
    }
    return coarseSeed.length>=60&&verify.length>=60?{small,full,coarseSeed,verify}:null;
}
function coarseFits(points,img,k,dir,begin,end,angleMin,angleMax){
    const {a,w,h}=img,fx=k.fx/4,fy=k.fy/4,cx=(k.cx-1.5)/4,cy=(k.cy-1.5)/4;
    const candidates=[];
    for(let angle=angleMin;angle<=angleMax;angle+=.023){
        const c=Math.cos(angle),s=Math.sin(angle);
        for(let x=begin;x<=end;x+=.012){
            let n=0,p=0,pp=0,v=0,vv=0,vp=0,l=0,ll=0,lp=0,r=0,rr=0,rp=0;
            const vx=x*dir.x,vy=x*dir.y,vz=x*dir.z;
            for(const m of points){
                const X=m.x-vx,Y=m.y-vy,Z=m.z-vz,z=-s*X-c*Z;
                const px=cx+fx*(c*X-s*Z)/z,py=cy-fy*Y/z;
                if(z<.08||px<1||py<2||px>w-2||py>h-3)continue;
                const i=Math.round(py)*w+Math.round(px),t=m.l,b=a[i],d=a[i-2*w],e=a[i+2*w];
                n++;p+=t;pp+=t*t;
                v+=b;vv+=b*b;vp+=b*t;l+=d;ll+=d*d;lp+=d*t;r+=e;rr+=e*e;rp+=e*t;
            }
            if(n<points.length*.45)continue;
            const D=n*pp-p*p;
            if(D<8*n*n)continue;
            const val=(s,ss,sp)=>(n*sp-s*p)/Math.sqrt(Math.max(1,D*(n*ss-s*s)));
            const V=val(v,vv,vp),L=val(l,ll,lp),R=val(r,rr,rp);
            const score=Math.max(V,L,R);
            if(score>.22)candidates.push({x,angle,score,pitch:(score===V?0:score===L?-8:8)/k.fy});
        }
    }
    const starts=[];
    for(const m of candidates.sort((a,b)=>b.score-a.score)){
        if(starts.some(t=>Math.abs(t.x-m.x)<.02&&Math.abs(t.angle-m.angle)<.035&&t.pitch===m.pitch))continue;
        starts.push(m);if(starts.length>=5)break;
    }
    return starts;
}
function solve(M){
    for(let i=0;i<6;i++){
        let b=i;
        for(let j=i+1;j<6;j++)if(Math.abs(M[j][i])>Math.abs(M[b][i]))b=j;
        [M[b],M[i]]=[M[i],M[b]];
        const n=M[i][i];if(!(Math.abs(n)>1e-6))return null;
        for(let j=i;j<7;j++)M[i][j]/=n;
        for(let k=0;k<6;k++)if(k!==i){
            const s=M[k][i];for(let j=i;j<7;j++)M[k][j]-=s*M[i][j];
        }
    }
    return M.map(row=>row[6]);
}
// Direct brightness alignment with an analytic Jacobian in camera coordinates.
// Never infer the pose from elapsed time, and never update the native key.
function align(sites,im,k,pose,steps){
    const {a,w,h,scale,f}=im,fx=k.fx/scale,fy=k.fy/scale,cx=(k.cx+.5)/scale-.5,cy=(k.cy+.5)/scale-.5;
    const M=Array.from({length:6},()=>new Float64Array(7)),row=new Float64Array(7);
    let score=-1;
    for(let iter=0;iter<=steps;iter++){
        const fit=iter<steps,H=pose.getWorldTransform().clone().invert().data;
        let n=0,p=0,q=0,pp=0,pq=0,qq=0,mask=0;
        for(const r of M)r.fill(0);
        for(const t of sites){
            const X=t.x,Y=t.y,Z=t.z;
            const depth=-(H[2]*X+H[6]*Y+H[10]*Z+H[14]);
            if(depth<=.08)continue;
            const x=fx*(H[0]*X+H[4]*Y+H[8]*Z+H[12])/depth;
            const y=-fy*(H[1]*X+H[5]*Y+H[9]*Z+H[13])/depth;
            const u=x+cx,v=y+cy;
            if(u<1||u>w-2||v<1||v>h-2)continue;
            const i=f*((v|0)*w+(u|0))+(f===4?1:0),ax=u-(u|0),ay=v-(v|0);
            const m=a[i],b=a[i+f],c=a[i+f*w],d=a[i+f*w+f];
            const intensity=(1-ay)*((1-ax)*m+ax*b)+ay*((1-ax)*c+ax*d);
            n++;p+=t.l;q+=intensity;pp+=t.l*t.l;qq+=intensity*intensity;pq+=intensity*t.l;
            mask|=1<<((x>=0?1:0)+(y>=0?2:0));
            if(!fit)continue;
            const gx=(1-ay)*(b-m)+ay*(d-c),gy=(1-ax)*(c-m)+ax*(d-b);
            const slope=x*gx+y*gy;
            row[0]=-gx*fx/depth;row[1]=gy*fy/depth;row[2]=-slope/depth;
            row[3]=gy*fy+y*slope/fy;row[4]=gx*fx+x*slope/fx;row[5]=-gx*y*fx/fy+gy*x*fy/fx;
            row[6]=t.l-intensity;
            const weight=Math.min(1,16/(Math.abs(row[6])+.01));
            for(let j=0;j<6;j++){const x=row[j]*weight,mt=M[j];for(let z=j;z<=6;z++)mt[z]+=x*row[z];}
        }
        if(n<Math.max(36,.35*sites.length)||![7,11,13,14,15].includes(mask))return -1;
        const A=n*pp-p*p,B=n*qq-q*q;
        score=A>n*n*10&&B>n*n*10?(n*pq-p*q)/Math.sqrt(A*B):-1;
        if(!fit)return score;
        if(score<.1)return -1;
        for(let j=0;j<6;j++){
            for(let z=0;z<j;z++)M[j][z]=M[z][j];
            M[j][j]*=1.0005;
        }
        const delta=solve(M);
        if(!delta||!delta.every(Number.isFinite))return -1;
        const [tx,ty,tz,aX,aY,aZ]=delta,dg=180/Math.PI;
        if(Math.hypot(tx,ty,tz)>.022||Math.hypot(aX,aY,aZ)>.04)return -1;
        pose.translateLocal(tx,ty,tz);pose.rotateLocal(aX*dg,aY*dg,aZ*dg);
        if(Math.hypot(...delta)<.00005)iter=steps-1;
    }
    return score;
}
function refine(s,image,k,range,step,meters){
    const reduced=reduce(image);if(!reduced)return null;
    s.localized??=points(s.reference,s.stage,meters,s.key,k);
    const sites=s.localized;if(!sites)return null;
    const {dir,other}=s.swingSet,maxShift=.016+step*.0021,maxYaw=.05+step*.005;
    const fits=coarseFits(sites.coarseSeed,reduced,k,dir,Math.max(-range,s.shift-maxShift),Math.min(range,s.shift+maxShift),Math.max(-.46,s.yaw-maxYaw),Math.min(.46,s.yaw+maxYaw));
    const full={a:image.data,w:image.width,h:image.height,scale:1,f:4};
    const toDeg=180/Math.PI;
    let best=null;
    // If the coarse grid missed the optimum, refine the lateral component
    // at the same rotation before discarding the match. This uses neither
    // additional fixed tilts nor a more permissive acceptance threshold.
    const starts=fits.length;
    if(s.last>s.origin)for(let i=0;i<starts;i++){
        const fit=fits[i];if(fit.score<.26)continue;
        for(const correction of [-.008,.008])fits.push({...fit,x:fit.x+correction});
    }
    for(let i=0;i<fits.length;i++){
        if(i>=starts&&best)break;
        const fit=fits[i];
        const p=new pc.GraphNode();
        p.setPosition(dir.clone().mulScalar(fit.x));p.rotateLocal(0,fit.angle*toDeg,0);p.rotateLocal(fit.pitch*toDeg,0,0);
        if(align(sites.small,reduced,k,p,13)<.49)continue;
        const score=align(sites.full,full,k,p,10);
        if(score<.79)continue;
        const verified=align(sites.verify,full,k,p,0);
        if(verified<.78)continue;
        const displacement=p.getPosition().clone(),rotation=p.getRotation().clone();
        const x=displacement.dot(dir),drift=displacement.dot(other),e=rotation.getEulerAngles();
        const angle=e.y/toDeg;
        if(Math.abs(x)>range+.006||Math.abs(drift)>.024||Math.abs(angle)>.47||
           Math.abs(x-s.shift)>maxShift||Math.abs(angle-s.yaw)>maxYaw||
           Math.hypot(e.x,e.z)>4||displacement.clone().sub(dir.clone().mulScalar(x)).length()>.03)continue;
        if(!best||best.verified<verified)best={x,drift,angle,score,verified,displacement,rotation};
    }
    return best;
}

import {AngleContinuity} from './angle.mjs';

// A short wide search against the last native image. Ray-plane crossings are
// expressed in that camera's coordinates and converted to metres per trial.
function anchors(image,k,ref,stage,meters){
    const camera=ref.getWorldTransform().clone().invert(),up=camera.transformVector(stage.up);
    const height=ref.getPosition().clone().sub(stage.getPosition()).dot(stage.up)*meters;
    if(!(height>.09&&height<1.4&&Math.abs(up.x)<.5))return null;
    const u=ref.up.clone().cross(ref.up,stage.up).normalize();
    const dir=camera.transformVector(u);
    const study=[],verify=[];
    for(let j=0;j<17;j++)for(let i=0;i<14;i++){
        const px=Math.round(image.width*(.065+.87*(i+.31*Math.sin(17*i+j))/13));
        const py=Math.round(image.height*(.12+.8*(j+.32*Math.sin(3*j+i))/16));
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
function estimate(set,im,k,range,slope){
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
        for(let yaw=-.46;yaw<=.46;yaw+=.012)attempt(dx,yaw);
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
    reset(){super.reset();this.swingSet=null;this.localized=null;this.shift=0;this.yaw=0;this.slope=0;}
    bridge(image,k,camera,meters,exposure){
        const old={...this.log.reasons};
        if(super.bridge(image,k,camera,meters,exposure))return true;
        const age=exposure-this.origin,step=exposure-this.last;
        if(!(this.native&&this.key&&age>0&&age<=460&&step>0&&step<=145&&meters>0))return false;
        const d=this.swing;
        d.attempts++;
        this.swingSet??=anchors(this.key,k,this.reference,this.stage,meters);
        if(!this.swingSet)return false;
        const range=Math.min(.31,.02+age*.0019);
        let result=estimate(this.swingSet,image,k,range,this.slope);
        if(!result)result=refine(this,image,k,range,step,meters);
        if(!result||Math.abs(result.x-this.shift)>.016+step*.0021||Math.abs(result.angle-this.yaw)>.05+step*.005)return false;
        const eye=this.reference.getPosition().clone().add(this.swingSet.u.clone().mulScalar(result.x/meters)).add(this.swingSet.v.clone().mulScalar(result.drift/meters));
        camera.setPosition(eye);camera.setRotation(this.reference.getRotation());camera.rotateLocal(0,result.angle*180/Math.PI,0);
        if(result.rotation){
            const {displacement,rotation}=result;
            eye.copy(this.reference.getPosition()).add(this.reference.getRotation().transformVector(displacement).mulScalar(1/meters));
            camera.setPosition(eye);
            camera.setRotation(this.reference.getRotation().clone().mul(rotation));
            result.refined=true;delete result.rotation;delete result.displacement;
        }
        this.predicted.setPosition(eye);this.predicted.setRotation(camera.getRotation());
        if(Math.abs(result.x)>.028)this.slope=Math.max(-.04,Math.min(.04,result.drift/result.x));
        this.last=exposure;this.prior=null;this.shift=result.x;this.yaw=result.angle;
        this.log.reasons=old;this.log.accepted++;d.accepted++;
        if(d.samples.length<90)d.samples.push({ageMs:age,...result});
        return true;
    }
}

export {reduce,points,align};
