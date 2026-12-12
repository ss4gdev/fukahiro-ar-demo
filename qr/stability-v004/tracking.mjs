import {createTracker as legacyTracker} from '../compare-v002/tracker.mjs';
import {Comparison,variants} from './comparison.mjs';
import {recoveryReader} from './recovery.mjs';

export function createTracker({method,host,log,side,signal,fail}){
    const record=(kind,data)=>log.input(kind,data);
    const comparison=new Comparison(side,method,(series,e)=>{
        if(!log.active)return;
        if(series==='updates'){
            const input=comparison.lanes.auto.input;
            log.update(e.position,e.rotation,e.projection,{source:input?.decoder??e.source,inputId:e.eventId,
                sampledAtMs:input?.sampledAtMs??input?.atMs,sdkFrame:input?.sdkFrame});
        }else{
            const {id,atMs,...details}=e;
            record(e.reason||e.autoReject?'rejected':'observation',{...details,observationId:id,observedAtMs:atMs,rawReason:e.reason??null,detectorEvent:e.kind??null,
                reason:e.reason??e.autoReject??null});
        }
    },()=>log.lost('target-no-longer-confirmed'));
    const legacy=legacyTracker(host,comparison,fail);
    let reader=null,lastStream=null;
    const media=navigator.mediaDevices, original=media.getUserMedia, descriptor=Object.getOwnPropertyDescriptor(media,'getUserMedia');
    let closed=false,disposal;
    async function observeCamera(constraints){
        record('getUserMedia-requested',{});
        const stream=await original.call(media,constraints);
        if(closed){for(const track of stream.getTracks())track.stop();throw new DOMException('終了','AbortError');}
        log.trial.device.camera=stream.getVideoTracks()[0]?.getSettings?.()??null;
        if(log.trial.device.camera) {
            const {width,height,frameRate,facingMode}=log.trial.device.camera;
            log.trial.device.camera={width,height,frameRate,facingMode};
        }
        log.trial.milestones.cameraStreamResolvedMs??=performance.now();
        lastStream=stream;
        record('getUserMedia-resolved',{});
        return stream;
    }
    return {
        async start(){
            Object.defineProperty(media,'getUserMedia',{value:observeCamera,configurable:true,writable:true});
            await legacy.start(signal);
            if(!closed && variants[method].recovery && lastStream){
                reader=recoveryReader(host,comparison,()=>legacy.state,record);
                reader.connect(lastStream);
            }
            log.trial.milestones.trackerReadyMs=performance.now();
            record('sdk-camera-ready',{});
        },
        reacquire(){
            const at=performance.now();
            comparison.confirmed=null;comparison.urlSeen=null;comparison.lastNative=-Infinity;comparison.revokedAt=at;
            comparison.hide('auto');
            record('manual-reacquire',{});
        },
        close(){
            if(disposal)return disposal;
            closed=true;reader?.close();
            // The legacy tracker restores our wrapper synchronously; then unwind it.
            disposal=legacy.close();
            if(media.getUserMedia===observeCamera) {
                if(descriptor)Object.defineProperty(media,'getUserMedia',descriptor);
                else delete media.getUserMedia;
            }
            return disposal;
        }
    };
}
