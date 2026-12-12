/* One worker per trial. Every successful search must decode the printed URL
   in the current camera image, including searches using the old paper outline. */
importScripts('../compare-v003/vendor/zxing.js');
let wanted;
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
self.onmessage=async ({data})=>{
    try {
        if(data.type==='init') {
            wanted=data.url;
            await ZXingWASM.prepareZXingModule({overrides:{locateFile:file=>new URL('../compare-v003/vendor/'+file,self.location.href).href},fireImmediately:true});
            postMessage({type:'ready'});return;
        }
        const image=new ImageData(new Uint8ClampedArray(data.pixels),data.width,data.height);
        const attempts=[];
        if(data.variant!=='A' && data.quad){
            const warped=rectified(image,data.quad);
            if(warped)attempts.push(await read(warped.image,'rectified-qr',warped.map));
        }
        if(!attempts.some(row=>row.corners) && data.variant!=='B')attempts.push(await read(image,'full-qr'));
        const result=attempts.find(r=>r.corners)||attempts.find(r=>r.reason==='other-url')||attempts[0]||{source:'rectified-qr',reason:'no-search-outline'};
        postMessage({...result,attempts:attempts.map(r=>[r.source,r.reason||'target-url'])});
    } catch(e) {postMessage({type:'error',message:String(e?.message||e)});}
};
