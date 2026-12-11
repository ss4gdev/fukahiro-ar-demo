import {stageAt, stages} from '../compare-v002/record.mjs';
import {projectedPlate} from '../compare-v002/geometry.mjs';

export {stageAt, stages};
export const series = ['inputs', 'updates', 'frames', 'marks'];
export const methods = {sdk:'SDK直接表示', zxing:'ZXing 四隅', opencv:'OpenCV 特徴点追跡', image:'8th Wall 画像追跡'};
export const dishes = {nabe:'とらふぐ鍋セット', tessa:'てっさ 湯引き'};
export const targetUrl = 'https://ss4gdev.github.io/fukahiro-ar-demo/qr/';

export function newTrial(method, dish, device, measured) {
    const now = performance.now();
    return {schema:'fukahiro.qr.single-method/1', version:'20261211-qr-four-v003', build:'v003', id:crypto.randomUUID(),
        method, methodName:methods[method], dish, dishName:dishes[dish], device,
        marker:{url:targetUrl, blackWidthMeasuredCm:measured, blackWidthUsedCm:measured ?? 10, plateReferenceCm:25},
        startedAt:new Date().toISOString(), timeOriginUnixMs:performance.timeOrigin, startedMs:now, measureStartedMs:null,
        endedMs:null, status:'recording', stages, inputs:[], updates:[], frames:[], marks:[{kind:'camera-requested',atMs:now}], notes:{}};
}

// Track detection independently from accepted poses and actual presentation at prerender.
export class ObservationLog {
    constructor(trial) { this.trial=trial; this.tracked=false; this.acquired=false; this.pose=null; this.active=true; }
    input(kind, data={}) {
        if (!this.active) return;
        const row={...data, id:this.trial.inputs.length+1, kind, atMs:performance.now()};
        this.trial.inputs.push(row);
        return row;
    }
    found(data={}) {
        if (!this.active || this.tracked) return;
        this.input(this.acquired?'redetected':'detected',data);
        this.tracked=true; this.acquired=true;
    }
    reject(reason, data={}) { this.input('rejected',{...data,reason}); }
    lost(reason, data={}) {
        if (!this.tracked) return;
        this.input('lost',{...data,reason}); this.pose=null; this.tracked=false;
    }
    update(position, rotation, projection, data={}) {
        if (!this.active) return;
        if (!projection || !position?.every(Number.isFinite) || !rotation?.every(Number.isFinite) || position[2]>=0) {
            this.reject('invalid-projected-pose',data); return;
        }
        this.found(data);
        const event=this.input('pose',data);
        const landmarksPx=projectedPlate({position,rotation},projection).points;
        this.pose={id:this.trial.updates.length+1,eventId:event.id,atMs:event.atMs,position,rotation,projection,landmarksPx};
        this.trial.updates.push(this.pose);
    }
}
export function mark(trial, kind, extra={}) {
    const atMs=performance.now();
    const stage=trial.measureStartedMs===null?null:stageAt(atMs-trial.measureStartedMs)?.key ?? null;
    trial.marks.push({kind,atMs,stage,...extra});
}
export function summary(trial) {
    const shown=trial.marks.filter(e=>e.kind==='display-start'||e.kind==='display-resumed');
    const cue=trial.marks.find(e=>e.kind==='cue'&&e.stage==='recovery');
    const manual=trial.marks.find(e=>e.kind==='user-qr-returned');
    const references=[cue,manual].filter(Boolean).map(e=>e.atMs);
    const coveredAndHidden=trial.frames.some(f=>f.stage==='covered' && f.updateId===null);
    const resumed=coveredAndHidden && references.length ? shown.find(e=>e.atMs>=Math.min(...references)) : null;
    return {everDisplayed:shown.length>0, recoveryCueAtMs:cue?.atMs ?? null, manualReturnAtMs:manual?.atMs ?? null,
        firstDisplayAfterReturnAtMs:resumed?.atMs ?? null,
        returnFromCueMs:resumed && cue ? resumed.atMs-cue.atMs : null,
        returnFromManualMs:resumed && manual ? resumed.atMs-manual.atMs : null,
        stages:stages.map(({key})=>{
            const frames=trial.frames.filter(f=>f.stage===key);
            return {stage:key,frames:frames.length,visibleFrames:frames.filter(f=>f.updateId!==null).length};
        })};
}
export function jsonFile(trial) {
    const report={...trial,summary:summary(trial),definitions:{
        time:'Milliseconds on performance.now(), with timeOriginUnixMs. measureStartedMs starts the motion guide. null means unavailable.',
        coordinates:'Camera space in metres, +X right, +Y up, -Z forward, quaternion [x,y,z,w]. CSS pixels from viewport top left.',
        landmarks:'Nominal points on the printed plane in order [QR center, plate left, right, top, bottom]; outer diameter 25 cm.',
        frames:'PlayCanvas prerender sample; updateId points to updates, null means hidden. Detection is an engine observation and display is a rendered-frame transition.',
        recovery:'The cue and all user-qr-returned taps are independent. With a hidden frame during cover, compare the first display transition after the earlier return reference to both times. A negative interval means the tap or cue followed the display; null means unavailable.'
    }};
    const file='fukahiro-qr-v003-'+trial.method+'-'+trial.dish+'-'+trial.startedAt.replace(/[:.]/g,'-')+'-'+trial.id.slice(0,8)+'.json';
    return new File([JSON.stringify(report)],file,{type:'application/json'});
}
