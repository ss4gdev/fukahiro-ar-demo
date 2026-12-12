// Limit the requested cache mode to the selected reference model. PlayCanvas and
// the original scene still verify the asset and apply the archived dish transform.
export function modelDelivery(trial) {
    const original=window.fetch;
    const suffix=trial.dish==='tessa'?'/tessa.glb':'/nabe-color-color-18dec.compressed.ply';
    let assetUrl=null,requestedAt=null;
    function fetchWithModelMode(input,init){
        const url=new URL(input instanceof Request?input.url:input,location.href);
        if(url.origin!==location.origin||!url.pathname.endsWith(suffix))return original.call(window,input,init);
        assetUrl=url.href; requestedAt=performance.now();
        return original.call(window,input,{...init,cache:trial.load.requested==='cold'?'no-store':'force-cache'});
    }
    window.fetch=fetchWithModelMode;
    return ()=>{
        if(window.fetch===fetchWithModelMode)window.fetch=original;
        if(!assetUrl)return;
        const entry=performance.getEntriesByName(assetUrl,'resource').filter(e=>e.startTime>=requestedAt-2).at(-1);
        if(!entry)return;
        trial.load.transferBytes=entry.transferSize; trial.load.encodedBytes=entry.encodedBodySize;
        trial.load.observed=entry.transferSize===0&&entry.encodedBodySize>0?'cache':entry.transferSize>=entry.encodedBodySize&&entry.encodedBodySize>0?'network':'unknown';
    };
}
