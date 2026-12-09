import {pc,seed,matchPoint,project} from './wood-patches.mjs';
import {SteadyView} from '../20261208-nabe-desk-b-076-078/steady.mjs';

const median=v=>v.slice().sort((a,b)=>a-b)[v.length>>1];
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
function onPlane(k,camera,stage,x,y){
    const p=camera.getPosition(),normal=stage.up;
    const ray=camera.getRotation().transformVector(new pc.Vec3((x-k.cx)/k.fx,(k.cy-y)/k.fy,-1));
    const d=stage.getPosition().clone().sub(p).dot(normal)/ray.dot(normal);
    return d>0&&d<3.5*p.distance(stage.getPosition())?p.clone().addScaled(ray,d):null;
}
function acquire(image,k,camera,stage,meters){
    const grid=[[],[],[],[]],view=camera.getWorldTransform().clone().invert();
    const origin=stage.getPosition(),w=image.width,h=image.height;
    const sites=[];
    for(let j=0;j<6;j++)for(let i=0;i<6;i++)sites.push([w*(.07+i*.172),h*(.07+j*.172)]);
    for(const ref of seed(image,k,camera,stage,sites)){
        const world=ref.points[6],d=world.clone().sub(origin);
        const x=d.dot(stage.right),z=d.dot(stage.forward),radius=Math.hypot(x,z)*meters;
        if(radius<.132||radius>.56)continue;
        const sector=Math.abs(x)>Math.abs(z)?(x>0?0:1):(z>0?2:3);
        grid[sector].push({ref,world,sector,xy:project(view.transformPoint(world),k)});
    }
    const fit=[],test=[];
    for(const group of grid){
        group.sort((a,b)=>b.ref.energy-a.ref.energy);
        const used=[];
        for(const pick of group){
            if(used.some(a=>Math.hypot(a.xy.x-pick.xy.x,a.xy.y-pick.xy.y)<18))continue;
            used.push(pick);if(used.length===2)test.push(pick);else fit.push(pick);
            if(used.length===4)break;
        }
    }
    return {fit,test};
}
function consensus(refs,image,k,camera,stage,meters){
    const view=camera.getWorldTransform().clone().invert(),found=[];
    for(const v of refs){
        const h=matchPoint(v.ref,image,k,view);if(!h)continue;
        const p=onPlane(k,camera,stage,h.x+h.dx,h.y+h.dy);if(!p)continue;
        const d=v.world.clone().sub(p).mulScalar(meters);
        found.push({sector:v.sector,x:d.dot(stage.right),z:d.dot(stage.forward),xy:v.xy});
    }
    if(found.length<3)return null;
    const x=median(found.map(m=>m.x)),z=median(found.map(m=>m.z));
    const d=stage.getPosition().distance(camera.getPosition())*meters;
    const tol=clamp(2.2*d/k.fx,.0012,.004);
    const ok=found.filter(p=>Math.hypot(p.x-x,p.z-z)<=tol);
    if(ok.length<3||ok.length<found.length*.65||new Set(ok.map(v=>v.sector)).size<2||
        !ok.some(a=>ok.some(b=>Math.hypot(a.xy.x-b.xy.x,a.xy.y-b.xy.y)>image.width*.22)))return null;
    const weight=p=>1/(1+((p.x-x)**2+(p.z-z)**2)/tol**2);
    const weightSum=ok.reduce((sum,p)=>sum+weight(p),0);
    const dx=ok.reduce((sum,p)=>sum+weight(p)*p.x,0)/weightSum;
    const dz=ok.reduce((sum,p)=>sum+weight(p)*p.z,0)/weightSum;
    if(Math.hypot(dx,dz)>.011)return null;
    const target=stage.right.clone().mulScalar(dx/meters).addScaled(stage.forward,dz/meters);
    target.spread=median(ok.map(p=>Math.hypot(p.x-dx,p.z-dz)))/tol;
    return target;
}
export class TangentSteady extends SteadyView {
    reset(){super.reset();this.lastRaw=null;this.previousTarget=null;this.held=null;}
    apply(image,k,camera,stage,now,audit){
        const raw=camera.getPosition().clone(),rotation=camera.getRotation().clone(),rawView=camera.getWorldTransform().clone().invert();
        const meters=audit.meters,depth=raw.distance(stage.getPosition()),stats=audit.log.tangent??={applied:0,waiting:0,deliberate:0,heldOutFrames:0,heldOut:[]};
        const reseed=()=>{
            const bank=acquire(image,k,camera,stage,meters);
            this.held=bank;this.refs=bank.fit.map(r=>r.ref);
            this.edges=this.seedEdges(image,k,camera,stage,meters);
            this.lastMatch=now;this.previousTarget=null;
        };
        if(!this.lastRaw||now-this.last>200){
            this.position=raw.clone();this.rotation=rotation.clone();this.bias.set(0,0,0);this.last=now;
            this.lastRaw=raw;this.rawQ=rotation;reseed();return;
        }
        const dt=clamp((now-this.last)/1000,.006,.12);this.last=now;
        const movement=raw.distance(this.lastRaw)/Math.max(1e-5,depth)+2*Math.acos(clamp(Math.abs(rotation.dot(this.rawQ)),0,1));
        const speed=movement/dt;this.lastRaw=raw;this.rawQ=rotation;
        const tau=.009+.082/(1+(speed/.25)**3),gain=1-Math.exp(-dt/tau);
        this.position.lerp(this.position,raw,gain);this.rotation.slerp(this.rotation,rotation,gain);
        camera.setPosition(this.position);camera.setRotation(this.rotation);
        const target=speed<.65?consensus(this.held.fit,image,k,camera,stage,meters):null;
        const previous=this.previousTarget;
        const agrees=target&&previous&&audit.exposure>previous.exposure&&audit.exposure-previous.exposure<105&&target.distance(previous.target)*meters<.0035;
        this.previousTarget=target?{target,exposure:audit.exposure}:null;
        if(agrees){
            const response=.004+.033*clamp(target.spread,0,1);
            this.bias.lerp(this.bias,target,1-Math.exp(-dt/response));this.lastMatch=now;stats.applied++;
        }
        else {this.bias.mulScalar(Math.exp(-dt/(speed>.65?.025:.125)));if(speed>.65)stats.deliberate++;else stats.waiting++;}
        camera.setPosition(this.position.clone().add(this.bias));
        this.recordEdges(image,k,camera,rawView,audit,now,!!agrees);
        const view=camera.getWorldTransform().clone().invert(),tests=[];
        for(const v of this.held.test){
            const m=matchPoint(v.ref,image,k,view);if(m)tests.push({sector:v.sector,residualPx:Math.round(Math.hypot(m.dx,m.dy)*100)/100});
        }
        if(tests.length)stats.heldOutFrames++;
        if(tests.length&&stats.heldOut.length<220)stats.heldOut.push({t:Math.round(audit.exposure),agrees:!!agrees,tests});
        if(!agrees&&now-this.lastMatch>380)reseed();
    }
}
