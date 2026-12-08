import {searchSteps} from './angle-search.mjs';
self.onmessage=event=>{
    const began=performance.now(),steps=searchSteps(event.data);
    let result=steps.next();while(!result.done)result=steps.next();
    self.postMessage({...result.value,workMs:performance.now()-began});
};
