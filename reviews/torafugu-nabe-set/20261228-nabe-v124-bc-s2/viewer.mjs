// review:/reviews/torafugu-nabe-set/20261121-brush-alva-blippar-v007/model.mjs
import * as pc from "../20261117-splatfacto-camera-color-v001/playcanvas.mjs";
var previous = "../20261121-brush-quick-placement-v001/";
function createScene(canvas2) {
  const app = new pc.Application(canvas2, { graphicsDeviceOptions: { alpha: true, antialias: false, premultipliedAlpha: true, preserveDrawingBuffer: true } });
  app.scene.gsplat.useTonemap = false;
  app.scene.gsplat.useFog = false;
  app.scene.gsplat.colorUpdateAngle = 0.1;
  app.scene.exposure = 1;
  const camera = new pc.Entity("Camera");
  camera.addComponent("camera", { clearColor: new pc.Color(0, 0, 0, 0), nearClip: 0.01, farClip: 1e3, gammaCorrection: pc.GAMMA_SRGB, toneMapping: pc.TONEMAP_NONE });
  app.root.addChild(camera);
  const stage = new pc.Entity("Table");
  app.root.addChild(stage);
  const dish = new pc.Entity("Brush");
  stage.addChild(dish);
  dish.enabled = false;
  const resize = () => {
    const box = canvas2.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 1.5);
    if (box.width && box.height) app.setCanvasResolution(pc.RESOLUTION_FIXED, Math.round(box.width * dpr), Math.round(box.height * dpr));
  };
  const observer = new ResizeObserver(resize);
  observer.observe(canvas2);
  resize();
  app.start();
  let alive = true;
  async function load(onMetadata) {
    const resp = await fetch(previous + "model-config.json");
    if (!resp.ok) throw Error("鍋の設定を取得できません。");
    const config = await resp.json();
    if (!alive) return;
    onMetadata?.(config);
    const asset = new pc.Asset("Brush 8.81 MB", "gsplat", { url: previous + config.file });
    app.assets.add(asset);
    await new Promise((ok, no) => {
      asset.once("load", ok);
      asset.once("error", no);
      app.assets.load(asset);
    });
    if (!alive) return;
    if (asset.resource.numSplats !== 143653 || (asset.resource.shBands ?? asset.resource.gsplatData?.shBands) !== 3) throw Error("鍋のデータが選定版と一致しません。");
    dish.addComponent("gsplat", { asset, unified: false });
    const m = new pc.Mat4();
    m.data.set(config.rotationColumnMajor);
    dish.setLocalRotation(new pc.Quat().setFromMat4(m));
    dish.setLocalScale(config.scale, config.scale, config.scale);
    dish.setLocalPosition(...config.translation);
    return config;
  }
  return { app, camera, stage, dish, load, dispose() {
    alive = false;
    observer.disconnect();
    app.destroy();
  } };
}

// review:/reviews/torafugu-nabe-set/20261121-brush-alva-metric-v011/trial-model.mjs
var referenceMode = new URLSearchParams(location.search).get("asset") === "reference";
function createScene2(canvas2) {
  const scene2 = createScene(canvas2);
  if (referenceMode) {
    scene2.load = async () => {
      const { dish } = scene2;
      dish.addComponent("render", { type: "cylinder" });
      dish.setLocalScale(0.250592466102044, 8e-3, 0.250592466102044);
      dish.setLocalPosition(0, 4e-3, 0);
      return { rimYawOffsetDegrees: 0 };
    };
  }
  return scene2;
}

