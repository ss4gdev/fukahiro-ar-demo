import {Quat,Vec3} from '../../reviews/torafugu-nabe-set/20261117-splatfacto-camera-color-v001/playcanvas.mjs';
import {squarePose} from '../qr-corners.mjs';
import {PaperReference} from '../stability-v004/plane.mjs';
import {targetUrl} from '../compare-v003/record.mjs';

function outline(pose,side,k) {
    const q=new Quat(...pose.rotation);
    return [[-1,1],[1,1],[1,-1],[-1,-1]].map(([x,y])=>{
        const offset=q.transformVector(new Vec3(x*side/2,y*side/2,0)),depth=-(offset.z+pose.position[2]);
        return {x:k.cx+k.fx*(offset.x+pose.position[0])/depth,y:k.cy-k.fy*(offset.y+pose.position[1])/depth};
    });
}
function frontalGuess(quad,side,k) {
    const [tl,tr,br,bl]=quad;
    const angle=Math.atan2(tl.y-tr.y,tr.x-tl.x);
    const edge=Math.max(Math.hypot(tr.x-tl.x,tr.y-tl.y),Math.hypot(bl.x-tl.x,bl.y-tl.y));
    const z=k.fx*side/edge, x=(tl.x+tr.x+br.x+bl.x)/4, y=(tl.y+tr.y+br.y+bl.y)/4;
    return {position:[(x-k.cx)*z/k.fx,(k.cy-y)*z/k.fy,-z],rotation:[0,0,Math.sin(angle/2),Math.cos(angle/2)]};
}
export function createRecovery(method,log,side,fail) {
    const source=document.createElement('canvas');
    const ctx=source.getContext('2d',{willReadFrequently:true,alpha:false});
    const worker=new Worker(new URL('./reader.js',import.meta.url));
    const paper=new PaperReference();
    let pending=null,ready=false,closed=false,nativeAt=-Infinity,lastSample=-Infinity,lastRead=-Infinity;
    let lastNative=null,anchor=null,accepted=null,blocked=false,epoch=0,counter=0,view='',lastVideoTime=null;
    function nativePose(position,rotation,k,meta) {
        nativeAt=performance.now();lastNative={position,rotation,projection:k};
        if(blocked)return;
        log.update(position,rotation,k,meta);accepted='native';
    }
    function loss(meta) {
        nativeAt=-Infinity;epoch++;paper.reset();
        if(accepted!=='qr') {log.lost('image-lost',meta);accepted=null;}
    }
    function hide(reason,meta) {
        log.lost(reason,meta);accepted=null;paper.reset();
    }
    function receive(result) {
        if(closed)return;
        if(result.type==='ready'){ready=true;log.input('recovery-ready',{method});return;}
        if(result.type==='error'){fail(Error('QR再探索を開始・継続できません。'+result.message));return;}
        const sample=pending;pending=null;
        if(!sample)return;
        const {k,atMs,sx,sy}=sample,now=performance.now();
        const meta={source:result.source,sampledAtMs:atMs,attempts:result.attempts};
        if(sample.epoch!==epoch || now-atMs>300){log.reject('stale-recovery-sample',meta);return;}
        if(result.reason) {
            log.input('qr-read',{...meta,reason:result.reason});
            if(result.reason==='other-url'){blocked=true;hide('other-url',meta);}
            return;
        }
        const points=result.corners.map(({x,y})=>({x:x/sx,y:y/sy}));
        const read=log.input('qr-read',{...meta,match:'target-url',cornersPx:points});
        anchor={points,atMs};blocked=false;meta.inputId=read.id;
        if(now-nativeAt<220)return;
        const lengths=points.map((p,i)=>Math.hypot(p.x-points[(i+1)%4].x,p.y-points[(i+1)%4].y));
        if(Math.min(...lengths)<12 || points.some(p=>p.x<0||p.x>k.width||p.y<0||p.y>k.height)){
            log.reject('short-or-clipped-qr',meta);return;
        }
        const init=squarePose(points,k,side)||frontalGuess(points,side,k);
        paper.update({...init,id:++counter,sampledAtMs:atMs,cornersPx:points.map(p=>[p.x,p.y]),projection:k},side);
        const residual=pose=>Math.max(...outline(pose,side,k).map((p,i)=>Math.hypot(p.x-points[i].x,p.y-points[i].y)));
        let fit=paper.pose,error=residual(fit);
        const limit=Math.max(4,Math.min(...lengths)*.085);
        // Foreshortened squares can fall outside the algebraic initializer's
        // reprojection gate. Seed from neighbouring focal lengths, then fit and
        // accept only against the unchanged XR projection and fresh corners.
        if(error>limit){
            const coordinates=points.map(p=>[p.x,p.y]);
            for(const factor of [1.15,.85,1.35,.7,1.6]){
                const seed=squarePose(points,{...k,fx:k.fx*factor,fy:k.fy*factor},side);
                if(!seed)continue;
                const retry=new PaperReference();
                retry.update({...seed,id:counter,sampledAtMs:atMs,cornersPx:coordinates,projection:k},side);
                const nextError=residual(retry.pose);
                if(nextError<error){fit=retry.pose;error=nextError;meta.fitSeedFactor=factor;}
                if(error<=limit)break;
            }
        }
        if(!Number.isFinite(error)||error>limit){
            log.reject('qr-fit-error',{...meta,errorPx:error});paper.reset();return;
        }
        lastRead=atMs;accepted='qr';
        log.update(fit.position,fit.rotation,k,{...meta,errorPx:error});
    }
    worker.onmessage=e=>receive(e.data);
    worker.onerror=e=>{if(!closed)fail(Error('QR再探索が停止しました。'+e.message));};
    worker.postMessage({type:'init',url:targetUrl});
    function sample(canvas,k,videoTime) {
        if(closed||!k)return;
        const now=performance.now(),currentView=k.width+'x'+k.height;
        if(view && currentView!==view){epoch++;anchor=null;lastNative=null;paper.reset();}
        view=currentView;
        if(accepted==='qr' && now-lastRead>250)hide('qr-read-expired',{source:'recovery'});
        if(accepted==='native' && now-nativeAt>500)hide('image-update-expired',{source:'recovery'});
        const nativeFresh=now-nativeAt<220;
        if(!ready||pending||now-lastSample<(nativeFresh&&!blocked?165:32) ||
            (Number.isFinite(videoTime) && videoTime===lastVideoTime))return;
        const ratio=Math.min(1,870/Math.max(canvas.width,canvas.height));
        const w=Math.round(canvas.width*ratio),h=Math.round(canvas.height*ratio);
        if(!w||!h)return;
        if(w!==source.width||h!==source.height){source.width=w;source.height=h;}
        const sx=w/k.width,sy=h/k.height;
        let hint=anchor?.points;
        if(lastNative && (!hint || (nativeFresh && now-anchor.atMs>220)))hint=outline(lastNative,side,k);
        const quad=hint?.map(p=>({x:p.x*sx,y:p.y*sy}));
        if(method==='B'&&!quad)return;
        ctx.drawImage(canvas,0,0,w,h);
        const frame=ctx.getImageData(0,0,w,h);
        lastSample=now;lastVideoTime=videoTime;pending={atMs:now,epoch,k,sx,sy};
        worker.postMessage({variant:method,width:w,height:h,pixels:frame.data.buffer,quad},[frame.data.buffer]);
    }
    return {nativePose,loss,sample,close(){closed=true;pending=null;worker.terminate();}};
}
