// transferSize is a browser estimate. encodedBodySize describes the entity even on cache hits.
// Component and file-format totals are alternative cuts of the same requests.
const finite=Number.isFinite;
const sum=(rows,key)=>rows.reduce((n,r)=>n+(r[key]??0),0);
export function tag(e){
    const name=e.name.toLowerCase();
    const model=/\.(ply|glb|gltf|splat)$/.test(name);
    const owner=model?'model':/\/(vendor\/xr|image-targets)\//.test(name)?'eighthWall':
        /\/(engine|playcanvas)\.m?js$/.test(name)?'playCanvas':'other';
    const type=model?'model':/\.m?js$/.test(name)?'javascript':name.endsWith('.wasm')?'wasm':
        /\.(jpe?g|png|gif|avif|webp|svg|ico)$/.test(name)?'images':'other';
    const valid=finite(e.transfer)&&e.transfer>=0&&e.endMs>0;
    const hit=valid&&e.transfer===0&&(e.encoded>0||e.decoded>0||e.delivery==='cache');
    const net=valid&&e.transfer>0;
    const transfer=hit?0:net?e.transfer:null;
    const revalidated=net&&e.transfer===300&&e.encoded>0;
    const body=hit||revalidated?0:net&&finite(e.encoded)&&e.encoded>=0&&e.encoded<=e.transfer?e.encoded:null;
    return {...e,owner,type,transfer,body,clockInverted:e.endMs<e.atMs,source:hit?'cache':revalidated?'revalidated':net?'network':'unknown'};
}
function total(rows,partial=false){
    const unknownCount=rows.filter(e=>e.transfer==null).length;
    const observedBytes=sum(rows,'transfer');
    return {requests:rows.length,unknownCount,observedBytes,
        transferBytes:partial||unknownCount||!rows.length?null:observedBytes,
        responseBodyBytes:partial||!rows.length||rows.some(e=>e.body==null)?null:sum(rows,'body'),
        cached:rows.filter(r=>r.source==='cache').length};
}
function section(rows,from,to,reasons){
    if(!finite(from)||!finite(to)||to<from)return {status:'not-reached',transferBytes:null};
    const started=rows.filter(e=>e.atMs>=from&&e.atMs<to);
    const complete=started.filter(e=>e.endMs>0&&e.endMs<=to);
    const problems=[...reasons];
    if(!complete.length)problems.push('no-observed-requests');
    if(started.length!==complete.length)problems.push('in-flight-at-cutoff');
    if(complete.some(e=>e.transfer==null))problems.push('size-unavailable');
    const group=(key,names)=>Object.fromEntries(names.map(n=>[n,total(complete.filter(e=>e[key]===n))]));
    return {fromMs:from,toMs:to,status:problems.length?'partial':'observed',reasons:problems,
        ...total(complete,problems.length>0),
        components:group('owner',['model','eighthWall','playCanvas','other']),
        formats:group('type',['model','javascript','wasm','images','other'])};
}
export function transfers(t){
    const {raw,windowStartMs:start,trialInPage}=t.performance;
    const first=trialInPage===1,doc=raw.requests??[],worker=raw.worker;
    const offset=worker?.origin-t.timeOriginUnixMs;
    const extra=finite(offset)?worker.requests.map(e=>({...e,atMs:e.atMs+offset,endMs:e.endMs+offset})):[];
    const rows=[...doc,...extra].map(tag).sort((a,b)=>a.atMs-b.atMs);
    const reasons=[];
    if(raw.overflow!==false)reasons.push('buffer-unknown-or-full');
    if(first&&!doc.some(e=>e.initiator==='navigation'))reasons.push('navigation-missing');
    if(!first)reasons.push('same-page-retry-increment-only');
    const common=[...reasons];
    if(!extra.some(r=>r.name.endsWith('.wasm')))common.push('worker-unobserved');
    if(!rows.some(e=>e.owner==='model'))common.push('model-unobserved');
    if(!rows.some(e=>e.owner==='eighthWall')||!rows.some(e=>e.owner==='playCanvas'))common.push('engine-not-seen');
    if(t.status==='interrupted'||t.status==='error'||t.milestones.firstDishDrawnMs==null)common.push('unfinished-or-no-draw');
    const firstDish=section(rows,start,t.milestones.firstDishDrawnMs,common);
    const full=section(rows,start,t.endedMs,common);
    const page=first?section(rows,0,t.startedMs,reasons):{status:'same-page',transferBytes:null};
    return {scope:'HTTP(S) Resource Timing and QR worker. Header estimates included. No raw packet counts.',
        rows,initial:page,toFirstDish:firstDish,wholeTrial:full};
}