// review:/reviews/torafugu-nabe-set/20261207-nabe-startup-070-072/asset.mjs
import * as pc2 from "../20261117-splatfacto-camera-color-v001/playcanvas.mjs";
var configURL = new URL("../20261207-nabe-colmap-18dec-compare-v064/model.json", new URL("../20261207-nabe-startup-070-072/asset.mjs", import.meta.url).href);
var packageURL = new URL("../20261207-nabe-colmap-18dec-compare-v064/nabe-color-color-18dec.compressed.ply", new URL("../20261207-nabe-startup-070-072/asset.mjs", import.meta.url).href);
var sourceHash = "b71245ab113f990b14effc9d569e983d2861bc9ac207e2a89d55a5c46337ecd9";
var bytes = 6117242;
async function loadDish(app, _variant, signal) {
  const start = performance.now();
  const response = await fetch(packageURL, { signal, cache: new URLSearchParams(location.search).get("load") === "cold" ? "reload" : "default" });
  if (!response.ok) throw Error("鍋のPLYを取得できませんでした。");
  const data = await response.arrayBuffer();
  const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", data));
  const hash = Array.from(digest, (b) => b.toString(16).padStart(2, "0")).join("");
  if (data.byteLength !== bytes || hash !== sourceHash) throw Error("指定した鍋のPLYと一致しません。");
  signal?.throwIfAborted();
  const asset = new pc2.Asset("color-color-18dec", "gsplat", { url: packageURL.href, contents: new Response(data, { headers: { "Content-Length": String(bytes) } }) });
  app.assets.add(asset);
  try {
    await new Promise((resolve, reject) => {
      const cleanup = () => {
        asset.off("load", loaded);
        asset.off("error", failed);
        signal?.removeEventListener("abort", abort);
      };
      const loaded = () => {
        cleanup();
        resolve();
      };
      const failed = (e) => {
        cleanup();
        reject(Error(String(e)));
      };
      const abort = () => {
        cleanup();
        reject(new DOMException("読み込みを終了しました。", "AbortError"));
      };
      asset.once("load", loaded);
      asset.once("error", failed);
      signal?.addEventListener("abort", abort, { once: true });
      if (signal?.aborted) abort();
      else app.assets.load(asset);
    });
    signal?.throwIfAborted();
    const resource = asset.resource;
    if (resource.numSplats !== 99793 || (resource.shBands ?? resource.gsplatData?.shBands) !== 3) throw Error("PLYの点数またはSHバンドが一致しません。");
    return { asset, timing: { variant: "color-color-18dec", packageBytes: bytes, originalBytes: bytes, verifiedSha256: hash, modelReadyMs: Math.round(performance.now() - start) } };
  } catch (error) {
    if (app.assets?.get(asset.id) === asset) {
      app.assets.remove(asset);
      asset.unload();
    }
    throw error;
  }
}

// review:/reviews/torafugu-nabe-set/20261211-nabe-desk-b-086-088/delivery.mjs
import * as pc3 from "../20261117-splatfacto-camera-color-v001/playcanvas.mjs";
var bytes2 = 6117242;
var queued;
async function fetchAndVerify(signal, began) {
  const start = performance.now();
  const requestMs = Math.round(start - began);
  const checked = async (url, cache) => {
    const response = await fetch(url, { signal, cache });
    if (!response.ok) throw Error("鍋データを取得できませんでした。");
    return response;
  };
  const cold = new URL(location.href).searchParams.get("load") === "cold";
  const [config, data] = await Promise.all([
    checked(configURL, "default").then((r) => r.json()),
    checked(packageURL, cold ? "reload" : "default").then((r) => r.arrayBuffer())
  ]);
  const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", data));
  const hash = Array.from(digest, (b) => b.toString(16).padStart(2, "0")).join("");
  if (config.sourceSHA256 !== sourceHash || hash !== sourceHash || data.byteLength !== bytes2)
    throw Error("鍋の寸法設定とPLYを照合できませんでした。");
  signal.throwIfAborted();
  return { data, hash, config, start, requestMs, verifiedMs: Math.round(performance.now() - began) };
}
function beginDelivery(signal, began) {
  const job = { signal, promise: fetchAndVerify(signal, began) };
  queued = job;
  job.promise.catch(() => {
  });
  signal.addEventListener("abort", () => {
    if (queued === job) queued = null;
  }, { once: true });
}
function takeDelivery(signal) {
  const job = queued;
  queued = null;
  return job && !job.signal.aborted ? job.promise : fetchAndVerify(signal, performance.now());
}
async function loadDish2(app, signal, { data, hash, start, requestMs, verifiedMs }) {
  signal.throwIfAborted();
  const asset = new pc3.Asset("color-color-18dec", "gsplat", { url: packageURL.href, contents: new Response(data, { headers: { "Content-Length": String(bytes2) } }) });
  app.assets.add(asset);
  try {
    await new Promise((resolve, reject) => {
      const cleanup = () => {
        asset.off("load", loaded);
        asset.off("error", failed);
        signal?.removeEventListener("abort", abort);
      };
      const loaded = () => {
        cleanup();
        resolve();
      };
      const failed = (e) => {
        cleanup();
        reject(Error(String(e)));
      };
      const abort = () => {
        cleanup();
        reject(new DOMException("読み込みを終了しました。", "AbortError"));
      };
      asset.once("load", loaded);
      asset.once("error", failed);
      signal?.addEventListener("abort", abort, { once: true });
      if (signal?.aborted) abort();
      else app.assets.load(asset);
    });
    signal?.throwIfAborted();
    const resource = asset.resource;
    if (resource.numSplats !== 99793 || (resource.shBands ?? resource.gsplatData?.shBands) !== 3) throw Error("PLYの点数またはSHバンドが一致しません。");
    return { asset, timing: { variant: "color-color-18dec", packageBytes: bytes2, originalBytes: bytes2, verifiedSha256: hash, modelReadyMs: Math.round(performance.now() - start), requestMs, bytesVerifiedMs: verifiedMs } };
  } catch (error) {
    if (app.assets?.get(asset.id) === asset) {
      app.assets.remove(asset);
      asset.unload();
    }
    throw error;
  }
}

