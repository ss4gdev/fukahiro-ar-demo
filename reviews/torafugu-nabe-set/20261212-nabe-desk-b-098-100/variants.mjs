import {variant as original} from '../20261212-nabe-desk-b-095-097/variants.mjs';
export function variant(version){
    return {...original('v097'),lowContact:version==='v098'||version==='v100',reversalScale:version==='v099'||version==='v100'};
}
