/* Recover the perspective of the registered print when a single projected row
   covers less than one pixel. Ink blobs only propose locations. No blob, corner
   count or previous pose is sufficient evidence of identity. */
'use strict';
class ShallowPrint {
    constructor(rows){
        this.ref=new PrintedQR(rows);
    }
    count(key,n=1){
        const d=this.diagnostics;
        if(d)d[key]=(d[key]||0)+n;
    }
    // Dark tables can be darker than all the ink in the image. Isolate ink
    // bounded by brighter paper on opposite sides. This mask is for proposals
    // only. Identity and geometric refinement always use the original pixels.
    valleys(image,x0,y0,x1,y1,compact){
        const {width:w,height:h,data}=image;
        if(!this.mask||this.mask.length!==w*h)this.mask=new Uint8Array(w*h);
        const mask=this.mask;
        mask.fill(0);
        const r=Math.max(2,Math.round(Math.min(w,h)/(compact?248:124))),dx=4*r,dy=4*w*r;
        for(let y=y0+r;y<y1-r;y++){
            const end=y*w+x1-r;
            for(let k=y*w+x0+r;k<end;k++){
                const i=k*4+1,v=data[i]+48;
                if((data[i-dx]>=v&&data[i+dx]>=v)||(data[i-dy]>=v&&data[i+dy]>=v))mask[k]=1;
            }
        }
        // A lone pixel beyond the printed edge can triple the apparent
        // thickness. Retain connected samples only in this proposal mask.
        for(let y=y0+r;y<y1-r;y++){
            for(let k=y*w+x0+r;k<y*w+x1-r;k++)
                if(mask[k]&&!mask[k-1]&&!mask[k+1]&&!mask[k-w]&&!mask[k+w])mask[k]=0;
        }
        return mask;
    }
    // Ink inside the sheet must have lighter paper on both sides.
    // Use prefix and suffix maxima per block to query each vertical
    // neighbourhood in constant time. The current pixel cannot satisfy
    // the +60 threshold by itself. Reuse the prefix buffer as the mask.
    paperInk(image,x0,y0,x1,y1,floor) {
        const {data,width:w,height:h}=image;
        if(!this.mask||this.mask.length!==w*h)this.mask=new Uint8Array(w*h);
        if(!this.suffix||this.suffix.length!==w*h)this.suffix=new Uint8Array(w*h);
        const mask=this.mask,back=this.suffix;
        const r=Math.min(24,Math.round(Math.min(w,h)/30)),span=r*w;
        mask.fill(0);
        if(y1-y0<=2*r)return mask;
        for(let row=y0;row<y1;row+=r+1){
            const last=Math.min(y1-1,row+r);
            for(let y=row;y<=last;y++){
                for(let k=y*w+x0;k<y*w+x1;k++){
                    const v=data[4*k+1];
                    mask[k]=y===row?v:Math.max(mask[k-w],v);
                }
            }
            for(let y=last;y>=row;y--){
                for(let k=y*w+x0;k<y*w+x1;k++){
                    const v=data[4*k+1];
                    back[k]=y===last?v:Math.max(back[k+w],v);
                }
            }
        }
        for(let y=y0+r;y<y1-r;y++){
            for(let k=y*w+x0;k<y*w+x1;k++){
                const v=Math.max(floor,data[4*k+1]+60);
                mask[k]=+(Math.max(back[k-span],mask[k])>=v&&Math.max(back[k],mask[k+span])>=v);
            }
        }
        mask.fill(0,y0*w,(y0+r)*w);
        mask.fill(0,(y1-r)*w,y1*w);
        return mask;
    }
    // Group dark strokes with a grid sized to the source image, then fit the
    // long axis of each cluster. Retain real pixels, not grid coordinates.
    regions(image,area,indirect=false){
        const {width:w,height:h,data}=image;
        const x0=area?Math.max(0,Math.floor(area.x0)):0,x1=area?Math.min(w,Math.ceil(area.x1)):w;
        const y0=area?Math.max(0,Math.floor(area.y0)):0,y1=area?Math.min(h,Math.ceil(area.y1)):h;
        const step=Math.max(3,Math.round(Math.min(w,h)/108));
        const cols=Math.ceil((x1-x0)/step),rows=Math.ceil((y1-y0)/step);
        if(cols<2||rows<2)return [];
        const bins=new Uint32Array(256);let n=0;
        for(let y=y0;y<y1;y+=2)for(let x=x0;x<x1;x+=2){bins[data[4*(y*w+x)+1]]++;n++;}
        function at(p){
            let total=0;
            for(let i=0;i<256;i++)if((total+=bins[i])>=n*p)return i;
        }
        const floor=at(.00016),top=at(.98);
        if(!indirect&&top-floor<50){this.count('weakRange');return [];}
        // Reuse the brightness histogram. If only a small part of a
        // dark scene is bright paper, search for narrower valleys.
        let compact=false;
        if(indirect===true&&!area&&top<128){
            let bright=0;
            for(let i=top+24;i<256;i++)bright+=bins[i];
            compact=bright>=n*.00025&&bright<=n*.0025;
            if(compact)this.count('narrowMask');
        }
        let mask=null;
        if(indirect==='paper'){
            // For a small sheet, suppress marks whose neighbours are no
            // brighter than the desk. Larger sheets can span uneven lighting.
            const white=at(.9995)-42;
            mask=this.paperInk(image,x0,y0,x1,y1,at(.975)>=white?0:white);
        }else if(indirect)mask=this.valleys(image,x0,y0,x1,y1,compact);
        const threshold=floor+Math.min(54,(top-floor)*.38);
        const grid=new Uint8Array(cols*rows),q=new Int32Array(grid.length);
        for(let y=y0;y<y1;y++){
            const off=Math.floor((y-y0)/step)*cols;
            for(let x=x0;x<x1;x++)if(mask?mask[y*w+x]:data[4*(y*w+x)+1]<=threshold)grid[off+Math.floor((x-x0)/step)]=1;
        }
        const found=[];
        for(let cell=0;cell<grid.length;cell++){
            if(grid[cell]!==1)continue;
            q[0]=cell;grid[cell]=2;
            let length=1,xmin=w,xmax=0,ymin=h,ymax=0;
            for(let i=0;i<length;i++){
                const x=q[i]%cols,y=(q[i]/cols)|0;
                xmin=Math.min(xmin,x);xmax=Math.max(xmax,x);ymin=Math.min(ymin,y);ymax=Math.max(ymax,y);
                for(let j=Math.max(0,y-3);j<=Math.min(rows-1,y+3);j++)for(let k=Math.max(0,x-3);k<=Math.min(cols-1,x+3);k++){
                    const index=j*cols+k;
                    if(grid[index]===1){grid[index]=2;q[length++]=index;}
                }
            }
            const span=Math.max(xmax-xmin,ymax-ymin)*step;
            if(length<9||span<36||length>Math.max(120,.8*cols*rows))continue;
            let sx=0,sy=0,sxx=0,syy=0,sxy=0,count=0;
            const edge=[];
            for(let i=0;i<length;i++){
                const left=x0+(q[i]%cols)*step,top=y0+((q[i]/cols)|0)*step;
                for(let y=top;y<Math.min(y1,top+step);y++)for(let x=left;x<Math.min(x1,left+step);x++){
                    const p=4*(y*w+x)+1;
                    if(mask?!mask[y*w+x]:data[p]>threshold)continue;
                    sx+=x;sy+=y;sxx+=x*x;syy+=y*y;sxy+=x*y;count++;
                    if(x===x0||y===y0||x===x1-1||y===y1-1||(mask?
                        (!mask[y*w+x-1]||!mask[y*w+x+1]||!mask[(y-1)*w+x]||!mask[(y+1)*w+x]):
                        data[p-4]>threshold||data[p+4]>threshold||
                        data[p-4*w]>threshold||data[p+4*w]>threshold))edge.push(x+.5,y+.5);
                }
            }
            if(count<62||edge.length<24)continue;
            const xx=sxx/count-(sx/count)**2,yy=syy/count-(sy/count)**2,xy=sxy/count-sx*sy/(count*count);
            const len=Math.sqrt(6*(xx+yy+Math.hypot(xx-yy,2*xy)));
            const high=Math.sqrt(Math.max(0,12*(xx+yy)-len*len));
            if(len<44||high<3.2||high>len*.42||count<.13*len*high||count>.87*len*high)continue;
            const roll=.5*Math.atan2(2*xy,xx-yy),co=Math.cos(roll),si=Math.sin(roll);
            const mx=sx/count+.5,my=sy/count+.5;
            let l=Infinity,r=-Infinity,t=Infinity,b=-Infinity;
            for(let j=0;j<edge.length;j+=2){
                const u=(edge[j]-mx)*co+(edge[j+1]-my)*si, v=(edge[j+1]-my)*co-(edge[j]-mx)*si;
                l=Math.min(l,u);r=Math.max(r,u);t=Math.min(t,v);b=Math.max(b,v);
            }
            const cx=(l+r)*.5,cy=(t+b)*.5;
            found.push({x:mx+co*cx-si*cy,y:my+si*cx+co*cy,len,high,roll,span:r-l+1,rise:b-t+1,edge});
        }
        return found.sort((a,b)=>b.len-a.len).slice(0,5);
    }
    // p = image centre, projected side at the centre, transverse height,
    // screen roll, in-plane rotation. All four corners share a depth plane.
    quad(p,focal){
        const [x,y,s,h,roll,turn]=p;
        const c=Math.cos(roll),r=Math.sin(roll),a=Math.cos(turn),b=Math.sin(turn);
        const perspective=Math.sqrt(Math.max(0,s*s-h*h))/focal;
        return [[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5]].map(([i,j])=>{
            const u=a*i+b*j,v=a*j-b*i,d=1+perspective*v;
            return {x:x+(s*c*u-h*r*v)/d,y:y+(s*r*u+h*c*v)/d};
        });
    }
    seeds(region,focal,local){
        const {len,high,roll,span,rise,x,y}=region;
        const out=[];
        for(const flip of [0,Math.PI]){
            const direction=roll+flip,c=Math.cos(direction),r=Math.sin(direction);
            for(let j=-12;j<=12;j++){
                const a=j*Math.PI/48;
                const projected=this.quad([0,0,len,high,0,a],focal);
                const xs=projected.map(p=>p.x),ys=projected.map(p=>p.y);
                const left=Math.min(...xs),right=Math.max(...xs),top=Math.min(...ys),bottom=Math.max(...ys);
                const s=span*len/(right-left),h=rise*high/(bottom-top);
                if(s<len*.78||s>len*1.21||h<high*.64||h>high*1.48)continue;
                const du=-(left+right)*s/(2*len),dv=-(top+bottom)*h/(2*high);
                const cx=x+du*c-dv*r,cy=y+du*r+dv*c;
                const turns=local?[Math.round((local[5]-a)/(Math.PI/2))]:[0,1,2,3];
                for(const n of turns){
                    const turn=a+n*Math.PI/2;
                    if(local&&(Math.cos(turn-local[5])<.82||Math.cos(direction-local[4])<.85))continue;
                    out.push([cx,cy,s,h,direction,turn]);
                    if(!local||Math.abs(s-len)>1.5)out.push([cx,cy,len,high,direction,turn]);
                }
            }
        }
        return out;
    }
    optimize(image,p,focal){
        let best=p,score=this.ref.measure(image,this.quad(p,focal),true).score;
        for(const step of [1,.5,.25,.125]){
            for(const axis of [0,2,5,1,3,4,0,5]){
                const pixels=Math.max(.75,best[2]/95);
                const jump=[pixels,Math.max(.34,best[3]/40),pixels*2,Math.max(.8,best[3]/18),.85/best[2],2.4/best[2]][axis]*step;
                const base=best;
                for(const sign of [1,-1]){
                    const next=base.slice();next[axis]+=jump*sign;
                    const val=this.ref.measure(image,this.quad(next,focal),true).score;
                    if(val>score){best=next;score=val;}
                }
            }
        }
        const corners=this.quad(best,focal),quality=this.ref.measure(image,corners,true);
        return {params:best,corners,quality};
    }
    // At grazing angles several printed rows occupy a single sensor line.
    // Score independent lines with sufficient contrast and exclude shared
    // QR finder/timing cells. This compares the data, not just the outline.
    stripes(image,pose){
        const q=pose.corners,m=PrintedQR.project(q);
        if(!m)return null;
        const [cx,xu,xv,cy,yu,yv,g,h]=m,{width:w,height:height,data}=image;
        const horizontal=Math.abs(Math.cos(pose.params[5]))>=Math.SQRT1_2;
        const sums=new Float64Array(33*6);
        const sectors=new Float64Array(2*33*6);
        for(const cell of this.ref.cells){
            const {u,v,black}=cell;
            const d=1+g*u+h*v,x=(cx+xu*u+xv*v)/d-.5,y=(cy+yu*u+yv*v)/d-.5;
            if(x<0||y<0||x>=w-1||y>=height-1)return null;
            const ix=x|0,iy=y|0,dx=x-ix,dy=y-iy,i=4*(iy*w+ix)+1;
            const value=(data[i]*(1-dx)+data[i+4]*dx)*(1-dy)+(data[i+w*4]*(1-dx)+data[i+w*4+4]*dx)*dy;
            const idx=6*((33*(horizontal?v:u))|0);
            sums[idx+(+black)]+=value;
            sums[idx+2+(+black)]++;
            sums[idx+4]+=value*value;
            const loc=(u<.46?0:1)*33*6+idx;
            sectors[loc+(+black)]+=value;
            sectors[loc+2+(+black)]++;
            sectors[loc+4]+=value*value;
        }
        const lines=[];
        for(let row=0;row<33;row++){
            const i=row*6,white=sums[i+2],black=sums[i+3],n=white+black;
            if(n<12||Math.min(white,black)<3)continue;
            const diff=sums[i]/white-sums[i+1]/black;
            const sigma=Math.sqrt(Math.max(1,sums[i+4]/n-((sums[i]+sums[i+1])/n)**2));
            const corr=diff*Math.sqrt(white*black)/(n*sigma);
            if(diff>21&&corr>.3)lines.push({row,corr,n});
        }
        const depth=pose.params[3],picked=[];
        for(const line of lines.sort((a,b)=>b.corr-a.corr)){
            if(picked.every(v=>Math.abs(v.row-line.row)*depth>20))picked.push(line);
        }
        const count=Math.min(picked.length,Math.max(4,Math.round(depth*.66))),set=picked.slice(0,count);
        const cells=set.reduce((s,t)=>s+t.n,0);
        function halfScore(side,subset){
            let x=0,y=0,n=0,sq=0,ct=0;
            for(const t of subset){
                const i=side*33*6+t.row*6;
                x+=sectors[i];y+=sectors[i+1];n+=sectors[i+2];ct+=sectors[i+3];sq+=sectors[i+4];
            }
            const sum=n+ct;
            return n*ct?(x/n-y/ct)*Math.sqrt(n*ct)/(sum*Math.sqrt(Math.max(1,sq/sum-((x+y)/sum)**2))):0;
        }
        const every=Array.from({length:33},(_,row)=>({row}));
        const response=[halfScore(0,set),halfScore(1,set),halfScore(0,every),halfScore(1,every)];
        return {response,lines:count,cells,correlation:cells?set.reduce((s,t)=>s+t.n*t.corr,0)/cells:0,
            span:count?Math.max(...set.map(t=>t.row))-Math.min(...set.map(t=>t.row)):0};
    }
    balanced(stripes){
        if(!stripes)return false;
        // A closely related URL can preserve one whole half of the printed
        // data. Require independent, comparable evidence on both sides.
        const [a,b,c,d]=stripes.response;
        if(Math.min(c,d)<.78*Math.max(c,d))return false;
        if(Math.min(c,d)<.32&&Math.min(a,b)<.62)return false;
        return true;
    }
    // Project the two in-plane axes of the last *verified* square. Its
    // orientation only seeds the new search, it is never an output pose.
    prior(q){
        if(!q||q.length!==4)return null;
        const [a,b,c,d]=q;
        const u=(b.x-a.x+c.x-d.x)/2,v=(d.x-a.x+c.x-b.x)/2;
        const w=(b.y-a.y+c.y-d.y)/2,z=(d.y-a.y+c.y-b.y)/2;
        let roll=.5*Math.atan2(2*(u*w+v*z),u*u+v*v-w*w-z*z);
        const co=Math.cos(roll),si=Math.sin(roll);
        const length=Math.hypot(co*u+si*w,co*v+si*z),height=(u*z-v*w)/length;
        if(!(length>38&&height>=3&&height<.5*length))return null;
        const center=PrintedQR.project(q);
        if(!center)return null;
        const div=1+.5*(center[6]+center[7]);
        let turn=Math.atan2(co*v+si*z,co*u+si*w);
        if(center[7]*Math.cos(turn)-center[6]*Math.sin(turn)<0){roll+=Math.PI;turn+=Math.PI;}
        return [(center[0]+.5*(center[1]+center[2]))/div,(center[3]+.5*(center[4]+center[5]))/div,
            length,height,roll,turn];
    }
    find(image,focal,local=null,inspect=false,motion=null){
        // Grow the search by measured displacement and uncertainty since
        // the last confirmed frame. The new location still needs pixel proof.
        const reach=local?Math.min(1.24,.42+Math.max(0,(motion?.age??50)-50)/180+
            Math.min(.5,(motion?.step??0)*1.65/local[2])):0;
        const radius=local?(.74+reach)*local[2]:0;
        const box=local?{x0:local[0]-radius,x1:local[0]+radius,y0:local[1]-radius,y1:local[1]+radius}:null;
        this.count('searches');
        if(local)this.count('localSearches');
        let regions=this.regions(image,box);
        let indirect=false;
        if(!regions.length)this.count('noRegion');
        if(this.lowVisibility&&(!regions.length||regions.length===5)){
            this.count('fallback');
            const localized=this.regions(image,box,true);
            if(localized.length){regions=localized;indirect=true;}
        }
        this.count('regions',regions.length);
        const ranked=[];
        const rank=(list)=>{
            for(const region of list){
                const seeds=this.seeds(region,focal,local);
                if(local){
                    // Follow rotation in either direction, including reversals.
                    // Refit displacement and depth against this frame's contrast.
                    if(Math.abs(region.len/local[2]-1)>.36)continue;
                    for(let j=-5;j<=5;j++){
                        const p=local.slice();
                        p[5]+=j*.042;
                        seeds.push(p);
                        // Missing outer modules bias a thin silhouette by several
                        // pixels. Test translations along the visible long axis.
                        const delta=p[2]/49,depth=p[3]*p[2]/(4*focal);
                        const co=Math.cos(p[4]),si=Math.sin(p[4]);
                        const span=p[3]<20?3:1;
                        for(let shift=-span;shift<=span;shift++){
                            const ux=region.x+co*shift*delta-si*depth,uy=region.y+si*shift*delta+co*depth;
                            seeds.push([ux,uy,p[2],p[3],p[4],p[5]]);
                        }
                    }
                }
                this.count('seeds',seeds.length);
                for(const seed of seeds){
                    const value=this.ref.measure(image,this.quad(seed,focal),true);
                    if(value.score>.115&&value.contrast>6)ranked.push({seed,score:value.score});
                }
            }
        };
        rank(regions);
        // A lost print has no usable local pose. If both existing
        // proposal masks are empty, try the paper mask once on this
        // frame's wide search. Never use the mask as identity evidence.
        const zero=this.zeroRegion===true&&!local&&!regions.length;
        if(zero){
            this.count('zeroSearches');
            const retry=this.regions(image,null,'paper');
            this.count('zeroRegions',retry.length);
            rank(retry);
            if(ranked.length){
                indirect=true;
                this.count('zeroRanked');
            }
        }
        // Background features can pass the shape gate without matching any
        // part of the registered print. Try one more proposal mask only when
        // the first pass supplied no initial pose. Identity still comes from
        // the original image and all existing acceptance checks.
        if(this.reacquire===true&&this.lowVisibility&&!ranked.length&&regions.length>0&&regions.length<5&&!indirect){
            this.count('retryWeak');
            const retry=this.regions(image,box,'paper');
            if(retry.length){
                this.count('retryRegions',retry.length);
                rank(retry);
                if(ranked.length){this.count('retryRanked');indirect=true;}
            }
        }
        this.count('ranked',ranked.length);
        ranked.sort((a,b)=>b.score-a.score);
        let best=null;
        for(const row of ranked.slice(0,local?3:5)){
            const result=this.optimize(image,row.seed,focal);
            if(!best||result.quality.score>best.quality.score)best=result;
        }
        if(!best){if(regions.length)this.count('noSeed');return null;}
        // The paper mask can under-estimate the outline by a few pixels.
        // Refine only the leading candidate on the unmodified image.
        if(zero)best=this.optimize(image,best.params,focal);
        const {score,contrast,agree,minRegion}=best.quality;
        this.count('candidates');
        this.count('shortPx',best.params[3]);
        this.count('contrast',contrast);
        const stripes=best.quality.stripes=this.stripes(image,best);
        best.verified=score>=.34&&contrast>=18&&agree>=.63&&minRegion>=.55 ||
            !!stripes&&stripes.lines>=4&&stripes.cells>=75&&stripes.span>=13&&stripes.correlation>=.60&&
            score>=.165&&contrast>=12&&minRegion>=.50;
        if(local){
            const [x,y,w,h,roll,angle]=best.params;
            best.moved=Math.hypot(x-local[0],y-local[1]);
            const tracks=best.moved<reach*w&&Math.abs(w/local[2]-1)<.21&&
                Math.abs(h/local[3]-1)<.52&&Math.cos(roll-local[4])>.98&&Math.cos(angle-local[5])>.96;
            const detail=!!stripes&&stripes.lines>=4&&stripes.cells>=74&&stripes.span>=12&&stripes.correlation>=.46;
            if(!best.verified&&tracks&&detail&&score>=.208&&minRegion>=.51&&contrast>14){
                best.quality.localOnly=true;
                best.verified=true;
            }
            best.verified=best.verified&&tracks;
            best.tracks=tracks;
        }
        if(!best.verified)this.count(local&&!best.tracks?'rejectMotion':'rejectPattern');
        if(!this.balanced(stripes)){if(best.verified)this.count('rejectBalance');best.verified=false;}
        if(zero){
            best.quality.zeroRegion=true;
            if(best.verified)this.count('zeroAccepted');
        }
        if(indirect&&best.verified)this.count('recovered');
        if(indirect)best.quality.localContrast=true;
        if(inspect||best.verified)return best;
        return null;
    }
}
if(typeof module!=='undefined')module.exports={ShallowPrint};
