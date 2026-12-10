import WAS, {ANCHOR_TYPE_CENTER, CAMERA_MODE_ENVIRONMENT, EVENT_DETECTED, EVENT_FRAME, EVENT_LOST, EVENT_POSE, PROJECT_MODE_QR, TRIGGER_MODE_QR} from './vendor/webar-1.0.26.mjs';
import {cornerReader} from './qr-corners.mjs';

export const targetUrl='https://ss4gdev.github.io/fukahiro-ar-demo/qr/';
const publicExample='https://raw.githubusercontent.com/WebAR-Studio/open-webar-sdk/d625e58dc9d64df87dd72782833478ae10dbd3df/templates/qr-tracking/.env.example';
const triggerId=1;

async function demoKey(signal) {
    const response=await fetch(publicExample,{signal});
    if(!response.ok) throw Error('追跡SDKの試作用設定を取得できません。');
    const value=(await response.text()).match(/^VITE_API_KEY\s*=\s*([^\r\n]+)/m)?.[1].trim().replace(/^['"]|['"]$/g,'');
    if(!value) throw Error('追跡SDKの試作用設定を読み込めません。');
    return value;
}

function smooth(previous,position,rotation,now) {
    if(!previous || now-previous.time>220) return {position,rotation,time:now};
    let dot=previous.rotation.reduce((s,x,i)=>s+x*rotation[i],0);
    if(dot<0){rotation=rotation.map(x=>-x);dot=-dot;}
    const delta=Math.hypot(...position.map((p,i)=>p-previous.position[i]));
    const angle=2*Math.acos(Math.min(1,dot));
    const dt=Math.max(1,now-previous.time);
    // Slow motion needs damping, a deliberate camera move needs a fast response.
    const tau=delta>0.008 || angle>0.09 ? 12 : 65;
    const blend=1-Math.exp(-dt/tau);
    const p=position.map((n,i)=>previous.position[i]+blend*(n-previous.position[i]));
    const q=rotation.map((n,i)=>previous.rotation[i]+blend*(n-previous.rotation[i]));
    const norm=Math.hypot(...q);
    return {position:p,rotation:q.map(n=>n/norm),time:now};
}

// The SDK owns an off-DOM video. Release its camera tracks when changing dishes,
// including streams returned after a pending Safari permission prompt.
function ownCamera() {
    const media=navigator.mediaDevices, descriptor=Object.getOwnPropertyDescriptor(media,'getUserMedia');
    const original=media.getUserMedia, streams=new Set();
    let closed=false;
    async function getUserMedia(constraints) {
        const stream=await original.call(media,constraints);
        if(closed){stream.getTracks().forEach(t=>t.stop());throw new DOMException('終了','AbortError');}
        streams.add(stream);return stream;
    }
    Object.defineProperty(media,'getUserMedia',{value:getUserMedia,configurable:true,writable:true});
    return ()=>{
        closed=true;
        if(media.getUserMedia===getUserMedia){
            if(descriptor) Object.defineProperty(media,'getUserMedia',descriptor);
            else delete media.getUserMedia;
        }
        for(const stream of streams) for(const track of stream.getTracks()) if(track.readyState!=='ended') track.stop();
        streams.clear();
    };
}

export function createTracker(host,scene,sideMeters,onTracking) {
    const engine=new WAS();
    let ended=false, initPromise=null, teardown=null, previous=null, visible=false;
    let lastSeen=0, lostAt=0, timer=0, loaded=false, reader=null, rawCamera=null,releaseCamera=null;
    let lastNative=-Infinity, sampleAt=-Infinity, confirmedAt=-Infinity, verifiedPosition=null;
    const updateVisibility=found=>{
        scene.marker.enabled=found&&loaded;
        if(visible!==found){visible=found;onTracking(found);}
    };
    function show(position,rotation,now,source) {
        const current=smooth(previous,position,rotation,now);
        scene.marker.setPosition(...current.position);scene.marker.setRotation(...current.rotation);
        previous=current;lastSeen=now;lostAt=0;host.dataset.poseSource=source;updateVisibility(true);
    }
    function place(rows) {
        if(ended) return;
        const pose=rows.find(row=>row.triggerId===triggerId);
        if(!pose) return;
        const p=pose.positionVector,q=pose.rotationQuaternion;
        const width=engine.getTriggerSize(triggerId)?.width;
        if(!p || !q || !(width>0) || p.z>=0 || ![p.x,p.y,p.z,q.x,q.y,q.z,q.w].every(Number.isFinite)) return;
        const unit=sideMeters/width, now=performance.now();
        rawCamera=pose.cameraParams||rawCamera;
        const position=[p.x*unit,p.y*unit,p.z*unit];
        if(!verifiedPosition || now-confirmedAt>400 ||
            Math.hypot(...position.map((v,i)=>v-verifiedPosition[i]))>sideMeters*0.45) return;
        if(!scene.setProjection(pose.cameraParams,engine.getViewportSizes(),pose.projectionMatrix)) return;
        const qu=[q.x,q.y,q.z,q.w], norm=Math.hypot(...qu);
        if(norm<0.5) return;
        lastNative=now;
        show(position,qu.map(x=>x/norm),now,'sdk');
    }
    function expire(){
        const now=performance.now();
        if(!ended && visible && (now-confirmedAt>400 || now-lastSeen>350 || (lostAt && now-lostAt>140))){previous=null;updateVisibility(false);}
        if(!ended && now-sampleAt>(now-lastNative<110?140:95)){sampleAt=now;reader?.sample(now);}
    }
    async function start(signal) {
        const key=await demoKey(signal);signal.throwIfAborted();
        releaseCamera=ownCamera();
        initPromise=engine.init({apiKey:key,mode:PROJECT_MODE_QR,cameraMode:CAMERA_MODE_ENVIRONMENT,container:host,fov:45,
            triggers:[{id:triggerId,mode:TRIGGER_MODE_QR,source:targetUrl,qrText:targetUrl}],anchor:ANCHOR_TYPE_CENTER,isMultiTracking:true});
        const initial=await initPromise;signal.throwIfAborted();
        if(initial.videoCanvas){
            reader=cornerReader(initial.videoCanvas,host,()=>engine.getViewportSizes(),targetUrl,sideMeters,()=>rawCamera,
                (pose,K,viewport,takenAt)=>{
                    if(ended) return;
                    confirmedAt=takenAt;verifiedPosition=pose.position;
                    if(lastNative>=takenAt||!scene.setProjection(K,viewport)) return;
                    show(pose.position,pose.rotation,performance.now(),'corners');
                },different=>{
                    if(different && !ended){verifiedPosition=null;confirmedAt=-Infinity;previous=null;updateVisibility(false);}
                });
        }else throw Error('QRを照合するためのカメラ映像を取得できません。');
        await Promise.all([
            engine.on(EVENT_DETECTED,place),engine.on(EVENT_POSE,place),engine.on(EVENT_FRAME,expire),
            engine.on(EVENT_LOST,rows=>{if(!ended && !lostAt && host.dataset.poseSource==='sdk' && rows.some(r=>r.triggerId===triggerId)) lostAt=performance.now();})
        ]);
        if(ended) return;
        timer=setInterval(expire,100);
    }
    return {start,modelReady(){loaded=true;scene.marker.enabled=visible;},
        close(){
            if(teardown) return teardown;
            ended=true;clearInterval(timer);reader?.close();releaseCamera?.();scene.marker.enabled=false;
            // A pending permission prompt can resolve after the user returns to the menu.
            teardown=(async()=>{if(initPromise){try{await initPromise;}catch{} try{await engine.dispose();}catch{}}host.remove();})();
            return teardown;
        }};
}
