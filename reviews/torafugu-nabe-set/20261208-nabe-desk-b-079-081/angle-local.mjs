import {pc} from '../20261121-brush-alva-blippar-v007/model.mjs';
import {LocalDesk} from '../20261208-nabe-desk-recovery-v074/local-desk.mjs';
import {relativeAttitude,viewTransform,rectify,hasSupport} from './angle-image.mjs';

export function localAligned(desk,ref,frame,k,width,height,last,age,q,detail){
    const relative=relativeAttitude(ref,q);
    if(!relative)return null;
    // The virtual camera has the live position and the saved orientation.
    // LocalDesk fits real common landmarks, with its existing coverage and shift gates.
    const rot=ref.view.q,inv=new pc.Mat4().setTRS(last.p,rot,pc.Vec3.ONE).invert();
    let cached=desk.alignedFrames.get(ref);
    if(!cached||cached.frame!==frame||cached.q.some((v,i)=>Math.abs(v-relative[i])>1e-7)){
        const transform=viewTransform(relative,k);
        cached={frame,q:relative,transform,aligned:null};desk.alignedFrames.set(ref,cached);
    }
    const usable=p=>{
        const cam=inv.transformPoint(p.point);
        return cam.z<-.01*ref.depth && hasSupport(cached.transform,k.cx-k.fx*cam.x/cam.z,k.cy+k.fy*cam.y/cam.z,30,frame.w,frame.h);
    };
    const points=ref.points.filter(usable),reserve=ref.reserve.filter(usable);
    if(points.length+reserve.length<10)return null;
    cached.aligned??=rectify(frame,cached.transform);
    const pose=LocalDesk.prototype.locate.call(desk,{...ref,points,reserve},cached.aligned,k,width,height,
        {p:last.p,q:rot,inv},age,rot,detail,10);
    if(!pose||Math.abs(pose.q.dot(rot))<Math.cos(2*Math.PI/180))return null;
    const live=pose.q.clone().mul(new pc.Quat(...relative)).normalize();
    return {...pose,q:live,inv:new pc.Mat4().setTRS(pose.p,live,pc.Vec3.ONE).invert(),source:'desk-angle'};
}
