import {ReturnSteady} from '../../torafugu-nabe-set/20261218-nabe-desk-b-125-127/return-steady.mjs';
import {ReturnGuard} from '../../torafugu-nabe-set/20261218-nabe-desk-b-125-127/return-guard.mjs';
import {recordPlacementInput} from '../../torafugu-nabe-set/20261212-nabe-desk-b-101-103/input-audit.mjs';
import {StableDepth} from '../../torafugu-nabe-set/20261215-nabe-desk-b-104-106/stable-depth.mjs';
import {StableContact} from './stable-contact.mjs';
import {SteadyRim} from '../../torafugu-nabe-set/20261218-nabe-desk-b-125-127/steady-rim.mjs';
import {RecoveryRim} from '../../torafugu-nabe-set/20261218-nabe-desk-b-125-127/recovery-rim.mjs';
import {SettledRim} from '../../torafugu-nabe-set/20261218-nabe-desk-b-125-127/settle.mjs';
import {RestRim} from '../../torafugu-nabe-set/20261218-nabe-desk-b-125-127/rest.mjs';
import {SwingContinuity as OrbitWood} from '../../torafugu-nabe-set/20261218-nabe-desk-b-125-127/orbit-wood.mjs';
import {NativeReturn} from '../../torafugu-nabe-set/20261218-nabe-desk-b-125-127/native-return.mjs';
import {RestRim as LightRest} from '../../torafugu-nabe-set/20261218-nabe-desk-b-125-127/light-rest.mjs';
import {SwingContinuity} from '../../torafugu-nabe-set/20261218-nabe-desk-b-125-127/swing.mjs';
import {checkFraming} from '../../torafugu-nabe-set/20261218-nabe-desk-b-125-127/framing.mjs';
import {AngleContinuity} from '../../torafugu-nabe-set/20261218-nabe-desk-b-125-127/angle.mjs';
import {WoodContinuity} from '../../torafugu-nabe-set/20261218-nabe-desk-b-125-127/continuity.mjs';
import {samplePlacement, markPlacement, captureRawPose, lossWindow} from '../../torafugu-nabe-set/20261218-nabe-desk-b-125-127/placement-review.mjs';
import {LowContact} from '../../torafugu-nabe-set/20261212-nabe-desk-b-098-100/low-contact.mjs';
import {EarlyScale as ReversalScale} from '../../torafugu-nabe-set/20261212-nabe-desk-b-098-100/reversal-scale.mjs';
import {ViewContact} from '../../torafugu-nabe-set/20261212-nabe-desk-b-095-097/view-contact.mjs';
import {EarlyScale} from '../../torafugu-nabe-set/20261212-nabe-desk-b-095-097/early-scale.mjs';
import {rememberView} from '../../torafugu-nabe-set/20261208-nabe-surface-light-v075/surface-evidence.mjs';
import {MultiViewDesk} from '../../torafugu-nabe-set/20261211-nabe-desk-b-v085/recovery.mjs';
import {ReturnDesk} from '../../torafugu-nabe-set/20261212-nabe-desk-b-092-094/return-desk.mjs';
import {observeTrial, endObservation, markVisual, revealPlacement} from './observation.mjs';
import {PairedSlide} from '../../torafugu-nabe-set/20261208-nabe-desk-b-076-078/paired-slide.mjs';
import {ExposureAttitude} from '../../torafugu-nabe-set/20261208-nabe-desk-b-079-081/exposure-attitude.mjs';
import {GroundedContact} from '../../torafugu-nabe-set/20261211-nabe-desk-b-v085/height.mjs';
import {SideContact} from '../../torafugu-nabe-set/20261211-nabe-desk-b-086-088/side-contact.mjs';
import {ScaleAgreement} from '../../torafugu-nabe-set/20261211-nabe-desk-b-086-088/scale.mjs';
import {beginDelivery} from './delivery.mjs';
import {variant} from '../../torafugu-nabe-set/20261218-nabe-desk-b-125-127/variants.mjs';
import {ShortSweep} from '../../torafugu-nabe-set/20261209-nabe-desk-b-082-084/short-sweep.mjs';
import {TangentSteady} from '../../torafugu-nabe-set/20261209-nabe-desk-b-082-084/tangent-steady.mjs';
import {newGrainStats,noteSurface,finishGrain} from '../../torafugu-nabe-set/20261126-brush-alva-grain-tracks-v041/grain-tracks.mjs';
import {SpreadTracks} from '../../torafugu-nabe-set/20261126-brush-alva-grain-scale-v042/spread.mjs';
import {trackingRuntime,acquireTracker,releaseTracker} from '../../torafugu-nabe-set/20261129-brush-alva-preview-v057/tracker-runtime.mjs';
import {rememberSurfaceSeed,verifySurfaceHistory} from '../../torafugu-nabe-set/20261128-brush-alva-speed-v043/surface-speed.mjs';
import {pc,createScene,referenceMode} from './ar-model.mjs';
import {beginTrial,mark,sample,finish,permission,updateRecord,savePlacement,history as trialHistory} from './record.mjs';
import {initializeDeskPicker} from '../../torafugu-nabe-set/20261129-brush-alva-repeat-v056/joint-results.mjs';
import {showConditionResults} from './results.mjs';
import {createFrameMonitor} from '../../torafugu-nabe-set/20261129-brush-alva-repeat-v056/frame-monitor.mjs';
import {watchCameraFrames} from '../../torafugu-nabe-set/20261129-brush-alva-preview-v057/camera-frames.mjs';
import {WorldVertical,intersectTable,sdkTable,patchTable,reference} from '../../torafugu-nabe-set/20261121-brush-alva-blippar-v007/table.mjs';
import {grayscale,locateSurface} from '../../torafugu-nabe-set/20261121-brush-alva-stable-v010/surface.mjs';
import {tabletopReference,waitStage,help} from '../../torafugu-nabe-set/20261123-brush-alva-table-v018/table-search.mjs';
import {frameCues,heightCues,visibleCrop,centralFeatures} from '../../torafugu-nabe-set/20261123-brush-alva-height-v021/surface-guide.mjs';
import {setTrackedCamera} from '../../torafugu-nabe-set/20261121-brush-alva-blippar-v007/alva.mjs';
import {MetricScale as PreviousScale} from '../../torafugu-nabe-set/20261128-brush-alva-speed-v043/intervals.mjs';
import {startDecodedFrames} from '../../torafugu-nabe-set/20261207-nabe-startup-070-072/startup.mjs';
import {withFastScale} from '../../torafugu-nabe-set/20261128-brush-alva-tail-v047/scale-fast.mjs';
import {withEarlyMetric} from '../../torafugu-nabe-set/20261129-brush-alva-repeat-v056/early-metric.mjs';
import {withMotionScale} from '../../torafugu-nabe-set/20261130-brush-alva-placement-062-064/joint-scale.mjs';
import {attachSweepSeed} from '../../torafugu-nabe-set/20261129-brush-alva-grain-hold-v060/sweep-seed.mjs';
import {needsReference} from '../../torafugu-nabe-set/20261130-brush-alva-placement-062-064/early-table.mjs';
import {TableWitness} from '../../torafugu-nabe-set/20261130-brush-alva-placement-062-064/early-table.mjs';
import {projectObservedPlane} from '../../torafugu-nabe-set/20261129-brush-alva-repeat-v056/early-plane.mjs';
import {axialSeed,refineTableDepth} from '../../torafugu-nabe-set/20261130-brush-alva-placement-062-064/early-table.mjs';
import {PlacedAnchor} from '../../torafugu-nabe-set/20261125-brush-alva-keep-placement-v036/anchor.mjs';
import {createGuide,showGuide,slideMs} from '../../torafugu-nabe-set/20261123-brush-alva-guide-v015/guide.mjs';
import {SteadyView} from '../../torafugu-nabe-set/20261208-nabe-desk-b-076-078/steady.mjs';
import {rememberPlane,retainedContact,sameTexture} from '../../torafugu-nabe-set/20261124-brush-alva-placement-v022/placement.mjs';

import {createTableFrame,wideTableReference} from '../../torafugu-nabe-set/20261130-brush-alva-placement-062-064/early-table.mjs';
import {createGrainFrame} from '../../torafugu-nabe-set/20261124-brush-alva-grain-v024/grain.mjs';

import {placementCue,recentTurn,prompts} from '../../torafugu-nabe-set/20261124-brush-alva-feedback-v028/feedback.mjs';

import {createReturnGuide,sweepPrompts} from '../../torafugu-nabe-set/20261124-brush-alva-return-v030/return-guide.mjs';
import {nearbyReference,locateNearby} from '../../torafugu-nabe-set/20261124-brush-alva-nearby-v032/nearby-plane.mjs';

import {storeUnscaled} from '../../torafugu-nabe-set/20261125-brush-alva-scale-contact-v034/contact.mjs';
import {createTrace} from '../../torafugu-nabe-set/20261125-brush-alva-startup-trace-v037/trace.mjs';

const $=id=>document.getElementById(id),viewport=$('viewport');
let video=$('camera-feed');
const sdk='https://cdn.jsdelivr.net/gh/alanross/AlvaAR@7796af500ee92001ac2a9888363ff64d7a3bee75/dist/alva_ar.js';
const version=document.body.dataset.algorithm;
const mode=variant(version);
const DeskPhotos=mode.grainReturn ? ReturnDesk : MultiViewDesk;
const ContactReview=mode.heightStable?StableContact:mode.lowContact?LowContact:mode.viewContact?ViewContact:mode.contact?SideContact:GroundedContact;
const StartupSlide=PairedSlide;
const stabilityTrial=true;
const speedTrial=version==='v083'||version==='v084';
import {item} from './item.mjs';
const targetRim=item.widthCm/100,sourceRim=targetRim;
$('trace-info').hidden=new URLSearchParams(location.search).get('review')!=='1';
let session,lastAttempt;
let retryParents=[];
const MetricScale=withMotionScale(withEarlyMetric(withFastScale(PreviousScale)));
function showTrialResults(){
    if(!document.body.classList.contains('review'))return;
    showConditionResults($('joint-results'),trialHistory(),version,deskPicker.value,lastAttempt);
}
const deskPicker=initializeDeskPicker($('desk-kind'),showTrialResults);
for(const id of ['case-table','case-light','case-load'])$(id).addEventListener('change',showTrialResults);
showTrialResults();
function resultText(t){
    const seconds=ms=>ms==null?'観測中に未到達':(ms/1000).toFixed(3)+'秒';
    const m=t.log.presentation.milestones;
    return ['AR開始から　ボタン表示 '+seconds(m.buttonVisible.sinceStartActionMs),'カメラ取得完了から　ボタン表示 '+seconds(m.buttonVisible.sinceStreamMs),'操作可能 '+seconds(m.buttonEnabled.sinceStreamMs),
        '木目の追跡率 '+(t.log.grain.retentionPercent==null?'未測定':t.log.grain.retentionPercent+'%')+'（'+t.log.grain.matched+'/'+t.log.grain.tested+'）',
        '机面を見失った合計 '+(t.log.grain.lostMs==null?'初検出なし':seconds(t.log.grain.lostMs)),
        '料理の初描画 '+seconds(m.firstDish.sinceStreamMs)].join(' ／ ');
}