// review:/reviews/torafugu-nabe-set/20261219-nabe-v124-formats/formats.mjs
var study = "nabe-v124-formats-20261219-r2-d";
const restorePackedPly = (()=>{
const sourceLength=6117242, sourceHash="b71245ab113f990b14effc9d569e983d2861bc9ac207e2a89d55a5c46337ecd9";
const magic=[70,75,80,76,89,1,0,0], headerEnd=1797;
const sections=[{"name":"chunk","count":390,"stride":72,"start":1789},{"name":"vertex","count":99793,"stride":16,"start":29869},{"name":"sh","count":99793,"stride":45,"start":1626557}];
function checkActive(signal) {
    if (signal?.aborted) throw new DOMException('読み込みを中断しました。', 'AbortError');
}

async function restoreModel(body, signal, metrics={}) {
    if(typeof DecompressionStream!=="function")throw Error("この環境ではgzipを展開できません。Safariで開いてください。");
    const began=performance.now();
    const reader = body.pipeThrough(new DecompressionStream('gzip')).getReader();
    const output = new Uint8Array(sourceLength);
    let prefix = 0, part = 0, column = 0, row = 0;
    try {
        for (;;) {
            checkActive(signal);
            const chunk = await reader.read();
            if (chunk.done) break;
            const bytes = chunk.value;
            let pos = 0;
            while (pos < bytes.length && prefix < magic.length) {
                if (bytes[pos++] !== magic[prefix++]) throw Error('鍋データの形式を確認できません。');
            }
            if (prefix < headerEnd && pos < bytes.length) {
                const n = Math.min(headerEnd - prefix, bytes.length - pos);
                output.set(bytes.subarray(pos, pos + n), prefix - magic.length);
                prefix += n;
                pos += n;
            }
            while (pos < bytes.length) {
                if (part === sections.length) throw Error('鍋データの長さが合いません。');
                const s = sections[part];
                const n = Math.min(bytes.length - pos, s.count - row);
                const limit = pos + n;
                let target = s.start + row * s.stride + column;
                // R−G arrives first, then G, then B−G. Restore in place as
                // the columns arrive without buffering another complete PLY.
                if (part === 2 && column >= 15 && column < 30) {
                    while (pos < limit) {
                        const green = bytes[pos++];
                        output[target] = green;
                        output[target - 15] += green;
                        target += s.stride;
                    }
                } else if (part === 2 && column >= 30) {
                    while (pos < limit) {
                        output[target] = bytes[pos++] + output[target - 15];
                        target += s.stride;
                    }
                } else {
                    while (pos < limit) {
                        output[target] = bytes[pos++];
                        target += s.stride;
                    }
                }
                row += n;
                if (row === s.count) {
                    row = 0;
                    if (++column === s.stride) { column = 0; part++; }
                }
            }
        }
        if (part !== sections.length) throw Error('鍋データの読み込みが途中で止まりました。');
    } catch (error) {
        try { await reader.cancel(error); } catch { /* Fetch may already be aborted. */ }
        throw error;
    } finally {
        reader.releaseLock();
    }
    checkActive(signal);
    const unpacked=performance.now();
    metrics.restoreMs=Math.round((unpacked-began)*10)/10;
    const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', output));
    const hex = Array.from(hash, byte => byte.toString(16).padStart(2, '0')).join('');
    if (hex !== sourceHash) throw Error('復元した鍋データが元版と一致しません。もう一度読み込んでください。');
    checkActive(signal);
    metrics.restoredSha256=hex;
    metrics.restoredBytes=output.length;
    metrics.restoredVerifyMs=Math.round((performance.now()-unpacked)*10)/10;
    metrics.restoreAndVerifyMs=Math.round((performance.now()-began)*10)/10;
    return output;
}


return restoreModel;
})();
var models = {
  "d": {"ext":"d","letter":"D","file":"nabe-sh3.bin","bytes":3207529,"sha256":"51ccd6193b91af85e04cd01e6f02a0903578799619b1f8351d20cda1e5c5075d","points":99793,"sh":3,"label":"PLY＋属性別可逆圧縮"},
  "ply": {
    "letter": "A",
    "label": "圧縮PLY",
    "bytes": 6117242,
    "sha256": "b71245ab113f990b14effc9d569e983d2861bc9ac207e2a89d55a5c46337ecd9"
  },
  "spz": {
    "letter": "B",
    "label": "SPZ v4",
    "bytes": 2540387,
    "sha256": "ebc7895162a42d69de4da284b4d639d856a9c0f049b1ce4f01cf634590249183"
  },
  "sog": {
    "letter": "C",
    "label": "SOG v3",
    "bytes": 2844418,
    "sha256": "e0ce9eab45a53390352f7e8b87db57381bace441b61904629129bfc16073c6d3"
  }
};
var format = document.body.dataset.format ?? new URL(location.href).searchParams.get("format");
if (!Object.prototype.hasOwnProperty.call(models, format)) throw Error("形式を選んでください。");
var spec = models[format];
var packageURL2 = format === "d" ? new URL("./nabe-sh3.bin", import.meta.url) : format === "ply" ? packageURL : new URL("./model." + format, new URL("../20261219-nabe-v124-formats/formats.mjs", import.meta.url).href);

