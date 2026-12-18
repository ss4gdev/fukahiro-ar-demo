import {variant as previous} from '../20261218-nabe-desk-b-122-124/variants.mjs';
export function variant(version){
    return {...previous('v124'),returnSteady:version==='v125'||version==='v127',returnGuard:version==='v126'||version==='v127'};
}
