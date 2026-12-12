import {SideContact} from '../20261211-nabe-desk-b-086-088/side-contact.mjs';

export class ViewContact extends SideContact {
    updateSide(pose, row, exposure) {
        super.updateSide(pose, row, exposure);
        const last = this.sideSupport;
        if (!last || !this.supportedDown || pose?.phase !== 'side' || pose.source !== 'native') return;
        if (exposure - last.at < 1000 || this.offset >= -.35) return;
        if (Math.abs(pose.sideCm - last.side) <= 2 && Math.abs(pose.viewAngleDeg - last.angle) <= 3) return;

        // A past view justified lowering the dish. Its evidence is stale in this view.
        // Return the rendered child to the native anchor at the existing bounded rate.
        this.supportedDown = false;
        this.positive = [];
        this.floor = 0;
        this.target = Math.max(0, this.target);
        const diag = this.current.sideCorrection ??= {releases: 0, maxLiftMm: 0};
        if (!this.releasing) diag.releases++;
        this.releasing = this.release = true;
        if (row) row.sideFloorMm = 0;
    }
}
