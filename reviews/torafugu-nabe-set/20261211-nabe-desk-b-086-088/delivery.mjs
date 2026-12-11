import * as pc from '../20261117-splatfacto-camera-color-v001/playcanvas.mjs';
import {configURL,packageURL,sourceHash} from '../20261207-nabe-startup-070-072/asset.mjs';
export {sourceHash};
const bytes=6117242;
let queued;

async function fetchAndVerify(signal, began) {
    const start = performance.now();
    const requestMs = Math.round(start - began);
    const checked = async (url, cache) => {
        const response = await fetch(url,{signal,cache});
        if (!response.ok) throw Error('鍋データを取得できませんでした。');
        return response;
    };
    const cold = new URL(location.href).searchParams.get('load') === 'cold';
    const [config, data] = await Promise.all([
        checked(configURL,'default').then(r=>r.json()),
        checked(packageURL,cold?'reload':'default').then(r=>r.arrayBuffer()),
    ]);
    const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', data));
    const hash = Array.from(digest,b=>b.toString(16).padStart(2,'0')).join('');
    if (config.sourceSHA256!==sourceHash || hash!==sourceHash || data.byteLength!==bytes)
        throw Error('鍋の寸法設定とPLYを照合できませんでした。');
    signal.throwIfAborted();
    return {data, hash, config, start, requestMs, verifiedMs:Math.round(performance.now()-began)};
}

export function beginDelivery(signal, began) {
    const job = {signal, promise:fetchAndVerify(signal,began)};
    queued = job;
    job.promise.catch(()=>{}); // The scene joins the same request after camera setup.
    signal.addEventListener('abort',()=>{if(queued===job)queued=null;},{once:true});
}
export function takeDelivery(signal) {
    const job=queued;
    queued=null;
    return job && !job.signal.aborted ? job.promise : fetchAndVerify(signal,performance.now());
}
export async function loadDish(app, signal, {data, hash, start, requestMs, verifiedMs}) {
    signal.throwIfAborted();

    const asset = new pc.Asset('color-color-18dec', 'gsplat', {url:packageURL.href, contents:new Response(data, {headers:{'Content-Length':String(bytes)}})});
    app.assets.add(asset);
    try {
        await new Promise((resolve,reject) => {
            const cleanup = () => {
                asset.off('load',loaded);
                asset.off('error',failed);
                signal?.removeEventListener('abort',abort);
            };
            const loaded = () => { cleanup(); resolve(); };
            const failed = e => { cleanup(); reject(Error(String(e))); };
            const abort = () => { cleanup(); reject(new DOMException('読み込みを終了しました。','AbortError')); };
            asset.once('load',loaded); asset.once('error',failed);
            signal?.addEventListener('abort',abort,{once:true});
            if (signal?.aborted) abort(); else app.assets.load(asset);
        });
        signal?.throwIfAborted();
        const resource=asset.resource;
        if (resource.numSplats !== 99793 || (resource.shBands ?? resource.gsplatData?.shBands) !== 3) throw Error('PLYの点数またはSHバンドが一致しません。');
        return {asset, timing:{variant:'color-color-18dec',packageBytes:bytes,originalBytes:bytes,verifiedSha256:hash,modelReadyMs:Math.round(performance.now()-start),requestMs,bytesVerifiedMs:verifiedMs}};
    } catch (error) {
        if (app.assets?.get(asset.id) === asset) { app.assets.remove(asset); asset.unload(); }
        throw error;
    }
}
