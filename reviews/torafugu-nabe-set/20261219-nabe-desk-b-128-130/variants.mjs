import {variant as previous} from '../20261218-nabe-desk-b-125-127/variants.mjs';
export function variant(version){
    return {...previous('v126'),lowReturn:version==='v128'||version==='v130',grainSteady:version==='v129'||version==='v130'};
}
