const url=new URL(location.href);
url.searchParams.delete('asset');
for(const [key,value] of Object.entries({desk:'ordinary',table:'外出中1 黒めの木目調',light:'通常',load:'cold'}))
    if(!url.searchParams.has(key))url.searchParams.set(key,value);
url.searchParams.set('improvement','spread');
url.searchParams.set('review','1');
history.replaceState(null,'',url);
try {
    if (!HTMLScriptElement.supports?.('importmap')) throw Error('動作に必要な機能を利用できません。');
    await import('../20261208-nabe-desk-b-076-078/conditions.mjs');
    await import('./app.mjs');
} catch (error) {
    const id=new Date().toISOString(),version=document.body.dataset.algorithm;
    document.querySelector('#feedback-row').hidden=false;
    const button=document.querySelector('#save-attempt');button.hidden=false;
    button.onclick=()=>{
        const unreached={status:'not-reached',trialMs:null,sinceStartActionMs:null,sinceCameraRequestMs:null,sinceStreamMs:null};
        const text=document.querySelector('#trial-feedback').value;
        const row={id,version,manual:{feedbackText:text.trim()?text:null},appTrial:{study:'desk-b-101-103',algorithm:version,base:'v100',feedbackFormat:'free-text-v1'},events:{},
            presentation:{endReason:'app-load-failed',error:error.message,permissionTapMs:null,streamResolvedMs:null,
            milestones:{buttonVisible:unreached,buttonEnabled:unreached,firstDish:unreached}},displayedModels:[],conditions:Object.fromEntries(url.searchParams)};
        const href=URL.createObjectURL(new Blob([JSON.stringify([row],null,2)],{type:'application/json'}));
        const a=document.createElement('a');a.href=href;a.download='fukahiro-nabe-'+version+'-notes-failed-'+id.replace(/[:.]/g,'-')+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(href),8000);
    };
    document.querySelector('#notice').textContent='このブラウザーでARを準備できませんでした。'+error.message;
}
