import {newTrial,methods,dishes,ObservationLog,mark,stageAt,setGuideWindow,prepareManual,summary,jsonFile,modelHashes} from './record.mjs';
import {Journal,listRuns,loadRun,storeNotes} from './storage.mjs';
import {modelDelivery} from '../stability-v004/load.mjs';
import {ownCamera} from './camera.mjs';
import {monitor} from './monitor.mjs';
import {compactFile} from './compact.mjs';
import {evaluateSafely} from './report.mjs';
const el=id=>document.getElementById(id);
const say=(id,s)=>{if (el(id).textContent!==s) el(id).textContent=s;};
const memory=new Map();
let active=null, result=null, closing=Promise.resolve(), historyGeneration=0;
const parentTrial=new URL(location.href).searchParams.get('retryOf');
let retryOf=/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(parentTrial||'')?parentTrial:null;
const query=new URL(location.href).searchParams;
const selected=query.get('variant');
for(const id of ['protocol','angle','load','minutes','path','timing']){
    const value=query.get(id);
    if([...el(id).options].some(o=>o.value===value))el(id).value=value;
}
el('minutes').onchange=()=>{el('timing-field').hidden=el('minutes').value!=='0';};
el('minutes').onchange();
if(['30','40','50','60','80','100'].includes(query.get('cm')))el('distance').value=query.get('cm');
if(query.get('dish')==='tessa')document.querySelector('input[name=dish][value=tessa]').checked=true;
if(Object.hasOwn(methods,selected))el('method').value=selected;
function describe(){
    const distance=el('distance').valueAsNumber,angle=Number(el('angle').value.split('/')[0]);
    const high=distance*Math.sin(angle*Math.PI/180);
    say('height',Number.isFinite(high)?'机面からレンズ中心まで約'+high.toFixed(1)+' cmで'+angle+'度です。':'距離を入力してください。');
}
for(const key of ['angle','distance'])el(key).oninput=describe;
describe();
function view(which) {
    for (const id of ['setup','live','result']) el(id).hidden=id!==which;
    window.scrollTo(0,0);
}

