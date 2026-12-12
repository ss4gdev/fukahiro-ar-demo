// Map a decoded rear-camera video frame into the same cover crop used by XR.
// Verify the crop and quarter-turn against the actual XR background first.
export function drawCamera(ctx,video,width,height,turns) {
    const vw=video.videoWidth,vh=video.videoHeight;
    const scale=Math.max(width/(turns%2?vh:vw),height/(turns%2?vw:vh));
    ctx.save();
    ctx.translate(width/2,height/2);ctx.rotate(turns*Math.PI/2);
    try{ctx.drawImage(video,-vw*scale/2,-vh*scale/2,vw*scale,vh*scale);}
    finally{ctx.restore();}
}
function sampleCanvas() {
    const canvas=document.createElement('canvas');
    return {canvas,ctx:canvas.getContext('2d',{alpha:false,willReadFrequently:true})};
}
function correlation(a,b) {
    let x=0,y=0,xx=0,yy=0,xy=0;
    const n=a.length/4;
    for(let i=1;i<a.length;i+=4){
        x+=a[i];y+=b[i];xx+=a[i]**2;yy+=b[i]**2;xy+=a[i]*b[i];
    }
    const va=xx-x*x/n,vb=yy-y*y/n;
    return Math.min(va,vb)>n*64?(xy-x*y/n)/Math.sqrt(va*vb):0;
}
export class CameraMap {
    constructor(){this.xr=sampleCanvas();this.raw=sampleCanvas();this.turns=null;this.last=-Infinity;this.hits=0;this.misses=0;}
    geometryOf(canvas,video){return [canvas.width,canvas.height,video.videoWidth,video.videoHeight,screen.orientation?.angle??window.orientation??0].join('/');}
    check(canvas,video) {
        if(!video?.videoWidth||!video.videoHeight||!canvas.width||!canvas.height||video.readyState<2){this.turns=null;return;}
        const geometry=this.geometryOf(canvas,video);
        if(geometry!==this.geometry){this.geometry=geometry;this.turns=null;this.hits=0;this.misses=0;this.last=-Infinity;}
        const now=performance.now();
        if(now-this.last<(this.turns===null?180:1200))return;
        this.last=now;
        const scale=76/Math.max(canvas.width,canvas.height),w=Math.max(8,Math.round(canvas.width*scale)),h=Math.max(8,Math.round(canvas.height*scale));
        for(const sample of [this.xr,this.raw])if(sample.canvas.width!==w||sample.canvas.height!==h){sample.canvas.width=w;sample.canvas.height=h;}
        this.xr.ctx.drawImage(canvas,0,0,w,h);
        const ref=this.xr.ctx.getImageData(0,0,w,h).data,scores=[];
        for(let turns=0;turns<4;turns++){
            drawCamera(this.raw.ctx,video,w,h,turns);
            scores.push({turns,score:correlation(ref,this.raw.ctx.getImageData(0,0,w,h).data)});
        }
        scores.sort((a,b)=>b.score-a.score);
        const best=scores[0],strong=best.score>.90&&best.score-scores[1].score>.07;
        if(strong){
            this.hits=best.turns===this.candidate?this.hits+1:1;this.candidate=best.turns;this.misses=0;
            if(this.turns!==best.turns)this.turns=null;
            if(this.hits>=2)this.turns=best.turns;
        } else if(best.score>0&&best.score<.65&&++this.misses>=2){this.turns=null;this.hits=0;}
    }
}
