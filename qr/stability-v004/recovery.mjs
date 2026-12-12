import {squarePose} from '../qr-corners.mjs';
import {qrReference,displayProjection} from '../compare-v002/geometry.mjs';
import {targetUrl} from '../compare-v002/tracker.mjs';

// The SDK's preview is cropped to the viewport. Reacquire on the full camera image,
// on the very same MediaStream. Never accept a pose solely because it was seen before.
export function recoveryReader(host,comparison,state,report) {
    const worker=new Worker(new URL('../compare-v003/vision-worker.js',import.meta.url));
    const video=document.createElement('video');
    video.playsInline=true;video.muted=true;video.autoplay=true;video.className='recovery-source';
    host.parentElement.append(video);
    const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d',{willReadFrequently:true});
    let stopped=false,ready=false,pending=null,handle=0,lastTime=-1,lastSample=-Infinity;
    function next(){
        if (!stopped) handle=video.requestVideoFrameCallback?video.requestVideoFrameCallback(sample):requestAnimationFrame(sample);
    }
    function sample(now) {
        if(stopped)return;
        const sw=video.videoWidth,sh=video.videoHeight,w=host.clientWidth,h=host.clientHeight;
        const fresh=now-(comparison.confirmed?.sampledAtMs??-Infinity)<100;
        if(ready && !pending && sw && sh && w && h && video.currentTime!==lastTime && now-lastSample>=(fresh?75:25)) {
            lastTime=video.currentTime;lastSample=now;
            const ratio=Math.min(1,960/Math.max(sw,sh)),width=Math.round(sw*ratio),height=Math.round(sh*ratio);
            if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;}
            const raw=state().intrinsics;
            let k;
            if(raw?.fx>0 && raw.fy>0 && Math.abs(raw.width/raw.height-sw/sh)<0.02){
                k={width,height,fx:raw.fx*width/raw.width,fy:raw.fy*height/raw.height,cx:raw.cx*width/raw.width,cy:raw.cy*height/raw.height};
            }else{
                const focal=height/(2*Math.tan(Math.PI/8));k={width,height,fx:focal,fy:focal,cx:width/2,cy:height/2};
            }
            const projection=displayProjection(k,null,null,w,h);
            ctx.drawImage(video,0,0,width,height);
            const img=ctx.getImageData(0,0,width,height);
            pending={k,w,h,projection,sampledAtMs:now,sdkFrame:state().sdkFrame};
            worker.postMessage({pixels:img.data.buffer,width,height,t:now},[img.data.buffer]);
        }
        next();
    }
    worker.onmessage=({data})=>{
        if(stopped)return;
        if(data.type==='ready'){ready=true;report('recovery-reader-ready',{engine:data.engine});return;}
        if(data.type==='error'){report('recovery-reader-error',{message:data.message});close();return;}
        const req=pending;pending=null;
        if(!req)return;
        const {k,w,h,projection,sampledAtMs,sdkFrame}=req,atMs=performance.now();
        const e={atMs,sampledAtMs,sdkFrame,decoder:'zxing-full-frame',viewPx:[w,h],projection,reason:data.reason??null};
        if(atMs-sampledAtMs>350 || host.clientWidth!==w || host.clientHeight!==h)e.reason='stale-frame';
        if(!e.reason){
            const scale=Math.max(w/k.width,h/k.height);
            e.cornersPx=data.corners.map(p=>[(p.x-k.width/2)*scale+w/2,(p.y-k.height/2)*scale+h/2]);
            e.referencePx=qrReference(e.cornersPx,comparison.side);
            const pose=squarePose(data.corners,k,comparison.side);
            if(pose)Object.assign(e,pose);else e.reason='pose-rejected';
        }
        comparison.corners(e);
    };
    worker.onerror=e=>{report('recovery-reader-error',{message:e.message});close();};
    worker.postMessage({type:'init',method:'zxing',url:targetUrl});
    function close(){
        if(stopped)return;stopped=true;
        if(video.cancelVideoFrameCallback)video.cancelVideoFrameCallback(handle);else cancelAnimationFrame(handle);
        worker.terminate();video.pause();video.srcObject=null;video.remove();pending=null;
    }
    return {connect(stream){
        if(stopped||video.srcObject===stream)return;
        video.srcObject=stream;
        video.play().then(()=>{if(!stopped)next();},e=>{if(!stopped){report('recovery-reader-error',{message:e.message});close();}});
    },close};
}
