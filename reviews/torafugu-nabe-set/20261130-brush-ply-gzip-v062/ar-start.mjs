const notice = document.querySelector('#notice');
if (typeof DecompressionStream !== 'function' || !HTMLScriptElement.supports?.('importmap') || !crypto.subtle) {
    notice.textContent = 'このブラウザーでは4.80 MB版を展開できません。下のリンクから元版をお試しください。';
    const link = document.createElement('a');
    link.href = '../20261130-brush-alva-motion-v061/?improvement=spread&review=1';
    link.textContent = '元版で机に置く';
    notice.after(link);
} else {
    try { await import('../20261130-brush-alva-motion-v061/app.mjs'); }
    catch { notice.textContent = 'ARの準備に失敗しました。ページを再読み込みしてください。'; }
}
