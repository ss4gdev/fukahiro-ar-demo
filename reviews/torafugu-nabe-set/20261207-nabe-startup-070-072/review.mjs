const ids=['desk','table','light','load'],el=id=>document.getElementById(id),key='nabe-startup-settings';
let saved={};try{saved=JSON.parse(localStorage.getItem(key)||'{}');}catch{}
for(const id of ids)if(saved[id])el(id).value=saved[id];
function links(){
    const params=new URLSearchParams();
    for(const id of ids)params.set(id,el(id).value.trim());
    for(const a of document.querySelectorAll('[data-version]'))a.href=a.dataset.version+'.html?'+params;
    try{localStorage.setItem(key,JSON.stringify(Object.fromEntries(params)));}catch{}
}
for(const id of ids)el(id).addEventListener('input',links);
links();
const finite=Number.isFinite;
const names={weak:'薄い木目',ordinary:'普通の木目',busy:'細かい模様',repetitive:'繰り返し模様',blank:'無地'};
function groups(records){
    const seen=new Map(),by=new Map();let incomplete=0;
    for(const r of records){
        if(r?.appTrial?.study!=='startup-070-072'||!r.review?.deviceGroup||!r.review?.tableGroup||!r.review?.lightGroup||
           r.appTrial.sourceSha256!=='b71245ab113f990b14effc9d569e983d2861bc9ac207e2a89d55a5c46337ecd9'){
            incomplete++;continue;
        }
        seen.set(r.id,r);
    }
    for(const r of [...seen.values()].sort((a,b)=>a.id.localeCompare(b.id))){
        const {deviceGroup,tableGroup,lightGroup,requestedLoad}=r.review;
        const k=JSON.stringify([deviceGroup,tableGroup,lightGroup,r.desk,requestedLoad]);
        if(!by.has(k))by.set(k,{name:[tableGroup,lightGroup,names[r.desk]||r.desk,requestedLoad==='cold'?'再取得':'キャッシュ利用可',deviceGroup.slice(0,6)].join(' ／ '),versions:{}});
        const variants=by.get(k).versions;
        (variants[r.appTrial.algorithm]??=[]).push(r);
    }
    const lines=[];
    for(const {name,versions} of by.values()){
        lines.push(name);
        const batches={};
        for(const v of ['v064','v070','v071','v072']){
            const rows=versions[v]||[];batches[v]=[];
            for(let i=0;i<rows.length;i+=10){
                const block=rows.slice(i,i+10),valid=block.filter(r=>finite(r.review.actualButtonMs));
                const pass=block.filter(r=>finite(r.review.actualButtonMs)&&r.review.actualButtonMs<2000&&
                    finite(r.events?.firstDishFrameMs)&&finite(r.events?.placedMs)&&r.manual?.widthCm>=23.75&&r.manual.widthCm<=26.25&&
                    finite(r.manual?.driftAt30Cm)&&r.manual.driftAt30Cm>=0&&r.manual.driftAt30Cm<=3&&
                    r.manual.angleCheck==='stable'&&!r.manual.interrupted&&!r.anchorEvents?.some(a=>a.event==='manual-replace'||a.event==='forced-replace')&&
                    r.modelDelivery?.verifiedSha256===r.appTrial.sourceSha256);
                const worst=block.length===10&&valid.length===10?Math.max(...valid.map(r=>r.review.actualButtonMs)):null;
                batches[v].push(worst);
                const delta=other=>{const p=batches[other]?.[i/10];return finite(worst)&&finite(p)?' ／ '+other+'比 '+((p-worst)/1000).toFixed(3)+'秒'+(p-worst>=100?'短縮条件達成':'・短縮条件未達'):'';};
                lines.push(v+' '+(i+1)+'〜'+(i+block.length)+'回　全項目 '+pass.length+'/'+block.length+
                    (finite(worst)?' ／ 最遅 '+(worst/1000).toFixed(3)+'秒':' ／ 最遅は未確定')+
                    (v==='v072'?delta('v070')+delta('v071'):v==='v064'?'':delta('v064')));
            }
        }
        lines.push('');
    }
    if(incomplete)lines.push('端末・机・明るさ等を特定できない測定票 '+incomplete+'件');
    return lines.join('\n')||'測定票がありません。';
}
el('input').onchange=async e=>{
    try{const data=[];for(const f of e.target.files){const rows=JSON.parse(await f.text());data.push(...(Array.isArray(rows)?rows:[rows]));}el('result').textContent=groups(data);}
    catch{el('result').textContent='測定票のJSONを読み込めませんでした。';}
};