// review:/reviews/torafugu-nabe-set/20261219-nabe-v124-formats/delivery.mjs
import * as pc4 from "../20261117-splatfacto-camera-color-v001/playcanvas.mjs";
var queued2;
var clock = () => performance.now();
var ms = (n) => Math.round(n * 10) / 10;
var memory = () => performance.memory?.usedJSHeapSize ?? null;
function initial() {
  return {
    format,
    ...spec,
    file: packageURL2.pathname.split("/").pop(),
    verifiedSha256: null,
    requestMs: null,
    downloadMs: null,
    verifyMs: null,
    decoderImportMs: null,
    decodeAndPrepareMs: null,
    decodeIncludingImportMs: null,
    modelReadyMs: null,
    cache: "unknown",
    httpTransferBytes: null,
    httpEncodedBodyBytes: null,
    error: null
  };
}
function errorAt(out, stage, e) {
  if (e.name !== "AbortError") out.error = { stage, message: String(e.message || e) };
  throw e;
}
async function fetchAndVerify2(signal, began, out) {
  const start = clock();
  out.requestMs = ms(start - began);
  const cold = new URL(location.href).searchParams.get("load") === "cold";
  out.cacheMode = cold ? "reload" : "default";
  const checked = async (url, cache) => {
    const response = await fetch(url, { signal, cache });
    if (!response.ok) throw Error(url.pathname.split("/").pop() + " の取得失敗 (HTTP " + response.status + ")");
    return response;
  };
  let stage = "fetch";
  try {
    const [config, data] = await Promise.all([
      checked(configURL, "default").then((r) => r.json()),
      (async () => {
        const at = clock();
        const response = await checked(packageURL2, out.cacheMode);
        const buffer = await response.arrayBuffer();
        out.downloadMs = ms(clock() - at);
        out.receivedBytes = buffer.byteLength;
        const entry = performance.getEntriesByName(packageURL2.href).filter((e) => e.startTime >= at - 1).at(-1);
        if (entry) {
          out.httpTransferBytes = entry.transferSize ?? null;
          out.httpEncodedBodyBytes = entry.encodedBodySize ?? null;
          out.resourceDurationMs = ms(entry.duration);
          out.responseBodyMs = entry.responseStart > 0 ? ms(entry.responseEnd - entry.responseStart) : null;
          out.deliveryType = entry.deliveryType || null;
          out.cache = entry.deliveryType === "cache" || entry.transferSize === 0 && entry.decodedBodySize > 0 ? "cache" : entry.transferSize > 0 ? entry.transferSize === 300 && entry.encodedBodySize > 0 ? "revalidated" : "network" : "unknown";
        }
        return buffer;
      })()
    ]);
    stage = "verify";
    const hashStart = clock();
    const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", data));
    const hash = Array.from(digest, (b) => b.toString(16).padStart(2, "0")).join("");
    out.verifyMs = ms(clock() - hashStart);
    if (config.sourceSHA256 !== sourceHash || config.splats !== 99793 || config.shDegree !== 3 || hash !== spec.sha256 || data.byteLength !== spec.bytes) throw Error("鍋の寸法設定または " + spec.label + " の容量・SHA-256が不一致です。");
    signal.throwIfAborted();
    out.verifiedSha256 = hash;
    return { data, hash, config, start, requestMs: out.requestMs, verifiedMs: ms(clock() - began), out };
  } catch (e) {
    errorAt(out, stage, e);
  }
}
var measurements = /* @__PURE__ */ new Map();
function attach(began, out) {
  measurements.set(began, out);
  return () => measurements.delete(began);
}
function beginDelivery2(signal, began) {
  const job = { signal, promise: fetchAndVerify2(signal, began, measurements.get(began) ?? initial()) };
  queued2 = job;
  job.promise.catch(() => {
  });
  signal.addEventListener("abort", () => {
    if (queued2 === job) queued2 = null;
  }, { once: true });
}
function takeDelivery2(signal) {
  const job = queued2;
  queued2 = null;
  return job && !job.signal.aborted ? job.promise : fetchAndVerify2(signal, clock(), initial());
}
async function loadDish3(app, signal, prepared) {
  const { data, hash, start, requestMs, verifiedMs, out } = prepared;
  const began = clock();
  let asset, stage = "decoder";
  try {
    signal.throwIfAborted();
    const module = format === "spz" ? await import("../20261219-nabe-v124-formats/spz.mjs") : format === "sog" ? await import("../20261219-nabe-v124-formats/sog.mjs") : null;
    const decode = clock();
    out.decoderImportMs = module ? ms(decode - began) : 0;
    stage = "decode";
    if(format==="d"){
      stage="restore";
      if(typeof DecompressionStream!=="function")throw Error("この環境ではgzipを展開できません。Safariで開いてください。");
      const reconstructed=await restorePackedPly(new Response(data).body,signal,out);
      if(out.restoredSha256!==sourceHash||reconstructed.byteLength!==6117242)throw Error("復元したPLYが採用版と一致しません。");
      stage="ply";
      const plyBegin=clock();
      asset=(await loadDish2(app,signal,{...prepared,data:reconstructed,hash:out.restoredSha256})).asset;
      out.plyPrepareMs=ms(clock()-plyBegin);
    }else{
      asset = module ? await module.decode(pc4, app, data, signal) : (await loadDish2(app, signal, prepared)).asset;
    }
    out.renderedSha256=out.restoredSha256??hash;
    signal.throwIfAborted();
    const ready = clock(), res = asset.resource;
    out.points = res.numSplats;
    out.shDegree = res.shBands ?? res.gsplatData?.shBands;
    if (out.points !== 99793 || out.shDegree !== 3) throw Error("点数またはSH次数が一致しません。");
    out.decodeAndPrepareMs = ms(ready - decode);
    out.decodeIncludingImportMs = ms(ready - began);
    out.modelReadyMs = ms(ready - start);
    out.usedJSHeapBytesAtReady = memory();
    return { asset, timing: {
      ...out,
      variant: "color-color-18dec",
      packageBytes: spec.bytes,
      originalBytes: 6117242,
      verifiedSha256: hash,
      requestMs,
      bytesVerifiedMs: verifiedMs
    } };
  } catch (e) {
    if (asset && app.assets?.get(asset.id) === asset) {
      app.assets.remove(asset);
      asset.unload();
    }
    errorAt(out, stage, e);
  }
}

