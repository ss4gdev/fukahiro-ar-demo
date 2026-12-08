import {DeskAttitude} from '../20261208-nabe-iphone-grain-anchor-v073/attitude.mjs';

// Align the measured device rotation to the decoded picture. Never interpolate
// between sensor sources, screen orientations or gyro epochs.
export class ExposureAttitude extends DeskAttitude {
    constructor(){super();this.absoluteHistory=[];this.gyroHistory=[];}
    save(history,sample,time){
        if(!sample||sample.time!==time||history.at(-1)===sample)return;
        if(history.length&&(history.at(-1).id!==sample.id||time<history.at(-1).time))history.length=0;
        history.push(sample);
        while(history.length>2&&time-history[0].time>260)history.shift();
    }
    orient(time,event,screen){super.orient(time,event,screen);this.save(this.absoluteHistory,this.absolute,time);}
    motion(time,rate,screen){super.motion(time,rate,screen);this.save(this.gyroHistory,this.gyro,time);}
    at(time){
        for(const history of [this.absoluteHistory,this.gyroHistory]){
            let left,right;
            for(const sample of history){if(sample.time<=time)left=sample;if(sample.time>=time){right=sample;break;}}
            if(left&&right&&right.time>left.time&&right.time-left.time<=85){
                const f=(time-left.time)/(right.time-left.time);
                return {id:left.id,time,q:left.q.clone().slerp(left.q,right.q,f).normalize()};
            }
            const nearest=[left,right].filter(Boolean).sort((a,b)=>Math.abs(time-a.time)-Math.abs(time-b.time))[0];
            if(nearest&&Math.abs(time-nearest.time)<=55)return nearest;
        }
        return null;
    }
}
