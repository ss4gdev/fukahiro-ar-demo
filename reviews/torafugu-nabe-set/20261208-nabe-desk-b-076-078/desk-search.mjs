import {layoutSteps} from './wide-layout.mjs';
import {photoPose} from '../20261208-nabe-iphone-grain-anchor-v073/photo-pose.mjs';

// A single faint corner can repeat along wood grain. Its surroundings help
// identify the same corner. A small blur tolerates resampling between views.
export function contextImage({gray,w,h}){
    const data=new Float32Array(w*h);
    for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
        const p=y*w+x;
        data[p]=(gray[p]*4+2*(gray[p-1]+gray[p+1]+gray[p-w]+gray[p+w])+
            gray[p-w-1]+gray[p-w+1]+gray[p+w-1]+gray[p+w+1])/16;
    }
    return {data,w,h};
}
const radius=10;
export function contextPattern(c,x,y){
    if(x<=radius||y<=radius||x>=c.w-radius-1||y>=c.h-radius-1)return null;
    const raw=[];
    for(let j=-radius;j<=radius;j+=2)for(let i=-radius;i<=radius;i+=2)raw.push(c.data[(y+j)*c.w+x+i]);
    const mean=raw.reduce((a,b)=>a+b,0)/raw.length;
    const energy=Math.sqrt(raw.reduce((s,v)=>s+(v-mean)**2,0));
    return energy>1?Float32Array.from(raw,v=>(v-mean)/energy):null;
}
function contextScore(pattern,c,x,y){
    if(x<=radius||y<=radius||x>=c.w-radius-1||y>=c.h-radius-1)return -2;
    let sum=0,sq=0,dot=0,n=0;
    for(let j=-radius;j<=radius;j+=2)for(let i=-radius;i<=radius;i+=2){
        const v=c.data[(y+j)*c.w+x+i];sum+=v;sq+=v*v;dot+=pattern[n++]*v;
    }
    const energy=sq-sum*sum/n;
    return energy>1?dot/Math.sqrt(energy):-2;
}

