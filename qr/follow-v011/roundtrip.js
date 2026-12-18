'use strict';
// A prior printed square predicts a small patch in the next camera image.
// Return to the first image and check the round trip. The prior crop is only
// kept in this worker, has a strict time limit and is discarded on a loss.
class PrintMotion {
    clear(){this.last=null;this.step=0;}
    // When dark neighbouring strokes merge with the print, connected
    // components stop being a reliable source of corners. Search the
    // printed data directly near a recent measurement on this frame.
    prediction(prior,at,offset,focal){
        const p=this.last,dt=at-p?.at;
        if(!p?.velocity||!offset||p.focal!==focal||!(dt>0&&dt<=160))return null;
        if(Math.hypot(prior[0]+offset[0]-p.cx,prior[1]+offset[1]-p.cy)>.12*prior[2])return null;
        const [dx,dy]=p.velocity.map(v=>v*dt);
        const distance=Math.hypot(dx,dy);
        if(!(distance>=3&&distance<.56*prior[2]))return null;
        const moved=prior.slice();
        moved[0]+=dx;moved[1]+=dy;
        return moved;
    }
    resume(image,detector,prior,focal,at,stats){
        if(!this.last||at<=this.last.at||at-this.last.at>210||!prior)return null;
        stats.continuitySearches++;
        const [, ,size,depth,roll]=prior;
        const c=Math.cos(roll),s=Math.sin(roll);
        const dx=Math.min(4,Math.max(1,size/64)),dy=Math.min(2,Math.max(.7,depth/32));
        let best=null,peak=.22;
        for(let j=-2;j<=2;j++)for(let i=-4;i<=4;i++){
            const seed=prior.slice();
            seed[0]+=c*i*dx-s*j*dy;seed[1]+=s*i*dx+c*j*dy;
            const {score}=detector.ref.measure(image,detector.quad(seed,focal));
            if(score>peak){peak=score;best=seed;}
        }
        if(!best)return null;
        const fit=detector.optimize(image,best,focal),q=fit.quality;
        if(!(q.score>=.37&&q.contrast>=18&&q.agree>=.65&&q.minRegion>=.56))return null;
        q.stripes=detector.stripes(image,fit);
        if(!detector.balanced(q.stripes)||q.stripes.lines<4||q.stripes.correlation<.48)return null;
        q.track=this.verify(image,fit,at);
        if(!q.track?.pass)return null;
        stats.continuityAccepted++;
        return fit;
    }
    remember(image,corners,at,offset,focal){
        const xs=corners.map(p=>p.x),ys=corners.map(p=>p.y);
        const cx=xs.reduce((a,b)=>a+b)/4+(offset?.[0]||0),cy=ys.reduce((a,b)=>a+b)/4+(offset?.[1]||0);
        const old=this.last,dt=at-old?.at;
        const velocity=offset&&old?.focal===focal&&dt>=15&&dt<=160?[(cx-old.cx)/dt,(cy-old.cy)/dt]:null;
        this.step=this.last&&at-this.last.at<250?Math.hypot(cx-this.last.cx,cy-this.last.cy):0;
        const x=Math.max(0,Math.floor(Math.min(...xs))-6),y=Math.max(0,Math.floor(Math.min(...ys))-6);
        const w=Math.min(image.width,Math.ceil(Math.max(...xs))+6)-x;
        const h=Math.min(image.height,Math.ceil(Math.max(...ys))+6)-y;
        if(w<5||h<5||w*h>300000){this.clear();return;}
        const buf=new Uint8ClampedArray(w*h);
        for(let j=0;j<h;j++)for(let i=0;i<w;i++)buf[j*w+i]=image.data[4*((y+j)*image.width+x+i)+1];
        this.last={at,cx,cy,w,h,buf,focal,velocity,map:PrintedQR.project(corners.map(p=>({x:p.x-x,y:p.y-y}))),stride:1,off:0};
    }
    verify(image,pose,at){
        const previous=this.last;
        if(!previous||at<=previous.at||at-previous.at>210||!previous.map)return null;
        const now={w:image.width,h:image.height,buf:image.data,map:PrintedQR.project(pose.corners),stride:4,off:1};
        if(!now.map)return null;
        const project=(s,u,v)=>{
            const m=s.map,k=1+m[6]*u+m[7]*v;
            return [Math.floor((m[0]+m[1]*u+m[2]*v)/k),Math.floor((m[3]+m[4]*u+m[5]*v)/k)];
        };
        const match=(source,p,target,q)=>{
            if(p[0]<2||p[1]<2||p[0]+2>=source.w||p[1]+2>=source.h)return null;
            let highest=.53,point=null;
            for(let y=q[1]-2;y<=q[1]+2;y++)for(let x=q[0]-2;x<=q[0]+2;x++){
                if(x<2||y<2||x+2>=target.w||y+2>=target.h)continue;
                let xy=0,x2=0,y2=0,a=0,b=0;
                for(let j=-2;j<=2;j++){
                    const src=(p[1]+j)*source.w+p[0],dst=(y+j)*target.w+x;
                    for(let i=-2;i<=2;i++){
                        const u=source.buf[(src+i)*source.stride+source.off],v=target.buf[(dst+i)*target.stride+target.off];
                        a+=u;b+=v;xy+=u*v;x2+=u*u;y2+=v*v;
                    }
                }
                const vx=x2-a*a/25,vy=y2-b*b/25;
                if(vx<4000||vy<4000)continue;
                const corr=(xy-a*b/25)/Math.sqrt(vx*vy)-.008*((x-q[0])**2+(y-q[1])**2);
                if(corr>highest){point=[x,y];highest=corr;}
            }
            return point;
        };
        const halves=[0,0],samples=new Set();
        for(const v of [.24,.42,.58,.76])for(let i=0;i<10;i++){
            const u=.095+.09*i;
            const a=project(previous,u,v),b=project(now,u,v);
            const p=match(previous,a,now,b);
            if(!p)continue;
            const id=p[0]+p[1]*now.w;
            if(samples.has(id))continue;
            const back=match(now,p,previous,a);
            if(back&&Math.hypot(a[0]-back[0],a[1]-back[1])<=1.1){
                samples.add(id);halves[i<5?0:1]++;
            }
        }
        return {points:samples.size,halves,dtMs:at-previous.at,pass:samples.size>=10&&Math.min(...halves)>=3};
    }
}
if(typeof module!=='undefined')module.exports={PrintMotion};
