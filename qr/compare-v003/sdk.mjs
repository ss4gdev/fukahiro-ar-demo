import WAS, {ANCHOR_TYPE_CENTER,CAMERA_MODE_ENVIRONMENT,EVENT_DETECTED,EVENT_POSE,EVENT_LOST,EVENT_FRAME,PROJECT_MODE_QR,TRIGGER_MODE_QR} from '../vendor/webar-1.0.26.mjs';
import {displayProjection} from '../compare-v002/geometry.mjs';
import {targetUrl} from './record.mjs';

const example='https://raw.githubusercontent.com/WebAR-Studio/open-webar-sdk/d625e58dc9d64df87dd72782833478ae10dbd3df/templates/qr-tracking/.env.example';
export function createTracker({host,log,side,signal}) {
    const engine=new WAS();
    let init,frame=0;
    function event(rows, source) {
        if (signal.aborted) return;
        for (const row of rows) {
            const data={source,triggerId:row.triggerId,sdkFrame:frame};
            if (row.triggerId!==1) { log.reject('other-trigger',data); continue; }
            log.input('sdk-event',data);
            if (source==='EVENT_LOST') { log.lost('sdk-lost',data); continue; }
            if (source==='EVENT_DETECTED') log.found(data);
            else if (!log.tracked) {log.reject('pose-outside-detection',data);continue;}
            const p=row.positionVector, q=row.rotationQuaternion, size=engine.getTriggerSize(1)?.width;
            const projection=displayProjection(row.cameraParams,engine.getViewportSizes(),row.projectionMatrix,host.clientWidth,host.clientHeight);
            if (!p || !q || !Number.isFinite(size) || size<=0 || !projection) { log.reject('missing-pose-or-projection',data); continue; }
            const norm=Math.hypot(q.x,q.y,q.z,q.w);
            if (!(norm>0.5)) {log.reject('invalid-rotation',data);continue;}
            log.update([p.x,p.y,p.z].map(v=>v*side/size),[q.x,q.y,q.z,q.w].map(v=>v/norm),projection,data);
        }
    }
    return {
        async start() {
            const response=await fetch(example,{signal});
            if (!response.ok) throw Error('SDKの公開デモ設定を読み込めません。');
            const key=(await response.text()).match(/^VITE_API_KEY\s*=\s*([^\r\n]+)/m)?.[1].trim().replace(/^['"]|['"]$/g,'');
            signal.throwIfAborted();
            if (!key) throw Error('SDKの公開デモ設定を確認できません。');
            init=engine.init({apiKey:key,container:host,mode:PROJECT_MODE_QR,cameraMode:CAMERA_MODE_ENVIRONMENT,fov:45,
                triggers:[{id:1,mode:TRIGGER_MODE_QR,source:targetUrl,qrText:targetUrl}],anchor:ANCHOR_TYPE_CENTER,isMultiTracking:false});
            await init;
            signal.throwIfAborted();
            log.trial.engine={name:'WebAR-Studio',version:'1.0.26',triggerId:1,multiTracking:false,poseSource:'SDK events only',frames:0};
            await Promise.all([
                engine.on(EVENT_DETECTED,rows=>event(rows,'EVENT_DETECTED')),
                engine.on(EVENT_POSE,rows=>event(rows,'EVENT_POSE')),
                engine.on(EVENT_LOST,rows=>event(rows,'EVENT_LOST')),
                engine.on(EVENT_FRAME,()=>{log.trial.engine.frames=++frame;})
            ]);
        },
        async close() {
            if (!init) return;
            try {await init;} catch {}
            try {await engine.dispose();} catch {}
        }
    };
}
