/* Classic worker: load only the selected detector. Pixel coordinates refer to the full, unmirrored sample. */
let mode, target, bits, cvLib, detector;
let previous=null, previousPoints=[], quad=null, lastDecoded=-Infinity;
function orderFromZXing(p) {return [p.topLeft,p.topRight,p.bottomRight,p.bottomLeft].map(({x,y})=>({x,y}));}
async function initialize(data) {
    mode=data.method; target=data.url; bits=data.bits;
    if (mode==='zxing') {
        importScripts('./vendor/zxing.js');
        await ZXingWASM.prepareZXingModule({overrides:{locateFile:path=>new URL('./vendor/'+path,self.location.href).href},fireImmediately:true});
        return {name:'zxing-wasm',version:ZXingWASM.ZXING_WASM_VERSION,api:'readBarcodes'};
    }
    importScripts('./vendor/opencv.js');
    if (self.cv.Mat) cvLib=self.cv;
    else await new Promise((resolve,reject)=>self.cv.then(lib=>{cvLib=lib;resolve();},reject));
    const required=['QRCodeDetectorAruco','calcOpticalFlowPyrLK','goodFeaturesToTrack','findHomography','matFromImageData','cvtColor'];
    const apis=Object.fromEntries(required.map(k=>[k,typeof cvLib[k]==='function']));
    if (Object.values(apis).includes(false)) throw Error('OpenCV.jsに必要なAPIがありません。'+JSON.stringify(apis));
    detector=new cvLib.QRCodeDetectorAruco();
    if (typeof detector.detectAndDecode!=='function') throw Error('OpenCVのQR復号を使用できません。');
    return {name:'OpenCV.js',version:'4.12.0-release.1',detector:'QRCodeDetectorAruco.detectAndDecode',apis};
}
function reset() {
    previous?.delete(); previous=null; previousPoints=[]; quad=null;
}
function pointsAt(mat) {
    const list=[];
    for (let i=0;i<mat.data32F.length;i+=2) list.push({x:mat.data32F[i],y:mat.data32F[i+1]});
    return list;
}
function modelMap(q) {
    const [p,a,b,c]=q, dx=a.x-b.x, ex=c.x-b.x, dy=a.y-b.y, ey=c.y-b.y;
    const den=dx*ey-ex*dy, sx=p.x-a.x+b.x-c.x, sy=p.y-a.y+b.y-c.y;
    if (Math.abs(den)<1e-5) return null;
    const g=(sx*ey-ex*sy)/den, h=(dx*sy-sx*dy)/den;
    return (u,v)=>{
        const w=1+g*u+h*v;
        return {x:(p.x+(a.x-p.x+g*a.x)*u+(c.x-p.x+h*c.x)*v)/w,
            y:(p.y+(a.y-p.y+g*a.y)*u+(c.y-p.y+h*c.y)*v)/w};
    };
}
// Check the printed pattern between full decodes. Finder squares alone can match a different QR.
function patternError(gray,q) {
    const map=modelMap(q);
    if (!map) return 1;
    let black=0,white=0,nb=0,nw=0;
    const samples=[];
    for (let r=0;r<bits.length;r+=2) for (let c=0;c<bits.length;c+=2) {
        const {x,y}=map((c+.5)/bits.length,(r+.5)/bits.length), ix=Math.floor(x),iy=Math.floor(y);
        if (ix<0||ix>=gray.cols||iy<0||iy>=gray.rows) return 1;
        const value=gray.data[iy*gray.cols+ix], dark=bits[r][c]==='1';
        samples.push([value,dark]);
        if (dark) {black+=value; nb++;} else {white+=value; nw++;}
    }
    if (white/nw-black/nb<32) return 1;
    const threshold=(white/nw+black/nb)/2;
    return samples.filter(([value,dark])=>(value<threshold)!==dark).length/samples.length;
}
function features(gray,q) {
    const cv=cvLib, mask=cv.Mat.zeros(gray.rows,gray.cols,cv.CV_8UC1), pts=new cv.Mat();
    const corners=cv.matFromArray(4,1,cv.CV_32SC2,q.flatMap(p=>[Math.round(p.x),Math.round(p.y)]));
    const polygons=new cv.MatVector();
    try {
        polygons.push_back(corners);cv.fillPoly(mask,polygons,new cv.Scalar(255));
        cv.goodFeaturesToTrack(gray,pts,100,.012,4,mask,3,false,.04);
        return pointsAt(pts);
    } finally {polygons.delete();corners.delete();pts.delete();mask.delete();}
}
function track(gray) {
    const cv=cvLib, owned=[];
    const own=m=>{owned.push(m);return m;};
    try {
        const a=own(cv.matFromArray(previousPoints.length,1,cv.CV_32FC2,previousPoints.flatMap(p=>[p.x,p.y])));
        const b=own(new cv.Mat()),back=own(new cv.Mat()),ok1=own(new cv.Mat()),ok2=own(new cv.Mat()),err=own(new cv.Mat());
        cv.calcOpticalFlowPyrLK(previous,gray,a,b,ok1,err);
        cv.calcOpticalFlowPyrLK(gray,previous,b,back,ok2,err);
        const src=[],dst=[];
        for (let i=0;i<previousPoints.length;i++) {
            const k=2*i;
            if (ok1.data[i]&&ok2.data[i]&&Math.hypot(a.data32F[k]-back.data32F[k],a.data32F[k+1]-back.data32F[k+1])<1.2) {
                src.push(a.data32F[k],a.data32F[k+1]);dst.push(b.data32F[k],b.data32F[k+1]);
            }
        }
        if (src.length<16) return {reason:'too-few-bidirectional-points',validPoints:src.length/2};
        const from=own(cv.matFromArray(src.length/2,1,cv.CV_32FC2,src)),to=own(cv.matFromArray(dst.length/2,1,cv.CV_32FC2,dst));
        const inliers=own(new cv.Mat()), H=own(cv.findHomography(from,to,cv.RANSAC,2.4,inliers));
        if (H.empty()) return {reason:'homography-failed'};
        const h=H.data64F;
        const nextQuad=quad.map(({x,y})=>({x:(h[0]*x+h[1]*y+h[2])/(h[6]*x+h[7]*y+h[8]),y:(h[3]*x+h[4]*y+h[5])/(h[6]*x+h[7]*y+h[8])}));
        const tracked=[];
        for (let i=0;i<inliers.rows*inliers.cols;i++) if (inliers.data[i]) tracked.push({x:dst[2*i],y:dst[2*i+1]});
        const w=list=>Math.max(...list)-Math.min(...list);
        const spread=['x','y'].every(k=>w(tracked.map(p=>p[k]))>.35*w(nextQuad.map(p=>p[k])));
        if (tracked.length<8||tracked.length<src.length*.30||!spread||!nextQuad.every(p=>Number.isFinite(p.x)&&Number.isFinite(p.y))) return {reason:'poor-inlier-coverage',inliers:tracked.length};
        const mismatch=patternError(gray,nextQuad);
        if (mismatch>.19) return {reason:'target-appearance-lost',mismatch};
        return {corners:nextQuad,points:tracked,inliers:tracked.length,mismatch,source:'lk-forward-backward'};
    } finally {for (const mat of owned) mat.delete();}
}
function openCVFrame(image,t) {
    const cv=cvLib, rgba=cv.matFromImageData(image), gray=new cv.Mat();
    try {
        cv.cvtColor(rgba,gray,cv.COLOR_RGBA2GRAY);
        const flow=previous && previous.rows===gray.rows && previous.cols===gray.cols && previousPoints.length>=8 ? track(gray):null;
        let accepted=flow?.corners?flow:null;
        if (!accepted || t-lastDecoded>=500) {
            const points=new cv.Mat();
            try {
                const decoded=detector.detectAndDecode(gray,points);
                if (decoded && decoded!==target) {reset();return {reason:'other-url',lost:true,source:'aruco-full-frame'};}
                if (decoded===target) {
                    const raw=pointsAt(points);
                    if (raw.length===4) {
                        const choices=raw.map((_,i)=>raw.slice(i).concat(raw.slice(0,i)));
                        const ranked=choices.map(q=>({q,score:patternError(gray,q)})).sort((a,b)=>a.score-b.score);
                        if (ranked[0].score<.24) {
                            const corners=ranked[0].q;
                            accepted={corners,points:features(gray,corners),mismatch:ranked[0].score,source:'aruco-full-frame'};
                            lastDecoded=t;
                        }
                    }
                }
            } finally {points.delete();}
        }
        if (!accepted) {reset();return {reason:flow?.reason||'no-qr',lost:true,source:'aruco-full-frame',validPoints:flow?.validPoints};}
        previous?.delete();previous=gray.clone();previousPoints=accepted.points;quad=accepted.corners;
        return {source:accepted.source,corners:quad,inliers:accepted.inliers,trackedPoints:previousPoints.length,mismatch:accepted.mismatch,
            reacquireReason:flow?.reason ?? null};
    } finally {rgba.delete();gray.delete();}
}
self.onmessage=async ({data})=>{
    try {
        if (data.type==='init') {postMessage({type:'ready',engine:await initialize(data)});return;}
        const image=new ImageData(new Uint8ClampedArray(data.pixels),data.width,data.height);
        if (mode==='opencv') {postMessage(openCVFrame(image,data.t));return;}
        const rows=await ZXingWASM.readBarcodes(image,{formats:['QRCode'],tryHarder:true,maxNumberOfSymbols:4});
        const match=rows.find(r=>r.text===target);
        postMessage(match?{source:'readBarcodes',corners:orderFromZXing(match.position)}:
            {source:'readBarcodes',reason:rows.length?'other-url':'no-qr',lost:rows.length>0});
    } catch (error) {postMessage({type:'error',message:String(error?.message||error)});}
};
