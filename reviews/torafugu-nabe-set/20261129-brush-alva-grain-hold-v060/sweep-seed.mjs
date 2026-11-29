// Before the first 3D pose, two ends of a short sweep can be farther apart
// than either end from the image that happened to start the camera. Follow
// real image corners to find one turning point. Only Alva can create a pose.
const stride=4;
const radius=2;
const median=values=>values.sort((a,b)=>a-b)[Math.floor(values.length/2)];

function sampleImage(image){
    const w=Math.floor(image.width/stride),h=Math.floor(image.height/stride);
    const gray=new Uint8Array(w*h),pixels=image.data;
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
        const i=((y*stride+1)*image.width+x*stride+1)*4;
        gray[y*w+x]=(pixels[i]+pixels[i+4]+pixels[i+image.width*4]+pixels[i+image.width*4+4])/4;
    }
    return {gray,w,h};
}

function features({gray,w,h}){
    const result=[];
    for(let by=0;by<4;by++)for(let bx=0;bx<4;bx++){
        let best=null,score=0;
        const cx=Math.round(w*(.20+.2*bx)),cy=Math.round(h*(.20+.2*by));
        const rx=Math.max(4,Math.floor(w*.07)),ry=Math.max(4,Math.floor(h*.07));
        for(let y=cy-ry;y<=cy+ry;y+=2)for(let x=cx-rx;x<=cx+rx;x+=2){
            if(x<7||x>w-8||y<7||y>h-8)continue;
            let xx=0,xy=0,yy=0;
            for(let j=-2;j<=2;j++)for(let i=-2;i<=2;i++){
                const at=(y+j)*w+x+i,gx=gray[at+1]-gray[at-1],gy=gray[at+w]-gray[at-w];
                xx+=gx*gx;yy+=gy*gy;xy+=gx*gy;
            }
            const corner=(xx+yy-Math.hypot(xx-yy,2*xy))/2;
            if(corner>Math.max(score,145)){best={x,y,dx:0,dy:0,quadrant:(bx>=2?1:0)+(by>=2?2:0)};score=corner;}
        }
        if(!best)continue;
        const a=[];let sum=0;
        for(let j=-radius;j<=radius;j++)for(let i=-radius;i<=radius;i++){const v=gray[(best.y+j)*w+best.x+i];a.push(v);sum+=v;}
        best.pattern=a.map(v=>v-sum/a.length);
        best.energy=best.pattern.reduce((s,v)=>s+v*v,0);
        if(best.energy>=100)result.push(best);
    }
    return result;
}

function match(feature,{gray,w,h},dx,dy){
    let best=-1,second=-1,at=null;const scores=[];
    for(let oy=-3;oy<=3;oy++)for(let ox=-3;ox<=3;ox++){
        const x=feature.x+dx+ox,y=feature.y+dy+oy;
        if(x<radius||x>=w-radius||y<radius||y>=h-radius)continue;
        let sum=0,energy=0,cross=0,k=0;
        for(let j=-radius;j<=radius;j++)for(let i=-radius;i<=radius;i++){
            const v=gray[(y+j)*w+x+i];sum+=v;energy+=v*v;cross+=v*feature.pattern[k++];
        }
        const variance=energy-sum*sum/k;
        const score=variance>75?cross/Math.sqrt(variance*feature.energy):-1;
        scores.push({score,x,y});
        if(score>best){best=score;at={x,y};}
    }
    if(best<.78||!at)return null;
    for(const item of scores)if(Math.hypot(item.x-at.x,item.y-at.y)>1.5)second=Math.max(second,item.score);
    if(best-second<.055)return null;
    return {dx:at.x-feature.x,dy:at.y-feature.y,feature};
}

export function attachSweepSeed(tracker,stats,began,clock=()=>performance.now()){
    const native=tracker.findCameraPose.bind(tracker);
    let finished=false,points=null,axis=null,peak=0,photo=null,offset={dx:0,dy:0};
    let first=0,peakAt=0,last=0;
    function clear(){points=null;axis=null;peak=0;photo=null;offset={dx:0,dy:0};}
    tracker.findCameraPose=function(image){
        const pose=native(image);
        if(finished)return pose;
        const now=clock();
        if(pose || now-began>8000){finished=true;clear();return pose;}
        if(last && now-last>260)clear();
        last=now;
        const frame=sampleImage(image);
        if(!points){
            points=features(frame);first=now;
            if(points.length<6)clear();
            return pose;
        }
        const matches=points.map(p=>match(p,frame,p.dx||offset.dx,p.dy||offset.dy)).filter(Boolean);
        if(matches.length<6){clear();return pose;}
        const dx=median(matches.map(m=>m.dx)),dy=median(matches.map(m=>m.dy));
        const good=matches.filter(m=>Math.hypot(m.dx-dx,m.dy-dy)<=2.5);
        if(good.length<6 || new Set(good.map(m=>m.feature.quadrant)).size<3){clear();return pose;}
        for(const m of good){m.feature.dx=m.dx;m.feature.dy=m.dy;}
        offset={dx,dy};
        stats.firstWoodMs??=Math.round(now-began);
        stats.maxTrackedCorners=Math.max(good.length,stats.maxTrackedCorners);
        const length=Math.hypot(dx,dy);
        if(!axis && length>=3.5)axis=[dx/length,dy/length];
        if(!axis)return pose;
        const along=dx*axis[0]+dy*axis[1],across=Math.abs(-dx*axis[1]+dy*axis[0]);
        if(along>peak+.45){
            peak=along;peakAt=now;
            // The input preprocessors recycle their pixel buffer on the next frame.
            if(!photo)photo=new Uint8ClampedArray(image.data.length);
            photo.set(image.data);
        }
        if(photo && now-first>=140 && now-peakAt<=380 && peak>=4 && peak-along>=1.35 && across<=Math.max(2.5,peak*.50)){
            finished=true;
            stats.seedTurnMs=Math.round(now-began);stats.seedParallaxPx=Math.round(peak*stride);
            tracker.reset();
            native({data:photo});
            const present=native(image);
            clear();return present;
        }
        if(now-first>1350)clear();
        return pose;
    };
}

