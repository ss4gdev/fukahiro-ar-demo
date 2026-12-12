import {newTrial,methods,dishes,ObservationLog,mark,stageAt,summary,jsonFile,modelHashes} from './record.mjs';
import {Journal,listRuns,loadRun,storeNotes} from './storage.mjs';
import {modelDelivery} from './load.mjs';
const el=id=>document.getElementById(id);
const say=(id,s)=>{if (el(id).textContent!==s) el(id).textContent=s;};
const memory=new Map();
let active=null, result=null, closing=Promise.resolve(), historyGeneration=0;
let retryOf=null;
const selected=new URL(location.href).searchParams.get('variant');
if(Object.hasOwn(methods,selected))el('method').value=selected;
function view(which) {
    for (const id of ['setup','live','result']) el(id).hidden=id!==which;
    window.scrollTo(0,0);
}
const autoOS=navigator.userAgent.match(/(?:iPhone OS|CPU OS) ([\d_]+)/)?.[1].replaceAll('_','.')||'';
if (!el('os').value) el('os').value=autoOS;
try {
    const previous=JSON.parse(localStorage.getItem('fukahiro-qr-test-device')||'{}');
    if (!el('model').value) el('model').value=previous.model||'';
    if (!el('width').value) el('width').value=previous.width??'';
} catch {}

