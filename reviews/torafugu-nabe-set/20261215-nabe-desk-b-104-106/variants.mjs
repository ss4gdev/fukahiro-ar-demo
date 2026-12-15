import {variant as baseline} from '../20261212-nabe-desk-b-101-103/variants.mjs';

export function variant(version) {
    return {
        ...baseline('v102'),
        heightStable: version === 'v104' || version === 'v106',
        depthStable: version === 'v105' || version === 'v106'
    };
}
