const study = 'desk-b-107-109';

function withinWidth(value) {
    return Number.isFinite(value) && value >= 23.75 && value <= 26.25;
}

export function showConditionResults(panel, history, version, desk, last) {
    const params = new URL(location.href).searchParams;
    const cond = {
        desk,
        table: params.get('table') || '外出中1 黒めの木目調',
        light: params.get('light') || '通常',
        load: params.get('load') || 'cold'
    };
    let device = last?.review?.deviceGroup;
    try {
        device ??= localStorage.getItem('nabe-review-device');
    } catch {}
    device ??= history.find(t => t.appTrial?.study === study)?.review?.deviceGroup;
    const key = 'fukahiro:' + JSON.stringify([study, version, device ?? null, cond]);
    let saved = [];
    try {
        const value = JSON.parse(localStorage.getItem(key));
        if (Array.isArray(value)) saved = value;
    } catch {}
    const byId = new Map(saved.map(row => [row.id, row]));
    for (const trial of [...history, last]) {
        if (!trial || typeof trial.id !== 'string' || trial.appTrial?.study !== study ||
            trial.appTrial.algorithm !== version || trial.desk !== desk || !Number.isFinite(trial.endMs)) continue;
        const r = trial.review;
        if (!r || r.tableGroup !== cond.table || r.lightGroup !== cond.light ||
            r.requestedLoad !== cond.load || (device && r.deviceGroup !== device)) continue;

        byId.set(trial.id, {
            id: trial.id,
            button: trial.presentation?.milestones?.buttonVisible?.sinceStreamMs ?? null,
            drawn: Number.isFinite(trial.events?.firstDishFrameMs),
            width: trial.manual?.widthCm ?? null,
            returnWidth: trial.manual?.returnWidthCm ?? null,
            drift: trial.manual?.driftAt30Cm ?? null,
            shakeMarked: trial.visualMarks?.some(m => m.kind === 'shake') ?? false,
            hasFeedback: !!trial.manual?.feedbackText
        });
    }

    const rows = [...byId.values()].sort((a, b) => a.id.localeCompare(b.id)).slice(-10);
    panel.hidden = !rows.length;
    if (!rows.length) return;
    const times = rows.map(r => r.button).filter(Number.isFinite);
    const worst = times.length === rows.length ? (Math.max(...times) / 1000).toFixed(3) + '秒' : '未到達を含む';
    const drifts = rows.map(r => r.drift).filter(v => Number.isFinite(v) && v >= 0);
    const initial = rows.filter(r => Number.isFinite(r.width));
    const paired = initial.filter(r => Number.isFinite(r.returnWidth));
    const stable = paired.filter(r => Math.abs(r.width - r.returnWidth) <= 1);
    const lines = [
        '同じ条件で直近' + rows.length + '回のうち、鍋を表示 ' + rows.filter(r => r.drawn).length + '回',
        '「震えた」を押した試行　' + rows.filter(r => r.shakeMarked).length + '/' + rows.length + '回',
        '配置直後の外幅が範囲内　' + (initial.length ? initial.filter(r => withinWidth(r.width)).length + '/' + initial.length + '回' : '未入力'),
        '戻った後の幅の差が1 cm以内　' + (paired.length ? stable.length + '/' + paired.length + '回' : '未入力'),
        '横30 cmでのずれ　' + (drifts.length ? '最大' + Math.max(...drifts).toFixed(2) + ' cm（' + drifts.length + '回）' : '未入力'),
        'カメラ取得完了からボタン表示の最遅 ' + worst + ' ／ 自由記述 ' + rows.filter(r => r.hasFeedback).length + '件'
    ];
    panel.textContent = lines.join('\n');
    try {
        localStorage.setItem(key, JSON.stringify(rows));
    } catch {}
}
