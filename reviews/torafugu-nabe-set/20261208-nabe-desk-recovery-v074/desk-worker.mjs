import {search} from './desk-search.mjs';

self.onmessage=event=>{
    const began=performance.now();
    const result=search(event.data);
    self.postMessage({...result,workMs:performance.now()-began});
};
