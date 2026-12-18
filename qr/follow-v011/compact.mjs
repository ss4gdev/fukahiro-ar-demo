// Export a companion report without copying or serializing per-frame arrays.
// A compact report cannot replace the evidence for a tracking decision.
export function compact(trial,summary){
    const {inputs,updates,frames,marks,performance:perf,...rest}=trial;
    const {raw,derived,...instrument}=perf;
    return {...rest,schema:'fukahiro.qr.performance-summary/1',sourceSchema:trial.schema,
        reportOnly:true,summary,marks,omittedSeries:{inputs:inputs.length,updates:updates.length,frames:frames.length},
        performance:{...instrument,derived,raw:{...raw,requests:undefined,worker:undefined}},
        note:'Performance summary only. Retain original trial with the same ID for tracking review.'};
}
export function compactFile(trial,summary){
    const contents=JSON.stringify(compact(trial,summary));
    return new File([contents],['fukahiro-qr',trial.build,trial.dish,'summary',trial.id].join('-')+'.json',{type:'application/json'});
}
