// Follow the same distributed grain patches through three real exposures.
// The depth of the plane is unknown; the relative camera poses predict where
// each patch would appear at a particular depth. All depths are in map units.
import {wideTableReference as originalReference} from '../20261129-brush-alva-repeat-v056/table-texture.mjs';
export {createTableFrame} from '../20261129-brush-alva-repeat-v056/table-texture.mjs';
import {needsReference as v061Needs} from '../20261129-brush-alva-grain-hold-v060/grain-plane.mjs';
import {TableWitness as OriginalWitness} from '../20261130-brush-alva-motion-v061/table-witness.mjs';
import {axialSeed as previousSeed,refineTableDepth as previousRefine} from '../20261130-brush-alva-motion-v061/multiview-depth.mjs';

const pictures=new WeakMap(), checked=new WeakMap();

export function wideTableReference(image,k,camera) {
    const ref=originalReference(image,k,camera);
    if(ref.groups.length>=10)pictures.set(ref,image);
    return ref;
}
export function needsReference(refs,camera,k,depth,now) {
    if(v061Needs(refs,camera,k,depth,now))return true;
    const last=refs.at(-1);
    if(!last?.raw || refs.length>=5 || now-last.time<80)return false;
    const m=camera.getWorldTransform().clone().invert().mul(last.raw.world).data;
    return Math.hypot(m[12],m[13],m[14])>1e-7;
}

function selectViews(refs,camera,now,k) {
    const eligible=refs.filter(ref=>pictures.has(ref.raw) && now-ref.time>=60 && now-ref.time<=950);
    if(eligible.length<2)return null;
    const world=camera.getWorldTransform();
    let best=null;
    for(let i=0;i<eligible.length-1;i++) {
        const anchor=eligible[i], inv=anchor.raw.world.clone().invert();
        const current=inv.clone().mul(world).data;
        if(current[10]<.975)continue;
        const distance=m=>Math.hypot(k.fx*m[12],k.fy*m[13],.26*k.fx*m[14]);
        const length=distance(current);
        if(length<1e-6)continue;
        for(const middle of eligible.slice(i+1)) {
            if(middle.time-anchor.time<65)continue;
            const mid=inv.clone().mul(middle.raw.world).data;
            if(mid[10]<.975)continue;
            const separation=Math.hypot(k.fx*(current[12]-mid[12]),k.fy*(current[13]-mid[13]),.26*k.fx*(current[14]-mid[14]));
            const shorter=Math.min(length,distance(mid),separation);
            if(shorter<length*.24)continue;
            const rank=shorter*Math.min(16,anchor.raw.groups.length);
            if(!best||rank>best.rank)best={anchor,middle,inv,rank,length};
        }
    }
    return best;
}

function rankedPatches(ref) {
    // Select interior and outer features, with representation on all sides.
    const sectors=new Map();
    for(const g of ref.groups) {
        const inner=Math.max(Math.abs(g.x),Math.abs(g.y))<=1;
        const key=(inner?'i':'o')+(g.x>=0?1:0)+(g.y>=0?1:0);
        const group=sectors.get(key)||[];
        group.push(g);sectors.set(key,group);
    }
    const groups=[];
    for(const sector of sectors.values())groups.push(...sector.sort((a,b)=>b.e-a.e).slice(0,2));
    return groups;
}

function projection(anchor,world,groups,k,normal) {
    const transform=world.clone().invert().mul(anchor.world).data;
    const [tx,ty,tz]=transform.subarray(12,15);
    return groups.map(group=>({
        group, taps:group.taps.map(([x,y,weight])=>{
            const nx=normal.x*x+normal.y*y-normal.z;
            if(nx>=-.04)return null;
            const factor=-normal.z/nx;
            const ax=factor*(transform[0]*x+transform[4]*y-transform[8]);
            const ay=factor*(transform[1]*x+transform[5]*y-transform[9]);
            const az=factor*(transform[2]*x+transform[6]*y-transform[10]);
            return {ax,ay,az,tx,ty,tz,weight};
        })
    }));
}

function correlation(patch,image,k,inverseDepth) {
    const {gray,width,height}=image;
    let sum=0,sq=0,cross=0;
    for(const ray of patch.taps) {
        if(!ray)return -1;
        const z=-(ray.az+ray.tz*inverseDepth);
        if(z<=0)return -1;
        const u=k.cx+k.fx*(ray.ax+ray.tx*inverseDepth)/z, v=k.cy-k.fy*(ray.ay+ray.ty*inverseDepth)/z;
        if(!(u>=0 && v>=0 && u<width-1 && v<height-1))return -1;
        const col=Math.floor(u),row=Math.floor(v),dx=u-col,dy=v-row,p=row*width+col;
        const value=(1-dy)*((1-dx)*gray[p]+dx*gray[p+1])+dy*((1-dx)*gray[p+width]+dx*gray[p+width+1]);
        sum+=value;sq+=value*value;cross+=value*ray.weight;
    }
    const variance=sq-sum*sum/patch.taps.length;
    return variance>65?cross/Math.sqrt(variance*patch.group.e):-1;
}

