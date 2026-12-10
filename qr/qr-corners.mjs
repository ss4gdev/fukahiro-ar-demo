import {Mat4,Quat} from '../reviews/torafugu-nabe-set/20261117-splatfacto-camera-color-v001/playcanvas.mjs';

const norm=v=>Math.hypot(...v);
const unit=v=>v.map(x=>x/norm(v));
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const negate=v=>v.map(x=>-x);
const gl=v=>[v[0],-v[1],-v[2]];

// Decompose the homography of the black QR symbol. Coordinates exclude its white border.
export function squarePose(corners,K,side) {
    if(corners.some(p=>p.x<1||p.y<1||p.x>K.width-1||p.y>K.height-1)) return null;
    const px=corners.map(p=>p.x), py=corners.map(p=>p.y);
    const edge=Math.min(...corners.map((p,i)=>Math.hypot(p.x-px[(i+1)%4],p.y-py[(i+1)%4])));
    if(edge<26) return null;
    const [x0,x1,x2,x3]=px.map(x=>(x-K.cx)/K.fx),[y0,y1,y2,y3]=py.map(y=>(y-K.cy)/K.fy);
    const a=x1-x2,b=x3-x2,c=x0-x1+x2-x3,d=y1-y2,e=y3-y2,f=y0-y1+y2-y3;
    const denom=a*e-b*d;
    if(Math.abs(denom)<1e-7) return null;
    const g=(c*e-b*f)/denom,h=(a*f-c*d)/denom;
    const U=[x1-x0+g*x1,y1-y0+g*y1,g],V=[x3-x0+h*x3,y3-y0+h*y3,h];
    const s=2*side/(norm(U)+norm(V));
    const center=[x0,y0,1].map((n,i)=>s*(n+(U[i]+V[i])/2));
    const normal=unit(cross(U,V));
    if(!center.every(Number.isFinite)||normal[2]<0.10||center[2]<0.045||center[2]>4) return null;
    const vx=cross(V,normal),right=unit(U.map((u,i)=>u+vx[i])),down=cross(normal,right);
    const signs=[[-1,-1],[1,-1],[1,1],[-1,1]];
    const worst=Math.max(...signs.map(([u,v],i)=>{
        const P=center.map((k,j)=>k+side*(right[j]*u+down[j]*v)/2);
        return Math.hypot(K.cx+K.fx*P[0]/P[2]-px[i],K.cy+K.fy*P[1]/P[2]-py[i]);
    }));
    if(!Number.isFinite(worst)||worst>Math.max(3.5,edge*0.055)) return null;
    const m=new Mat4();m.data.set([...gl(right),0,...gl(negate(down)),0,...gl(negate(normal)),0,0,0,0,1]);
    const rot=new Quat().setFromMat4(m).normalize();
    return {position:gl(center),rotation:[rot.x,rot.y,rot.z,rot.w]};
}

// The SDK's videoCanvas holds the camera image after its centered cover crop.
export function cornerReader(source,host,viewport,target,side,getIntrinsics,accept,reject){
    const worker=new Worker(new URL('./qr-worker.js',import.meta.url));
    const sample=document.createElement('canvas'),ctx=sample.getContext('2d',{willReadFrequently:true});
    let pending=null, closed=false;
    worker.onmessage=({data})=>{
        const req=pending;pending=null;
        if(closed||!req||performance.now()-req.time>450) return;
        if(!data||data.value!==target){reject(Boolean(data),req.time);return;}
        const pose=squarePose(data.corners,req.K,side);
        if(pose) accept(pose,req.K,req.display,req.time);
    };
    worker.onerror=()=>{closed=true;pending=null;worker.terminate();};
    return {
        sample(time){
            if(closed||pending||!source?.width||!source.height) return;
            const W=host.clientWidth,H=host.clientHeight;if(!W||!H) return;
            const shrink=Math.min(1,760/Math.max(source.width,source.height));
            const w=Math.round(source.width*shrink),h=Math.round(source.height*shrink);
            if(sample.width!==w||sample.height!==h){sample.width=w;sample.height=h;}
            const view=viewport(),raw=getIntrinsics();
            let fx,fy,cx=W/2,cy=H/2;
            if(raw && view?.width>0 && view?.height>0){
                const sx=view.width/raw.width,sy=view.height/raw.height;
                fx=raw.fx*sx;fy=raw.fy*sy;cx+=(raw.cx-raw.width/2)*sx;cy+=(raw.cy-raw.height/2)*sy;
            }else{fx=fy=(view?.height||H)/(2*Math.tan(Math.PI/8));}
            const K={width:w,height:h,fx:fx*w/W,fy:fy*h/H,cx:cx*w/W,cy:cy*h/H};
            ctx.drawImage(source,0,0,w,h);
            const img=ctx.getImageData(0,0,w,h);
            pending={K,time,display:{width:W,height:H}};
            worker.postMessage({pixels:img.data.buffer,width:w,height:h},[img.data.buffer]);
        },
        close(){closed=true;pending=null;worker.terminate();}
    };
}
