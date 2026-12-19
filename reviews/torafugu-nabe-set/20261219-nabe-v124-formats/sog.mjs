// v124-C's PlayCanvas SogBundleParser takes an ArrayBuffer directly. The URL
// selects the parser. All seven WebP textures come from the verified bundle.
export async function decode(pc, app, data, signal) {
    signal.throwIfAborted();
    const asset = new pc.Asset('color-color-18dec-sog-v3', 'gsplat', {
        url: new URL('./model.sog', import.meta.url).href,
        contents: data
    });
    const registry = app.assets;
    registry.add(asset);
    try {
        await new Promise((resolve, reject) => {
            const cleanup = () => {
                asset.off('load', loaded);
                asset.off('error', failed);
                signal.removeEventListener('abort', cancelled);
            };
            const loaded = () => { cleanup(); resolve(); };
            const failed = e => { cleanup(); reject(new Error('SOG v3: ' + e)); };
            const cancelled = () => { cleanup(); reject(signal.reason); };
            asset.once('load', loaded);
            asset.once('error', failed);
            signal.addEventListener('abort', cancelled, {once:true});
            try {
                if (signal.aborted) cancelled();
                else registry.load(asset);
            } catch (e) {
                failed(e);
            }
        });
        signal.throwIfAborted();
        const splat = asset.resource?.gsplatData;
        if (splat?.meta?.version !== 3 || splat.shBands !== 3 ||
            splat.numSplats !== 99793 || splat.meta.shN?.count !== 99793 ||
            asset.resource.centers?.length !== 99793 * 3) {
            throw new Error('SOG v3 の点数・SH・座標情報を確認できませんでした。');
        }
        asset.file.contents = null;
        return asset;
    } catch (error) {
        if (registry.get(asset.id) === asset) {
            registry.remove(asset);
            asset.unload();
        }
        throw error;
    }
}
