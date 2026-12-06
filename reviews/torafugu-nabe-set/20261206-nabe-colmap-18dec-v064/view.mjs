import {pc,createScene} from '../20261130-brush-ply-gzip-v062/ar-model.mjs';

const canvas=document.querySelector('#model'), message=document.querySelector('#message');
const scene=createScene(canvas);
const pivot=new pc.Vec3(0,.04,0);
let yaw=-.35, pitch=.48, distance=.39;
const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
function orbit() {
    const r=distance*Math.cos(pitch);
    scene.camera.setPosition(r*Math.sin(yaw),pivot.y+distance*Math.sin(pitch),r*Math.cos(yaw));
    scene.camera.lookAt(pivot);
}
const fingers=new Map();
function gap() {
    const [a,b]=fingers.values();
    return b?Math.hypot(a.x-b.x,a.y-b.y):0;
}
canvas.addEventListener('pointerdown',e=>{
    if (fingers.size>=2) return;
    canvas.setPointerCapture(e.pointerId);fingers.set(e.pointerId,{x:e.clientX,y:e.clientY});
});
canvas.addEventListener('lostpointercapture',e=>fingers.delete(e.pointerId));
canvas.addEventListener('pointermove',e=>{
    const old=fingers.get(e.pointerId); if(!old) return;
    const before=gap(); fingers.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(fingers.size===1) {yaw-=(e.clientX-old.x)*.009;pitch=clamp(pitch+(e.clientY-old.y)*.005,.03,1.55);}
    else if(before>0 && gap()>0) distance=clamp(distance*before/gap(),.15,.85);
    orbit();
});
canvas.addEventListener('wheel',e=>{e.preventDefault();distance=clamp(distance*Math.exp(.001*e.deltaY),.15,.85);orbit();},{passive:false});
orbit();
try {
    const config=await scene.load();
    scene.dish.enabled=true;
    await new Promise(ok=>scene.app.once('frameend',ok));
    canvas.dataset.modelHash=config.modelDelivery.verifiedSha256;
    message.textContent='指1本で回転、指2本で拡大・縮小できます。';
} catch(error) {message.textContent='表示できませんでした。'+error.message;}
