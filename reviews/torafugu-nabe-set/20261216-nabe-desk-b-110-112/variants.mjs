import {variant as base} from '../20261215-nabe-desk-b-107-109/variants.mjs';

export function variant(version) {
    return {
        ...base('v109'),
        settle: version === 'v110' || version === 'v112',
        continuity: version === 'v111' || version === 'v112'
    };
}
