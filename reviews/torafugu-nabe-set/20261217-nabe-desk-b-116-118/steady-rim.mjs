// P2: Start translation filtering from the current position when the fast sweep ends.
// Allow a pixel of translation disagreement in quantized low-contrast matches.
import {TangentSteady} from '../20261209-nabe-desk-b-082-084/tangent-steady.mjs';
import {matchPoint} from '../20261209-nabe-desk-b-082-084/wood-patches.mjs';

// A common displacement can arise from translation. The difference between
// two distant wood patches isolates rotation about the optical axis.
function measuredRoll(bank,image,k,view){
    const matches=[];
    for(const patch of bank){
        const h=matchPoint(patch.ref,image,k,view);
        if(h)matches.push(h);
        if(matches.length===6)break;
    }
    if(matches.length<3)return null;
    const angles=[];
    for(let i=0;i<matches.length;i++)for(let j=0;j<i;j++){
        const a=matches[i],b=matches[j],x=(a.x-b.x)/k.fx,y=(a.y-b.y)/k.fy;
        const separation=x*x+y*y;
        if(separation<(.25*image.width/k.fx)**2)continue;
        const u=(a.dx-b.dx)/k.fx,v=(a.dy-b.dy)/k.fy;
        angles.push((x*v-y*u)/separation);
    }
    if(angles.length<2)return null;
    angles.sort((a,b)=>a-b);
    const angle=angles[Math.floor(angles.length/2)];
    if(Math.abs(angle)<.0007||Math.abs(angle)>.035)return null;
    const offset=matches.map(p=>({
        x:p.dx+angle*(p.y-k.cy)*k.fx/k.fy,
        y:p.dy-angle*(p.x-k.cx)*k.fy/k.fx
    }));
    // After removing rotation, points must agree on the remaining translation.
    const median=v=>v.sort((a,b)=>a-b)[Math.floor(v.length/2)];
    const cx=median(offset.map(p=>p.x)),cy=median(offset.map(p=>p.y));
    const agreement=offset.filter(p=>Math.hypot(p.x-cx,p.y-cy)<1.1).length;
    return agreement>=Math.max(3,Math.ceil(.8*matches.length))?angle:null;
}

class RimSteady extends TangentSteady {
    recordEdges(image,k,camera,rawView,audit,now,corrected){
        const log=audit.log.woodRoll??={frames:0,applied:0,largestDegrees:0};
        log.frames++;
        if(this.bankSource!==this.held){
            this.bankSource=this.held;
            const fits=this.held?.fit??[];
            const first=[0,1,2,3].map(sector=>fits.find(patch=>patch.sector===sector)).filter(Boolean);
            this.rollBank=first.concat(fits.filter(patch=>!first.includes(patch)));
        }
        const bank=this.rollBank??[];
        const angle=measuredRoll(bank,image,k,camera.getWorldTransform().clone().invert());
        if(angle!=null){
            const degrees=angle*180/Math.PI;
            camera.rotateLocal(0,0,degrees);
            log.applied++;
            log.largestDegrees=Math.max(log.largestDegrees,Math.abs(degrees));
        }
        super.recordEdges(image,k,camera,rawView,audit,now,corrected||angle!=null);
    }
}


// Keep the ordinary tracker and its held-out wood measurements when the
// image sweeps across the screen too quickly for a small roll estimate.
export class SteadyRim extends RimSteady {
    reset() {
        super.reset();
        this.rollBank = this.bankSource = null;
        this.fastTurn = false;
    }

    apply(image, k, camera, stage, now, audit) {
        const wasFast = this.fastTurn;
        const dt = Math.max(.006, (now - this.last) / 1000);
        this.fastTurn = false;
        if (this.lastRaw && dt <= .2) {
            const dot = Math.min(1, Math.abs(camera.getRotation().dot(this.rawQ)));
            const angle = 2 * Math.acos(dot);
            const position = camera.getPosition();
            const distance = Math.max(.0001, position.distance(stage.getPosition()));
            const sweep = angle + position.distance(this.lastRaw) / distance;
            this.fastTurn = sweep / dt > 2;
        }
        if (wasFast && !this.fastTurn && dt <= .2) this.position.copy(camera.getPosition());
        super.apply(image, k, camera, stage, now, audit);
    }

    recordEdges(image, k, camera, rawView, audit, now, corrected) {
        if (this.fastTurn) {
            const log = audit.log;
            log.rapidRollSkipped = (log.rapidRollSkipped ?? 0) + 1;
            return TangentSteady.prototype.recordEdges.call(
                this, image, k, camera, rawView, audit, now, corrected);
        }
        super.recordEdges(image, k, camera, rawView, audit, now, corrected);
    }
}