function matchPair(refPair,img,k,camera,up) {
    const {anchor,middle,inv,length}=refPair;
    const normal=inv.transformVector(up);
    if(normal.z<.22)return null;
    const groups=rankedPatches(anchor.raw);
    const middleImage=pictures.get(middle.raw);
    const mid=projection(anchor.raw,middle.raw.world,groups,k,normal);
    const cur=projection(anchor.raw,camera.getWorldTransform(),groups,k,normal);
    function evaluate(disparity) {
        const invDepth=disparity/length;
        let matches=0,leftScore=0,rightScore=0,sides=0,interior=0,outer=0;
        for(let i=0;i<groups.length;i++) {
            const a=correlation(mid[i],middleImage,k,invDepth);
            const b=correlation(cur[i],img,k,invDepth);
            leftScore+=Math.max(0,a-.5);rightScore+=Math.max(0,b-.5);
            if(Math.min(a,b)<.81)continue;
            const {x,y}=groups[i];
            matches++;
            if(x<0)sides|=1;if(x>0)sides|=2;if(y<0)sides|=4;if(y>0)sides|=8;
            if(Math.max(Math.abs(x),Math.abs(y))<=1)interior++;else outer++;
        }
        return {disparity,matches,left:leftScore/groups.length,right:rightScore/groups.length,
            supported:sides===15 && interior>=2 && outer>=3 && matches>=Math.max(7,Math.ceil(groups.length*.60)),
            score:Math.min(leftScore,rightScore)/groups.length};
    }
    const samples=[];
    for(let d=5;d<=53;d+=2)samples.push(evaluate(d));
    const top=samples.reduce((a,b)=>a.score>=b.score?a:b);
    if(top.score<.25 || top.disparity<9 || top.disparity>49)return null;
    for(let d=-1.5;d<=1.5;d+=.25)if(d!==0)samples.push(evaluate(top.disparity+d));
    const best=samples.reduce((a,b)=>a.score>=b.score?a:b);
    if(!best.supported || samples.some(s=>Math.abs(s.disparity-best.disparity)>3 && s.score>best.score-.050))return null;
    const left=samples.reduce((a,b)=>a.left>=b.left?a:b),right=samples.reduce((a,b)=>a.right>=b.right?a:b);
    if(Math.abs(left.disparity/right.disparity-1)>.035)return null;
    const depth=length/best.disparity;
    const anchorPoint=anchor.raw.world.getTranslation().sub(anchor.raw.world.getZ().mulScalar(depth));
    const forward=camera.forward,denom=forward.dot(up);
    if(denom>=-.18)return null;
    const currentDepth=anchorPoint.sub(camera.getPosition()).dot(up)/denom;
    if(!(currentDepth>0 && Number.isFinite(currentDepth)))return null;
    const midTranslation=inv.clone().mul(middle.raw.world).data;
    const midParallax=Math.hypot(k.fx*midTranslation[12],k.fy*midTranslation[13],.26*k.fx*midTranslation[14])/depth;
    if(midParallax<5)return null;
    return {point:camera.getPosition().clone().add(forward.clone().mulScalar(currentDepth)),up:up.clone(),
        depth:currentDepth,visual:true,multiview:true,referenceCount:2,parallaxPx:[best.disparity,midParallax],
        score:best.score,threeFrameGrain:true,commonPatches:best.matches};
}

function sameGrainPlane(refs,gray,k,camera,vertical,now) {
    if(checked.has(gray))return checked.get(gray);
    const pair=vertical && selectViews(refs,camera,now,k);
    const result=pair?matchPair(pair,gray,k,camera,vertical):null;
    checked.set(gray,result);
    return result;
}

export function axialSeed(refs,gray,k,camera,vertical,now) {
    return sameGrainPlane(refs,gray,k,camera,vertical,now) || previousSeed(refs,gray,k,camera,vertical,now);
}
export function refineTableDepth(refs,gray,k,camera,vertical,prior,now) {
    if(prior?.threeFrameGrain)return prior;
    const confirmed=previousRefine(refs,gray,k,camera,vertical,prior,now);
    return confirmed||sameGrainPlane(refs,gray,k,camera,vertical,now);
}
export class TableWitness extends OriginalWitness {
    set(root,hit,refs,gray,k,camera,now) {
        super.set(root,hit,refs,gray,k,camera,now);
        if(hit.threeFrameGrain) {
            this.stats.threeFrameGrainFits=(this.stats.threeFrameGrainFits||0)+1;
            this.stats.lastCommonPatches=hit.commonPatches;
        }
    }
}
