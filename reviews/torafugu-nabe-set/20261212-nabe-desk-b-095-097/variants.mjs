export function variant(version) {
    const stabilize = version === 'v095' || version === 'v097';
    return {scale:false, contact:true, grainReturn:true, earlyButton:true,
        motionGuard:stabilize, viewContact:stabilize, fastScale:version==='v096' || version==='v097'};
}
