import {variant as previous} from '../20261218-nabe-desk-b-119-121/variants.mjs';
export function variant(version){
    return {...previous('v120'),orbitWood:version==='v122'||version==='v124',nativeReturn:version==='v123'||version==='v124'};
}
