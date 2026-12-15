// Use the actual display camera and the same tracking-image coordinates as the wood matcher.
const round = value => Math.round(value * 1000) / 1000;
const vector = v => [round(v.x), round(v.y), round(v.z)];
const mm = v => vector(v.mulScalar(1000));

export function samplePlacement(t, sourceRim, exposure) {
    const review = t.log.sizeReview ??= {samples: [], marks: []};
    const now = Math.round(performance.now() - t.began);
    const placement = t.log.contactReview.placements.length;
    const last = review.samples.at(-1);
    if (last?.placement === placement && now - last.ms < 100) return;

    const {camera, stage} = t.scene;
    const {fx, fy, cx, cy} = t.optics.intrinsics;
    const meters = t.anchor.meters;
    const scale = stage.getWorldTransform().getScale().x;
    const radius = sourceRim * scale / 2;
    const table = stage.getPosition().clone();
    const shift = t.contactReview.current?.appliedHeightMm ?? 0;
    const origin = table.clone().add(stage.up.clone().mulScalar(shift / (1000 * meters)));
    const right = stage.right.clone().mulScalar(radius);
    const view = camera.getWorldTransform().clone().invert();
    function project(point) {
        const p = view.transformPoint(point);
        if (p.z >= -0.0001) return null;
        return [round(cx - fx * p.x / p.z), round(cy + fy * p.y / p.z)];
    }
    const leftPx = project(origin.clone().sub(right));
    const rightPx = project(origin.clone().add(right));
    const depth = t.photoDrawing ? null : t.log.depthStability?.latest;
    const rotation = camera.getRotation();
    const row = {
        ms: now, exposureMs: Math.round(exposure - t.began), placement,
        source: t.photoDrawing ? t.photoSource : 'native',
        cameraFromTableMm: mm(camera.getPosition().clone().sub(table).mulScalar(meters)),
        cameraRotation: [...vector(rotation), round(rotation.w)], tableNormal: vector(stage.up),
        modelScale: scale, metersPerMapUnit: meters, configuredWidthCm: round(radius * 200 * meters),
        centerPx: project(origin), leftPx, rightPx,
        projectedDiameterPx: leftPx && rightPx ? round(Math.hypot(leftPx[0]-rightPx[0], leftPx[1]-rightPx[1])) : null,
        appliedHeightMm: shift, woodHeight: t.contactReview.latest?.centralSilhouetteAboveWoodMm ?? null,
        woodSampleMs: t.contactReview.latest?.ms ?? null,
        depthAdjustmentMm: depth?.appliedMm ?? 0, woodMatches: depth?.inliers ?? null
    };
    // Retain the first observation and recent history even in a long session.
    if (review.samples.length >= 600) review.samples.splice(1, 1);
    review.samples.push(row);
    for (const mark of review.marks) {
        if (mark.placement === placement && now >= mark.ms && now - mark.ms <= 1500) mark.after.push(row);
    }
}

export function markPlacement(t, kind) {
    const review = t.log.sizeReview ??= {samples: [], marks: []};
    const ms = t.log.visualMarks.at(-1).ms;
    const placement = t.log.contactReview.placements.length;
    const before = review.samples.filter(row => row.placement === placement && ms - row.ms <= 1500);
    review.marks.push({kind, ms, placement, before, after: []});
}
