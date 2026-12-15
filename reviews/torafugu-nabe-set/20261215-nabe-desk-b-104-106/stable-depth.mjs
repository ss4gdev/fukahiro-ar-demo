import {LocalDesk} from '../20261208-nabe-desk-recovery-v074/local-desk.mjs';
import {sampleImage} from '../20261207-nabe-startup-070-072/corners.mjs';
import {fitFrame} from '../20261211-nabe-desk-b-089-091/patches.mjs';

const rounded = mm => Math.round(mm * 10) / 10;

// Freeze a photograph taken at placement. A drifted pose must not become
// the reference for later passes over the same wood.
function capture(image, k, camera, stage, meters, exposure) {
    const desk = new LocalDesk({captured:0, maxPatches:0});
    desk.observe(image, k, camera, stage, meters, exposure);
    return desk.refs[0];
}

function measure(ref, image, k, camera, axis, distance, meters, offset) {
    const rotation = camera.getRotation();
    // Restrict comparisons to views with some overlap with the original.
    if (Math.abs(rotation.dot(ref.view.q)) < .965 || distance < .55*ref.depth ||
        distance > 1.5*ref.depth || axis.dot(ref.normal) < .44) return null;

    const position = camera.getPosition();
    const frame = sampleImage(image);
    // Search at the native distance first. The second hypothesis can recover
    // a large depth jump when the dish returns to its original size in view.
    const guesses = [0, ref.depth - distance];
    if (Math.abs(offset) > 10) guesses.unshift(offset/(1000*meters));
    for (const delta of guesses) {
        const guess = position.clone().addScaled(axis, delta);
        const fit = fitFrame([ref], frame, k, guess, rotation, 5, meters, true, true);
        if (!fit || fit.count < 11) continue;
        // Subsampling the image biases even an identical view by up to a
        // pixel per axis. Allow that tolerance only with broad support.
        const tolerance = fit.count >= 24 ? Math.SQRT2 : 1.25;
        if (fit.medianErrorPx > tolerance) continue;
        const shift = fit.p.clone().sub(position);
        const radial = shift.dot(axis);
        const lateral = shift.addScaled(axis, -radial).length() * meters;
        if (lateral > .012 || Math.abs(radial) > .4*distance || Math.abs(radial)*meters > .22) continue;
        return {mm:1000*radial*meters, inliers:fit.count, residualPx:fit.medianErrorPx};
    }
    return null;
}

export class StableDepth {
    constructor(log) {
        this.log = log;
        log.referencePoints = log.checks = log.accepted = 0;
        this.gap();
    }

    gap() {
        this.lastExposure = this.checkedAt = this.supportedAt = -Infinity;
        this.offset = this.target = 0;
        this.previous = null;
    }

    apply(image, k, camera, stage, meters, exposure) {
        const dt = Math.max(0, Math.min(100, exposure - this.lastExposure));
        this.lastExposure = exposure;
        const axis = camera.getPosition().clone().sub(stage.getPosition());
        const distance = axis.length();
        axis.normalize();
        const log = this.log;
        if (exposure - this.checkedAt >= 85) {
            this.checkedAt = exposure;
            if (!this.captured) {
                this.captured = true;
                this.ref = capture(image, k, camera, stage, meters, exposure);
                if (this.ref) log.referencePoints = this.ref.points.length + this.ref.reserve.length;
            } else if (this.ref) {
                const fit = measure(this.ref, image, k, camera, axis, distance, meters, this.offset);
                log.checks++;
                const previous = this.previous;
                this.previous = fit && {...fit, exposure};
                if (fit && previous && exposure - previous.exposure < 260 &&
                    Math.abs(fit.mm - previous.mm) <= 7) {
                    this.target = Math.abs(fit.mm) < 8 ? 0 : (fit.mm + previous.mm) / 2;
                    this.supportedAt = exposure;
                    log.accepted++;
                }
            }
        }

        // Only adjust the drawing camera, never the map, placement or model
        // scale. Unsupported offsets dissipate when the viewpoint changes.
        if (exposure - this.supportedAt > 250) this.target = 0;
        const step = .32 * dt;
        this.offset += Math.max(-step, Math.min(step, this.target - this.offset));
        if (this.offset) camera.setPosition(camera.getPosition().clone().addScaled(axis, this.offset/(1000*meters)));
        log.latest = {
            exposure:Math.round(exposure), referencePoints:log.referencePoints,
            inliers:this.previous?.inliers ?? 0, targetMm:rounded(this.target),
            appliedMm:rounded(this.offset), residualPx:this.previous?.residualPx ?? null
        };
        return log.latest;
    }
}
