// A video clock can stay at zero for the duration of a live camera stream.
// The presentation counter is scoped to a video element. Never use wall time
// as proof that the camera supplied another image.
export function rejectFrame(fix, frame, videoTime, prior, now) {
    if (frame && now-frame.atMs>250) return 'stale-frame';
    if (fix && frame) {
        const previous=prior?.frame;
        const sameStream=previous && frame.stream===previous.stream;
        if (Number.isFinite(frame.id)) {
            return sameStream && frame.id<=previous.id ? 'repeated-frame-id' : null;
        }
        if (Number.isFinite(frame.presentationMs)) {
            return sameStream && frame.presentationMs<=previous.presentationMs ? 'repeated-presentation' : null;
        }
    }
    if (Number.isFinite(videoTime) && videoTime===prior?.videoTime) return 'repeated-video-time';
    if (!fix && frame && frame.id===prior?.frame?.id && prior?.frame) return 'repeated-frame-id';
    return null;
}

function mix(a,b,weight) {
    return a.map((v,i)=>v+(b[i]-v)*weight);
}
// Filter in rigid camera coordinates. Reset across losses and changes of
// detector, never synthesize poses while the target is missing.
export function steady(previous, current, projection, dt) {
    if (!previous || dt<=0 || dt>150) return {...current,weight:1,reason:'restart'};
    const p=previous.position, q=previous.rotation, next=current.position;
    const dot=q.reduce((sum,x,i)=>sum+x*current.rotation[i],0);
    const turn=2*Math.acos(Math.min(1,Math.abs(dot)))*180/Math.PI;
    const a=[p[0]/p[2],p[1]/p[2]], b=[next[0]/next[2],next[1]/next[2]];
    const shift=Math.hypot(projection.fx*(a[0]-b[0]),projection.fy*(a[1]-b[1]))*720/projection.height;
    const scale=Math.abs(next[2]/p[2]-1);
    if (shift>=30 || turn>=10 || scale>=.12) return {...current,weight:1,reason:'jump'};
    // Follow the centre, depth and tilt independently. A pan should never
    // release a small correction in the plate angle in the same frame.
    const keep=Math.exp(-dt/145);
    const gain=x=>1-keep/Math.hypot(1,x);
    const center=gain(shift/2.0), depth=gain(scale/.012), angle=gain(turn/1.5);
    const xy=mix(a,b,center), z=p[2]+(next[2]-p[2])*depth;
    const rotation=mix(q,dot<0?current.rotation.map(v=>-v):current.rotation,angle);
    const length=Math.hypot(...rotation);
    return {position:[xy[0]*z,xy[1]*z,z],rotation:rotation.map(x=>x/length),
        weight:{center,depth,angle},reason:'continuous'};
}
