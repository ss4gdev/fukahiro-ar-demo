importScripts('./vendor/jsQR.js');
self.onmessage=({data})=>{
    const {pixels,width,height}=data;
    try{
        const decoded=jsQR(new Uint8ClampedArray(pixels),width,height,{inversionAttempts:'dontInvert'});
        self.postMessage(decoded ? {value:decoded.data,corners:['topLeftCorner','topRightCorner','bottomRightCorner','bottomLeftCorner'].map(key=>decoded.location[key])} : null);
    }catch{self.postMessage(null);}
};
