import {rotate} from '../20261207-nabe-startup-070-072/inertial-fit.mjs';

export function relativeAttitude(ref,current){
    if(!ref?.view?.q||!current)return null;
    const q=ref.view.q.clone().invert().mul(current).normalize(),w=Math.abs(q.w);
    // Small angles already match without resampling. At very large turns the
    // overlap is uncertain, so let the original search handle that exposure.
    if(!(w<Math.cos(1.5*Math.PI/180)&&w>Math.cos(30*Math.PI/180)))return null;
    return [q.x,q.y,q.z,q.w];
}
// Map rays in the saved view's orientation to pixels in this exposure.
export function viewTransform(q,k){
    const inverse=[-q[0],-q[1],-q[2],q[3]];
    const u=rotate(inverse,[1/k.fx,0,0]),v=rotate(inverse,[0,-1/k.fy,0]);
    const o=rotate(inverse,[-k.cx/k.fx,k.cy/k.fy,-1]);
    return {u,v,o,k};
}
export function currentPixel(t,u,v) {
    const z=t.o[2]+u*t.u[2]+v*t.v[2];
    if(!(z<-.12))return null;
    return {u:t.k.cx-t.k.fx*(t.o[0]+u*t.u[0]+v*t.v[0])/z,
        v:t.k.cy+t.k.fy*(t.o[1]+u*t.u[1]+v*t.v[1])/z};
}
export function hasSupport(t,u,v,margin,w,h) {
    for(const dx of [-margin,margin])for(const dy of [-margin,margin]){
        const p=currentPixel(t,u+dx,v+dy);
        if(!p||p.u<1||p.u>4*(w-1)+1||p.v<1||p.v>4*(h-1)+1)return false;
    }
    return true;
}
export function rectify(frame,t) {
    const {w,h,gray}=frame,out=new Uint8Array(w*h);
    for(let y=0;y<h;y++){
        const row=4*y+1;
        const x0=t.o[0]+row*t.v[0],y0=t.o[1]+row*t.v[1],z0=t.o[2]+row*t.v[2];
        for(let x=0;x<w;x++){
            const u=4*x+1,z=z0+u*t.u[2];
            if(z>=-.12)continue;
            const px=(t.k.cx-t.k.fx*(x0+u*t.u[0])/z-1)*.25;
            const py=(t.k.cy+t.k.fy*(y0+u*t.u[1])/z-1)*.25;
            if(px<0||py<0||px>=w-1||py>=h-1)continue;
            const a=Math.floor(px),b=Math.floor(py),i=b*w+a,fx=px-a,fy=py-b;
            out[y*w+x]=Math.round((1-fy)*(gray[i]*(1-fx)+gray[i+1]*fx)+fy*(gray[i+w]*(1-fx)+gray[i+w+1]*fx));
        }
    }
    return {w,h,gray:out};
}
