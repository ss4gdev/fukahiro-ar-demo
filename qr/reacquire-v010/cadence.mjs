const ok=Number.isFinite;
const round=x=>ok(x)?Math.round(x*1000)/1000:null;
const rate=(count,duration)=>duration>0?round(1000*count/duration):null;
function quantile(a,p){
    if(!a.length)return null;
    const k=(a.length-1)*p,i=Math.floor(k);
    return round(a[i]+(a[Math.ceil(k)]-a[i])*(k-i));
}
export function intervals(values){
    const sorted=values.filter(ok).sort((a,b)=>a-b);
    return {p50:quantile(sorted,.5),p95:quantile(sorted,.95),p99:quantile(sorted,.99),max:round(sorted.at(-1))};
}
function frequency(times,start,end,measured=true){
    if(!measured)return {count:null,averageHz:null,min1sHz:null,intervalMs:null,reason:'unavailable'};
    const seconds=Math.floor((end-start)/1000),bins=Array(seconds).fill(0),gaps=[];
    let prev=null;
    for(const at of times){
        const slot=Math.floor((at-start)/1000);
        if(slot>=0&&slot<seconds)bins[slot]++;
        if(prev!==null)gaps.push(at-prev);
        prev=at;
    }
    return {count:times.length,averageHz:rate(times.length,end-start),min1sHz:bins.length?Math.min(...bins):null,
        intervalMs:intervals(gaps)};
}
const frameKey=c=>c&&ok(c.id)?String(c.stream)+'/'+c.id:null;
const reduction=(base,x)=>base>0&&ok(x)?round(100*(1-x/base)):null;
// Sorting and percentiles run once after the camera has been stopped.
export function cadence(t,legacy=false){
    const from=t.measureStartedMs,to=t.endedMs;
    if(!ok(from)||!ok(to)||to<=from)return {status:'measurement-not-started',all:null,stages:null,endurance:null};
    const raw=t.performance?.raw;
    const video=t.inputs.filter(e=>e.kind==='camera-frame'&&ok(e.cameraFrame?.atMs));
    const haveVideo=video.length>0;
    const uniqueVideo=video.filter((e,i)=>!i||frameKey(e.cameraFrame)==null||frameKey(e.cameraFrame)!==frameKey(video[i-1].cameraFrame));
    const videoTimes=uniqueVideo.map(e=>e.cameraFrame.atMs);
    const cpu=t.inputs.filter(e=>e.kind==='pose'&&ok(e.readStartedAtMs)&&e.atMs>=e.readStartedAtMs);
    const draws=[],stalls=[];
    let last=null,index=-1,prior=null;
    for(const f of t.frames){
        const at=legacy?f.atMs:f.postMs;
        if(!ok(at))continue;
        while(index+1<uniqueVideo.length&&uniqueVideo[index+1].atMs<=at)index++;
        const v=frameKey(uniqueVideo[index]?.cameraFrame);
        const pose=f.updateId==null?null:t.updates[f.updateId-1];
        const source=pose?t.inputs[pose.eventId-1]:null;
        const sample=source?.sampledAtMs??source?.cameraFrame?.atMs;
        const row={at,v,id:f.updateId,age:ok(sample)&&sample<=at?at-sample:null,
            repeatVideo:v&&prior?.v?v===prior.v:null,repeatPose:!!pose&&prior?.id===f.updateId};
        draws.push(row);prior=row;
        if(last!==null&&at-last>=100)stalls.push({atMs:last,resumedMs:at,durationMs:round(at-last)});
        last=at;
    }
    const stage=(start,end,key)=>{
        if(end<=start)return null;
        const within=x=>x>=start&&x<end;
        const frames=draws.filter(r=>within(r.at)),shown=frames.filter(r=>r.id!=null),visible=shown.length;
        const age=shown.filter(r=>ok(r.age)),compared=frames.filter(r=>r.repeatVideo!=null);
        const updates=t.updates.filter(e=>within(e.atMs));
        const render=frequency(frames.map(r=>r.at),start,end,frames.length>0);
        const pauses=stalls.filter(r=>within(r.atMs));
        const tasks=raw?.longTasks?.filter(e=>e.atMs<end&&e.atMs+e.durationMs>start);
        const durations=cpu.filter(e=>within(e.atMs)).map(e=>e.atMs-e.readStartedAtMs);
        const diag=uniqueVideo.filter(e=>within(e.cameraFrame.atMs));
        const times=diag.map(e=>e.cameraFrame.mediaTime).filter(ok);
        return {key,fromMs:start,toMs:end,durationMs:end-start,
            camera:frequency(videoTimes.filter(within),start,end,haveVideo),
            mediaTimeRepeat:times.length>=2?times.slice(1).filter((v,i)=>v===times[i]).length:null,
            acceptedPose:frequency(updates.map(r=>r.atMs),start,end),
            render,visibleDishDraws:frames.length?visible:null,
            visibleDishHzAcrossWindow:frames.length?rate(visible,end-start):null,
            newPoseDrawHz:frames.length?rate(shown.filter(r=>!r.repeatPose).length,end-start):null,
            repeatedPoseDraws:visible?shown.filter(f=>f.repeatPose).length:null,
            repeatedCameraDraws:compared.length?compared.filter(f=>f.repeatVideo).length:null,comparableVideoDraws:compared.length||null,
            sampleAgeMs:age.length?intervals(age.map(r=>r.age)):null,
            olderThan250ms:age.length?age.filter(r=>r.age>250).length:null,unknownAgeDraws:visible?visible-age.length:null,
            stalls100ms:frames.length>1?pauses.length:null,stallEvents:frames.length>1?pauses:null,
            acceptedScanToPoseMs:durations.length?intervals(durations):null,
            longTasks:tasks?{count:tasks.filter(e=>within(e.atMs)).length,overlapMs:round(tasks.reduce((s,e)=>s+Math.min(e.atMs+e.durationMs,end)-Math.max(start,e.atMs),0))}:null};
    };
    const all=stage(from,to,'all');
    const stages=t.enduranceMinutes?[]:t.stages.map(s=>{
        const key=s.key==='lateral'?(t.protocol==='normal'?'lateral':'rapid'):s.key==='still'&&t.firstView==='low'?'low-still':s.key;
        return stage(from+s.start*1000,Math.min(to,from+s.end*1000),key);
    }).filter(Boolean);
    const endurance={first30s:null,at5min:null,at10min:null};
    if(t.enduranceMinutes&&to-from>=30000){
        endurance.first30s=stage(from,from+30000,'first30s');
        for(const m of [5,10]){
            const end=from+m*60000;
            if(to<end)continue;
            const last=stage(end-30000,end,'at'+m+'min'),base=endurance.first30s;
            endurance[last.key]={...last,dropPercent:{
                render:reduction(base.render.averageHz,last.render.averageHz),
                camera:reduction(base.camera.averageHz,last.camera.averageHz),
                pose:reduction(base.acceptedPose.averageHz,last.acceptedPose.averageHz),
                newPoseDraw:reduction(base.newPoseDrawHz,last.newPoseDrawHz)}};
        }
    }
    return {status:draws.length?'observed':'no-render',reference:legacy?'prerender-proxy':'postrender',
        minimum:'minimum in complete non-overlapping seconds from start of each range',
        cameraBasis:'distinct video callbacks, not camera sensor FPS or distinct image content',
        renderBasis:'PlayCanvas draws including background, separately counting visible and new-pose draws',
        missingPostRender:t.frames.length-draws.length,all,stages,endurance};
}
