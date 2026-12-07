import {pc, createScene as createBaseScene, referenceMode} from '../20261130-brush-ply-gzip-v062/ar-model.mjs';
import {loadDish as loadOriginal, sourceHash as originalHash} from '../20261206-nabe-colmap-18dec-v064/asset.mjs';
import {sourceHash as currentHash} from './asset.mjs';

export {pc, referenceMode};

export function createScene(canvas) {
    const scene = createBaseScene(canvas);
    const controller = new AbortController();
    const signal = controller.signal;
    const controls = document.querySelector('#switcher');
    const buttons = [...controls.querySelectorAll('button[data-dish]')];
    const status = controls.querySelector('#switch-status');
    let originalLayer;
    let selected;
    let busy = false;

    function select(model) {
        const isOriginal = model === 'original';
        const hash = isOriginal ? originalHash : currentHash;
        scene.dish.gsplat.enabled = !isOriginal;
        if (originalLayer) originalLayer.enabled = isOriginal;
        selected = model;
        canvas.dataset.modelHash = hash;
        for (const button of buttons) button.setAttribute('aria-pressed', String(button.dataset.dish === model));
        document.dispatchEvent(new CustomEvent('dish-change', {detail:{model, hash}}));
    }

    async function switchModel(event) {
        const model = event.target.closest('button[data-dish]')?.dataset.dish;
        if (!model || !selected || selected === model || busy) return;
        busy = true;
        status.textContent = '';
        try {
            if (model === 'original' && !originalLayer) {
                buttons.forEach(button => button.disabled = true);
                status.textContent = '元版を読み込み中…';
                const {asset} = await loadOriginal(scene.app, 'original', signal);
                if (signal.aborted) return;
                originalLayer = new pc.Entity('元版');
                originalLayer.enabled = false;
                originalLayer.addComponent('gsplat', {asset, unified:false});
                scene.dish.addChild(originalLayer);
            }
            select(model);
            status.textContent = '';
        } catch (error) {
            if (!signal.aborted) status.textContent = '切替に失敗しました。もう一度押してください。';
        } finally {
            busy = false;
            if (!signal.aborted) buttons.forEach(button => button.disabled = false);
        }
    }

    buttons.forEach(button => button.disabled = true);
    status.textContent = '';
    controls.addEventListener('click', switchModel);
    return {...scene,
        async load(onMetadata) {
            const config = await scene.load(onMetadata);
            if (!signal.aborted && config) {
                select('current');
                buttons.forEach(button => button.disabled = false);
            }
            return config;
        },
        dispose() {
            controller.abort();
            controls.removeEventListener('click', switchModel);
            scene.dispose();
        }
    };
}
