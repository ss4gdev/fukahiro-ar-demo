const target = new URL(location.href).searchParams.get('item');
const response = await fetch(new URL('./catalog.json', import.meta.url));
if (!response.ok) throw Error('商品一覧を読み込めませんでした。ページを開き直してください。');
export const item = (await response.json()).find(row => row.id === target);
if (!item || !/^[a-z0-9-]+$/.test(item.id) || item.file !== 'models/' + item.id + '.ply') {
    throw Error('商品一覧から見たい商品を選んでください。');
}
export const packageURL = new URL(item.file, import.meta.url);
export const sourceHash = item.sourceSHA256;
export const study = 'production-desk-v127-' + item.id;
