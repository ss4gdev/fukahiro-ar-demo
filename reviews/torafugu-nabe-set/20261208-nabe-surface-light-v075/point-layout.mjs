import {rotatedPose} from '../20261208-nabe-desk-recovery-v074/local-desk.mjs';

function peaks(p,frame,radius,k){
    const {w,h,gray}=frame,fx=Math.round((p.u-1)/4),fy=Math.round((p.y-1)/4);
    const options=[],f=p.f;
    for(let y=Math.max(2,fy-radius);y<=Math.min(h-3,fy+radius);y++)
        for(let x=Math.max(2,fx-radius);x<=Math.min(w-3,fx+radius);x++){
            let i=0,sum=0,sq=0,dot=0;
            for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){
                const v=gray[(y+dy)*w+x+dx];sum+=v;sq+=v*v;dot+=v*f.pattern[i++];
            }
            const e=sq-sum*sum/25;
            if(e<40)continue;
            const score=dot/Math.sqrt(e*f.energy);
            if(score>=.79)options.push({x,y,score});
        }
    if(!options.length)return [];
    options.sort((a,b)=>b.score-a.score);
    const chosen=[],top=options[0].score;
    for(const v of options){
        if(v.score<top-.13)break;
        if(chosen.some(q=>(v.x-q.x)**2+(v.y-q.y)**2<=2))continue;
        if(chosen.length===4){
            if(v.score>=top-.04)return [];
            break;
        }
        const u=v.x*4+1,y=v.y*4+1;
        chosen.push({...v,u,v:y,nx:(u-k.cx)/k.fx,ny:(k.cy-y)/k.fy});
    }
    if(chosen.length)chosen[0].unique=top>=.84&&(!chosen[1]||top-chosen[1].score>=.055);
    return chosen;
}
// Starting from independently verified landmarks, let even a repeated grain
// propose several locations. The offset must reproject a distributed set of
// different landmarks under one registered camera attitude.
export function solveLayout(landmarks,frame,k,last,q,dt,ref,meters){
    const inverse=q.clone().invert(),records=[];
    for(const p of landmarks){
        const options=peaks(p,frame,dt>90?9:6,k);
        if(!options.length)continue;
        const ray=inverse.transformVector(p.point.clone().sub(last.p));
        for(const h of options){h.bx=ray.x+h.nx*ray.z;h.by=ray.y+h.ny*ray.z;}
        records.push({p,options,ray});
    }
    const seeds=records.filter(r=>r.options[0].unique).sort((a,b)=>b.options[0].score-a.options[0].score);
    if(records.length<10||seeds.length<3||new Set(seeds.map(r=>r.p.sector)).size<2)return null;
    let best=null;const modes=[];
    for(const r of seeds.slice(0,12)){
        const h=r.options[0];
        for(const other of records){
            if(r.p.sector===other.p.sector)continue;
            for(const g of other.options.slice(0,2)){
                const nx=h.nx-g.nx,ny=h.ny-g.ny,spread=nx*nx+ny*ny;
                if(spread<.038)continue;
                const z=(nx*(h.bx-g.bx)+ny*(h.by-g.by))/spread;
                const x=(h.bx+g.bx-(h.nx+g.nx)*z)/2,y=(h.by+g.by-(h.ny+g.ny)*z)/2;
                if(Math.hypot(x,y,z)*meters>=Math.min(.15,.028+.001*dt))continue;
                let cost=0,unique=0,strong=0,sectors=0;
                const hits=[];
                for(const entry of records){
                    const d=z-entry.ray.z;if(d<=0)continue;
                    const u=k.cx+k.fx*(entry.ray.x-x)/d,v=k.cy-k.fy*(entry.ray.y-y)/d;
                    let bestError=6.25,hit=null;
                    for(const option of entry.options){
                        const err=(option.u-u)**2+(option.v-v)**2;
                        if(err<bestError){hit=option;bestError=err;}
                    }
                    if(!hit)continue;
                    const p=entry.p;
                    hits.push({X:p.X,Y:p.Y,sector:p.sector,point:p.point,u:hit.u,v:hit.v});
                    if(hit.unique)unique++;
                    if(hit.score>=.84)strong++;
                    sectors|=1<<p.sector;cost+=bestError;
                }
                if(hits.length<10||unique<3||strong<7||((sectors&1)+((sectors>>1)&1)+((sectors>>2)&1)+((sectors>>3)&1))<3)continue;
                const xs=hits.map(h=>h.u),ys=hits.map(h=>h.v);
                if(Math.max(...xs)-Math.min(...xs)<.24*frame.w*4||Math.max(...ys)-Math.min(...ys)<.2*frame.h*4)continue;
                const score=hits.length-cost/(10*hits.length);
                const mode=modes.find(m=>Math.hypot(x-m.x,y-m.y,z-m.z)*meters<.02);
                if(mode&&mode.score>=score)continue;
                const item=mode||{};
                Object.assign(item,{x,y,z,score,hits});
                if(!mode)modes.push(item);
                if(!best||item.score>best.score)best=item;
            }
        }
    }
    if(!best||modes.some(m=>m!==best&&m.score>best.score-2&&Math.hypot(m.x-best.x,m.y-best.y,m.z-best.z)*meters>=.025))return null;
    const pose=rotatedPose(best.hits,q,last,k);
    if(!pose||pose.count<10||Math.abs(last.q.dot(pose.q))<=.985||
        pose.p.distance(last.p)*meters>=Math.min(.15,.028+.001*dt)||pose.p.clone().sub(ref.origin).dot(ref.normal)<=0)return null;
    return pose;
}
