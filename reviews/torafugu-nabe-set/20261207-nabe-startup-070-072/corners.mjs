// Before the first 3D pose, two ends of a short sweep can be farther apart
// than either end from the image that happened to start the camera. Follow
// real image corners to find one turning point. Only Alva can create a pose.
const stride=4;
const radius=2;
const median=values=>values.sort((a,b)=>a-b)[Math.floor(values.length/2)];

const bestSide=(x,extent)=>x>=extent*.5;
function sampleImage(image){
    const w=Math.floor(image.width/stride),h=Math.floor(image.height/stride);
    const gray=new Uint8Array(w*h),pixels=image.data;
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
        const i=((y*stride+1)*image.width+x*stride+1)*4;
        gray[y*w+x]=(pixels[i]+pixels[i+4]+pixels[i+image.width*4]+pixels[i+image.width*4+4])/4;
    }
    return {gray,w,h};
}

function features({gray,w,h},dense=false){
    const result=[];
    for(let by=0;by<(dense?5:4);by++)for(let bx=0;bx<(dense?5:4);bx++){
        let best=null,score=0;
        const cx=Math.round(w*(.17+(dense?.16:.21)*bx)),cy=Math.round(h*(.17+(dense?.16:.21)*by));
        const rx=Math.max(4,Math.floor(w*.07)),ry=Math.max(4,Math.floor(h*.07));
        for(let y=cy-ry;y<=cy+ry;y+=2)for(let x=cx-rx;x<=cx+rx;x+=2){
            if(x<7||x>w-8||y<7||y>h-8)continue;
            let xx=0,xy=0,yy=0;
            for(let j=-2;j<=2;j++)for(let i=-2;i<=2;i++){
                const at=(y+j)*w+x+i,gx=gray[at+1]-gray[at-1],gy=gray[at+w]-gray[at-w];
                xx+=gx*gx;yy+=gy*gy;xy+=gx*gy;
            }
            const corner=(xx+yy-Math.hypot(xx-yy,2*xy))/2;
            if(corner>Math.max(score,dense?33:58)){best={x,y,dx:0,dy:0,quadrant:(bestSide(x,w)?1:0)+(bestSide(y,h)?2:0)};score=corner;}
        }
        if(!best)continue;
        const a=[];let sum=0;
        for(let j=-radius;j<=radius;j++)for(let i=-radius;i<=radius;i++){const v=gray[(best.y+j)*w+best.x+i];a.push(v);sum+=v;}
        best.pattern=a.map(v=>v-sum/a.length);
        best.energy=best.pattern.reduce((s,v)=>s+v*v,0);
        if(best.energy>=(dense?40:65))result.push(best);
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
        const score=variance>35?cross/Math.sqrt(variance*feature.energy):-1;
        scores.push({score,x,y});
        if(score>best){best=score;at={x,y};}
    }
    if(best<.78||!at)return null;
    for(const item of scores)if(Math.hypot(item.x-at.x,item.y-at.y)>1.5)second=Math.max(second,item.score);
    if(best-second<.055)return null;
    // Refine the correlation peak without moving the stored template.
    const idx=at.y*w+at.x,grid=new Map(scores.map(p=>[p.y*w+p.x,p.score]));
    function offset(step){const a=grid.get(idx-step),b=grid.get(idx+step),curve=a+b-2*best;
        return Number.isFinite(curve)&&curve<-.002?Math.max(-.5,Math.min(.5,(a-b)/(2*curve))):0;}
    return {dx:at.x-feature.x+offset(1),dy:at.y-feature.y+offset(w),feature};
}

export {sampleImage,features,match};
