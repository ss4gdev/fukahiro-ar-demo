import * as pc from '../20261117-splatfacto-camera-color-v001/playcanvas.mjs';

const modelDir = new URL('../20261121-brush-quick-placement-v001/', import.meta.url);
export const originalURL = new URL('nabe-brush-manual-color-v001.compressed.ply', modelDir);
export const configURL = new URL('model-config.json', modelDir);
export const viewsURL = new URL('views.json', modelDir);
export const packageURL = new URL('./nabe-sh3.bin', import.meta.url);
export const sourceHash = 'ae3b710efaafc55aabde97dbd0202e79d94e1addbe70679db3ae53d012ca724d';
const sourceLength = 8805088;
const packageLength = 4800785;
const magic = [70,75,80,76,89,1,0,0];
const headerEnd = magic.length + 1791;
const sections = [
    {start:1791, count:562, stride:72},
    {start:42255, count:143653, stride:16},
    {start:2340703, count:143653, stride:45}
];

function checkActive(signal) {
    if (signal?.aborted) throw new DOMException('読み込みを中断しました。', 'AbortError');
}

export async function restoreModel(body, signal) {
    const reader = body.pipeThrough(new DecompressionStream('gzip')).getReader();
    const output = new Uint8Array(sourceLength);
    let prefix = 0, part = 0, column = 0, row = 0;
    try {
        for (;;) {
            checkActive(signal);
            const chunk = await reader.read();
            if (chunk.done) break;
            const bytes = chunk.value;
            let pos = 0;
            while (pos < bytes.length && prefix < magic.length) {
                if (bytes[pos++] !== magic[prefix++]) throw Error('鍋データの形式を確認できません。');
            }
            if (prefix < headerEnd && pos < bytes.length) {
                const n = Math.min(headerEnd - prefix, bytes.length - pos);
                output.set(bytes.subarray(pos, pos + n), prefix - magic.length);
                prefix += n;
                pos += n;
            }
            while (pos < bytes.length) {
                if (part === sections.length) throw Error('鍋データの長さが合いません。');
                const s = sections[part];
                const n = Math.min(bytes.length - pos, s.count - row);
                const limit = pos + n;
                let target = s.start + row * s.stride + column;
                // R−G arrives first, then G, then B−G. Restore in place as
                // the columns arrive without buffering another complete PLY.
                if (part === 2 && column >= 15 && column < 30) {
                    while (pos < limit) {
                        const green = bytes[pos++];
                        output[target] = green;
                        output[target - 15] += green;
                        target += s.stride;
                    }
                } else if (part === 2 && column >= 30) {
                    while (pos < limit) {
                        output[target] = bytes[pos++] + output[target - 15];
                        target += s.stride;
                    }
                } else {
                    while (pos < limit) {
                        output[target] = bytes[pos++];
                        target += s.stride;
                    }
                }
                row += n;
                if (row === s.count) {
                    row = 0;
                    if (++column === s.stride) { column = 0; part++; }
                }
            }
        }
        if (part !== sections.length) throw Error('鍋データの読み込みが途中で止まりました。');
    } catch (error) {
        try { await reader.cancel(error); } catch { /* Fetch may already be aborted. */ }
        throw error;
    } finally {
        reader.releaseLock();
    }
    checkActive(signal);
    const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', output));
    const hex = Array.from(hash, byte => byte.toString(16).padStart(2, '0')).join('');
    if (hex !== sourceHash) throw Error('復元した鍋データが元版と一致しません。もう一度読み込んでください。');
    checkActive(signal);
    return output;
}

export async function loadDish(app, variant, signal) {
    if (variant !== 'original' && variant !== 'packed') throw Error('鍋の版を指定してください。');
    const packed = variant === 'packed';
    if (packed && typeof DecompressionStream !== 'function') throw Error('このSafariでは4.80 MB版を展開できません。元版を選んでください。');
    const started = performance.now();
    const url = packed ? packageURL : originalURL;
    checkActive(signal);
    const received = await fetch(url, {signal});
    if (!received.ok || !received.body) throw Error('鍋を取得できませんでした。もう一度お試しください。');
    let contents = received;
    const timing = {variant, originalBytes:sourceLength};
    if (packed) {
        const bytes = await restoreModel(received.body, signal);
        const restoredAt = performance.now();
        timing.packageBytes = packageLength;
        timing.verifiedSha256 = sourceHash;
        timing.fetchAndRestoreMs = Math.round(restoredAt - started);
        const resource = performance.getEntriesByName(url.href)
            .filter(entry => entry.startTime >= started && entry.responseEnd > 0).at(-1);
        if (resource) {
            // Decompression overlaps the download. Only measure work still
            // outstanding after the last byte, including the integrity check.
            timing.responseCompleteMs = Math.round(resource.responseEnd - started);
            timing.restoreAfterLastByteMs = Math.max(0,Math.round(restoredAt - resource.responseEnd));
        }
        contents = new Response(new ReadableStream({start(controller) {
            controller.enqueue(bytes);
            controller.close();
        }}), {headers:{'Content-Length':String(sourceLength)}});
    }
    checkActive(signal);
    // Distinct asset keys prevent PlayCanvas from reusing the other variant.
    const assetUrl = packed ? new URL('./restored-nabe.ply', import.meta.url) : originalURL;
    const asset = new pc.Asset('とらふぐ鍋セット', 'gsplat', {url:assetUrl.href, contents});
    app.assets.add(asset);
    try {
        await new Promise((resolve, reject) => {
            const cleanup = () => {
                asset.off('load', loaded);
                asset.off('error', failed);
                signal?.removeEventListener('abort', aborted);
            };
            const loaded = () => { cleanup(); resolve(); };
            const failed = error => { cleanup(); reject(new Error(String(error))); };
            const aborted = () => { cleanup(); reject(new DOMException('読み込みを中断しました。', 'AbortError')); };
            asset.once('load', loaded);
            asset.once('error', failed);
            signal?.addEventListener('abort', aborted, {once:true});
            if (signal?.aborted) aborted();
            else app.assets.load(asset);
        });
        checkActive(signal);
        const data = asset.resource;
        if (data?.numSplats !== 143653 || (data.shBands ?? data.gsplatData?.shBands) !== 3) {
            throw Error('鍋の点数または色の情報が選定版と一致しません。');
        }
        timing.modelReadyMs = Math.round(performance.now() - started);
        return {asset, timing};
    } catch (error) {
        if (app.assets?.get(asset.id) === asset) { app.assets.remove(asset); asset.unload(); }
        throw error;
    }
}
