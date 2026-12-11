export function variant(version) {
    return {
        scale:false, contact:true,
        motionGuard:version==='v089' || version==='v091',
        grainReturn:version==='v090' || version==='v091'
    };
}