function render(s) {
    if (active!==s) return;
    const pose=s.ready?s.log.pose:null, scene=s.scene;
    const visible=Boolean(pose);
    scene.marker.enabled=visible;
    if (visible && pose.id!==s.painted) {
        scene.setProjection(pose.projection,pose.projection);
        scene.marker.setPosition(...pose.position);scene.marker.setRotation(...pose.rotation);
    }
    if (visible!==s.shown) {
        mark(s.trial,visible?(s.everShown?'display-resumed':'display-start'):'display-hidden',{updateId:pose?.id??null});
        s.shown=visible;if (visible) s.everShown=true;
    }
    s.painted=pose?.id??null;
    say('presence',visible?'料理を表示中':s.everShown?'置いた場所の印刷QRをもう一度映してください':s.ready?'印刷QRの四隅を映してください':'準備中');
    el('search').hidden=!s.everShown||visible;
    const t=performance.now(), elapsed=s.trial.measureStartedMs;
    if (elapsed!==null) s.trial.frames.push({atMs:t,stage:stageAt(t-elapsed)?.key??null,updateId:s.painted,viewPx:[s.canvas.clientWidth,s.canvas.clientHeight]});
}
function guide(s) {
    if (active!==s) return;
    const st=stageAt(performance.now()-s.trial.measureStartedMs);
    if (!st) {end(s,'completed');return;}
    if (st.key!==s.stage) {
        s.stage=st.key;mark(s.trial,'cue',{stage:st.key});
        const stress=s.trial.protocol==='stress'?{
            lateral:['急に左右へ往復','QRが画面内にあるまま短く往復してください。'],
            covered:['QRを画角から外す','カメラを横に向け、QR全体を画角から外してください。'],
            recovery:['同じQRへ戻す','元のQRが映った瞬間に「QRを戻した」を押してください。']}[st.key]:null;
        say('stage',stress?.[0]??st.label);say('guide',stress?.[1]??(st.key==='recovery'?'覆いを外した瞬間に「QRを戻した」を押してください。':st.prompt));
    }
    say('remaining',st.remaining+' 秒');
}
function startGuide() {
    const s=active;
    if (!s?.ready||s.trial.measureStartedMs!==null) return;
    s.trial.measureStartedMs=performance.now();mark(s.trial,'measurement-start');
    el('start').hidden=true;el('jitter').hidden=false;el('returned').hidden=false;
    el('symptoms').hidden=false;
    guide(s);s.guideTimer=setInterval(()=>guide(s),75);
}
function saveCheckpoint(s) {
    return s.journal.flush().catch(()=>{if (active===s) say('guide','計測終了後に「JSONを保存」を押してください。');});
}
function end(s,status,error) {
    if (active!==s) return;
    active=null;s.log.active=false;
    clearInterval(s.guideTimer);clearInterval(s.checkpoint);clearTimeout(s.timeout);
    mark(s.trial,status);s.trial.endedMs=performance.now();s.trial.status=status;
    if (error) s.trial.error=String(error?.message||error).slice(0,420);
    s.abort.abort();s.finishDelivery?.();
    let done;
    try {done=s.tracker?.close();} catch {}
    closing=Promise.allSettled([closing,done]).then(()=>{});
    s.scene?.destroy();el('camera-area').replaceChildren();
    memory.set(s.trial.id,s.trial);showResult(s.trial);
    s.journal.flush().then(()=>{
        memory.delete(s.trial.id);
        if (result===s.trial) say('saved','この端末の記録からも開けます。');
    }).catch(()=>{if (result===s.trial) say('saved','この画面からJSONを保存してください。');});
}
async function openCamera(e) {
    e.preventDefault();if (active) return;
    const method=el('method').value,dish=new FormData(el('form')).get('dish');
    const measured=el('width').value===''?null:el('width').valueAsNumber;
    const device={model:el('model').value.trim()||null,os:el('os').value.trim()||null,userAgent:navigator.userAgent,devicePixelRatio:window.devicePixelRatio};
    const trial=newTrial(method,dish,device,measured,el('load').value,el('protocol').value,retryOf);
    retryOf=null;
    const s={trial,log:new ObservationLog(trial),journal:new Journal(trial),abort:new AbortController(),shown:false,ready:false};
    active=s;result=null;
    try {localStorage.setItem('fukahiro-qr-test-device',JSON.stringify({model:device.model,width:measured}));}catch {}
    view('live');say('which',dishes[dish]+' ／ '+methods[method]);say('remaining','');say('presence','準備中');
    say('stage','カメラと料理を準備中');say('guide','カメラの使用を許可してください。');
    el('start').hidden=false;el('start').disabled=true;el('jitter').hidden=true;el('returned').hidden=true;
    el('symptoms').hidden=true;el('search').hidden=true;
    for(const id of ['float','sink','disappear'])say(id,el(id).dataset.label);
    say('jitter','今がたついた');say('returned','QRを戻した');
    saveCheckpoint(s);s.checkpoint=setInterval(()=>saveCheckpoint(s),2000);
    s.timeout=setTimeout(()=>end(s,'error',Error('カメラ・追跡エンジン・料理の準備が時間内に終わりませんでした。')),100000);
    try {
        if (!navigator.mediaDevices?.getUserMedia) throw Error('カメラを使えるHTTPSのページをSafariで開いてください。');
        const [{createScene},{createTracker}]=await Promise.all([import('../scene.mjs'),import('./tracking.mjs'),closing]);
        if (active!==s) return;
        const host=document.createElement('div');host.className='sdk-host';
        s.canvas=document.createElement('canvas');s.canvas.id='dish-canvas';s.canvas.className='dish-canvas';
        el('camera-area').replaceChildren(host,s.canvas);
        s.scene=createScene(s.canvas);
        s.tracker=createTracker({method,host,log:s.log,side:trial.marker.blackWidthUsedCm/100,signal:s.abort.signal,fail:e=>end(s,'error',e)});
        s.scene.app.on('prerender',()=>render(s));
        s.scene.app.on('postrender',()=>{
            if(active===s && s.shown && trial.milestones.firstDishDrawnMs===null){
                trial.milestones.firstDishDrawnMs=performance.now();mark(trial,'first-dish-drawn',{updateId:s.painted});
            }
        });
        s.finishDelivery=modelDelivery(trial);
        await Promise.all([s.scene.load(dish,s.abort.signal).then(()=>{
            if(active===s){s.finishDelivery();s.finishDelivery=null;trial.loadedModelSHA256=modelHashes[dish];
                trial.milestones.modelReadyMs=performance.now();mark(trial,'model-ready');}
        }),s.tracker.start()]);
        if (active!==s) return;
        s.ready=true;clearTimeout(s.timeout);mark(trial,'camera-and-model-ready');
        el('start').disabled=false;say('stage','計測を始められます');say('guide','同じ印刷QRを映してください。料理が出ない場合も計測できます。');
    } catch(error) {end(s,'error',error);}
}
function editNotes() {
    if (!result) return;
    const number=id=>el(id).value!==''&&el(id).validity.valid?el(id).valueAsNumber:null;
    result.notes={observation:el('notes').value,plateWidthMeasuredCm:number('plate'),driftAt30Cm:number('drift'),contact:el('contact').value||null};
    storeNotes(result.id,result.notes).catch(()=>{});
}
function showResult(trial) {
    result=trial;view('result');
    say('result-title',dishes[trial.dish]+' ／ '+methods[trial.method]);
    const data=summary(trial), state=trial.status==='completed'?'完了':trial.status==='error'?'開始・計測エラー':'途中までの記録';
    say('outcome',state+'　'+(data.everDisplayed?'料理の表示あり':'料理の表示なし')+' ／ '+trial.frames.length+' 描画フレーム');
    say('error',trial.error||'');say('saved','');
    el('notes').value=trial.notes.observation||'';el('plate').value=trial.notes.plateWidthMeasuredCm??'';
    el('drift').value=trial.notes.driftAt30Cm??'';el('contact').value=trial.notes.contact??'';
    el('share').hidden=!(navigator.share&&navigator.canShare?.({files:[new File(['{}'],'qr.json',{type:'application/json'})]}));
}
async function history() {
    const gen=++historyGeneration;
    const runs=new Map((await listRuns().catch(()=>[])).map(t=>[t.id,t]));
    for (const [id,t] of memory) runs.set(id,t);
    if (gen!==historyGeneration||el('setup').hidden) return;
    const parent=el('past');parent.replaceChildren();
    for (const t of [...runs.values()].sort((a,b)=>b.startedAt.localeCompare(a.startedAt))) {
        const button=document.createElement('button');
        button.textContent=dishes[t.dish]+' ／ '+methods[t.method]+'　'+new Date(t.startedAt).toLocaleString('ja-JP');
        button.onclick=async()=>{const record=memory.get(t.id)||await loadRun(t.id);if(record&&!el('setup').hidden)showResult(record);};
        parent.append(button);
    }
    el('history').hidden=!runs.size;
}
el('form').onsubmit=openCamera;el('open').disabled=false;el('start').onclick=startGuide;
el('finish').onclick=()=>{if(active)end(active,'stopped');};
for (const [id,kind,label] of [['jitter','user-jitter','今がたついた'],['returned','user-qr-returned','QRを戻した'],
    ['float','user-floating','浮いた'],['sink','user-sinking','沈んだ'],['disappear','user-disappeared','消えた']]) {
    el(id).onclick=()=>{if(!active?.ready)return;mark(active.trial,kind);say(id,label+' ✓');};
}
el('notes').oninput=editNotes;el('plate').onchange=editNotes;
el('drift').onchange=editNotes;el('contact').onchange=editNotes;
el('search').onclick=()=>{if(active){mark(active.trial,'user-search-again');active.tracker.reacquire();}};
el('retry').onclick=()=>{
    if(!result)return;editNotes();retryOf=result.id;el('method').value=result.method;
    el('form').querySelector('input[value="'+result.dish+'"]').checked=true;
    el('load').value=result.load.requested;el('protocol').value=result.protocol;result=null;view('setup');history();
};
el('download').onclick=()=>{
    editNotes();const file=jsonFile(result), href=URL.createObjectURL(file), a=document.createElement('a');
    a.href=href;a.download=file.name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(href),60000);
    say('saved',file.name);
};
el('share').onclick=async()=>{
    editNotes();try {await navigator.share({files:[jsonFile(result)]});}catch(e){if(e.name!=='AbortError')say('saved','「JSONを保存」から取得できます。');}
};
el('again').onclick=()=>{editNotes();result=null;view('setup');history();};
document.addEventListener('visibilitychange',()=>{if(document.hidden&&active)end(active,'background');});
window.addEventListener('pagehide',()=>{if(active)end(active,'background');else editNotes();});
history();