function render(s) {
    if (active!==s) return;
    const pose=s.ready?s.log.pose:null, scene=s.scene;
    const visible=Boolean(pose);
    scene.marker.enabled=visible;
    if (visible && pose.id!==s.painted) {
        scene.setProjection(pose.projection,pose.projection);
        scene.marker.setPosition(...pose.position);scene.marker.setRotation(...pose.rotation);
    }
    s.newDraw=visible && !s.shown;
    if (visible!==s.shown) {
        mark(s.trial,visible?(s.everShown?'display-resumed':'display-start'):'display-hidden',{updateId:pose?.id??null});
        s.shown=visible;if (visible) s.everShown=true;
    }
    s.painted=pose?.id??null;
    say('presence',visible?'料理を表示中':s.everShown?'置いた場所の印刷QRをもう一度映してください':s.ready?'印刷QRの四隅を映してください':'準備中');
    const t=performance.now(), elapsed=s.trial.measureStartedMs;
    if(elapsed!==null){
        s.drawRecord={atMs:t,stage:s.trial.enduranceMinutes?'endurance':stageAt(t-elapsed,s.trial)?.key??null,updateId:s.painted,viewPx:[s.canvas.clientWidth,s.canvas.clientHeight],postMs:null};
        s.trial.frames.push(s.drawRecord);
    }
}
function guide(s) {
    if (active!==s) return;
    const elapsed=performance.now()-s.trial.measureStartedMs;
    if(s.trial.enduranceMinutes){
        const seconds=Math.ceil(s.trial.enduranceMinutes*60-elapsed/1000);
        if(seconds<=0){end(s,'completed');return;}
        say('stage','連続表示を計測中');say('guide','同じ位置と角度でQR全体を映し続けてください。');
        say('remaining',Math.floor(seconds/60)+'分'+seconds%60+'秒');return;
    }
    const manual=s.trial.guideTiming==='manual';
    if(s.waiting && performance.now()>=s.waiting.deadline){
        mark(s.trial,s.waiting.cover?'cover-tap-timeout':'return-tap-timeout');end(s,'stopped');return;
    }
    const st=stageAt(elapsed,s.trial);
    if (!st) {end(s,'completed');return;}
    if (st.key!==s.stage) {
        s.stage=st.key;
        const angle=['settle','cover-oblique','return-oblique'].includes(st.key)?'oblique':'front';
        if(s.returnAngle!==angle) {
            s.returnAngle=angle;
            say('returned',(angle==='front'?'1回目':'2回目')+'のQRを戻した');
        }
        mark(s.trial,'cue',{stage:st.key});
        if(manual){
            const cover=st.key.startsWith('cover-'),returning=st.key.startsWith('return-');
            el('covered').hidden=!cover;el('covered').disabled=!cover;
            el('returned').hidden=cover;el('returned').disabled=!returning;
            if(cover||returning){
                s.waiting={key:st.key,cover,deadline:performance.now()+45000};
                setGuideWindow(s.trial,st.key,s.waiting.deadline,'awaiting-tap');
                if(cover)say('covered',s.trial.protocol==='out'&&angle==='oblique'?'画角から外した':'隠した');
            }
        }
        el('returned').classList.toggle('due',st.key.startsWith('return-'));
        if(st.key.startsWith('return-')||st.key==='settle'){
            el('returned').classList.remove('done');
            say('returned',(angle==='front'?'1回目':'2回目')+'のQRを戻した');
        }
        const guideStep=s.trial.stages.find(item=>item.key===st.key);say('stage',guideStep.label);say('guide',guideStep.prompt);
    }
    if(s.waiting){
        if(!s.waiting.cover)say('guide','QR全体を映した瞬間に「QRを戻した」を押してください。');
        say('remaining','押下待ち '+Math.max(0,Math.ceil((s.waiting.deadline-performance.now())/1000))+'秒');
    }else say('remaining',st.remaining+' 秒');
}
function startGuide() {
    const s=active;
    if (!s?.ready||s.trial.measureStartedMs!==null) return;
    s.trial.measureStartedMs=performance.now();mark(s.trial,'measurement-start');
    el('start').hidden=true;el('jitter').hidden=false;el('returned').hidden=false;
    el('symptoms').hidden=false;
    if(s.trial.enduranceMinutes)el('returned').hidden=true;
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
    try{s.monitor.stop();}catch(error){s.trial.performance.raw.errors.push(['stop',error.name]);}
    s.abort.abort();s.releaseCamera?.();s.finishDelivery?.();
    let done;
    try {done=s.tracker?.close();} catch {}
    closing=Promise.allSettled([closing,done]).then(()=>{});
    s.scene?.destroy();el('camera-area').replaceChildren();
    if(s.trial.load.observed==='unknown'){
        if(s.trial.load.transferBytes===0)s.trial.load.transferBytes=null;
        if(s.trial.load.encodedBytes===0)s.trial.load.encodedBytes=null;
    }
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
    const trial=newTrial(method,dish,device,measured,el('load').value,retryOf,el('angle').value,el('protocol').value,el('distance').valueAsNumber);
    retryOf=null;
    const s={trial,log:new ObservationLog(trial),journal:new Journal(trial),abort:new AbortController(),shown:false,ready:false};
    trial.exportRevision=3;
    trial.enduranceMinutes=Number(el('minutes').value);
    trial.guideTiming=trial.enduranceMinutes?'endurance':el('timing').value;
    if(trial.guideTiming==='manual'){
        prepareManual(trial);
        for(const step of trial.stages)if(step.key.startsWith('cover-'))
            step.prompt+=trial.protocol==='out'&&step.key==='cover-oblique'?'「画角から外した」を押します。':'「隠した」を押します。';
    }
    trial.guidePath=trial.enduranceMinutes?null:el('path').value;
    const slide=trial.stages.find(x=>x.key==='lateral');
    if(slide&&trial.guidePath&&trial.guidePath!=='free'){
        slide.prompt=(trial.guidePath==='pan'?'QR全体を画面内で左右に移し、':'QRを画面中央に保ち、')+
            (trial.protocol==='normal'?'横に約30 cm動かします。':'左右30 cmを片道約0.4秒で3往復します。');
    }
    s.monitor=monitor(trial);
    active=s;result=null;
    say('start',trial.enduranceMinutes?trial.enduranceMinutes+'分の連続表示を開始':trial.guideTiming==='manual'?'手動コースを開始':'32秒の計測を開始');
    view('live');say('which',dishes[dish]+' ／ '+methods[method]);say('remaining','');say('presence','準備中');
    say('stage','カメラと料理を準備中');say('guide','カメラの使用を許可してください。');
    el('start').hidden=false;el('start').disabled=true;el('jitter').hidden=true;el('returned').hidden=true;
    el('symptoms').hidden=true;el('covered').hidden=true;
    el('returned').disabled=false;el('returned').classList.remove('due','done');
    for(const id of ['float','sink','disappear','tilted','flipped'])say(id,el(id).dataset.label);
    say('jitter','今がたついた');say('returned','QRを戻した');
    saveCheckpoint(s);s.checkpoint=setInterval(()=>saveCheckpoint(s),2000);
    s.timeout=setTimeout(()=>end(s,'error',Error('カメラ・追跡エンジン・料理の準備が時間内に終わりませんでした。')),100000);
    try {
        if (!navigator.mediaDevices?.getUserMedia) throw Error('カメラを使えるHTTPSのページをSafariで開いてください。');
        const trackerModule='./image.mjs';
        const [{createScene},{createTracker}]=await Promise.all([import('../scene.mjs'),import(trackerModule),closing]);
        if (active!==s) return;
        s.releaseCamera=ownCamera(device,trial.performance.timings);
        const host=document.createElement('div');host.className='sdk-host';
        s.canvas=document.createElement('canvas');s.canvas.id='dish-canvas';s.canvas.className='dish-canvas';
        el('camera-area').replaceChildren(host,s.canvas);
        s.scene=createScene(s.canvas);
        s.monitor.bind(s.scene.app,s.canvas);
        s.tracker=createTracker({method,host,log:s.log,side:trial.marker.blackWidthUsedCm/100,signal:s.abort.signal,fail:e=>end(s,'error',e)});
        s.scene.app.on('prerender',()=>render(s));
        s.scene.app.on('postrender',()=>{
            if(active===s && s.drawRecord){s.drawRecord.postMs=performance.now();s.drawRecord=null;}
            if(active===s && s.newDraw){
                mark(trial,'dish-rendered',{updateId:s.painted});s.newDraw=false;
            }
            if(active===s && s.shown && trial.milestones.firstDishDrawnMs===null){
                trial.milestones.firstDishDrawnMs=performance.now();mark(trial,'first-dish-drawn',{updateId:s.painted});
            }
        });
        trial.performance.timings.modelStartMs=performance.now();
        s.finishDelivery=modelDelivery(trial);
        await Promise.all([s.scene.load(dish,s.abort.signal).then(()=>{
            if(active===s){s.finishDelivery();s.finishDelivery=null;trial.loadedModelSHA256=modelHashes[dish];
                trial.milestones.modelReadyMs=performance.now();mark(trial,'model-ready');}
        }),s.tracker.start().then(()=>{if(active===s)trial.milestones.trackerReadyMs=performance.now();})]);
        if (active!==s) return;
        s.monitor.snapshot();
        s.ready=true;clearTimeout(s.timeout);mark(trial,'camera-and-model-ready');
        el('start').disabled=false;say('stage','計測を始められます');say('guide',trial.guideDistanceCm+' cm・'+(trial.firstView==='low'?trial.guideAnglesDeg.movement+'度':'真上')+'で開始。料理が出ていなくても計測できます。');
    } catch(error) {end(s,'error',error);}
}
function editNotes() {
    if (!result) return;
    const number=id=>el(id).value!==''&&el(id).validity.valid?el(id).valueAsNumber:null;
    result.notes={actualDistanceCm:number('actual'),observation:el('notes').value,plateWidthMeasuredCm:number('plate'),driftAt30Cm:number('drift'),contact:el('contact').value||null};
    storeNotes(result.id,result.notes).catch(()=>{});
}
function showResult(trial) {
    result=trial;view('result');
    say('result-title',dishes[trial.dish]+' ／ '+methods[trial.method]);
    const data=summary(trial), state=trial.status==='completed'?'完了':trial.status==='error'?'開始・計測エラー':'途中までの記録';
    say('outcome',state+'　'+(data.everDisplayed?'料理の表示あり':'料理の表示なし')+' ／ '+trial.frames.length+' 描画フレーム');
    for(const [key,label] of [['front','1回目'],['oblique','2回目']]) {
        const entry=data[key],ms=entry.fromCue?.delayMs;
        const display=entry.cueAtMs===null?'未計測':!entry.shownBeforeCover?'隠す前から表示を確認できず':
            !entry.hiddenDuringCover?'非表示を確認できず':
            ms==null?'観測中の再表示なし':'案内から'+(ms/1000).toFixed(2)+'秒で再表示';
        const tap=entry.fromManual.at(-1);
        const status=!tap?'手動記録なし':tap.evidence==='outside-window'?'案内区間外の押下':tap.visibleAtTap?'押下時に表示済み':
            !tap.manualRecovery?'押下後の再表示は未確認':'押下後'+(tap.manualRecovery.delayMs/1000).toFixed(3)+'秒'+(tap.newImage===false?'（押下前の映像）':'')+(tap.kept3s?'、3秒表示':tap.hiddenAgainMs?'、再消失あり':'、3秒未確認');
        say(key+'-result',label+'　'+display+'（'+status+'）');
    }
    const line=evaluateSafely(trial,data);
    const volume=line?.resources?.toFirstDish?.transferBytes;
    const rate=line?.frames?.all?.render?.averageHz;
    const stalls=line?.frames?.all?.stalls100ms;
    say('performance-result',[
        volume==null?'初描画までの通信量は未確定':('初描画まで '+(volume/1e6).toFixed(2)+' MB'),
        rate==null?'描画頻度は未測定':('描画 '+rate.toFixed(1)+' fps'),
        stalls==null?'停止は未測定':('100 ms以上の停止 '+stalls+'回')
    ].join(' ／ '));
    if(trial.enduranceMinutes){
        say('front-result',trial.enduranceMinutes+'分の連続表示');say('oblique-result','');
    }
    say('error',trial.error||'');say('saved','');
    el('actual-label').firstChild.textContent='実際の距離（cm・設定 '+trial.guideDistanceCm+' cm・任意）';
    el('actual').value=trial.notes.actualDistanceCm??'';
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
el('covered').onclick=()=>{
    const s=active;
    if(!s?.waiting?.cover||performance.now()>=s.waiting.deadline)return;
    const outside=s.trial.protocol==='out'&&s.returnAngle==='oblique';
    mark(s.trial,'user-qr-covered',{action:outside?'outside':'cover',returnAngle:s.returnAngle,updateId:s.painted??null,frameCount:s.trial.frames.length});
    setGuideWindow(s.trial,s.waiting.key,s.trial.marks.at(-1).atMs+3000,'holding');
    s.waiting=null;el('covered').disabled=true;say('covered',outside?'画角外 ✓':'隠した ✓');
    say('guide','合図が出るまで3秒間そのまま待ちます。');guide(s);
};
for (const [id,kind,label] of [['jitter','user-jitter','今がたついた'],['returned','user-qr-returned','QRを戻した'],
    ['flipped','user-flipped','反転した'],['tilted','user-tilted','傾いた'],['float','user-floating','浮いた'],['sink','user-sinking','沈んだ'],['disappear','user-disappeared','消えた']]) {
    el(id).onclick=()=>{
        if(!active?.ready)return;
        const manual=id==='returned'&&active.trial.guideTiming==='manual';
        if(manual&&(!active.waiting||active.waiting.cover||performance.now()>=active.waiting.deadline))return;
        const angle=active.returnAngle;
        mark(active.trial,kind,{...(id==='returned'?{returnAngle:angle}:{}),updateId:active.painted??null,frameCount:active.trial.frames.length});
        if(manual){
            const tap=active.trial.marks.at(-1);
            setGuideWindow(active.trial,active.waiting.key,tap.atMs+5000,'observing');
            active.waiting=null;
            el(id).disabled=true;el(id).classList.remove('due');
            say('stage','復帰後の表示を確認');say('guide','そのまま5秒、QR全体を映してください。消えたら「消えた」を押します。');
            guide(active);
        }
        if(id==='returned')el(id).classList.add('done');
        say(id,(id==='returned'?(angle==='front'?'1回目の':'2回目の'):'')+label+' ✓');
    };
}
el('actual').oninput=editNotes;el('notes').oninput=editNotes;el('plate').onchange=editNotes;
el('drift').onchange=editNotes;el('contact').onchange=editNotes;
el('retry').onclick=()=>{
    if(!result)return;editNotes();retryOf=result.id;el('method').value=result.method;
    el('form').querySelector('input[value="'+result.dish+'"]').checked=true;
    el('minutes').value=String(result.enduranceMinutes??0);
    el('path').value=result.guidePath??'center';
    el('load').value=result.load.requested;
    el('timing').value=result.guideTiming==='manual'?'manual':'auto';el('minutes').onchange();
    if(result.guideAnglesDeg)el('angle').value=result.guideAnglesDeg.movement+'/'+result.guideAnglesDeg.obliqueReturn;
    el('protocol').value=result.protocol;el('distance').value=result.guideDistanceCm;describe();
    result=null;view('setup');history();
};
function saveFile(file){
    const href=URL.createObjectURL(file), a=document.createElement('a');
    a.href=href;a.download=file.name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(href),60000);
    say('saved',file.name);
}
el('download').onclick=()=>{editNotes();saveFile(jsonFile(result));};
el('compact').onclick=()=>{editNotes();saveFile(compactFile(result,summary(result)));};
el('share').onclick=async()=>{
    editNotes();try {await navigator.share({files:[jsonFile(result)]});}catch(e){if(e.name!=='AbortError')say('saved','「JSONを保存」から取得できます。');}
};
el('again').onclick=()=>{editNotes();result=null;view('setup');history();};
document.addEventListener('visibilitychange',()=>{if(document.hidden&&active)end(active,'background');});
window.addEventListener('pagehide',()=>{if(active)end(active,'background');else editNotes();});
history();
