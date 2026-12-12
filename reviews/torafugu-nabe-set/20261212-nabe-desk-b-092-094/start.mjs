const url=new URL(location.href);
url.searchParams.delete('asset');
url.searchParams.set('improvement','spread');
url.searchParams.set('review','1');
history.replaceState(null,'',url);
try {
    if (!HTMLScriptElement.supports?.('importmap')) throw Error('動作に必要な機能を利用できません。');
    await import('../20261208-nabe-desk-b-076-078/conditions.mjs');
    await import('./app.mjs');
} catch (error) {
    const id=new Date().toISOString(),version=document.body.dataset.algorithm;
    const button=document.querySelector('#save-attempt');button.hidden=false;
    button.onclick=()=>{
        const unreached={status:'not-reached',trialMs:null,sinceStreamMs:null};
        const row={id,version,appTrial:{study:'desk-b-092-094',algorithm:version,base:'v087'},events:{},
            presentation:{endReason:'app-load-failed',error:error.message,permissionTapMs:null,streamResolvedMs:null,
            milestones:{buttonVisible:unreached,buttonEnabled:unreached,firstDish:unreached}},displayedModels:[],conditions:Object.fromEntries(url.searchParams)};
        const href=URL.createObjectURL(new Blob([JSON.stringify([row],null,2)],{type:'application/json'}));
        const a=document.createElement('a');a.href=href;a.download='fukahiro-nabe-'+version+'-failed-'+id.replace(/[:.]/g,'-')+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(href),8000);
    };
    document.querySelector('#notice').textContent='このブラウザーでARを準備できませんでした。'+error.message;
}
