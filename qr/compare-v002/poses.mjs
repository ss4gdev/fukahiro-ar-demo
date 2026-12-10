import {angleDegrees, projectedPlate} from './geometry.mjs';

export const modes = ['auto', 'sdk', 'corners'];

// v001 tracking.mjs smooth(). Each mode has its own previous displayed pose.
function smooth(previous, position, rotation, now) {
    if (!previous || now - previous.atMs > 220) return {position, rotation};
    let dot = previous.rotation.reduce((sum, v, i) => sum + v * rotation[i], 0);
    if (dot < 0) { rotation = rotation.map(v => -v); dot = -dot; }
    const distance = Math.hypot(...position.map((v,i) => v - previous.position[i]));
    const angle = 2 * Math.acos(Math.min(1,dot));
    const tau = distance > 0.008 || angle > 0.09 ? 12 : 65;
    const blend = 1 - Math.exp(-Math.max(1, now - previous.atMs) / tau);
    const p = position.map((v,i) => previous.position[i] + blend * (v - previous.position[i]));
    const q = rotation.map((v,i) => previous.rotation[i] + blend * (v - previous.rotation[i]));
    const length = Math.hypot(...q);
    return {position:p, rotation:q.map(v => v/length)};
}

export class PoseComparison {
    constructor(sideMeters, observe) {
        this.side = sideMeters;
        this.observe = observe;
        this.lanes = Object.fromEntries(modes.map(mode => [mode, {pose:null, lostAt:null}]));
        this.confirmed = null;
        this.urlSeen = null;
        this.lastCorner = null;
        this.lastNative = -Infinity;
        this.sequence = 0;
    }
    observation(data) {
        return {id:++this.sequence, ...data};
    }
    show(mode, event) {
        const lane = this.lanes[mode], prev = lane.pose;
        const filtered = smooth(prev, event.position, event.rotation, event.atMs);
        const projected = projectedPlate(filtered, event.projection);
        const update = {id:++this.sequence, mode, eventId:event.id, atMs:event.atMs,
            source:event.source, ...filtered, projection:event.projection, landmarksPx:projected.points,
            switchedAngleDeg:prev && prev.source !== event.source ? angleDegrees(prev.rotation, filtered.rotation) : null};
        lane.pose = update;
        lane.input = event;
        lane.confirmation = event.source === 'sdk' ? this.confirmed : null;
        lane.urlCheck = event.source === 'sdk' ? this.urlSeen : null;
        lane.outline = projected.outline;
        lane.lostAt = null;
        this.observe('updates', update);
    }
    sdk(data) {
        const event = this.observation({source:'sdk', ...data, confirmationId:this.confirmed?.id ?? null,urlCheckId:this.urlSeen?.id ?? null});
        event.sdkReject = event.reason || (!event.projection ? 'projection' : null);
        if (!event.sdkReject && (!this.urlSeen || event.atMs-this.urlSeen.sampledAtMs>400)) event.sdkReject='unconfirmed-url';
        event.autoReject = event.sdkReject;
        if (!event.autoReject && (!this.confirmed || event.atMs-this.confirmed.sampledAtMs>400)) event.autoReject='unconfirmed-corners';
        if (!event.autoReject && Math.hypot(...event.position.map((v,i)=>v-this.confirmed.position[i]))>this.side*0.45) event.autoReject='center-gate';
        this.observe('inputs', event);
        if (!event.autoReject) {this.lastNative=event.atMs; this.show('auto',event);}
        if (!event.sdkReject) this.show('sdk',event);
    }
    corners(data) {
        const event = this.observation({source:'corners', ...data});
        this.lastCorner = event;
        this.observe('inputs', event);
        if (event.reason === 'other-url') {
            this.confirmed = null;
            this.urlSeen = null;
            for (const mode of modes) this.hide(mode);
        }
        if (event.cornersPx) this.urlSeen=event;
        if (event.reason) return;
        this.confirmed = event;
        this.show('corners', event);
        if (this.lastNative < event.sampledAtMs) this.show('auto', event);
    }
    lost(atMs, sdkFrame) {
        this.observe('inputs', this.observation({source:'sdk-lost',atMs,sdkFrame}));
        for (const lane of Object.values(this.lanes)) {
            if (lane.pose?.source === 'sdk' && lane.lostAt === null) lane.lostAt = atMs;
        }
    }
    hide(mode) {
        Object.assign(this.lanes[mode], {pose:null, input:null, confirmation:null, urlCheck:null, outline:null, lostAt:null});
    }
    expire(atMs) {
        for (const mode of modes) {
            const lane = this.lanes[mode];
            const valid = mode==='sdk' ? this.urlSeen : this.confirmed;
            if (lane.pose && (!valid || atMs-valid.sampledAtMs > 400 ||
                atMs-lane.pose.atMs > 350 || (lane.lostAt !== null && atMs-lane.lostAt > 140))) this.hide(mode);
        }
    }
}
