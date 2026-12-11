import {GroundedContact} from '../20261211-nabe-desk-b-v085/height.mjs';

const rounded=value=>Math.round(value*10)/10;

// The rendered child can already be below the native anchor. At an oblique
// view, a correction from the original view needs current support to go lower.
export class SideContact extends GroundedContact {
    reset() {
        super.reset();
        this.clearSide();
    }
    gap() {
        super.gap();
        this.clearSide();
    }
    clearSide(){
        this.sideSupport=null;this.sideSince=null;this.floor=null;this.release=false;this.releasing=false;
        this.supportedDown=false;this.positive=[];this.opposite=0;
    }
    observe(image,k,camera,stage,meters,time,exposure,source='native') {
        super.observe(image,k,camera,stage,meters,time,exposure,source);
        if(!this.current)return;
        this.updateSide(this.pose,this.pending?.row,exposure);
    }
    updateSide(pose,row,exposure) {
        if(pose?.phase!=='side'||pose.source!=='native'){
            this.clearSide();
            return;
        }
        this.sideSince??=exposure;
        // A plane fit is an absolute height before the dish-child correction.
        // With a 2 mm dead band, an observed negative bottom cannot justify
        // carrying another downward shift into the rendered side view.
        if(row && row.inliers>=6 && row.sectors>=3 && row.medianResidualMm<=3.5 &&
            Number.isFinite(row.centralSilhouetteAboveWoodMm) && Math.abs(row.centralSilhouetteAboveWoodMm)<=40){
            const raw=row.centralSilhouetteAboveWoodMm;
            if(raw>2){
                this.opposite=0;
                this.positive=this.positive.filter(p=>exposure-p.time<=1400 && Math.abs(p.raw-raw)<=4);
                this.positive.push({time:exposure,raw});
                if(this.positive.length>=2 && exposure-this.positive[0].time>=120){
                    this.supportedDown=true;
                }
                this.floor=null;
            }else{
                this.opposite++;
                this.positive=[];
                // A well-supported downward correction survived a previous
                // side view. Confirm a reversal before lifting that correction.
                if(!this.supportedDown || this.opposite>=2){
                    this.supportedDown=false;this.floor=0;
                }
            }
            this.sideSupport={at:exposure,side:pose.sideCm,angle:pose.viewAngleDeg};
            this.release=this.floor!==null && this.offset<this.floor-.35;
        } else {
            const last=this.sideSupport;
            const changed=!last || Math.abs(pose.sideCm-last.side)>2 || Math.abs(pose.viewAngleDeg-last.angle)>3;
            if(changed && exposure-(last?.at??this.sideSince)>=650){
                this.floor=this.supportedDown?null:0;
                this.release=this.floor!==null && this.offset<this.floor-.35;
            }
        }
        if(this.floor!==null)this.target=Math.max(this.floor,this.target);
        if(this.release){
            const diag=this.current.sideCorrection??={releases:0,maxLiftMm:0};
            if(!this.releasing)diag.releases++;
        }
        this.releasing=this.release;
        if(row)row.sideFloorMm=this.floor===null?null:rounded(this.floor);
    }
    renderDish(camera,stage,dish,meters,exposure) {
        if(!this.current)return;
        if(this.release && this.floor!==null && this.offset<this.floor){
            const dt=this.lastRender==null?0:Math.max(0,Math.min(100,exposure-this.lastRender));
            const lift=Math.min(this.floor-this.offset,.024*dt);
            // The parent also slews positive corrections. During rollback give
            // this frame one bounded height step, then resume normal consensus.
            this.offset+=lift;
            const diag=this.current.sideCorrection;
            if(diag)diag.maxLiftMm=Math.max(diag.maxLiftMm,rounded(lift));
            this.lastRender=exposure;
        }
        super.renderDish(camera,stage,dish,meters,exposure);
    }
}
