import {ContactReview} from './contact.mjs';

const median=values=>{
    const sorted=values.slice().sort((a,b)=>a-b),middle=sorted.length>>1;
    return sorted.length%2?sorted[middle]:(sorted[middle-1]+sorted[middle])/2;
};
const round=v=>Math.round(v*10)/10;

export class GroundedContact extends ContactReview {
    reset(){
        super.reset();
        this.offset=0;this.samples=[];this.lastAccepted=null;this.lastRender=null;
        this.target=0;this.recent=[];
    }
    gap(){
        super.gap();
        this.samples=[];this.target=this.offset;this.lastAccepted=null;
    }
    observe(image,k,camera,stage,meters,time,exposure,source='native'){
        super.observe(image,k,camera,stage,meters,time,exposure,source);
        if(!this.current)return;
        const row=this.pending?.row;
        if(!row || source!=='native' || row.inliers<6 || row.sectors<3 || row.medianResidualMm>3.5)return;
        const height=row.centralSilhouetteAboveWoodMm;
        if(!Number.isFinite(height) || Math.abs(height)>40)return;
        const eye=camera.getPosition().clone();
        this.samples=this.samples.filter(s=>exposure-s.exposure<=2000 && exposure>s.exposure);
        this.samples.push({height,eye,exposure});
        if(this.samples.length<3)return;
        const readings=this.samples.slice(-9);
        const center=median(readings.map(s=>s.height));
        const agreeing=readings.filter(s=>Math.abs(s.height-center)<=4.5);
        if(agreeing.length<3 || agreeing.length<readings.length*.65)return;
        if(agreeing.at(-1).exposure-agreeing[0].exposure<240 ||
            !agreeing.some(s=>s.eye.distance(eye)*meters>.012))return;
        const target=-agreeing.reduce((sum,s)=>sum+s.height,0)/agreeing.length;
        // The observations refer to the fixed anchor. Apply their absolute
        // correction to the model child, never back into the tracking map.
        if(Math.abs(target-this.target)>1.7)this.target=Math.max(-32,Math.min(32,target));
        this.lastAccepted=exposure;
        row.consensusTargetMm=round(this.target);
    }
    renderDish(camera,stage,dish,meters,exposure){
        if(!this.current)return;
        if(this.dish!==dish){this.dish=dish;this.rest=dish.getLocalPosition().clone();}
        const dt=this.lastRender==null?0:Math.max(0,Math.min(100,exposure-this.lastRender));
        this.lastRender=exposure;
        if(this.lastAccepted!=null && exposure-this.lastAccepted<300){
            const step=.048*dt;
            this.offset+=Math.max(-step,Math.min(step,this.target-this.offset));
        }
        const scale=stage.getWorldTransform().getScale().y*meters;
        if(scale>0)dish.setLocalPosition(this.rest.x,this.rest.y+this.offset/(1000*scale),this.rest.z);
        const row=this.pending?.row;
        if(row){
            row.appliedHeightMm=round(this.offset);
            row.displayedBottomAboveWoodMm=round(row.centralSilhouetteAboveWoodMm+this.offset);
        }
        super.rendered(camera,stage,meters,exposure,this.offset);
        if(this.latest && this.latest!==this.lastLogged){
            this.lastLogged=this.latest;
            this.recent.push({ms:this.latest.ms,source:this.latest.source,phase:this.latest.phase,
                rawBottomMm:this.latest.centralSilhouetteAboveWoodMm??null,appliedMm:round(this.offset),
                displayedBottomMm:this.latest.displayedBottomAboveWoodMm??null});
            if(this.recent.length>14)this.recent.shift();
            for(const mark of this.current.spotMarks){
                const age=this.latest.ms-mark.ms;
                if(age>0&&age<=1500&&mark.after.length<16)mark.after.push(this.recent.at(-1));
            }
        }
        this.current.appliedHeightMm=round(this.offset);
    }
    mark(time,kind='floating'){
        if(!this.current || this.current.spotMarks.length>=24)return;
        super.mark(time);
        Object.assign(this.current.spotMarks.at(-1),{kind,appliedMm:round(this.offset),before:this.recent.slice(),after:[]});
    }
}
