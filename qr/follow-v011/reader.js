/* One worker per trial. Require current-image evidence of the target URL
   or the registered print. Old paper outlines can only seed a new search. */
importScripts('../compare-v003/vendor/zxing.js','../shallow-v006/print-match.js','./shallow.js','./roundtrip.js');
let wanted,print,grazing;
const flow=new PrintMotion();
const options={formats:['QRCode'],tryHarder:true,maxNumberOfSymbols:4};
const order=p=>[p.topLeft,p.topRight,p.bottomRight,p.bottomLeft].map(({x,y})=>({x,y}));
async function read(image,source,map=p=>p) {
    const results=await ZXingWASM.readBarcodes(image,options);
    const hit=results.find(r=>r.text===wanted);
    if(hit)return {source,corners:order(hit.position).map(map)};
    return {source,reason:results.length?'other-url':'no-qr'};
}
// Project a normalized patch back into the observed frame. Extend past all
// four edges so the returned paper may be translated or slightly rotated.
function rectified(image,q) {
    if(!q || q.length!==4)return null;
    const [p,a,b,c]=q, dx=a.x-b.x,ex=c.x-b.x,dy=a.y-b.y,ey=c.y-b.y;
    const det=dx*ey-ex*dy;
    if(Math.abs(det)<1)return null;
    const sx=p.x-a.x+b.x-c.x,sy=p.y-a.y+b.y-c.y;
    const g=(sx*ey-ex*sy)/det,h=(dx*sy-sx*dy)/det;
    const ax=a.x-p.x+g*a.x,ay=a.y-p.y+g*a.y,bx=c.x-p.x+h*c.x,by=c.y-p.y+h*c.y;
    const size=272, span=1.8, step=span/size;
    const map=(x,y)=>{
        const u=(x-size/2)*step+.5,v=(y-size/2)*step+.5,d=1+g*u+h*v;
        return {x:(p.x+ax*u+bx*v)/d,y:(p.y+ay*u+by*v)/d};
    };
    const patch=new ImageData(size,size),src=image.data,out=patch.data;
    for(let y=0;y<size;y++) {
        const v=(y+.5-size/2)*step+.5;
        for(let x=0;x<size;x++) {
            const u=(x+.5-size/2)*step+.5,d=1+g*u+h*v;
            const ix=Math.floor((p.x+ax*u+bx*v)/d),iy=Math.floor((p.y+ay*u+by*v)/d);
            const pos=4*(y*size+x);
            const val=ix>=0 && iy>=0 && ix<image.width && iy<image.height?src[4*(iy*image.width+ix)]:255;
            out[pos]=out[pos+1]=out[pos+2]=val;out[pos+3]=255;
        }
    }
    return {image:patch,map:pt=>map(pt.x,pt.y)};
}
function foreshortened(q) {
    if(!q)return false;
    let twiceArea=0,longestSquared=0;
    for(let i=0;i<4;i++){
        const a=q[i],b=q[(i+1)%4];
        twiceArea+=a.x*b.y-a.y*b.x;
        longestSquared=Math.max(longestSquared,(a.x-b.x)**2+(a.y-b.y)**2);
    }
    return longestSquared>0&&Math.abs(twiceArea)<1.25*longestSquared;
}
function matchPrint(image,data,searched) {
    if(data.variant!=='B'&&data.local&&data.localQuad){
        searched.push('local');
        const hit=print.find(image,data.localQuad,true);
        if(hit&&grazing.balanced(grazing.stripes(image,{...hit,params:[0,0,0,33,0,0]})))return {...hit,source:'pattern-local'};
    }
    if(data.variant!=='A'){
        searched.push('global');
        const hit=print.find(image,null,false);
        if(hit&&grazing.balanced(grazing.stripes(image,{...hit,params:[0,0,0,33,0,0]})))return {...hit,source:'pattern-global'};
    }
    return null;
}
function innerContrast(image,q) {
    const map=q&&PrintedQR.project(q);
    if(!map)return null;
    const [x0,xu,xv,y0,yu,yv,g,h]=map,levels=[];
    for(let j=0;j<10;j++)for(let i=0;i<10;i++){
        const u=(i+.5)/10,v=(j+.5)/10,d=1+g*u+h*v;
        const x=Math.floor((x0+xu*u+xv*v)/d),y=Math.floor((y0+yu*u+yv*v)/d);
        if(x<0||x>=image.width||y<0||y>=image.height)return null;
        levels.push(image.data[4*(y*image.width+x)+1]);
    }
    levels.sort((a,b)=>a-b);
    return levels[90]-levels[9];
}
self.onmessage=async ({data})=>{
    try {
        if(data.type==='init') {
            wanted=data.url;
            const [config]=await Promise.all([
                fetch('../compare-v003/marker.json').then(r=>{if(!r.ok)throw Error('印刷原稿を読み込めません。');return r.json();}),
                ZXingWASM.prepareZXingModule({overrides:{locateFile:file=>new URL('../compare-v003/vendor/'+file,self.location.href).href},fireImmediately:true})
            ]);
            print=new PrintedQR(config.bits);grazing=new ShallowPrint(config.bits);
            let workerTiming=null;
            try{
                workerTiming={origin:performance.timeOrigin,requests:performance.getEntriesByType('resource').map(e=>({
                    name:new URL(e.name).pathname,scope:'qr-worker',initiator:e.initiatorType,atMs:e.startTime,endMs:e.responseEnd,
                    transfer:e.transferSize??null,encoded:e.encodedBodySize??null,decoded:e.decodedBodySize??null,delivery:e.deliveryType||null
                }))};
            }catch{}
            postMessage({type:'ready',workerTiming});return;
        }
        const image=new ImageData(new Uint8ClampedArray(data.pixels),data.width,data.height);
        const attempts=[],searched=[];
        const started=performance.now();
        const diagnostics=grazing.diagnostics={
            reads:1,searches:0,localSearches:0,regions:0,seeds:0,ranked:0,candidates:0,
            shortPx:0,contrast:0,weakRange:0,noRegion:0,noSeed:0,rejectPattern:0,
            rejectMotion:0,rejectBalance:0,rejectFlow:0,fallback:0,recovered:0,accepted:0,
            continuitySearches:0,continuityAccepted:0,motionSearches:0,motionAccepted:0
        };
        grazing.lowVisibility=data.lowVisibility===true;
        grazing.reacquire=data.reacquire===true;
        grazing.zeroRegion=data.zeroRegion===true;
        grazing.motionSeed=data.motionSeed===true;
        const origin=grazing.motionSeed?data.offset:null;
        const remember=corners=>flow.remember(image,corners,data.at,origin,data.focal);
        const finish=result=>{
            if(origin&&result.corners&&result.source.startsWith('pattern-'))remember(result.corners);
            diagnostics.workerMs=performance.now()-started;
            postMessage({...result,diagnostics});
        };
        // Both searches require fresh printed data. Full QR decoding and
        // the original v007 search remain the fallback on normal views.
        if(!data.local||data.resetFlow)flow.clear();
        const prior=data.local&&data.motion?grazing.prior(data.localQuad):null;
        if(data.searchPrint&&(prior||data.shallow)){
            const begin=performance.now();
            let fit=null,source='perspective-global';
            if(prior){
                searched.push('tracked-print');
                const travel={age:flow.last?data.at-flow.last.at:50,step:flow.step};
                fit=grazing.find(image,data.focal,prior,true,travel);
                if(fit){
                    const q=fit.quality;
                    const track=q.track=flow.verify(image,fit,data.at);
                    if(fit.moved>.4*prior[2]&&!track?.pass)fit=null;
                    else if(!fit.verified){
                        const [,,left,right]=q.stripes?.response||[];
                        // A previously identified print may move before every
                        // one of its rows can be resolved again. Require a
                        // matching pattern plus independent patch tracks.
                        if(!fit.tracks||!track?.pass||left<.81*right||left<.16||right<.145||
                            q.score<.18||q.contrast<12||q.minRegion<.49||!q.stripes||q.stripes.correlation<.39)fit=null;
                        else {
                            q.flowAssisted=true;
                            q.localOnly=q.score<.21||q.stripes.lines<4||track.points<14;
                        }
                    }
                    if(!fit)diagnostics.rejectFlow++;
                }
                if(fit)source='perspective-track';
            }
            if(!fit&&data.shallow){
                searched.push('thin-print');
                fit=grazing.find(image,data.focal);
            }
            if(fit) {
                if(data.motion)remember(fit.corners);
                fit.quality.searchMs=performance.now()-begin;
                fit.quality.projectedDepthPx=fit.params[3];
                diagnostics.accepted++;
                finish({corners:fit.corners,quality:fit.quality,source,searched,attempts,printFirst:true});
                return;
            }
        }
        // A narrow print has less than one sensor pixel per module in
        // depth. Refit it only on an already verified print, or once URL
        // decoding and the original cover test have both ruled out a veto.
        function resume(decoded){
            if(!data.continuity||!data.checkCover||!prior||prior[3]>=33)return false;
            const begin=performance.now();
            const projected=origin&&flow.prediction(prior,data.at,origin,data.focal);
            if(projected)diagnostics.motionSearches++;
            let fit=projected&&flow.resume(image,grazing,projected,data.focal,data.at,diagnostics);
            if(fit)diagnostics.motionAccepted++;
            else fit=flow.resume(image,grazing,prior,data.focal,data.at,diagnostics);
            // A reversal may land on the opposite side of the same search
            // window. Never apply an extrapolation without a new print fit.
            if(!fit&&projected){
                const reverse=prior.slice();
                reverse[0]+=prior[0]-projected[0];
                reverse[1]+=prior[1]-projected[1];
                diagnostics.motionSearches++;
                fit=flow.resume(image,grazing,reverse,data.focal,data.at,diagnostics);
                if(fit)diagnostics.motionAccepted++;
            }
            if(!fit)return false;
            remember(fit.corners);
            fit.quality.searchMs=performance.now()-begin;
            fit.quality.projectedDepthPx=fit.params[3];
            diagnostics.accepted++;
            searched.push('direct-print');
            finish({corners:fit.corners,quality:fit.quality,source:'perspective-resume',searched,attempts:decoded,printFirst});
            return true;
        }
        const printFirst=data.searchPrint&&foreshortened(data.localQuad);
        if(printFirst){
            const hit=matchPrint(image,data,searched);
            if(hit){if(!resume([]))finish({...hit,searched,attempts:[],printFirst});return;}
        }
        if(data.quad){
            const warped=rectified(image,data.quad);
            if(warped)attempts.push(await read(warped.image,'rectified-qr',warped.map));
        }
        if(!attempts.some(row=>row.corners))attempts.push(await read(image,'full-qr'));
        const result=attempts.find(r=>r.corners)||attempts.find(r=>r.reason==='other-url')||attempts[0]||{source:'rectified-qr',reason:'no-search-outline'};
        const decoded=attempts.map(r=>[r.source,r.reason||'target-url']);
        if(!printFirst && result.reason==='no-qr' && data.searchPrint) {
            const hit=matchPrint(image,data,searched);
            if(hit){finish({...hit,searched,attempts:decoded,printFirst});return;}
        }
        const paperContrast=result.reason==='no-qr'&&data.checkCover?innerContrast(image,data.localQuad):null;
        if(result.reason==='other-url'||(paperContrast!==null&&paperContrast<18))flow.clear();
        else if(result.reason==='no-qr'&&data.searchPrint&&Number.isFinite(paperContrast)&&resume(decoded))return;
        finish({...result,searched,attempts:decoded,printFirst,paperContrast});
    } catch(e) {postMessage({type:'error',message:String(e?.message||e)});}
};
