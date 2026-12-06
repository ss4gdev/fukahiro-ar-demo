export * from '../20261126-brush-alva-grain-tracks-v041/measurement.mjs';
import {beginTrial as begin} from '../20261126-brush-alva-grain-tracks-v041/measurement.mjs';
import {read,write,specs,schedule} from './study.mjs';

const slot=Number(new URLSearchParams(location.search).get('slot'));
let row, listening, fetchCalls=0, lastRender, startRender, renderGaps=[];
export function observeModelFetch() {
    const spec=specs[schedule[slot-1].variant];
    const target=new URL(spec.path,location.href);
    const nativeFetch=window.fetch.bind(window);
    window.fetch=(input,options)=>{
        const url=new URL(input instanceof Request?input.url:input,location.href);
        if (url.origin!==target.origin || url.pathname!==target.pathname) return nativeFetch(input,options);
        fetchCalls++;
        return nativeFetch(input,{...options,cache:schedule[slot-1].condition==='reload'?'reload':'default'});
    };
}
// Keep this batch separate from older, much larger sensor-history exports.
export function history(){return [];}
export function beginTrial(t,mode) {
    const plan=schedule[slot-1];
    begin(t,mode);
    row={...plan,id:t.log.id,placementVersion:t.log.version,status:'started',userAgent:navigator.userAgent};
    write(slot,row);
}
function delivery(t) {
    const path=new URL(specs[row.variant].path,location.href).pathname;
    const entry=performance.getEntriesByType('resource').filter(r=>
        r.startTime>=t.began && new URL(r.name).pathname===path && r.responseEnd>0).at(-1);
    return {fetchCalls,cacheRequest:schedule[slot-1].condition==='reload'?'reload':'default',
        requestStartMs:entry?Math.round(entry.startTime-t.began):null,
        responseEndMs:entry?Math.round(entry.responseEnd-t.began):null,
        resourceDurationMs:entry?Math.round(entry.duration):null,
        transferSize:entry?.transferSize??null,encodedBodySize:entry?.encodedBodySize??null,
        decodedBodySize:entry?.decodedBodySize??null,deliveryType:entry?.deliveryType||null,
        ...t.config?.modelDelivery};
}
function snapshot(t,status) {
    const old=read(slot);
    if (old?.id!==row.id || old.status==='done') return;
    Object.assign(row,{status,events:{...t.log.events},camera:t.log.camera,trackingBeforeReady:t.log.trackingFramesBeforeReady,
        cameraDelivery:t.log.cameraDelivery,delivery:delivery(t),reason:t.log.reason,endedMs:t.log.endMs??null,
        interrupted:!!t.log.anchorEvents?.some(x=>['manual-replace','camera-paused'].includes(x.event)),waitAtEnd:t.log.waitAtEnd});
    if (renderGaps.length) {
        const elapsed=renderGaps.reduce((s,x)=>s+x,0);
        row.renderSample={durationMs:Math.round(elapsed),frameIntervals:renderGaps.length,meanFps:Math.round(1000*renderGaps.length/elapsed*10)/10,
            longestGapMs:Math.round(Math.max(...renderGaps)),over100ms:renderGaps.filter(x=>x>100).length};
    }
    write(slot,row);
}
export function savePlacement(t) {
    if (t.savedPlacement || !t.scene?.app) return;
    t.savedPlacement=true;
    const app=t.scene.app;
    const observe=()=>{
        const now=performance.now();
        if (document.hidden || t.suspended) {lastRender=null;return;}
        if (startRender==null) startRender=now;
        if (now-startRender>5000) {listening?.();return;}
        if (lastRender!=null && now>lastRender) renderGaps.push(now-lastRender);
        lastRender=now;
    };
    app.on('postrender',observe);
    listening=()=>{app.off('postrender',observe);listening=null;};
    snapshot(t,'placed');
}
export function finish(t,message) {
    listening?.();
    t.log.reason=message||'終了';
    t.log.endMs=Math.round(performance.now()-t.began);
    snapshot(t,'done');
    window.dispatchEvent(new Event('study-ended'));
}
export function updateRecord(){} // The result form saves physical measurements directly to this batch.

