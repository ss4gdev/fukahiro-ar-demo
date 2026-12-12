/* Match the black 33-module square of the registered print. Finder and timing
   cells are omitted from the identity test because other QR codes share them. */
class PrintedQR {
    constructor(rows) {
        this.size=rows.length;
        this.cells=[];
        for(let y=0;y<this.size;y++)for(let x=0;x<this.size;x++) {
            if(x===6||y===6||(x<9&&y<9)||(x>=this.size-8&&y<9)||(x<9&&y>=this.size-8))continue;
            this.cells.push({u:(x+.5)/this.size,v:(y+.5)/this.size,black:rows[y][x]==='1',region:(x>=this.size/2?1:0)+(y>=this.size/2?2:0)});
        }
        this.probes=this.cells.filter((_,i)=>i%5===0);
    }
    static project(q) {
        const [p,a,b,c]=q,dx=a.x-b.x,ex=c.x-b.x,dy=a.y-b.y,ey=c.y-b.y,det=dx*ey-ex*dy;
        if(Math.abs(det)<1)return null;
        const sx=p.x-a.x+b.x-c.x,sy=p.y-a.y+b.y-c.y;
        const g=(sx*ey-ex*sy)/det,h=(dx*sy-sx*dy)/det;
        return [p.x,a.x-p.x+g*a.x,c.x-p.x+h*c.x,p.y,a.y-p.y+g*a.y,c.y-p.y+h*c.y,g,h];
    }
    measure(image,q,full=false) {
        const map=PrintedQR.project(q);
        if(!map)return {score:0};
        const [x0,xu,xv,y0,yu,yv,g,h]=map,{width,height,data}=image;
        const cells=full?this.cells:this.probes, sums=[0,0],counts=[0,0];
        let energy=0;
        const pixels=full?new Float32Array(cells.length):null;
        for(let i=0;i<cells.length;i++) {
            const {u,v,black}=cells[i],w=1+g*u+h*v;
            const x=(x0+xu*u+xv*v)/w-.5,y=(y0+yu*u+yv*v)/w-.5;
            if(!(x>=0&&x<width-1&&y>=0&&y<height-1))return {score:0};
            const ix=Math.floor(x),iy=Math.floor(y),fx=x-ix,fy=y-iy,k=4*(iy*width+ix);
            const top=data[k+1]*(1-fx)+data[k+5]*fx;
            const bot=data[k+4*width+1]*(1-fx)+data[k+4*width+5]*fx;
            const value=top*(1-fy)+bot*fy;
            sums[+black]+=value;counts[+black]++;energy+=value*value;
            if(full)pixels[i]=value;
        }
        const n=cells.length,contrast=sums[0]/counts[0]-sums[1]/counts[1];
        const variance=energy/n-((sums[0]+sums[1])/n)**2;
        const score=contrast*Math.sqrt(counts[0]*counts[1])/(n*Math.sqrt(Math.max(1,variance)));
        if(!full)return {score:contrast>=12?score:0};
        const mid=(sums[0]/counts[0]+sums[1]/counts[1])/2;
        const hits=[0,0,0,0],total=[0,0,0,0];
        for(let i=0;i<n;i++) {
            const c=cells[i];total[c.region]++;
            if((pixels[i]<mid)===c.black)hits[c.region]++;
        }
        return {score,contrast,agree:hits.reduce((a,b)=>a+b,0)/n,minRegion:Math.min(...hits.map((v,i)=>v/total[i])),cells:n};
    }
    refine(image,quad) {
        let best=quad,score=this.measure(image,best).score;
        for(const step of [1,.5,.25]) {
            for(let j=0;j<4;j++) {
                const orig=best,pt=orig[j],prev=orig[(j+3)%4],next=orig[(j+1)%4];
                for(const [u,v] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,-1],[1,-1],[-1,1]]) {
                    const candidate=orig.slice();
                    candidate[j]={x:pt.x+step*((next.x-pt.x)*u+(prev.x-pt.x)*v)/this.size,y:pt.y+step*((next.y-pt.y)*u+(prev.y-pt.y)*v)/this.size};
                    const s=this.measure(image,candidate).score;
                    if(s>score){score=s;best=candidate;}
                }
            }
        }
        const quality=this.measure(image,best,true);
        return quality.score>=.49&&quality.contrast>=24&&quality.agree>=.79&&quality.minRegion>=.72?{corners:best,quality}:null;
    }
    find(image,hint,local) {
        const candidates=[];
        // Local tracking searches only near a recently confirmed paper. Global
        // recovery builds proposals independently, including their orientation.
        if(local&&hint)candidates.push(hint);
        const findOutlines=(quads,initial)=>{
            for(const q of quads)for(let i=0;i<4;i++)initial.push([...q.slice(i),...q.slice(0,i)]);
            return this.identify(image,initial);
        };
        const hit=findOutlines(inkOutlines(image,local?hint:null),candidates);
        if(hit||local)return hit;
        return findOutlines(inkOutlines(image,null,true),[]);
    }
    identify(image,candidates) {
        const ranked=candidates.map(q=>({q,score:this.measure(image,q).score})).filter(e=>e.score>.13).sort((a,b)=>b.score-a.score);
        for(const {q} of ranked.slice(0,3)) {
            const result=this.refine(image,q);
            if(result)return result;
        }
        return null;
    }
}
function cross(a,b,c){return (b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);}
function hullQuad(points) {
    points.sort((a,b)=>a.x-b.x||a.y-b.y);
    function half(list) {
        const h=[];
        for(const p of list) {
            while(h.length>=2&&cross(h[h.length-2],h[h.length-1],p)<=0)h.pop();
            h.push(p);
        }
        h.pop();return h;
    }
    const hull=half(points).concat(half(points.reverse()));
    if(hull.length<4)return null;
    while(hull.length>4) {
        let least=Infinity,cut=0;
        for(let i=0;i<hull.length;i++){
            const area=Math.abs(cross(hull[(i+hull.length-1)%hull.length],hull[i],hull[(i+1)%hull.length]));
            if(area<least){least=area;cut=i;}
        }
        hull.splice(cut,1);
    }
    return hull;
}
function inkOutlines(image,hint,darkInk=false) {
    const {width:w,height:h,data}=image;
    const xs=hint?.map(p=>p.x),ys=hint?.map(p=>p.y);
    const pad=hint?Math.max(14,.30*Math.max(Math.max(...xs)-Math.min(...xs),Math.max(...ys)-Math.min(...ys))):0;
    const x0=hint?Math.max(0,Math.floor(Math.min(...xs)-pad)):0, x1=hint?Math.min(w,Math.ceil(Math.max(...xs)+pad)):w;
    const y0=hint?Math.max(0,Math.floor(Math.min(...ys)-pad)):0, y1=hint?Math.min(h,Math.ceil(Math.max(...ys)+pad)):h;
    if(x1-x0<12||y1-y0<12)return [];
    const histogram=new Uint32Array(256);
    let sum=0,n=0;
    for(let y=y0;y<y1;y+=2)for(let x=x0;x<x1;x+=2){const v=data[4*(y*w+x)+1];histogram[v]++;sum+=v;n++;}
    let threshold=0,best=0,low=0,lowSum=0;
    for(let v=0;v<255;v++){
        low+=histogram[v];lowSum+=v*histogram[v];
        if(!low||low===n)continue;
        const between=(lowSum/low-(sum-lowSum)/(n-low))**2*low*(n-low);
        if(between>best){best=between;threshold=v;}
    }
    if(best<n*n*16)return [];
    // When the broad dark class includes the table, form a second proposal
    // from the darker ink within that class. Identity checks remain identical.
    if(darkInk){
        let floor=0,total=histogram[0];
        while(floor<255&&total<n*.0025)total+=histogram[++floor];
        threshold=Math.min(threshold,Math.round(floor+.35*(threshold-floor)));
    }
    const step=Math.max(3,Math.round(Math.min(w,h)/100)),cols=Math.ceil((x1-x0)/step),rows=Math.ceil((y1-y0)/step);
    const occupied=new Uint8Array(cols*rows),groups=new Int32Array(cols*rows);
    for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++)if(data[4*(y*w+x)+1]<=threshold)
        occupied[Math.floor((y-y0)/step)*cols+Math.floor((x-x0)/step)]=1;
    const outlines=[],queue=new Int32Array(cols*rows);
    let group=0;
    for(let cell=0;cell<occupied.length;cell++){
        if(!occupied[cell]||groups[cell])continue;
        const id=++group;let size=1,minX=cols,minY=rows,maxX=0,maxY=0;queue[0]=cell;groups[cell]=id;
        for(let at=0;at<size;at++){
            const pos=queue[at],x=pos%cols,y=Math.floor(pos/cols);
            minX=Math.min(x,minX);maxX=Math.max(x,maxX);minY=Math.min(y,minY);maxY=Math.max(y,maxY);
            for(let yy=Math.max(0,y-2);yy<=Math.min(rows-1,y+2);yy++)for(let xx=Math.max(0,x-2);xx<=Math.min(cols-1,x+2);xx++){
                const next=yy*cols+xx;
                if(occupied[next]&&!groups[next]){groups[next]=id;queue[size++]=next;}
            }
        }
        if(size<12||Math.min(maxX-minX,maxY-minY)*step<9)continue;
        const boundary=[];
        for(let y=y0+minY*step;y<Math.min(y1,y0+(maxY+1)*step);y++){
            const row=Math.floor((y-y0)/step)*cols;let left=Infinity,right=-1;
            for(let x=x0+minX*step;x<Math.min(x1,x0+(maxX+1)*step);x++){
                if(groups[row+Math.floor((x-x0)/step)]!==id||data[4*(y*w+x)+1]>threshold)continue;
                left=Math.min(left,x);right=x;
            }
            if(right>=0)boundary.push({x:left+.5,y:y+.5},{x:right+.5,y:y+.5});
        }
        if(boundary.length>=8){const q=hullQuad(boundary);if(q)outlines.push(q);}
    }
    return outlines;
}
if(typeof module!=='undefined')module.exports={PrintedQR,inkOutlines};
