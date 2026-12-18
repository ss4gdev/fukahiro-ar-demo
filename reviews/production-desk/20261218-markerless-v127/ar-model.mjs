import {pc, createScene as originalScene} from '../../torafugu-nabe-set/20261121-brush-alva-blippar-v007/model.mjs';
const referenceMode=false;
import {takeDelivery, loadDish} from './delivery.mjs';

export {pc, referenceMode};
export function createScene(canvas) {
    const scene = originalScene(canvas);
    if (referenceMode) return scene;
    const controller = new AbortController();
    const signal = controller.signal;
    return {...scene, async load(onMetadata) {
        const prepared = await takeDelivery(signal);
        const config = prepared.config;
        onMetadata?.(config);
        const {asset,timing} = await loadDish(scene.app,signal,prepared);
        if (signal.aborted) return;
        scene.dish.addComponent('gsplat', {asset, unified:false});
        const rotation = new pc.Mat4();
        rotation.data.set(config.rotationColumnMajor);
        scene.dish.setLocalRotation(new pc.Quat().setFromMat4(rotation));
        scene.dish.setLocalScale(config.scale,config.scale,config.scale);
        scene.dish.setLocalPosition(...config.translation);
        canvas.dataset.modelHash = timing.verifiedSha256;
        return {...config, modelDelivery:timing};
    }, dispose() {
        controller.abort();
        scene.dispose();
    }};
}
