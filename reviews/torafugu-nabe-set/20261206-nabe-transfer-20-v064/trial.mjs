import {observeModelFetch} from './record.mjs';
import {conditionName,nextTrial,outcome,read,schedule,specs,write} from './study.mjs';
const $=id=>document.getElementById(id),slot=Number(new URLSearchParams(location.search).get('slot'));
const plan=schedule[slot-1];
const secs=n=>Number.isFinite(n)?(n/1000).toFixed(2)+'秒':'未到達';
function display(){
    const row=read(slot);
    if(!row) return;
    if(row.status!=='done'){
        if(!document.body.classList.contains('active')){
            $('notice').textContent='開始済みの回です。測定一覧で中断を記録できます。';
            $('start').disabled=true;
        }
        return;
    }
    $('menu').dataset.ended='1';$('result').hidden=false;
    const e=row.events||{};
    $('times').textContent='鍋の準備 '+secs(e.assetReadyMs)+' ／ 配置可能 '+secs(e.placeButtonEnabledMs)+' ／ 鍋の初表示 '+secs(e.firstDishFrameMs);
    $('physical').hidden=!Number.isFinite(e.firstDishFrameMs);
    $('width').value=row.manual?.widthCm??'';$('drift').value=row.manual?.driftAt30Cm??'';
    $('perm').value=row.permissionPrompt||'unknown';$('memo').value=row.note||'';
}
async function init(){
    if(!plan || plan.variant!==document.body.dataset.variant || (!read(slot) && nextTrial()?.slot!==slot)){location.replace('./');return;}
    $('variant').textContent='WebAR v064 · 第'+slot+'/20回　'+specs[plan.variant].label+' · '+conditionName(plan.condition);
    $('entry').onsubmit=event=>{
        event.preventDefault();
        const row=read(slot);if(row?.status!=='done')return;
        const val=id=>$(id).value===''?null:$(id).valueAsNumber;
        row.manual=$('physical').hidden?null:{widthCm:val('width'),driftAt30Cm:val('drift')};
        row.permissionPrompt=$('perm').value;row.note=$('memo').value;row.verdict=outcome(row);
        write(slot,row);location.replace('./');
    };
    if(read(slot)){display();return;}
    observeModelFetch();
    window.addEventListener('study-ended',()=>queueMicrotask(display));
    $('start').addEventListener('click',event=>{
        if(read(slot) || nextTrial()?.slot!==slot){event.stopImmediatePropagation();location.replace('./');}
    },true);
    if(!HTMLScriptElement.supports?.('importmap'))throw Error('このSafariはv064の配置処理に対応していません。');
    if(plan.variant==='packed' && typeof DecompressionStream!=='function')throw Error('このSafariでは可逆圧縮を展開できません。');
    await import('../20261130-brush-alva-motion-v061/app.mjs');
}
window.addEventListener('pageshow',e=>{if(e.persisted && !document.body.classList.contains('active'))display();});
init().catch(err=>{$('notice').textContent='測定を始められません。'+err.message;});

