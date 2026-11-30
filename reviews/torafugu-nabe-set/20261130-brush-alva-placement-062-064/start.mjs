import {algorithms,conditions,trialLink} from './comparison.mjs';
const id=document.body.dataset.algorithm;
const current=conditions(location.search);
const canonical=new URL(trialLink(id,current),location.href);
if (canonical.search!==location.search) history.replaceState(null,'',canonical);
document.querySelector('#back').href='./?'+new URLSearchParams(current);
if (typeof DecompressionStream!=='function' || !crypto.subtle || !HTMLScriptElement.supports?.('importmap')) {
    document.querySelector('#notice').textContent='このSafariでは4.80 MB版を展開できません。';
    const original=document.createElement('a');
    original.href='../'+algorithms[id].folder+'/?'+canonical.searchParams;
    original.textContent='元のv061を開く';
    document.querySelector('#notice').after(original);
} else {
    try {await import('../'+algorithms[id].folder+'/app.mjs');}
    catch (error) {document.querySelector('#notice').textContent='ARの準備に失敗しました。ページを再読み込みしてください。';}
}
