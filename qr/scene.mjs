import * as pc from '../reviews/torafugu-nabe-set/20261117-splatfacto-camera-color-v001/playcanvas.mjs';
import {loadDish as loadNabe, configURL, sourceHash} from '../reviews/torafugu-nabe-set/20261207-nabe-colmap-18dec-compare-v064/asset.mjs';

const tessaHash = '1d7a2a0c1e6103857d30d0e158179b20a78864d21836a72a929ef8e417fcf69d';
const near = 0.003, far = 15;

async function loadTessa(app, signal) {
    const url = new URL('./tessa.glb', import.meta.url);
    const response = await fetch(url, {signal});
    if (!response.ok) throw Error('てっさの3Dを読み込めませんでした。');
    const data = await response.arrayBuffer();
    const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', data));
    const hash = Array.from(digest, x => x.toString(16).padStart(2,'0')).join('');
    if (hash !== tessaHash) throw Error('てっさのモデルの版を確認できません。');
    signal.throwIfAborted();
    const asset = new pc.Asset('てっさ 湯引き', 'container', {url:url.href, contents:data});
    app.assets.add(asset);
    await new Promise((resolve,reject) => {
        const clear = () => { asset.off('load', loaded); asset.off('error', failed); signal.removeEventListener('abort', abort); };
        const loaded = () => { clear(); resolve(); };
        const failed = cause => { clear(); reject(Error(String(cause))); };
        const abort = () => { clear(); reject(new DOMException('終了','AbortError')); };
        asset.once('load',loaded); asset.once('error',failed); signal.addEventListener('abort',abort,{once:true});
        app.assets.load(asset);
    });
    signal.throwIfAborted();
    return asset.resource.instantiateRenderEntity();
}

export function createScene(canvas, preview = false) {
    const app = new pc.Application(canvas, {graphicsDeviceOptions:{alpha:true,antialias:false,premultipliedAlpha:true,preserveDrawingBuffer:preview}});
    app.scene.gsplat.useTonemap=false; app.scene.gsplat.useFog=false; app.scene.gsplat.colorUpdateAngle=0.1;
    app.scene.ambientLight = new pc.Color(0.82,0.82,0.82);
    const light = new pc.Entity('Soft light');
    light.addComponent('light',{type:'directional',intensity:0.8,castShadows:false});
    light.setEulerAngles(-44,28,0); app.root.addChild(light);
    const camera = new pc.Entity('Camera');
    const clearColor=preview ? new pc.Color(0.926,0.918,0.889,1) : new pc.Color(0,0,0,0);
    camera.addComponent('camera',{nearClip:near,farClip:far,clearColor,gammaCorrection:pc.GAMMA_SRGB,toneMapping:pc.TONEMAP_NONE});
    app.root.addChild(camera);
    const marker = new pc.Entity('Common QR');
    const ground = new pc.Entity('Printed plane');
    const dish = new pc.Entity('Dish in metres');
    app.root.addChild(marker); marker.addChild(ground); ground.addChild(dish);
    if (!preview) ground.setLocalEulerAngles(90,0,0);
    marker.enabled=preview;
    const projection = new pc.Mat4();
    if (!preview) camera.camera.calculateProjection = matrix => matrix.copy(projection);
    let lastProjection = '';
    const resize=()=>{
        const rect=canvas.getBoundingClientRect(), dpr=Math.min(window.devicePixelRatio || 1,1.5);
        if(rect.width && rect.height) app.setCanvasResolution(pc.RESOLUTION_FIXED,Math.round(rect.width*dpr),Math.round(rect.height*dpr));
    };
    const observer=new ResizeObserver(resize); observer.observe(canvas); resize(); app.start();
    if(preview){camera.camera.fov=34;camera.setPosition(0.035,0.29,0.30);camera.lookAt(new pc.Vec3(0,0.018,0));}

    function setProjection(params, viewport, fallback) {
        const W=canvas.clientWidth,H=canvas.clientHeight;
        if(!(W>0 && H>0)) return false;
        let fx,fy,cx,cy,w,h;
        if(params && [params.fx,params.fy,params.width,params.height].every(v=>Number.isFinite(v)&&v>0)){
            ({fx,fy,cx,cy,width:w,height:h}=params);
        }else if(fallback?.length===16 && viewport?.width>0 && viewport.height>0){
            w=viewport.width;h=viewport.height;fx=fallback[0]*w/2;fy=fallback[5]*h/2;cx=(1-fallback[8])*w/2;cy=(1+fallback[9])*h/2;
        }else return false;
        if(![fx,fy,cx,cy].every(Number.isFinite)) return false;
        const cover=Math.max(W/w,H/h);
        const vw=viewport?.width>0?viewport.width:w*cover, vh=viewport?.height>0?viewport.height:h*cover;
        const sx=vw/w, sy=vh/h, px=(W-vw)/2+cx*sx, py=(H-vh)/2+cy*sy;
        const key=[W,H,vw,vh,fx,fy,cx,cy,w,h].join(',');
        if(key!==lastProjection){
            projection.data.set([2*fx*sx/W,0,0,0, 0,2*fy*sy/H,0,0, 1-2*px/W,2*py/H-1,-(far+near)/(far-near),-1, 0,0,-2*near*far/(far-near),0]);
            camera.camera.calculateProjection = matrix => matrix.copy(projection);
            lastProjection=key;
        }
        return true;
    }

    async function load(id,signal) {
        if(id==='tessa'){
            const model=await loadTessa(app,signal); dish.addChild(model);
            return;
        }
        const configResponse=await fetch(configURL,{signal}); if(!configResponse.ok) throw Error('鍋の寸法設定を取得できません。');
        const config=await configResponse.json();
        if(config.sourceSHA256!==sourceHash) throw Error('鍋の寸法とモデルの版が一致しません。');
        const {asset}=await loadNabe(app,'current',signal); signal.throwIfAborted();
        const splat=new pc.Entity('採用PLY');dish.addChild(splat);splat.addComponent('gsplat',{asset,unified:false});
        const orientation=new pc.Mat4();orientation.data.set(config.rotationColumnMajor);
        splat.setLocalRotation(new pc.Quat().setFromMat4(orientation));
        splat.setLocalPosition(...config.translation); splat.setLocalScale(config.scale,config.scale,config.scale);
        const scale=0.25/0.250592466102044;dish.setLocalScale(scale,scale,scale);
        dish.setLocalEulerAngles(0,config.rimYawOffsetDegrees,0);
        dish.setLocalPosition(0,0.0056*scale,0);
    }
    return {load, setProjection, marker, app, destroy(){observer.disconnect(); app.destroy();}};
}
