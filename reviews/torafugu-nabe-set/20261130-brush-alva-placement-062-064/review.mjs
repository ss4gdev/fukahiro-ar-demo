import {algorithms,conditions,desks,loads,permissions,trialLink,readTrials,reading,storeReading,evaluate,study} from './comparison.mjs';
const $=id=>document.getElementById(id);
const formatMs=ms=>Number.isFinite(ms)?(ms/1000).toFixed(3)+'秒':'—';
const chosen=()=>conditions(location.search);
const byTime=(a,b)=>a.id.localeCompare(b.id);
const finite=Number.isFinite;
for(const [id,labels] of Object.entries({desk:desks,load:loads,permission:permissions})){
    for(const [value,label] of Object.entries(labels))$(id).add(new Option(label,value));
    $(id).value=chosen()[id];
    $(id).addEventListener('change',()=>{
        const params=new URLSearchParams(chosen());params.set(id,$(id).value);
        history.replaceState(null,'','?'+params);refresh();
    });
}
function describe(row){
    if(row.interrupted)return '途中で消失・固定解除';
    if(row.replaced)return '置き直しあり';
    if(!row.ended)return '終了記録なし';
    if(!finite(row.ready))return '配置可能に未到達';
    if(!row.drawn)return '配置・描画未確認';
    const result=evaluate(row);
    return result==='pass'?'合格':result==='unmeasured'?'定規での測定待ち':'基準外';
}
function cell(tr,text,tag='td'){const el=document.createElement(tag);if(tag==='th')el.scope='row';el.textContent=text;tr.append(el);}
function refresh(){
    const selected=chosen();
    $('reference').href='../20261130-brush-packed-apps-v063/v061.html?'+new URLSearchParams({...selected,improvement:'spread',review:'1'});
    const rows=readTrials().filter(r=>r.desk===selected.desk&&r.load===selected.load&&r.permission===selected.permission).sort(byTime);
    $('totals').replaceChildren();$('recent').replaceChildren();
    for(const [id,algo] of Object.entries(algorithms)){
        $('open-'+id).href=trialLink(id,selected);
        const group=rows.filter(r=>r.algorithm===id).slice(-10);
        const times=group.map(r=>r.ready).filter(finite);
        const widths=group.map(r=>r.width).filter(finite),drifts=group.map(r=>r.drift).filter(finite);
        const failures=group.filter(r=>evaluate(r)==='fail').length;
        const count=group.length;
        const verdict=!count?'未測定':failures?'未達 '+failures+'回':count<10?'計測中':group.every(r=>evaluate(r)==='pass')?'合格':'実測待ち';
        const tr=document.createElement('tr');cell(tr,id,'th');cell(tr,group.filter(r=>r.drawn).length+'／'+count);
        cell(tr,times.length?formatMs(Math.min(...times)):'—');
        cell(tr,count===10&&times.length===10?formatMs(Math.max(...times)):times.length<count?'未到達あり':'—');
        cell(tr,widths.length?Math.min(...widths).toFixed(2)+'–'+Math.max(...widths).toFixed(2)+' cm':'—');
        cell(tr,drifts.length?Math.max(...drifts).toFixed(2)+' cm':'—');cell(tr,verdict);$('totals').append(tr);
    }
    for(const row of rows.slice().reverse().slice(0,30)){
        const li=document.createElement('li');const time=new Date(row.id).toLocaleTimeString('ja-JP');
        li.textContent=time+' '+row.algorithm+' · '+describe(row)+'｜机面 '+formatMs(row.table)+'／尺度 '+formatMs(row.scale)+'／鍋 '+formatMs(row.asset)+'／配置可能 '+formatMs(row.ready);
        $('recent').append(li);
    }
    if(!rows.length){const empty=document.createElement('li');empty.textContent='この条件の試行はまだありません。';$('recent').append(empty);}
}
$('export').addEventListener('click',()=>{
    const rows=readTrials().sort(byTime);
    const blob=new Blob([JSON.stringify({study,exported:new Date().toISOString(),conditions:chosen(),unit:{time:'ms',distance:'cm'},trials:rows},null,2)],{type:'application/json'});
    const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='fukahiro-nabe-062-064-comparison-'+new Date().toISOString().replaceAll(':','-')+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000);
});
$('import').addEventListener('click',()=>$('files').click());
$('files').addEventListener('change',async()=>{
    let count=0,skipped=0;
    for(const file of $('files').files){
        try{
            const data=JSON.parse(await file.text());
            for(const log of Array.isArray(data)?data:[data]){
                const row=reading(log);
                if(row){storeReading(row);count++;}else skipped++;
            }
        } catch {skipped++;}
    }
    $('files').value='';$('status').textContent=count+'件を読み込みました。対象外 '+skipped+'件。';refresh();
});
window.addEventListener('storage',refresh);window.addEventListener('pageshow',refresh);refresh();