function clockTime(t,kind,stamp,now){
    const stats=t.log.clocks[kind];
    if(!Number.isFinite(stamp)||Math.abs(now-stamp)>=300){stats.fallback++;return now;}
    const lag=now-stamp;
    stats.samples++;
    stats.meanArrivalLagMs+=(lag-stats.meanArrivalLagMs)/stats.samples;
    stats.minArrivalLagMs=Math.min(stats.minArrivalLagMs??lag,lag);
    stats.maxArrivalLagMs=Math.max(stats.maxArrivalLagMs??lag,lag);
    return stamp;
}
function projection(t){
    const {capture,intrinsics:k}=t.optics;
    const box=viewport.getBoundingClientRect(),canvas=$('application-canvas').getBoundingClientRect();
    const zoom=Math.max(box.width/capture.width,box.height/capture.height);
    const left=box.left+(box.width-capture.width*zoom)/2,top=box.top+(box.height-capture.height*zoom)/2;
    const matrix=t.scene.camera.camera.projectionMatrix.data;
    const checks=[[.5,.5],[.2,.5],[.8,.5],[.5,.2],[.5,.8]].map(([u,v])=>{
        const x=box.left+u*box.width,y=box.top+v*box.height;
        const rayX=((x-left)/zoom-k.cx)/k.fx,rayY=(k.cy-(y-top)/zoom)/k.fy;
        const renderX=canvas.left+(1+matrix[0]*rayX-matrix[8])*canvas.width/2;
        const renderY=canvas.top+(1-matrix[5]*rayY+matrix[9])*canvas.height/2;
        return Math.round(100*Math.hypot(x-renderX,y-renderY))/100;
    });
    return {frame:[video.videoWidth,video.videoHeight],tracking:[capture.width,capture.height],
        viewport:[box.width,box.height],cropPerSideCssPx:[box.left-left,box.top-top],
        intrinsics:{fx:k.fx,fy:k.fy,cx:k.cx,cy:k.cy},fxCss:k.fx*zoom,
        renderFovY:t.scene.camera.camera.fov,projectionErrorCssPx:checks};
}
const overlay=$('desk-overlay'),dots=[...overlay.querySelectorAll('.grain-point')];
function positionMark(mark,point){
    if(!point){if(!mark.hidden)mark.hidden=true;return;}
    if(mark.hidden)mark.hidden=false;
    if(mark.style.left!==(point.u*100)+'%')mark.style.left=(point.u*100)+'%';
    if(mark.style.top!==(point.v*100)+'%')mark.style.top=(point.v*100)+'%';
}
function drawEvidence(t,stage,now){
    const visible=!t.placed&&!t.calibrating&&!['ready','frames','startup','loading','sensor'].includes(stage);
    overlay.hidden=!visible;
    if(!visible)return;
    const fresh=t.centralSample&&now-t.centralSample.time<=380&&now-t.lastPose<=220;
    const central=fresh?t.centralSample.points:[];
    dots.forEach((mark,i)=>positionMark(mark,central[i]));
    const log=t.log.surfaceSamples;
    if(central.length)log.firstVisibleCentralMs??=Math.round(now-t.began);
}
function say(msg){
    overlay.hidden=true;
    $('instruction').hidden=true;delete $('instruction').dataset.stage;
    $('status').hidden=false;
    if($('status').textContent!==msg)$('status').textContent=msg;
}
const deskPrompts={
    surface:['中央の丸を置きたい場所に','周囲の木目を使って机面を確認しています。'],
    aim:['置きたい場所を中央に映します','同じ木目に向けたまま、スマホを少し動かして戻します。'],
    tracking:['映像は更新中です。机の模様を探しています','置きたい場所に向けたまま、木目が見える辺りでスマホを少し横にずらしてください。'],
    startSweep:['木目が見えました','スマホを少し前後か左右に動かして戻します。'],
    move:['机面を捉えました','同じ木目を映したまま、スマホを少し動かして戻します。'],
    match:['動きを一度捉えました','同じ場所に向けたまま、ゆっくり戻してください。'],
    turn:['スマホの向きを保ってください','置きたい場所を映したままスマホ全体を動かします。'],
    deskGrain:['机面を探しています','枠に木目を入れたまま、スマホを少し動かしてください。'],
    returnSweep:['動きを捉えました','来た方向へゆっくり戻してください。'],
    returning:['そのまま元の位置へ','同じ場所に向けたまま戻してください。'],
    anotherSweep:['大きさを照合しています','同じ場所を映したまま、もう一度ゆっくり動かして戻します。']
};
function cue(t,stage,now){
    drawEvidence(t,stage,now);
    $('status').hidden=true;
    if($('instruction').dataset.stage!==stage){
        const counts=t.log.guidance;
        counts[stage]??={shown:0,firstMs:Math.round(now-t.began)};
        counts[stage].shown++;
        const prompt=deskPrompts[stage]||sweepPrompts[stage]||prompts[stage]||heightCues[stage]||frameCues[stage]||help[stage];
        if(prompt){
            const box=$('instruction');box.hidden=false;box.dataset.stage=stage;
            $('instruction-title').textContent=prompt[0];$('instruction-detail').textContent=prompt[1];
        }else showGuide(stage);
    }
}
function guideFrame(t,now,pose,available=false){
    if(!t.placed && t.frameMonitor && now-t.frameTime>650){
        if($('instruction').dataset.stage!=='waiting-video'){
            say('新しいカメラ映像を待っています。');
            $('instruction').dataset.stage='waiting-video';
        }
        return;
    }
    const stage=t.guide(now,{pose,table:pose&&!!t.hit?.visual,scale:t.metric.mapMeters>0,
        asset:t.ready,available,tilt:t.tilt});
    const waiting=waitStage(t,now);
    // The previous version could give motion instructions on the strength
    // of central image features alone, before a plane had been observed.
    const cueName=placementCue({available,waiting,tiltCue:stage,
        side:null,
        grain:pose&&t.centralSample?.points?.length>0&&now-t.centralSample.time<=380,
        arc:t.metric.arcs.length>0,turn:waiting==='scale'&&recentTurn(t.metric.poses)});
    const canGuide=pose && !t.metric.mapMeters && t.motionCount>0 && now-t.lastMotionAt<=350;
    const instruction=canGuide?t.returnGuide(cueName,t.metric.poses,t.metric.arcs,now,t.scene.camera.right):cueName;
    cue(t,instruction,now);
}
function waitingState(t){
    const now=performance.now();
    function windowStats(rows){
        const recent=rows.filter(r=>now-r.time<=5600);
        let gap=0;
        for(let i=1;i<recent.length;i++)gap=Math.max(gap,recent[i].time-recent[i-1].time);
        return {samples:recent.length,spanMs:recent.length?Math.round(recent.at(-1).time-recent[0].time):0,maxGapMs:Math.round(gap)};
    }
    return {waitingFor:waitStage(t,now),surfaceSamples:{...t.log.surfaceSamples},
        modelLoaded:!!t.ready,currentTable:!!t.hit?.visual,scaleEstimated:t.metric.mapMeters>0,
        usableAccelerations:t.motionCount,visual:windowStats(t.metric.poses),motion:windowStats(t.metric.motion)};
}
// The first five seconds can be replayed from the exported review on PC.
// Keep numeric samples from the current tracking segment only, in local storage.
function captureStartMotion(t){
    if(!t.recordStartMotion||t.log.firstFiveSeconds)return;
    const end=t.began+5000;
    const poses=t.metric.poses.filter(r=>r.time>=t.began&&r.time<=end);
    const motion=t.metric.motion.filter(r=>r.time>=t.began&&r.time<=end);
    const origin=poses[0]?.p;
    const relativeMs=r=>Math.round((r.time-t.began)*10)/10;
    const rounded=x=>Number(x.toFixed(6));
    t.log.firstFiveSeconds={intervalMs:[0,Math.min(5000,Math.round(performance.now()-t.began))],
        resets:t.log.trackingResets,
        pose:poses.map(r=>[relativeMs(r),...r.p.map((x,k)=>rounded(x-origin[k])),...r.q.map(rounded)]),
        acceleration:motion.map(r=>[relativeMs(r),...r.a.map(rounded)])};
    mark(t,'startMotionCapturedMs');
}
function captureWindow(t,key,reason){
    if(!t.recordStartMotion||t.log[key])return;
    const positions=t.metric.poses,accelerations=t.metric.motion,origin=positions[0]?.p;
    if(!origin||!accelerations.length)return;
    const row=(time,values)=>[Math.round((time-t.began)*10)/10,...values.map(x=>Number(x.toFixed(6)))];
    t.log[key]={reason,resets:t.log.trackingResets,intervalBreaks:t.metric.diagnostics.intervalBreaks||0,
        pose:positions.map(r=>row(r.time,[...r.p.map((x,k)=>x-origin[k]),...r.q])),
        acceleration:accelerations.map(r=>row(r.time,r.a))};
}
function stop(msg=''){
    const t=session;if(!t)return;
    $('view-if-stuck').hidden=true;
    endObservation(t,msg);
    t.deskPhotos?.close();
    if(!t.calibrating){
        finishGrain(t.log.grain,Math.round(performance.now()-t.began));
        captureStartMotion(t);captureWindow(t,'outcomeMotion','end');
        if(!t.placed)t.log.waitAtEnd=waitingState(t);
        if(t.optics && t.scene)t.log.finalProjection=projection(t);
        finish(t,msg);
    }
    if(new URLSearchParams(location.search).get('review')==='1'){t.trace?.finish('end',performance.now());
        lastAttempt=t.trace?{...t.log,startupMotion:t.trace.data}:t.log;
        $('feedback-row').hidden=false;
        $('measurements').hidden=t.log.events.placedMs==null;
        const placed=t.contactReview.current, reading=row=>row?.status==='estimated'?(row.displayedBottomAboveWoodMm>0?'+':'')+(row.displayedBottomAboveWoodMm??row.centralSilhouetteAboveWoodMm)+' mm':'未計測';
        $('contact-result').textContent='木目から推定した皿底の高さ（＋は机より上）　置いた直後 '+reading(placed?.initial)+' ／ 横から '+reading(placed?.side);
        $('comparison-result').textContent=resultText(t);$('retry-of-row').hidden=false;
        $('comparison-result').hidden=false;$('save-attempt').hidden=false;}
    showTrialResults();
    $('wood-actions').hidden=true;hidePlacement(t);
    session=null;
    t.controller.abort();
    for(const fn of t.cleanup.reverse()){
        try{fn();}catch(error){console.warn('AR resource cleanup',error);}
    }
    video.pause();video.srcObject=null;
    const oldVideo=video;
    video=oldVideo.cloneNode(false);
    oldVideo.replaceWith(video);
    viewport.removeAttribute('data-preview-frame');
    $('paired-feed').width=$('paired-feed').height=1;
    if(t.scene){
        const canvas=$('application-canvas');
        canvas.replaceWith(canvas.cloneNode(false));
    }
    $('ar').hidden=true;$('menu').hidden=false;$('notice').textContent=msg;$('start').disabled=false;
    $('start').textContent=msg?'もう一度ARを開始':'ARを開始';
    document.body.classList.remove('active','alva-active');
    $('optics-check').hidden=true;$('optics-open').hidden=true;
    $('tools').hidden=false;$('bottom').hidden=false;
}
function listen(t,name,fn){
    window.addEventListener(name,fn);t.cleanup.push(()=>window.removeEventListener(name,fn));
}
const angle=()=>Number(screen.orientation?.angle??window.orientation??0);
function sensors(t){
    listen(t,'deviceorientation',e=>{
        t.early?.orient(performance.now(),e,angle());
        if(t.placed)t.deskAttitude?.orient(performance.now(),e,angle());
        if(Number.isFinite(e.beta)&&Number.isFinite(e.gamma))t.tilt={time:performance.now(),beta:e.beta,gamma:e.gamma};
    });
    listen(t,'devicemotion',e=>{
        if(t.calibrating||t.suspended)return;
        const a=e.acceleration;if(!a||![a.x,a.y,a.z].every(Number.isFinite))return;
        t.motionCount++;
        const s=angle()*Math.PI/180;
        const now=performance.now(),stamp=e.timeStamp;
        t.lastMotionAt=now;
        const time=clockTime(t,'motion',stamp,now);
        const acceleration=[a.x*Math.cos(s)-a.y*Math.sin(s),a.x*Math.sin(s)+a.y*Math.cos(s),a.z];
        t.trace?.acceleration(now,time,acceleration);
        t.fixed.acceleration(time,acceleration);
        t.early?.sensor(time,acceleration,e.rotationRate,angle());
        if(!t.chosen?.windows)t.short?.acceleration(time,acceleration);
        if(t.placed)t.deskAttitude?.motion(time,e.rotationRate,angle());
    });
}
function hidePlacement(t,trackingLoss=false){
    t.continuity?.reset();
    $('contact-step').hidden=true;
    for(const el of rangeButtons)el.hidden=true;
    $('mark-shake').hidden=!t.placed;$('mark-shift').hidden=$('mark-tilt').hidden=$('mark-size').hidden=!t.placed;$('mark-float').hidden=!t.placed;$('mark-sink').hidden=!t.placed;
    if(trackingLoss&&t.placed&&t.wasDrawn){
        say('料理を置いた木目をもう一度映してください。戻らないときは「置き直す」を押してください。');
        const intervals=t.log.trackingVisibilityGaps??=[];
        const hiddenMs=Math.round(performance.now()-t.began);
        if(intervals.length<140)intervals.push({hiddenMs,
              framesBeforeLoss:intervals.length<12 ? lossWindow(t,hiddenMs) : undefined,
              reason:t.anchor?.loss?.reason??null,previousDraw:t.lastDrawInfo,
              lastFrameCheck:t.lastFrameCheck??null,
              placement:t.log.contactReview?.placements?.length??null});
    }
    // The WebGL drawing buffer is preserved between camera frames. Remove
    // both composite layers immediately, even if no next camera frame arrives.
    $('viewport').removeAttribute('data-placement-frame');
    $('paired-feed').hidden=true;
    if(t.scene){
        t.scene.dish.enabled=false;
        if(t.wasDrawn)t.scene.app.render();
    }
    t.wasDrawn=false;
}
function clearDesk(t){
    resetRange();
    t.contactReview?.reset();t.short?.reset();$('mark-shake').hidden=true;$('mark-shift').hidden=$('mark-tilt').hidden=$('mark-size').hidden=true;$('mark-float').hidden=true;$('mark-sink').hidden=true;
    t.deskStartViews=[];
    t.deskPhotos?.close();t.deskPhotos=null;
    t.pendingTap=null;
    t.grain?.clear();
    t.observedTable=null;t.planePhotos.clear();
    t.preScalePlane=null;
    t.lastPlaneScale=null;
    t.anchor=null;
    $('resume-camera').hidden=true;
    
    t.savedPlane=null;
    t.centralSample=null;overlay.hidden=true;
    t.guide=createGuide();t.returnGuide=createReturnGuide();
    t.lastTableSeen=-Infinity;
    t.samples=[];t.refs=[];t.hit=null;t.placed=false;t.anchorDepth=0;t.lastPose=-Infinity;
    t.steady.reset();hidePlacement(t);
    $('recovery').hidden=false;
    $('size-state').hidden=true;
    $('adjust').hidden=true;$('target').hidden=false;$('place').hidden=false;
    setCanPlace(false);
}
function setCanPlace(ready){
    const t=session;
    if(t?.log.grainHold && t.log.events.placedMs==null){
        if(t.wasPlaceable && !ready)t.log.grainHold.dropsBeforeFirstTap++;
        t.wasPlaceable=ready;
    }
    if(t?.recordStartMotion && ready!==!!t.buttonReady){
        t.buttonReady=ready;
        const changes=t.log.buttonChanges??=[];
        if(changes.length<120)changes.push({ms:Math.round(performance.now()-t.began),enabled:ready});
    }
    $('place').disabled=!ready;$('target').disabled=!ready;
    if(ready)$('view-if-stuck').hidden=true;
    $('target').classList.toggle('search',!ready);
}
function usableContact(t,now){
    t.contactFailure=null;
    if(!t.ready)t.contactFailure='not-ready';
    else if(!(t.metric.mapMeters>0))t.contactFailure='no-scale';
    else if(now-t.lastPose>220)t.contactFailure='pose-too-old';
    else if(now-t.lastScan>220)t.contactFailure='scan-too-old';
    if(t.contactFailure)return null;
    const camera=t.scene.camera;
    const hit=projectObservedPlane(t.observedTable,camera,now,intersectTable);
    if(!hit){t.contactFailure='no-plane-hit';return null;}
    const x=camera.right.clone().sub(hit.up.clone().mulScalar(camera.right.dot(hit.up)));
    if(x.lengthSq()<.04){t.contactFailure='degenerate-axis';return null;}
    if(!checkFraming(t,hit,now,targetRim,mode.framing)){t.contactFailure='too-close';return null;}
    return {hit,x:x.normalize()};
}
function rejected(t,now,reason){
    const age=time=>Number.isFinite(time)?Math.round(now-time):null;
    traceTap(t,'rejected-'+reason,now);
    const history=t.log.rejectedPlacements??=[];
    t.log.rejectedTapMs=t.log.lastPlaceTapMs;
    if(history.length<40)history.push({tapMs:t.log.lastPlaceTapMs,ms:Math.round(now-t.began),
        reason,poseAgeMs:age(t.lastPose),scanAgeMs:age(t.lastScan),scale:t.metric.mapMeters??null});
}
function metricView(t,mode){
    return Object.create(t.fixed,{mapMeters:{get:()=>t.chosen[mode]?.metersPerMapUnit??null}});
}
function solveScale(t,now){
    if(t.chosen.windows)return;
    t.fixed.solve(now);
    const early=t.early?.estimate(now);
    const previous=early || t.short?.estimate(now) || (t.fixed.mapMeters && t.fixed.diagnostics.lastAccepted)||t.fixed.adaptiveLock||t.fixed.windowLock||t.quickScale?.choose(t.fixed.poses,t.fixed.motion,now);
    const lock=t.agreement?t.agreement.choose(t.fixed.poses,t.fixed.motion,now,previous):previous;
    if(!lock)return;
    if(t.log.firstSlide)t.log.firstSlide.selected={ms:Math.round(now-t.began),method:lock.method};
    t.chosen.windows=lock;
    const row=t.log.comparison.windows;
    row.scaleMs=Math.round(performance.now()-t.began);
    row.method=lock.method;row.metersPerMapUnit=lock.metersPerMapUnit;
    if(lock.durationsMs)row.durationsMs=lock.durationsMs;
    if(lock.axisAgreement!=null)row.axisAgreement=lock.axisAgreement;
}
function noteReady(t,mode,ms,plane=t){
    const row=t.log.comparison[mode];
    if(row.readyMs===null){
        row.readyMs=ms;
        row.readySource=plane.hit?.visual?'live':plane.savedPlane?.source||'retained';
        row.tableCheck=structuredClone(plane.log.contactCheck);
        row.readyMeters=t.chosen[mode].metersPerMapUnit;
        row.readyMethod=t.chosen[mode].method;
    }
}
function recordAvailability(t,now,contact){
    const reading=contact ? {...t,hit:{...contact.hit,visual:true}} : t;
    return sample(reading,now,!!contact);
}
// Numeric reference IDs only. Never serialize a plane photo.
const roots=new WeakMap();
function traceTap(t,event,now,contact){
    const log=t.log.tapReference??=[];
    if(log.length>=100)return;
    const obj=t.planePhotos?.views?.[0];
    let reference=null;
    if(obj&&typeof obj==='object'){
        if(!roots.has(obj))roots.set(obj,t.refSerial=(t.refSerial??0)+1);
        reference=roots.get(obj);
    }
    const hit=contact?.hit, eye=t.scene?.camera?.getPosition();
    const xyz=v=>v?[v.x,v.y,v.z]:null;
    log.push({event,ms:Math.round(now-t.began),reference,depth:hit?.depth??null,
        normal:xyz(hit?.up),centerMap:xyz(hit?.point),cameraMap:xyz(eye),
        heightM:hit && eye && t.metric?.mapMeters>0 ? eye.clone().sub(hit.point).dot(hit.up)*t.metric.mapMeters:null,
        meters:t.metric?.mapMeters??null,reason:t.contactFailure??null,enabled:!$('place').disabled});
}
$('place').addEventListener('pointerdown',()=>{if(session&&!session.placed)traceTap(session,'pointerdown',performance.now());},true);
function requestPlace(t){
    if(t.placed||t.pendingTap)return;
    const now=performance.now();
    t.log.lastPlaceTapMs=Math.round(now-t.began);
    const point=usableContact(t,now);
    traceTap(t,'click',now,point);
    if(!point){rejected(t,now,t.contactFailure);setCanPlace(false);return;}
    t.pendingTap={time:now,root:t.planePhotos.views[0]};
}
function place(t,contact){
    const {hit,x}=contact,{stage,dish}=t.scene;
    t.log.placementContact='matched-multiview-plane';
    if(t.recordStartMotion){
        const cameraToPlane=t.scene.camera.getPosition().clone().sub(hit.point);
        t.log.placedPlane={
            depthMeters:hit.depth*t.metric.mapMeters,
            cameraHeightAbovePlaneMeters:Math.abs(cameraToPlane.dot(hit.up))*t.metric.mapMeters,
            metersPerMapUnit:t.metric.mapMeters
        };
    }
    const z=new pc.Vec3().cross(x,hit.up).normalize(),m=new pc.Mat4(),u=hit.up;
    m.data.set([x.x,x.y,x.z,0,u.x,u.y,u.z,0,z.x,z.y,z.z,0,0,0,0,1]);
    stage.setPosition(hit.point);stage.setRotation(new pc.Quat().setFromMat4(m));
    stage.rotateLocal(0,t.config.rimYawOffsetDegrees,0);
    const scale=(targetRim/sourceRim)/t.metric.mapMeters;
    stage.setLocalScale(scale,scale,scale);t.placed=true;t.anchorDepth=hit.depth;
    const stats=t.log.deskPhotos={captured:0,maxPatches:0,attempts:0,matched:0,gaps:0,unmatched:0,shownFrames:0};
    t.deskPhotos?.close();t.deskPhotos=new DeskPhotos(stats,t.began,t.log.deskRecovery={},mode);t.deskAttitude=new ExposureAttitude();t.photoDrawing=false;
    t.recoveredRim=mode.returnSteady ? new ReturnSteady(t.log.returnRim??={}) : mode.restLight ? new LightRest(t.log.returnRim??={}) : mode.rest ? new RestRim(t.log.returnRim??={}) : mode.settle ? new SettledRim(t.log.returnRim??={}) :
        mode.steadyReturn ? new RecoveryRim(t.log.returnRim??={}) : null;
    t.nativeReturn=mode.nativeReturn?new NativeReturn(t.log.nativeReturn??={}):null;
    t.continuity=mode.returnGuard ? new ReturnGuard(t.log.continuity??={}) : mode.orbitWood ? new OrbitWood(t.log.continuity??={}) : mode.swing ? new SwingContinuity(t.log.continuity??={}) : mode.angle ? new AngleContinuity(t.log.continuity??={}) : mode.continuity ? new WoodContinuity(t.log.continuity??={}) : null;
    t.depth=mode.depthStable ? new StableDepth(t.log.depthStability={}) : null;
    t.contactReview.placed(t.deskStartViews??[],t.scene.camera,stage,performance.now());
    $('mark-float').textContent='浮いた';$('mark-sink').textContent='沈んだ';
    t.deskPhotos.prime(t.deskStartViews,t.optics.intrinsics,stage,t.metric.mapMeters,performance.now());t.deskStartViews=[];
    t.anchor=new PlacedAnchor(t.metric.mapMeters,
        t.observedTable?{...t.observedTable,meters:t.metric.mapMeters}:null);
    anchorEvent(t,'placed');
    $('size-state').hidden=false;$('size-state').dataset.metric='true';
    $('size-state').textContent='仮幅 '+item.widthCm+' cm';
    $('recovery').hidden=true;
    mark(t,'placedMs');dish.enabled=true;$('place').hidden=true;$('target').hidden=true;$('adjust').hidden=false;
    say('机の上で周りからご覧ください。');
}
function observePlane(t,image,camera,k,vertical,now,alva,visualOnly=false){
    const meters=t.metric.mapMeters;
    const scaleArrived=meters>0 && meters!==t.lastPlaneScale;
    // If scale arrives between scans, the first new viewpoint may contain too
    // little parallax. Recheck the next two real frames before resuming 95 ms.
    if(scaleArrived)t.metricRechecks=2;
    const retry=meters>0 && t.metricRechecks>0 && !t.hit?.visual && !t.savedPlane;
    const startupScan=t.early?.active && t.early.grain && vertical && !t.observedTable &&
        now-t.lastScan>=40 && (t.early.hasPlaneEvidence?t.early.hasPlaneEvidence():t.early.evidence()?.cal);
    if(!t.pendingTap && !scaleArrived && !startupScan && now-t.lastScan<(retry?30:95))return;
    if(retry&&!scaleArrived)t.metricRechecks--;
    t.lastPlaneScale=meters;
    const review=t.log.contactCheck;
    if(scaleArrived){
        review.firstScaleCheckMs??=Math.round(now-t.began);
        review.seedAtFirstScale??=!!t.preScalePlane && t.preScalePlane.segment===t.metric.poses &&
            now-t.preScalePlane.saved.observed<=1400;
    }
    t.lastScan=now;t.refs=t.refs.filter(ref=>now-ref.time<1150);
    t.samples=t.samples.filter(hit=>now-hit.time<850);
    let candidate=!t.observedTable && vertical ? t.early?.plane(camera,vertical,now) : null;
    const gray=grayscale(image);
    if(vertical && !candidate){
        for(const ref of t.refs){
            if(now-ref.time<140)continue;
            const found=locateSurface(ref.data.groups.length>=8 ? ref.data : ref.raw,gray,k,camera,vertical,t.metric.mapMeters);
            if(found){candidate={...found,visual:true};if(ref.data.groups.length>ref.data.originalCount)t.log.surfaceSamples.extendedMatches++;break;}
        }
        if(!candidate){
            // One additional two-view fit per scan, using a recent reference
            // with enough elapsed time for a measurable camera translation.
            let best=null;
            for(const ref of t.refs){
                const age=now-ref.time;
                if(ref.nearby && age>=140 && age<=850 &&
                    (!best||Math.abs(age-420)<Math.abs(now-best.time-420)))best=ref;
            }
            if(best){
                const stats=t.log.surfaceSamples;
                stats.nearbyFits++;
                const found=locateNearby(best.nearby,gray,k,camera,vertical,t.metric.mapMeters);
                if(found){
                    candidate={...found,visual:true,nearby:true};
                    stats.nearbyMatches++;
                }
            }
        }
    }
    // A fitted map plane can bridge low contrast at the reticle. Only use a
    // measured normal and require observations from different camera positions.
    if(!candidate&&!visualOnly&&alva.findPlane){
        const raw=alva.findPlane(100);
        const fitted=sdkTable(raw,camera,null);
        if(fitted&&(!vertical||fitted.up.dot(vertical)>.94))candidate=intersectTable(fitted.point,vertical||fitted.up,camera);
        if(!candidate&&vertical&&raw?.length===16&&raw.every(Number.isFinite)){
            // Some builds provide a stable cluster center but an unreliable normal.
            // Accept its height only near the reticle, with distributed tracked points.
            const center=new pc.Vec3(raw[12],-raw[13],-raw[14]);
            const contact=intersectTable(center,vertical,camera);
            if(contact&&contact.point.distance(center)<.20*contact.depth){
                const points=alva.getFramePoints?.()||[],quadrants=new Set();
                for(const {x,y} of points){
                    const dx=(x-k.cx)/k.fx,dy=(y-k.cy)/k.fy;
                    if(Math.abs(dx)<.28&&Math.abs(dy)<.28)quadrants.add((dx>0?1:0)+(dy>0?2:0));
                }
                if(quadrants.size>=3)candidate=contact;
            }
        }
    }
    if(!candidate&&!vertical){
        for(const r of t.refs){
            if(!r.photo||now-r.time<140)continue;
            const fitted=patchTable(r.photo,image,camera,k,null);
            if(fitted?.wellSupported){candidate={...fitted,visual:true};break;}
        }
    }
    // Measure the common height of raw features from separate keyframes.
    // A recent seed may identify where to search even when the single-pair fit fails.
    const wasConfirmed=!!t.observedTable;
    if(t.log.events.placeButtonEnabledMs!=null){
        t.observedTable=t.planePhotos.match(gray,k,camera,now);
    }else{
        t.observedTable=t.planePhotos.beforeReady(t.observedTable,gray,k,camera,vertical,now);
    }
    if(wasConfirmed&&!t.observedTable)
        t.log.surfaceSamples.multiviewLosses=(t.log.surfaceSamples.multiviewLosses||0)+1;
    if(vertical && !t.placed && !t.observedTable){
        const seed=t.preScalePlane;
        const usableSeed=seed && seed.segment===t.metric.poses && now-seed.saved.observed<=850;
        const prior=candidate || (usableSeed ? intersectTable(seed.saved.point,seed.saved.up,camera) : null) ||
            axialSeed(t.refs,gray,k,camera,vertical,now);
        if(prior){
            const refined=refineTableDepth(t.refs,gray,k,camera,vertical,prior,now);
            if(refined){
                const ref=wideTableReference(gray,k,camera);
                // The patches have map-space coordinates. They can be kept
                // while the independent camera/IMU scale solve is pending.
                const observed=rememberPlane(refined,camera,meters||null,ref,now);
                if(observed){
                    t.planePhotos.set(observed,refined,t.refs,gray,k,camera,now);
                    if(refined.startupGrain)t.log.firstSlide.firstRetainedStartupPlaneMs??=Math.round(performance.now()-t.began);
                    t.observedTable=observed;
                    candidate=refined;
                    const stats=t.log.surfaceSamples;
                    stats.multiViewFits=(stats.multiViewFits||0)+1;
                    stats.firstMultiViewMs??=Math.round(performance.now()-t.began);
                    stats.lastMultiView={parallaxPx:refined.parallaxPx,score:refined.score};
                }
            }
        }
    }
    let currentRef=null,freshRef=null;
    const lastReference=t.refs.at(-1);
    const extraShortView=!t.observedTable && lastReference &&
        needsReference(t.refs,camera,k,candidate?.depth??t.preScalePlane?.saved?.point.distance(camera.getPosition()),now);
    if(!lastReference || now-lastReference.time>140 || extraShortView){
        freshRef=tabletopReference(gray,k,camera);
        const data=t.grain?.update(freshRef,gray,k,camera,vertical,now)??freshRef,stats=t.log.surfaceSamples;
        currentRef=data;
        t.centralSample=t.crop?{time:now,points:centralFeatures(data.groups,k,t.crop)}:null;
        stats.references++;stats.lastOriginal=freshRef.originalCount;stats.lastUsable=data.groups.length;
        if(freshRef.groups.length>freshRef.originalCount)stats.extendedReferences++;
        const nearby=vertical && (!candidate?.visual || candidate.nearby);
        const surrounding=nearby?nearbyReference(gray,k,camera,t.crop):null;
        if(surrounding)stats.nearbyReferences++;
        const raw=wideTableReference(gray,k,camera);
        stats.lastDistinctWidePatches=raw.groups.length;
        stats.maxDistinctWidePatches=Math.max(stats.maxDistinctWidePatches||0,raw.groups.length);
        t.refs.push({time:now,data,raw,nearby:surrounding,photo:vertical?null:reference(image,camera,k)});
    }
    t.hit=null;
    if(t.savedPlane){
        const saved=t.savedPlane;
        if(!retainedContact(saved,camera,meters,now) || !sameTexture(saved,gray,k,camera)){
            t.savedPlane=null;
        }else saved.matched=now;
    }
    if(t.preScalePlane && (t.preScalePlane.segment!==t.metric.poses || now-t.preScalePlane.saved.observed>1400)){
        const reason=t.preScalePlane.segment!==t.metric.poses?'track-changed':'expired';
        review.reasons[reason]=(review.reasons[reason]||0)+1;
        t.preScalePlane=null;
    }
    if(meters && t.preScalePlane && !t.savedPlane){
        const check=verifySurfaceHistory(t.preScalePlane,candidate,gray,k,camera,vertical,meters,now);
        if(check.usedEarlier)review.earlierConfirmed=(review.earlierConfirmed||0)+1;
        review.reasons[check.reason]=(review.reasons[check.reason]||0)+1;
        if(check.plane){
            t.savedPlane=check.plane;
            review.firstConfirmationMs??=Math.round(now-t.began);
        }
        if(check.discard || check.plane)t.preScalePlane=null;
    }
    if(!candidate)return;
    const eye=camera.getPosition();
    const support=t.samples.filter(h=>eye.distance(h.eye)>.009*candidate.depth&&candidate.up.dot(h.up)>.985&&Math.abs(h.point.clone().sub(candidate.point).dot(candidate.up))<.035*candidate.depth);
    if(candidate.multiview || (support.length&&now-support[0].time>=120)){
        const checked=candidate.multiview || (candidate.visual&&support.some(h=>h.visual&&now-h.time>=120));
        t.hit={...candidate,visual:!!checked};
        if(checked){
            noteSurface(t.log.grain,Math.round(now-t.began));
            if(freshRef)t.grain?.seed(candidate,camera,freshRef,now);
            if(candidate.nearby)t.log.surfaceSamples.firstVerifiedNearbyMs??=Math.round(now-t.began);
            t.lastTableSeen=now;
            // Keep a recent corroborated image of the surface, in map coordinates.
            if(!meters && (!t.preScalePlane || now-t.preScalePlane.saved.observed>=150)){
                const seed=storeUnscaled(candidate,camera,currentRef||tabletopReference(gray,k,camera),now);
                if(seed){
                    seed.segment=t.metric.poses;
                    t.preScalePlane=rememberSurfaceSeed(seed,t.preScalePlane);
                    review.captured++;
                }
            }
            // A single-frame plane candidate can disagree with a table whose
            // texture is still tracked. Only a corroborated plane replaces it.
            const old=t.savedPlane;
            if(old && (old.up.dot(candidate.up)<.985 ||
                Math.abs(candidate.point.clone().sub(old.point).dot(old.up))*meters>.015))t.savedPlane=null;
            if(usableContact(t,now)){
                const next=rememberPlane(candidate,camera,meters,currentRef||tabletopReference(gray,k,camera),now);
                if(next)t.savedPlane=next;
            }
        }
    }
    t.samples.push({...candidate,time:now,eye:eye.clone()});
}
// Paint the oriented camera frame into the AR viewport. Reuse these same
// pixels for tracking so the preview and the model share a single crop.
function createPreview(t){
    const frame=$('live-feed'),ctx=frame.getContext('2d',{alpha:false});
    let request,lastPaint=-Infinity;
    function paint(){
        if(video.readyState<2||!video.videoWidth||!video.videoHeight)return;
        if(frame.width!==video.videoWidth)frame.width=video.videoWidth;
        if(frame.height!==video.videoHeight)frame.height=video.videoHeight;
        ctx.drawImage(video,0,0,frame.width,frame.height);
        if(!viewport.hasAttribute('data-preview-frame'))viewport.setAttribute('data-preview-frame','');
    }
    function display(now){
        if(session!==t)return;
        // The preview must keep moving even while SLAM is waiting for input.
        // Keep the full-viewport canvas crop used by the iPhone layout.
        if(!document.hidden && !t.suspended && $('paired-feed').hidden && now-lastPaint>=30){
            paint(); lastPaint=now;
        }
        request=requestAnimationFrame(display);
    }
    t.cleanup.push(()=>{cancelAnimationFrame(request);frame.width=1;frame.height=1;});
    display(performance.now());
    return {frame,paint};
}

