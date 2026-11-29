import {history as trialHistory} from '../20261126-brush-alva-grain-tracks-v041/measurement.mjs';

const versions=['v057','v060','v061'];
const desk=document.querySelector('#desk'), load=document.querySelector('#load');
const table=document.querySelector('#results tbody');
const note=document.querySelector('#history-note');
const compactKey='fukahiro-v057-v060-v061-comparison-v1';
const records=new Map();
const valid=(v,min=0)=>Number.isFinite(v)&&v>=min;
const key=row=>row.version+'/'+row.id;

function measure(row){
    if(!row || !versions.includes(row.version) || row.asset!=='Brush PLY' ||
        row.improvement!=='spread' || !valid(row.endMs) || typeof row.id!=='string' ||
        !Number.isFinite(Date.parse(row.id)))return null;
    const e=row.events||{}, m=row.manual||{}, placed=valid(e.placeButtonEnabledMs)&&
        valid(e.placedMs,e.placeButtonEnabledMs)&&valid(e.firstDishFrameMs,e.placedMs);
    const replaced=Array.isArray(row.anchorEvents)&&row.anchorEvents.some(event=>event?.event==='manual-replace');
    return {id:row.id,version:row.version,desk:row.desk,load:row.load,table:e.tableMs??null,scale:e.scaleMs??null,
        ready:e.placeButtonEnabledMs??null,tappedPlacement:e.placedMs??null,placed,width:placed&&!replaced&&valid(m.widthCm,.001)?m.widthCm:null,
        drift:placed&&!replaced&&valid(m.driftAt30Cm)?m.driftAt30Cm:null,
        wood:row.grainHold?.firstWoodMs??null,retention:row.grain?.retentionPercent??null,lostMs:row.grain?.lostMs??null,
        multiview:row.surfaceSamples?.firstMultiViewMs??null,
        surfaceLosses:valid(row.surfaceSamples?.firstMultiViewMs)?(row.surfaceSamples.multiviewLosses??0):null,
        drops:valid(e.placeButtonEnabledMs)?row.grainHold?.dropsBeforeFirstTap??null:null,
        reconnect:row.cameraDelivery?.autoReconnects??null};
}
function merge(next){
    if(!next)return;
    const old=records.get(key(next));
    const current={...next,width:next.width??old?.width??null,drift:next.drift??old?.drift??null};
    records.set(key(next),current);
}
function selection(){
    for(const picker of [desk,load]){
        const value=new URL(location.href).searchParams.get(picker.id);
        if([...picker.options].some(option=>option.value===value))picker.value=value;
    }
}
function range(values,format){
    if(!values.length)return '未測定';
    const min=Math.min(...values),max=Math.max(...values);
    return (min===max?format(min):format(min)+'〜'+format(max))+'（'+values.length+'回）';
}
function values(rows,name){return rows.map(row=>row[name]).filter(v=>valid(v));}
const seconds=ms=>(ms/1000).toFixed(3);
const cm=value=>Number(value.toFixed(2)).toString();
function worstOfTen(rows){
    const reached=values(rows,'ready');
    const missing=rows.length-reached.length;
    if(missing)return '未到達 '+missing+' / '+rows.length+'回';
    if(rows.length<10)return '測定中 '+rows.length+' / 10回';
    return seconds(Math.max(...reached))+'秒';
}
const metrics=[
    ['attempts','終了した試行',rows=>rows.length+'回'],
    ['placed','配置・描画',rows=>rows.filter(r=>r.placed).length+' / '+rows.length+'回'],
    ['worst','10回の最遅（配置可能まで）',worstOfTen],
    ['speed','2秒未満で配置可能',rows=>rows.filter(r=>valid(r.ready)&&r.ready<2000).length+' / '+rows.length+'回'],
    ['wood','初めて同じ木目を追えた時点（秒）',rows=>range(values(rows,'wood'),seconds)],
    ['table','机面初検出（秒）',rows=>range(values(rows,'table'),seconds)],
    ['multiview','同じ机面を複数の視点で確認（秒）',rows=>range(values(rows,'multiview'),seconds)],
    ['scale','尺度確定（秒）',rows=>range(values(rows,'scale'),seconds)],
    ['ready','配置可能（秒）',rows=>range(values(rows,'ready'),seconds)],
    ['placedTime','タップして配置した時点（秒）',rows=>range(values(rows,'tappedPlacement'),seconds)],
    ['retention','同じ木目を追えた割合（%）',rows=>range(values(rows,'retention'),cm)],
    ['lostMs','初点灯または終了までに机面を見失った合計（秒）',rows=>range(values(rows,'lostMs'),seconds)],
    ['losses','確認した机面を見失った回数',rows=>range(values(rows,'surfaceLosses'),String)],
    ['drops','初点灯から配置までにボタンが消えた回数',rows=>range(values(rows,'drops'),String)],
    ['width','皿の外幅（cm）',rows=>range(values(rows,'width'),cm)],
    ['drift','最大のずれ（cm）',rows=>{const a=values(rows,'drift');return a.length?cm(Math.max(...a))+'（'+a.length+'回）':'未測定';}],
    ['reconnect','カメラ再接続',rows=>{const a=values(rows,'reconnect');return a.length?a.reduce((x,y)=>x+y,0)+'回（'+a.length+'試行）':'未記録';}],
    ['joint','全条件を満たす',rows=>rows.filter(r=>r.placed && valid(r.ready) && r.ready<2000 &&
        valid(r.width,23.75) && r.width<=26.25 && valid(r.drift) && r.drift<=3).length+' / '+rows.length+'回']
];
function refresh(imported=[]){
    let previous=[];
    try{previous=JSON.parse(localStorage.getItem(compactKey)||'[]');}catch{}
    if(Array.isArray(previous)){
        for(const row of previous){
            if(row && versions.includes(row.version) && typeof row.id==='string' && !records.has(key(row)))merge(row);
        }
    }
    const full=trialHistory();
    if(Array.isArray(full))for(const row of full)merge(measure(row));
    if(Array.isArray(imported))for(const row of imported)merge(row);
    // Retain the most recent ten complete attempts per comparison condition.
    const ordered=[...records.values()].sort((a,b)=>b.id.localeCompare(a.id)),counts=new Map(),latest=[];
    for(const row of ordered){
        const group=[row.version,row.desk,row.load].join('/'),count=counts.get(group)||0;
        if(count<10){counts.set(group,count+1);latest.push(row);}
    }
    try{
        const next=JSON.stringify(latest);
        if(next!==localStorage.getItem(compactKey))localStorage.setItem(compactKey,next);
    }catch{}
    const data=versions.map(version=>latest.filter(row=>row.version===version&&row.desk===desk.value&&row.load===load.value));
    note.textContent=data.some(group=>group.length)?'選んだ机・読み込み条件で、各版の直近10回までを表示しています。':
        'この条件の測定結果はまだありません。';
    table.replaceChildren();
    for(const [id,label,format] of metrics){
        const tr=document.createElement('tr'),th=document.createElement('th');
        tr.dataset.metric=id;th.scope='row';th.textContent=label;tr.append(th);
        for(const rows of data){const td=document.createElement('td');td.textContent=rows.length?format(rows):'—';tr.append(td);}
        table.append(tr);
    }
}
function links(){
    for(const v of versions){
        const link=document.getElementById('open-'+v);
        const url=new URL(link.href);
        url.searchParams.set('desk',desk.value);
        url.searchParams.set('load',load.value);
        link.href=url.href;
    }
}
function choose(){
    const url=new URL(location.href);
    url.searchParams.set('desk',desk.value);url.searchParams.set('load',load.value);
    window.history.replaceState(null,'',url);links();refresh();
}
desk.addEventListener('change',choose);load.addEventListener('change',choose);
window.addEventListener('pageshow',()=>{selection();links();refresh();});
window.addEventListener('storage',refresh);
document.querySelector('#import-trials').addEventListener('change',async event=>{
    const accepted=[];
    let skipped=0;
    for(const file of event.target.files){
        try{
            const json=JSON.parse(await file.text());
            for(const row of Array.isArray(json)?json:[json]){
                const current=measure(row);
                if(current)accepted.push(current);else skipped++;
            }
        }catch{skipped++;}
    }
    event.target.value='';
    refresh(accepted);document.querySelector('#import-status').textContent=accepted.length+'件を読み込みました。'+
        (skipped?skipped+'件は形式または対象版が異なるため集計できませんでした。':'');
});
selection();links();refresh();
