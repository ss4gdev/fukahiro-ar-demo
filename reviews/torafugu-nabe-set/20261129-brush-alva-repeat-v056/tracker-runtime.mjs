// The pinned AlvaAR factory allocates a 256 MiB WebAssembly memory. Reuse the
// runtime, while giving each video size and each AR attempt its own SLAM map.
let runtimePromise;
export function trackingRuntime(createRuntime){
    if(!runtimePromise){
        runtimePromise=createRuntime().catch(error=>{
            runtimePromise=undefined;
            throw error;
        });
    }
    return runtimePromise;
}
export function releaseTracker(tracker){
    // These are the native owner and the five SharedMemory buffers allocated
    // by the pinned AlvaAR constructor. No wrapper-level dispose is provided.
    tracker.system.delete();
    for(const buffer of [tracker.memCam,tracker.memObj,tracker.memPts,tracker.memIMU,tracker.memImg]){
        buffer.dispose();
    }
}
