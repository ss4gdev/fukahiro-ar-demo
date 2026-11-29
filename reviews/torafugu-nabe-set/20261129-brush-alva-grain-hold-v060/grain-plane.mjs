import {pc} from '../20261121-brush-alva-blippar-v007/model.mjs';
import {intersectTable} from '../20261121-brush-alva-blippar-v007/table.mjs';
import {rememberPlane,sameTexture} from '../20261124-brush-alva-placement-v022/placement.mjs';
import {projectObservedPlane} from '../20261129-brush-alva-repeat-v056/early-plane.mjs';

function photographedCamera(ref){
    const world=ref.raw.world;
    const eye=world.getTranslation(new pc.Vec3());
    const forward=world.transformVector(new pc.Vec3(0,0,-1)).normalize();
    return {getWorldTransform:()=>world,getPosition:()=>eye,forward};
}

// Keep the ordinary cadence at rest. On a brief sweep the intermediate view
// can supply the third photograph before the camera turns back.
export function needsReference(refs,camera,k,depth,now){
    const last=refs.at(-1);
    if(!last || now-last.time>140)return true;
    if(now-last.time<85 || !last.raw || !(depth>0))return false;
    const m=camera.getWorldTransform().clone().invert().mul(last.raw.world).data;
    return Math.hypot(k.fx*m[12],k.fy*m[13])/depth>=8;
}

// A current camera pose and a current photograph are required at every scan.
// All saved appearances belong to exactly one triangulated world plane.
// They never drift by learning from pictures that matched another backup.
export class PhotographedPlane{
    constructor(stats){this.stats=stats;this.clear();}
    clear(){this.views=[];this.lastMatch=-Infinity;this.visible=false;}
    set(root,hit,refs,gray,k,camera,now){
        this.clear();this.views=[root];this.lastMatch=now;this.visible=true;
        let best=null,bestDistance=0;
        for(const ref of refs){
            if(!ref.raw || ref.raw.groups.length<8 || now-ref.time>1100)continue;
            const other=photographedCamera(ref);
            const d=other.getPosition().distance(root.eye)/hit.depth;
            if(d<.012 || d>.17 || d<=bestDistance || other.forward.dot(root.forward)<.98)continue;
            const projected=intersectTable(hit.point,hit.up,other);
            if(!projected || projected.point.distance(hit.point)>.16*hit.depth)continue;
            const saved=rememberPlane(projected,other,root.meters,ref.raw,now);
            if(saved && sameTexture(saved,gray,k,camera)){best=saved;bestDistance=d;}
        }
        if(best){this.views.push(best);this.stats.secondaryViews++;}
    }
    match(gray,k,camera,now){
        if(!this.views.length)return null;
        const gap=now-this.lastMatch;
        if(gap<0||gap>450){this.clear();return null;}
        // Geometry is checked independently from time. We re-date evidence
        // only after matching immutable photographed patches in this frame.
        for(let i=0;i<this.views.length;i++){
            const view=this.views[i];
            const current={...view,observed:now,matched:now};
            if(!projectObservedPlane(current,camera,now,intersectTable) || !sameTexture(view,gray,k,camera))continue;
            if(i)this.stats.secondaryMatches++;
            if(!this.visible)this.stats.reacquisitions++;
            this.lastMatch=now;this.visible=true;
            return current;
        }
        this.visible=false;
        return null;
    }
}

