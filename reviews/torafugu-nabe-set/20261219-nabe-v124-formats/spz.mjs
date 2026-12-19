// Decode this study's verified NGSP v4 file into v124's PlayCanvas 2.24.2.
// SplatTransform 3.13.1 baked the PLY coordinates and packed with UNSPECIFIED.
// Keep the stored axes, orientation and SH frame. No RUB conversion or PLY file.
import {decompress} from './fzstd.mjs';

const count = 99793;
const strides = [9, 1, 3, 3, 4, 45];

function streams(data) {
    const view = new DataView(data);
    const u32 = i => view.getUint32(i, true);
    if (data.byteLength < 128 || u32(0) !== 0x5053474e || u32(4) !== 4 ||
        u32(8) !== count || view.getUint8(12) !== 3 || view.getUint8(13) !== 12 ||
        view.getUint8(14) !== 0 || view.getUint8(15) !== strides.length || u32(16) !== 32) {
        throw Error('SPZ v4 の点数・SH・格納形式が一致しません。');
    }
    let offset = 32 + strides.length * 16;
    const parts = strides.map((stride, i) => {
        const toc = 32 + 16 * i;
        const length = u32(toc);
        const expected = stride * count;
        if (!length || u32(toc + 4) || u32(toc + 8) !== expected || u32(toc + 12) ||
            offset + length > data.byteLength || u32(offset) !== 0xfd2fb528) {
            throw Error('SPZ の属性テーブルが不正です。');
        }
        const part = decompress(new Uint8Array(data, offset, length));
        if (part.byteLength !== expected) throw Error('SPZ の展開後の長さが一致しません。');
        offset += length;
        return part;
    });
    if (offset !== data.byteLength) throw Error('SPZ の末尾が一致しません。');
    return parts;
}

function unpack(pc, data) {
    const [xyz, alpha, dc, scales, rot, sh] = streams(data);
    const points = new pc.GSplatData([{name:'vertex', count, properties:[]}]);
    const column = name => {
        const values = new Float32Array(count);
        points.addProp(name, values);
        return values;
    };
    // Signed 24-bit Q12 positions, log scales and SH DC. PlayCanvas accepts
    // linear alpha directly, including exactly transparent and opaque values.
    const opacity = column('opacity_linear');
    for (let i = 0; i < count; ++i) opacity[i] = alpha[i] / 255;
    for (let axis = 0; axis < 3; ++axis) {
        const pos = column('xyz'[axis]);
        const scale = column('scale_' + axis);
        const color = column('f_dc_' + axis);
        for (let i = 0, j = axis; i < count; ++i, j += 3) {
            const p = 3 * j;
            const signed = (xyz[p] << 8 | xyz[p + 1] << 16 | xyz[p + 2] << 24) >> 8;
            pos[i] = signed / 4096;
            scale[i] = scales[j] / 16 - 10;
            color[i] = (dc[j] / 255 - 0.5) / 0.15;
        }
    }

    // SPZ stores the three smallest quaternion components, in XYZW order.
    // PlayCanvas stores W in rot_0 and XYZ in rot_1..3.
    const q = [1, 2, 3, 0].map(k => column('rot_' + k));
    const words = new DataView(rot.buffer, rot.byteOffset, rot.byteLength);
    for (let i = 0; i < count; ++i) {
        const word = words.getUint32(4 * i, true);
        const omitted = word >>> 30;
        let remaining = 1;
        let shift = 0;
        for (let k = 3; k >= 0; --k) {
            if (k === omitted) continue;
            const bits = word >>> shift;
            const value = (bits & 512 ? -1 : 1) * (bits & 511) * Math.SQRT1_2 / 511;
            q[k][i] = value;
            remaining -= value * value;
            shift += 10;
        }
        q[omitted][i] = Math.sqrt(Math.max(0, remaining));
    }
    // Each SPZ coefficient is RGB-interleaved. PlayCanvas groups by channel.
    for (let k = 0; k < 15; ++k) {
        const r = column('f_rest_' + k);
        const g = column('f_rest_' + (k + 15));
        const b = column('f_rest_' + (k + 30));
        for (let i = 0, j = k * 3; i < count; ++i, j += 45) {
            r[i] = (sh[j] - 128) / 128;
            g[i] = (sh[j + 1] - 128) / 128;
            b[i] = (sh[j + 2] - 128) / 128;
        }
    }
    return points;
}

export async function decode(pc, app, data, signal) {
    signal.throwIfAborted();
    const splats = unpack(pc, data);
    if (splats.numSplats !== count || splats.shBands !== 3) throw Error('SPZ の復元に失敗しました。');
    const asset = new pc.Asset('color-color-18dec-spz-v4', 'gsplat');
    asset.resource = new pc.GSplatResource(app.graphicsDevice, splats);
    asset.loaded = true;
    try {
        app.assets.add(asset);
        return asset;
    } catch (error) {
        if (app.assets.get(asset.id) === asset) app.assets.remove(asset);
        asset.unload();
        throw error;
    }
}
