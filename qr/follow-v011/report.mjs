import {transfers} from './transfer.mjs';
import {cadence} from './cadence.mjs';
const valid=Number.isFinite;
const round=n=>valid(n)?Math.round(n*1000)/1000:null;
const elapsed=(a,b)=>valid(a)&&valid(b)&&b>=a?round(b-a):null;
function shiftScore(list){
    if(!list)return null;
    let first=-Infinity,latest=-Infinity,sum=0,max=0;
    for(const e of list){
        if(e.atMs-latest>=1000||e.atMs-first>=5000){first=e.atMs;sum=0;}
        latest=e.atMs;sum+=e.value;max=Math.max(sum,max);
    }
    return max;
}
function pageMetrics(t){
    const {raw,trialInPage}=t.performance;
    const byInteraction=new Map();
    for(const e of raw.eventTiming??[])byInteraction.set(e.interactionId,Math.max(e.durationMs,byInteraction.get(e.interactionId)??0));
    const candidates=Array.from(byInteraction.values()).sort((a,b)=>b-a);
    const buttonEvents=raw.eventTiming?.filter(e=>e.button&&e.kind==='click')??null;
    const buttonPaintProxyMs=raw.buttonPaintProxies.map(e=>({id:e.id,atMs:e.eventMs,ms:elapsed(e.eventMs,e.nextPaintProxyMs)}));
    return {lcpMs:raw.lcpMs,cls:shiftScore(raw.layoutShifts),inpMs:null,
        observedInteractionCandidateMs:candidates[Math.floor(candidates.length/50)]??null,observedInteractionCount:raw.eventTiming?byInteraction.size:null,
        fieldStatus:'not-field-data',scope:trialInPage===1?'observed until end of AR trial':'trial only, continuing page',
        note:'No final page INP. Event Timing at 16 ms threshold, next double-rAF as a separate proxy. No events is not a zero response time.',
        buttonEvents,buttonPaintProxyMs,slowestObservedButtonMs:buttonEvents?.length?Math.max(...buttonEvents.map(e=>e.durationMs)):null,
        firstContentfulPaintMs:raw.fcpMs,setupPaintProxyMs:raw.setupPaintProxyMs};
}
function timings(t,resources){
    const ts=t.performance.timings,ms=t.milestones;
    const first=ms.firstDishDrawnMs,ready=ms.modelReadyMs;
    const camera=t.inputs.find(e=>e.kind==='camera-frame')?.cameraFrame;
    const asset=resources.rows.find(e=>e.owner==='model');
    const proxy=ts.gumResolvedMs;
    const detection=t.inputs.find(e=>e.kind==='detected');
    const pairs=[];
    // Link each detected interval to its own draw. Do not cross a loss or a new detection.
    let interval=null,index=0;
    const edges=t.inputs.filter(e=>['detected','redetected','lost'].includes(e.kind));
    for(const draw of t.marks.filter(m=>m.kind==='dish-rendered')){
        while(index<edges.length&&edges[index].atMs<=draw.atMs){
            const edge=edges[index++];
            if(edge.kind==='lost'){interval=null;continue;}
            interval={kind:edge.kind,atMs:edge.atMs,afterModelReady:valid(ready)?edge.atMs>=ready:null,
                drawnMs:null,delayMs:null,afterReadyDelayMs:null};
            pairs.push(interval);
        }
        if(!interval||interval.drawnMs!=null)continue;
        interval.drawnMs=draw.atMs;
        interval.delayMs=elapsed(interval.atMs,draw.atMs);
        if(interval.afterModelReady)interval.afterReadyDelayMs=interval.delayMs;
    }
    for(const edge of edges.slice(index))if(edge.kind!=='lost')pairs.push({kind:edge.kind,atMs:edge.atMs,
        afterModelReady:valid(ready)?edge.atMs>=ready:null,drawnMs:null,delayMs:null,afterReadyDelayMs:null});
    return {requested:t.load.requested,observed:asset?.source??null,
        navigationToDishMs:t.performance.trialInPage===1?elapsed(0,first):null,
        openToDishMs:elapsed(t.startedMs,first),openToMediaRequestMs:elapsed(t.startedMs,ts.gumRequestMs),
        mediaRequestToStreamMs:elapsed(ts.gumRequestMs,proxy),nativePermissionTapToVideoMs:null,
        firstVideoCallbackMs:camera?.atMs??null,streamToVideoCallbackMs:elapsed(proxy,camera?.atMs),
        streamToCameraRenderMs:elapsed(proxy,ts.cameraRenderMs),streamToDishMs:elapsed(proxy,first),
        firstDetectionMs:detection?.atMs??null,firstDetectionToDishAfterReadyMs:pairs[0]?.afterReadyDelayMs??null,
        detectionIntervals:pairs,model:{
            fetchToResponseEndMs:elapsed(asset?.atMs,asset?.endMs),
            responseEndToAssetAddedMs:elapsed(asset?.endMs,ts.assetAddedMs),
            playCanvasAssetLoadMs:elapsed(ts.assetAddedMs,ts.assetLoadedMs),
            assetToReadyMs:elapsed(ts.assetLoadedMs,ready),postDownloadToReadyMs:elapsed(asset?.endMs,ready),
            startToReadyMs:elapsed(ts.modelStartMs,ready),readyToFirstDishMs:elapsed(ready,first),
            decodeOnlyMs:null,explanation:'Body assembly and SHA check precede asset add. Asset load includes parsing and engine preparation. Isolated decoder and GPU completion are not exposed.'
        }};
}
function recovery(t,summary){
    return ['front','oblique'].map(key=>{
        const item=summary[key],manual=item.fromManual.map(m=>({
            tapMs:m.atMs,drawnMs:m.manualRecovery?.drawAtMs??null,elapsedMs:m.manualRecovery?.delayMs??null,
            evidence:m.evidence,repeatLossAtMs:m.hiddenAgainMs,newImage:m.newImage}));
        return {slot:key,view:item.view,action:item.action,cueMs:item.cueAtMs,
            cueToDrawProxyMs:item.fromCue?.delayMs??null,manual,
            actualFrameToDishMs:null,status:'requires ground-truth video',stabilityLimitMs:1000,lightnessLimitMs:500,idealMs:300};
    });
}
export function evaluate(t,summary){
    const perf=t.performance;
    if(!perf||perf.derived)return perf?.derived;
    const raw=perf.raw,resources=transfers(t);
    const health={observedUntilMs:raw.observedUntilMs,termination:raw.shutdown,
        forcedExitConfirmed:null,unfinishedCheckpoint:t.status==='interrupted',
        webglLosses:perf.environment.canvasPx||raw.contexts.length?raw.contexts.filter(e=>e.kind==='webglcontextlost'):null,
        jsHeapSamplePeakBytes:raw.heapSamples?.length?Math.max(...raw.heapSamples.map(e=>e.jsHeapBytes)):null,
        processMemoryBytes:null,mainThreadLongTasks:raw.longTasks?.length??null};
    return perf.derived={resources,loading:timings(t,resources),frames:cadence(t),page:pageMetrics(t),
        returns:recovery(t,summary),health,limits:{
            null:'unknown, unsupported, not reached or ineligible. Check raw.supported, raw.errors, events and status.',
            camera:'getUserMedia fulfillment and XR render are proxies. Native permission tap and physical display require time-coded video.',
            transfer:'A zero requires cache evidence. Partial totals and retries keep the observed subtotal only.',
            clock:'Document performance timeline in milliseconds. Trigger cue, manual tap and the true restored image have separate clocks.',
            memory:'Sampled JS heap only if exposed. No process, GPU or worker memory inference.',
            exit:'Use a saved checkpoint and system diagnostics. Neither missing events nor a clean pagehide prove the browser did not crash.'
        }};
}
export function evaluateSafely(t,summary){
    try{return evaluate(t,summary);}
    catch(error){
        if(t.performance)t.performance.analysisError=String(error.message||error).slice(0,240);
        return null;
    }
}
