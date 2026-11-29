// The media clock can tick on a stalled stream. Feed SLAM only when there
// is evidence of another picture, even when a WebKit callback is missing.
export function watchCameraFrames(video, processFrame, active,
    stats={nativeFrames:0,fallbackFrames:0,longestGapMs:0}) {
    const native = typeof video.requestVideoFrameCallback === 'function';
    let token, generation = 0, stopped = false;
    let lastDelivery = performance.now(), lastMedia, lastPresented, lastDecoded;
    let probing = false, previousPixels, lastNativeNotice = 0, lastArm = 0;
    const probe = document.createElement('canvas');
    probe.width = 24;
    probe.height = 18;
    const ctx = probe.getContext('2d', {willReadFrequently:true});
    const available = () => active() && !video.paused && video.readyState >= 2 && video.videoWidth > 0;
    function decoded() {
        const q = video.getVideoPlaybackQuality?.();
        if (q && q.totalVideoFrames > 0) return q.totalVideoFrames - q.droppedVideoFrames;
        return undefined;
    }
    function pictureChanged() {
        ctx.drawImage(video, 0, 0, probe.width, probe.height);
        const pixels = ctx.getImageData(0, 0, probe.width, probe.height).data;
        const old = previousPixels;
        previousPixels = pixels;
        if (!old) return false;
        // Identical decoded pictures produce identical pixels here. For
        // delivery monitoring even a faint change in one patch is evidence.
        return pixels.some((value, i) => value !== old[i]);
    }
    function deliver(now, meta, fallback) {
        stats.longestGapMs = Math.max(stats.longestGapMs, Math.round(now-lastDelivery));
        stats[fallback ? 'fallbackFrames' : 'nativeFrames']++;
        stats.framesSinceReset++;
        lastDelivery = now;
        processFrame(now, meta);
    }
    function request() {
        if (stopped || !native) return;
        const gen = generation;
        token = video.requestVideoFrameCallback((now, meta) => {
            if (gen !== generation || stopped) return;
            lastNativeNotice = performance.now();
            if (available()) {
                const count = decoded();
                const fresh = meta.mediaTime !== lastMedia ||
                    (Number.isFinite(meta.presentedFrames) && meta.presentedFrames !== lastPresented);
                // A fallback tick can already have processed this picture.
                const duplicate = probing && (count !== undefined ? count === lastDecoded : now-lastDelivery < 14);
                lastMedia = meta.mediaTime;
                lastPresented = meta.presentedFrames;
                if (fresh) {
                    lastDecoded = count;
                    probing = false;
                    previousPixels = undefined;
                    if (!duplicate) deliver(now, meta, false);
                    else lastDelivery = now;
                }
            }
            if (gen === generation) request();
        });
    }
    function poll() {
        if (!available()) return;
        const now = performance.now();
        if (native && !probing && now-lastDelivery < 150) return;
        probing = true;
        const count = decoded();
        // Some live streams implement the counter but leave it unchanged.
        // Advancing camera time alone would also pass on a frozen picture.
        const advanced = count !== undefined && lastDecoded !== undefined && count > lastDecoded;
        const fresh = advanced || pictureChanged();
        if (advanced) previousPixels = undefined;
        lastDecoded = count;
        if (fresh) {
            deliver(now, undefined, true);
            if (!stopped && native && now-Math.max(lastNativeNotice,lastArm) > 700) rearm();
        }
    }
    function rearm() {
        lastArm = performance.now();
        generation++;
        if (native) video.cancelVideoFrameCallback?.(token);
        request();
    }
    function reset() {
        lastDelivery = performance.now();
        lastMedia = lastPresented = previousPixels = undefined;
        lastDecoded = decoded();
        probing = false;
        stats.framesSinceReset = 0;
        rearm();
    }
    const pollTimer = setInterval(poll, 32);
    reset();
    return {reset, rearm, stop() {
        stopped = true;
        generation++;
        if (native) video.cancelVideoFrameCallback?.(token);
        clearInterval(pollTimer);
    }};
}
