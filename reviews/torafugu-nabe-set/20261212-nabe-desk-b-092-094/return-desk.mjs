import {MotionDesk} from '../20261211-nabe-desk-b-089-091/motion-desk.mjs';
import {fitFrame} from '../20261211-nabe-desk-b-089-091/patches.mjs';

export class ReturnDesk extends MotionDesk {
    estimate(image,k,now,attitude,exposure=now) {
        const drawn=super.estimate(image,k,now,attitude,exposure);
        const proposed=this.pendingLayout;
        if(drawn || proposed?.exposure!==exposure || !this.measured(attitude))return drawn;
        const first=proposed.pose, verified=[];
        const ranked=[...new Set([...this.mapViews,...this.refs])].sort((a,b)=>
            a.view.p.distance(first.p)-b.view.p.distance(first.p));
        for(const ref of ranked.slice(0,5)){
            const pose=fitFrame([ref],this.inputFrame,k,first.p,first.q,4,this.meters,true,true);
            if(!pose || pose.count<12 || pose.medianErrorPx>1.3 ||
                pose.p.distance(first.p)*this.meters>.006)continue;
            const pair=verified.find(old=>old.ref.view.p.distance(ref.view.p)*this.meters>=.035 &&
                old.pose.p.distance(pose.p)*this.meters<=.004);
            if(!pair){verified.push({ref,pose});continue;}
            const best=pair.pose.medianErrorPx<pose.medianErrorPx?pair.pose:pose;
            const solution={...best,source:'desk-layout'};
            this.stats.attempts++;this.audit.layoutDrawn++;this.lost=true;
            this.recordEvidence('independent-photo-return',now,{points:solution.count,views:2});
            const result=this.accept(solution,now);
            this.pendingLayout={pose:solution,exposure};
            return result;
        }
        return null;
    }
}
