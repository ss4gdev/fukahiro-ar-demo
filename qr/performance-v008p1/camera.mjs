// SDKs own their video elements. Stop their streams too, including a late permission grant.
export function ownCamera(device,timing) {
    const media=navigator.mediaDevices, original=media.getUserMedia;
    const descriptor=Object.getOwnPropertyDescriptor(media,'getUserMedia');
    const streams=new Set(), waiters=new Set();
    let closed=false;
    async function getUserMedia(options) {
        if (closed) throw new DOMException('カメラは終了しました','AbortError');
        return new Promise((resolve,reject)=>{
            waiters.add(reject);
            timing.gumRequestMs??=performance.now();
            original.call(media,options).then(stream=>{
                if (closed) {stream.getTracks().forEach(track=>track.stop());return;}
                if(stream.getVideoTracks().length)timing.gumResolvedMs??=performance.now();
                streams.add(stream);
                const s=stream.getVideoTracks()[0]?.getSettings?.() || {};
                device.camera=Object.fromEntries(['width','height','frameRate','facingMode','aspectRatio'].filter(k=>k in s).map(k=>[k,s[k]]));
                resolve(stream);
            },reject).finally(()=>waiters.delete(reject));
        });
    }
    Object.defineProperty(media,'getUserMedia',{value:getUserMedia,configurable:true,writable:true});
    return ()=>{
        closed=true;
        for (const reject of waiters) reject(new DOMException('カメラは終了しました','AbortError'));
        waiters.clear();
        if (media.getUserMedia===getUserMedia) {
            if (descriptor) Object.defineProperty(media,'getUserMedia',descriptor);
            else delete media.getUserMedia;
        }
        for (const stream of streams) for (const track of stream.getTracks()) if (track.readyState!=='ended') track.stop();
        streams.clear();
    };
}
