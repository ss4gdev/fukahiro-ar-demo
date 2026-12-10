// Marker axes are +X right, +Y up the printed QR. The camera looks down -Z.
const plateRadius = 0.125;
const rim = [[-plateRadius, 0], [plateRadius, 0], [0, plateRadius], [0, -plateRadius]];
const circle = Array.from({length: 32}, (_, i) => {
    const angle = i * Math.PI / 16;
    return [plateRadius * Math.cos(angle), plateRadius * Math.sin(angle)];
});

// Same cover crop and intrinsics as v001 scene.setProjection, in CSS pixels.
export function displayProjection(params, viewport, fallback, width, height) {
    if (!(width > 0 && height > 0)) return null;
    let fx, fy, cx, cy, w, h;
    if (params && [params.fx, params.fy, params.width, params.height].every(v => Number.isFinite(v) && v > 0)) {
        ({fx, fy, cx, cy, width: w, height: h} = params);
    } else if (fallback?.length === 16 && viewport?.width > 0 && viewport.height > 0) {
        w = viewport.width; h = viewport.height;
        fx = fallback[0] * w / 2; fy = fallback[5] * h / 2;
        cx = (1 - fallback[8]) * w / 2; cy = (1 + fallback[9]) * h / 2;
    } else return null;
    if (![fx, fy, cx, cy].every(Number.isFinite)) return null;
    const cover = Math.max(width / w, height / h);
    const vw = viewport?.width > 0 ? viewport.width : w * cover;
    const vh = viewport?.height > 0 ? viewport.height : h * cover;
    return {width, height, fx: fx * vw / w, fy: fy * vh / h,
        cx: (width - vw) / 2 + cx * vw / w, cy: (height - vh) / 2 + cy * vh / h};
}

export function projectedPlate(pose, k) {
    const [x, y, z, w] = pose.rotation;
    const [tx, ty, tz] = pose.position;
    const axisX = [1 - 2 * (y*y + z*z), 2 * (x*y + w*z), 2 * (x*z - w*y)];
    const axisY = [2 * (x*y - w*z), 1 - 2 * (x*x + z*z), 2 * (y*z + w*x)];
    function project([a, b]) {
        const depth = -(tz + a*axisX[2] + b*axisY[2]);
        if (depth <= 0.003) return null;
        return [k.cx + k.fx * (tx + a*axisX[0] + b*axisY[0]) / depth,
            k.cy - k.fy * (ty + a*axisX[1] + b*axisY[1]) / depth];
    }
    return {points: [[0, 0], ...rim].map(project), outline: circle.map(project)};
}

// Project the plate landmarks using only the observed 2D quadrilateral.
// This is a QR-derived reference, including extrapolation outside the printed square.
export function qrReference(corners, sideMeters) {
    const [[x0,y0],[x1,y1],[x2,y2],[x3,y3]] = corners;
    const a=x1-x2, b=x3-x2, c=x0-x1+x2-x3, d=y1-y2, e=y3-y2, f=y0-y1+y2-y3;
    const determinant=a*e-b*d;
    if (Math.abs(determinant)<0.000001) return null;
    const g=(c*e-b*f)/determinant, h=(a*f-c*d)/determinant;
    return [[0,0], ...rim].map(([x,y]) => {
        const u=0.5+x/sideMeters, v=0.5-y/sideMeters, scale=1+g*u+h*v;
        if (scale <= 0.000001) return null;
        return [(x0+(x1-x0+g*x1)*u+(x3-x0+h*x3)*v)/scale,
            (y0+(y1-y0+g*y1)*u+(y3-y0+h*y3)*v)/scale];
    });
}

export function angleDegrees(a, b) {
    const dot = Math.abs(a.reduce((sum, value, i) => sum + value * b[i], 0));
    return 2 * Math.acos(Math.min(1, dot)) * 180 / Math.PI;
}
