import {RecoveryRim} from './recovery-rim.mjs';

// Reacquisition can drop usable, low-contrast table patches at its absolute
// energy tests. Scale only the green channel used for normalized matching.
// Keep the original color buffer, match uniqueness, inlier count, coverage,
// geometric fit, transform limits and all visibility decisions untouched.
export class SettledRim extends RecoveryRim {
    apply(image,k,camera,stage,meters,exposure,source) {
        if(!Number.isFinite(meters)||meters<=0||exposure<=this.last)return;
        const seeding=!this.refs||exposure-this.last>120||exposure-this.since>1300||this.missed>=3;
        const gain=seeding?4:2;
        const {width,height,data}=image;
        if(this.green?.length!==data.length)this.green=new Uint16Array(data.length);
        const buffer=this.green;
        for(let i=1;i<buffer.length;i+=4)buffer[i]=data[i]*gain;
        super.apply({width,height,data:buffer},k,camera,stage,meters,exposure,source);
        this.log.latest.gain=gain;
    }
}