// review:/reviews/torafugu-nabe-set/20261211-nabe-desk-b-086-088/ar-model.mjs
function createScene3(canvas2) {
  const scene2 = createScene2(canvas2);
  if (referenceMode) return scene2;
  const controller = new AbortController();
  const signal = controller.signal;
  return { ...scene2, async load(onMetadata) {
    const prepared = await takeDelivery2(signal);
    const config = prepared.config;
    onMetadata?.(config);
    const { asset, timing } = await loadDish3(scene2.app, signal, prepared);
    if (signal.aborted) return;
    scene2.dish.addComponent("gsplat", { asset, unified: false });
    const rotation = new pc.Mat4();
    rotation.data.set(config.rotationColumnMajor);
    scene2.dish.setLocalRotation(new pc.Quat().setFromMat4(rotation));
    scene2.dish.setLocalScale(config.scale, config.scale, config.scale);
    scene2.dish.setLocalPosition(...config.translation);
    return { ...config, modelDelivery: timing };
  }, dispose() {
    controller.abort();
    scene2.dispose();
  } };
}

// review:/reviews/torafugu-nabe-set/20261219-nabe-v124-formats/scene.mjs
function createScene4(canvas2) {
  const scene2 = createScene3(canvas2);
  const frames = { count: 0, first: null, last: null, longestGapMs: null };
  scene2.app.on("postrender", () => {
    if (!scene2.dish.enabled || !scene2.dish.gsplat) return;
    const at = performance.now();
    frames.first ??= at;
    if (frames.last !== null) frames.longestGapMs = Math.max(frames.longestGapMs ?? 0, at - frames.last);
    frames.last = at;
    frames.count++;
  });
  return { ...scene2, frames, async load(onMetadata) {
    const config = await scene2.load(onMetadata);
    if (config) {
      const hash = config.modelDelivery.renderedSha256;
      canvas2.dataset.modelHash = hash;
      canvas2.dataset.packageHash=config.modelDelivery.verifiedSha256;
      document.dispatchEvent(new CustomEvent("dish-change", { detail: { model: format, hash } }));
    }
    return config;
  } };
}

