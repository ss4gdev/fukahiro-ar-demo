import {PoseComparison} from '../compare-v002/poses.mjs';
import {angleDegrees,projectedPlate} from '../compare-v002/geometry.mjs';
import {PaperReference,stablePose} from './plane.mjs';

export const variants={
    base:{label:'基準　v002.1 自動切替',plane:false,recovery:false},
    A:{label:'A　表示中の揺れ',plane:true,recovery:false},
    B:{label:'B　見失ったQRの再認識',plane:false,recovery:true},
    C:{label:'C　揺れと再認識',plane:true,recovery:true}
};
export class Comparison extends PoseComparison {
    constructor(side,variant,observe,onHidden) {
        super(side,observe);
        this.policy=variants[variant];
        this.paper=new PaperReference();
        this.onHidden=onHidden;
        this.revokedAt=-Infinity;
        this.legacyTargetAt=-Infinity;
        this.missed={legacy:-Infinity,raw:-Infinity};
    }
    show(mode,event) {
        if(mode!=='auto')return;
        if(!this.policy.plane){super.show(mode,event);return;}
        const lane=this.lanes.auto,previous=lane.pose;
        const pose=stablePose(event,event.source==='sdk'?this.confirmed:event,previous,this.side,this.paper);
        const geometry=projectedPlate(pose,event.projection);
        const update={id:++this.sequence,mode,eventId:event.id,source:event.source,atMs:event.atMs,...pose,
            projection:event.projection,landmarksPx:geometry.points,switchedAngleDeg:previous&&previous.source!==event.source?
                angleDegrees(previous.rotation,pose.rotation):null};
        Object.assign(lane,{pose:update,input:event,outline:geometry.outline,lostAt:null});
        this.observe('updates',update);
    }
    corners(data) {
        if(this.policy.recovery) {
            const t=data.sampledAtMs;
            // A delayed result from the other worker cannot reinstate a withdrawn QR.
            if(t<this.revokedAt || ((data.cornersPx||data.reason==='other-url') && t<(this.confirmed?.sampledAtMs??-Infinity))) {
                this.observe('inputs',this.observation({...data,reason:'superseded-frame'}));return;
            }
            if(data.reason==='other-url'){this.revokedAt=t;this.legacyTargetAt=-Infinity;}
            const path=data.decoder==='zxing-full-frame'?'raw':'legacy';
            if(!data.reason)this.missed[path]=-Infinity;
            if(data.reason==='no-qr'){
                this.missed[path]=t;
                if(this.confirmed && t-this.confirmed.sampledAtMs>150 &&
                    Math.abs(this.missed.raw-this.missed.legacy)<170){
                    this.revokedAt=t;this.legacyTargetAt=-Infinity;this.confirmed=null;this.urlSeen=null;
                    this.hide('auto');
                    this.observe('inputs',this.observation({source:'target-absent',atMs:data.atMs,sampledAtMs:t,reason:'both-readers-lost-target'}));
                }
            }
            if(!data.reason&&data.decoder==='zxing-full-frame'&&t-this.legacyTargetAt<220&&this.lanes.auto.pose){
                this.observe('inputs',this.observation({...data,source:'corners',decision:'legacy-target-current'}));
                return;
            }
            if(!data.reason&&!data.decoder)this.legacyTargetAt=t;
        }
        super.corners(data);
    }
    hide(mode) {
        const visible=this.lanes[mode].pose;
        super.hide(mode);
        if(mode==='auto'&&visible){this.paper.reset();this.onHidden();}
    }
}
