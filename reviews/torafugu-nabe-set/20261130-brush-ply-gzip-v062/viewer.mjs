import * as pc from '../20261117-splatfacto-camera-color-v001/playcanvas.mjs';
import {loadDish, viewsURL} from './delivery.mjs';

export async function start() {
    const status = document.querySelector('#status');
    const frame = document.querySelector('#frame');
    const canvas = document.querySelector('#view');
    const variants = [...document.querySelectorAll('[data-variant]')];
    const poses = [...document.querySelectorAll('[data-pose]')];
    const response = await fetch(viewsURL);
    if (!response.ok) throw Error('保存した撮影位置を取得できません。');
    const {rim} = await response.json();
    const app = new pc.Application(canvas, {graphicsDeviceOptions:{
        antialias:false, alpha:false, preserveDrawingBuffer:true
    }});
    app.scene.gsplat.useTonemap = false;
    app.scene.gsplat.useFog = false;
    app.scene.gsplat.colorUpdateAngle = .1;
    app.scene.exposure = 1;
    const camera = new pc.Entity('Camera');
    camera.addComponent('camera', {clearColor:new pc.Color(0,0,0), nearClip:.01, farClip:1000,
        gammaCorrection:pc.GAMMA_SRGB, toneMapping:pc.TONEMAP_NONE, fov:rim.fov});
    app.root.addChild(camera);
    const dish = new pc.Entity('鍋');
    app.root.addChild(dish);
    const center = new pc.Vec3(...rim.look);
    const offset = new pc.Vec3(...rim.position).sub(center);
    const initialDistance = offset.length();
    const initialPitch = Math.asin(offset.z / initialDistance);
    const initialYaw = Math.atan2(offset.y, offset.x);
    const up = new pc.Vec3(0,0,1);
    let yaw, pitch, distance, currentAsset;
    function orbit() {
        const radius = distance * Math.cos(pitch);
        camera.setPosition(center.x+radius*Math.cos(yaw), center.y+radius*Math.sin(yaw), center.z+distance*Math.sin(pitch));
        camera.lookAt(center,up);
    }
    function setView(pose) {
        distance = initialDistance;
        yaw = initialYaw + ({front:0, diagonal:Math.PI/4, side:Math.PI/2})[pose];
        pitch = pose === 'side' ? Math.PI/15 : pose === 'diagonal' ? Math.PI/5 : initialPitch;
        orbit();
        if (pose === 'front') camera.lookAt(center,new pc.Vec3(...rim.up));
        for (const button of poses) button.setAttribute('aria-pressed',String(button.dataset.pose === pose));
    }
    function resize() {
        const ratio = Math.min(devicePixelRatio || 1, 1.5);
        app.setCanvasResolution(pc.RESOLUTION_FIXED,Math.round(frame.clientWidth * ratio),Math.round(frame.clientHeight * ratio));
    }
    const observer = new ResizeObserver(resize);
    observer.observe(frame);
    resize();
    setView('front');
    app.start();
    const pointers = new Map();
    function separation() {
        const [a,b] = pointers.values();
        return Math.hypot(a.x-b.x,a.y-b.y);
    }
    const clamp = (value,min,max) => Math.min(max,Math.max(min,value));
    canvas.addEventListener('pointerdown',event => {
        if (pointers.size >= 2) return;
        canvas.setPointerCapture(event.pointerId);
        pointers.set(event.pointerId,{x:event.clientX,y:event.clientY});
    });
    canvas.addEventListener('pointermove',event => {
        const p = pointers.get(event.pointerId);
        if (!p) return;
        const before = pointers.size === 2 ? separation() : 0;
        pointers.set(event.pointerId,{x:event.clientX,y:event.clientY});
        if (pointers.size === 1) {
            yaw -= (event.clientX-p.x)*.008;
            pitch = clamp(pitch+(event.clientY-p.y)*.004,.025,1.47);
        } else if (before>0 && separation()>0) {
            distance = clamp(distance*before/separation(),30,200);
        }
        orbit();
        for (const button of poses) button.setAttribute('aria-pressed','false');
    });
    canvas.addEventListener('lostpointercapture',event => pointers.delete(event.pointerId));
    canvas.addEventListener('wheel',event => {
        event.preventDefault();
        distance = clamp(distance*Math.exp(event.deltaY*.001),30,200);
        orbit();
    },{passive:false});
    for (const button of poses) button.onclick = () => setView(button.dataset.pose);
    let busy = false;
    async function display(variant) {
        if (busy || canvas.dataset.loaded === variant) return;
        busy = true;
        for (const button of variants) {
            button.disabled = true;
            button.setAttribute('aria-pressed','false');
        }
        if (currentAsset) {
            dish.removeComponent('gsplat');
            app.assets.remove(currentAsset);
            currentAsset.unload();
            currentAsset = null;
        }
        delete canvas.dataset.loaded;
        const label = variant === 'packed' ? '4.80 MB版' : '元版';
        status.dataset.state = 'loading';
        status.textContent = label+'を読み込んでいます…';
        try {
            const {asset} = await loadDish(app,variant);
            currentAsset = asset;
            dish.addComponent('gsplat',{asset,unified:false});
            await new Promise(resolve => app.once('frameend',resolve));
            canvas.dataset.loaded = variant;
            status.dataset.state = 'ready';
            status.textContent = label+'を表示中';
            variants.find(button => button.dataset.variant===variant).setAttribute('aria-pressed','true');
        } catch (error) {
            status.dataset.state = 'error';
            status.textContent = label+'を表示できません。'+error.message;
        } finally {
            busy = false;
            for (const button of variants) button.disabled = false;
        }
    }
    for (const button of variants) button.onclick = () => display(button.dataset.variant);
    document.addEventListener('visibilitychange',() => {app.autoRender = !document.hidden;});
    canvas.addEventListener('webglcontextlost',() => {
        status.dataset.state='error';status.textContent='3D表示が中断しました。ページを再読み込みしてください。';
    });
    await display(new URLSearchParams(location.search).get('view') === 'original' ? 'original' : 'packed');
}
