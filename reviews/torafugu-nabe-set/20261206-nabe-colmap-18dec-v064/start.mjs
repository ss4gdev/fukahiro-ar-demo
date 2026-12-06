const url=new URL(location.href);
url.searchParams.delete('asset');
url.searchParams.set('improvement','spread');
url.searchParams.set('review','1');
history.replaceState(null,'',url);
try {
    if (!HTMLScriptElement.supports?.('importmap')) throw Error('動作に必要な機能を利用できません。');
    await import('../20261130-brush-alva-motion-v061/app.mjs');
} catch (error) {
    document.querySelector('#notice').textContent='このブラウザーでARを準備できませんでした。'+error.message;
}
