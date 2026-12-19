const url=new URL(location.href);
url.searchParams.delete('asset');
for(const [key,value] of Object.entries({desk:'ordinary',table:'机B',light:'通常',load:'cold'}))
    if(!url.searchParams.has(key))url.searchParams.set(key,value);
url.searchParams.set('improvement','spread');
url.searchParams.set('review','1');
history.replaceState(null,'',url);
try {
    if (!HTMLScriptElement.supports?.('importmap')) throw Error('動作に必要な機能を利用できません。');
    await import('../20261208-nabe-desk-b-076-078/conditions.mjs');
    await import('../20261218-nabe-desk-b-122-124/app.mjs');
} catch (error) {
    const format=document.body.dataset.format,spec=({"ply":{"letter":"A","label":"圧縮PLY","bytes":6117242,"sha256":"b71245ab113f990b14effc9d569e983d2861bc9ac207e2a89d55a5c46337ecd9"},"spz":{"letter":"B","label":"SPZ v4","bytes":2540387,"sha256":"ebc7895162a42d69de4da284b4d639d856a9c0f049b1ce4f01cf634590249183"},"sog":{"letter":"C","label":"SOG v3","bytes":2844418,"sha256":"e0ce9eab45a53390352f7e8b87db57381bace441b61904629129bfc16073c6d3"}})[format];
    const id=new Date().toISOString(),version=document.body.dataset.algorithm;
    document.querySelector('#feedback-row').hidden=false;
    const button=document.querySelector('#save-attempt');button.hidden=false;
    button.onclick=()=>{
        const unreached={status:'not-reached',trialMs:null,sinceStartActionMs:null,sinceCameraRequestMs:null,sinceStreamMs:null};
        const text=document.querySelector('#trial-feedback').value;
        const row={id,version,manual:{feedbackText:text.trim()?text:null},appTrial:{study:'nabe-v124-formats-20261219',format,packageBytes:spec.bytes,fileSha256:spec.sha256,algorithm:version,base:'v120',feedbackFormat:'free-text-v1'},events:{},formatMetrics:{format,...spec,error:{stage:'app-load', message:error.message}},
            presentation:{endReason:'app-load-failed',error:error.message,permissionTapMs:null,streamResolvedMs:null,
            milestones:{buttonVisible:unreached,buttonEnabled:unreached,firstDish:unreached}},displayedModels:[],conditions:Object.fromEntries(url.searchParams)};
        const href=URL.createObjectURL(new Blob([JSON.stringify([row],null,2)],{type:'application/json'}));
        const a=document.createElement('a');a.href=href;a.download='fukahiro-nabe-'+version+'-'+format+'-notes-failed-'+id.replace(/[:.]/g,'-')+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(href),8000);
    };
    document.querySelector('#notice').textContent='このブラウザーでARを準備できませんでした。'+error.message;
}
