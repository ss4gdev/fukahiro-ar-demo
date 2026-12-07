// Observe the same visible and enabled button a customer taps, from the capture phase of the start click.
const button=document.querySelector('#place'),start=document.querySelector('#start');
let current,observer;
const get=(key,create)=>{try{let v=localStorage.getItem(key);if(!v&&create){v=create();localStorage.setItem(key,v);}return v;}catch{return null;}};
start.addEventListener('click',()=>{
    observer?.disconnect();
    const began=performance.now(),params=new URLSearchParams(location.search);
    current={actualButtonMs:null,deviceGroup:get('nabe-review-device',()=>crypto.randomUUID()),
        tableGroup:params.get('table')||null,lightGroup:params.get('light')||null,requestedLoad:params.get('load')||'warm',
        userAgent:navigator.userAgent};
    observer=new MutationObserver(()=>{
        if(button.disabled||!button.getClientRects().length||getComputedStyle(button).visibility!=='visible')return;
        current.actualButtonMs=performance.now()-began;observer.disconnect();
    });
    observer.observe(button,{attributes:true,attributeFilter:['hidden','disabled']});
},{capture:true});
export const reviewMetrics=()=>current;
