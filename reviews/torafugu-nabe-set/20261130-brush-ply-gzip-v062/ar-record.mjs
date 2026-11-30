export * from '../20261126-brush-alva-grain-tracks-v041/measurement.mjs';
import {finish as originalFinish, savePlacement as originalSave} from '../20261126-brush-alva-grain-tracks-v041/measurement.mjs';
import {packageURL} from './delivery.mjs';

function recordDelivery(t) {
    if (!t.config?.modelDelivery) return;
    const transfer = performance.getEntriesByName(packageURL.href).filter(e => e.startTime >= t.began).at(-1);
    t.log.modelDelivery = {...t.config.modelDelivery};
    if (transfer) {
        t.log.modelDelivery.httpEncodedBodyBytes = transfer.encodedBodySize;
        t.log.modelDelivery.httpTransferBytes = transfer.transferSize;
    }
}
export function finish(t, message) { recordDelivery(t); return originalFinish(t, message); }
export function savePlacement(t) { recordDelivery(t); return originalSave(t); }
