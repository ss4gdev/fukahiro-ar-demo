import {LowContact} from '../../torafugu-nabe-set/20261212-nabe-desk-b-098-100/low-contact.mjs';

// Keep the placement frame separate from the short stereo history. When the
// estimated eye height drifts, two recent views can agree on a shifted table.
const silhouetteMm = 0;
const round = value => Math.round(value * 10) / 10;

function referencePoints(reference, stage, k, meters, contactMm) {
    const {view, frame} = reference;
    const points = [];
    const vertical = stage.up;
    const distance = stage.getPosition().clone().sub(view.p).dot(vertical) +
        (silhouetteMm + contactMm) / (1000 * meters);
    for (let y = 5; y < frame.h - 4; y += 4) {
        for (let x = 5; x < frame.w - 4; x += 4) {
            const ray = view.p.clone().set((x * 4 + 1 - k.cx) / k.fx, (k.cy - y * 4 - 1) / k.fy, -1);
            view.q.transformVector(ray, ray);
            const depth = distance / ray.dot(vertical);
            if (!(depth * meters > .1 && depth * meters < 2)) continue;
            const point = view.p.clone().addScaled(ray, depth);
            const radius = point.distance(stage.getPosition()) * meters;
            if (radius < .13 || radius > .55) continue;
            const sector = (x >= frame.w / 2 ? 1 : 0) + (y >= frame.h / 2 ? 2 : 0);
            points.push({point, sector, gray: frame.gray[y * frame.w + x]});
        }
    }
    return points;
}

function correlation(points, direction, height, frame, k) {
    const {gray, w, h} = frame;
    let n = 0, a = 0, b = 0, aa = 0, bb = 0, ab = 0;
    for (const {p, ref} of points) {
        const z = p.z + direction.z * height;
        if (z >= 0) continue;
        const x = (k.cx - 1 - k.fx * (p.x + direction.x * height) / z) / 4;
        const y = (k.cy - 1 + k.fy * (p.y + direction.y * height) / z) / 4;
        if (x < 0 || y < 0 || x >= w - 1 || y >= h - 1) continue;
        const left = Math.floor(x), top = Math.floor(y);
        const u = x - left, v = y - top, i = top * w + left;
        const upper = gray[i] + u * (gray[i + 1] - gray[i]);
        const lower = gray[i + w] + u * (gray[i + w + 1] - gray[i + w]);
        const value = upper + v * (lower - upper);
        a += value;
        b += ref;
        aa += value * value;
        bb += ref * ref;
        ab += value * ref;
        n++;
    }
    if (n < 15) return -1;
    const varA = aa - a * a / n, varB = bb - b * b / n;
    if (Math.min(varA, varB) < 8 * n) return -1;
    return (ab - a * b / n) / Math.sqrt(varA * varB);
}

// Project the same table points into the current frame at different offsets
// along the table normal. Independent regions must support the same height.
function matchedHeight(points, live, stage, k, meters, contactMm) {
    const inverse = live.view.inv;
    const direction = inverse.transformVector(stage.up).mulScalar(.001 / meters);
    const sectors = [[], [], [], []];
    for (const {point, sector, gray} of points) {
        sectors[sector].push({p: inverse.transformPoint(point), ref: gray});
    }
    const estimates = [];
    for (const sector of sectors) {
        const scores = [];
        for (let mm = -8; mm <= 40; mm += 2) {
            scores.push(correlation(sector, direction, mm - contactMm, live.frame, k));
        }
        const best = Math.max(...scores), index = scores.indexOf(best);
        if (best < .53 || index === 0 || index === scores.length - 1) continue;
        if (scores.some((s, i) => Math.abs(i - index) >= 4 && s > best - .055)) continue;
        estimates.push(2 * index - 8);
    }
    if (estimates.length < 2) return null;
    estimates.sort((x, y) => x - y);
    const center = estimates[estimates.length >> 1];
    const close = estimates.filter(x => Math.abs(x - center) <= 4);
    if (close.length < 2 || close.length * 2 <= estimates.length) return null;
    return close.reduce((a, b) => a + b, 0) / close.length;
}

export class StableContact extends LowContact {
    reset() {
        super.reset();
        this.reference = null;
        this.points = null;
        this.previousMatch = null;
        this.contactMm = 0;
    }

    gap() {
        super.gap();
        this.previousMatch = null;
    }

    observe(image, k, camera, stage, meters, time, exposure, source = 'native') {
        super.observe(image, k, camera, stage, meters, time, exposure, source);
        if (!this.current || source !== 'native') return;
        const live = this.history.at(-1);
        if (!live || live.view.time !== exposure) return;
        if (!this.reference) {
            this.reference = live;
            return;
        }
        const row = this.pending?.row;
        // A real placement error needs its own steady correction. Record
        // the first multiview estimate near placement before leaving it.
        if (!this.points && this.pose.viewAngleDeg < 15 && Number.isFinite(row?.consensusTargetMm)) {
            this.contactMm = row.consensusTargetMm;
        }
        if (Math.max(this.target, this.offset) < 5) return;
        this.points ??= referencePoints(this.reference, stage, k, meters, this.contactMm);
        const matched = matchedHeight(this.points, live, stage, k, meters, this.contactMm);
        if (matched === null) return;
        const last = this.previousMatch;
        this.previousMatch = {exposure, matched};
        if (!last || exposure - last.exposure > 500 || Math.abs(matched - last.matched) > 5) return;
        const limit = Math.max(0, (matched + last.matched) / 2);
        if (this.target <= limit + 1) return;
        this.target = limit;
        this.lastAccepted = exposure;
        const log = this.current.heightGuard ??= {updates: 0};
        log.updates++;
        log.lastMs = Math.round(time - this.began);
        log.lastTargetMm = round(limit);
        if (row) row.referenceHeightMm = round(limit);
    }
}
