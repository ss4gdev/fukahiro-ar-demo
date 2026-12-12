// Sample placement gestures at dispatch, before the handler rechecks the surface.
export function recordPlacementInput(trial,button){
    const events=trial.log.placementInput=[];
    const record=event=>{
        if(events.length>=48||trial.placed||button.hidden)return;
        const bounds=button.getBoundingClientRect();
        if(event.target!==button && !(event.clientX>=bounds.left && event.clientX<=bounds.right &&
            event.clientY>=bounds.top && event.clientY<=bounds.bottom))return;
        const now=performance.now();
        events.push({type:event.type,ms:Math.round(now-trial.began),enabled:!button.disabled,
            pending:!!trial.pendingTap,poseAgeMs:Number.isFinite(trial.lastPose)?Math.round(now-trial.lastPose):null,
            scanAgeMs:Number.isFinite(trial.lastScan)?Math.round(now-trial.lastScan):null});
    };
    for(const type of ['pointerdown','pointerup','click'])document.addEventListener(type,record,true);
    trial.cleanup.push(()=>{for(const type of ['pointerdown','pointerup','click'])document.removeEventListener(type,record,true);});
}
