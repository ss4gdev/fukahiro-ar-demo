// Forecast the span across the visible crop before placement. Never rescale the dish.
const limit=2, resume=1.8;
// Tie each hold to the current fitted scale. A fresh solve must not inherit it.
const held=new WeakSet();
export function checkFraming(t,hit,now,diameter,enabled){
    const fx=t.optics?.intrinsics?.fx;
    const width=t.crop?.w??t.optics?.capture?.width;
    const depthM=hit.depth*t.metric.mapMeters;
    const ratio=diameter*fx/(depthM*width);
    if(!Number.isFinite(ratio)||!(ratio>0))return true;
    const key=t.chosen?.windows??t;
    const blocked=!!enabled&&ratio>(held.has(key)?resume:limit);
    if(blocked)held.add(key);else held.delete(key);
    const data=t.log.initialFraming??={enabled:!!enabled,limit,resume,checks:0,blockedChecks:0,transitions:[]};
    data.checks++;
    if(blocked)data.blockedChecks++;
    if(!data.latest||data.latest.blocked!==blocked){
        const event={ms:Math.round(now-t.began),ratio,depthM,width,blocked};
        if(data.transitions.length<32)data.transitions.push(event);
        data.latest=event;
    }
    return !blocked;
}
