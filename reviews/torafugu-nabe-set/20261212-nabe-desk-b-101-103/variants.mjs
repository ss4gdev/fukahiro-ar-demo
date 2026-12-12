import {variant as baseline} from '../20261212-nabe-desk-b-098-100/variants.mjs';
export function variant(version){
    return {...baseline('v100'),rimJitter:version==='v101'||version==='v103',startupSpeed:version==='v102'||version==='v103'};
}
