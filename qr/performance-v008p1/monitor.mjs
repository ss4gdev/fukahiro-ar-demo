// No per-frame observers. Reuse video callbacks, accepted poses and PlayCanvas draw IDs.
const now=()=>performance.now();
const number=x=>Number.isFinite(x)?x:null;
let trialNumber=0,setupPaint=null,overflow=false;
performance.setResourceTimingBufferSize?.(600);
performance.addEventListener?.('resourcetimingbufferfull',()=>{overflow=true;});
requestAnimationFrame(()=>requestAnimationFrame(()=>{setupPaint=now();}));
const clicks=[];
document.addEventListener('click',e=>{
    const id=e.target.closest?.('button')?.id;
    if(!id)return;
    const eventMs=e.timeStamp>=0&&e.timeStamp<=now()?e.timeStamp:null;
    const button={id,eventMs,handlerMs:now(),nextPaintProxyMs:null};
    clicks.push(button);if(clicks.length>512)clicks.shift();
    requestAnimationFrame(()=>requestAnimationFrame(()=>{button.nextPaintProxyMs=now();}));
},true);
function resource(e){
    return {name:new URL(e.name).pathname,initiator:e.initiatorType,atMs:e.startTime,endMs:e.responseEnd,
        transfer:number(e.transferSize),encoded:number(e.encodedBodySize),decoded:number(e.decodedBodySize),delivery:e.deliveryType||null,scope:'document'};
}
export function monitor(t){
    const first=++trialNumber===1;
    const start=first?0:t.startedMs;
    const perf=t.performance={
        schema:'fukahiro.qr.performance/1',trialInPage:trialNumber,windowStartMs:start,
        environment:{screenCSS:[screen.width,screen.height],viewportCSS:[innerWidth,innerHeight],pixelRatio:devicePixelRatio,
            browserUA:navigator.userAgent,brands:navigator.userAgentData?.brands??null,language:navigator.language,
            declaredDevice:t.device.model,declaredOS:t.device.os,canvasPx:null,cameraPx:null},
        raw:{requests:null,worker:null,overflow:null,observedUntilMs:null,contexts:[],longTasks:null,
            lcpMs:null,eventTiming:null,layoutShifts:null,buttonPaintProxies:[],supported:[],fcpMs:null,setupPaintProxyMs:null,
            heapSamples:null,abnormalExit:null,shutdown:'pending',errors:[]},
        timings:{permissionTapMs:null,gumRequestMs:null,gumResolvedMs:null,cameraRenderMs:null,assetAddedMs:null,assetLoadedMs:null,
            modelStartMs:null,permissionReference:'getUserMedia resolved with video track',cameraReference:'first XR render with camera intrinsics and presented video frame'}
    };
    const raw=perf.raw,watchers=[];
    raw.contextWatchStartedMs=now();
    const observe=(type,field,visit,opts={})=>{
        try{
            if(!globalThis.PerformanceObserver?.supportedEntryTypes?.includes(type))return;
            const read=entries=>{for(const e of entries)if(e.startTime>=start)visit(e);};
            const observer=new PerformanceObserver(list=>read(list.getEntries()));
            observer.observe({type,buffered:true,...opts});
            raw.supported.push(type);if(field)raw[field]=[];
            watchers.push(()=>{read(observer.takeRecords());observer.disconnect();});
        }catch(error){raw.errors.push([type,error.name]);}
    };
    observe('longtask','longTasks',e=>raw.longTasks.push({atMs:e.startTime,durationMs:e.duration}));
    observe('largest-contentful-paint',null,e=>{raw.lcpMs=e.startTime;});
    observe('layout-shift','layoutShifts',e=>{if(!e.hadRecentInput)raw.layoutShifts.push({atMs:e.startTime,value:e.value});});
    observe('event','eventTiming',e=>{
        if(e.interactionId)raw.eventTiming.push({atMs:e.startTime,interactionId:e.interactionId,kind:e.name,durationMs:e.duration,button:e.target?.closest?.('button')?.id||null});
    },{durationThreshold:16});
    const events=new AbortController();
    function capture(e){raw.contexts.push({kind:e.type,atMs:now(),canvas:e.target.id||e.target.className||null});}
    for(const type of ['webglcontextlost','webglcontextrestored'])document.addEventListener(type,capture,{capture:true,signal:events.signal});
    function heap(){
        try{
            const bytes=performance.memory?.usedJSHeapSize;
            if(Number.isFinite(bytes))(raw.heapSamples??=[]).push({atMs:now(),jsHeapBytes:bytes});
        }catch{}
    }
    function snapshot(){
        try{
            const nav=performance.getEntriesByType('navigation')[0];
            raw.fcpMs=first?performance.getEntriesByName('first-contentful-paint')[0]?.startTime??null:null;
            raw.setupPaintProxyMs=first?setupPaint:null;
            raw.requests=[...(first&&nav?[nav]:[]),...performance.getEntriesByType('resource').filter(e=>e.startTime>=start&&/^https?:/.test(e.name))].map(resource);
            raw.overflow=overflow;raw.observedUntilMs=now();
            raw.buttonPaintProxies=clicks.filter(e=>e.handlerMs>=start||(e.id==='open'&&t.startedMs-e.handlerMs>=0&&t.startedMs-e.handlerMs<100));
        }catch(error){raw.errors.push(['timing',error.name]);}
    }
    heap();const timer=setInterval(heap,30000);
    return {
        bind(app,canvas){
            app.assets.on('add',asset=>{
                if(asset.type!=='gsplat'&&asset.type!=='container')return;
                perf.timings.assetAddedMs??=now();
                asset.once('load',()=>{perf.timings.assetLoadedMs??=now();});
            });
            this.canvas=canvas;
        },
        snapshot,
        stop(){
            clearInterval(timer);events.abort();
            for(const done of watchers)done();
            if(this.canvas)perf.environment.canvasPx=[this.canvas.width,this.canvas.height];
            const camera=t.device.camera;
            if(camera?.width&&camera?.height)perf.environment.cameraPx=[camera.width,camera.height];
            heap();snapshot();raw.shutdown=t.status;
        }
    };
}
