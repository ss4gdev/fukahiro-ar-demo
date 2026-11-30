export const study = 'alva-062-064';
export const packageBytes = 4800785;
export const sourceHash = 'ae3b710efaafc55aabde97dbd0202e79d94e1addbe70679db3ae53d012ca724d';
export const algorithms = {
  "v062": {
    "folder": "20261130-brush-alva-motion-v061",
    "mode": "spread",
    "label": "① 短い動きで実寸を推定",
    "scale": true,
    "plane": false
  },
  "v063": {
    "folder": "20261130-brush-alva-motion-v061",
    "mode": "spread",
    "label": "② 同じ木目で机面を検出",
    "scale": false,
    "plane": true
  },
  "v064": {
    "folder": "20261130-brush-alva-motion-v061",
    "mode": "spread",
    "label": "①＋② 実寸と机面を改善",
    "scale": true,
    "plane": true
  }
};
export const desks = {unspecified:'未指定',ordinary:'普通の木目',weak:'薄い木目',busy:'細かく不規則な模様',repetitive:'繰り返し模様',blank:'無地'};
export const loads = {unknown:'未指定',cold:'初回',warm:'読み込み済み'};
export const permissions = {unknown:'未指定',granted:'許可済み',prompt:'初回の許可操作あり'};
export function conditions(search) {
    const params = new URLSearchParams(search);
    const read = (key,choices,fallback) => Object.hasOwn(choices,params.get(key)) ? params.get(key) : fallback;
    return {desk:read('desk',desks,'unspecified'),load:read('load',loads,'unknown'),permission:read('permission',permissions,'unknown')};
}
export function trialLink(version,selected) {
    const params = new URLSearchParams(selected);
    params.set(version==='v041'?'grain':'improvement', algorithms[version].mode);
    params.set('review','1');
    return './'+version+'.html?'+params;
}
const keyPrefix = 'fukahiro-placement-062-064:';
const valid = x => Number.isFinite(x) && x>=0;
const metric = x => valid(x) ? x : null;
export function reading(log) {
    const tag = log?.appTrial;
    if (tag?.study!==study || !Object.hasOwn(algorithms,tag.algorithm) || tag.packageBytes!==packageBytes ||
        tag.sourceSha256!==sourceHash || log.version!==study+'-'+tag.algorithm || log.asset!=='Brush PLY' ||
        !Number.isFinite(Date.parse(log.id))) return null;
    const e=log.events||{}, m=log.manual||{};
    const expectedMode=algorithms[tag.algorithm].mode;
    if (tag.mode!==expectedMode || (log.grain && (expectedMode==='standard')!==(log.grain.mode==='standard'))) return null;
    const verified=log.modelDelivery?.verifiedSha256===sourceHash && log.modelDelivery?.packageBytes===packageBytes;
    const drawn=verified && valid(e.placeButtonEnabledMs) && valid(e.placedMs) && e.placedMs>=e.placeButtonEnabledMs &&
        valid(e.firstDishFrameMs) && e.firstDishFrameMs>=e.placedMs;
    const replaced=!!log.anchorEvents?.some(a=>a?.event==='manual-replace');
    const canMeasure=drawn && !replaced;
    return {study,algorithm:tag.algorithm,id:log.id,desk:log.desk,load:log.load,permission:tag.permission,
        ended:valid(log.endMs),reason:log.reason||'',verified,drawn,replaced,
        table:metric(e.tableMs),scale:metric(e.scaleMs),asset:metric(e.assetReadyMs),ready:metric(e.placeButtonEnabledMs),
        dish:metric(e.firstDishFrameMs),motionPermission:metric(e.motionPermissionCallEndMs),cameraStream:metric(e.cameraStreamMs),
        width:canMeasure&&m.widthCm>0?metric(m.widthCm):null,drift:canMeasure?metric(m.driftAt30Cm):null,
        interrupted:!!m.interrupted};
}
export function storeReading(row) {
    if (!row) return;
    try {localStorage.setItem(keyPrefix+row.algorithm+':'+row.id,JSON.stringify(row));} catch { /* Individual JSON can also be imported. */ }
}
export function readTrials() {
    const rows=[];
    try {
        for (const key of Object.keys(localStorage)) {
            if (!key.startsWith(keyPrefix)) continue;
            try {const row=JSON.parse(localStorage.getItem(key));if(row?.study===study && Object.hasOwn(algorithms,row.algorithm)) rows.push(row);} catch {}
        }
    } catch {}
    return rows;
}
export function evaluate(row) {
    if (!row.ended || !row.drawn || row.interrupted || row.replaced || !valid(row.ready) || row.ready>=2000) return 'fail';
    if ((valid(row.width)&&(row.width<23.75||row.width>26.25)) || (valid(row.drift)&&row.drift>3)) return 'fail';
    return valid(row.width)&&valid(row.drift) ? 'pass' : 'unmeasured';
}
