const finite=Number.isFinite,study='desk-b-092-094';
export function showConditionResults(panel,history,version,desk,last){
    const params=new URL(location.href).searchParams;
    const cond={desk,table:params.get('table')||'机B',light:params.get('light')||'通常',load:params.get('load')||'cold'};
    let device=last?.review?.deviceGroup;
    try{device??=localStorage.getItem('nabe-review-device');}catch{}
    device??=history.find(t=>t.appTrial?.study===study)?.review?.deviceGroup;
    const key='fukahiro:'+JSON.stringify([study,version,device??null,cond]);
    let saved=[];try{const value=JSON.parse(localStorage.getItem(key));if(Array.isArray(value))saved=value;}catch{}
    const byId=new Map(saved.map(r=>[r.id,r]));
    for(const t of [...history,last]){
        if(!t||typeof t.id!=='string'||t.appTrial?.study!==study||t.appTrial.algorithm!==version||t.desk!==desk||!finite(t.endMs))continue;
        const r=t.review;
        if(!r||r.tableGroup!==cond.table||r.lightGroup!==cond.light||r.requestedLoad!==cond.load||(device&&r.deviceGroup!==device))continue;
        byId.set(t.id,{id:t.id,button:t.presentation?.milestones?.buttonVisible?.sinceStreamMs??null,drawn:finite(t.events?.firstDishFrameMs),
            width:t.manual?.widthCm??null,drift:t.manual?.driftAt30Cm??null,
            start:t.manual?.contactAtPlacement??null,side:t.manual?.contactFromSide??null});
    }
    const rows=[...byId.values()].sort((a,b)=>a.id.localeCompare(b.id)).slice(-10);
    panel.hidden=!rows.length;if(!rows.length)return;
    const times=rows.map(r=>r.button).filter(finite);
    const worst=times.length===rows.length?(Math.max(...times)/1000).toFixed(3)+'秒':'未到達を含む';
    const count=f=>rows.filter(f).length;
    const drifts=rows.map(r=>r.drift).filter(v=>finite(v)&&v>=0);
    panel.textContent='この条件で'+rows.length+'回 ／ カメラ取得完了からボタン表示の最遅 '+worst+' ／ 鍋を表示 '+count(r=>r.drawn)+'回 ／ 皿幅が範囲内 '+count(r=>r.width>=23.75&&r.width<=26.25)+'回 ／ 横30 cmでのずれ '+(drifts.length?'最大'+Math.max(...drifts).toFixed(2)+' cm（'+drifts.length+'回）':'未入力')+' ／ 両視点の接地を記入 '+count(r=>r.start&&r.side)+'回';
    try{localStorage.setItem(key,JSON.stringify(rows));}catch{}
}
