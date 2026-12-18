const element = id => document.getElementById(id);

function onScreen(button) {
    if (document.hidden || !button.getClientRects().length) return false;
    const box = button.getBoundingClientRect();
    if (box.bottom <= 0 || box.right <= 0 || box.top >= innerHeight || box.left >= innerWidth) return false;
    const style = getComputedStyle(button);
    return style.visibility === 'visible' && style.opacity !== '0';
}

function waitingHint(t) {
    if (t.suspended || !element('resume-camera').hidden) return '「カメラを再開」を押してください。';
    if (t.log.events.cameraPlayingMs == null) return 'カメラの最初の映像を待っています。';
    if (!t.hit?.visual && !t.observedTable) return '置きたい場所の木目を画面中央に映してください。';
    if (!(t.metric?.mapMeters > 0)) return '机までの距離を確認中です。同じ木目に向けてスマホを少し横へ動かし、戻してください。';
    if (!t.ready) return '料理のデータを読み込んでいます。';
    if (t.contactFailure === 'too-close' && performance.now()-t.lastPose <= 220) return '同じ木目を映したまま、スマホを少し机から離してください。';
    return '同じ木目を中央に映したまま、机面の確認をお待ちください。';
}

export function revealPlacement(t) {
    const button=element('place'), hint=element('trial-hint');
    if(button.disabled){
        hint.textContent=waitingHint(t);
        hint.hidden=false;
        element('bottom').setAttribute('data-trial-guidance','');
    }
    button.hidden=false;
}

export function observeTrial(t) {
    const button = element('place'), hint = element('trial-hint');
    const timing = t.log.presentation = {
        clock: 'performance.now relative to trial start',
        startPerformanceMs: t.began, startActionPerformanceMs:t.startActionAt, startAction:t.startAction, cameraRequestMs:null, permissionTapMs: null,
        permissionReference: 'getUserMedia resolved', streamResolvedMs: null,
        visibleMs: null, enabledMs: null, firstDrawMs: null
    };
    t.log.visualMarks = [];
    let raf;
    const frame = () => {
        const shown = !t.placed && onScreen(button);
        if (shown) {
            const elapsed = performance.now() - t.began;
            timing.visibleMs ??= elapsed;
            if (!button.disabled) timing.enabledMs ??= elapsed;
        }
        const lost = t.placed && !t.wasDrawn && !!t.anchor?.loss;
        const note = lost ? '料理が見えなくなりました。「置き直す」を押し、置きたい場所の木目を映してください。' :
            shown && button.disabled ? waitingHint(t) : '';
        if (hint.textContent !== note) hint.textContent = note;
        hint.hidden = !note;
        element('bottom').toggleAttribute('data-trial-guidance', !!note);
        element('mark-gone').hidden = !t.placed;
        raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    t.cleanup.push(() => {
        cancelAnimationFrame(raf);
        hint.hidden = true;
        element('bottom').removeAttribute('data-trial-guidance');
        element('mark-gone').hidden = true;
    });
}

export function endObservation(t, reason) {
    const p = t.log.presentation;
    const times = {buttonVisible:p.visibleMs, buttonEnabled:p.enabledMs, firstDish:p.firstDrawMs};
    p.milestones = Object.fromEntries(Object.entries(times).map(([key,ms]) => [key, {
        status: ms == null ? 'not-reached' : 'reached', trialMs: ms,
        sinceStartActionMs:ms == null ? null : t.began + ms - t.startActionAt,
        sinceCameraRequestMs:ms == null || p.cameraRequestMs == null ? null : ms - p.cameraRequestMs,
        sinceStreamMs: ms == null || p.streamResolvedMs == null ? null : ms - p.streamResolvedMs
    }]));
    p.progress = {
        stream: p.streamResolvedMs != null, decodedCamera: t.log.events.cameraPlayingMs != null,
        table: !!(t.hit?.visual || t.observedTable || t.log.events.tableMs != null || t.log.grain?.firstTableMs != null || t.placed),
        scale: t.log.comparison?.windows?.scaleMs != null, model: !!t.ready,
        placed: t.log.events.placedMs != null
    };
    p.endReason = reason || (p.firstDrawMs == null ? 'ended-before-first-draw' : 'ended-after-draw');
}

export function markVisual(t, kind) {
    if (!t?.placed) return;
    const now = performance.now();
    t.log.visualMarks.push({kind, ms:now - t.began, drawing:t.wasDrawn === true,
        source:t.wasDrawn ? (t.photoDrawing ? t.photoSource : 'native') : 'hidden',
        lastExposureMs:Number.isFinite(t.lastDrawnExposure) ? t.lastDrawnExposure - t.began : null,
        trackingLoss:t.anchor?.loss?.reason ?? null});
    if (kind !== 'gone' && t.wasDrawn) t.contactReview.mark(now,kind);
    t.deskPhotos?.mark?.(kind,now);
}