// A dense scan is only used after the ordinary, predicted-window lookup fails.
// The normalized image patches are packed once for the whole exposure.
function imagePatches(frame) {
    const {gray,w,h}=frame, energies=new Float32Array(w*h);
    const positions=[], packed=new Float32Array(Math.max(0,(w-4)*(h-4))*25);
    let offset=0;
    for(let y=2;y<h-2;y++) for(let x=2;x<w-2;x++){
        let sum=0,squares=0;
        const pos=y*w+x;
        for(let dy=-2;dy<=2;dy++) for(let dx=-2;dx<=2;dx++){
            const val=gray[pos+dy*w+dx];
            sum+=val;squares+=val*val;
        }
        const energy=squares-sum*sum/25;
        if(energy<=40)continue;
        positions.push(pos);energies[pos]=1/Math.sqrt(energy);
        for(let dy=-2;dy<=2;dy++) for(let dx=-2;dx<=2;dx++)packed[offset++]=gray[pos+dy*w+dx]-sum/25;
    }
    return {packed,positions,energies,w,h,context:contextImage(frame)};
}
function searchPoint(anchor,patches,scores,records) {
    const {packed,positions,energies,w,h}=patches,pattern=anchor.pattern;
    let best=-2,bestAt=-1;
    for(let i=0;i<positions.length;i++){
        let dot=0;
        const offset=i*25,pos=positions[i];
        for(let j=0;j<25;j++)dot+=packed[offset+j]*pattern[j];
        const score=dot*energies[pos];
        scores[pos]=score;
        if(score>best){best=score;bestAt=pos;}
    }
    if(anchor.context&&best>.67){
        let winner=-2,winnerAt=-1;
        for(const pos of positions){
            const small=scores[pos];
            if(small<.62){scores[pos]=-2;continue;}
            const large=contextScore(anchor.context,patches.context,pos%w,Math.floor(pos/w));
            const joint=large>=.63?.3*small+.7*large:-2;
            scores[pos]=joint;
            if(joint>winner){winner=joint;winnerAt=pos;}
        }
        best=winner;bestAt=winnerAt;
        if(best<.77)return null;
    }else if(best<.87)return null;
    const peaks=[];
    // Count spatially separated peaks above the same quality and ambiguity
    // floors as the individual matcher. A saturated repeating pattern is omitted.
    const floor=anchor.context ? .77 : .87;
    const eligible=positions.filter(p=>scores[p]>=floor && scores[p]>best-.055).sort((a,b)=>scores[b]-scores[a]);
    for(const at of eligible){
        const x=at%w,y=Math.floor(at/w);
        if(peaks.some(p=>(x-p.x)**2+(y-p.y)**2<=2))continue;
        peaks.push({at,x,y});
        if(peaks.length>4)return null;
    }
    const options=peaks.map(({at,x,y})=>{
        function offset(step){
            const a=scores[at-step],b=scores[at+step],v=scores[at],curve=a+b-2*v;
            return a>-.99&&b>-.99&&a<=v&&b<=v&&curve<-.002?Math.max(-.5,Math.min(.5,(a-b)/(2*curve))):0;
        }
        return {id:anchor.id,X:anchor.X,Y:anchor.Y,sector:anchor.sector,cell:at,
            u:4*(x+(x>2&&x<w-3?offset(1):0))+1,v:4*(y+(y>2&&y<h-3?offset(w):0))+1};
    });
    // Preserve the original ambiguity veto for a point accepted on its own.
    const unique=options.length===1 && positions.every(pos=>scores[pos]<=best-.055 ||
        (pos%w-bestAt%w)**2+(Math.floor(pos/w)-Math.floor(bestAt/w))**2<=2);
    if(options.length)records.push({anchor,options,unique});
    return unique?options[0]:null;
}
export function* searchSteps(job) {
    const patches=imagePatches(job.frame),hits=[],records=[];
    const summary={textured:patches.positions.length,points:0,sectors:0,spanX:0,spanY:0,inliers:0,residualPx:null};
    if(patches.positions.length<10)return {reason:'no-texture',summary};
    const scores=new Float32Array(patches.w*patches.h).fill(-2);
    for(let i=0;i<job.anchors.length;i++){
        const hit=searchPoint(job.anchors[i],patches,scores,records);
        if(hit)hits.push(hit);
        if(i%4===3)yield;
    }
    summary.points=hits.length;
    summary.sectors=new Set(hits.map(r=>r.sector)).size;
    function check(points){
        if(points.length<10)return {reason:'few-unique-points',summary};
        const x=points.map(p=>p.u),y=points.map(p=>p.v);
        summary.points=points.length;summary.sectors=new Set(points.map(p=>p.sector)).size;
        summary.spanX=(Math.max(...x)-Math.min(...x))/job.width;summary.spanY=(Math.max(...y)-Math.min(...y))/job.height;
        if(summary.sectors<3||summary.spanX<=.24||summary.spanY<=.20)return {reason:'narrow-coverage',summary};
        const fit=photoPose(points,job.k,job.width,job.height);
        if(fit){summary.inliers=fit.count;summary.residualPx=fit.medianErrorPx;}
        return {reason:fit&&fit.count>=10?'fit':'geometry',fit,hits:points,summary};
    }
    const single=check(hits);
    if(single.reason==='fit')return single;
    const layout=yield* layoutSteps(records,job);
    summary.layout={...layout.stats,reason:layout.reason,unique:hits.length};
    if(!layout.hits)return single;
    const group=check(layout.hits);
    if(group.hits)group.reason='layout-fit';
    return group;
}
export function search(job) {
    const steps=searchSteps(job);
    let result=steps.next();
    while(!result.done)result=steps.next();
    return result.value;
}