function anchorEvent(t,event,detail){
    const log=t.log.anchorEvents;
    if(log.length<150)log.push({ms:Math.round(performance.now()-t.began),event,...detail});
}
function pauseAnchor(t,now,reason,deferHide=false){
    if(t.anchor.interrupt(now,reason)){
        t.contactReview.gap();
        t.depth?.gap();
        t.recoveredRim?.reset();
        t.layoutDrawn=false;t.anchor.loss.reason=reason;anchorEvent(t,'lost',{reason});
        t.nativeReturn?.reset();
        t.steady.reset();
        say('位置を確認中です。料理を置いた机の木目をもう一度映してください。');
    }
    if(!deferHide && t.wasDrawn && (reason!=='missing-pose'||now-t.anchor.loss.since>120))hidePlacement(t,true);
}
function frameLoop(t,alva,capture,ctx,preview,trackingFrame,acceptLiveFrame){
    const {camera,dish,app}=t.scene;const gravity=new WorldVertical();
    const paired=$('paired-feed'),background=paired.getContext('2d',{alpha:false});
    const snapshot=preview.frame;
    paired.width=video.videoWidth;paired.height=video.videoHeight;
    let lastGood=null,lostSince=null;
    t.frameMonitor=createFrameMonitor(performance.now());
    const frames=watchCameraFrames(video,frame,()=>session===t && !t.suspended && !document.hidden,
        t.log.cameraDelivery);
    t.cleanup.push(frames.stop);
    t.rearmFrames=frames.rearm;
    t.resumeFrames=()=>{
        t.continuity?.reset();
        t.deskPhotos?.interrupt();frames.reset();
        t.frameMonitor.received(performance.now());
    };
    const recentChecks=[];
    function expireDrawing(t,now){
        if(!t.wasDrawn)return;
        const age=now-(t.lastDrawnExposure??-Infinity);
        if(age>120){hidePlacement(t,true);return;}
        const log=t.log.deskRecovery;
        if(log){log.heldFrames=(log.heldFrames??0)+1;log.maxHoldMs=Math.max(log.maxHoldMs??0,Math.round(age));}
    }
    function drawDish(){
        t.lastDrawnExposure=t.currentExposure;
        const offset=camera.getPosition().clone().sub(t.scene.stage.getPosition());
        const sin=offset.normalize().dot(t.scene.stage.up);
        t.lastDrawInfo={exposureMs:Math.round(t.currentExposure-t.began),
            source:t.photoDrawing?t.photoSource:'native',
            estimatedElevationDeg:Math.asin(Math.min(1,Math.abs(sin)))*180/Math.PI};
        if(t.log.events.placedMs!==t.diagPlacementMs){
            t.diagPlacementMs=t.log.events.placedMs;recentChecks.length=0;
        }
        const world=camera.getPosition().clone().sub(t.scene.stage.getPosition()).mulScalar(t.anchor.meters*1000);
        recentChecks.push({ms:t.lastDrawInfo.exposureMs,source:t.lastDrawInfo.source,
            positionMm:[world.x,world.y,world.z].map(Math.round),matched:t.lastFrameCheck?.matched??null});
        if(recentChecks.length>12)recentChecks.shift();
        const gap=t.log.trackingVisibilityGaps?.at(-1);
        if(gap&&gap.restoredMs==null){
            gap.restoredMs=Math.round(performance.now()-t.began);
            gap.nextDraw=t.lastDrawInfo;
        }
        t.contactReview.renderDish(t.scene.camera,t.scene.stage,t.scene.dish,t.anchor.meters,t.currentExposure);
        const phase=t.contactReview.pose?.phase;
        const prompt=phase==='initial'?'置いた直後の皿底を確認':phase==='side'?'横から見た皿底を確認':'同じ場所を映して横へ30 cm';
        const step=$('contact-step');step.hidden=false;if(step.textContent!==prompt)step.textContent=prompt;
        app.render();
        t.missActive=false;
        samplePlacement(t, sourceRim, t.currentExposure);
        if(!t.log.placedProjection)t.log.placedProjection=projection(t);
        background.drawImage(snapshot,0,0);paired.hidden=false;
        if(!t.wasDrawn){
            $('viewport').setAttribute('data-placement-frame','');
            $('wood-actions').hidden=false;
            for(const el of rangeButtons)el.hidden=false;
        }
        $('mark-shake').hidden=false;$('mark-shift').hidden=$('mark-tilt').hidden=$('mark-size').hidden=false;$('mark-float').hidden=false;$('mark-sink').hidden=false;
        t.wasDrawn=true;
        if(t.log.events.firstDishFrameMs==null){
            t.log.presentation.firstDrawMs=performance.now()-t.began;
            t.log.events.firstDishFrameMs=Math.round(t.log.presentation.firstDrawMs);
            document.dispatchEvent(new CustomEvent('dish-change',{detail:{model:item.id,hash:t.config.modelDelivery.verifiedSha256}}));
            if(t.log.historyStorage.mode==='buffered')requestAnimationFrame(()=>{
                if(session===t && !t.calibrating)savePlacement(t);
            });
        }
    }
    function drawFromDesk(t,image,now,exposure,pose=t.deskPhotos?.estimate(image,alva.intrinsics,now,t.deskAttitude?.at(exposure),exposure)){
        if(!pose){
            // Reproject only with a current image match. A bridge frame cannot
            // reset the expiration timer or serve as the next reference.
            const elapsed=exposure-t.continuity?.origin;
            const interval=exposure-t.continuity?.last;
            const before={...t.log.continuity?.reasons};
            const confirmedNow=t.wasDrawn&&t.continuity?.bridge(image,alva.intrinsics,camera,t.anchor.meters,exposure);
            const reasons=t.log.continuity?.reasons??{};
            t.lastFrameCheck={exposureMs:Math.round(exposure-t.began),shownBefore:t.wasDrawn,
                lastReferenceAgeMs:Number.isFinite(elapsed)?Math.round(elapsed):null,
                timeSinceMatchMs:Number.isFinite(interval)?Math.round(interval):null,
                latestPoseAgeMs:Number.isFinite(t.lastPose)?Math.round(now-t.lastPose):null,
                confirmedDrawAgeMs:Number.isFinite(t.lastDrawnExposure)?Math.round(now-t.lastDrawnExposure):null,
                matched:!!confirmedNow,reason:confirmedNow?null:Object.keys(reasons).find(k=>reasons[k]>(before[k]??0))??'no-confirmation'};
            if(t.wasDrawn){
                const list=t.log.woodChecks??=[];
                if(list.length<120)list.push({...t.lastFrameCheck,placement:t.log.contactReview?.placements?.length,
                    before:!confirmedNow&&!t.missActive?recentChecks.slice():undefined});
                t.missActive=!confirmedNow;
            }
            if(confirmedNow){
                const confirmed=t.lastDrawnExposure;
                t.photoDrawing=true;
                t.photoSource='desk-continuity';
                dish.enabled=true;
                drawDish();
                t.lastDrawnExposure=confirmed;
                return true;
            }
            if(t.photoDrawing){t.photoDrawing=false;anchorEvent(t,'desk-photo-interrupted');}
            return false;
        }
        if(!t.photoDrawing){anchorEvent(t,'desk-photo-drawing');say('机の木目で料理の位置を確認しています。');}
        t.photoDrawing=true;t.photoSource=pose.source??'desk-photo';t.log.deskPhotos.shownFrames++;
        camera.setPosition(pose.p);camera.setRotation(pose.q);dish.enabled=true;
        captureRawPose(t,exposure);
        t.recoveredRim?.apply(image,alva.intrinsics,camera,t.scene.stage,t.anchor.meters,exposure,t.photoSource);
        t.continuity?.remember(image,alva.intrinsics,camera,t.scene.stage,exposure);
        t.contactReview.observe(image,alva.intrinsics,camera,t.scene.stage,t.anchor.meters,now,exposure,pose.source??'desk-photo');drawDish();
        if(pose.source==='desk-layout'||pose.source==='desk-wide'||pose.angleConfirmed){
            t.log.deskRecovery.firstRedrawMs??=Math.round(performance.now()-t.began);
            if(pose.source!=='desk-layout'||!t.layoutDrawn)anchorEvent(t,pose.source==='desk-layout'?'desk-layout-restored':pose.angleConfirmed?'desk-angle-restored':'desk-wide-restored');
            t.layoutDrawn=pose.source==='desk-layout';
        }
        return true;
    }
    function forget(){
        t.log.trackingResets++;
        t.early?.reset();t.trace?.reset(performance.now());t.fixed.reset();t.quickScale?.reset();t.agreement?.reset();t.chosen={};gravity.reset();clearDesk(t);lastGood=null;
    }
    t.restartAfterLoss=()=>{
        t.early?.reset();t.trace?.reset(performance.now());t.fixed.reset();t.quickScale?.reset();t.agreement?.reset();t.chosen={};gravity.reset();lastGood=null;lostSince=null;
    };
    function frame(_,meta){
        if(session!==t)return;
        try{
            const now=performance.now();
            t.frameMonitor.received(now);
            if(t.placed&&now-(t.lastReviewSample??0)>150){
                t.lastReviewSample=now;
                const target=camera.camera.worldToScreen(t.scene.stage.getPosition()), canvas=t.scene.app.graphicsDevice.canvas;
                const w=canvas.clientWidth,h=canvas.clientHeight;
                if(t.log.afterPlacement.length<400)t.log.afterPlacement.push({ms:Math.round(now-t.began),drawn:t.wasDrawn,trackingLost:!!t.anchor.loss,source:t.wasDrawn?(t.photoDrawing?t.photoSource:(t.deskPhotos?.corrected?'native-wood':'native')):'hidden',center:w&&h?[target.x/w,target.y/h]:null});
            }
            if(t.calibrating)return;
            if(t.log.events.readyMs==null){
                const stats=t.log.trackingFramesBeforeReady;
                if(stats.frames>0){
                    const gap=now-t.frameTime;
                    if(gap>110)stats.gapsOver110ms++;
                    stats.longestGapMs=Math.max(stats.longestGapMs,Math.round(gap));
                }
                stats.frames++;
            }
            t.frameTime=now;
            t.firstFrameAt??=now;
            if(Math.abs(video.videoWidth/video.videoHeight-capture.width/capture.height)>.035){
                if(!t.placed)throw Error('持つ向きが変わりました。カメラを開き直してください。');
                pauseAnchor(t,now,'orientation');
                say('料理の位置を保存しています。配置したときの画面の向きに戻してください。');
                return;
            }
            const pairThisFrame=t.placed || !!t.pendingTap;
            if(pairThisFrame)preview.paint();
            ctx.drawImage(pairThisFrame?snapshot:video,0,0,capture.width,capture.height);
            const cameraImage=ctx.getImageData(0,0,capture.width,capture.height);
            if(!acceptLiveFrame(cameraImage))return;
            const exposure=Number.isFinite(meta?.captureTime)&&Math.abs(now-meta.captureTime)<300?meta.captureTime:now;
            t.currentExposure=exposure;
            t.lastFrameCheck=null;
            if(!t.placed)t.early?.capture(cameraImage,exposure);
            const image=trackingFrame(cameraImage);
            if(t.log.events.firstTrackerInputMs===undefined)mark(t,'firstTrackerInputMs');
            const raw=alva.findCameraPose(image,exposure);
            if(raw?.length!==16||!raw.every(Number.isFinite)){
                if(!t.placed){t.deskStartViews=[];t.short?.reset();}
                if(t.early?.poseFrame){if(t.early.missingPose)t.early.missingPose();else t.early.reset();}
                if(t.placed){
                    t.trace?.interrupt(now);t.fixed.interrupt();t.quickScale?.reset();t.agreement?.reset();
                    pauseAnchor(t,now,'missing-pose',true);t.anchor.missing();t.deskPhotos.agreeExposure=null;
                    if(!drawFromDesk(t,cameraImage,now,exposure))expireDrawing(t,now);
                    return;
                }
                t.trace?.interrupt(now);t.fixed.interrupt();t.quickScale?.reset();t.agreement?.reset();t.returnGuide=createReturnGuide();
                if(t.pendingTap){rejected(t,now,'missing-pose');t.pendingTap=null;}
                t.centralSample=null;t.grain?.clear();
                t.hit=null;t.savedPlane=null;t.observedTable=null;t.planePhotos.clear();t.preScalePlane=null;t.refs=[];t.samples=[];
                setCanPlace(false);
                lostSince??=now;
                dish.enabled=false;
                if(now-lostSince>550&&lastGood){forget();}
                $('target').classList.add('search');
                guideFrame(t,now,false);
            }else{
                if(t.log.events.firstTrackedPoseMs===undefined)mark(t,'firstTrackedPoseMs');
                setTrackedCamera(raw,camera);
                const p=camera.getPosition(),q=camera.getRotation();
                if(t.placed){
                    if(lastGood && !t.anchor.loss){
                        const q0=lastGood.q,agreement=Math.abs(q.x*q0.x+q.y*q0.y+q.z*q0.z+q.w*q0.w);
                        if(now-lastGood.time>550 || p.distance(lastGood.p)*t.anchor.meters>.12 || agreement<.98)
                            pauseAnchor(t,now,'pose-jump-or-gap',true);
                    }
                    if(t.anchor.loss){
                        let how;
                        if(mode.grainReturn && now-t.anchor.loss.since>120 && t.deskPhotos.hasMap()){
                            const found=t.deskPhotos.estimate(cameraImage,alva.intrinsics,now,t.deskAttitude?.at(exposure),exposure);
                            if(!t.deskPhotos.nativeAgrees(found,camera,t.anchor.meters,exposure)){
                                if(!drawFromDesk(t,cameraImage,now,exposure,found??null))expireDrawing(t,now);
                                return;
                            }
                            t.anchor.loss=null;how='wood-pose-agreement';
                        }else how=t.anchor.recover(image,alva.intrinsics,camera,lastGood,now);
                        if(!how){
                            if(!drawFromDesk(t,cameraImage,now,exposure))expireDrawing(t,now);
                            return;
                        }
                        t.continuity?.reset();
                        t.photoDrawing=false;anchorEvent(t,'restored',{method:how});
                        say('元の位置に戻りました。周りから料理をご覧ください。');
                    }
                    t.anchor.remember(image,alva.intrinsics,camera,t.scene.stage,now);
                }else if(lostSince!==null&&lastGood){
                    const limit=t.metric.mapMeters;
                    const delta=p.distance(lastGood.p);
                    const old=lastGood.q,agreement=Math.abs(q.x*old.x+q.y*old.y+q.z*old.z+q.w*old.w);
                    const refDepth=t.anchorDepth||lastGood.depth;
                    const nearby=limit?delta*limit<.12:refDepth>0&&delta<.12*refDepth;
                    if(now-lostSince>550||!nearby||agreement<.98)forget();
                }
                lastGood={time:now,p:p.clone(),q:q.clone(),depth:t.hit?.depth||t.samples.at(-1)?.depth||0};lostSince=null;
                const stamp=meta?.captureTime;
                const time=clockTime(t,'camera',stamp,now),position=[p.x,p.y,p.z],rotation=[q.x,q.y,q.z,q.w];
                t.trace?.pose(now,time,position,rotation);
                t.fixed.pose(time,position,rotation);
                t.early?.pose(time,position,rotation,alva.intrinsics,exposure);
                if(t.early?.active)t.early.poseFrame=true;
                if(!t.chosen.windows)t.short?.frame(cameraImage,alva.intrinsics,exposure,position,rotation);
                const up=gravity.read(t.tilt,angle(),camera,now);
                solveScale(t,now);t.lastPose=now;
                if(t.metric.mapMeters)captureWindow(t,'outcomeMotion','scale');
                if(t.placed){
                    dish.enabled=true;
                }
                else{
                    rememberView(t,cameraImage,camera,now);
                    observePlane(t,image,camera,alva.intrinsics,up,now,alva);
                    const contact=usableContact(t,now);
                    // Scale can first become available between plane scans.
                    // Make the world-space reference as soon as the button lights.
                    if(contact && t.hit?.visual && !t.savedPlane && t.log.events.readyMs===undefined){
                        const data=tabletopReference(grayscale(image),alva.intrinsics,camera);
                        t.savedPlane=rememberPlane(contact.hit,camera,t.metric.mapMeters,data,now);
                    }
                    const available=recordAvailability(t,now,contact);setCanPlace(available);
                    if(available){
                        t.log.events.placeButtonEnabledMs??=Math.round(performance.now()-t.began);
                        if(t.early?.active)t.early.end();
                        finishGrain(t.log.grain,t.log.events.placeButtonEnabledMs);
                        noteReady(t,'windows',t.log.events.readyMs);
                    }
                    if(available&&!t.hit?.visual)t.log.recheckedFrames=(t.log.recheckedFrames||0)+1;
                    if(t.pendingTap){
                        const tap=t.pendingTap;t.pendingTap=null;
                        traceTap(t,'confirm',now,contact);
                        if(available && tap.root===t.planePhotos.views[0] && now-tap.time<=220){
                            t.log.grainHold.tapConfirmedMs=Math.round(now-tap.time);
                            place(t,contact);
                        }else rejected(t,now,!available?(t.contactFailure??'unavailable'):
                            tap.root!==t.planePhotos.views[0]?'reference-changed':'tap-too-old');
                    }
                    if(!t.placed)guideFrame(t,now,true,available);
                }
                if(t.log.comparison.windows.readyMs!=null)
                    t.trace?.finish('ready',performance.now());
                if(t.placed){
                    t.deskPhotos.stabilizeNativeHeight(cameraImage,alva.intrinsics,camera,t.scene.stage,t.anchor.meters,now,exposure,t.deskAttitude?.at(exposure));
                    t.deskPhotos.observe(cameraImage,alva.intrinsics,camera,t.scene.stage,t.anchor.meters,now,t.deskAttitude?.at(exposure));
                    t.depth?.apply(cameraImage,alva.intrinsics,camera,t.scene.stage,t.anchor.meters,exposure);
                    t.contactReview.observe(cameraImage,alva.intrinsics,camera,t.scene.stage,t.anchor.meters,now,exposure);
                    t.recoveredRim?.reset();
                    captureRawPose(t,exposure);
                    t.steady.apply(cameraImage,alva.intrinsics,camera,t.scene.stage,now,{log:t.log.rimAlignment,exposure,meters:t.anchor.meters});
                    t.returnAppliedAt=null;
                    if(dish.enabled && t.nativeReturn?.apply(cameraImage,alva.intrinsics,camera,t.scene.stage,t.anchor.meters,exposure))t.returnAppliedAt=exposure;
                    if(mode.angle && dish.enabled) t.continuity.remember(cameraImage,alva.intrinsics,camera,t.scene.stage,exposure,'native');
                }
            }
            if(t.placed&&dish.enabled){drawDish();
            }else if(t.wasDrawn)hidePlacement(t);
        }catch(e){stop(e.message);}
    }
}

