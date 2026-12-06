export const study = 'fukahiro-nabe-transfer-v064-20261206';
const prefix = study + ':';
export const specs = {
    original:{label:'元のPLY', fileBytes:8805088, path:'../20261121-brush-quick-placement-v001/nabe-brush-manual-color-v001.compressed.ply'},
    packed:{label:'可逆圧縮', fileBytes:4800785, path:'../20261130-brush-ply-gzip-v062/nabe-sh3.bin'}
};
export const shape = {app:'AlvaAR v064 spread', placementVersion:'v064', splats:143653, sh:3, restoredBytes:8805088, diameterCm:25,
    restoredSha256:'ae3b710efaafc55aabde97dbd0202e79d94e1addbe70679db3ae53d012ca724d'};
export const schedule = [];
for (let pair=0; pair<5; pair++) {
    const order = pair%2 ? ['packed','original'] : ['original','packed'];
    for (const [condition,variants] of [['reload',order],['reuse',order.slice().reverse()]]) {
        for (const variant of variants) schedule.push({slot:schedule.length+1, pair:pair+1, variant, condition});
    }
}
export const conditionName = key => key==='reload'?'鍋を再取得':'キャッシュ利用可';
export const read = slot => JSON.parse(localStorage.getItem(prefix+slot) || 'null');
export const write = (slot,row) => localStorage.setItem(prefix+slot,JSON.stringify(row));
export const preferences = () => read('conditions') || {desk:'weak',network:'Wi-Fi',device:'',note:''};
export function allRows(){ return schedule.map(x=>read(x.slot)).filter(Boolean); }
export const nextTrial = () => schedule.find(x=>read(x.slot)?.status!=='done');
export function outcome(row){
    const e=row.events || {};
    if (row.status!=='done') return '記録中';
    if (!Number.isFinite(e.placeButtonEnabledMs)) return '配置可能に未到達';
    if (!Number.isFinite(e.firstDishFrameMs)) return '鍋の描画に未到達';
    if (row.interrupted) return '途中で中断';
    if (e.placeButtonEnabledMs>=2000 || row.manual?.widthCm!=null && (row.manual.widthCm<23.75 || row.manual.widthCm>26.25) || row.manual?.driftAt30Cm>3) return '基準外';
    if (row.manual?.widthCm==null || row.manual?.driftAt30Cm==null) return '実寸・ずれ未確認';
    return '合格';
}

