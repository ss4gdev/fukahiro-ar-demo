import {variant as prior} from '../20261215-nabe-desk-b-104-106/variants.mjs';
export function variant(version) {
    return {...prior('v106'),rimJitter:version==='v107'||version==='v109',steadyReturn:version==='v108'||version==='v109'};
}
