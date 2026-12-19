import * as pc from '../20261117-splatfacto-camera-color-v001/playcanvas.mjs';
import {loadDish as loadCompressedPly} from '../20261211-nabe-desk-b-086-088/delivery.mjs';
import {configURL, sourceHash} from '../20261207-nabe-startup-070-072/asset.mjs';
import {format, packageURL, spec} from './formats.mjs';

let queued;
const clock = () => performance.now();
const ms = n => Math.round(n * 10) / 10;
export const memory = () => performance.memory?.usedJSHeapSize ?? null;
export function initial() {
    return {format, ...spec, file:packageURL.pathname.split('/').pop(), verifiedSha256:null,
        requestMs:null, downloadMs:null, verifyMs:null, decoderImportMs:null,
        decodeAndPrepareMs:null, decodeIncludingImportMs:null, modelReadyMs:null,
        cache:'unknown', httpTransferBytes:null, httpEncodedBodyBytes:null, error:null};
}
function errorAt(out,stage,e) {
    if(e.name!=='AbortError')out.error={stage,message:String(e.message||e)};
    throw e;
}
async function fetchAndVerify(signal,began,out) {
    const start=clock();
    out.requestMs=ms(start-began);
    const cold=new URL(location.href).searchParams.get('load')==='cold';
    out.cacheMode=cold?'reload':'default';
    const checked=async(url,cache)=>{
        const response=await fetch(url,{signal,cache});
        if(!response.ok)throw Error(url.pathname.split('/').pop()+' の取得失敗 (HTTP '+response.status+')');
        return response;
    };
    let stage='fetch';
    try {
        const [config,data]=await Promise.all([
            checked(configURL,'default').then(r=>r.json()),
            (async()=>{
                const at=clock();
                const response=await checked(packageURL,out.cacheMode);
                const buffer=await response.arrayBuffer();
                out.downloadMs=ms(clock()-at);
                out.receivedBytes=buffer.byteLength;
                const entry=performance.getEntriesByName(packageURL.href).filter(e=>e.startTime>=at-1).at(-1);
                if(entry){
                    out.httpTransferBytes=entry.transferSize??null;
                    out.httpEncodedBodyBytes=entry.encodedBodySize??null;
                    out.resourceDurationMs=ms(entry.duration);
                    out.responseBodyMs=entry.responseStart>0 ? ms(entry.responseEnd-entry.responseStart) : null;
                    out.deliveryType=entry.deliveryType||null;
                    out.cache=entry.deliveryType==='cache'||(entry.transferSize===0&&entry.decodedBodySize>0)
                        ?'cache':entry.transferSize>0?(entry.transferSize===300&&entry.encodedBodySize>0?'revalidated':'network'):'unknown';
                }
                return buffer;
            })()
        ]);
        stage='verify';
        const hashStart=clock();
        const digest=new Uint8Array(await crypto.subtle.digest('SHA-256',data));
        const hash=Array.from(digest,b=>b.toString(16).padStart(2,'0')).join('');
        out.verifyMs=ms(clock()-hashStart);
        if(config.sourceSHA256!==sourceHash||config.splats!==99793||config.shDegree!==3||
            hash!==spec.sha256||data.byteLength!==spec.bytes)throw Error('鍋の寸法設定または '+spec.label+' の容量・SHA-256が不一致です。');
        signal.throwIfAborted();
        out.verifiedSha256=hash;
        return {data,hash,config,start,requestMs:out.requestMs,verifiedMs:ms(clock()-began),out};
    } catch(e) {errorAt(out,stage,e);}
}

let measurements=new Map();
export function attach(began,out){
    measurements.set(began,out);
    return ()=>measurements.delete(began);
}
export function beginDelivery(signal,began) {
    const job={signal,promise:fetchAndVerify(signal,began,measurements.get(began)??initial())};
    queued=job;
    job.promise.catch(()=>{});
    signal.addEventListener('abort',()=>{if(queued===job)queued=null;},{once:true});
}
export function takeDelivery(signal) {
    const job=queued;
    queued=null;
    return job&&!job.signal.aborted?job.promise:fetchAndVerify(signal,clock(),initial());
}

export async function loadDish(app,signal,prepared) {
    const {data,hash,start,requestMs,verifiedMs,out}=prepared;
    const began=clock();
    let asset,stage='decoder';
    try {
        signal.throwIfAborted();
        const module=format==='spz'?await import('./spz.mjs'):format==='sog'?await import('./sog.mjs'):null;
        const decode=clock();
        out.decoderImportMs=module?ms(decode-began):0;
        stage='decode';
        asset=module?await module.decode(pc,app,data,signal):(await loadCompressedPly(app,signal,prepared)).asset;
        signal.throwIfAborted();
        const ready=clock(), res=asset.resource;
        out.points=res.numSplats;
        out.shDegree=res.shBands??res.gsplatData?.shBands;
        if(out.points!==99793||out.shDegree!==3)throw Error('点数またはSH次数が一致しません。');
        out.decodeAndPrepareMs=ms(ready-decode);
        out.decodeIncludingImportMs=ms(ready-began);
        out.modelReadyMs=ms(ready-start);
        out.usedJSHeapBytesAtReady=memory();
        return {asset,timing:{...out,variant:'color-color-18dec',packageBytes:spec.bytes,originalBytes:6117242,
            verifiedSha256:hash,requestMs,bytesVerifiedMs:verifiedMs}};
    } catch(e) {
        if(asset&&app.assets?.get(asset.id)===asset){app.assets.remove(asset);asset.unload();}
        errorAt(out,stage,e);
    }
}
