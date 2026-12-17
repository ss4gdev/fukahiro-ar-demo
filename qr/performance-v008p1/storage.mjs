import {series} from './record.mjs';

let opening;
function database() {
    if (!opening) opening=new Promise((resolve,reject)=>{
        const req=indexedDB.open('fukahiro-qr-grazing-v008p1',1);
        req.onupgradeneeded=()=>{
            req.result.createObjectStore('runs',{keyPath:'id'});
            req.result.createObjectStore('chunks',{keyPath:['trial','sequence']});
        };
        req.onsuccess=()=>resolve(req.result);
        req.onerror=()=>reject(req.error);
        req.onblocked=()=>reject(Error('端末内の計測記録を開けません。'));
    }).catch(error=>{opening=null;throw error;});
    return opening;
}
function result(req) {
    return new Promise((resolve,reject)=>{req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);});
}
function committed(tx) {
    return new Promise((resolve,reject)=>{tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error);});
}
function header(trial) {
    return Object.fromEntries(Object.entries(trial).filter(([key])=>!series.includes(key)));
}
export class Journal {
    constructor(trial) {
        this.trial=trial; this.sequence=0; this.offsets=Object.fromEntries(series.map(k=>[k,0]));
        this.pending=Promise.resolve();
    }
    flush() {
        this.pending=this.pending.catch(()=>{}).then(async()=>{
            const db=await database(), tx=db.transaction(['runs','chunks'],'readwrite');
            const done=committed(tx), data={}, ends={};
            for (const key of series) {
                data[key]=this.trial[key].slice(this.offsets[key]);
                ends[key]=this.trial[key].length;
            }
            tx.objectStore('runs').put(header(this.trial));
            if (series.some(k=>data[k].length)) tx.objectStore('chunks').put({trial:this.trial.id,sequence:this.sequence,...data});
            await done;
            this.offsets=ends; this.sequence++;
        });
        return this.pending;
    }
}
export async function listRuns() {
    const db=await database();
    return result(db.transaction('runs').objectStore('runs').getAll());
}
export async function loadRun(id) {
    const db=await database(), tx=db.transaction(['runs','chunks']);
    const range=IDBKeyRange.bound([id,0],[id,Number.MAX_SAFE_INTEGER]);
    const [run,chunks]=await Promise.all([result(tx.objectStore('runs').get(id)),result(tx.objectStore('chunks').getAll(range))]);
    if (!run) return null;
    for (const k of series) run[k]=chunks.flatMap(chunk=>chunk[k]);
    if (run.status==='recording') {run.status='interrupted';if(run.performance)run.performance.raw.shutdown='unfinished-checkpoint'; run.endedMs=Math.max(run.frames.at(-1)?.atMs ?? run.startedMs,run.marks.at(-1)?.atMs ?? run.startedMs,run.inputs.at(-1)?.atMs ?? run.startedMs);}
    return run;
}
export async function storeNotes(id, notes) {
    const db=await database(), tx=db.transaction('runs','readwrite'), store=tx.objectStore('runs');
    const finished=committed(tx), req=store.get(id);
    req.onsuccess=()=>{if(req.result) store.put({...req.result,notes});};
    await finished;
}
