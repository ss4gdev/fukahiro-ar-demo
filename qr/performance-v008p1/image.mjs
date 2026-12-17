import {Quat,Vec3} from '../../reviews/torafugu-nabe-set/20261117-splatfacto-camera-color-v001/playcanvas.mjs';
import {displayProjection} from '../compare-v002/geometry.mjs';
import {createRecovery} from './recovery.mjs';
import {CameraMap} from './camera-map.mjs';
const targetConfig=new URL('../compare-v003/marker.json',import.meta.url);
const binary=new URL('../compare-v003/vendor/xr/xr.js',import.meta.url);
let loading;
function loadXR() {
    if (window.XR8) return Promise.resolve(window.XR8);
    if (!loading) loading=new Promise((resolve,reject)=>{
        const script=document.createElement('script');
        function finish(error) {
            clearTimeout(timer);window.removeEventListener('xrloaded',loaded);
            if (error) {script.remove();reject(error);} else resolve(window.XR8);
        }
        const loaded=()=>finish();
        const timer=setTimeout(()=>finish(Error('8th Wallの読み込みがタイムアウトしました。')),60000);
        window.addEventListener('xrloaded',loaded,{once:true});
        script.src=binary.href;script.async=true;script.dataset.preloadChunks='slam';
        script.onerror=()=>finish(Error('8th Wallを読み込めません。'));document.head.append(script);
    }).catch(e=>{loading=null;throw e;});
    return loading;
}
export function createTracker({method,host,log,side,signal,fail}) {
    const canvas=document.createElement('canvas');canvas.className='xr-feed';host.append(canvas);
    const recovery=createRecovery(method,log,side,fail);
    function resize() {
        const ratio=Math.min(window.devicePixelRatio||1,1.5);
        const w=Math.max(1,Math.round(host.clientWidth*ratio)),h=Math.max(1,Math.round(host.clientHeight*ratio));
        if(canvas.width!==w) canvas.width=w;
        if(canvas.height!==h) canvas.height=h;
    }
    const observer=new ResizeObserver(resize);observer.observe(host);resize();
    let xr, calibration, running=false, pending=null, ready, camera=null, videoTime;
    const cameraMap=new CameraMap();
    let video=null,frameHandle=null,presented=null,currentProjection=null,alignment=null,alignmentError=false,stream=0;
    function observeVideo(element){
        if(!element?.requestVideoFrameCallback||video===element)return;
        if(frameHandle!==null)video?.cancelVideoFrameCallback?.(frameHandle);
        video=element;presented=null;stream++;
        const seen=(now,metadata)=>{
            if(signal.aborted||video!==element)return;
            const presentationMs=Number.isFinite(metadata.presentationTime)?metadata.presentationTime:null;
            presented={stream,videoWidth:element.videoWidth,videoHeight:element.videoHeight,id:metadata.presentedFrames,atMs:Math.min(now,presentationMs??now),presentationMs,mediaTime:metadata.mediaTime};
            log.input('camera-frame',{cameraFrame:presented});
            if(cameraMap.turns!==null&&currentProjection&&cameraMap.geometry===cameraMap.geometryOf(canvas,element)&&recovery.needsCurrentFrame()){
                try{recovery.sample(canvas,currentProjection,metadata.mediaTime,presented,{video:element,turns:cameraMap.turns});}
                catch(error){
                    alignmentError=true;cameraMap.turns=null;
                    log.input('camera-alignment',{reason:'direct-video-unavailable',message:String(error.message??error)});
                }
            }
            frameHandle=element.requestVideoFrameCallback(seen);
        };
        frameHandle=video.requestVideoFrameCallback(seen);
    }
    const started=new Promise(resolve=>{ready=resolve;});
    function convert(target, reality) {
        const {scaledWidth,scaledHeight,scale}=target;
        const units=scaledWidth*scale*calibration.blackWidthFraction;
        const w=host.clientWidth,h=host.clientHeight;
        const k=displayProjection(null,{width:w,height:h},reality.intrinsics,w,h);
        const meta={source:target.source,targetName:target.name,scale,scaledWidth,scaledHeight};
        if (!k || !(units>0) || !target.rotation || !target.position) {log.reject('image-geometry-or-projection',meta);return;}
        const q=new Quat().copy(target.rotation);
        const inv=new Quat().copy(reality.rotation || {x:0,y:0,z:0,w:1}).invert();
        const [u,v]=calibration.centerUV;
        const offset=q.transformVector(new Vec3((u-.5)*scaledWidth*scale,(.5-v)*scaledHeight*scale,0));
        const relative=new Vec3().copy(target.position).add(offset).sub(reality.position || Vec3.ZERO);
        const p=inv.transformVector(relative).mulScalar(side/units), qr=new Quat().mul2(inv,q).normalize();
        recovery.nativePose([p.x,p.y,p.z],[qr.x,qr.y,qr.z,qr.w],k,meta);
    }
    function event(name,{detail}) {
        if (signal.aborted || detail?.name!==calibration.target.name) return;
        const data={source:name,targetName:detail.name};log.input('image-event',data);
        if (name==='reality.imagelost') {pending=null;recovery.loss(data);return;}
        pending={...detail,source:name};
    }
    function size({canvasWidth,canvasHeight},initial=false) {
        const params={cam:{pixelRectWidth:canvasWidth,pixelRectHeight:canvasHeight,nearClipPlane:.003,farClipPlane:15}};
        if (initial) Object.assign(params,{origin:{x:0,y:0,z:0},facing:{x:0,y:0,z:0,w:1}});
        xr.XrController.updateCameraProjectionMatrix(params);
    }
    return {
        async start() {
            [xr,calibration]=await Promise.all([loadXR(),fetch(targetConfig,{signal}).then(r=>r.json())]);
            signal.throwIfAborted();
            await xr.loadChunk('slam');signal.throwIfAborted();
            const target={...calibration.target,imagePath:new URL(calibration.target.imagePath,targetConfig).href};
            xr.XrController.configure({disableWorldTracking:true,imageTargetData:[target]});
            const pipeline={name:'fukahiro-printed-qr',onStart(args){size(args,true);ready();},onAttach:args=>observeVideo(args.video),
                onCanvasSizeChange:args=>size(args),onUpdate({processCpuResult,frameStartResult}) {
                    if (signal.aborted) return;
                    videoTime=frameStartResult?.videoTime;
                    camera=processCpuResult?.reality || camera;
                    if (pending && camera?.intrinsics) {convert(pending,camera);pending=null;}
                },
                onRender(){
                    if(signal.aborted||!camera?.intrinsics)return;
                    const w=host.clientWidth,h=host.clientHeight;
                    const k=displayProjection(null,{width:w,height:h},camera.intrinsics,w,h);
                    if(presented)log.trial.performance.timings.cameraRenderMs??=performance.now();
                    // Sample the oriented camera background after its XR draw. The dish is on a separate canvas.
                    currentProjection=k;
                    if(presented&&!alignmentError){
                        try{cameraMap.check(canvas,video);}
                        catch(error){
                            alignmentError=true;cameraMap.turns=null;
                            log.input('camera-alignment',{reason:'alignment-read-unavailable',message:String(error.message??error)});
                        }
                        if(cameraMap.turns!==alignment){
                            alignment=cameraMap.turns;
                            log.input('camera-alignment',{quarterTurns:alignment,geometry:cameraMap.geometry,
                                source:alignment===null?'xr-camera-background':'aligned-camera-video'});
                        }
                    }
                    recovery.expire(performance.now());
                    if(cameraMap.turns===null||!recovery.needsCurrentFrame()||!presented)
                        recovery.sample(canvas,k,videoTime,presented);
                },
                listeners:['reality.imagefound','reality.imageupdated','reality.imagelost'].map(name=>({event:name,process:e=>event(name,e)})),
                onException:e=>{if (!signal.aborted) fail(e);},
                onCameraStatusChange:({status})=>{if (status==='failed'&&!signal.aborted) fail(Error('8th Wallのカメラを開けません。'));}
            };
            xr.addCameraPipelineModules([xr.GlTextureRenderer.pipelineModule(),xr.XrController.pipelineModule(),pipeline]);
            running=true;
            const opts={canvas,allowedDevices:xr.XrConfig.device().ANY, cameraConfig:{direction:xr.XrConfig.camera().BACK}};
            await xr.run(opts);await started;signal.throwIfAborted();
            log.trial.engine={name:'8th Wall Image Targets',version:'engine-binary 1.0.0',target:target.name,
                worldTracking:false,markerSHA256:calibration.markerSHA256,blackWidthFraction:calibration.blackWidthFraction,centerUV:calibration.centerUV,
                recovery:{variant:method,reader:method==='base'?'v006-C':'v008',decoder:'zxing-wasm 3.1.9',cameraSource:'XR background / crop-verified camera video',projection:'XR intrinsics'}};
        },
        close() {
            if(frameHandle!==null)video?.cancelVideoFrameCallback?.(frameHandle);
            video=null;presented=null;frameHandle=null;
            observer.disconnect();recovery.close();ready();pending=null;
            if (running) {try {xr.stop();} finally {xr.clearCameraPipelineModules();running=false;}}
            canvas.remove();
        }
    };
}
