import {PoseComparison, modes} from './poses.mjs';
import {newTrial, captureFrame, stageAt, summarize, jsonFile} from './record.mjs';
import {Journal, listRuns, loadRun, storeNotes} from './storage.mjs';

const el=id=>document.getElementById(id);
const dishes={nabe:'とらふぐ鍋セット',tessa:'てっさ 湯引き'};
const labels={auto:'自動切替',sdk:'SDK',corners:'四隅'};
const colors={auto:'#ffe184',sdk:'#69dcff',corners:'#ff91be'};
const patterns={auto:[],sdk:[8,4],corners:[2,4]};
const memory=new Map();
let live=null, currentResult=null, closing=Promise.resolve(), view='setup', historyGeneration=0;
function show(id) {
    view=id;
    for (const name of ['setup','live','result']) el(name).hidden=name!==id;
    window.scrollTo(0,0);
}
function say(id, value) {if(el(id).textContent!==value) el(id).textContent=value;}
const detectedOS=navigator.userAgent.match(/(?:iPhone OS|CPU OS) ([\d_]+)/)?.[1].replaceAll('_','.') || '';
if (!el('os').value) el('os').value=detectedOS;
try {
    const saved=JSON.parse(localStorage.getItem('fukahiro-qr-test-device') || '{}');
    if (!el('model').value && saved.model) el('model').value=saved.model;
    if (!el('width').value && saved.width) el('width').value=saved.width;
} catch {}

