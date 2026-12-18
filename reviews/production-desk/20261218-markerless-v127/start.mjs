const by = id => document.getElementById(id);
const url = new URL(location.href);
url.searchParams.delete('asset');
url.searchParams.set('improvement', 'spread');
const review = url.searchParams.get('review') === '1';
document.body.classList.toggle('review', review);
if (!url.searchParams.has('load')) url.searchParams.set('load','warm');
history.replaceState(null, '', url);
try {
    const {item} = await import('./item.mjs');
    by('subject').textContent = item.title;
    document.querySelector('#menu header a').href = './#' + encodeURIComponent(item.id);
    document.title = '深廣｜' + item.title + 'をARで見る';
    by('dimensions').textContent = '仮の表示幅 約' + item.widthCm + ' cm　実寸は確認中です。';
    for (const link of document.querySelectorAll('[data-view]')) {
        link.href = './view.html?item=' + encodeURIComponent(item.id);
    }
    const mode = new URL(location.href);
    if (review) mode.searchParams.delete('review');
    else mode.searchParams.set('review','1');
    by('mode').href = mode.href;
    by('mode').textContent = review ? '通常表示に戻る' : '測定票を記録する場合はこちら';
    if (!HTMLScriptElement.supports?.('importmap')) throw Error('このブラウザではARを利用できません。');
    await import('../../torafugu-nabe-set/20261208-nabe-desk-b-076-078/conditions.mjs');
    await import('./app.mjs');
} catch (error) {
    by('notice').textContent = 'ARを準備できませんでした。' + error.message;
}
