import {Mat4,Quat,Vec3} from '../../reviews/torafugu-nabe-set/20261117-splatfacto-camera-color-v001/playcanvas.mjs';
import {squarePose} from '../qr-corners.mjs';
import {PaperReference} from '../stability-v004/plane.mjs';
import {targetUrl} from '../compare-v003/record.mjs';
import {drawCamera} from './camera-map.mjs';
import {rejectFrame,steady} from './tracking.mjs';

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
// The projected right and up directions of a square determine two possible
// depths for its tilted edges in a weak-perspective view. Use both only as
// starting points. The final test projects the rigid 3D square in perspective.
function tiltSeeds(quad,side,k) {
    const [tl,tr,br,bl]=quad;
    const axis=(p0,p1,p2,p3)=>[(p1.x-p0.x+p3.x-p2.x)/(2*k.fx),(p0.y-p1.y+p2.y-p3.y)/(2*k.fy)];
    const u=axis(tl,tr,bl,br),v=axis(bl,tl,br,tr);
    const a=u[0]**2+u[1]**2,b=v[0]**2+v[1]**2,c=u[0]*v[0]+u[1]*v[1];
    const scale=Math.sqrt((a+b+Math.hypot(a-b,2*c))/2);
    const dx=br.x-tl.x,dy=br.y-tl.y,ex=bl.x-tr.x,ey=bl.y-tr.y;
    const determinant=dx*ey-dy*ex;
    if(scale<1e-6||Math.abs(determinant)<1)return [];
    const alpha=((tr.x-tl.x)*ey-(tr.y-tl.y)*ex)/determinant;
    const depth=side/scale;
    const position=[(tl.x+alpha*dx-k.cx)*depth/k.fx,(k.cy-tl.y-alpha*dy)*depth/k.fy,-depth];
    return [1,-1].map(sign=>{
        const right=new Vec3(u[0]/scale,u[1]/scale,sign*Math.sqrt(Math.max(0,1-a/(scale*scale)))).normalize();
        const up=new Vec3(v[0]/scale,v[1]/scale,(c>0?-sign:sign)*Math.sqrt(Math.max(0,1-b/(scale*scale)))).normalize();
        const normal=new Vec3().cross(right,up).normalize();
        up.cross(normal,right).normalize();
        const m=new Mat4();m.data.set([right.x,right.y,right.z,0,up.x,up.y,up.z,0,normal.x,normal.y,normal.z,0,0,0,0,1]);
        const q=new Quat().setFromMat4(m).normalize();
        return {position,rotation:[q.x,q.y,q.z,q.w]};
    });
}
export function createRecovery(method,log,side,fail) {
    const source=document.createElement('canvas');
    const ctx=source.getContext('2d',{willReadFrequently:true,alpha:false});
    const worker=new Worker(new URL('../shallow-v006/reader.js',import.meta.url));
    const paper=new PaperReference();
    let pending=null,ready=false,closed=false,nativeAt=-Infinity,lastSample=-Infinity,lastRead=-Infinity;
    let lastNative=null,anchor=null,accepted=null,blocked=false,epoch=0,counter=0,view='',prior=null;
    const {frameNumber,damping}=log.trial.features;
    function display(source,position,rotation,k,meta) {
        const rawPose={position,rotation};
        const previous=log.pose,old=previous?.projection;
        const continuous=accepted===source && old && old.width===k.width && old.height===k.height
            && Math.abs(old.fx/k.fx-1)<.01 && Math.abs(old.fy/k.fy-1)<.01;
        const valid=position.every(Number.isFinite) && rotation.every(Number.isFinite) && position[2]<0;
        const pose=damping && valid ? steady(continuous?previous:null,rawPose,k,performance.now()-previous?.atMs)
            : {...rawPose,weight:1,reason:'direct'};
        log.update(pose.position,pose.rotation,k,{...meta,rawPose,filter:{weight:pose.weight,reason:pose.reason}});
        accepted=source;
    }
    function nativePose(position,rotation,k,meta) {
        nativeAt=performance.now();lastNative={position,rotation,projection:k,atMs:nativeAt};
        if(blocked)return;
        display('native',position,rotation,k,meta);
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
        const meta={source:result.source,sampledAtMs:atMs,readStartedAtMs:sample.readStartedAtMs,xrVideoTime:sample.videoTime,
            cameraFrame:sample.cameraFrame,frameSource:sample.frameSource,cameraQuarterTurns:sample.turns,
            printFirst:result.printFirst,attempts:result.attempts};
        if(sample.epoch!==epoch || now-atMs>300){log.reject('stale-recovery-sample',meta);return;}
        if(result.searched?.length) {
            log.input('pattern-read',{sampledAtMs:atMs,searches:result.searched,imagePx:sample.size,
                hintAgeMs:sample.hintAgeMs,match:result.quality?'registered-print':null,quality:result.quality??null});
        }
        if(result.reason) {
            log.input('qr-read',{...meta,reason:result.reason,paperContrast:result.paperContrast});
            if(result.reason==='other-url'){blocked=true;hide('other-url',meta);}
            else if(accepted==='qr'&&Number.isFinite(result.paperContrast)&&result.paperContrast<18&&atMs>lastRead){
                hide('covered-print',{...meta,paperContrast:result.paperContrast});
            }
            return;
        }
        const points=result.corners.map(({x,y})=>({x:x/sx,y:y/sy}));
        const read=log.input(result.quality?'pattern-corners':'qr-read',{...meta,
            match:result.quality?'registered-print':'target-url',quality:result.quality,cornersPx:points});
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
        if(result.quality && error>limit) {
            for(const seed of tiltSeeds(points,side,k)) {
                const fitted=new PaperReference();
                fitted.update({...seed,id:counter,sampledAtMs:atMs,cornersPx:points.map(p=>[p.x,p.y]),projection:k},side);
                const nextError=residual(fitted.pose);
                if(nextError<error){fit=fitted.pose;error=nextError;meta.fitSeed='foreshortened-square';}
            }
        }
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
        lastRead=atMs;
        display('qr',fit.position,fit.rotation,k,{...meta,errorPx:error});
    }
    worker.onmessage=e=>receive(e.data);
    worker.onerror=e=>{if(!closed)fail(Error('QR再探索が停止しました。'+e.message));};
    worker.postMessage({type:'init',url:targetUrl});
    function expire(now) {
        if(accepted==='qr' && now-lastRead>250)hide('qr-read-expired',{source:'recovery'});
        if(accepted==='native' && now-nativeAt>500)hide('image-update-expired',{source:'recovery'});
    }
    function sample(canvas,k,videoTime,presented,raw) {
        if(closed||!k)return;
        const now=performance.now(),currentView=k.width+'x'+k.height;
        if(view && currentView!==view){epoch++;anchor=null;lastNative=null;paper.reset();}
        view=currentView;
        expire(now);
        const nativeFresh=now-nativeAt<220;
        const reason=!ready?'not-ready':pending?'busy':now-lastSample<(nativeFresh&&!blocked?165:32)
            ?'interval':rejectFrame(frameNumber,presented,videoTime,prior,now);
        const decision={frameId:presented?.id??null,videoTime,frameSource:raw?'aligned-camera-video':'xr-camera-background'};
        if(reason){log.input('scan-skipped',{...decision,reason});return;}
        const ratio=Math.min(1,870/Math.max(canvas.width,canvas.height));
        const w=Math.round(canvas.width*ratio),h=Math.round(canvas.height*ratio);
        if(!w||!h)return;
        if(w!==source.width||h!==source.height){source.width=w;source.height=h;}
        const sx=w/k.width,sy=h/k.height;
        let hint=anchor?.points;
        if(lastNative && (!hint || (nativeFresh && now-anchor.atMs>220)))hint=outline(lastNative,side,k);
        const quad=hint?.map(p=>({x:p.x*sx,y:p.y*sy}));
        const hintAt=Math.max(lastNative?.atMs??-Infinity,anchor?.atMs??-Infinity);
        const localHint=lastNative?.atMs===hintAt?outline(lastNative,side,k):anchor?.points;
        const localQuad=localHint?.map(p=>({x:p.x*sx,y:p.y*sy}));
        if(raw)drawCamera(ctx,raw.video,w,h,raw.turns);
        else ctx.drawImage(canvas,0,0,w,h);
        const frame=ctx.getImageData(0,0,w,h);
        const hintAgeMs=Number.isFinite(hintAt)?now-hintAt:null;
        lastSample=now;prior={frame:presented,videoTime};
        log.input('scan-sent',{...decision,searchPrint:!nativeFresh||blocked});
        pending={atMs:presented?.atMs??now,readStartedAtMs:now,cameraFrame:presented??null,epoch,k,sx,sy,size:[w,h],hintAgeMs,videoTime,
            frameSource:raw?'aligned-camera-video':'xr-camera-background',turns:raw?.turns??null};
        worker.postMessage({variant:'C',width:w,height:h,pixels:frame.data.buffer,quad,localQuad,checkCover:accepted==='qr',
            searchPrint:!nativeFresh||blocked,local:!blocked&&hintAgeMs!==null&&hintAgeMs<420},[frame.data.buffer]);
    }
    return {nativePose,loss,sample,expire,needsCurrentFrame:()=>performance.now()-nativeAt>=220||blocked,close(){closed=true;pending=null;worker.terminate();}};
}