function drawOutlines(s, w, h) {
    const canvas=el('outlines'), enabled=el('show-outlines').checked;
    canvas.hidden=!enabled;
    if (!enabled) return;
    if(canvas.width!==w || canvas.height!==h){canvas.width=w;canvas.height=h;}
    const ctx=s.overlay;
    ctx.clearRect(0,0,w,h);
    for(const mode of modes) {
        const lane=s.comparison.lanes[mode];
        if (!lane.pose || lane.outline.some(p=>!p)) continue;
        ctx.strokeStyle=colors[mode];ctx.lineWidth=mode==='auto' ? 2.5 : 2;
        ctx.setLineDash(patterns[mode]);ctx.beginPath();
        lane.outline.forEach(([x,y],i)=>i===0 ? ctx.moveTo(x,y) : ctx.lineTo(x,y));
        ctx.closePath();ctx.stroke();
        const center=lane.pose.landmarksPx[0];
        if (center) {ctx.setLineDash([]);ctx.beginPath();ctx.arc(...center,mode==='auto'?5:3,0,2*Math.PI);ctx.stroke();}
    }
}
function render(s) {
    if(live!==s || !s.ready) return;
    const now=performance.now(), w=s.canvas.clientWidth, h=s.canvas.clientHeight;
    const lane=s.comparison.lanes[s.preview], pose=lane.pose;
    s.scene.marker.enabled=Boolean(pose);
    if(pose && s.lastPainted!==pose.id) {
        s.scene.setProjection(pose.projection,pose.projection);
        s.scene.marker.setPosition(...pose.position);s.scene.marker.setRotation(...pose.rotation);
    }
    s.lastPainted=pose?.id ?? null;
    drawOutlines(s,w,h);
    const present=modes.filter(m=>s.comparison.lanes[m].pose).map(m=>labels[m]);
    say('presence',present.length ? '検出　'+present.join('・') : 'QRを探索中');
    if(s.trial) captureFrame(s.trial,s.comparison,now,s.tracker.state.sdkFrame,s.preview,el('show-outlines').checked,w,h);
}
function guide(s) {
    if(live!==s || !s.trial) return;
    const now=performance.now(), stage=stageAt(now-s.trial.startedMs);
    if (!stage) {end(s,'completed');return;}
    if(s.lastStage!==stage.key) {
        s.lastStage=stage.key;s.trial.marks.push({kind:'cue',stage:stage.key,atMs:now});
        say('stage-title',stage.label);say('guide',stage.prompt);
    }
    say('remaining',stage.remaining+' 秒');
}
function begin() {
    const s=live;
    if(!s?.ready || s.trial) return;
    const metadata={build:'v002.1',dish:s.dish,dishName:dishes[s.dish],marker:{url:s.targetUrl,blackWidthMeasuredCm:s.measured,
        blackWidthUsedCm:s.side,plateReferenceCm:25},device:{model:s.model || null,os:s.os || null,osFromUserAgent:detectedOS || null,
        userAgent:navigator.userAgent,devicePixelRatio:window.devicePixelRatio,camera:s.tracker.state.cameraSettings},
        screenAtStartPx:[s.canvas.clientWidth,s.canvas.clientHeight]};
    s.trial=newTrial(metadata,s.comparison,s.preview);s.journal=new Journal(s.trial);
    const checkpoint=()=>s.journal.flush().catch(()=>{if(live===s) say('presence','計測後にJSONを保存してください');});
    checkpoint();s.checkpoint=setInterval(checkpoint,2000);
    el('start').hidden=true;el('mark').hidden=false;el('finish').hidden=false;el('close-live').hidden=true;
    guide(s);s.timer=setInterval(()=>guide(s),100);
}
function release(s) {
    clearInterval(s.timer);clearInterval(s.checkpoint);
    s.abort.abort();
    const done=s.tracker?.close() || Promise.resolve();
    s.scene?.destroy();el('camera-area').replaceChildren();
    closing=Promise.all([closing,done]).catch(()=>{});
}
function end(s, status, errorMessage='') {
    if(live!==s) return;
    live=null;
    if(s.trial) {
        const trial=s.trial;trial.endedMs=performance.now();trial.status=status;
        trial.marks.push({kind:status,atMs:trial.endedMs});
        if(errorMessage) trial.error=errorMessage;
        memory.set(trial.id,trial);
        release(s);showResult(trial,'端末に記録中…');
        s.journal.flush().then(()=>{
            memory.delete(trial.id);
            if(currentResult===trial) say('save-message','この端末に記録しました。JSONを保存できます。');
        }).catch(()=>{if(currentResult===trial) say('save-message','この画面からJSONを保存してください。端末内履歴を保存できませんでした。');});
    } else {
        release(s);show('setup');
        say('setup-message',errorMessage);refreshHistory();
    }
}
function failure(s,error) {
    const detail=String(error?.message || error);
    const msg=/NotAllowed|permission|denied|NotReadable/i.test(detail) ?
        'Safariのサイト設定でカメラを許可して、再度「カメラを開く」を押してください。' :
        'カメラと3Dの準備を確認してください。 '+detail;
    end(s,'error',msg);
}
async function openCamera(event) {
    event.preventDefault();
    if(live) return;
    const measured=el('width').value==='' ? null : Number(el('width').value);
    const dish=new FormData(el('setup-form')).get('dish');
    const s={dish,measured,side:measured ?? 10,model:el('model').value.trim(),os:el('os').value.trim(),
        abort:new AbortController(),ready:false,preview:'auto',overlay:el('outlines').getContext('2d')};
    live=s;currentResult=null;
    try{localStorage.setItem('fukahiro-qr-test-device',JSON.stringify({model:s.model,width:measured}));}catch{}
    show('live');say('dish-name',dishes[dish]);say('setup-message','');
    say('stage-title','準備中');say('guide','カメラの使用を許可してください。');say('remaining','');say('presence','');
    el('start').hidden=false;el('start').disabled=true;el('finish').hidden=true;el('mark').hidden=true;say('mark','今がたついた');el('close-live').hidden=false;
    el('outlines').width=0;setPreview('auto');
    try {
        if(!navigator.mediaDevices?.getUserMedia) throw Error('カメラを使用できるSafariで開いてください。');
        const [{createScene},{createTracker,targetUrl}]=await Promise.all([import('../scene.mjs'),import('./tracker.mjs'),closing]);
        if(live!==s) return;
        s.targetUrl=targetUrl;
        const host=document.createElement('div');host.className='sdk-host';
        s.canvas=document.createElement('canvas');s.canvas.className='dish-canvas';s.canvas.id='dish-canvas';
        el('camera-area').replaceChildren(host,s.canvas);
        s.comparison=new PoseComparison(s.side/100,(key,value)=>{if(s.trial && live===s) s.trial[key].push(value);});
        s.scene=createScene(s.canvas);
        s.tracker=createTracker(host,s.comparison,msg=>failure(s,msg));
        s.scene.app.on('prerender',()=>render(s));
        await Promise.all([s.scene.load(dish,s.abort.signal),s.tracker.start(s.abort.signal)]);
        if(live!==s) return;
        s.ready=true;el('start').disabled=false;say('stage-title','計測を始められます');
        say('guide','同じQRの四隅を映してください。開始後は画面の合図に合わせて動かします。');
    } catch(error) {if(live===s) failure(s,error);}
}
function setPreview(mode) {
    if(!live) return;
    live.preview=mode;
    for(const b of document.querySelectorAll('[data-mode]')) b.setAttribute('aria-pressed',String(b.dataset.mode===mode));
    if(live.trial) live.trial.marks.push({kind:'preview',mode,atMs:performance.now()});
}
const notesRoot=el('mode-notes');
for(const mode of modes) {
    const box=document.createElement('div');box.className='mode-note';
    box.innerHTML='<strong></strong><label>外皿幅（cm）<input type="number" inputmode="decimal" min="0.1" step="any" placeholder="実測値"></label><label>目視の所見<input maxlength="350" placeholder="揺れ・浮き・ずれなど"></label>';
    box.firstElementChild.textContent=labels[mode];
    const [width,note]=box.querySelectorAll('input');width.id='width-'+mode;note.id='note-'+mode;
    notesRoot.append(box);
}
function readNotes() {
    return {overall:el('notes').value,...Object.fromEntries(modes.map(mode=>{
        const field=el('width-'+mode);
        return [mode,{plateWidthCm:field.value && field.validity.valid ? field.valueAsNumber : null,observation:el('note-'+mode).value}];
    }))};
}
function editNotes() {
    if(!currentResult) return;
    currentResult.notes=readNotes();
    storeNotes(currentResult.id,currentResult.notes).catch(()=>{});
}
function showResult(trial, message='端末に保存された計測記録です。') {
    currentResult=trial;show('result');
    say('result-build','計測結果 '+(trial.build || 'v002'));
    say('result-title',dishes[trial.dish]+'の計測');
    const duration=Math.max(0,(trial.endedMs-trial.startedMs)/1000);
    const status=trial.status==='completed' ? '完了' : '途中までの記録';
    say('result-info',status+'　'+duration.toFixed(1)+'秒・'+trial.frames.length+'描画フレーム　'+new Date(trial.startedAt).toLocaleString('ja-JP'));
    const still=summarize(trial)[0], body=el('metrics');body.replaceChildren();
    for(const mode of modes) {
        const m=still.modes[mode], rim=m.jitterP95Px.slice(1).filter(Number.isFinite);
        const row=document.createElement('tr');
        for(const [i,value] of [labels[mode],m.jitterP95Px[0]?.toFixed(2) ?? '—',rim.length?Math.max(...rim).toFixed(2):'—',
            m.frames ? Math.round(100*m.visibleFrames/m.frames)+'%' : '—'].entries()){
            const cell=document.createElement(i===0?'th':'td');cell.textContent=value;row.append(cell);
        }
        body.append(row);el('width-'+mode).value=trial.notes[mode]?.plateWidthCm ?? '';
        el('note-'+mode).value=trial.notes[mode]?.observation || '';
    }
    el('notes').value=trial.notes.overall || '';
    el('share').hidden=!(navigator.share && navigator.canShare?.({files:[new File(['{}'],'qr.json',{type:'application/json'})]}));
    say('save-message',message);
}
async function refreshHistory() {
    const generation=++historyGeneration;
    const known=new Map((await listRuns().catch(()=>[])).map(r=>[r.id,r]));
    for(const [id,trial] of memory) known.set(id,trial);
    if(view!=='setup' || generation!==historyGeneration) return;
    const parent=el('past');parent.replaceChildren();
    for(const r of [...known.values()].sort((a,b)=>b.startedAt.localeCompare(a.startedAt))) {
        const button=document.createElement('button');button.type='button';
        button.textContent=dishes[r.dish]+'　'+new Date(r.startedAt).toLocaleString('ja-JP')+(r.status==='completed'?'':'（途中）');
        button.onclick=async()=>{
            try{const trial=memory.get(r.id) || await loadRun(r.id);if(trial && view==='setup') showResult(trial);}
            catch{say('setup-message','保存済みの記録を開けませんでした。');}
        };
        parent.append(button);
    }
    el('history').hidden=!known.size;
}
function exportedFile() {
    currentResult.notes=readNotes();
    storeNotes(currentResult.id,currentResult.notes).catch(()=>{});
    return jsonFile(currentResult);
}
el('download').onclick=()=>{
    const file=exportedFile(), url=URL.createObjectURL(file), a=document.createElement('a');
    a.href=url;a.download=file.name;document.body.append(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(url),60000);
    say('save-message','保存するファイル　'+file.name);
};
el('share').onclick=async()=>{
    const file=exportedFile();
    try{await navigator.share({files:[file]});}
    catch(error){if(error.name!=='AbortError') say('save-message','「JSONを保存」からファイルを取得してください。');}
};
el('setup-form').addEventListener('submit',openCamera);
el('open-camera').disabled=false;
el('start').onclick=begin;
el('close-live').onclick=()=>{if(live) end(live,'stopped');};
el('finish').onclick=()=>{if(live) end(live,'stopped');};
el('mark').onclick=()=>{if(live?.trial){live.trial.marks.push({kind:'user-jitter',atMs:performance.now(),preview:live.preview,stage:live.lastStage});say('mark','がたつきを記録 ✓');}};
el('again').onclick=()=>{editNotes();currentResult=null;show('setup');refreshHistory();};
el('result').addEventListener('change',editNotes);
for(const b of document.querySelectorAll('[data-mode]')) b.onclick=()=>setPreview(b.dataset.mode);
document.addEventListener('visibilitychange',()=>{if(document.hidden && live) end(live,'background');});
window.addEventListener('pagehide',()=>{if(live) end(live,'background');else if(currentResult) editNotes();});
refreshHistory();
