let runtimePromise;
const arenas=new WeakMap();
const maxTrackingSide=640;

export function trackingRuntime(createRuntime){
    if(!runtimePromise){
        runtimePromise=createRuntime().catch(error=>{
            runtimePromise=undefined;
            throw error;
        });
    }
    return runtimePromise;
}

// The pinned SDK exposes _malloc but not _free to JavaScript. Its five
// SharedMemory.dispose() methods therefore throw. Keep one bounded set of
// working buffers per WASM runtime, including space for either orientation.
// The native System has different ownership and is destroyed after each run.
export function acquireTracker(AlvaAR,module,width,height){
    if(!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||
        width>maxTrackingSide||height>maxTrackingSide)throw Error('追跡画像の寸法が対応範囲外です。');
    let arena=arenas.get(module);
    if(!arena){
        const buffers=new AlvaAR({module},maxTrackingSide,maxTrackingSide,45);
        buffers.system.delete();
        buffers.system=null;
        arena={buffers,active:null};
        arenas.set(module,arena);
    }
    if(arena.active)throw Error('前回の追跡処理がまだ終了していません。');
    const tracker=Object.create(arena.buffers);
    const k=tracker.getCameraIntrinsics(width,height,45);
    tracker.intrinsics=k;
    tracker.system=new module.System();
    try{
        tracker.system.configure(k.width,k.height,k.fx,k.fy,k.cx,k.cy,k.k1,k.k2,k.p1,k.p2);
    }catch(error){
        tracker.system.delete();
        throw error;
    }
    arena.active=tracker;
    return tracker;
}

export function releaseTracker(tracker){
    const arena=arenas.get(tracker.wasm.module);
    if(arena?.active!==tracker)return;
    tracker.system.delete();
    tracker.system=null;
    arena.active=null;
}
