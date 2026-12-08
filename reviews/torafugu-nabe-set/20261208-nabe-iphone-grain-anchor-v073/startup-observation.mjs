import {FirstSlide as Startup} from '../20261207-nabe-startup-070-072/first-slide.mjs';

// Record where a common run of photographed wood and calibrated poses breaks.
// The v072 methods still make every startup decision.
export class FirstSlide extends Startup {
    constructor(...args) {
        super(...args);
        this.log.woodContinuity = {
            referenceAttempts: 0, emptyReferences: 0, replacedTrackedReferences: 0,
            longestReferenceMs: 0, opticalRejected: {}, longestMappedRun: 0,
            longestMappedSpanMs: 0, samples: []
        };
    }
    capture(image, time) {
        super.capture(image, time);
        const track = this.track;
        if (track?.rows.length > 1) {
            const duration = Math.round(track.rows.at(-1).time - track.start);
            this.log.woodContinuity.longestReferenceMs = Math.max(this.log.woodContinuity.longestReferenceMs, duration);
        }
    }
    startTrack(frame, time, orientation, image) {
        const stats = this.log.woodContinuity;
        const previous = this.track;
        if (previous && previous.rows.length > 1) {
            stats.replacedTrackedReferences++;
            const duration = previous.rows.at(-1).time - previous.start;
            stats.longestReferenceMs = Math.max(stats.longestReferenceMs, Math.round(duration));
        }
        super.startTrack(frame, time, orientation, image);
        stats.referenceAttempts++;
        if (!this.track) stats.emptyReferences++;
    }
    optical(reference, row, intrinsics) {
        const result = super.optical(reference, row, intrinsics);
        if (!result) {
            const first = reference.orientation, current = row.orientation;
            let reason = 'rotation-plane-or-patch-flow';
            if (!first?.q || !current?.q) reason = 'missing-synchronized-attitude';
            else if (first.source !== current.source) reason = 'attitude-source-changed';
            const counts = this.log.woodContinuity.opticalRejected;
            counts[reason] = (counts[reason] || 0) + 1;
        }
        return result;
    }
    calibration(rows, intrinsics) {
        const result = super.calibration(rows, intrinsics);
        const stats = this.log.woodContinuity;
        let count = 0, first, last;
        for (const row of rows) {
            if (!row.map) continue;
            first ??= row.time;
            last = row.time;
            count++;
        }
        const spanMs = count ? Math.round(last - first) : 0;
        stats.longestMappedRun = Math.max(stats.longestMappedRun, count);
        stats.longestMappedSpanMs = Math.max(stats.longestMappedSpanMs, spanMs);
        const reason = result ? 'supported' : this.calibrationReason;
        const ms = Math.round(this.lastTime - this.began), previous = stats.samples.at(-1);
        if (stats.samples.length < 150 && (!previous || previous.reason !== reason ||
                Math.min(previous.mapped, 4) !== Math.min(count, 4) || ms - previous.ms >= 220)) {
            stats.samples.push({ms, optical: rows.length, mapped: count, spanMs, reason});
        }
        return result;
    }
}
