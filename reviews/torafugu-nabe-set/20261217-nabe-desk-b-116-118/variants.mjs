import {variant as previous} from '../20261217-nabe-desk-b-113-115/variants.mjs';
export function variant(version) {
    return {...previous('v115'), swing: version==='v116'||version==='v118', framing: version==='v117'||version==='v118'};
}
