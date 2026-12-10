import WAS, {ANCHOR_TYPE_CENTER, CAMERA_MODE_ENVIRONMENT, EVENT_DETECTED, EVENT_FRAME, EVENT_LOST,
    EVENT_POSE, PROJECT_MODE_QR, TRIGGER_MODE_QR} from '../vendor/webar-1.0.26.mjs';
import {squarePose} from '../qr-corners.mjs';
import {displayProjection, qrReference} from './geometry.mjs';

export const targetUrl = 'https://ss4gdev.github.io/fukahiro-ar-demo/qr/';
const example = 'https://raw.githubusercontent.com/WebAR-Studio/open-webar-sdk/d625e58dc9d64df87dd72782833478ae10dbd3df/templates/qr-tracking/.env.example';

// The SDK owns the video element. Release late permission grants as well.
function ownCamera(onSettings) {
    const media = navigator.mediaDevices, original = media.getUserMedia;
    const descriptor = Object.getOwnPropertyDescriptor(media, 'getUserMedia'), streams = new Set();
    let closed = false;
    async function getUserMedia(constraints) {
        const stream = await original.call(media, constraints);
        if (closed) {
            stream.getTracks().forEach(track => track.stop());
            throw new DOMException('終了', 'AbortError');
        }
        streams.add(stream);
        const settings = stream.getVideoTracks()[0]?.getSettings?.() || {};
        onSettings(Object.fromEntries(['width','height','frameRate','facingMode'].filter(k => k in settings).map(k => [k,settings[k]])));
        return stream;
    }
    Object.defineProperty(media, 'getUserMedia', {value:getUserMedia,configurable:true,writable:true});
    return () => {
        closed = true;
        if (media.getUserMedia === getUserMedia) {
            if (descriptor) Object.defineProperty(media, 'getUserMedia', descriptor);
            else delete media.getUserMedia;
        }
        for (const stream of streams) for (const track of stream.getTracks()) if (track.readyState !== 'ended') track.stop();
        streams.clear();
    };
}

function cornerReader(videoCanvas, host, engine, comparison, state, onError) {
    const worker = new Worker(new URL('../qr-worker.js', import.meta.url));
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d', {willReadFrequently:true});
    let pending = null;
    worker.onmessage = ({data}) => {
        const req = pending;
        pending = null;
        if (!req) return;
        const atMs = performance.now();
        const observation = {atMs, sampledAtMs:req.atMs, sdkFrame:req.sdkFrame, sampleId:req.sampleId,
            decodeMs:atMs-req.atMs, sampleSize:[req.k.width,req.k.height], viewPx:[req.width,req.height],
            projection:req.projection, reason:null};
        if (atMs - req.atMs > 450) observation.reason = 'stale';
        else if (!data) observation.reason = 'no-qr';
        else if (data.value !== targetUrl) observation.reason = 'other-url';
        else {
            observation.cornersPx = data.corners.map(p => [p.x*req.width/req.k.width,p.y*req.height/req.k.height]);
            observation.referencePx = qrReference(observation.cornersPx, comparison.side);
            const pose = squarePose(data.corners, req.k, comparison.side);
            if (!req.projection) observation.reason = 'projection';
            else if (pose) Object.assign(observation, pose);
            else observation.reason = 'pose-rejected';
        }
        comparison.corners(observation);
    };
    worker.onerror = () => onError('QRの四隅を読み取る処理が停止しました。');
    return {
        sample(atMs) {
            if (pending || !videoCanvas.width || !videoCanvas.height) return;
            const width=host.clientWidth, height=host.clientHeight;
            if (!width || !height) return;
            const scale=Math.min(1,760/Math.max(videoCanvas.width,videoCanvas.height));
            const w=Math.round(videoCanvas.width*scale), h=Math.round(videoCanvas.height*scale);
            if (canvas.width!==w || canvas.height!==h) {canvas.width=w; canvas.height=h;}
            const view=engine.getViewportSizes(), raw=state.intrinsics;
            let fx, fy, cx=width/2, cy=height/2;
            if (raw && view?.width>0 && view?.height>0) {
                const sx=view.width/raw.width, sy=view.height/raw.height;
                fx=raw.fx*sx; fy=raw.fy*sy; cx+=(raw.cx-raw.width/2)*sx; cy+=(raw.cy-raw.height/2)*sy;
            } else fx=fy=(view?.height || height)/(2*Math.tan(Math.PI/8));
            const k={width:w,height:h,fx:fx*w/width,fy:fy*h/height,cx:cx*w/width,cy:cy*h/height};
            ctx.drawImage(videoCanvas,0,0,w,h);
            const img=ctx.getImageData(0,0,w,h);
            pending={atMs,sdkFrame:state.sdkFrame,sampleId:++state.sampleId,k,width,height,
                projection:displayProjection(k,{width,height},null,width,height)};
            worker.postMessage({pixels:img.data.buffer,width:w,height:h},[img.data.buffer]);
        },
        close() { pending=null; worker.terminate(); }
    };
}

