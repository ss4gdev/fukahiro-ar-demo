const names={nabe:'とらふぐ鍋セット',tessa:'とらふぐてっさ 湯引き'};
const $=id=>document.getElementById(id);
let session=null, closing=Promise.resolve();
try{const size=localStorage.getItem('fukahiro-qr-side-v1');if(size && Number(size)>=2 && Number(size)<=50) $('side').value=size;}catch{}

function say(value){if($('status').textContent!==value) $('status').textContent=value;}
function message(s){
    if(s!==session || s.failed) return;
    if(!s.cameraReady) say('カメラを準備中です。許可の表示が出たら「許可」を選んでください。');
    else if(!s.ready) say('選んだ料理の3Dを読み込み中です…');
    else if(s.tracked) say('QRの上に表示中');
    else say(s.seen?'同じQRをもう一度映してください。':'テーブルの同じQRを、四隅まで画面に入れてください。');
    $('ar').dataset.tracking=s.ready && s.tracked?'visible':'searching';
}
function release(s) {
    if(s.cleanup) return s.cleanup;
    s.abort.abort();
    const done=s.tracker?.close() || Promise.resolve();
    s.scene?.destroy();s.canvas?.remove();s.host?.remove();
    s.cleanup=done.catch(()=>{});
    closing=Promise.all([closing,s.cleanup]).then(()=>{});
    return s.cleanup;
}
function menu() {
    if(session){const s=session;session=null;release(s);}
    $('ar').hidden=true;$('menu').hidden=false;$('retry').hidden=true;
}
function describe(error) {
    const message=String(error?.message || error);
    if(/NotAllowed|denied|permission|NotReadable|video|カメラ/i.test(message))
        return 'カメラを開けません。Safariのサイト設定でカメラを許可して、もう一度お試しください。';
    if(/WebGL|graphics/i.test(message)) return '3D表示を開始できません。Safariでページを開き直してください。';
    if(/取得|読み込|版/.test(message)) return message;
    return 'カメラまたは3Dの準備に失敗しました。通信を確認し、もう一度お試しください。';
}
async function openDish(id) {
    if(session) menu();
    const cm=Number($('side').value);
    if(!Number.isFinite(cm)||cm<2||cm>50){$('settings').open=true;$('side').reportValidity();return;}
    try{localStorage.setItem('fukahiro-qr-side-v1',String(cm));}catch{}
    const s={id,abort:new AbortController(),ready:false,cameraReady:false,tracked:false,seen:false};
    session=s;$('menu').hidden=true;$('ar').hidden=false;$('ar').dataset.dish=id;$('dish-name').textContent=names[id];$('retry').hidden=true;message(s);
    try{
        if(!navigator.mediaDevices?.getUserMedia) throw Error('カメラにアクセスできません。');
        const [{createScene},{createTracker}]=await Promise.all([import('./scene.mjs'),import('./tracking.mjs'),closing]);
        if(session!==s || s.abort.signal.aborted) return;
        s.host=document.createElement('div');s.host.className='sdk-host';
        s.canvas=document.createElement('canvas');s.canvas.className='dish-canvas';s.canvas.id='dish-canvas';s.canvas.setAttribute('aria-label',names[id]+'の3D');
        $('camera-area').replaceChildren(s.host,s.canvas);
        s.scene=createScene(s.canvas);
        s.tracker=createTracker(s.host,s.scene,cm/100,found=>{s.tracked=found;s.seen||=found;message(s);});
        await Promise.all([
            s.tracker.start(s.abort.signal).then(()=>{s.cameraReady=true;message(s);}),
            s.scene.load(id,s.abort.signal).then(()=>{if(!s.abort.signal.aborted){s.ready=true;s.tracker.modelReady();message(s);}})
        ]);
    }catch(error){
        if(session!==s||s.abort.signal.aborted) return;
        s.failed=true;release(s);say(describe(error));$('ar').dataset.tracking='error';$('retry').hidden=false;
    }
}
document.querySelectorAll('[data-dish]').forEach(button=>button.addEventListener('click',()=>openDish(button.dataset.dish)));
$('back').addEventListener('click',menu);$('retry').addEventListener('click',()=>{if(session) openDish(session.id);});
window.addEventListener('pagehide',menu);
document.addEventListener('visibilitychange',()=>{if(document.hidden && session?.cameraReady) menu();});
