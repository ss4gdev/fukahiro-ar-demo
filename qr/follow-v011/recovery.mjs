import {Mat4,Quat,Vec3} from '../../reviews/torafugu-nabe-set/20261117-splatfacto-camera-color-v001/playcanvas.mjs';
import {squarePose} from '../qr-corners.mjs';
import {PaperReference} from '../stability-v004/plane.mjs';
import {targetUrl} from '../compare-v003/record.mjs';
import {drawCamera} from './camera-map.mjs';
import {rejectFrame,steady,stabilize} from './tracking.mjs';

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
    // v009 base is v008p1-C including its perspective and motion searches.
    const worker=new Worker(new URL('./reader.js',import.meta.url));
    const paper=new PaperReference();
    let pending=null,ready=false,closed=false,nativeAt=-Infinity,lastSample=-Infinity,lastRead=-Infinity;
    let lastNative=null,anchor=null,accepted=null,blocked=false,epoch=0,counter=0,view='',prior=null;
    const {frameNumber,damping,shallow,motion,orientationGuard,lowVisibility,reacquire,continuity,zeroRegion,motionSeed}=log.trial.features;
    let mirrored=false;
    const diagnostics=log.trial.lowAngleDiagnostics=[];
    function countSearch(data,atMs) {
        if(!data)return;
        const start=log.trial.measureStartedMs;
        // Keep preparation samples separate from the guided measurement.
        const second=start==null||atMs<start?-1:Math.floor((atMs-start)/1000);
        let bucket=diagnostics.at(-1);
        if(!bucket||bucket.second!==second){bucket={second};diagnostics.push(bucket);}
        for(const key in data)if(Number.isFinite(data[key]))bucket[key]=(bucket[key]??0)+data[key];
    }
    let strongRead=-Infinity,tracking=null;
    let verify=null,verifiedPose=null;
    function forget(){tracking=null;strongRead=-Infinity;verify=null;verifiedPose=null;}
    const enhanced=shallow||motion;
    const normal=q=>[2*(q[0]*q[2]+q[1]*q[3]),2*(q[1]*q[2]-q[0]*q[3]),1-2*(q[0]*q[0]+q[1]*q[1])];
    function difference(a,b){
        const x=normal(a),y=normal(b);
        return Math.acos(Math.max(-1,Math.min(1,x.reduce((s,v,i)=>s+v*y[i],0))))*180/Math.PI;
    }
    const verifying=now=>enhanced&&verifiedPose&&now-verifiedPose.atMs<200;
    function display(source,position,rotation,k,meta) {
        const rawPose={position,rotation};
        const previous=log.pose,old=previous?.projection;
        const compatible=old && old.width===k.width && old.height===k.height
            && Math.abs(old.fx/k.fx-1)<.01 && Math.abs(old.fy/k.fy-1)<.01;
        const valid=position.every(Number.isFinite) && rotation.every(Number.isFinite) && position[2]<0;
        const dt=performance.now()-previous?.atMs;
        const pose=!damping||!valid?{...rawPose,weight:1,reason:'direct'}:
            orientationGuard?stabilize(compatible?previous:null,rawPose,k,dt,source,accepted,mirrored,
                previous&&log.trial.inputs[previous.eventId-1]?.source,meta,motionSeed):
            steady(compatible&&accepted===source?previous:null,rawPose,k,dt);
        mirrored=!!pose.mirror;
        log.update(pose.position,pose.rotation,k,{...meta,rawPose,filter:{weight:pose.weight,reason:pose.reason,mirrored}});
        accepted=source;
    }
    function nativePose(position,rotation,k,meta) {
        nativeAt=performance.now();lastNative={position,rotation,projection:k,atMs:nativeAt};
        if(blocked)return;
        if(verifying(nativeAt)&&verifiedPose.override){
            // A brief SDK acquisition can vanish before the next camera
            // sample. Let an accurate, very recent shallow print keep
            // ownership. Never extend lastRead or emit an old pose.
            if(lowVisibility&&accepted==='qr'&&!verifiedPose.thin&&
                verifiedPose.atMs===lastRead&&nativeAt-lastRead<85&&
                Math.abs(normal(verifiedPose.rotation)[2])<.49){
                log.reject('recent-shallow-print',{...meta,referenceMs:lastRead});
                return;
            }
            const diff=difference(rotation,verifiedPose.rotation);
            if(diff>6||verifiedPose.thin){
                log.reject('native-vs-print',{...meta,angleDeg:diff,referenceMs:verifiedPose.atMs});
                return;
            }
        }
        display('native',position,rotation,k,meta);
    }
    function loss(meta) {
        nativeAt=-Infinity;
        if(!enhanced)epoch++;
        if(!enhanced||accepted!=='qr')paper.reset();
        if(accepted!=='qr') {log.lost('image-lost',meta);accepted=null;}
    }
    function hide(reason,meta) {
        log.lost(reason,meta);accepted=null;paper.reset();forget();
    }
    function receive(result) {
        if(closed)return;
        if(result.type==='ready'){log.trial.performance.raw.worker=result.workerTiming??null;ready=true;log.input('recovery-ready',{method});return;}
        if(result.type==='error'){fail(Error('QR再探索を開始・継続できません。'+result.message));return;}
        const sample=pending;pending=null;
        if(!sample)return;
        const {k,atMs,sx,sy,offset}=sample,now=performance.now();
        countSearch(result.diagnostics,atMs);
        const meta={source:result.source,sampledAtMs:atMs,readStartedAtMs:sample.readStartedAtMs,xrVideoTime:sample.videoTime,
            cameraFrame:sample.cameraFrame,frameSource:sample.frameSource,cameraQuarterTurns:sample.turns,
            printFirst:result.printFirst,attempts:result.attempts,sourcePx:sample.size,crop:offset};
        if(sample.epoch!==epoch || now-atMs>(enhanced?200:300)){log.reject('stale-recovery-sample',meta);return;}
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
        const points=result.corners.map(({x,y})=>({x:(x+offset[0])/sx,y:(y+offset[1])/sy}));
        const thin=result.source.startsWith('perspective-');
        if(result.quality?.localOnly&&atMs-strongRead>350){log.reject('need-print-confirmation',meta);return;}
        if(!result.quality?.localOnly)strongRead=atMs;
        const read=log.input(result.quality?'pattern-corners':'qr-read',{...meta,
            match:result.quality?'registered-print':'target-url',quality:result.quality,cornersPx:points});
        anchor={points,atMs};blocked=false;meta.inputId=read.id;
        if(!enhanced&&now-nativeAt<220)return;
        const lengths=points.map((p,i)=>Math.hypot(p.x-points[(i+1)%4].x,p.y-points[(i+1)%4].y));
        if(Math.min(...lengths)<(thin?3:12) || points.some(p=>p.x<0||p.x>k.width||p.y<0||p.y>k.height)){
            log.reject('short-or-clipped-qr',meta);return;
        }
        const init=squarePose(points,k,side)||frontalGuess(points,side,k);
        paper.update({...init,id:++counter,sampledAtMs:atMs,cornersPx:points.map(p=>[p.x,p.y]),projection:k},side);
        const residual=pose=>Math.max(...outline(pose,side,k).map((p,i)=>Math.hypot(p.x-points[i].x,p.y-points[i].y)));
        let fit=paper.pose,error=residual(fit);
        const limit=Math.max(4,Math.min(...lengths)*.085);
        // Near a frontal view the two mirrored solutions can differ by
        // less than one pixel. Break ties with the immediately preceding
        // measured normal, using the new corners for the whole pose.
        const last=enhanced&&verifiedPose&&atMs-verifiedPose.atMs<130&&
            Math.abs(normal(verifiedPose.rotation)[2])>.88?verifiedPose:null;
        const cost=(candidate,err)=>err+(last?Math.min(.85,
            .055*Math.max(0,difference(last.rotation,candidate.rotation)-5)):0);
        if((result.quality && error>limit)||enhanced) {
            for(const seed of tiltSeeds(points,side,k)) {
                const fitted=new PaperReference();
                fitted.update({...seed,id:counter,sampledAtMs:atMs,cornersPx:points.map(p=>[p.x,p.y]),projection:k},side);
                const nextError=residual(fitted.pose);
                if(cost(fitted.pose,nextError)<cost(fit,error)){fit=fitted.pose;error=nextError;meta.fitSeed='foreshortened-square';}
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
                if(error<=limit&&!thin)break;
            }
        }
        if(!Number.isFinite(error)||error>limit){
            log.reject('qr-fit-error',{...meta,errorPx:error});paper.reset();return;
        }
        if(enhanced){
            const normalDeg=lastNative?difference(lastNative.rotation,fit.rotation):null;
            const nativeError=lastNative?residual(lastNative):null;
            const fresh=now-nativeAt<220;
            // Reject a mirrored native tilt as soon as the measured corners
            // distinguish the two planes. At a frontal view the two projections
            // may be indistinguishable, so an angular difference alone is weak.
            const likelyWrong=fresh&&normalDeg>6&&nativeError>Math.max(1.2,1.65*error)&&error<2.9;
            const precise=error<2.75&&Math.abs(normal(fit.rotation)[2])<.49;
            const usePrint=thin||likelyWrong||precise||!!(verifying(now)&&verifiedPose.override&&normalDeg>6&&nativeError>error);
            if(fresh)log.input('plane-comparison',{atFrameMs:atMs,reference:read.id,nativeError,normalDeg,errorPx:error,
                angleToCameraDeg:Math.acos(Math.min(1,Math.abs(normal(fit.rotation)[2])))*180/Math.PI,usePrint});
            if(thin){
                const recent=verifiedPose&&atMs-verifiedPose.atMs<240;
                if(recent&&difference(verifiedPose.rotation,fit.rotation)>70){
                    log.reject('print-flipped',{...meta,referenceMs:verifiedPose.atMs});
                    anchor=verifiedPose.anchor;paper.reset();return;
                }
                // Validate the side of an extremely foreshortened square on
                // two independent captures before rendering it for the first time.
                if(!recent&&result.quality.projectedDepthPx<13){
                    const ok=verify&&atMs>verify.atMs&&atMs-verify.atMs<300&&difference(fit.rotation,verify.rotation)<15;
                    verify={atMs,rotation:fit.rotation};
                    if(!ok){log.reject('await-print-direction',meta);return;}
                }
            }
            if(error<3){
                verifiedPose={atMs,rotation:fit.rotation,anchor,thin,override:usePrint};
                meta.paperAgreement={normalDeg,nativeError,override:usePrint};
            }
            if(fresh&&!usePrint)return;
        }
        if(thin){
            if(!fit||error>2.75){log.reject('inconsistent-printed-plane',meta);paper.reset();return;}
            tracking={points,atMs};
        }else tracking=null;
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
        if(view && currentView!==view){epoch++;anchor=null;lastNative=null;paper.reset();forget();}
        view=currentView;
        expire(now);
        const nativeFresh=now-nativeAt<220;
        const checkPlane=enhanced&&lastNative&&
            ((verifying(now)&&verifiedPose.override)||Math.abs(normal(lastNative.rotation)[2])<.92);
        const inspectPrint=!nativeFresh||blocked||!!checkPlane;
        const reason=!ready?'not-ready':pending?'busy':now-lastSample<(!inspectPrint?(enhanced?48:165):32)
            ?'interval':rejectFrame(frameNumber,presented,videoTime,prior,now);
        const decision={frameId:presented?.id??null,videoTime,frameSource:raw?'aligned-camera-video':'xr-camera-background'};
        if(reason){log.input('scan-skipped',{...decision,reason});return;}
        const ratio=Math.min(1,870/Math.max(canvas.width,canvas.height));
        let w=Math.round(canvas.width*ratio),h=Math.round(canvas.height*ratio);
        // Do not interpolate a small camera frame up to the display size.
        // Keep a native-resolution crop when an aligned video is available.
        const detail=raw&&enhanced&&inspectPrint;
        if(detail){
            const vw=raw.turns%2?raw.video.videoHeight:raw.video.videoWidth;
            const vh=raw.turns%2?raw.video.videoWidth:raw.video.videoHeight;
            const scale=Math.min(vw/k.width,vh/k.height,2160/Math.max(k.width,k.height));
            w=2*Math.floor(k.width*scale/2);h=2*Math.floor(k.height*scale/2);
        }
        if(!w||!h)return;
        if(w!==source.width||h!==source.height){source.width=w;source.height=h;}
        const sx=w/k.width,sy=h/k.height;
        let hint=anchor?.points;
        if(lastNative && (!hint || (nativeFresh && now-anchor.atMs>220)))hint=outline(lastNative,side,k);
        const offset=[0,0];
        const hintAt=Math.max(lastNative?.atMs??-Infinity,anchor?.atMs??-Infinity);
        const localHint=enhanced&&anchor&&now-anchor.atMs<210?anchor.points:
            lastNative?.atMs===hintAt?outline(lastNative,side,k):anchor?.points;
        let rw=w,rh=h;
        if(detail&&tracking&&now-tracking.atMs<140&&w*h>540000){
            const pts=tracking.points,xs=pts.map(p=>p.x*sx),ys=pts.map(p=>p.y*sy);
            const pad=Math.max(64,.65*Math.max(Math.max(...xs)-Math.min(...xs),Math.max(...ys)-Math.min(...ys)));
            offset[0]=Math.max(0,Math.floor(Math.min(...xs)-pad));offset[1]=Math.max(0,Math.floor(Math.min(...ys)-pad));
            rw=Math.min(w,Math.ceil(Math.max(...xs)+pad))-offset[0];
            rh=Math.min(h,Math.ceil(Math.max(...ys)+pad))-offset[1];
        }
        const point=p=>({x:p.x*sx-offset[0],y:p.y*sy-offset[1]});
        const quad=hint?.map(point),localQuad=localHint?.map(point);
        if(raw)drawCamera(ctx,raw.video,w,h,raw.turns);
        else ctx.drawImage(canvas,0,0,w,h);
        const frame=ctx.getImageData(offset[0],offset[1],rw,rh);
        const hintAgeMs=Number.isFinite(hintAt)?now-hintAt:null;
        lastSample=now;prior={frame:presented,videoTime};
        log.input('scan-sent',{...decision,searchPrint:inspectPrint,workPx:[rw,rh],sourcePx:[w,h],offset});
        pending={atMs:presented?.atMs??now,readStartedAtMs:now,cameraFrame:presented??null,epoch,k,sx,sy,size:[w,h],hintAgeMs,videoTime,
            frameSource:raw?'aligned-camera-video':'xr-camera-background',turns:raw?.turns??null};
        pending.offset=offset;
        worker.postMessage({variant:'C',width:rw,height:rh,pixels:frame.data.buffer,quad,localQuad,checkCover:accepted==='qr',
            shallow,motion,lowVisibility,reacquire,continuity,zeroRegion,motionSeed,offset,
            focal:k.fx*sx,at:pending.atMs,resetFlow:!verifiedPose,
            searchPrint:inspectPrint,local:!blocked&&hintAgeMs!==null&&hintAgeMs<420},[frame.data.buffer]);
    }
    return {nativePose,loss,sample,expire,needsCurrentFrame:()=>performance.now()-nativeAt>=220||blocked||
        !!(enhanced&&lastNative&&(Math.abs(normal(lastNative.rotation)[2])<.92||verifying(performance.now())&&verifiedPose.override)),
        close(){closed=true;pending=null;worker.terminate();}};
}