export function createTracker(host, comparison, onError) {
    const engine = new WAS(), state = {sdkFrame:0, sampleId:0, intrinsics:null, cameraSettings:null};
    let active = true, pendingInit, release, reader, timer, disposal;
    let sampledAt = -Infinity;
    function expire() {
        if (!active) return;
        const now=performance.now();
        comparison.expire(now);
        if (now-sampledAt > (now-comparison.lastNative < 110 ? 140 : 95)) {
            sampledAt=now;
            reader?.sample(now);
        }
    }
    function place(rows, kind) {
        if (!active) return;
        const pose=rows.find(r=>r.triggerId===1);
        if (!pose) return;
        const p=pose.positionVector, q=pose.rotationQuaternion, width=engine.getTriggerSize(1)?.width;
        const atMs=performance.now(), sdkFrame=state.sdkFrame;
        if (!p || !q || !(width>0) || p.z>=0 || ![p.x,p.y,p.z,q.x,q.y,q.z,q.w].every(Number.isFinite)) {
            comparison.sdk({kind,atMs,sdkFrame,reason:'invalid-pose'}); return;
        }
        const unit=comparison.side/width, norm=Math.hypot(q.x,q.y,q.z,q.w);
        state.intrinsics=pose.cameraParams || state.intrinsics;
        const projection=displayProjection(pose.cameraParams,engine.getViewportSizes(),pose.projectionMatrix,host.clientWidth,host.clientHeight);
        comparison.sdk({kind,atMs,sdkFrame,position:[p.x*unit,p.y*unit,p.z*unit],
            rotation:norm>=0.5 ? [q.x/norm,q.y/norm,q.z/norm,q.w/norm] : null,
            projection,reason:norm<0.5 ? 'rotation' : null});
    }
    return {
        state,
        async start(signal) {
            const response=await fetch(example,{signal});
            if (!response.ok) throw Error('追跡SDKの設定を取得できません。');
            const key=(await response.text()).match(/^VITE_API_KEY\s*=\s*([^\r\n]+)/m)?.[1].trim().replace(/^['"]|['"]$/g,'');
            if (!key) throw Error('追跡SDKの設定を確認できません。');
            signal.throwIfAborted();
            release=ownCamera(settings=>{state.cameraSettings=settings;});
            pendingInit=engine.init({apiKey:key,mode:PROJECT_MODE_QR,cameraMode:CAMERA_MODE_ENVIRONMENT,container:host,fov:45,
                triggers:[{id:1,mode:TRIGGER_MODE_QR,source:targetUrl,qrText:targetUrl}],anchor:ANCHOR_TYPE_CENTER,isMultiTracking:true});
            const initial=await pendingInit;
            signal.throwIfAborted();
            if (!initial.videoCanvas) throw Error('共通のカメラ映像を取得できません。');
            reader=cornerReader(initial.videoCanvas,host,engine,comparison,state,onError);
            await Promise.all([
                engine.on(EVENT_DETECTED,rows=>place(rows,'detected')), engine.on(EVENT_POSE,rows=>place(rows,'pose')),
                engine.on(EVENT_LOST,rows=>{if(active && rows.some(r=>r.triggerId===1)) comparison.lost(performance.now(),state.sdkFrame);}),
                engine.on(EVENT_FRAME,()=>{state.sdkFrame++; expire();})
            ]);
            if (active) timer=setInterval(expire,100);
        },
        close() {
            if (disposal) return disposal;
            active=false; clearInterval(timer); reader?.close(); release?.();
            disposal=(async()=>{if(pendingInit){try{await pendingInit;}catch{} try{await engine.dispose();}catch{}}})();
            return disposal;
        }
    };
}
