import {allRows,conditionName,nextTrial,outcome,preferences,read,schedule,shape,specs,study,write} from './study.mjs';
const $=id=>document.getElementById(id);
const fields=['desk','network','device','note'];
function trialURL(p){
    const q=new URLSearchParams({slot:p.slot,desk:preferences().desk,review:'1',improvement:'spread',load:p.condition==='reload'?'reload':'reuse'});
    return './'+p.variant+'.html?'+q;
}
function refresh(){
    const prefs=preferences(), rows=allRows(), done=rows.filter(r=>r.status==='done'), p=nextTrial();
    for (const id of fields){$(id).value=prefs[id];$(id).disabled=rows.length>0;}
    if (rows.length) $('settings').open=false;
    $('counts').textContent=Object.entries(specs).map(([key,v])=>v.label+' '+done.filter(r=>r.variant===key).length+'/10回').join('　');
    $('progress').value=done.length;
    const current=p&&read(p.slot);
    $('next').hidden=!p || !!current;
    $('next').style.display=$('next').hidden?'none':'block';
    if (p) $('next').href=trialURL(p);
    $('nextSpec').textContent=p?'第'+p.slot+'回　'+specs[p.variant].label+' · '+conditionName(p.condition):'20回分がそろいました。下のボタンでJSONを保存してください。';
    $('recover').hidden=!current;
    $('pending').textContent=current?'この回は開始済みです。AR画面で終了するか、閉じてしまった場合は中断として記録してください。':'';
    $('rows').replaceChildren();
    for (const row of rows){
        const tr=document.createElement('tr'),e=row.events||{};
        const link=document.createElement('a');link.href=trialURL(row);link.textContent=String(row.slot);link.setAttribute('aria-label','第'+row.slot+'回の記録を開く');
        const first=tr.insertCell();first.append(link);
        for (const value of [specs[row.variant].label,Number.isFinite(e.placeButtonEnabledMs)?(e.placeButtonEnabledMs/1000).toFixed(2)+'秒':'—',outcome(row)])tr.insertCell().textContent=value;
        $('rows').append(tr);
    }
    $('export').disabled=!rows.length;
}
for(const id of fields) $(id).addEventListener('change',()=>{if (!allRows().length) write('conditions',Object.fromEntries(fields.map(k=>[k,$(k).value]))); refresh();});
$('recover').onclick=()=>{const p=nextTrial(),row=p&&read(p.slot);if (row && row.status!=='done'){
    write(p.slot,{...row,status:'done',reason:'中断・終了記録なし',interrupted:true});refresh();
}};
$('export').onclick=()=>{
    const rows=allRows().map(r=>({...r,verdict:outcome(r)}));
    const data={study,exportedAt:new Date().toISOString(),specs,shape,schedule,conditions:preferences(),timeUnit:'ms',distanceUnit:'cm',
        criteria:{readyStrictlyUnderMs:2000,widthCm:[23.75,26.25],driftAt30CmMax:3},trials:rows};
    const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));
    a.download='fukahiro-nabe-transfer-v064-'+rows.filter(r=>r.status==='done').length+'of20-'+new Date().toISOString().replace(/[:.]/g,'-')+'.json';
    a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000);
};
function safeRefresh(){try{refresh();}catch{$('error').textContent='Safariの記録用ストレージを利用できません。同じ通常タブで開いてください。';$('next').style.display='none';}}
window.addEventListener('pageshow',safeRefresh);window.addEventListener('storage',safeRefresh);safeRefresh();

