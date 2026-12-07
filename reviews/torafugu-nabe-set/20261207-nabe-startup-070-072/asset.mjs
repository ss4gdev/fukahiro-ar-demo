import * as pc from '../20261117-splatfacto-camera-color-v001/playcanvas.mjs';

export const configURL = new URL('../20261207-nabe-colmap-18dec-compare-v064/model.json', import.meta.url);
export const packageURL = new URL('../20261207-nabe-colmap-18dec-compare-v064/nabe-color-color-18dec.compressed.ply', import.meta.url);
export const sourceHash = 'b71245ab113f990b14effc9d569e983d2861bc9ac207e2a89d55a5c46337ecd9';
const bytes = 6117242;

export async function loadDish(app, _variant, signal) {
    const start = performance.now();
    const response = await fetch(packageURL, {signal,cache:new URLSearchParams(location.search).get('load')==='cold'?'reload':'default'});
    if (!response.ok) throw Error('鍋のPLYを取得できませんでした。');
    const data = await response.arrayBuffer();
    const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', data));
    const hash = Array.from(digest, b => b.toString(16).padStart(2, '0')).join('');
    if (data.byteLength !== bytes || hash !== sourceHash) throw Error('指定した鍋のPLYと一致しません。');
    signal?.throwIfAborted();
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
        return {asset, timing:{variant:'color-color-18dec',packageBytes:bytes,originalBytes:bytes,verifiedSha256:hash,modelReadyMs:Math.round(performance.now()-start)}};
    } catch (error) {
        if (app.assets?.get(asset.id) === asset) { app.assets.remove(asset); asset.unload(); }
        throw error;
    }
}