// review:/reviews/torafugu-nabe-set/20261207-nabe-colmap-18dec-compare-v064/view.mjs
var canvas = document.querySelector("#model"), message = document.querySelector("#message");
var scene = createScene4(canvas);
var pivot = new pc.Vec3(0, 0.04, 0);
var yaw = -0.35, pitch = 0.48, distance = 0.39;
var clamp = (value, min, max) => Math.max(min, Math.min(max, value));
function orbit() {
  const r = distance * Math.cos(pitch);
  scene.camera.setPosition(r * Math.sin(yaw), pivot.y + distance * Math.sin(pitch), r * Math.cos(yaw));
  scene.camera.lookAt(pivot);
}
var fingers = /* @__PURE__ */ new Map();
function gap() {
  const [a, b] = fingers.values();
  return b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
}
canvas.addEventListener("pointerdown", (e) => {
  if (fingers.size >= 2) return;
  canvas.setPointerCapture(e.pointerId);
  fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
});
canvas.addEventListener("lostpointercapture", (e) => fingers.delete(e.pointerId));
canvas.addEventListener("pointermove", (e) => {
  const old = fingers.get(e.pointerId);
  if (!old) return;
  const before = gap();
  fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (fingers.size === 1) {
    yaw -= (e.clientX - old.x) * 9e-3;
    pitch = clamp(pitch + (e.clientY - old.y) * 5e-3, 0.03, 1.55);
  } else if (before > 0 && gap() > 0) distance = clamp(distance * before / gap(), 0.15, 0.85);
  orbit();
});
canvas.addEventListener("wheel", (e) => {
  e.preventDefault();
  distance = clamp(distance * Math.exp(1e-3 * e.deltaY), 0.15, 0.85);
  orbit();
}, { passive: false });
orbit();
try {
  const config = await scene.load();
  scene.dish.enabled = true;
  await new Promise((ok) => scene.app.once("frameend", ok));
  canvas.dataset.modelHash = config.modelDelivery.renderedSha256;
  if(format==="d")canvas.dataset.restoreMs=config.modelDelivery.restoreMs;
  message.textContent = "指1本で回転、指2本で拡大・縮小できます。";
} catch (error) {
  message.textContent = "表示できませんでした。" + error.message;
}
