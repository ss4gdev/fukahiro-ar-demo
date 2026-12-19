// Projections use the tracking image's pixel coordinates, not CSS pixels.
// Save projected coordinates around manual marks and immediately before a loss.
const round = value => Math.round(value * 1000) / 1000;
const vector = v => [round(v.x), round(v.y), round(v.z)];
const mm = v => vector(v.mulScalar(1000));
const windowMs = 1500;
const history = new WeakMap();

function session(t) {
    const placement = t.log.contactReview.placements.length;
    let state = history.get(t);
    if (!state || state.placement !== placement) {
        state = {placement, frames: [], pending: [], raw: null, index: 0};
        history.set(t, state);
    }
    return state;
}

// Capture immediately before the drawing-pose filters. Never keep a mutable
// reference to the camera transform or reuse one from a different exposure.
export function captureRawPose(t, exposure) {
    session(t).raw = {exposure, view: t.scene.camera.getWorldTransform().clone().invert()};
}

export function samplePlacement(t, sourceRim, exposure) {
    const review = t.log.sizeReview ??= {samples: [], marks: []};
    const state = session(t);
    const placement = state.placement;
    const frameTime = performance.now() - t.began;
    const now = Math.round(frameTime);
    const {camera, stage} = t.scene;
    const {fx, fy, cx, cy} = t.optics.intrinsics;
    const meters = t.anchor.meters;
    const scale = stage.getWorldTransform().getScale().x;
    const radius = sourceRim * scale / 2;
    const table = stage.getPosition().clone();
    const shift = t.contactReview.current?.appliedHeightMm ?? 0;
    const origin = table.clone().add(stage.up.clone().mulScalar(shift / (1000 * meters)));
    const right = stage.right.clone().mulScalar(radius);
    const leftEdge = origin.clone().sub(right);
    const rightEdge = origin.clone().add(right);
    function project(view, point) {
        const p = view.transformPoint(point);
        if (p.z >= -0.0001) return null;
        return [round(cx - fx * p.x / p.z), round(cy + fy * p.y / p.z)];
    }
    const view = camera.getWorldTransform().clone().invert();
    const centerPx = project(view, origin);
    const leftPx = project(view, leftEdge);
    const rightPx = project(view, rightEdge);
    const depth = t.photoDrawing ? null : t.log.depthStability?.latest;
    const exposureMs = round(exposure - t.began);
    const source = t.photoDrawing ? t.photoSource : (t.deskPhotos?.corrected ? 'native-wood' : 'native');
    const previous = state.frames.at(-1);
    const raw = state.raw?.exposure === exposure ? state.raw.view : null;
    state.raw = null;
    const frame = {
        frame: ++state.index, ms: frameTime, exposureMs, source,
        returnAdjusted:t.returnAppliedAt===exposure,
        rangeStartedMs:t.log.rangeMarks?.at(-1)?.placement===placement?t.log.rangeMarks.at(-1).ms:null,
        switchedFrom: previous && previous.source !== source ? previous.source : null,
        resumed: !!previous && !t.wasDrawn,
        centerPx, leftPx, rightPx, appliedHeightMm: shift,
        depthAdjustmentMm: depth?.appliedMm ?? 0,
        // Use identical rim geometry in both views to isolate the camera filters.
        rawCenterPx: raw && project(raw, origin),
        rawLeftPx: raw && project(raw, leftEdge),
        rawRightPx: raw && project(raw, rightEdge)
    };
    state.frames.push(frame);
    while (state.frames[0].ms < frameTime - windowMs) state.frames.shift();
    while (state.pending.length && frameTime - state.pending[0].ms > windowMs) state.pending.shift();
    for (const mark of state.pending) mark.framesAfter.push(frame);

    // Preserve the established 100 ms sampling cadence and field names for
    // width, height and placement comparisons across studies.
    const last = review.samples.at(-1);
    if (last?.placement === placement && now - last.ms < 100) return;
    const rotation = camera.getRotation();
    const row = {
        ms: now, exposureMs: Math.round(exposure - t.began), placement,
        source: t.photoDrawing ? t.photoSource : 'native',
        cameraFromTableMm: mm(camera.getPosition().clone().sub(table).mulScalar(meters)),
        cameraRotation: [...vector(rotation), round(rotation.w)], tableNormal: vector(stage.up),
        modelScale: scale, metersPerMapUnit: meters, configuredWidthCm: round(radius * 200 * meters),
        centerPx, leftPx, rightPx,
        projectedDiameterPx: leftPx && rightPx ? round(Math.hypot(leftPx[0]-rightPx[0], leftPx[1]-rightPx[1])) : null,
        appliedHeightMm: shift, woodHeight: t.contactReview.latest?.centralSilhouetteAboveWoodMm ?? null,
        woodSampleMs: t.contactReview.latest?.ms ?? null,
        depthAdjustmentMm: depth?.appliedMm ?? 0, woodMatches: depth?.inliers ?? null
    };
    if (review.samples.length >= 600) review.samples.splice(1, 1);
    review.samples.push(row);
    for (const mark of state.pending) if (now >= mark.ms && now - mark.ms <= windowMs) mark.after.push(row);
}

export function lossWindow(t, hiddenMs) {
    const state = history.get(t);
    if (!state || state.placement !== t.log.contactReview?.placements?.length) return [];
    return state.frames.filter(f => f.ms >= hiddenMs-windowMs && f.ms <= hiddenMs+1).map(f => ({
        frame:f.frame,ms:Math.round(f.ms),exposureMs:f.exposureMs,source:f.source,
        rawCenterPx:f.rawCenterPx,centerPx:f.centerPx,leftPx:f.leftPx,rightPx:f.rightPx
    }));
}

export function markPlacement(t, kind) {
    const review = t.log.sizeReview ??= {samples: [], marks: []};
    const state = session(t);
    const ms = t.log.visualMarks.at(-1).ms;
    const placement = state.placement;
    const before = review.samples.filter(row => row.placement === placement && ms - row.ms <= windowMs);
    const framesBefore = state.frames.filter(f => ms - f.ms <= windowMs);
    const mark = {kind, ms, placement, before, after: [], framesBefore, framesAfter: [],
        lastDraw:t.lastDrawInfo??null, lastFrameCheck:t.lastFrameCheck??null,
        lastKnownPoseMs:Number.isFinite(t.lastPose)?round(t.lastPose-t.began):null};
    review.marks.push(mark);
    state.pending.push(mark);
}
