import {pc, createScene as originalScene, referenceMode} from '../20261121-brush-alva-metric-v011/trial-model.mjs';
import {configURL, loadDish, sourceHash} from './delivery.mjs';

export {pc, referenceMode};
export function createScene(canvas) {
    const scene = originalScene(canvas);
    if (referenceMode) return scene;
    const controller = new AbortController();
    const signal = controller.signal;
    return {...scene, async load(onMetadata) {
        const response = await fetch(configURL, {signal});
        if (!response.ok) throw Error('鍋の寸法設定を取得できませんでした。');
        const config = await response.json();
        if (config.sourceSHA256 !== sourceHash) throw Error('鍋の寸法設定の版が一致しません。');
        onMetadata?.(config);
        const {asset, timing} = await loadDish(scene.app, 'packed', signal);
        if (signal.aborted) return;
        scene.dish.addComponent('gsplat', {asset, unified:false});
        const rotation = new pc.Mat4();
        rotation.data.set(config.rotationColumnMajor);
        scene.dish.setLocalRotation(new pc.Quat().setFromMat4(rotation));
        scene.dish.setLocalScale(config.scale,config.scale,config.scale);
        scene.dish.setLocalPosition(...config.translation);
        return {...config, modelDelivery:timing};
    }, dispose() {
        controller.abort();
        scene.dispose();
    }};
}
