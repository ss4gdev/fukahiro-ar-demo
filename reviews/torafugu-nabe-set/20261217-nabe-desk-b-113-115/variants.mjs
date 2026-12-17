import {variant as base} from '../20261216-nabe-desk-b-110-112/variants.mjs';

export function variant(version) {
    return {...base('v112'), rest: version==='v113'||version==='v115', angle: version==='v114'||version==='v115'};
}
