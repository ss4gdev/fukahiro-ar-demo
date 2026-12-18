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
// Reflection of a plane about its viewing ray: H(ray) R H(z). The pair
// of reflections preserves handedness. Both alternatives are computed from
// the current sample, never a frozen translation or a past rotation.
function alternative({position:[x,y,z],rotation:[a,b,c,d]}) {
    const length=Math.hypot(x,y,z);
    x/=-length;y/=-length;z/=-length;
    return [x*c-y*d-z*a, y*c+z*(-b)+x*d, z*c+x*a+y*b, x*b-y*a+z*d];
}
const normal=([x,y,z,w])=>[2*(x*z+w*y),2*(y*z-w*x),1-2*(x*x+y*y)];
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
export function stabilize(previous, raw, k, dt, source, accepted, corrected, previousEvent, evidence, motionSeed=false) {
    let current=raw,mirror=false;
    // Resolve either detector's ambiguous tilt on handoff; follow the
    // selected branch for subsequent observations from this same detector.
    // An in-plane roll must not be mistaken for opposite tilt.
    // A first SDK observation can itself be mirrored. Do not lock onto
    // this provisional plane against a much better current four-corner fit.
    const initialConflict=source==='qr' && previousEvent==='reality.imagefound' &&
        dt>=0 && dt<100 && evidence?.errorPx<3 && evidence.paperAgreement?.override &&
        evidence.paperAgreement.nativeError>Math.max(10,5*evidence.errorPx);
    if(previous && !initialConflict && dt>=0 && dt<=250 && (accepted!==source||corrected) &&
        dot(normal(previous.rotation),normal(raw.rotation))<0){
        const rotation=alternative(raw);
        if(Math.abs(dot(previous.rotation,rotation))>Math.cos(22*Math.PI/180)){
            current={position:raw.position,rotation};
            mirror=true;
        }
    }
    // At a source change blend only within the same physical neighbourhood.
    // Larger motion still bypasses the filter through steady's jump checks.
    return {...steady(previous,current,k,dt,true,motionSeed),mirror};
}
// Filter in rigid camera coordinates. Reset across losses and changes of
// detector, never synthesize poses while the target is missing.
export function steady(previous, current, projection, dt, quiet=false, motionSeed=false) {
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
    const gain=x=>quiet&&x<1 ? 1-Math.exp(-dt/(145+80*(1-x)))/Math.hypot(1,x*x)
        : 1-keep/Math.hypot(1,x);
    // Small tilt and depth noise are amplified at the far edge of a plate.
    // Do not slow a pan. Release damping progressively on motion.
    const calm=motionSeed?Math.max(0,1-Math.max(shift/4,turn/3,scale/.025)**2):0;
    const center=gain(shift/2.0), depth=gain(scale/.012)*(1-.66*calm), angle=gain(turn/1.5)*(1-.75*calm);
    const xy=mix(a,b,center), z=p[2]+(next[2]-p[2])*depth;
    const rotation=mix(q,dot<0?current.rotation.map(v=>-v):current.rotation,angle);
    const length=Math.hypot(...rotation);
    return {position:[xy[0]*z,xy[1]*z,z],rotation:rotation.map(x=>x/length),
        weight:{center,depth,angle},reason:'continuous'};
}