function captureStartup(t,capture,stats){
    return startDecodedFrames({video,capture,stats,transform:createTableFrame(capture.width,capture.height,createGrainFrame),
        active:()=>session===t,onCapture:(image,time)=>t.early?.capture(image,time),
        warmReference:time=>t.early?.warmReference(time),
        onPose:(raw,time,k)=>{
            if(!t.early?.active)return;
            const matrix=new pc.Mat4();matrix.data.set(raw);const q=new pc.Quat().setFromMat4(matrix);
            t.early.pose(time,[raw[12],-raw[13],-raw[14]],[-q.x,q.y,q.z,q.w],k);
        },onInput:()=>mark(t,'firstTrackerInputMs'),onError:e=>{if(session===t)stop(e.message);}});
}
// Safari can hide the document while a native permission sheet is open.
// Keep ownership of the attempt until its caller ends it or a real error occurs.
function waitForCameraState(t,ready,events){
    if(ready())return Promise.resolve();
    return new Promise((resolve,reject)=>{
        const signal=t.controller.signal;
        const cancel=()=>done(new DOMException('Camera attempt cancelled','AbortError'));
        function check(){if(ready())done();}
        function done(error){
            for(const [target,name] of events)target.removeEventListener(name,check);
            signal.removeEventListener('abort',cancel);
            clearInterval(poll);
            if(error)reject(error);else resolve();
        }
        for(const [target,name] of events)target.addEventListener(name,check);
        const poll=setInterval(check,250);
        if(signal.aborted){cancel();return;}
        signal.addEventListener('abort',cancel,{once:true});
        check();
    });
}
const visiblePage=t=>waitForCameraState(t,()=>!document.hidden,[[document,'visibilitychange']]);
const cameraConstraints={audio:false,video:{facingMode:{ideal:'environment'},width:{ideal:1280},height:{ideal:720}}};
function cameraFailure(error){
    if(error?.name==='NotAllowedError'||error?.name==='SecurityError')
        return 'カメラの使用を許可できませんでした。SafariのこのWebサイトのカメラ設定を確認し、もう一度ARを開始してください。';
    if(error?.name==='NotReadableError'||error?.name==='AbortError')
        return 'カメラが中断されました。カメラを使う別のタブやアプリを閉じ、もう一度ARを開始してください。';
    if(error?.name==='NotFoundError')return '使用できるカメラが見つかりません。カメラを使えるSafariで開いてください。';
    return error?.message||'カメラ映像を開始できませんでした。もう一度ARを開始してください。';
}
async function start(event){
    const tick=performance.now();
    const tap=event?.type==='click' && Number.isFinite(event.timeStamp) && event.timeStamp<=tick && tick-event.timeStamp<30000;
    if(session)return;
    rememberManual();
    const t={steady:mode.rimJitter?new SteadyRim():(stabilityTrial?new TangentSteady():new SteadyView()),cleanup:[],controller:new AbortController(),lastScan:-Infinity,motionCount:0};session=t;beginTrial(t,'buffered');
    t.log.retryOf=$('retry-of').checked ? lastAttempt?.id ?? null : null;
    if(t.log.retryOf){
        if(!retryParents.some(row=>row.id===lastAttempt.id))retryParents.push(lastAttempt);
    }else retryParents=[];
    $('retry-of').checked=false;$('retry-of-row').hidden=true;
    $('trial-feedback').value='';$('feedback-row').hidden=true;
    t.startActionAt=tap?event.timeStamp:tick; t.startAction=tap?'AR start click':'retry or programmatic start';
    observeTrial(t);recordPlacementInput(t,$('place'));
    t.contactReview=new ContactReview(t.log.contactReview={method:'three-view-independent-wood',silhouetteOffsetMm:0,placements:[]},t.began);
    if(speedTrial)t.short=new ShortSweep(t.log.shortSweep={supportedIntervals:0,numeric:0,candidates:[],reasons:{}},t.began);
    if(document.body.dataset.algorithm!=='v064')t.early=new StartupSlide('v072',t.began,t.log.firstSlide={});
    t.log.desk=deskPicker.value;
    t.log.improvement='spread';
    t.log.grain=newGrainStats('persistent');
    Object.assign(t.log.grain,{spreadAccepted:0,spreadFallback:0});
    t.grain=new SpreadTracks('persistent',t.log.grain);
    t.log.rimAlignment={unit:"tracking pixels",frames:0,paired:0,samples:[]};t.log.anchorEvents=[];t.log.afterPlacement=[];
    t.log.cameraDelivery={nativeFrames:0,fallbackFrames:0,longestGapMs:0,autoReconnects:0};
    t.lastAutoReconnect=-Infinity;
    t.log.variant='windows';
    t.log.configuration='current-frame-plane-pair-and-motion';
    t.log.grainHold={maxTrackedCorners:0,preReadyPairMatches:0,
        secondaryViews:0,secondaryMatches:0,reacquisitions:0,dropsBeforeFirstTap:0};
    t.planePhotos=new TableWitness(t.log.grainHold);
    t.log.contactCheck={captured:0,reasons:{},firstScaleCheckMs:null,seedAtFirstScale:null,firstConfirmationMs:null};
    if(!referenceMode && new URLSearchParams(location.search).get('review')==='1')t.trace=createTrace(t.began);
    if(mode.scale)t.agreement=new ScaleAgreement(t.log.scaleAgreement={});
    if(mode.fastScale)t.quickScale=new (mode.reversalScale?ReversalScale:EarlyScale)(t.log.quickScale={candidates:0});
    t.fixed=new MetricScale(true,()=>Math.round(performance.now()-t.began),false);
    t.chosen={};
    t.metric=metricView(t,'windows');
    const result=()=>({scaleMs:null,method:null,readyMs:null,readyMeters:null});
    t.log.comparison={windows:result()};
    t.log.intervalSearch=t.metric.timing;
    t.log.motionSearch=t.fixed.motionTiming;
    $('comparison-result').hidden=true;
    $('measurements').hidden=true;$('dish-width').value='';$('dish-width-return').value='';$('mark-shake').hidden=true;$('mark-shift').hidden=$('mark-tilt').hidden=$('mark-size').hidden=true;$('dish-drift').value='';
    resetRange();
    t.searchBegan=t.began;t.log.surfaceSamples={references:0,extendedReferences:0,extendedMatches:0,
        nearbyReferences:0,nearbyFits:0,nearbyMatches:0};
    $('save-attempt').hidden=true;
    t.recordStartMotion=referenceMode&&new URLSearchParams(location.search).get('review')==='1';
    const clockStats=()=>({samples:0,fallback:0,meanArrivalLagMs:0});
    t.log.clocks={camera:clockStats(),motion:clockStats()};
    t.log.trackingResets=0;t.log.scaleDiagnostics=t.metric.diagnostics;t.log.guidance={};
    $('start').disabled=true;$('notice').textContent='';
    try{
        if(!navigator.mediaDevices?.getUserMedia)throw Error('HTTPSのSafariで開いてください。');
        if(mode.scale && !referenceMode)beginDelivery(t.controller.signal,t.began);
        const runtime=import(sdk).then(module=>{mark(t,'trackerModuleReadyMs');return module;});runtime.catch(()=>{});
        $('menu').hidden=true;$('ar').hidden=false;document.body.classList.add('active','alva-active');clearDesk(t);$('place').hidden=true;say('カメラを準備しています。');
        const motionHelp='動きの利用を許可できませんでした。Safariでこのページを開き直し、動きの利用を許可してください。';
        // Request both sensor APIs inside the tap, then open the camera once
        // their native prompt has finished instead of competing for two sheets.
        let permissions;
        try{
            permissions=await Promise.all([window.DeviceMotionEvent,window.DeviceOrientationEvent]
                .map(E=>typeof E?.requestPermission==='function'?E.requestPermission():'granted'));
        }catch{throw Error(motionHelp);}
        permission(t,'motionPermissionCallEndMs');
        if(!permissions.every(p=>p==='granted'))throw Error(motionHelp);
        if(session!==t)return;
        await visiblePage(t);
        if(session!==t)return;
        sensors(t);
        let s;
        t.log.presentation.cameraRequestMs=performance.now()-t.began;
        try{s=await navigator.mediaDevices.getUserMedia(cameraConstraints);}
        catch(error){throw Error(cameraFailure(error));}
        if(session!==t){s.getTracks().forEach(track=>track.stop());return;}
        t.cleanup.push(()=>s.getTracks().forEach(track=>track.stop()));
        permission(t,'cameraStreamMs');
        t.log.presentation.streamResolvedMs=performance.now()-t.began;
        if(mode.earlyButton)revealPlacement(t);
        if(mode.startupSpeed && !referenceMode)beginDelivery(t.controller.signal,t.began);
        await visiblePage(t);
        if(session!==t)return;
        // The video element reports the oriented dimensions used by drawImage.
        // Camera track settings can instead describe the native sensor orientation.
        let tracker;
        function closeTracker(){
            if(!tracker)return;
            const old=tracker;tracker=null;
            old.startup.finish();
            if(old.alva)releaseTracker(old.alva);
        }
        t.log.startupFrames={captured:0,submitted:0,dropped:0};
        function prepareTracker(){
            const width=video.videoWidth,height=video.videoHeight;
            if(session!==t || !width || !height)return;
            const ratio=Math.min(1,640/Math.max(width,height));
            const w=Math.round(width*ratio),h=Math.round(height*ratio);
            if(tracker?.w===w && tracker.h===h)return;
            const capture=document.createElement('canvas');
            capture.width=w;capture.height=h;
            closeTracker();
            const job={w,h,startup:captureStartup(t,capture,t.log.startupFrames)};
            tracker=job;
            job.pending=runtime.then(async sdkModule=>{
                if(session!==t || tracker!==job)return {};
                mark(t,'trackerInitBeganMs');
                const module=await trackingRuntime(sdkModule.default);
                if(session!==t || tracker!==job)return {};
                // Identical camera intrinsics and System.configure as Initialize(w,h).
                const alva=acquireTracker(sdkModule.AlvaAR,module,w,h);
                attachSweepSeed(alva,t.log.grainHold,t.began);
                job.alva=alva;
                mark(t,'trackerPreparedMs');
                job.startup.attach(alva);
                return {capture,alva};
            });
            job.pending.catch(()=>{}); // Joined after playback, including failures.
        }
        video.addEventListener('loadedmetadata',prepareTracker,{once:true});
        t.cleanup.push(closeTracker);
        t.cleanup.push(()=>video.removeEventListener('loadedmetadata',prepareTracker));
        video.srcObject=s;
        watchTrack(t,s);
        if(session!==t)return;
        let tapToPlay=false,reopening=false;
        function offerPlayback(){
            if(session!==t || document.hidden || !t.playInitial)return;
            $('resume-camera').hidden=false;
            say('カメラ映像を待っています。「カメラを再開」を押してください。');
        }
        function playInitialStream(){
            if(document.hidden)return;
            const source=video.srcObject;
            tapToPlay=false;
            video.play().catch(error=>{
                if(session!==t || !t.playInitial || video.srcObject!==source)return;
                if(error.name==='NotAllowedError'||error.name==='AbortError'){
                    tapToPlay=error.name==='NotAllowedError';offerPlayback();
                }
                else stop(error.message||'カメラ映像を再生できませんでした。もう一度ARを開始してください。');
            });
        }
        t.playInitial=async tapped=>{
            if(!tapped || tapToPlay){playInitialStream();return;}
            if(reopening)return;
            reopening=true;
            try{
                const previous=video.srcObject;
                const replacement=await navigator.mediaDevices.getUserMedia(cameraConstraints);
                if(session!==t || !t.playInitial || document.hidden){replacement.getTracks().forEach(tr=>tr.stop());return;}
                t.cleanup.push(()=>replacement.getTracks().forEach(tr=>tr.stop()));
                video.srcObject=replacement;watchTrack(t,replacement);
                if(previous!==replacement)previous?.getTracks().forEach(tr=>tr.stop());
                if(session===t)playInitialStream();
            }catch(error){if(session===t)stop(cameraFailure(error));}
            finally{reopening=false;}
        };
        const playbackReminder=setTimeout(offerPlayback,4000);
        t.cleanup.push(()=>clearTimeout(playbackReminder));
        t.playInitial();
        const decodedFrame=()=>{
            const track=video.srcObject?.getVideoTracks()[0];
            return !document.hidden && track?.readyState==='live' && !track.muted && !video.paused &&
                video.readyState>=2 && video.videoWidth>0 && video.videoHeight>0;
        };
        const frameEvents=[[video,'loadeddata'],[video,'resize'],[video,'playing'],[document,'visibilitychange']];
        await waitForCameraState(t,decodedFrame,frameEvents);
        if(session!==t)return;
        $('resume-camera').hidden=true;
        clearTimeout(playbackReminder);
        tracker?.startup.readFirst();
        const preview=createPreview(t);
        prepareTracker();
        if(!tracker)throw Error('カメラ映像の大きさを取得できませんでした。もう一度開始してください。');

        const cameraStarted=performance.now();
        const watchdog=setInterval(()=>{
            if(session!==t||document.hidden||t.calibrating||t.suspended)return;
            const now=performance.now();
            const frameAction=t.frameMonitor?.poll(now);
            if(frameAction==='rearm'){
                anchorEvent(t,'video-callback-rearmed');
                t.rearmFrames();
            }
            if(frameAction==='reconnect'){
                suspendCamera(t,'no-new-camera-frame');
                t.retryStream=true;
                // Allow a second distinct capture interruption to recover
                // after the first reconnection supplied real frames for a while.
                if(t.log.cameraDelivery.autoReconnects===0 ||
                    (t.log.cameraDelivery.autoReconnects<2 && t.log.cameraDelivery.framesSinceReset>=12 &&
                     now-t.lastAutoReconnect>=4500)){
                    t.log.cameraDelivery.autoReconnects++;
                    t.lastAutoReconnect=now;
                    anchorEvent(t,'camera-reconnecting');
                    say('カメラ映像が止まりました。接続し直しています。');
                    resumeCamera(t,false,true);
                }else say('カメラ映像が止まりました。「カメラを再開」を押してください。');
                return;
            }
            if(now-t.began>=5000)captureStartMotion(t);
            if(now-t.began>=8000)captureWindow(t,'sweepMotion','eight-seconds');
            if(t.placed){
                if(!t.suspended && now-t.frameTime>550)pauseAnchor(t,now,'camera-frame-gap');
                return;
            }
            if(now-t.lastPose>220){
                t.savedPlane=null;t.observedTable=null;t.planePhotos.clear();t.preScalePlane=null;
                setCanPlace(false);
                if($('instruction').dataset.stage==='ready'||now-t.searchBegan>=5000)guideFrame(t,now,false);
                else if(now-t.frameTime>550){
                    for(const mark of dots)positionMark(mark,null);
                }
            }
            $('view-if-stuck').hidden=t.placed||now-cameraStarted<5000||!$('place').disabled;
            if(now-t.began>=5000&&!t.log.waitAt5s&&t.log.events.readyMs===undefined){
                t.log.waitAt5s=waitingState(t);mark(t,'waitingSnapshotMs');
            }
            if(now-cameraStarted>=15000&&t.log.events.readyMs===undefined&&!t.log.waitAt15s){
                t.log.waitAt15s=waitingState(t);
                mark(t,'continuedSearchMs');
            }
        },200);
        t.cleanup.push(()=>clearInterval(watchdog));
        mark(t,'cameraPlayingMs');revealPlacement(t);cue(t,'aim',performance.now());
        const {capture,alva}=await tracker.pending;
        if(session!==t)return;
        mark(t,'trackerInitDoneMs');
        t.optics={capture,intrinsics:alva.intrinsics};
        // The renderer can occupy the main thread. Start it after the camera
        // and tracker are active, on a fresh task so the browser can deliver
        // camera callbacks between setup jobs.
        await new Promise(resolve=>setTimeout(resolve,0));
        await visiblePage(t);
        if(session!==t)return;
        if(!decodedFrame()){
            t.playInitial();offerPlayback();
            await waitForCameraState(t,decodedFrame,frameEvents);
            if(session!==t)return;
        }
        t.playInitial=null;$('resume-camera').hidden=true;
        tracker.startup.submit();
        const scene=createScene($('application-canvas'));t.scene=scene;
        const contextRelease=scene.app.graphicsDevice.gl?.getExtension('WEBGL_lose_context');
        t.cleanup.push(()=>{
            try{scene.dispose();}finally{contextRelease?.loseContext();}
        });
        scene.app.autoRender=false;
        scene.load().then(config=>{if(session===t){t.config=config;t.ready=true;mark(t,'assetReadyMs');}},e=>{if(session===t)stop(e.message);});
        const resize=()=>{
            const rect=viewport.getBoundingClientRect(),zoom=Math.max(rect.width/capture.width,rect.height/capture.height);
            t.grain.clear();
            t.crop=rect.width>0&&rect.height>0?visibleCrop(capture.width,capture.height,rect.width,rect.height):null;
            t.preScalePlane=null;
            t.savedPlane=null;
            t.observedTable=null;t.planePhotos.clear();
            t.centralSample=null;
            if(t.crop){
                const frame=$('desk-frame');
                frame.style.width=Math.min(96,38*capture.width/t.crop.w)+'%';
                frame.style.height=Math.min(90,33*capture.height/t.crop.h)+'%';
            }
            scene.camera.camera.fov=2*Math.atan(rect.height/(2*alva.intrinsics.fy*zoom))*180/Math.PI;
        };
        const observer=new ResizeObserver(resize);observer.observe(viewport);t.cleanup.push(()=>observer.disconnect());resize();
        $('optics-open').hidden=!referenceMode;
        tracker.startup.finish();
        frameLoop(t,alva,capture,tracker.startup.ctx,preview,tracker.startup.transform,tracker.startup.acceptLiveFrame);
    }catch(e){if(session===t)stop(e.message);}
}
// A participant's distance label is not an inferred physical measurement.
const rangeButtons=[$('range-25'),$('range-40'),$('range-60')];
for(const action of ['away','back']){
    $('mark-'+action).onclick=()=>{
        const t=session;
        if(!t?.placed)return;
        const marks=t.log.viewMarks??=[];
        if(marks.length>=120){say('記録の上限です。終了後に測定票を保存してください。');return;}
        const placement=t.log.contactReview.placements.length;
        const range=t.log.rangeMarks?.at(-1);
        marks.push({action,ms:Math.round(performance.now()-t.began),placement,
            rangeCm:range?.placement===placement?range.rangeCm:null,
            drawn:t.wasDrawn,trackingLost:!!t.anchor?.loss,source:t.wasDrawn?t.lastDrawInfo?.source:'hidden',
            lastExposureMs:t.lastDrawInfo?.exposureMs??null});
        for(const key of ['away','back'])$('mark-'+key).setAttribute('aria-pressed',String(key===action));
        say(action==='away'?'木目を外してから、置いた場所に戻してください。':'2秒止めてから角度を変えます。料理が戻らないときは「置き直す」を押してください。');
    };
}
function resetRange(){
    $('wood-actions').hidden=true;
    for(const key of ['away','back'])$('mark-'+key).setAttribute('aria-pressed','false');
    for(const el of rangeButtons){el.hidden=true;el.setAttribute('aria-pressed','false');}
}
for(const el of rangeButtons)el.onclick=()=>{
    const t=session;
    if(!t?.placed||!t.wasDrawn)return;
    const rangeCm=el.id==='range-25'?[25,25]:el.id==='range-40'?[40,45]:[60,65];
    const nominalCm=(rangeCm[0]+rangeCm[1])/2;
    const list=t.log.rangeMarks??=[];
    if(list.length>=100){say('距離の記録上限です。終了して測定票を保存してください。');return;}
    list.push({ms:Math.round(performance.now()-t.began),nominalCm,rangeCm,rangeSource:'participant-band',placement:t.log.contactReview.placements.length,
        lastExposureMs:t.lastDrawInfo?.exposureMs??null,source:t.lastDrawInfo?.source??null});
    for(const button of rangeButtons)button.setAttribute('aria-pressed',String(button===el));
    say(el.textContent+'からの試験開始を記録しました。');
};
for(const [id,kind] of [['mark-shake','shake'],['mark-float','floating'],['mark-sink','sinking'],['mark-shift','shift'],['mark-tilt','tilt'],['mark-size','size-change'],['mark-gone','gone']]){
    $(id).onclick=()=>{if(!session?.placed)return;markVisual(session,kind);markPlacement(session,kind);say($(id).textContent+'時刻を記録しました。');};
}
$('start').onclick=start;$('end').onclick=()=>stop();
function rememberManual(){
    if(!lastAttempt || $('feedback-row').hidden)return;
    const text=$('trial-feedback').value;
    const manual={feedbackText:text.trim()?text:null};
    if(!$('measurements').hidden){
        const number=id=>{const input=$(id);return input.validity.valid && Number.isFinite(input.valueAsNumber)?input.valueAsNumber:null;};
        manual.widthCm=number('dish-width');
        manual.returnWidthCm=number('dish-width-return');
        manual.driftAt30Cm=number('dish-drift');
    }
    lastAttempt.manual=manual;updateRecord(lastAttempt.id,{manual});
}
$('save-attempt').onclick=()=>{
    if(!lastAttempt)return;
    if(!$('measurements').hidden && (! $('dish-width').reportValidity() || ! $('dish-width-return').reportValidity() || ! $('dish-drift').reportValidity()))return;
    rememberManual();showTrialResults();
    const url=URL.createObjectURL(new Blob([JSON.stringify([lastAttempt,...retryParents],null,2)],{type:'application/json'}));
    const a=document.createElement('a');
    a.href=url;a.download='fukahiro-'+item.id+'-'+lastAttempt.version+'-'+lastAttempt.improvement+'-notes-'+lastAttempt.id.replace(/[:.]/g,'-')+'.json';a.click();
    setTimeout(()=>URL.revokeObjectURL(url),8000);
};
$('instruction').style.setProperty('--slide-time',slideMs+'ms');
$('optics-open').onclick=()=>{
    const t=session;if(!t?.optics||t.calibrating)return;
    if(!t.placed)t.log.waitAtEnd=waitingState(t);
    t.log.finalProjection=projection(t);
    captureStartMotion(t);captureWindow(t,'outcomeMotion','optics');finishGrain(t.log.grain,Math.round(performance.now()-t.began));finish(t,'画角の測定へ');t.calibrating=true;overlay.hidden=true;
    $('bottom').hidden=true;$('tools').hidden=true;$('target').hidden=true;
    hidePlacement(t);
    $('freeze').hidden=false;$('optics-form').hidden=true;$('optics-form').reset();
    $('optics-help').textContent='机に定規を横向きに置き、背面レンズを真下に向け、iPhoneを机と平行にします。定規の目盛りが左右の白線に重なる高さで映像を固定してください。';
    $('optics-check').hidden=false;
};
$('freeze').onclick=()=>{
    const t=session;if(!t?.calibrating||video.readyState<2)return;
    const p=projection(t);
    if(Math.abs(video.videoWidth/video.videoHeight-p.tracking[0]/p.tracking[1])>.035){
        $('optics-help').textContent='AR開始時と同じ縦向きに戻してから固定してください。';return;
    }
    const still=$('paired-feed');still.width=video.videoWidth;still.height=video.videoHeight;
    still.getContext('2d').drawImage(video,0,0);still.hidden=false;
    t.rulerProjection=p;
    // Preserve guide positions while the keyboard changes the visible viewport.
    const box=viewport.getBoundingClientRect();
    Object.assign(still.style,{width:box.width+'px',height:box.height+'px'});
    $('optics-check').style.setProperty('--guide-y',box.height/2+'px');
    $('optics-check').style.setProperty('--guide-left',box.width*.2+'px');
    $('optics-check').style.setProperty('--guide-right',box.width*.8+'px');
    t.cleanup.push(()=>{still.style.width='100%';still.style.height='100%';
        for(const prop of ['--guide-y','--guide-left','--guide-right'])$('optics-check').style.removeProperty(prop);});
    $('freeze').hidden=true;$('optics-form').hidden=false;
    $('optics-help').textContent='固定した瞬間のレンズの高さと、白線が指す2つの目盛りの差を入力してください。';
};
$('optics-form').onsubmit=e=>{
    e.preventDefault();
    const t=session;if(!t?.rulerProjection)return;
    const lensHeightCm=$('lens-height').valueAsNumber,measuredSpanCm=$('ruler-span').valueAsNumber;
    if(!(lensHeightCm>0&&measuredSpanCm>0))return;
    const p=t.rulerProjection,guideFraction=.6;
    const predictedSpanCm=lensHeightCm*guideFraction*p.viewport[0]/p.fxCss;
    const rulerCheck={lensHeightCm,measuredSpanCm,guideFraction,predictedSpanCm,projection:p,
        measuredVisibleHorizontalFov:2*Math.atan(measuredSpanCm/(2*lensHeightCm*guideFraction))*180/Math.PI};
    updateRecord(t.log.id,{rulerCheck});
    t.log.rulerCheck=rulerCheck;
    stop('画角の測定を保存しました。');
};
$('optics-close').onclick=()=>stop('円盤の記録を保存しました。');
if(referenceMode)$('subject').textContent='25cmの基準円盤を机に置く';
$('start').disabled=false;
$('place').onclick=()=>{if(session?.scene)requestPlace(session);};
$('target').onclick=()=>$('place').click();
$('replace').onclick=()=>{
    if(!session?.placed || session.suspended)return;
    anchorEvent(session,'manual-replace');
    if(session.anchor.loss){
        session.restartAfterLoss();
    }
    session.searchBegan=performance.now();
    clearDesk(session);
    cue(session,'aim',performance.now());
};
$('retry').onclick=()=>{if(!session)return;stop('再試行');$('retry-of').checked=true;start();};
$('turn-left').onclick=()=>session?.scene?.stage.rotateLocal(0,-15,0);
$('turn-right').onclick=()=>session?.scene?.stage.rotateLocal(0,15,0);
function suspendCamera(t,reason){
    if(!t.scene)return;
    if(!t.suspended){
        t.deskPhotos?.interrupt();t.suspended=true;
        if(t.placed){
            savePlacement(t);pauseAnchor(t,performance.now(),reason);
        }else if(!t.calibrating){
            t.restartAfterLoss?.();
            clearDesk(t);
        }
        anchorEvent(t,'camera-paused',{reason,placed:t.placed});
        const track=video.srcObject?.getVideoTracks()[0];
        if(track)track.enabled=false;
        video.pause();
        viewport.removeAttribute('data-preview-frame');
    }
    $('resume-camera').hidden=false;
    say(t.placed?'配置を保持しています。カメラを再開すると元の机を確認します。':'カメラが一時停止しています。「カメラを再開」で机を映せます。');
}
function watchTrack(t,stream){
    const track=stream.getVideoTracks()[0];
    let muteTimer;
    const current=()=>session===t && video.srcObject===stream;
    const ended=()=>{
        if(!current())return;
        if(t.scene)suspendCamera(t,'track-ended');
        else stop('カメラ映像が中断されました。もう一度ARを開始してください。');
    };
    const unmute=()=>clearTimeout(muteTimer);
    const mute=()=>{
        unmute();
        muteTimer=setTimeout(()=>{
            if(current() && t.scene && track.muted && !document.hidden)suspendCamera(t,'track-muted');
        },1500);
    };
    track?.addEventListener('ended',ended);
    track?.addEventListener('mute',mute);track?.addEventListener('unmute',unmute);
    t.cleanup.push(()=>{
        unmute();track?.removeEventListener('ended',ended);
        track?.removeEventListener('mute',mute);track?.removeEventListener('unmute',unmute);
    });
    if(!track || track.readyState==='ended')ended();
}
// play() can resolve while WebKit's live capture track is still muted. Keep
// the resume button until a later decoded frame or video timestamp is seen.
function resumePlayback(t,stream){
    return new Promise((resolve,reject)=>{
        const signal=t.controller.signal;
        let settled=false;
        function finish(fresh,error){
            if(settled)return;
            settled=true;
            frames.stop();clearTimeout(limit);
            signal.removeEventListener('abort',abort);
            if(error)reject(error);else resolve(fresh);
        }
        function accept(){
            if(session!==t || video.srcObject!==stream || document.hidden){finish(false);return;}
            const track=stream.getVideoTracks()[0];
            if(track?.readyState==='live' && !track.muted)finish(true);
        }
        const abort=()=>finish(false);
        const frames=watchCameraFrames(video,accept,()=>session===t && video.srcObject===stream && !document.hidden);
        const limit=setTimeout(()=>finish(false),3000);
        signal.addEventListener('abort',abort,{once:true});
        video.play().catch(error=>finish(false,error));
    });
}
async function resumeCamera(t,tapped,replaceStalled=false){
    if(!t?.suspended || document.hidden)return;
    if(t.resuming && (!tapped || t.resuming.tapped))return;
    const track=video.srcObject?.getVideoTracks()[0];
    if(track?.readyState!=='live' && !tapped && !replaceStalled)return;
    const replace=replaceStalled || track?.readyState!=='live' || (tapped && (track.muted || t.retryStream || t.resuming));
    const job={tapped};t.resuming=job;
    const current=()=>session===t && t.resuming===job;
    try{
        if(!replace)track.enabled=true;
        else{
            const previous=video.srcObject;
            const stream=await navigator.mediaDevices.getUserMedia(cameraConstraints);
            if(!current() || document.hidden){stream.getTracks().forEach(tr=>tr.stop());return;}
            t.cleanup.push(()=>stream.getTracks().forEach(tr=>tr.stop()));
            video.srcObject=stream;watchTrack(t,stream);
            if(previous!==stream)previous?.getTracks().forEach(tr=>tr.stop());
        }
        const fresh=await resumePlayback(t,video.srcObject);
        if(!current())return;
        if(document.hidden){
            const active=video.srcObject?.getVideoTracks()[0];if(active)active.enabled=false;
            video.pause();return;
        }
        if(!fresh){
            t.retryStream=true;$('resume-camera').hidden=false;
            say('カメラ映像が戻っていません。「カメラを再開」で再接続してください。');
            return;
        }
        t.retryStream=false;
        t.suspended=false;t.frameTime=performance.now();$('resume-camera').hidden=true;
        t.resumeFrames?.();
        anchorEvent(t,'camera-resumed',{placed:t.placed});
        if(t.placed)say('料理を置いた机の木目を映してください。元の位置を確認します。');
        else if(!t.calibrating){t.searchBegan=t.frameTime;cue(t,'aim',t.frameTime);}
    }catch(error){
        if(current()){
            $('resume-camera').hidden=false;
            say(tapped?cameraFailure(error):'カメラが一時停止しています。「カメラを再開」を押してください。');
        }
    }finally{if(current())t.resuming=null;}
}
$('resume-camera').onclick=()=>{
    if(session?.playInitial)session.playInitial(true);
    else resumeCamera(session,true);
};
window.addEventListener('pagehide',e=>{
    if(!e.persisted){stop();return;}
    if(session)suspendCamera(session,'page-cached');
});
window.addEventListener('pageshow',()=>resumeCamera(session,false));
document.addEventListener('visibilitychange',()=>{
    const t=session;if(!t)return;
    if(document.hidden){
        suspendCamera(t,'page-hidden');
    }else if(t.suspended)resumeCamera(t,false);
    else if(t.playInitial && video.paused)t.playInitial();
});
