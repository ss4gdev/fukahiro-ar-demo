import {variant as previous} from '../20261217-nabe-desk-b-116-118/variants.mjs';
export function variant(version) {
    return {...previous('v118'), lateWood: version==='v119'||version==='v121', restLight: version==='v120'||version==='v121'};
}
