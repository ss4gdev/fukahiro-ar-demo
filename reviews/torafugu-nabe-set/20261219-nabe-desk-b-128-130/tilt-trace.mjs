// DeviceOrientation samples describe the phone, not the camera's height.
// With the screen facing upward the rear optical axis points down.
const rad=Math.PI/180,deg=v=>Math.round(Math.asin(Math.max(-1,Math.min(1,v)))/rad*10)/10;
export function sampleTilt(t,time,now){
    t.observedTilt=null;
    const trace=t.log.tiltTrace??={sampleIntervalMs:70,samples:[],truncated:false};
    if(time-(t.lastTiltTime??-Infinity)<trace.sampleIntervalMs)return;
    if(trace.samples.length>=3600){trace.truncated=true;return;}
    t.lastTiltTime=time;
    const m=t.tilt,age=now-m?.time;
    const ok=age>=0&&age<=250&&Number.isFinite(m?.beta)&&Number.isFinite(m?.gamma);
    t.observedTilt={exposureMs:Math.round(time-t.began),ageMs:Number.isFinite(age)?Math.round(age):null,
        deviceDownDeg:ok?deg(Math.cos(m.beta*rad)*Math.cos(m.gamma*rad)):null,
        placed:!!t.placed,source:null,renderDownDeg:null,centerElevationDeg:null};
    trace.samples.push(t.observedTilt);
}
export function drawnTilt(t,camera,stage){
    const s=t.observedTilt;
    if(!s)return;
    s.placed=!!t.placed;
    s.source=t.lastDrawInfo.source;
    s.renderDownDeg=deg(-camera.forward.dot(stage.up));
    s.centerElevationDeg=Math.round(t.lastDrawInfo.estimatedElevationDeg*10)/10;
}
