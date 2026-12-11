import {squarePose} from '../qr-corners.mjs';
import {displayProjection} from '../compare-v002/geometry.mjs';
import {PoseComparison} from '../compare-v002/poses.mjs';
import {targetUrl} from './record.mjs';

export function createTracker({method,host,log,side,signal,fail}) {
    const video=document.createElement('video');
    video.playsInline=true;video.muted=true;video.autoplay=true;video.className='video-feed';
    host.append(video);
    const canvas=document.createElement('canvas'), ctx=canvas.getContext('2d',{willReadFrequently:true});
    // v002.1's corner lane uses squarePose then this same per-pose smoother.
    const filter=new PoseComparison(side,()=>{});
    const worker=new Worker(new URL('./vision-worker.js',import.meta.url));
    let pending=null,frameHandle=null,stream,lastMediaTime=-1,lastGood=-Infinity,expiryTimer;
    let ready,rejectReady;
    const prepared=new Promise((resolve,reject)=>{ready=resolve;rejectReady=reject;});
    const hide=(reason,data)=>{log.lost(reason,data);filter.hide('corners');};
    function sample(now) {
        if (signal.aborted) return;
        const sw=video.videoWidth,sh=video.videoHeight, w=host.clientWidth,h=host.clientHeight;
        if (!pending && sw && sh && w && h && lastMediaTime!==video.currentTime) {
            lastMediaTime=video.currentTime;
            const ratio=Math.min(1,760/Math.max(sw,sh)), width=Math.round(sw*ratio),height=Math.round(sh*ratio);
            if (canvas.width!==width||canvas.height!==height) {canvas.width=width;canvas.height=height;}
            ctx.drawImage(video,0,0,width,height);
            const image=ctx.getImageData(0,0,width,height);
            const focal=height/(2*Math.tan(Math.PI/8)), k={width,height,fx:focal,fy:focal,cx:width/2,cy:height/2};
            const projection=displayProjection(k,null,null,w,h);
            pending={k,projection,sampledAtMs:now,mediaTime:video.currentTime};
            worker.postMessage({pixels:image.data.buffer,width,height,t:now},[image.data.buffer]);
        }
        frameHandle=video.requestVideoFrameCallback?video.requestVideoFrameCallback(sample):requestAnimationFrame(sample);
    }
    function error(message) {
        const err=Error(message);
        rejectReady(err);
        if (!signal.aborted) fail(err);
    }
    worker.onerror=e=>error(e.message||'画像追跡ワーカーが停止しました。');
    worker.onmessage=({data})=>{
        if (signal.aborted) return;
        if (data.type==='ready') {log.trial.engine={...data.engine,projection:'vertical 45 degrees (v002.1 fallback)'};ready();return;}
        if (data.type==='error') {error(data.message);return;}
        const req=pending;pending=null;
        if (!req) return;
        const {k,projection,sampledAtMs,mediaTime}=req, atMs=performance.now();
        const event={...data,sampledAtMs,mediaTime,decodeMs:atMs-sampledAtMs,sampleSize:[k.width,k.height]};
        if (host.clientWidth!==projection.width || host.clientHeight!==projection.height) {log.reject('viewport-changed',event);return;}
        if (atMs-sampledAtMs>650) {log.reject('stale-frame',event);return;}
        if (data.reason) {
            log.reject(data.reason,event);
            if (data.lost) hide(data.reason,event);
            return;
        }
        log.found(event);
        const pose=squarePose(data.corners,k,side);
        if (!pose) {log.reject('squarePose-rejected',event);return;}
        filter.show('corners',{...pose,projection,source:method,atMs});
        const smoothed=filter.lanes.corners.pose;
        lastGood=sampledAtMs;
        log.update(smoothed.position,smoothed.rotation,projection,event);
    };
    return {
        async start() {
            const calibration=await (await fetch(new URL('./marker.json',import.meta.url),{signal})).json();
            signal.throwIfAborted();
            worker.postMessage({type:'init',method,url:targetUrl,bits:calibration.bits});
            await prepared;
            signal.throwIfAborted();
            stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:1280},height:{ideal:720}},audio:false});
            signal.throwIfAborted();video.srcObject=stream;await video.play();signal.throwIfAborted();
            sample(performance.now());
            expiryTimer=setInterval(()=>{if (log.pose && performance.now()-lastGood>400) hide('pose-expired');},80);
        },
        close() {
            clearInterval(expiryTimer);
            if (video.cancelVideoFrameCallback) video.cancelVideoFrameCallback(frameHandle); else cancelAnimationFrame(frameHandle);
            worker.terminate();ready();stream?.getTracks().forEach(t=>{if(t.readyState!=='ended')t.stop();});video.pause();video.srcObject=null;video.remove();
        }
    };
}
