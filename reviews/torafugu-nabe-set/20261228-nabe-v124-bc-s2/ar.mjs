import {prepare} from "./warm.mjs";
const prepMode=document.body.dataset.prep;
// review:/reviews/torafugu-nabe-set/20261208-nabe-desk-b-076-078/conditions.mjs
var desk = document.getElementById("desk-kind");
var table = document.getElementById("case-table");
var light = document.getElementById("case-light");
var load = document.getElementById("case-load");
var fields = { desk, table, light, load };
var previous = document.getElementById("compare-same-desk");
var locationUrl = new URL(location.href);
var defaults = { desk: "ordinary", table: "机B", light: "通常", load: "cold" };
var saved = {};
try {
  saved = JSON.parse(localStorage.getItem("nabe-startup-settings") || "{}");
} catch {
}
for (const [name, field] of Object.entries(fields)) {
  const value = locationUrl.searchParams.get(name) ?? defaults[name] ?? saved?.[name] ?? field.value;
  if (field.tagName !== "SELECT" || Array.from(field.options).some((option) => option.value === value)) {
    field.value = value;
  }
}
function reflect() {
  const updated = new URL(location.href);
  const compare3 = new URL("./", updated);
  for (const [key3, field] of Object.entries(fields)) {
    const value = field.value.trim();
    if (value) {
      updated.searchParams.set(key3, value);
      compare3.searchParams.set(key3, value);
    } else {
      updated.searchParams.delete(key3);
    }
  }
  if (updated.href !== location.href) history.replaceState(null, "", updated);
  previous.href = compare3.href;
}
for (const field of Object.values(fields)) field.addEventListener("change", reflect);
table.addEventListener("input", reflect);
light.addEventListener("input", reflect);
reflect();

// review:/reviews/torafugu-nabe-set/20261212-nabe-desk-b-101-103/input-audit.mjs
function recordPlacementInput(trial, button2) {
  const events = trial.log.placementInput = [];
  const record = (event) => {
    if (events.length >= 48 || trial.placed || button2.hidden) return;
    const bounds = button2.getBoundingClientRect();
    if (event.target !== button2 && !(event.clientX >= bounds.left && event.clientX <= bounds.right && event.clientY >= bounds.top && event.clientY <= bounds.bottom)) return;
    const now = performance.now();
    events.push({
      type: event.type,
      ms: Math.round(now - trial.began),
      enabled: !button2.disabled,
      pending: !!trial.pendingTap,
      poseAgeMs: Number.isFinite(trial.lastPose) ? Math.round(now - trial.lastPose) : null,
      scanAgeMs: Number.isFinite(trial.lastScan) ? Math.round(now - trial.lastScan) : null
    });
  };
  for (const type of ["pointerdown", "pointerup", "click"]) document.addEventListener(type, record, true);
  trial.cleanup.push(() => {
    for (const type of ["pointerdown", "pointerup", "click"]) document.removeEventListener(type, record, true);
  });
}

// review:/reviews/torafugu-nabe-set/20261121-brush-alva-blippar-v007/model.mjs
import * as pc from "../20261117-splatfacto-camera-color-v001/playcanvas.mjs";
var previous2 = "../20261121-brush-quick-placement-v001/";
function createScene(canvas) {
  const app = new pc.Application(canvas, { graphicsDeviceOptions: { alpha: true, antialias: false, premultipliedAlpha: true, preserveDrawingBuffer: true } });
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
    const box = canvas.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 1.5);
    if (box.width && box.height) app.setCanvasResolution(pc.RESOLUTION_FIXED, Math.round(box.width * dpr), Math.round(box.height * dpr));
  };
  const observer2 = new ResizeObserver(resize);
  observer2.observe(canvas);
  resize();
  app.start();
  let alive = true;
  async function load2(onMetadata) {
    const resp = await fetch(previous2 + "model-config.json");
    if (!resp.ok) throw Error("鍋の設定を取得できません。");
    const config = await resp.json();
    if (!alive) return;
    onMetadata?.(config);
    const asset = new pc.Asset("Brush 8.81 MB", "gsplat", { url: previous2 + config.file });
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
  return { app, camera, stage, dish, load: load2, dispose() {
    alive = false;
    observer2.disconnect();
    app.destroy();
  } };
}

// review:/reviews/torafugu-nabe-set/20261207-nabe-startup-070-072/corners.mjs
var stride = 4;
var radius = 2;
var median = (values) => values.sort((a, b) => a - b)[Math.floor(values.length / 2)];
var bestSide = (x2, extent) => x2 >= extent * 0.5;
function sampleImage(image) {
  const w = Math.floor(image.width / stride), h = Math.floor(image.height / stride);
  const gray = new Uint8Array(w * h), pixels = image.data;
  for (let y2 = 0; y2 < h; y2++) for (let x2 = 0; x2 < w; x2++) {
    const i = ((y2 * stride + 1) * image.width + x2 * stride + 1) * 4;
    gray[y2 * w + x2] = (pixels[i] + pixels[i + 4] + pixels[i + image.width * 4] + pixels[i + image.width * 4 + 4]) / 4;
  }
  return { gray, w, h };
}
function features({ gray, w, h }, dense = false) {
  const result = [];
  for (let by = 0; by < (dense ? 5 : 4); by++) for (let bx = 0; bx < (dense ? 5 : 4); bx++) {
    let best = null, score = 0;
    const cx = Math.round(w * (0.17 + (dense ? 0.16 : 0.21) * bx)), cy = Math.round(h * (0.17 + (dense ? 0.16 : 0.21) * by));
    const rx = Math.max(4, Math.floor(w * 0.07)), ry = Math.max(4, Math.floor(h * 0.07));
    for (let y2 = cy - ry; y2 <= cy + ry; y2 += 2) for (let x2 = cx - rx; x2 <= cx + rx; x2 += 2) {
      if (x2 < 7 || x2 > w - 8 || y2 < 7 || y2 > h - 8) continue;
      let xx = 0, xy = 0, yy = 0;
      for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) {
        const at = (y2 + j) * w + x2 + i, gx = gray[at + 1] - gray[at - 1], gy = gray[at + w] - gray[at - w];
        xx += gx * gx;
        yy += gy * gy;
        xy += gx * gy;
      }
      const corner = (xx + yy - Math.hypot(xx - yy, 2 * xy)) / 2;
      if (corner > Math.max(score, dense ? 33 : 58)) {
        best = { x: x2, y: y2, dx: 0, dy: 0, quadrant: (bestSide(x2, w) ? 1 : 0) + (bestSide(y2, h) ? 2 : 0) };
        score = corner;
      }
    }
    if (!best) continue;
    const a = [];
    let sum = 0;
    for (let j = -radius; j <= radius; j++) for (let i = -radius; i <= radius; i++) {
      const v = gray[(best.y + j) * w + best.x + i];
      a.push(v);
      sum += v;
    }
    best.pattern = a.map((v) => v - sum / a.length);
    best.energy = best.pattern.reduce((s, v) => s + v * v, 0);
    if (best.energy >= (dense ? 40 : 65)) result.push(best);
  }
  return result;
}
function match(feature, { gray, w, h }, dx, dy) {
  let best = -1, second = -1, at = null;
  const scores = [];
  for (let oy = -3; oy <= 3; oy++) for (let ox = -3; ox <= 3; ox++) {
    const x2 = feature.x + dx + ox, y2 = feature.y + dy + oy;
    if (x2 < radius || x2 >= w - radius || y2 < radius || y2 >= h - radius) continue;
    let sum = 0, energy2 = 0, cross3 = 0, k = 0;
    for (let j = -radius; j <= radius; j++) for (let i = -radius; i <= radius; i++) {
      const v = gray[(y2 + j) * w + x2 + i];
      sum += v;
      energy2 += v * v;
      cross3 += v * feature.pattern[k++];
    }
    const variance = energy2 - sum * sum / k;
    const score = variance > 35 ? cross3 / Math.sqrt(variance * feature.energy) : -1;
    scores.push({ score, x: x2, y: y2 });
    if (score > best) {
      best = score;
      at = { x: x2, y: y2 };
    }
  }
  if (best < 0.78 || !at) return null;
  for (const item of scores) if (Math.hypot(item.x - at.x, item.y - at.y) > 1.5) second = Math.max(second, item.score);
  if (best - second < 0.055) return null;
  const idx = at.y * w + at.x, grid = new Map(scores.map((p) => [p.y * w + p.x, p.score]));
  function offset3(step3) {
    const a = grid.get(idx - step3), b = grid.get(idx + step3), curve = a + b - 2 * best;
    return Number.isFinite(curve) && curve < -2e-3 ? Math.max(-0.5, Math.min(0.5, (a - b) / (2 * curve))) : 0;
  }
  return { dx: at.x - feature.x + offset3(1), dy: at.y - feature.y + offset3(w), feature };
}

// review:/reviews/torafugu-nabe-set/20261208-nabe-iphone-grain-anchor-v073/photo-pose.mjs
var dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
var norm = (a) => Math.hypot(...a);
var unit = (a) => a.map((x2) => x2 / norm(a));
var cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
function fit(points3, k) {
  const m = Array.from({ length: 8 }, () => new Float64Array(9));
  function add(row, value) {
    for (let i = 0; i < 8; i++) if (row[i]) {
      for (let j = i; j < 8; j++) m[i][j] += row[i] * row[j];
      m[i][8] += row[i] * value;
    }
  }
  for (const p of points3) {
    const { X, Y } = p, u = (p.u - k.cx) / k.fx, v = (p.v - k.cy) / k.fy;
    add([X, Y, 1, 0, 0, 0, -X * u, -Y * u], u);
    add([0, 0, 0, X, Y, 1, -X * v, -Y * v], v);
  }
  for (let i = 0; i < 8; i++) for (let j = 0; j < i; j++) m[i][j] = m[j][i];
  for (let i = 0; i < 8; i++) {
    let pivot = i;
    for (let j = i + 1; j < 8; j++) if (Math.abs(m[j][i]) > Math.abs(m[pivot][i])) pivot = j;
    if (Math.abs(m[pivot][i]) < 1e-9) return null;
    [m[pivot], m[i]] = [m[i], m[pivot]];
    const d = m[i][i];
    for (let j = i; j <= 8; j++) m[i][j] /= d;
    for (let r = 0; r < 8; r++) if (r !== i) {
      const c = m[r][i];
      for (let j = i; j <= 8; j++) m[r][j] -= c * m[i][j];
    }
  }
  return m.map((row) => row[8]);
}
function distance(h, p, k) {
  const z2 = 1 + h[6] * p.X + h[7] * p.Y;
  if (z2 < 0.08) return Infinity;
  return Math.hypot(k.cx + k.fx * (h[0] * p.X + h[1] * p.Y + h[2]) / z2 - p.u, k.cy + k.fy * (h[3] * p.X + h[4] * p.Y + h[5]) / z2 - p.v);
}
function coverage(points3, w, h) {
  if (points3.length < 8 || new Set(points3.map((p) => p.sector)).size < 3) return false;
  const u = points3.map((p) => p.u), v = points3.map((p) => p.v);
  return Math.max(...u) - Math.min(...u) > 0.24 * w && Math.max(...v) - Math.min(...v) > 0.2 * h;
}
function photoPose(matches, k, w, h) {
  if (!coverage(matches, w, h)) return null;
  const groups = [0, 1, 2, 3].map((d2) => matches.filter((p) => p.sector === d2));
  let state = 725116833, best = [], error2 = Infinity;
  function random(n) {
    state = Math.imul(1664525, state) + 1013904223 >>> 0;
    return Math.floor(state * n / 4294967296);
  }
  function score(points3) {
    const H2 = fit(points3, k);
    if (!H2) return;
    const inliers = [], d2 = [];
    for (const p of matches) {
      const e = distance(H2, p, k);
      if (e <= 2.25) {
        inliers.push(p);
        d2.push(e);
      }
    }
    const sum = d2.reduce((a, b) => a + b, 0);
    if (inliers.length > best.length || inliers.length === best.length && sum < error2) {
      best = inliers;
      error2 = sum;
    }
  }
  score(matches);
  if (best.length !== matches.length) for (let n = 0; n < 48; n++) {
    const pick = groups.filter((g2) => g2.length).map((g2) => g2[random(g2.length)]);
    while (pick.length < 4) {
      const p = matches[random(matches.length)];
      if (!pick.includes(p)) pick.push(p);
    }
    score(pick);
    if (best.length === matches.length) break;
  }
  if (best.length < Math.ceil(matches.length * 0.64) || !coverage(best, w, h)) return null;
  const H = fit(best, k);
  if (!H) return null;
  const c1 = [H[0], H[3], H[6]], c2 = [H[1], H[4], H[7]], l1 = norm(c1), l2 = norm(c2);
  if (!l1 || !l2 || Math.abs(l1 / l2 - 1) > 0.065 || Math.abs(dot(c1, c2) / (l1 * l2)) > 0.065) return null;
  const r1 = unit(c1), d = dot(c2, r1), r2 = unit(c2.map((x2, i) => x2 - d * r1[i])), r3 = cross(r1, r2);
  const g = 2 / (l1 + l2), t = [H[2] * g, H[5] * g, g];
  const rigid = [r1[0] / g, r2[0] / g, H[2], r1[1] / g, r2[1] / g, H[5], r1[2] / g, r2[2] / g];
  const errors = best.map((p) => distance(rigid, p, k)).sort((a, b) => a - b);
  if (errors[errors.length >> 1] > 1.6 || errors[Math.floor(errors.length * 0.8)] > 2.8) return null;
  return { r1, r2, r3, t, count: best.length, medianErrorPx: errors[errors.length >> 1] };
}

// review:/reviews/torafugu-nabe-set/20261208-nabe-desk-recovery-v074/local-desk.mjs
var stride2 = 4, vec = (x2, y2, z2) => new pc.Vec3(x2, y2, z2);
function patchMatch(f, frame, u, v, radius5) {
  const { w, h, gray } = frame, x0 = Math.round((u - 1) / stride2), y0 = Math.round((v - 1) / stride2);
  const side = 2 * radius5 + 1, scores = new Float32Array(side * side).fill(-2);
  let peak = -2, ix = 0, iy = 0;
  for (let dy = -radius5; dy <= radius5; dy++) for (let dx = -radius5; dx <= radius5; dx++) {
    const x2 = x0 + dx, y2 = y0 + dy;
    if (x2 < 2 || x2 >= w - 2 || y2 < 2 || y2 >= h - 2) continue;
    let sum = 0, sq = 0, ab = 0, n = 0;
    for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) {
      const val = gray[(y2 + j) * w + x2 + i];
      sum += val;
      sq += val * val;
      ab += val * f.pattern[n++];
    }
    const e = sq - sum * sum / 25, s = e > 40 ? ab / Math.sqrt(f.energy * e) : -2;
    scores[(dy + radius5) * side + dx + radius5] = s;
    if (s > peak) {
      peak = s;
      ix = dx;
      iy = dy;
    }
  }
  if (peak < 0.84) return null;
  let alt = -2;
  for (let j = -radius5; j <= radius5; j++) for (let i = -radius5; i <= radius5; i++)
    if ((i - ix) ** 2 + (j - iy) ** 2 > 2) alt = Math.max(alt, scores[(j + radius5) * side + i + radius5]);
  if (peak - alt < 0.055) return null;
  function offset3(a, b) {
    const curve = a + b - 2 * peak;
    return a > -1 && b > -1 && curve < -2e-3 ? Math.max(-0.5, Math.min(0.5, (a - b) / (2 * curve))) : 0;
  }
  const p = (iy + radius5) * side + ix + radius5;
  const sx = Math.abs(ix) < radius5 ? offset3(scores[p - 1], scores[p + 1]) : 0, sy = Math.abs(iy) < radius5 ? offset3(scores[p - side], scores[p + side]) : 0;
  return { u: (x0 + ix + sx) * stride2 + 1, v: (y0 + iy + sy) * stride2 + 1 };
}
function reserveCorners(frame, used) {
  const { w, h, gray } = frame, cw = Math.floor(w * 0.62), ch = Math.floor(h * 0.62);
  const all = [];
  for (const oy of [0, h - ch]) for (const ox of [0, w - cw]) {
    const crop = new Uint8Array(cw * ch);
    for (let y2 = 0; y2 < ch; y2++) crop.set(gray.subarray((y2 + oy) * w + ox, (y2 + oy) * w + ox + cw), y2 * cw);
    for (const f of features({ w: cw, h: ch, gray: crop }, true)) {
      const x2 = f.x + ox, y2 = f.y + oy;
      all.push({ ...f, x: x2, y: y2, quadrant: (x2 >= w / 2 ? 1 : 0) + (y2 >= h / 2 ? 2 : 0), reserve: true });
    }
  }
  const fresh = [], counts = [0, 0, 0, 0];
  for (const f of all.sort((a, b) => b.energy - a.energy)) {
    if (counts[f.quadrant] >= 9) continue;
    const near = (p) => (p.x - f.x) ** 2 + (p.y - f.y) ** 2 < 30;
    if (used.some(near) || fresh.some(near)) continue;
    fresh.push(f);
    counts[f.quadrant]++;
  }
  return fresh;
}
function photograph(image, k, camera, stage, meters) {
  const eye = camera.getPosition(), origin = stage.getPosition().clone(), normal = stage.up.clone().normalize();
  const ex = stage.right.clone().normalize(), ey = normal.clone().cross(normal, ex).normalize();
  const depth = origin.distance(eye), height = origin.clone().sub(eye).dot(normal), world3 = camera.getWorldTransform();
  if (!(depth > 0 && height < 0 && meters > 0)) return null;
  const frame = sampleImage(image), main = features(frame, true), points3 = [], reserve = [];
  for (const f of [...main, ...reserveCorners(frame, main)]) {
    const u = f.x * stride2 + 1, v = f.y * stride2 + 1, ray3 = world3.transformVector(vec((u - k.cx) / k.fx, (k.cy - v) / k.fy, -1));
    const distance2 = height / normal.dot(ray3);
    if (!(distance2 > 0 && distance2 < depth * 2.5)) continue;
    const point = eye.clone().addScaled(ray3, distance2), off = point.clone().sub(origin);
    if (off.length() * meters > 0.55) continue;
    (f.reserve ? reserve : points3).push({ f, point, X: off.dot(ex) / depth, Y: off.dot(ey) / depth, sector: f.quadrant });
  }
  if (points3.length + reserve.length < 8 || new Set([...points3, ...reserve].map((p) => p.sector)).size < 3) return null;
  return { origin, ex, ey, normal, depth, points: points3, reserve, frame };
}
function unpack(ref, pose) {
  const { r1, r2, r3, t } = pose;
  const map = (a, b, c) => ref.ex.clone().mulScalar(a).addScaled(ref.ey, b).addScaled(ref.normal, c);
  const mul = (r, v) => r[0] * v[0] + r[1] * v[1] + r[2] * v[2];
  const pos = ref.origin.clone().addScaled(map(-mul(r1, t), -mul(r2, t), -mul(r3, t)), ref.depth);
  const right = map(r1[0], r2[0], r3[0]), up = map(-r1[1], -r2[1], -r3[1]), back = map(-r1[2], -r2[2], -r3[2]);
  const matrix = new pc.Mat4();
  matrix.set([right.x, right.y, right.z, 0, up.x, up.y, up.z, 0, back.x, back.y, back.z, 0, pos.x, pos.y, pos.z, 1]);
  return { p: pos, q: new pc.Quat().setFromMat4(matrix), inv: matrix.clone().invert() };
}
function rotatedPose(matches, q2, last, k) {
  if (!q2 || matches.length < 7) return null;
  const inverse = q2.clone().invert(), points3 = matches.map((m) => {
    const ray3 = inverse.transformVector(m.point.clone().sub(last.p));
    const x2 = (m.u - k.cx) / k.fx, y2 = (k.cy - m.v) / k.fy;
    return { ...m, ray: ray3, x: x2, y: y2, bx: ray3.x + x2 * ray3.z, by: ray3.y + y2 * ray3.z };
  });
  function translation(p2) {
    const n = p2.length, mean = (key3) => p2.reduce((s, g) => s + g[key3], 0) / n;
    const x2 = mean("x"), y2 = mean("y"), bx = mean("bx"), by = mean("by");
    let a = 0, b = 0;
    for (const r of p2) {
      a += (r.x - x2) * (r.bx - bx) + (r.y - y2) * (r.by - by);
      b += (r.x - x2) ** 2 + (r.y - y2) ** 2;
    }
    if (b / n < 6e-3) return null;
    const dz = a / b;
    return vec(bx - x2 * dz, by - y2 * dz, dz);
  }
  const residual5 = (p2, d2) => {
    const z2 = d2.z - p2.ray.z;
    return z2 > 0 ? Math.hypot(k.fx * ((p2.ray.x - d2.x) / z2 - p2.x), k.fy * ((p2.ray.y - d2.y) / z2 - p2.y)) : Infinity;
  };
  let best = [], cost = Infinity;
  function check(p2) {
    const d2 = translation(p2);
    if (!d2) return;
    const ok = points3.filter((v) => residual5(v, d2) < 2.5), sum = ok.reduce((s, v) => s + residual5(v, d2), 0);
    if (ok.length > best.length || ok.length === best.length && sum < cost) {
      best = ok;
      cost = sum;
    }
  }
  check(points3);
  if (best.length < points3.length) for (let a = 0; a < points3.length; a += 2) for (let b = a + 1; b < points3.length; b += 3) {
    if (points3[a].sector !== points3[b].sector) check([points3[a], points3[b]]);
  }
  if (best.length < Math.max(7, Math.ceil(points3.length * 0.68)) || new Set(best.map((p2) => p2.sector)).size < 3) return null;
  const d = translation(best);
  if (!d) return null;
  const errors = best.map((p2) => residual5(p2, d)).sort((a, b) => a - b), mid = errors[errors.length >> 1];
  if (mid > 1.5 || errors[Math.floor(errors.length * 0.8)] > 2.3) return null;
  const p = last.p.clone().add(q2.transformVector(d)), inv3 = new pc.Mat4().setTRS(p, q2, pc.Vec3.ONE).invert();
  return { p, q: q2, inv: inv3, count: best.length, medianErrorPx: mid };
}
var LocalDesk = class {
  constructor(stats) {
    this.stats = stats;
    this.refs = [];
    this.last = null;
    this.lastPhoto = -Infinity;
  }
  retain(ref) {
    ref.view = this.last;
    const pool = [...this.refs, ref];
    if (pool.length === 1) {
      this.refs = pool;
      return;
    }
    const kept = /* @__PURE__ */ new Set([pool[0], ref]);
    const distance2 = (a, b) => a.p.distance(b.p) * this.meters + 0.45 * Math.acos(Math.min(1, Math.abs(a.q.dot(b.q))));
    while (kept.size < 5) {
      let next = null, best = 0.035;
      for (const item of pool) {
        if (kept.has(item)) continue;
        const nearest = Math.min(...Array.from(kept, (r) => distance2(item.view, r.view)));
        if (nearest > best) {
          next = item;
          best = nearest;
        }
      }
      if (!next) break;
      kept.add(next);
    }
    this.refs = pool.filter((r) => kept.has(r));
  }
  observe(image, k, camera, stage, meters, now, attitude2) {
    this.meters = meters;
    this.last = { p: camera.getPosition().clone(), q: camera.getRotation().clone(), inv: camera.getWorldTransform().clone().invert(), time: now };
    this.registration = attitude2 ? { id: attitude2.id, q: this.last.q.clone().mul(attitude2.q.clone().invert()) } : null;
    if (now - this.lastPhoto < (this.refs.length ? 245 : 85)) return;
    this.lastPhoto = now;
    const ref = photograph(image, k, camera, stage, meters);
    if (ref) {
      this.retain(ref);
      this.stats.captured++;
      this.stats.maxPatches = Math.max(this.stats.maxPatches, ref.points.length);
    }
  }
  registeredAttitude(attitude2) {
    return attitude2 && this.registration?.id === attitude2.id ? this.registration.q.clone().mul(attitude2.q).normalize() : null;
  }
  locate(ref, frame, k, width, height, last, dt2, q2, detail, minPoints = 7) {
    const predicted = q2 ? new pc.Mat4().setTRS(last.p, q2, pc.Vec3.ONE).invert() : last.inv;
    const found = [];
    for (const group of [ref.points, ref.reserve]) {
      for (const p of group) {
        const v = predicted.transformPoint(p.point);
        if (v.z >= -0.01 * ref.depth) continue;
        const u = k.cx - k.fx * v.x / v.z, y2 = k.cy + k.fy * v.y / v.z;
        const match7 = patchMatch(p.f, frame, u, y2, group === ref.reserve ? 8 : dt2 > 90 ? 8 : 5);
        if (match7) found.push({ X: p.X, Y: p.Y, sector: p.sector, point: p.point, ...match7 });
      }
      const sectors = new Set(found.map((p) => p.sector)).size;
      if (found.length >= detail.points) {
        detail.points = found.length;
        detail.sectors = sectors;
      }
      if (found.length < minPoints || sectors < 3) continue;
      if (minPoints >= 10) {
        const u = found.map((v2) => v2.u), v = found.map((v2) => v2.v);
        if (Math.max(...u) - Math.min(...u) <= 0.24 * width || Math.max(...v) - Math.min(...v) <= 0.2 * height) continue;
      }
      detail.reason = "geometry";
      const fit8 = photoPose(found, k, width, height);
      let pose = fit8 ? { ...unpack(ref, fit8), count: fit8.count, medianErrorPx: fit8.medianErrorPx } : null;
      if (q2 && (!pose || Math.abs(pose.q.dot(q2)) < 0.9997)) pose = rotatedPose(found, q2, last, k);
      if (!pose || pose.count < minPoints) continue;
      detail.reason = "pose-distance";
      const turn = Math.abs(pose.q.dot(last.q)), shift = pose.p.distance(last.p) * this.meters;
      if (!(turn > 0.985 && shift < Math.min(0.15, 0.028 + 1e-3 * dt2) && pose.p.clone().sub(ref.origin).dot(ref.normal) > 0)) continue;
      pose.usedReserve = group === ref.reserve;
      return pose;
    }
    return null;
  }
};

// review:/reviews/torafugu-nabe-set/20261211-nabe-desk-b-089-091/patches.mjs
var offsets = [];
for (let y2 = -4; y2 <= 4; y2 += 2) {
  for (let x2 = -4; x2 <= 4; x2 += 2) offsets.push([x2, y2]);
}
var dimensions = /* @__PURE__ */ new WeakMap();
function planePoint(ref, k, x2, y2) {
  const ray3 = ref.view.q.transformVector(new pc.Vec3((4 * x2 + 1 - k.cx) / k.fx, (k.cy - 4 * y2 - 1) / k.fy, -1));
  const distance2 = ref.origin.clone().sub(ref.view.p).dot(ref.normal) / ray3.dot(ref.normal);
  return distance2 > 0 ? ref.view.p.clone().addScaled(ray3, distance2) : null;
}
function templates(ref, k) {
  if (dimensions.has(ref)) return dimensions.get(ref);
  const { w, h, gray } = ref.frame;
  const groups = [[], [], [], []];
  for (const anchor of [...ref.points, ...ref.reserve]) {
    const { x: x2, y: y2 } = anchor.f;
    if (x2 < 5 || y2 < 5 || x2 >= w - 5 || y2 >= h - 5) continue;
    const values = offsets.map(([dx, dy]) => gray[(y2 + dy) * w + x2 + dx]);
    const mean = values.reduce((sum, v) => sum + v, 0) / values.length;
    const pattern = values.map((v) => v - mean);
    const energy2 = Math.hypot(...pattern);
    if (energy2 < 18) continue;
    const right = planePoint(ref, k, x2 + 1, y2), down = planePoint(ref, k, x2, y2 + 1);
    if (!right || !down) continue;
    groups[anchor.sector].push({ point: anchor.point, right, down, pattern: pattern.map((v) => v / energy2), energy: energy2, ref });
  }
  for (const group of groups) group.sort((a, b) => b.energy - a.energy);
  const result = [];
  for (let i = 0; i < 8; i++) for (const group of groups) if (group[i]) result.push(group[i]);
  dimensions.set(ref, result);
  return result;
}
function project(inverse, point, k) {
  const v = inverse.transformPoint(point);
  if (v.z >= -1e-5) return null;
  return [(k.cx - k.fx * v.x / v.z - 1) / 4, (k.cy + k.fy * v.y / v.z - 1) / 4];
}
function match2(t, inverse, frame, k, radius5) {
  const center = project(inverse, t.point, k), right = project(inverse, t.right, k), down = project(inverse, t.down, k);
  if (!center || !right || !down) return null;
  const [u, v] = center, { w, h, gray } = frame;
  if (u < -radius5 || v < -radius5 || u > w + radius5 || v > h + radius5) return null;
  const ax = right[0] - u, ay = right[1] - v, bx = down[0] - u, by = down[1] - v;
  const determinant = ax * by - ay * bx;
  if (determinant < 0.2 || determinant > 5) return null;
  const mx = Math.ceil(4 * (Math.abs(ax) + Math.abs(bx))) + 1, my = Math.ceil(4 * (Math.abs(ay) + Math.abs(by))) + 1;
  const x0 = Math.max(mx, Math.round(u) - radius5), x1 = Math.min(w - 1 - mx, Math.round(u) + radius5);
  const y0 = Math.max(my, Math.round(v) - radius5), y1 = Math.min(h - 1 - my, Math.round(v) + radius5);
  if (x1 < x0 || y1 < y0) return null;
  const warp = offsets.map(([x3, y3]) => {
    const sx = ax * x3 + bx * y3, sy = ay * x3 + by * y3, ix = Math.floor(sx), iy = Math.floor(sy);
    return [iy * w + ix, sx - ix, sy - iy];
  });
  function score(x3, y3) {
    let sum = 0, square = 0, dot12 = 0;
    const base = y3 * w + x3;
    for (let i = 0; i < warp.length; i++) {
      const [pos, fx, fy] = warp[i], p = base + pos;
      const a = gray[p] + fx * (gray[p + 1] - gray[p]), b = gray[p + w] + fx * (gray[p + w + 1] - gray[p + w]);
      const val = a + fy * (b - a);
      sum += val;
      square += val * val;
      dot12 += t.pattern[i] * val;
    }
    const variance = square - sum * sum / warp.length;
    return variance > 100 ? dot12 / Math.sqrt(variance) : -1;
  }
  let best = -1, second = -1, bestX = 0, bestY = 0;
  const stride6 = radius5 > 8 ? 2 : 1;
  const peaks3 = [];
  for (let y3 = y0; y3 <= y1; y3 += stride6) {
    for (let x3 = x0; x3 <= x1; x3 += stride6) {
      const s = score(x3, y3);
      if (s > 0.55) peaks3.push([x3, y3, s]);
      if (s > best) {
        best = s;
        bestX = x3;
        bestY = y3;
      }
    }
  }
  if (best < 0.65) return null;
  const cx = bestX, cy = bestY;
  if (stride6 > 1) for (let y3 = Math.max(y0, cy - 1); y3 <= Math.min(y1, cy + 1); y3++) {
    for (let x3 = Math.max(x0, cx - 1); x3 <= Math.min(x1, cx + 1); x3++) {
      const s = score(x3, y3);
      if (s > best) {
        best = s;
        bestX = x3;
        bestY = y3;
      }
    }
  }
  if (best < 0.82) return null;
  for (const [x3, y3, s] of peaks3) if ((x3 - bestX) ** 2 + (y3 - bestY) ** 2 > 6) second = Math.max(second, s);
  if (best - second < 0.055) return null;
  function subpixel(a, b) {
    const curve = a + b - 2 * best;
    return curve < -8e-3 ? Math.max(-0.5, Math.min(0.5, (a - b) / (2 * curve))) : 0;
  }
  const x2 = bestX + (bestX > x0 && bestX < x1 ? subpixel(score(bestX - 1, bestY), score(bestX + 1, bestY)) : 0);
  const y2 = bestY + (bestY > y0 && bestY < y1 ? subpixel(score(bestX, bestY - 1), score(bestX, bestY + 1)) : 0);
  return { u: 4 * x2 + 1, v: 4 * y2 + 1, sector: (x2 > w / 2 ? 1 : 0) + (y2 > h / 2 ? 2 : 0), point: t.point, ref: t.ref, score: best };
}
function fitFrame(refs, frame, k, position, rotation2, radius5, meters, sensorRotation, fixedRotation = false) {
  const inverse = new pc.Mat4().setTRS(position, rotation2, pc.Vec3.ONE).invert();
  const hits = [];
  for (const ref of refs) {
    for (const template of templates(ref, k)) {
      const hit = match2(template, inverse, frame, k, radius5);
      if (hit) hits.push(hit);
    }
  }
  hits.sort((a, b) => b.score - a.score);
  const unique = [];
  for (const h of hits) {
    if (unique.some((p) => p.point.distance(h.point) * meters < 9e-3 || (p.u - h.u) ** 2 + (p.v - h.v) ** 2 < 36)) continue;
    unique.push(h);
  }
  if (unique.length < 9) return null;
  const base = refs[0];
  for (const h of unique) {
    const delta4 = h.point.clone().sub(base.origin);
    h.X = delta4.dot(base.ex) / base.depth;
    h.Y = delta4.dot(base.ey) / base.depth;
  }
  const fit8 = fixedRotation ? null : photoPose(unique, k, frame.w * 4, frame.h * 4);
  let pose = fit8 ? { ...unpack(base, fit8), count: fit8.count, medianErrorPx: fit8.medianErrorPx } : null;
  if (sensorRotation && (!pose || Math.abs(pose.q.dot(rotation2)) < 0.9995)) {
    const constrained = rotatedPose(unique, rotation2, { p: position }, k);
    if (constrained) pose = constrained;
    else if (fixedRotation || !pose || Math.abs(pose.q.dot(rotation2)) < 0.9962) return null;
  }
  if (!pose || pose.p.clone().sub(base.origin).dot(base.normal) <= 0) return null;
  const inliers = unique.filter((h) => {
    const uv = project(pose.inv, h.point, k);
    return uv && Math.hypot(4 * uv[0] + 1 - h.u, 4 * uv[1] + 1 - h.v) < 2.7;
  });
  const sources = new Set(inliers.map((h) => h.ref)).size;
  const span2 = (key3) => Math.max(...inliers.map((h) => h[key3])) - Math.min(...inliers.map((h) => h[key3]));
  if (inliers.length < 9 || inliers.length < unique.length * 0.67 || sources < Math.min(2, refs.length) || new Set(inliers.map((h) => h.sector)).size < 3 || span2("u") < frame.w * 0.85 || span2("v") < frame.h * 0.73) return null;
  return { ...pose, source: "desk-multiview", count: inliers.length, views: sources };
}

// review:/reviews/torafugu-nabe-set/20261215-nabe-desk-b-104-106/stable-depth.mjs
var rounded = (mm3) => Math.round(mm3 * 10) / 10;
function capture(image, k, camera, stage, meters, exposure) {
  const desk2 = new LocalDesk({ captured: 0, maxPatches: 0 });
  desk2.observe(image, k, camera, stage, meters, exposure);
  return desk2.refs[0];
}
function measure(ref, image, k, camera, axis3, distance2, meters, offset3) {
  const rotation2 = camera.getRotation();
  if (Math.abs(rotation2.dot(ref.view.q)) < 0.965 || distance2 < 0.55 * ref.depth || distance2 > 1.5 * ref.depth || axis3.dot(ref.normal) < 0.44) return null;
  const position = camera.getPosition();
  const frame = sampleImage(image);
  const guesses = [0, ref.depth - distance2];
  if (Math.abs(offset3) > 10) guesses.unshift(offset3 / (1e3 * meters));
  for (const delta4 of guesses) {
    const guess = position.clone().addScaled(axis3, delta4);
    const fit8 = fitFrame([ref], frame, k, guess, rotation2, 5, meters, true, true);
    if (!fit8 || fit8.count < 11) continue;
    const tolerance2 = fit8.count >= 24 ? Math.SQRT2 : 1.25;
    if (fit8.medianErrorPx > tolerance2) continue;
    const shift = fit8.p.clone().sub(position);
    const radial = shift.dot(axis3);
    const lateral = shift.addScaled(axis3, -radial).length() * meters;
    if (lateral > 0.012 || Math.abs(radial) > 0.4 * distance2 || Math.abs(radial) * meters > 0.22) continue;
    return { mm: 1e3 * radial * meters, inliers: fit8.count, residualPx: fit8.medianErrorPx };
  }
  return null;
}
var StableDepth = class {
  constructor(log) {
    this.log = log;
    log.referencePoints = log.checks = log.accepted = 0;
    this.gap();
  }
  gap() {
    this.lastExposure = this.checkedAt = this.supportedAt = -Infinity;
    this.offset = this.target = 0;
    this.previous = null;
  }
  apply(image, k, camera, stage, meters, exposure) {
    const dt2 = Math.max(0, Math.min(100, exposure - this.lastExposure));
    this.lastExposure = exposure;
    const axis3 = camera.getPosition().clone().sub(stage.getPosition());
    const distance2 = axis3.length();
    axis3.normalize();
    const log = this.log;
    if (exposure - this.checkedAt >= 85) {
      this.checkedAt = exposure;
      if (!this.captured) {
        this.captured = true;
        this.ref = capture(image, k, camera, stage, meters, exposure);
        if (this.ref) log.referencePoints = this.ref.points.length + this.ref.reserve.length;
      } else if (this.ref) {
        const fit8 = measure(this.ref, image, k, camera, axis3, distance2, meters, this.offset);
        log.checks++;
        const previous3 = this.previous;
        this.previous = fit8 && { ...fit8, exposure };
        if (fit8 && previous3 && exposure - previous3.exposure < 260 && Math.abs(fit8.mm - previous3.mm) <= 7) {
          this.target = Math.abs(fit8.mm) < 8 ? 0 : (fit8.mm + previous3.mm) / 2;
          this.supportedAt = exposure;
          log.accepted++;
        }
      }
    }
    if (exposure - this.supportedAt > 250) this.target = 0;
    const step3 = 0.32 * dt2;
    this.offset += Math.max(-step3, Math.min(step3, this.target - this.offset));
    if (this.offset) camera.setPosition(camera.getPosition().clone().addScaled(axis3, this.offset / (1e3 * meters)));
    log.latest = {
      exposure: Math.round(exposure),
      referencePoints: log.referencePoints,
      inliers: this.previous?.inliers ?? 0,
      targetMm: rounded(this.target),
      appliedMm: rounded(this.offset),
      residualPx: this.previous?.residualPx ?? null
    };
    return log.latest;
  }
};

// review:/reviews/torafugu-nabe-set/20261211-nabe-desk-b-v085/plane-depth.mjs
var stencil = [[-2, -2], [0, -2], [2, -2], [-1, -1], [1, -1], [-2, 0], [0, 0], [2, 0], [-1, 1], [1, 1], [-2, 2], [0, 2], [2, 2]];
function sample(data, w, x2, y2) {
  const ix = Math.floor(x2), iy = Math.floor(y2), fx = x2 - ix, fy = y2 - iy, i = iy * w + ix;
  const a = data[i] + fx * (data[i + 1] - data[i]), b = data[i + w] + fx * (data[i + w + 1] - data[i + w]);
  return a + fy * (b - a);
}
function trajectory(view, previous3, k, stage, meters, x2, y2) {
  const ray3 = view.q.transformVector(new pc.Vec3((4 * x2 + 1 - k.cx) / k.fx, (k.cy - 4 * y2 - 1) / k.fy, -1));
  const den = ray3.dot(stage.up);
  if (den >= -0.12) return null;
  const range = stage.getPosition().clone().sub(view.p).dot(stage.up) / den;
  if (range * meters < 0.12 || range * meters > 1.8) return null;
  const near = previous3.inv.transformPoint(view.p.clone().addScaled(ray3, range));
  const delta4 = previous3.inv.transformVector(ray3).mulScalar(1e-3 / (meters * den));
  return [near.x, near.y, near.z, delta4.x, delta4.y, delta4.z];
}
function correspondence(feature, live, older, k, stage, meters) {
  const { x: x2, y: y2 } = feature, { w, gray } = live.frame;
  const values = stencil.map(([dx, dy]) => gray[(y2 + dy) * w + x2 + dx]);
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  const pattern = values.map((v) => v - mean), norm5 = Math.hypot(...pattern);
  if (norm5 < 14) return null;
  const paths = older.map((previous3) => stencil.map(([dx, dy]) => trajectory(live.view, previous3.view, k, stage, meters, x2 + dx, y2 + dy)));
  if (paths.some((group) => group.some((p) => p === null))) return null;
  function score(height, index) {
    const { w: w2, h, gray: gray2 } = older[index].frame;
    let sum = 0, sq = 0, cross3 = 0;
    for (let i2 = 0; i2 < stencil.length; i2++) {
      const p = paths[index][i2], z2 = p[2] + height * p[5];
      if (z2 >= -1e-3) return -1;
      const u = (k.cx - 1 - k.fx * (p[0] + height * p[3]) / z2) / 4;
      const v = (k.cy - 1 + k.fy * (p[1] + height * p[4]) / z2) / 4;
      if (u < 0 || v < 0 || u >= w2 - 1 || v >= h - 1) return -1;
      const val = sample(gray2, w2, u, v);
      sum += val;
      sq += val * val;
      cross3 += val * pattern[i2];
    }
    const energy2 = sq - sum * sum / pattern.length;
    return energy2 > 90 ? cross3 / (norm5 * Math.sqrt(energy2)) : -1;
  }
  const scores = [];
  for (let mm3 = -54; mm3 <= 54; mm3 += 3) {
    const a = score(mm3, 0), b = score(mm3, 1);
    scores.push(0.5 * (a + b) - 0.15 * Math.abs(a - b));
  }
  const peak = Math.max(...scores), i = scores.indexOf(peak);
  if (peak < 0.89 || i < 1 || i >= scores.length - 1) return null;
  if (scores.some((s, j) => Math.abs(j - i) >= 5 && s > peak - 8e-3)) return null;
  const curve = scores[i - 1] + scores[i + 1] - 2 * peak;
  const sub = curve < -1e-5 ? Math.max(-0.5, Math.min(0.5, (scores[i - 1] - scores[i + 1]) / (2 * curve))) : 0;
  return -54 + (i + sub) * 3;
}
function refinePlane(live, history4, k, stage, meters, features3, fit8) {
  const viable = history4.filter((v) => v.frame.w === live.frame.w && v.frame.h === live.frame.h && Math.abs(v.view.q.dot(live.view.q)) > 0.966 && live.view.p.distance(v.view.p) * meters >= 0.048 && live.view.p.distance(v.view.p) * meters < 0.23);
  if (viable.length < 2) return null;
  const ranked = viable.sort((a, b) => b.view.p.distance(live.view.p) - a.view.p.distance(live.view.p));
  const second = ranked.find((v) => v.view.p.distance(ranked[0].view.p) * meters > 0.023);
  if (!second) return null;
  const older = [ranked[0], second], origin = stage.getPosition(), normal = stage.up, points3 = [];
  for (const f of features3(live.frame)) {
    const ray3 = live.view.q.transformVector(new pc.Vec3((4 * f.x + 1 - k.cx) / k.fx, (k.cy - 4 * f.y - 1) / k.fy, -1));
    const den = ray3.dot(normal);
    if (den >= -0.12) continue;
    const base = origin.clone().sub(live.view.p).dot(normal) / den;
    const local = live.view.p.clone().addScaled(ray3, base).sub(origin).mulScalar(meters);
    if (local.length() < 0.135 || local.length() > 0.65) continue;
    const height = correspondence(f, live, older, k, stage, meters);
    if (height === null) continue;
    local.addScaled(ray3, 1e-3 * height / den);
    const x2 = local.dot(stage.right), z2 = local.dot(stage.forward);
    points3.push({ x: x2, z: z2, y: height * 1e-3, sector: (x2 >= 0 ? 1 : 0) + (z2 >= 0 ? 2 : 0) });
  }
  if (points3.length < 10) return null;
  const result = fit8(points3);
  return result?.inliers >= 9 && result.medianResidualMm <= 3.2 ? { ...result, method: "two-baseline-depth-sweep" } : null;
}

// review:/reviews/torafugu-nabe-set/20261211-nabe-desk-b-v085/contact.mjs
var vec2 = (x2, y2, z2) => new pc.Vec3(x2, y2, z2);
var median2 = (a) => a.slice().sort((x2, y2) => x2 - y2)[a.length >> 1];
var mm = (n) => Math.round(n * 1e3);
var rounded2 = (n) => Math.round(n * 10) / 10;
var degrees = 180 / Math.PI;
function ray(view, k, x2, y2) {
  return view.q.transformVector(vec2((4 * x2 + 1 - k.cx) / k.fx, (k.cy - 4 * y2 - 1) / k.fy, -1)).normalize();
}
function project2(view, k, point) {
  const v = view.inv.transformPoint(point);
  if (v.z >= -1e-4) return null;
  return [(k.cx - k.fx * v.x / v.z - 1) / 4, (k.cy + k.fy * v.y / v.z - 1) / 4];
}
function patchScore(f, frame, x2, y2) {
  const { gray, w, h } = frame, ix = Math.floor(x2), iy = Math.floor(y2), fx = x2 - ix, fy = y2 - iy;
  if (ix < 2 || iy < 2 || ix >= w - 3 || iy >= h - 3) return -2;
  let sum = 0, sq = 0, cross3 = 0, j = 0;
  for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
    const i = (iy + dy) * w + ix + dx;
    const v = (1 - fy) * ((1 - fx) * gray[i] + fx * gray[i + 1]) + fy * ((1 - fx) * gray[i + w] + fx * gray[i + w + 1]);
    sum += v;
    sq += v * v;
    cross3 += v * f.pattern[j++];
  }
  const e = sq - sum * sum / 25;
  return e > 40 ? cross3 / Math.sqrt(f.energy * e) : -2;
}
function outerFeatures(frame) {
  const { gray, w, h } = frame, cols2 = 8, rows2 = 8, best = new Array(cols2 * rows2);
  for (let y2 = 4; y2 < h - 4; y2 += 2) for (let x2 = 4; x2 < w - 4; x2 += 2) {
    let xx = 0, xy = 0, yy = 0;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
      const k = (y2 + j) * w + x2 + i, dx = gray[k + 1] - gray[k - 1], dy = gray[k + w] - gray[k - w];
      xx += dx * dx;
      xy += dx * dy;
      yy += dy * dy;
    }
    const score = (xx + yy - Math.hypot(xx - yy, 2 * xy)) * 0.5;
    const tile = Math.floor(y2 * rows2 / h) * cols2 + Math.floor(x2 * cols2 / w);
    if (score > 45 && (!best[tile] || score > best[tile].score)) best[tile] = { x: x2, y: y2, score };
  }
  const accepted = [];
  for (const f of best.filter(Boolean).sort((a, b) => b.score - a.score)) {
    if (accepted.some((t) => (t.x - f.x) ** 2 + (t.y - f.y) ** 2 < 14)) continue;
    const vals = [];
    let sum = 0;
    for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) {
      const v = gray[(f.y + j) * w + f.x + i];
      vals.push(v);
      sum += v;
    }
    f.pattern = vals.map((v) => v - sum / 25);
    f.energy = f.pattern.reduce((s, v) => s + v * v, 0);
    if (f.energy > 65) accepted.push(f);
  }
  return accepted;
}
function stereo(f, from, to, k, meters) {
  const u = f.ray;
  const at = (d2) => from.view.p.clone().addScaled(u, d2);
  const first = project2(to.view, k, at(f.range * 0.55)), last = project2(to.view, k, at(f.range * 1.7));
  if (!first || !last) return null;
  const dx = last[0] - first[0], dy = last[1] - first[1], len = Math.hypot(dx, dy);
  if (len < 1.3 || len > 95) return null;
  const steps = Math.ceil(len / 0.65), scores = [];
  for (let j = 0; j <= steps; j++) {
    const x2 = first[0] + dx * j / steps, y2 = first[1] + dy * j / steps;
    scores.push(patchScore(f, to.frame, x2, y2));
  }
  const best = Math.max(...scores), i = scores.indexOf(best);
  if (i < 1 || i === steps || best < 0.82 || scores.some((v2, j) => Math.abs(j - i) * len / steps > 1.75 && v2 > best - 0.055)) return null;
  const curve = scores[i - 1] + scores[i + 1] - 2 * best;
  const part = i + (curve < -2e-3 ? Math.max(-0.5, Math.min(0.5, (scores[i - 1] - scores[i + 1]) / (2 * curve))) : 0);
  const v = ray(to.view, k, first[0] + dx * part / steps, first[1] + dy * part / steps);
  const b = to.view.p.clone().sub(from.view.p), co = u.dot(v), den = 1 - co * co;
  if (den < 5e-4) return null;
  const d = (u.dot(b) - co * v.dot(b)) / den, e = co * d - v.dot(b);
  if (d <= 0 || e <= 0) return null;
  const p = at(d), q2 = to.view.p.clone().addScaled(v, e);
  return p.distance(q2) * meters < 4e-3 ? p.add(q2).mulScalar(0.5) : null;
}
function fit3(a, b, c) {
  const x2 = b.x - a.x, y2 = b.z - a.z, u = c.x - a.x, v = c.z - a.z, det = x2 * v - y2 * u;
  if (Math.abs(det) < 2e-3) return null;
  const sx = ((b.y - a.y) * v - (c.y - a.y) * y2) / det, sz = (x2 * (c.y - a.y) - u * (b.y - a.y)) / det;
  if (Math.hypot(sx, sz) > 0.4) return null;
  return { sx, sz, h: a.y - sx * a.x - sz * a.z };
}
function fitWoodPlane(points3) {
  if (points3.length < 6) return null;
  let best = [];
  const error2 = (p, m2) => Math.abs(p.y - m2.h - m2.sx * p.x - m2.sz * p.z);
  function consider(i, j, k) {
    const m2 = fit3(points3[i], points3[j], points3[k]);
    if (!m2) return;
    const inliers = points3.filter((p) => error2(p, m2) < 5e-3);
    if (inliers.length > best.length) best = inliers;
  }
  if (points3.length <= 16) {
    for (let i = 0; i < points3.length - 2; i++) for (let j = i + 1; j < points3.length - 1; j++) for (let k = j + 1; k < points3.length; k++) consider(i, j, k);
  } else {
    let state = 43791;
    const index = () => {
      state = Math.imul(state, 1664525) + 1013904223 >>> 0;
      return Math.floor(state / 4294967296 * points3.length);
    };
    for (let n = 0; n < 150; n++) consider(index(), index(), index());
  }
  if (best.length < 6 || best.length < points3.length * 0.7 || new Set(best.map((p) => p.sector)).size < 3) return null;
  const avg = (f) => best.reduce((s, p) => s + f(p), 0) / best.length, x2 = avg((p) => p.x), z2 = avg((p) => p.z), y2 = avg((p) => p.y);
  const xx = avg((p) => (p.x - x2) ** 2), zz = avg((p) => (p.z - z2) ** 2), xz = avg((p) => (p.x - x2) * (p.z - z2));
  const xy = avg((p) => (p.x - x2) * (p.y - y2)), zy = avg((p) => (p.z - z2) * (p.y - y2)), det = xx * zz - xz * xz;
  if (det < 15e-6) return null;
  const sx = (xy * zz - zy * xz) / det, sz = (zy * xx - xy * xz) / det, h = y2 - sx * x2 - sz * z2;
  if (Math.hypot(sx, sz) > 0.4) return null;
  const m = { sx, sz, h }, err = median2(best.map((p) => error2(p, m)));
  return {
    anchorAboveWoodMm: mm(-h),
    centralSilhouetteAboveWoodMm: rounded2(-h * 1e3 - 5.6),
    tiltDeg: rounded2(Math.atan(Math.hypot(sx, sz)) * degrees),
    inliers: best.length,
    sectors: new Set(best.map((p) => p.sector)).size,
    medianResidualMm: rounded2(err * 1e3)
  };
}
function independentPlane(live, history4, k, stage, meters) {
  const from = live.view, origin = stage.getPosition(), normal = stage.up;
  const options = history4.filter((v) => v.frame.w === live.frame.w && v.frame.h === live.frame.h && Math.abs(v.view.q.dot(from.q)) > 0.976 && v.view.p.distance(from.p) * meters >= 0.018 && v.view.p.distance(from.p) * meters <= 0.15);
  const nearest = options.at(-1);
  if (!nearest) return { reason: "need-independent-view" };
  const oldest = options.find((v) => v !== nearest && nearest.view.p.distance(v.view.p) * meters > 0.012);
  if (!oldest) return { reason: "need-third-view" };
  function triangulate2(corners3, first, others, limit2) {
    const points3 = [];
    for (const f of corners3) {
      f.ray = ray(from, k, f.x, f.y);
      f.range = origin.clone().sub(from.p).dot(normal) / f.ray.dot(normal);
      if (!(f.range * meters > 0.1 && f.range * meters < 2.2)) continue;
      const predicted = from.p.clone().addScaled(f.ray, f.range).sub(origin);
      if (predicted.length() * meters < 0.131 || predicted.length() * meters > 0.72) continue;
      const p = stereo(f, live, first, k, meters);
      if (!p) continue;
      let q2 = null;
      for (const b of others) {
        const point = stereo(f, live, b, k, meters);
        if (point && p.distance(point) * meters <= limit2) {
          q2 = point;
          break;
        }
      }
      if (!q2) continue;
      const d = p.add(q2).mulScalar(0.5).sub(origin).mulScalar(meters);
      const x2 = d.dot(stage.right), z2 = d.dot(stage.forward);
      if (Math.hypot(x2, z2) < 0.13) continue;
      points3.push({ x: x2, z: z2, y: d.dot(normal), sector: (x2 >= 0 ? 1 : 0) + (z2 >= 0 ? 2 : 0) });
    }
    return fitWoodPlane(points3) || { reason: "insufficient-consistent-wood", points: points3.length };
  }
  const middle = triangulate2(features(live.frame, true), nearest, [oldest], 0.016);
  if (!middle.reason) return middle;
  const byDistance = (x2, y2, d) => Math.abs(x2.view.p.distance(from.p) * meters - d) - Math.abs(y2.view.p.distance(from.p) * meters - d);
  const a = options.slice().sort((x2, y2) => byDistance(x2, y2, 0.05))[0];
  const backups = options.filter((v) => v !== a && a.view.p.distance(v.view.p) * meters > 0.014).sort((x2, y2) => byDistance(x2, y2, 0.085)).slice(0, 2);
  if (!backups.length) return middle;
  const wide = triangulate2(outerFeatures(live.frame), a, backups, 0.014);
  return wide.reason && middle.points > wide.points ? middle : wide;
}
var ContactReview = class {
  constructor(log, began) {
    this.log = log;
    this.began = began;
    this.current = null;
  }
  reset() {
    this.current = null;
    this.history = [];
    this.eye = null;
    this.latest = null;
    this.pose = null;
    this.pending = null;
  }
  gap() {
    this.history = [];
    this.latest = null;
    this.pending = null;
  }
  placed(history4, camera, stage, time) {
    this.reset();
    this.history = history4.slice(-9);
    this.eye = camera.getPosition().clone();
    this.sight = this.eye.clone().sub(stage.getPosition()).normalize();
    this.at = time;
    this.last = -Infinity;
    this.current = { placedMs: Math.round(time - this.began), anchorUp: [stage.up.x, stage.up.y, stage.up.z], initial: { status: "unmeasured" }, side: { status: "unmeasured" }, spotMarks: [], samples: [] };
    this.log.placements.push(this.current);
  }
  observe(image, k, camera, stage, meters, time, exposure, source = "native") {
    if (!this.current) return;
    const p = camera.getPosition(), delta4 = p.clone().sub(this.eye), up = stage.up;
    const sideCm = delta4.clone().addScaled(up, -delta4.dot(up)).length() * meters * 100;
    const line = p.clone().sub(stage.getPosition()).normalize();
    const angle3 = degrees * Math.acos(Math.min(1, Math.max(-1, line.dot(this.sight))));
    const phase = time - this.at <= 900 && sideCm < 6 ? "initial" : sideCm >= 8 && angle3 >= 12 ? "side" : "between";
    this.pose = { phase, sideCm: rounded2(sideCm), viewAngleDeg: rounded2(angle3), source };
    this.pending = null;
    if (time - this.last < 135) return;
    this.last = time;
    const view = { p: p.clone(), q: camera.getRotation().clone(), inv: camera.getWorldTransform().clone().invert(), time: exposure };
    const live = source === "native" ? { frame: sampleImage(image), view } : null;
    const result = live ? refinePlane(live, this.history, k, stage, meters, outerFeatures, fitWoodPlane) ?? independentPlane(live, this.history, k, stage, meters) : { reason: live ? "changing-view" : "wood-recovery-pose" };
    if (live) {
      this.history.push(live);
      this.history = this.history.filter((f) => exposure - f.view.time < 1800).slice(-12);
    }
    const row = { ...this.pose, ms: Math.round(time - this.began), ...result, status: result.reason ? "unmeasured" : "estimated" };
    this.latest = row;
    if (row.status === "estimated") this.pending = { row, raw: view, k, exposure };
    if (phase === "between") return;
    const current2 = this.current[phase];
    if (current2.status === "unmeasured" || phase === "side" && row.status === "estimated" && row.sideCm > current2.sideCm) this.current[phase] = row;
    if (this.current.samples.length < 160) this.current.samples.push(row);
  }
  rendered(camera, stage, meters, exposure, offsetMm = 0) {
    const p = this.pending;
    this.pending = null;
    if (!p || p.exposure !== exposure) return;
    const o = stage.getPosition(), up = stage.up;
    const wood = o.clone().addScaled(up, -p.row.anchorAboveWoodMm / (1e3 * meters));
    const bottom = o.clone().addScaled(up, (offsetMm - 5.6) / (1e3 * meters));
    const displayed = { inv: camera.getWorldTransform().clone().invert() };
    const a = project2(p.raw, p.k, wood), b = project2(displayed, p.k, bottom), c = project2(p.raw, p.k, bottom);
    if (a && b && c) {
      p.row.silhouetteToWoodPx = [rounded2(4 * (b[0] - a[0])), rounded2(4 * (b[1] - a[1]))];
      p.row.displayCameraShiftPx = [rounded2(4 * (b[0] - c[0])), rounded2(4 * (b[1] - c[1]))];
    }
  }
  mark(time) {
    if (this.current && this.current.spotMarks.length < 24) this.current.spotMarks.push({ ms: Math.round(time - this.began), ...this.pose, woodEstimate: this.latest });
  }
};

// review:/reviews/torafugu-nabe-set/20261211-nabe-desk-b-v085/height.mjs
var median3 = (values) => {
  const sorted = values.slice().sort((a, b) => a - b), middle = sorted.length >> 1;
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
};
var round = (v) => Math.round(v * 10) / 10;
var GroundedContact = class extends ContactReview {
  reset() {
    super.reset();
    this.offset = 0;
    this.samples = [];
    this.lastAccepted = null;
    this.lastRender = null;
    this.target = 0;
    this.recent = [];
  }
  gap() {
    super.gap();
    this.samples = [];
    this.target = this.offset;
    this.lastAccepted = null;
  }
  observe(image, k, camera, stage, meters, time, exposure, source = "native") {
    super.observe(image, k, camera, stage, meters, time, exposure, source);
    if (!this.current) return;
    const row = this.pending?.row;
    if (!row || source !== "native" || row.inliers < 6 || row.sectors < 3 || row.medianResidualMm > 3.5) return;
    const height = row.centralSilhouetteAboveWoodMm;
    if (!Number.isFinite(height) || Math.abs(height) > 40) return;
    const eye = camera.getPosition().clone();
    this.samples = this.samples.filter((s) => exposure - s.exposure <= 2e3 && exposure > s.exposure);
    this.samples.push({ height, eye, exposure });
    if (this.samples.length < 3) return;
    const readings = this.samples.slice(-9);
    const center = median3(readings.map((s) => s.height));
    const agreeing = readings.filter((s) => Math.abs(s.height - center) <= 4.5);
    if (agreeing.length < 3 || agreeing.length < readings.length * 0.65) return;
    if (agreeing.at(-1).exposure - agreeing[0].exposure < 240 || !agreeing.some((s) => s.eye.distance(eye) * meters > 0.012)) return;
    const target = -agreeing.reduce((sum, s) => sum + s.height, 0) / agreeing.length;
    if (Math.abs(target - this.target) > 1.7) this.target = Math.max(-32, Math.min(32, target));
    this.lastAccepted = exposure;
    row.consensusTargetMm = round(this.target);
  }
  renderDish(camera, stage, dish, meters, exposure) {
    if (!this.current) return;
    if (this.dish !== dish) {
      this.dish = dish;
      this.rest = dish.getLocalPosition().clone();
    }
    const dt2 = this.lastRender == null ? 0 : Math.max(0, Math.min(100, exposure - this.lastRender));
    this.lastRender = exposure;
    if (this.lastAccepted != null && exposure - this.lastAccepted < 300) {
      const step3 = 0.048 * dt2;
      this.offset += Math.max(-step3, Math.min(step3, this.target - this.offset));
    }
    const scale = stage.getWorldTransform().getScale().y * meters;
    if (scale > 0) dish.setLocalPosition(this.rest.x, this.rest.y + this.offset / (1e3 * scale), this.rest.z);
    const row = this.pending?.row;
    if (row) {
      row.appliedHeightMm = round(this.offset);
      row.displayedBottomAboveWoodMm = round(row.centralSilhouetteAboveWoodMm + this.offset);
    }
    super.rendered(camera, stage, meters, exposure, this.offset);
    if (this.latest && this.latest !== this.lastLogged) {
      this.lastLogged = this.latest;
      this.recent.push({
        ms: this.latest.ms,
        source: this.latest.source,
        phase: this.latest.phase,
        rawBottomMm: this.latest.centralSilhouetteAboveWoodMm ?? null,
        appliedMm: round(this.offset),
        displayedBottomMm: this.latest.displayedBottomAboveWoodMm ?? null
      });
      if (this.recent.length > 14) this.recent.shift();
      for (const mark2 of this.current.spotMarks) {
        const age = this.latest.ms - mark2.ms;
        if (age > 0 && age <= 1500 && mark2.after.length < 16) mark2.after.push(this.recent.at(-1));
      }
    }
    this.current.appliedHeightMm = round(this.offset);
  }
  mark(time, kind = "floating") {
    if (!this.current || this.current.spotMarks.length >= 24) return;
    super.mark(time);
    Object.assign(this.current.spotMarks.at(-1), { kind, appliedMm: round(this.offset), before: this.recent.slice(), after: [] });
  }
};

// review:/reviews/torafugu-nabe-set/20261211-nabe-desk-b-086-088/side-contact.mjs
var rounded3 = (value) => Math.round(value * 10) / 10;
var SideContact = class extends GroundedContact {
  reset() {
    super.reset();
    this.clearSide();
  }
  gap() {
    super.gap();
    this.clearSide();
  }
  clearSide() {
    this.sideSupport = null;
    this.sideSince = null;
    this.floor = null;
    this.release = false;
    this.releasing = false;
    this.supportedDown = false;
    this.positive = [];
    this.opposite = 0;
  }
  observe(image, k, camera, stage, meters, time, exposure, source = "native") {
    super.observe(image, k, camera, stage, meters, time, exposure, source);
    if (!this.current) return;
    this.updateSide(this.pose, this.pending?.row, exposure);
  }
  updateSide(pose, row, exposure) {
    if (pose?.phase !== "side" || pose.source !== "native") {
      this.clearSide();
      return;
    }
    this.sideSince ??= exposure;
    if (row && row.inliers >= 6 && row.sectors >= 3 && row.medianResidualMm <= 3.5 && Number.isFinite(row.centralSilhouetteAboveWoodMm) && Math.abs(row.centralSilhouetteAboveWoodMm) <= 40) {
      const raw = row.centralSilhouetteAboveWoodMm;
      if (raw > 2) {
        this.opposite = 0;
        this.positive = this.positive.filter((p) => exposure - p.time <= 1400 && Math.abs(p.raw - raw) <= 4);
        this.positive.push({ time: exposure, raw });
        if (this.positive.length >= 2 && exposure - this.positive[0].time >= 120) {
          this.supportedDown = true;
        }
        this.floor = null;
      } else {
        this.opposite++;
        this.positive = [];
        if (!this.supportedDown || this.opposite >= 2) {
          this.supportedDown = false;
          this.floor = 0;
        }
      }
      this.sideSupport = { at: exposure, side: pose.sideCm, angle: pose.viewAngleDeg };
      this.release = this.floor !== null && this.offset < this.floor - 0.35;
    } else {
      const last = this.sideSupport;
      const changed = !last || Math.abs(pose.sideCm - last.side) > 2 || Math.abs(pose.viewAngleDeg - last.angle) > 3;
      if (changed && exposure - (last?.at ?? this.sideSince) >= 650) {
        this.floor = this.supportedDown ? null : 0;
        this.release = this.floor !== null && this.offset < this.floor - 0.35;
      }
    }
    if (this.floor !== null) this.target = Math.max(this.floor, this.target);
    if (this.release) {
      const diag = this.current.sideCorrection ??= { releases: 0, maxLiftMm: 0 };
      if (!this.releasing) diag.releases++;
    }
    this.releasing = this.release;
    if (row) row.sideFloorMm = this.floor === null ? null : rounded3(this.floor);
  }
  renderDish(camera, stage, dish, meters, exposure) {
    if (!this.current) return;
    if (this.release && this.floor !== null && this.offset < this.floor) {
      const dt2 = this.lastRender == null ? 0 : Math.max(0, Math.min(100, exposure - this.lastRender));
      const lift = Math.min(this.floor - this.offset, 0.024 * dt2);
      this.offset += lift;
      const diag = this.current.sideCorrection;
      if (diag) diag.maxLiftMm = Math.max(diag.maxLiftMm, rounded3(lift));
      this.lastRender = exposure;
    }
    super.renderDish(camera, stage, dish, meters, exposure);
  }
};

// review:/reviews/torafugu-nabe-set/20261212-nabe-desk-b-095-097/view-contact.mjs
var ViewContact = class extends SideContact {
  updateSide(pose, row, exposure) {
    super.updateSide(pose, row, exposure);
    const last = this.sideSupport;
    if (!last || !this.supportedDown || pose?.phase !== "side" || pose.source !== "native") return;
    if (exposure - last.at < 1e3 || this.offset >= -0.35) return;
    if (Math.abs(pose.sideCm - last.side) <= 2 && Math.abs(pose.viewAngleDeg - last.angle) <= 3) return;
    this.supportedDown = false;
    this.positive = [];
    this.floor = 0;
    this.target = Math.max(0, this.target);
    const diag = this.current.sideCorrection ??= { releases: 0, maxLiftMm: 0 };
    if (!this.releasing) diag.releases++;
    this.releasing = this.release = true;
    if (row) row.sideFloorMm = 0;
  }
};

// review:/reviews/torafugu-nabe-set/20261212-nabe-desk-b-098-100/low-contact.mjs
var LowContact = class extends ViewContact {
  reset() {
    super.reset();
    this.lowSample = null;
  }
  gap() {
    super.gap();
    this.lowSample = null;
  }
  observe(image, k, camera, stage, meters, time, exposure, source = "native") {
    super.observe(image, k, camera, stage, meters, time, exposure, source);
    const row = this.pending?.row, eye = camera.getPosition();
    const line = eye.clone().sub(stage.getPosition()).normalize();
    if (!row || source !== "native" || line.dot(stage.up) > 0.63) return;
    const height = row.centralSilhouetteAboveWoodMm;
    if (!(height < -3 && height >= -32 && row.inliers >= 8 && row.sectors >= 3 && row.medianResidualMm <= 2.5)) return;
    const previous3 = this.lowSample;
    this.lowSample = { height, time: exposure, eye: eye.clone() };
    const repeated = previous3 && exposure - previous3.time >= 120 && exposure - previous3.time <= 650 && previous3.eye.distance(eye) * meters >= 0.018 && Math.abs(height - previous3.height) <= 2.5;
    const stereo2 = row.method === "two-baseline-depth-sweep" && row.inliers >= 14 && row.sectors === 4 && row.medianResidualMm <= 1.8;
    if (!repeated && !stereo2) return;
    this.target = repeated ? -(height + previous3.height) / 2 : -height;
    this.lastAccepted = exposure;
    row.obliqueLiftTargetMm = this.target;
  }
};

// review:/reviews/torafugu-nabe-set/20261215-nabe-desk-b-104-106/stable-contact.mjs
var silhouetteMm = -5.6;
var round2 = (value) => Math.round(value * 10) / 10;
function referencePoints(reference2, stage, k, meters, contactMm) {
  const { view, frame } = reference2;
  const points3 = [];
  const vertical = stage.up;
  const distance2 = stage.getPosition().clone().sub(view.p).dot(vertical) + (silhouetteMm + contactMm) / (1e3 * meters);
  for (let y2 = 5; y2 < frame.h - 4; y2 += 4) {
    for (let x2 = 5; x2 < frame.w - 4; x2 += 4) {
      const ray3 = view.p.clone().set((x2 * 4 + 1 - k.cx) / k.fx, (k.cy - y2 * 4 - 1) / k.fy, -1);
      view.q.transformVector(ray3, ray3);
      const depth = distance2 / ray3.dot(vertical);
      if (!(depth * meters > 0.1 && depth * meters < 2)) continue;
      const point = view.p.clone().addScaled(ray3, depth);
      const radius5 = point.distance(stage.getPosition()) * meters;
      if (radius5 < 0.13 || radius5 > 0.55) continue;
      const sector = (x2 >= frame.w / 2 ? 1 : 0) + (y2 >= frame.h / 2 ? 2 : 0);
      points3.push({ point, sector, gray: frame.gray[y2 * frame.w + x2] });
    }
  }
  return points3;
}
function correlation(points3, direction, height, frame, k) {
  const { gray, w, h } = frame;
  let n = 0, a = 0, b = 0, aa = 0, bb = 0, ab = 0;
  for (const { p, ref } of points3) {
    const z2 = p.z + direction.z * height;
    if (z2 >= 0) continue;
    const x2 = (k.cx - 1 - k.fx * (p.x + direction.x * height) / z2) / 4;
    const y2 = (k.cy - 1 + k.fy * (p.y + direction.y * height) / z2) / 4;
    if (x2 < 0 || y2 < 0 || x2 >= w - 1 || y2 >= h - 1) continue;
    const left = Math.floor(x2), top = Math.floor(y2);
    const u = x2 - left, v = y2 - top, i = top * w + left;
    const upper = gray[i] + u * (gray[i + 1] - gray[i]);
    const lower = gray[i + w] + u * (gray[i + w + 1] - gray[i + w]);
    const value = upper + v * (lower - upper);
    a += value;
    b += ref;
    aa += value * value;
    bb += ref * ref;
    ab += value * ref;
    n++;
  }
  if (n < 15) return -1;
  const varA = aa - a * a / n, varB = bb - b * b / n;
  if (Math.min(varA, varB) < 8 * n) return -1;
  return (ab - a * b / n) / Math.sqrt(varA * varB);
}
function matchedHeight(points3, live, stage, k, meters, contactMm) {
  const inverse = live.view.inv;
  const direction = inverse.transformVector(stage.up).mulScalar(1e-3 / meters);
  const sectors = [[], [], [], []];
  for (const { point, sector, gray } of points3) {
    sectors[sector].push({ p: inverse.transformPoint(point), ref: gray });
  }
  const estimates = [];
  for (const sector of sectors) {
    const scores = [];
    for (let mm3 = -8; mm3 <= 40; mm3 += 2) {
      scores.push(correlation(sector, direction, mm3 - contactMm, live.frame, k));
    }
    const best = Math.max(...scores), index = scores.indexOf(best);
    if (best < 0.53 || index === 0 || index === scores.length - 1) continue;
    if (scores.some((s, i) => Math.abs(i - index) >= 4 && s > best - 0.055)) continue;
    estimates.push(2 * index - 8);
  }
  if (estimates.length < 2) return null;
  estimates.sort((x2, y2) => x2 - y2);
  const center = estimates[estimates.length >> 1];
  const close = estimates.filter((x2) => Math.abs(x2 - center) <= 4);
  if (close.length < 2 || close.length * 2 <= estimates.length) return null;
  return close.reduce((a, b) => a + b, 0) / close.length;
}
var StableContact = class extends LowContact {
  reset() {
    super.reset();
    this.reference = null;
    this.points = null;
    this.previousMatch = null;
    this.contactMm = 0;
  }
  gap() {
    super.gap();
    this.previousMatch = null;
  }
  observe(image, k, camera, stage, meters, time, exposure, source = "native") {
    super.observe(image, k, camera, stage, meters, time, exposure, source);
    if (!this.current || source !== "native") return;
    const live = this.history.at(-1);
    if (!live || live.view.time !== exposure) return;
    if (!this.reference) {
      this.reference = live;
      return;
    }
    const row = this.pending?.row;
    if (!this.points && this.pose.viewAngleDeg < 15 && Number.isFinite(row?.consensusTargetMm)) {
      this.contactMm = row.consensusTargetMm;
    }
    if (Math.max(this.target, this.offset) < 5) return;
    this.points ??= referencePoints(this.reference, stage, k, meters, this.contactMm);
    const matched = matchedHeight(this.points, live, stage, k, meters, this.contactMm);
    if (matched === null) return;
    const last = this.previousMatch;
    this.previousMatch = { exposure, matched };
    if (!last || exposure - last.exposure > 500 || Math.abs(matched - last.matched) > 5) return;
    const limit2 = Math.max(0, (matched + last.matched) / 2);
    if (this.target <= limit2 + 1) return;
    this.target = limit2;
    this.lastAccepted = exposure;
    const log = this.current.heightGuard ??= { updates: 0 };
    log.updates++;
    log.lastMs = Math.round(time - this.began);
    log.lastTargetMm = round2(limit2);
    if (row) row.referenceHeightMm = round2(limit2);
  }
};

// review:/reviews/torafugu-nabe-set/20261209-nabe-desk-b-082-084/wood-patches.mjs
var clamp = (x2, lo, hi) => Math.max(lo, Math.min(hi, x2));
var offset = [[-4, -4], [0, -4], [4, -4], [-2, -2], [2, -2], [-4, 0], [0, 0], [4, 0], [-2, 2], [2, 2], [-4, 4], [0, 4], [4, 4]];
function light2(image, x2, y2) {
  if (x2 < 0 || y2 < 0 || x2 >= image.width - 1 || y2 >= image.height - 1) return NaN;
  const i = Math.floor(x2), j = Math.floor(y2), u = x2 - i, v = y2 - j, k = 4 * (j * image.width + i), stride6 = 4 * image.width, p = image.data;
  return (1 - v) * ((1 - u) * p[k + 1] + u * p[k + 5]) + v * ((1 - u) * p[k + stride6 + 1] + u * p[k + stride6 + 5]);
}
function project3(p, k) {
  if (p.z >= 0) return null;
  return { x: k.cx - k.fx * p.x / p.z, y: k.cy + k.fy * p.y / p.z };
}
function seed(image, k, camera, stage, sites3 = null) {
  const eye = camera.getPosition(), up = stage.up, anchor = stage.getPosition(), height = anchor.clone().sub(eye).dot(up);
  const world3 = camera.getWorldTransform(), view = world3.clone().invert(), center = project3(view.transformPoint(anchor), k);
  if (!center) return [];
  const refs = [];
  for (const [cx, cy] of sites3 || [-1, 0, 1].flatMap((row) => [-1.5, -0.5, 0.5, 1.5].map((col) => [center.x + col * image.width * 0.095, center.y + row * image.height * 0.09]))) {
    let best = null, energy2 = 0;
    for (const dy of [-6, 0, 6]) for (const dx of [-6, 0, 6]) {
      const x2 = Math.round(cx) + dx, y2 = Math.round(cy) + dy;
      const values = offset.map(([a, b]) => light2(image, x2 + a, y2 + b)), mean = values.reduce((a, b) => a + b, 0) / values.length;
      const contrast = values.map((v) => v - mean), sum = contrast.reduce((a, b) => a + b * b, 0);
      if (sum > energy2 && sum > values.length * 5 ** 2) {
        best = { x: x2, y: y2, contrast, sum };
        energy2 = sum;
      }
    }
    if (!best) continue;
    const points3 = offset.map(([a, b]) => {
      const ray3 = world3.transformVector(new pc.Vec3((best.x + a - k.cx) / k.fx, (k.cy - best.y - b) / k.fy, -1));
      const distance2 = height / ray3.dot(up);
      if (!Number.isFinite(distance2) || distance2 <= 0 || distance2 > 3 * eye.distance(anchor)) return null;
      return eye.clone().add(ray3.mulScalar(distance2));
    });
    if (points3.every(Boolean)) refs.push({ points: points3, contrast: best.contrast, energy: best.sum });
  }
  return refs;
}
function matchPoint(ref, image, k, view) {
  const pixels = ref.points.map((p) => project3(view.transformPoint(p), k));
  if (pixels.some((p) => !p || p.x < 17 || p.y < 17 || p.x > image.width - 18 || p.y > image.height - 18)) return null;
  function score(dx2, dy2) {
    let dot12 = 0, sum = 0, square = 0;
    for (let i = 0; i < pixels.length; i++) {
      const p = pixels[i], v = light2(image, p.x + dx2, p.y + dy2);
      sum += v;
      square += v * v;
      dot12 += v * ref.contrast[i];
    }
    const energy2 = square - sum * sum / pixels.length;
    return energy2 > 60 ? dot12 / Math.sqrt(energy2 * ref.energy) : -1;
  }
  const choices = [];
  for (let dy2 = -12; dy2 <= 12; dy2 += 2) for (let dx2 = -12; dx2 <= 12; dx2 += 2) choices.push({ dx: dx2, dy: dy2, s: score(dx2, dy2) });
  let best = choices.reduce((a, b) => a.s > b.s ? a : b);
  const coarse = best;
  for (let dy2 = -1; dy2 <= 1; dy2++) for (let dx2 = -1; dx2 <= 1; dx2++) {
    const x3 = coarse.dx + dx2, y3 = coarse.dy + dy2, s = score(x3, y3);
    if (s > best.s) best = { dx: x3, dy: y3, s };
  }
  if (best.s < 0.84 || choices.some((v) => Math.hypot(v.dx - best.dx, v.dy - best.dy) > 4 && v.s > best.s - 0.065)) return null;
  if (best.s >= 1 - 1e-5) return { ...pixels[6], dx: best.dx, dy: best.dy };
  function peakOffset(before, after) {
    const curvature = before - 2 * best.s + after;
    if (curvature >= -1e-5 || before > best.s || after > best.s) return 0;
    return clamp(0.5 * (before - after) / curvature, -0.5, 0.5);
  }
  const x2 = best.dx, y2 = best.dy;
  const dx = x2 + peakOffset(score(x2 - 1, y2), score(x2 + 1, y2));
  const dy = y2 + peakOffset(score(x2, y2 - 1), score(x2, y2 + 1));
  return { ...pixels[6], dx, dy };
}

// review:/reviews/torafugu-nabe-set/20261208-nabe-desk-b-076-078/steady.mjs
var clamp2 = (x2, lo, hi) => Math.max(lo, Math.min(hi, x2));
var offset2 = [[-4, -4], [0, -4], [4, -4], [-2, -2], [2, -2], [-4, 0], [0, 0], [4, 0], [-2, 2], [2, 2], [-4, 4], [0, 4], [4, 4]];
function light3(image, x2, y2) {
  if (x2 < 0 || y2 < 0 || x2 >= image.width - 1 || y2 >= image.height - 1) return NaN;
  const i = Math.floor(x2), j = Math.floor(y2), u = x2 - i, v = y2 - j, k = 4 * (j * image.width + i), stride6 = 4 * image.width, p = image.data;
  return (1 - v) * ((1 - u) * p[k + 1] + u * p[k + 5]) + v * ((1 - u) * p[k + stride6 + 1] + u * p[k + stride6 + 5]);
}
function project4(p, k) {
  if (p.z >= 0) return null;
  return { x: k.cx - k.fx * p.x / p.z, y: k.cy + k.fy * p.y / p.z };
}
function median4(numbers) {
  numbers.sort((a, b) => a - b);
  return numbers[numbers.length >> 1];
}
function seed2(image, k, camera, stage, sites3 = null) {
  const eye = camera.getPosition(), up = stage.up, anchor = stage.getPosition(), height = anchor.clone().sub(eye).dot(up);
  const world3 = camera.getWorldTransform(), view = world3.clone().invert(), center = project4(view.transformPoint(anchor), k);
  if (!center) return [];
  const refs = [];
  for (const [cx, cy] of sites3 || [-1, 0, 1].flatMap((row) => [-1.5, -0.5, 0.5, 1.5].map((col) => [center.x + col * image.width * 0.095, center.y + row * image.height * 0.09]))) {
    let best = null, energy2 = 0;
    for (const dy of [-6, 0, 6]) for (const dx of [-6, 0, 6]) {
      const x2 = Math.round(cx) + dx, y2 = Math.round(cy) + dy;
      const values = offset2.map(([a, b]) => light3(image, x2 + a, y2 + b)), mean = values.reduce((a, b) => a + b, 0) / values.length;
      const contrast = values.map((v) => v - mean), sum = contrast.reduce((a, b) => a + b * b, 0);
      if (sum > energy2 && sum > values.length * 5 ** 2) {
        best = { x: x2, y: y2, contrast, sum };
        energy2 = sum;
      }
    }
    if (!best) continue;
    const points3 = offset2.map(([a, b]) => {
      const ray3 = world3.transformVector(new pc.Vec3((best.x + a - k.cx) / k.fx, (k.cy - best.y - b) / k.fy, -1));
      const distance2 = height / ray3.dot(up);
      if (!Number.isFinite(distance2) || distance2 <= 0 || distance2 > 3 * eye.distance(anchor)) return null;
      return eye.clone().add(ray3.mulScalar(distance2));
    });
    if (points3.every(Boolean)) refs.push({ points: points3, contrast: best.contrast, energy: best.sum });
  }
  return refs;
}
function matchPoint2(ref, image, k, view) {
  const pixels = ref.points.map((p) => project4(view.transformPoint(p), k));
  if (pixels.some((p) => !p || p.x < 17 || p.y < 17 || p.x > image.width - 18 || p.y > image.height - 18)) return null;
  function score(dx2, dy2) {
    let dot12 = 0, sum = 0, square = 0;
    for (let i = 0; i < pixels.length; i++) {
      const p = pixels[i], v = light3(image, p.x + dx2, p.y + dy2);
      sum += v;
      square += v * v;
      dot12 += v * ref.contrast[i];
    }
    const energy2 = square - sum * sum / pixels.length;
    return energy2 > 60 ? dot12 / Math.sqrt(energy2 * ref.energy) : -1;
  }
  const choices = [];
  for (let dy2 = -12; dy2 <= 12; dy2 += 2) for (let dx2 = -12; dx2 <= 12; dx2 += 2) choices.push({ dx: dx2, dy: dy2, s: score(dx2, dy2) });
  let best = choices.reduce((a, b) => a.s > b.s ? a : b);
  const coarse = best;
  for (let dy2 = -1; dy2 <= 1; dy2++) for (let dx2 = -1; dx2 <= 1; dx2++) {
    const x3 = coarse.dx + dx2, y3 = coarse.dy + dy2, s = score(x3, y3);
    if (s > best.s) best = { dx: x3, dy: y3, s };
  }
  if (best.s < 0.84 || choices.some((v) => Math.hypot(v.dx - best.dx, v.dy - best.dy) > 4 && v.s > best.s - 0.065)) return null;
  if (best.s >= 1 - 1e-5) return { ...pixels[6], dx: best.dx, dy: best.dy };
  function peakOffset(before, after) {
    const curvature = before - 2 * best.s + after;
    if (curvature >= -1e-5 || before > best.s || after > best.s) return 0;
    return clamp2(0.5 * (before - after) / curvature, -0.5, 0.5);
  }
  const x2 = best.dx, y2 = best.dy;
  const dx = x2 + peakOffset(score(x2 - 1, y2), score(x2 + 1, y2));
  const dy = y2 + peakOffset(score(x2, y2 - 1), score(x2, y2 + 1));
  return { ...pixels[6], dx, dy };
}
function correction(refs, image, k, camera, center) {
  const view = camera.getWorldTransform().clone().invert();
  const matches = refs.map((r) => matchPoint2(r, image, k, view)).filter(Boolean);
  if (matches.length < 4) return null;
  const dx = median4(matches.map((r) => r.dx)), dy = median4(matches.map((r) => r.dy));
  const good = matches.filter((r) => Math.hypot(r.dx - dx, r.dy - dy) < 3.5);
  if (good.length < 4 || good.length < matches.length * 0.65) return null;
  const avg = (field) => good.reduce((s, r) => s + r[field], 0) / good.length;
  const x2 = avg("x"), y2 = avg("y"), u = avg("dx"), v = avg("dy");
  let variance = 0, cov = 0;
  for (const r of good) {
    variance += (r.x - x2) ** 2 + (r.y - y2) ** 2;
    cov += (r.x - x2) * (r.dx - u) + (r.y - y2) * (r.dy - v);
  }
  const zoom = variance / good.length > 26 ** 2 ? clamp2(cov / variance, -0.025, 0.025) : 0;
  const target = project4(center, k);
  if (!target) return null;
  const shiftX = u + zoom * (target.x - x2), shiftY = v + zoom * (target.y - y2);
  const d = -center.z;
  return camera.getRotation().transformVector(new pc.Vec3(-shiftX * d / k.fx + zoom * center.x, shiftY * d / k.fy + zoom * center.y, zoom * center.z));
}
var SteadyView = class {
  reset() {
    this.position = null;
    this.refs = [];
    this.bias = new pc.Vec3();
    this.last = 0;
    this.lastMatch = 0;
    this.matches = 0;
  }
  constructor() {
    this.reset();
  }
  seedEdges(image, k, camera, stage, meters) {
    if (!(meters > 0)) return [];
    const view = camera.getWorldTransform().clone().invert();
    const used = this.refs.map((r) => project4(view.transformPoint(r.points[6]), k));
    const anchor = stage.getPosition();
    return [-1, 1].map((sign) => {
      const rim = anchor.clone().addScaled(stage.right, sign * 0.125 / meters);
      const edge = project4(view.transformPoint(rim), k);
      const center = project4(view.transformPoint(anchor), k);
      if (!edge || !center) return null;
      const length2 = Math.hypot(edge.x - center.x, edge.y - center.y);
      if (length2 < 1) return null;
      for (const d of [14, 23, 32]) {
        const site = [edge.x + d * (edge.x - center.x) / length2, edge.y + d * (edge.y - center.y) / length2];
        const ref = seed2(image, k, camera, stage, [site])[0];
        if (!ref) continue;
        const px = project4(view.transformPoint(ref.points[6]), k);
        if (used.every((p) => Math.hypot(px.x - p.x, px.y - p.y) > 13)) {
          used.push(px);
          return { rim, ref };
        }
      }
      return null;
    });
  }
  recordEdges(image, k, camera, rawView, audit, now, corrected) {
    const view = camera.getWorldTransform().clone().invert(), log = audit.log;
    log.frames++;
    const rounded5 = (n) => Math.round(n * 100) / 100;
    const sides = (this.edges || []).map((side) => {
      if (!side) return null;
      const found = matchPoint2(side.ref, image, k, view), orig = project4(rawView.transformPoint(side.ref.points[6]), k);
      const rim = project4(view.transformPoint(side.rim), k);
      if (!found || !orig || !rim) return null;
      return {
        rim: [rounded5(rim.x), rounded5(rim.y)],
        wood: [rounded5(found.x + found.dx), rounded5(found.y + found.dy)],
        rawError: [rounded5(found.x + found.dx - orig.x), rounded5(found.y + found.dy - orig.y)],
        displayError: [rounded5(found.dx), rounded5(found.dy)]
      };
    });
    if (sides.some(Boolean)) log.paired++;
    if (log.samples.length < 420) log.samples.push({
      exposureMs: rounded5(audit.exposure),
      renderMs: rounded5(now),
      aligned: corrected,
      left: sides[0] || null,
      right: sides[1] || null
    });
  }
  apply(image, k, camera, stage, now, audit) {
    const rawView = audit?.log ? camera.getWorldTransform().clone().invert() : null;
    const raw = camera.getPosition().clone(), rotation2 = camera.getRotation().clone(), anchor = stage.getPosition();
    const depth = Math.max(1e-6, raw.distance(anchor));
    if (!this.position || now - this.last > 220) {
      this.position = raw;
      this.rotation = rotation2;
      this.last = now;
      this.lastMatch = now;
      this.bias.set(0, 0, 0);
      this.refs = seed2(image, k, camera, stage);
      this.edges = audit ? this.seedEdges(image, k, camera, stage, audit.meters) : [];
      return;
    }
    const dt2 = clamp2((now - this.last) / 1e3, 6e-3, 0.12);
    this.last = now;
    const q2 = this.rotation, dot12 = Math.abs(q2.x * rotation2.x + q2.y * rotation2.y + q2.z * rotation2.z + q2.w * rotation2.w);
    const motion = raw.distance(this.position) / depth + 2 * Math.acos(Math.min(1, dot12));
    const tau = 0.01 + 0.078 / (1 + (motion / 0.018) ** 2);
    const gain = 1 - Math.exp(-dt2 / tau);
    this.position.lerp(this.position, raw, gain);
    this.rotation.slerp(this.rotation, rotation2, gain);
    camera.setPosition(this.position);
    camera.setRotation(this.rotation);
    const center = camera.getWorldTransform().clone().invert().transformPoint(anchor);
    const target = correction(this.refs, image, k, camera, center);
    if (target) {
      this.bias.lerp(this.bias, target, 0.92);
      this.lastMatch = now;
      this.matches++;
    } else {
      this.bias.mulScalar(Math.exp(-dt2 / 0.085));
    }
    camera.setPosition(this.position.clone().add(this.bias));
    if (rawView) this.recordEdges(image, k, camera, rawView, audit, now, !!target);
    if (!target && now - this.lastMatch > 380) {
      this.refs = seed2(image, k, camera, stage);
      this.edges = audit ? this.seedEdges(image, k, camera, stage, audit.meters) : [];
      this.lastMatch = now;
    }
  }
};

// review:/reviews/torafugu-nabe-set/20261209-nabe-desk-b-082-084/tangent-steady.mjs
var median5 = (v) => v.slice().sort((a, b) => a - b)[v.length >> 1];
var clamp3 = (x2, a, b) => Math.min(b, Math.max(a, x2));
function onPlane(k, camera, stage, x2, y2) {
  const p = camera.getPosition(), normal = stage.up;
  const ray3 = camera.getRotation().transformVector(new pc.Vec3((x2 - k.cx) / k.fx, (k.cy - y2) / k.fy, -1));
  const d = stage.getPosition().clone().sub(p).dot(normal) / ray3.dot(normal);
  return d > 0 && d < 3.5 * p.distance(stage.getPosition()) ? p.clone().addScaled(ray3, d) : null;
}
function acquire(image, k, camera, stage, meters) {
  const grid = [[], [], [], []], view = camera.getWorldTransform().clone().invert();
  const origin = stage.getPosition(), w = image.width, h = image.height;
  const sites3 = [];
  for (let j = 0; j < 6; j++) for (let i = 0; i < 6; i++) sites3.push([w * (0.07 + i * 0.172), h * (0.07 + j * 0.172)]);
  for (const ref of seed(image, k, camera, stage, sites3)) {
    const world3 = ref.points[6], d = world3.clone().sub(origin);
    const x2 = d.dot(stage.right), z2 = d.dot(stage.forward), radius5 = Math.hypot(x2, z2) * meters;
    if (radius5 < 0.132 || radius5 > 0.56) continue;
    const sector = Math.abs(x2) > Math.abs(z2) ? x2 > 0 ? 0 : 1 : z2 > 0 ? 2 : 3;
    grid[sector].push({ ref, world: world3, sector, xy: project3(view.transformPoint(world3), k) });
  }
  const fit8 = [], test = [];
  for (const group of grid) {
    group.sort((a, b) => b.ref.energy - a.ref.energy);
    const used = [];
    for (const pick of group) {
      if (used.some((a) => Math.hypot(a.xy.x - pick.xy.x, a.xy.y - pick.xy.y) < 18)) continue;
      used.push(pick);
      if (used.length === 2) test.push(pick);
      else fit8.push(pick);
      if (used.length === 4) break;
    }
  }
  return { fit: fit8, test };
}
function consensus(refs, image, k, camera, stage, meters) {
  const view = camera.getWorldTransform().clone().invert(), found = [];
  for (const v of refs) {
    const h = matchPoint(v.ref, image, k, view);
    if (!h) continue;
    const p = onPlane(k, camera, stage, h.x + h.dx, h.y + h.dy);
    if (!p) continue;
    const d2 = v.world.clone().sub(p).mulScalar(meters);
    found.push({ sector: v.sector, x: d2.dot(stage.right), z: d2.dot(stage.forward), xy: v.xy });
  }
  if (found.length < 3) return null;
  const x2 = median5(found.map((m) => m.x)), z2 = median5(found.map((m) => m.z));
  const d = stage.getPosition().distance(camera.getPosition()) * meters;
  const tol = clamp3(2.2 * d / k.fx, 12e-4, 4e-3);
  const ok = found.filter((p) => Math.hypot(p.x - x2, p.z - z2) <= tol);
  if (ok.length < 3 || ok.length < found.length * 0.65 || new Set(ok.map((v) => v.sector)).size < 2 || !ok.some((a) => ok.some((b) => Math.hypot(a.xy.x - b.xy.x, a.xy.y - b.xy.y) > image.width * 0.22))) return null;
  const weight = (p) => 1 / (1 + ((p.x - x2) ** 2 + (p.z - z2) ** 2) / tol ** 2);
  const weightSum = ok.reduce((sum, p) => sum + weight(p), 0);
  const dx = ok.reduce((sum, p) => sum + weight(p) * p.x, 0) / weightSum;
  const dz = ok.reduce((sum, p) => sum + weight(p) * p.z, 0) / weightSum;
  if (Math.hypot(dx, dz) > 0.011) return null;
  const target = stage.right.clone().mulScalar(dx / meters).addScaled(stage.forward, dz / meters);
  target.spread = median5(ok.map((p) => Math.hypot(p.x - dx, p.z - dz))) / tol;
  return target;
}
var TangentSteady = class extends SteadyView {
  reset() {
    super.reset();
    this.lastRaw = null;
    this.previousTarget = null;
    this.held = null;
  }
  apply(image, k, camera, stage, now, audit) {
    const raw = camera.getPosition().clone(), rotation2 = camera.getRotation().clone(), rawView = camera.getWorldTransform().clone().invert();
    const meters = audit.meters, depth = raw.distance(stage.getPosition()), stats = audit.log.tangent ??= { applied: 0, waiting: 0, deliberate: 0, heldOutFrames: 0, heldOut: [] };
    const reseed = () => {
      const bank = acquire(image, k, camera, stage, meters);
      this.held = bank;
      this.refs = bank.fit.map((r) => r.ref);
      this.edges = this.seedEdges(image, k, camera, stage, meters);
      this.lastMatch = now;
      this.previousTarget = null;
    };
    if (!this.lastRaw || now - this.last > 200) {
      this.position = raw.clone();
      this.rotation = rotation2.clone();
      this.bias.set(0, 0, 0);
      this.last = now;
      this.lastRaw = raw;
      this.rawQ = rotation2;
      reseed();
      return;
    }
    const dt2 = clamp3((now - this.last) / 1e3, 6e-3, 0.12);
    this.last = now;
    const movement = raw.distance(this.lastRaw) / Math.max(1e-5, depth) + 2 * Math.acos(clamp3(Math.abs(rotation2.dot(this.rawQ)), 0, 1));
    const speed = movement / dt2;
    this.lastRaw = raw;
    this.rawQ = rotation2;
    const tau = 9e-3 + 0.082 / (1 + (speed / 0.25) ** 3), gain = 1 - Math.exp(-dt2 / tau);
    this.position.lerp(this.position, raw, gain);
    this.rotation.slerp(this.rotation, rotation2, gain);
    camera.setPosition(this.position);
    camera.setRotation(this.rotation);
    const target = speed < 0.65 ? consensus(this.held.fit, image, k, camera, stage, meters) : null;
    const previous3 = this.previousTarget;
    const agrees2 = target && previous3 && audit.exposure > previous3.exposure && audit.exposure - previous3.exposure < 105 && target.distance(previous3.target) * meters < 35e-4;
    this.previousTarget = target ? { target, exposure: audit.exposure } : null;
    if (agrees2) {
      const response = 4e-3 + 0.033 * clamp3(target.spread, 0, 1);
      this.bias.lerp(this.bias, target, 1 - Math.exp(-dt2 / response));
      this.lastMatch = now;
      stats.applied++;
    } else {
      this.bias.mulScalar(Math.exp(-dt2 / (speed > 0.65 ? 0.025 : 0.125)));
      if (speed > 0.65) stats.deliberate++;
      else stats.waiting++;
    }
    camera.setPosition(this.position.clone().add(this.bias));
    this.recordEdges(image, k, camera, rawView, audit, now, !!agrees2);
    const view = camera.getWorldTransform().clone().invert(), tests = [];
    for (const v of this.held.test) {
      const m = matchPoint(v.ref, image, k, view);
      if (m) tests.push({ sector: v.sector, residualPx: Math.round(Math.hypot(m.dx, m.dy) * 100) / 100 });
    }
    if (tests.length) stats.heldOutFrames++;
    if (tests.length && stats.heldOut.length < 220) stats.heldOut.push({ t: Math.round(audit.exposure), agrees: !!agrees2, tests });
    if (!agrees2 && now - this.lastMatch > 380) reseed();
  }
};

// review:/reviews/torafugu-nabe-set/20261218-nabe-desk-b-122-124/steady-rim.mjs
function measuredRoll(bank, image, k, view) {
  const matches = [];
  for (const patch2 of bank) {
    const h = matchPoint(patch2.ref, image, k, view);
    if (h) matches.push(h);
    if (matches.length === 6) break;
  }
  if (matches.length < 3) return null;
  const angles = [];
  for (let i = 0; i < matches.length; i++) for (let j = 0; j < i; j++) {
    const a = matches[i], b = matches[j], x2 = (a.x - b.x) / k.fx, y2 = (a.y - b.y) / k.fy;
    const separation = x2 * x2 + y2 * y2;
    if (separation < (0.25 * image.width / k.fx) ** 2) continue;
    const u = (a.dx - b.dx) / k.fx, v = (a.dy - b.dy) / k.fy;
    angles.push((x2 * v - y2 * u) / separation);
  }
  if (angles.length < 2) return null;
  angles.sort((a, b) => a - b);
  const angle3 = angles[Math.floor(angles.length / 2)];
  if (Math.abs(angle3) < 7e-4 || Math.abs(angle3) > 0.035) return null;
  const offset3 = matches.map((p) => ({
    x: p.dx + angle3 * (p.y - k.cy) * k.fx / k.fy,
    y: p.dy - angle3 * (p.x - k.cx) * k.fy / k.fx
  }));
  const median9 = (v) => v.sort((a, b) => a - b)[Math.floor(v.length / 2)];
  const cx = median9(offset3.map((p) => p.x)), cy = median9(offset3.map((p) => p.y));
  const agreement = offset3.filter((p) => Math.hypot(p.x - cx, p.y - cy) < 1.1).length;
  return agreement >= Math.max(3, Math.ceil(0.8 * matches.length)) ? angle3 : null;
}
var RimSteady = class extends TangentSteady {
  recordEdges(image, k, camera, rawView, audit, now, corrected) {
    const log = audit.log.woodRoll ??= { frames: 0, applied: 0, largestDegrees: 0 };
    log.frames++;
    if (this.bankSource !== this.held) {
      this.bankSource = this.held;
      const fits = this.held?.fit ?? [];
      const first = [0, 1, 2, 3].map((sector) => fits.find((patch2) => patch2.sector === sector)).filter(Boolean);
      this.rollBank = first.concat(fits.filter((patch2) => !first.includes(patch2)));
    }
    const bank = this.rollBank ?? [];
    const angle3 = measuredRoll(bank, image, k, camera.getWorldTransform().clone().invert());
    if (angle3 != null) {
      const degrees2 = angle3 * 180 / Math.PI;
      camera.rotateLocal(0, 0, degrees2);
      log.applied++;
      log.largestDegrees = Math.max(log.largestDegrees, Math.abs(degrees2));
    }
    super.recordEdges(image, k, camera, rawView, audit, now, corrected || angle3 != null);
  }
};
var SteadyRim = class extends RimSteady {
  reset() {
    super.reset();
    this.rollBank = this.bankSource = null;
    this.fastTurn = false;
  }
  apply(image, k, camera, stage, now, audit) {
    const wasFast = this.fastTurn;
    const dt2 = Math.max(6e-3, (now - this.last) / 1e3);
    this.fastTurn = false;
    if (this.lastRaw && dt2 <= 0.2) {
      const dot12 = Math.min(1, Math.abs(camera.getRotation().dot(this.rawQ)));
      const angle3 = 2 * Math.acos(dot12);
      const position = camera.getPosition();
      const distance2 = Math.max(1e-4, position.distance(stage.getPosition()));
      const sweep = angle3 + position.distance(this.lastRaw) / distance2;
      this.fastTurn = sweep / dt2 > 2;
    }
    if (wasFast && !this.fastTurn && dt2 <= 0.2) this.position.copy(camera.getPosition());
    super.apply(image, k, camera, stage, now, audit);
  }
  recordEdges(image, k, camera, rawView, audit, now, corrected) {
    if (this.fastTurn) {
      const log = audit.log;
      log.rapidRollSkipped = (log.rapidRollSkipped ?? 0) + 1;
      return TangentSteady.prototype.recordEdges.call(
        this,
        image,
        k,
        camera,
        rawView,
        audit,
        now,
        corrected
      );
    }
    super.recordEdges(image, k, camera, rawView, audit, now, corrected);
  }
};

// review:/reviews/torafugu-nabe-set/20261218-nabe-desk-b-122-124/recovery-rim.mjs
function solve(rows2) {
  const m = Array.from({ length: 4 }, () => [0, 0, 0, 0, 0]);
  for (const h of rows2) for (const a of [h.u, h.v]) for (let i = 0; i < 4; i++)
    for (let j = 0; j <= 4; j++) m[i][j] += a[i] * a[j];
  for (let i = 0; i < 4; i++) {
    let pivot = i;
    for (let j = i + 1; j < 4; j++) if (Math.abs(m[j][i]) > Math.abs(m[pivot][i])) pivot = j;
    [m[pivot], m[i]] = [m[i], m[pivot]];
    const d = m[i][i];
    if (Math.abs(d) < 1e-7) return null;
    for (let j = i; j <= 4; j++) m[i][j] /= d;
    for (let j = 0; j < 4; j++) if (i !== j) {
      const factor = m[j][i];
      for (let l = i; l <= 4; l++) m[j][l] -= factor * m[i][l];
    }
  }
  return m.map((r) => r[4]);
}
function residual(a, x2) {
  return a[0] * x2[0] + a[1] * x2[1] + a[2] * x2[2] + a[3] * x2[3] - a[4];
}
function fit2(matches) {
  const minimum = Math.max(6, Math.ceil(matches.length * 0.7));
  let rows2 = matches;
  while (rows2.length >= minimum) {
    const x2 = solve(rows2);
    if (!x2 || x2.some((v) => !Number.isFinite(v))) return null;
    let error2 = 0, reject = -1;
    for (let i = 0; i < rows2.length; i++) {
      const e = Math.hypot(residual(rows2[i].u, x2), residual(rows2[i].v, x2));
      if (e > error2) {
        error2 = e;
        reject = i;
      }
    }
    if (error2 < 1.15) {
      if (new Set(rows2.map((r) => r.sector)).size < 3) return null;
      return { x: x2, count: rows2.length, error: error2 };
    }
    rows2 = rows2.filter((_, i) => i !== reject);
  }
  return null;
}
function points(image, k, camera, stage) {
  const grid = [];
  for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++)
    grid.push([image.width * (0.12 + 0.19 * i), image.height * (0.12 + 0.19 * j)]);
  return seed(image, k, camera, stage, grid);
}
var RecoveryRim = class {
  constructor(log = {}) {
    this.log = log;
    log.frames ??= 0;
    log.applied ??= 0;
    log.sourceChanges ??= 0;
    this.reset();
  }
  reset() {
    this.refs = null;
    this.last = -Infinity;
    this.since = -Infinity;
    this.source = null;
    this.missed = 0;
  }
  apply(image, k, camera, stage, meters, exposure, source) {
    const log = this.log;
    if (!Number.isFinite(meters) || meters <= 0 || exposure <= this.last) return;
    log.frames++;
    if (this.source && this.source !== source) log.sourceChanges++;
    this.source = source;
    const age = exposure - this.last;
    this.last = exposure;
    log.latest = { exposure, source, applied: false };
    if (!this.refs || age > 120 || exposure - this.since > 1300 || this.missed >= 3) {
      this.refs = points(image, k, camera, stage);
      this.since = exposure;
      this.missed = 0;
      return;
    }
    const view = camera.getWorldTransform().clone().invert();
    const rows2 = [];
    for (const ref of this.refs) {
      const h = matchPoint(ref, image, k, view);
      if (!h) continue;
      const x2 = h.x - k.cx, y2 = h.y - k.cy, z2 = -view.transformPoint(ref.points[6]).z;
      if (!(z2 > 0)) continue;
      rows2.push({
        sector: (x2 >= 0 ? 1 : 0) + (y2 >= 0 ? 2 : 0),
        u: [-k.fx / z2, 0, -x2 / z2, -y2 * k.fx / k.fy, h.dx],
        v: [0, k.fy / z2, -y2 / z2, x2 * k.fy / k.fx, h.dy]
      });
    }
    const result = fit2(rows2);
    log.latest.matches = rows2.length;
    this.missed++;
    if (!result) return;
    const [dx, dy, dz, roll] = result.x;
    if (Math.hypot(dx, dy, dz) * meters > 0.018 || Math.abs(roll) > 0.025) return;
    this.missed = 0;
    if (Math.hypot(dx, dy, dz) * meters < 15e-5 && Math.abs(roll) < 3e-4) return;
    camera.translateLocal(dx, dy, dz);
    camera.rotateLocal(0, 0, roll * 180 / Math.PI);
    log.applied++;
    Object.assign(log.latest, { applied: true, inliers: result.count, maxPx: result.error, shiftMm: 1e3 * meters * Math.hypot(dx, dy, dz), roll });
  }
};

// review:/reviews/torafugu-nabe-set/20261218-nabe-desk-b-122-124/settle.mjs
var SettledRim = class extends RecoveryRim {
  apply(image, k, camera, stage, meters, exposure, source) {
    if (!Number.isFinite(meters) || meters <= 0 || exposure <= this.last) return;
    const seeding = !this.refs || exposure - this.last > 120 || exposure - this.since > 1300 || this.missed >= 3;
    const gain = seeding ? 4 : 2;
    const { width, height, data } = image;
    if (this.green?.length !== data.length) this.green = new Uint16Array(data.length);
    const buffer = this.green;
    for (let i = 1; i < buffer.length; i += 4) buffer[i] = data[i] * gain;
    super.apply({ width, height, data: buffer }, k, camera, stage, meters, exposure, source);
    this.log.latest.gain = gain;
  }
};

// review:/reviews/torafugu-nabe-set/20261218-nabe-desk-b-122-124/rest.mjs
function flow(a, b, k) {
  const { width: w, height: h } = b;
  if (a.width !== w || a.height !== h) return null;
  const p = a.data, q2 = b.data, row = 4 * w;
  const m = Array.from({ length: 4 }, () => new Float64Array(5));
  let n = 0, total = 0, xx = 0, xy = 0, yy = 0;
  for (let y3 = Math.floor(0.15 * h); y3 < 0.85 * h; y3 += 12) {
    for (let x3 = Math.floor(0.1 * w); x3 < 0.9 * w; x3 += 12) {
      const i = y3 * row + 4 * x3 + 1;
      const gx = (p[i + 4] - p[i - 4] + q2[i + 4] - q2[i - 4]) * 0.25;
      const gy = (p[i + row] - p[i - row] + q2[i + row] - q2[i - row]) * 0.25;
      const d = (4 * (p[i] - q2[i]) + p[i + 4] - q2[i + 4] + p[i - 4] - q2[i - 4] + p[i + row] - q2[i + row] + p[i - row] - q2[i - row]) * 0.125;
      const u = (x3 - k.cx) / k.fx, v = (y3 - k.cy) / k.fy;
      const r2 = [gx, gy, gx * u + gy * v, gy * u - gx * v, d];
      for (let j = 0; j < 4; j++) for (let l = j; l <= 4; l++) m[j][l] += r2[j] * r2[l];
      n++;
      xx += gx * gx;
      xy += gx * gy;
      yy += gy * gy;
      total += d * d;
    }
  }
  if (n < 150 || xx * yy - xy * xy < n * (xx + yy) * 0.14) return null;
  const rhs = m.map((r2) => r2[4]);
  for (let j = 0; j < 4; j++) for (let l = 0; l < j; l++) m[j][l] = m[l][j];
  for (let j = 0; j < 4; j++) {
    const pivot = m[j][j];
    if (!(pivot > 1e-5)) return null;
    for (let l = j; l <= 4; l++) m[j][l] /= pivot;
    for (let i = 0; i < 4; i++) if (i !== j) {
      const coeff = m[i][j];
      for (let l = j; l <= 4; l++) m[i][l] -= coeff * m[j][l];
    }
  }
  const z2 = m.map((r2) => r2[4]);
  const residual5 = total - z2.reduce((acc, v, j) => acc + v * rhs[j], 0);
  const [x2, y2, s, r] = z2;
  const limit2 = Math.min(n * 8, n * 1.8 + 0.11 * (xx + yy));
  if (residual5 > limit2 || residual5 > 0.4 * total + n * 0.95 || Math.hypot(x2, y2) > 2 || Math.hypot(s, r) > 2) return null;
  return { x: x2, y: y2, scale: s / k.fx, angle: r / k.fx, rms: Math.sqrt(Math.max(0, residual5 / n)) };
}
var RestRim = class extends SettledRim {
  reset() {
    super.reset();
    this.rest = null;
  }
  apply(image, k, camera, stage, meters, exposure, source) {
    if (!Number.isFinite(exposure) || exposure <= this.last || !(meters > 0 && Number.isFinite(meters))) return;
    const ref = this.rest, age = exposure - this.last;
    super.apply(image, k, camera, stage, meters, exposure, source);
    const log = this.log;
    const keep = () => {
      this.rest = {
        image,
        p: camera.getPosition().clone(),
        q: camera.getRotation().clone(),
        exposure,
        d: -camera.getWorldTransform().clone().invert().transformPoint(stage.getPosition()).z
      };
    };
    if (!ref || !(ref.d > 0) || age > 120) return keep();
    const hit = flow(ref.image, image, k);
    if (!hit) return keep();
    const p = camera.getPosition().clone(), q2 = camera.getRotation().clone();
    camera.setPosition(ref.p);
    camera.setRotation(ref.q);
    camera.translateLocal(-hit.x * ref.d / k.fx, hit.y * ref.d / k.fy, -hit.scale * ref.d);
    camera.rotateLocal(0, 0, hit.angle * 180 / Math.PI);
    const delta4 = p.distance(camera.getPosition()) * meters;
    const angle3 = 2 * Math.acos(Math.min(1, Math.abs(q2.dot(camera.getRotation()))));
    if (!(delta4 <= 0.012 && angle3 <= 0.025)) {
      camera.setPosition(p);
      camera.setRotation(q2);
      return keep();
    }
    const weight = 1 - Math.exp(-age / 1500);
    const next = camera.getPosition().clone().lerp(camera.getPosition(), p, weight);
    const turn = camera.getRotation().clone().slerp(camera.getRotation(), q2, weight);
    camera.setPosition(next);
    camera.setRotation(turn);
    log.latest.rest = { applied: true, ageMs: exposure - ref.exposure, deltaMm: 1e3 * delta4, angle: angle3, rms: hit.rms };
    log.restApplied = (log.restApplied ?? 0) + 1;
    keep();
  }
};

// review:/reviews/torafugu-nabe-set/20261218-nabe-desk-b-122-124/continuity.mjs
var lifetime = 300, minInliers = 7, cols = 5, rows = 5, maxResidual = 1.25;
var rimAngleLimit = 0.036, minFraction = 0.68, stepLimit = 0.018;
function solve2(samples2) {
  const m = Array.from({ length: 6 }, () => new Float64Array(7));
  for (const sample5 of samples2) for (const r of [sample5.u, sample5.v])
    for (let i = 0; i < 6; i++) for (let j = 0; j < 7; j++) m[i][j] += r[i] * r[j];
  for (let i = 0; i < 6; i++) {
    let p = i;
    for (let j = i + 1; j < 6; j++) if (Math.abs(m[j][i]) > Math.abs(m[p][i])) p = j;
    [m[p], m[i]] = [m[i], m[p]];
    const scale = m[i][i];
    if (Math.abs(scale) < 1e-7) return null;
    for (let j = i; j < 7; j++) m[i][j] /= scale;
    for (let r = 0; r < 6; r++) if (r !== i) {
      const mul = m[r][i];
      for (let j = i; j < 7; j++) m[r][j] -= mul * m[i][j];
    }
  }
  return m.map((row) => row[6]);
}
function residual2(row, x2) {
  let v = -row[6];
  for (let i = 0; i < 6; i++) v += row[i] * x2[i];
  return v;
}
function robustPose(matches) {
  const required = Math.max(minInliers, Math.ceil(matches.length * minFraction));
  while (matches.length >= required) {
    const fit8 = solve2(matches);
    if (!fit8 || !fit8.every(Number.isFinite)) return null;
    let worst = 0, max = 0;
    for (let i = 0; i < matches.length; i++) {
      const r = matches[i], e = Math.hypot(residual2(r.u, fit8), residual2(r.v, fit8));
      if (e > max) {
        worst = i;
        max = e;
      }
    }
    if (max <= maxResidual) {
      if (new Set(matches.map((m) => m.region)).size < 3) return null;
      return { fit: fit8, max, count: matches.length };
    }
    matches.splice(worst, 1);
  }
  return null;
}
var WoodContinuity = class {
  constructor(log = {}) {
    this.log = log;
    log.attempts ??= 0;
    log.accepted ??= 0;
    log.reasons ??= {};
    log.samples ??= [];
    this.reference = new pc.GraphNode();
    this.predicted = new pc.GraphNode();
    this.reset();
  }
  reset() {
    this.frame = null;
    this.refs = null;
    this.origin = -Infinity;
    this.last = -Infinity;
  }
  remember(image, k, camera, stage, exposure) {
    this.reset();
    if (!Number.isFinite(exposure)) return;
    this.reference.setPosition(camera.getPosition());
    this.reference.setRotation(camera.getRotation());
    this.predicted.setPosition(camera.getPosition());
    this.predicted.setRotation(camera.getRotation());
    this.origin = this.last = exposure;
    this.frame = image;
    this.stage = stage;
  }
  bridge(image, k, camera, meters, exposure) {
    const age = exposure - this.origin, log = this.log;
    log.attempts++;
    const reject = (reason) => {
      log.reasons[reason] = (log.reasons[reason] ?? 0) + 1;
      return false;
    };
    if (!(age > 0 && age <= lifetime && exposure > this.last && exposure - this.last <= 115 && meters > 0)) return reject("expired");
    if (!this.refs) {
      const sites3 = [];
      for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++)
        sites3.push([image.width * (0.12 + 0.76 * i / (cols - 1)), image.height * (0.12 + 0.76 * j / (rows - 1))]);
      this.refs = seed(this.frame, k, this.reference, this.stage, sites3);
      this.frame = null;
    }
    const cam = this.predicted, view = cam.getWorldTransform().clone().invert(), matches = [];
    for (const ref of this.refs) {
      const h = matchPoint(ref, image, k, view);
      if (!h) continue;
      const x3 = h.x - k.cx, y3 = h.y - k.cy, d2 = -view.transformPoint(ref.points[6]).z;
      if (!(d2 > 0)) continue;
      matches.push({
        region: (x3 >= 0 ? 1 : 0) + (y3 >= 0 ? 2 : 0),
        u: [-k.fx / d2, 0, -x3 / d2, x3 * y3 / k.fy, k.fx + x3 * x3 / k.fx, -y3 * k.fx / k.fy, h.dx],
        v: [0, k.fy / d2, -y3 / d2, k.fy + y3 * y3 / k.fy, x3 * y3 / k.fx, x3 * k.fy / k.fx, h.dy]
      });
    }
    const n = matches.length;
    const result = robustPose(matches);
    if (!result) return reject(n < minInliers ? "few-points" : "inconsistent");
    const [x2, y2, z2, a, b, c] = result.fit;
    if (Math.hypot(x2, y2, z2) * meters > stepLimit || Math.hypot(a, b, c) > rimAngleLimit) return reject("motion");
    const d = 180 / Math.PI;
    cam.translateLocal(x2, y2, z2);
    cam.rotateLocal(a * d, b * d, c * d);
    if (cam.getPosition().distance(this.reference.getPosition()) * meters > 0.045) {
      this.reset();
      return reject("distance");
    }
    camera.setPosition(cam.getPosition());
    camera.setRotation(cam.getRotation());
    this.last = exposure;
    log.accepted++;
    if (log.samples.length < 120) log.samples.push({ exposure, ageMs: Math.round(age), matches: n, inliers: result.count, maxPx: result.max });
    return true;
  }
};

// review:/reviews/torafugu-nabe-set/20261218-nabe-desk-b-122-124/angle.mjs
var dotQ = (a, b) => a.w * b.w + a.x * b.x + a.y * b.y + a.z * b.z;
var windowMs = 540, minSupport = 8, minVerified = 6;
function sites(image, cols2, rows2, margin) {
  const result = [];
  for (let i = 0; i < cols2; i++) for (let j = 0; j < rows2; j++)
    result.push([image.width * (margin + (1 - 2 * margin) * i / (cols2 - 1)), image.height * (margin + (1 - 2 * margin) * j / (rows2 - 1))]);
  return result;
}
function solve3(samples2) {
  const m = Array.from({ length: 6 }, () => new Float64Array(7));
  for (const s of samples2) for (const v of [s.a, s.b])
    for (let i = 0; i < 6; i++) for (let j = 0; j < 7; j++) m[i][j] += v[i] * v[j];
  for (let i = 0; i < 6; i++) {
    let k = i;
    for (let j = i + 1; j < 6; j++) if (Math.abs(m[j][i]) > Math.abs(m[k][i])) k = j;
    [m[i], m[k]] = [m[k], m[i]];
    const scale = m[i][i];
    if (!(Math.abs(scale) > 1e-7)) return null;
    for (let j = i; j < 7; j++) m[i][j] /= scale;
    for (let r = 0; r < 6; r++) if (r !== i) {
      const v = m[r][i];
      for (let j = i; j < 7; j++) m[r][j] -= v * m[i][j];
    }
  }
  const fit8 = m.map((r) => r[6]);
  return fit8.every(Number.isFinite) ? fit8 : null;
}
function residual3(row, solution) {
  let d = -row[6];
  for (let i = 0; i < 6; i++) d += row[i] * solution[i];
  return d;
}
function fitMotion(refs, image, k, camera) {
  const view = camera.getWorldTransform().clone().invert(), samples2 = [];
  for (const ref of refs) {
    const hit = matchPoint(ref, image, k, view);
    if (!hit) continue;
    const x2 = hit.x - k.cx, y2 = hit.y - k.cy, z2 = -view.transformPoint(ref.points[6]).z;
    if (!(z2 > 0)) continue;
    samples2.push({
      sector: (x2 >= 0 ? 1 : 0) + (y2 >= 0 ? 2 : 0),
      a: [-k.fx / z2, 0, -x2 / z2, x2 * y2 / k.fy, k.fx + x2 * x2 / k.fx, -y2 * k.fx / k.fy, hit.dx],
      b: [0, k.fy / z2, -y2 / z2, k.fy + y2 * y2 / k.fy, x2 * y2 / k.fx, x2 * k.fy / k.fx, hit.dy]
    });
  }
  const total = samples2.length, need = Math.max(minSupport, Math.ceil(total * 0.65));
  while (samples2.length >= need) {
    const fit8 = solve3(samples2);
    if (!fit8) return null;
    let worst = 0, max = 0;
    for (const [i, s] of samples2.entries()) {
      const error2 = Math.hypot(residual3(s.a, fit8), residual3(s.b, fit8));
      if (error2 > max) {
        worst = i;
        max = error2;
      }
    }
    if (max <= 1.25) {
      if (new Set(samples2.map((s) => s.sector)).size < 3) return null;
      return { fit: fit8, matches: total, inliers: samples2.length, maxPx: max };
    }
    samples2.splice(worst, 1);
  }
  return null;
}
function pixel(image, x2, y2) {
  const u = x2 | 0, v = y2 | 0, i = 4 * (v * image.width + u) + 1, stride6 = 4 * image.width, a = x2 - u, b = y2 - v, t = image.data;
  return (1 - b) * ((1 - a) * t[i] + a * t[i + 4]) + b * ((1 - a) * t[i + stride6] + a * t[i + stride6 + 4]);
}
function checkIndependent(checks, image, k, camera) {
  const view = camera.getWorldTransform().clone().invert();
  let n = 0, inView = 0, sectors = 0;
  for (const c of checks) {
    let dot12 = 0, sum = 0, sq = 0, mask = 0;
    for (let i = 0; i < c.points.length; i++) {
      const p = project3(view.transformPoint(c.points[i]), k);
      if (!p || p.x < 0 || p.x >= image.width - 1 || p.y < 0 || p.y >= image.height - 1) {
        mask = 0;
        break;
      }
      const v = pixel(image, p.x, p.y);
      if (i === 6) mask = 1 << (p.x >= k.cx ? 1 : 0) + (p.y >= k.cy ? 2 : 0);
      dot12 += v * c.contrast[i];
      sum += v;
      sq += v * v;
    }
    if (!mask) continue;
    inView++;
    const power = sq - sum * sum / c.points.length;
    if (power > 60 && dot12 > 0.84 * Math.sqrt(c.energy * power)) {
      n++;
      sectors |= mask;
    }
  }
  const spread = Number(!!(sectors & 1)) + Number(!!(sectors & 2)) + Number(!!(sectors & 4)) + Number(!!(sectors & 8));
  return spread >= 3 && n >= Math.max(minVerified, inView * 0.55) ? n : 0;
}
var AngleContinuity = class extends WoodContinuity {
  constructor(log = {}) {
    super(log);
    this.diagnostics = log.angle ??= { attempts: 0, accepted: 0, reasons: {}, samples: [] };
    this.candidate = new pc.GraphNode();
    this.search = new pc.GraphNode();
  }
  reset() {
    super.reset();
    this.key = this.features = this.checks = this.dense = null;
    this.native = false;
    this.prior = null;
  }
  remember(image, k, camera, stage, exposure, source) {
    super.remember(image, k, camera, stage, exposure);
    this.key = image;
    this.native = source === "native";
  }
  bridge(image, k, camera, meters, exposure) {
    const previous3 = { p: this.predicted.getPosition().clone(), q: this.predicted.getRotation().clone(), ms: this.last };
    const ok = this.attempt(image, k, camera, meters, exposure);
    if (ok) this.prior = previous3;
    return ok;
  }
  attempt(image, k, camera, meters, exposure) {
    const age = exposure - this.origin;
    if (!this.native && age <= 300) {
      const reasons = { ...this.log.reasons };
      if (super.bridge(image, k, camera, meters, exposure)) return true;
      this.log.reasons = reasons;
    } else this.log.attempts++;
    const d = this.diagnostics;
    d.attempts++;
    const reject = (reason) => {
      d.reasons[reason] = (d.reasons[reason] ?? 0) + 1;
      const key3 = "angle-" + reason;
      this.log.reasons[key3] = (this.log.reasons[key3] ?? 0) + 1;
      return false;
    };
    if (!(age > 0 && age <= windowMs && exposure > this.last && exposure - this.last <= 115 && meters > 0)) return reject("expired");
    if (!this.features) {
      if (!this.key) return reject("no-reference");
      this.features = seed(this.key, k, this.reference, this.stage, sites(image, 7, 6, 0.11));
      this.checks = seed(this.key, k, this.reference, this.stage, sites(image, 6, 5, 0.18));
    }
    const cam = this.candidate, f = 180 / Math.PI;
    let pose, verified;
    const fitAndVerify = (references, start3) => {
      pose = fitMotion(references, image, k, start3);
      if (!pose) return "match";
      const [x2, y2, z2, a, b, c] = pose.fit;
      if (Math.hypot(x2, y2, z2) * meters > 0.018 || Math.hypot(a, b, c) > 0.036) return "step";
      cam.setPosition(start3.getPosition());
      cam.setRotation(start3.getRotation());
      cam.translateLocal(x2, y2, z2);
      cam.rotateLocal(f * a, f * b, f * c);
      if (cam.getPosition().distance(this.predicted.getPosition()) * meters > 0.018 || Math.abs(dotQ(cam.getRotation(), this.predicted.getRotation())) < Math.cos(0.036 / 2)) return "motion";
      if (cam.getPosition().distance(this.reference.getPosition()) * meters > 0.055) return "range";
      verified = checkIndependent(this.checks, image, k, cam);
      return verified ? null : "holdout";
    };
    let issue = fitAndVerify(this.features, this.predicted);
    if (issue === "match" && !this.prior) {
      this.dense ??= seed(this.key, k, this.reference, this.stage, sites(image, 10, 11, 0.11));
      issue = fitAndVerify(this.dense, this.reference);
    }
    if ((issue === "match" || issue === "holdout") && this.prior && this.last > this.prior.ms) {
      const u = 1 + Math.min(1.5, (exposure - this.last) / (this.last - this.prior.ms));
      const start3 = this.search;
      start3.setPosition(new pc.Vec3().lerp(this.prior.p, this.predicted.getPosition(), u));
      start3.setRotation(new pc.Quat().slerp(this.prior.q, this.predicted.getRotation(), u).normalize());
      this.dense ??= seed(this.key, k, this.reference, this.stage, sites(image, 10, 11, 0.11));
      issue = fitAndVerify(this.dense, start3);
    }
    if (issue) return reject(issue);
    this.predicted.setPosition(cam.getPosition());
    this.predicted.setRotation(cam.getRotation());
    camera.setPosition(cam.getPosition());
    camera.setRotation(cam.getRotation());
    this.last = exposure;
    d.accepted++;
    this.log.accepted++;
    const sample5 = { exposure, ageMs: Math.round(age), native: this.native, matches: pose.matches, inliers: pose.inliers, maxPx: pose.maxPx, verified };
    if (d.samples.length < 120) d.samples.push(sample5);
    if (this.log.samples.length < 120) this.log.samples.push(sample5);
    return true;
  }
};

// review:/reviews/torafugu-nabe-set/20261218-nabe-desk-b-122-124/orbit-wood.mjs
function reduce(im) {
  const w = im.width, h = im.height, width = w >> 2, height = h >> 2;
  const out = new Float32Array(width * height), a = im.data;
  let lo = 255, hi = 0;
  for (let y2 = 0; y2 < height; y2++) for (let x2 = 0; x2 < width; x2++) {
    let v = 0, i = (y2 * w + x2) * 16 + 1;
    for (let j = 0; j < 4; j++, i += 4 * w) v += a[i] + a[i + 4] + a[i + 8] + a[i + 12];
    out[y2 * width + x2] = v / 16;
    if (v < lo) lo = v;
    if (v > hi) hi = v;
  }
  return hi - lo > 16 * 12 ? { a: out, w: width, h: height, f: 1, scale: 4 } : null;
}
function points2(ref, stage, meters, key3, k) {
  const view = ref.getWorldTransform().clone().invert(), u = view.transformVector(stage.up);
  const height = ref.getPosition().clone().sub(stage.getPosition()).dot(stage.up) * meters;
  const coarse = reduce(key3);
  if (!coarse) return null;
  const full = [], small = [], verify = [], coarseSeed = [];
  for (let j = 0; j < 40; j++) for (let i = 0; i < 28; i++) {
    const x2 = Math.round(key3.width * (0.03 + 0.93 * (i + 0.38 * Math.sin(i + 17 * j)) / 27));
    const y2 = Math.round(key3.height * (0.08 + 0.88 * (j + 0.37 * Math.sin(8 * i + j)) / 39));
    const raw = key3.data[(y2 * key3.width + x2) * 4 + 1];
    if (raw < 5 || raw > 250) continue;
    const a = (x2 - k.cx) / k.fx, b = (k.cy - y2) / k.fy, z2 = height / (u.z - a * u.x - b * u.y);
    if (!(z2 > 0.12 && z2 < 1.38)) continue;
    const point = { x: a * z2, y: b * z2, z: -z2, l: raw };
    if ((i + 2 * j) % 5 === 1) {
      if (z2 <= 1) verify.push(point);
      continue;
    }
    full.push(point);
    const X = x2 >> 2, Y = y2 >> 2, v = coarse.a[Y * coarse.w + X];
    const A = (4 * X + 1.5 - k.cx) / k.fx, B = (k.cy - 4 * Y - 1.5) / k.fy, Z = height / (u.z - A * u.x - B * u.y);
    if (!(Z > 0.12 && Z < 1.38 && v > 5 && v < 250)) continue;
    const p = { x: A * Z, y: B * Z, z: -Z, l: v };
    small.push(p);
    if ((i + 3 * j) % 5 === 0) coarseSeed.push(p);
  }
  return coarseSeed.length >= 60 && verify.length >= 60 ? { small, full, coarseSeed, verify } : null;
}
function coarseFits(points3, img, k, dir, begin, end, angleMin, angleMax) {
  const { a, w, h } = img, fx = k.fx / 4, fy = k.fy / 4, cx = (k.cx - 1.5) / 4, cy = (k.cy - 1.5) / 4;
  const candidates = [];
  for (let angle3 = angleMin; angle3 <= angleMax; angle3 += 0.023) {
    const c = Math.cos(angle3), s = Math.sin(angle3);
    for (let x2 = begin; x2 <= end; x2 += 0.012) {
      let n = 0, p = 0, pp = 0, v = 0, vv = 0, vp = 0, l = 0, ll = 0, lp = 0, r = 0, rr = 0, rp = 0;
      const vx = x2 * dir.x, vy = x2 * dir.y, vz = x2 * dir.z;
      for (const m of points3) {
        const X = m.x - vx, Y = m.y - vy, Z = m.z - vz, z2 = -s * X - c * Z;
        const px = cx + fx * (c * X - s * Z) / z2, py = cy - fy * Y / z2;
        if (z2 < 0.08 || px < 1 || py < 2 || px > w - 2 || py > h - 3) continue;
        const i = Math.round(py) * w + Math.round(px), t = m.l, b = a[i], d = a[i - 2 * w], e = a[i + 2 * w];
        n++;
        p += t;
        pp += t * t;
        v += b;
        vv += b * b;
        vp += b * t;
        l += d;
        ll += d * d;
        lp += d * t;
        r += e;
        rr += e * e;
        rp += e * t;
      }
      if (n < points3.length * 0.45) continue;
      const D = n * pp - p * p;
      if (D < 8 * n * n) continue;
      const val = (s2, ss, sp) => (n * sp - s2 * p) / Math.sqrt(Math.max(1, D * (n * ss - s2 * s2)));
      const V = val(v, vv, vp), L = val(l, ll, lp), R = val(r, rr, rp);
      const score = Math.max(V, L, R);
      if (score > 0.22) candidates.push({ x: x2, angle: angle3, score, pitch: (score === V ? 0 : score === L ? -8 : 8) / k.fy });
    }
  }
  const starts = [];
  for (const m of candidates.sort((a2, b) => b.score - a2.score)) {
    if (starts.some((t) => Math.abs(t.x - m.x) < 0.02 && Math.abs(t.angle - m.angle) < 0.035 && t.pitch === m.pitch)) continue;
    starts.push(m);
    if (starts.length >= 5) break;
  }
  return starts;
}
function solve4(M) {
  for (let i = 0; i < 6; i++) {
    let b = i;
    for (let j = i + 1; j < 6; j++) if (Math.abs(M[j][i]) > Math.abs(M[b][i])) b = j;
    [M[b], M[i]] = [M[i], M[b]];
    const n = M[i][i];
    if (!(Math.abs(n) > 1e-6)) return null;
    for (let j = i; j < 7; j++) M[i][j] /= n;
    for (let k = 0; k < 6; k++) if (k !== i) {
      const s = M[k][i];
      for (let j = i; j < 7; j++) M[k][j] -= s * M[i][j];
    }
  }
  return M.map((row) => row[6]);
}
function align(sites3, im, k, pose, steps) {
  const { a, w, h, scale, f } = im, fx = k.fx / scale, fy = k.fy / scale, cx = (k.cx + 0.5) / scale - 0.5, cy = (k.cy + 0.5) / scale - 0.5;
  const M = Array.from({ length: 6 }, () => new Float64Array(7)), row = new Float64Array(7);
  let score = -1;
  for (let iter = 0; iter <= steps; iter++) {
    const fit8 = iter < steps, H = pose.getWorldTransform().clone().invert().data;
    let n = 0, p = 0, q2 = 0, pp = 0, pq = 0, qq = 0, mask = 0;
    for (const r of M) r.fill(0);
    for (const t of sites3) {
      const X = t.x, Y = t.y, Z = t.z;
      const depth = -(H[2] * X + H[6] * Y + H[10] * Z + H[14]);
      if (depth <= 0.08) continue;
      const x2 = fx * (H[0] * X + H[4] * Y + H[8] * Z + H[12]) / depth;
      const y2 = -fy * (H[1] * X + H[5] * Y + H[9] * Z + H[13]) / depth;
      const u = x2 + cx, v = y2 + cy;
      if (u < 1 || u > w - 2 || v < 1 || v > h - 2) continue;
      const i = f * ((v | 0) * w + (u | 0)) + (f === 4 ? 1 : 0), ax = u - (u | 0), ay = v - (v | 0);
      const m = a[i], b = a[i + f], c = a[i + f * w], d = a[i + f * w + f];
      const intensity3 = (1 - ay) * ((1 - ax) * m + ax * b) + ay * ((1 - ax) * c + ax * d);
      n++;
      p += t.l;
      q2 += intensity3;
      pp += t.l * t.l;
      qq += intensity3 * intensity3;
      pq += intensity3 * t.l;
      mask |= 1 << (x2 >= 0 ? 1 : 0) + (y2 >= 0 ? 2 : 0);
      if (!fit8) continue;
      const gx = (1 - ay) * (b - m) + ay * (d - c), gy = (1 - ax) * (c - m) + ax * (d - b);
      const slope = x2 * gx + y2 * gy;
      row[0] = -gx * fx / depth;
      row[1] = gy * fy / depth;
      row[2] = -slope / depth;
      row[3] = gy * fy + y2 * slope / fy;
      row[4] = gx * fx + x2 * slope / fx;
      row[5] = -gx * y2 * fx / fy + gy * x2 * fy / fx;
      row[6] = t.l - intensity3;
      const weight = Math.min(1, 16 / (Math.abs(row[6]) + 0.01));
      for (let j = 0; j < 6; j++) {
        const x3 = row[j] * weight, mt = M[j];
        for (let z2 = j; z2 <= 6; z2++) mt[z2] += x3 * row[z2];
      }
    }
    if (n < Math.max(36, 0.35 * sites3.length) || ![7, 11, 13, 14, 15].includes(mask)) return -1;
    const A = n * pp - p * p, B = n * qq - q2 * q2;
    score = A > n * n * 10 && B > n * n * 10 ? (n * pq - p * q2) / Math.sqrt(A * B) : -1;
    if (!fit8) return score;
    if (score < 0.1) return -1;
    for (let j = 0; j < 6; j++) {
      for (let z2 = 0; z2 < j; z2++) M[j][z2] = M[z2][j];
      M[j][j] *= 1.0005;
    }
    const delta4 = solve4(M);
    if (!delta4 || !delta4.every(Number.isFinite)) return -1;
    const [tx, ty, tz, aX, aY, aZ] = delta4, dg = 180 / Math.PI;
    if (Math.hypot(tx, ty, tz) > 0.022 || Math.hypot(aX, aY, aZ) > 0.04) return -1;
    pose.translateLocal(tx, ty, tz);
    pose.rotateLocal(aX * dg, aY * dg, aZ * dg);
    if (Math.hypot(...delta4) < 5e-5) iter = steps - 1;
  }
  return score;
}
function refine(s, image, k, range, step3, meters) {
  const reduced = reduce(image);
  if (!reduced) return null;
  s.localized ??= points2(s.reference, s.stage, meters, s.key, k);
  const sites3 = s.localized;
  if (!sites3) return null;
  const { dir, other } = s.swingSet, maxShift = 0.016 + step3 * 21e-4, maxYaw = 0.05 + step3 * 5e-3;
  const fits = coarseFits(sites3.coarseSeed, reduced, k, dir, Math.max(-range, s.shift - maxShift), Math.min(range, s.shift + maxShift), Math.max(-0.46, s.yaw - maxYaw), Math.min(0.46, s.yaw + maxYaw));
  const full = { a: image.data, w: image.width, h: image.height, scale: 1, f: 4 };
  const toDeg = 180 / Math.PI;
  let best = null;
  const starts = fits.length;
  if (s.last > s.origin) for (let i = 0; i < starts; i++) {
    const fit8 = fits[i];
    if (fit8.score < 0.26) continue;
    for (const correction2 of [-8e-3, 8e-3]) fits.push({ ...fit8, x: fit8.x + correction2 });
  }
  for (let i = 0; i < fits.length; i++) {
    if (i >= starts && best) break;
    const fit8 = fits[i];
    const p = new pc.GraphNode();
    p.setPosition(dir.clone().mulScalar(fit8.x));
    p.rotateLocal(0, fit8.angle * toDeg, 0);
    p.rotateLocal(fit8.pitch * toDeg, 0, 0);
    if (align(sites3.small, reduced, k, p, 13) < 0.49) continue;
    const score = align(sites3.full, full, k, p, 10);
    if (score < 0.79) continue;
    const verified = align(sites3.verify, full, k, p, 0);
    if (verified < 0.78) continue;
    const displacement = p.getPosition().clone(), rotation2 = p.getRotation().clone();
    const x2 = displacement.dot(dir), drift = displacement.dot(other), e = rotation2.getEulerAngles();
    const angle3 = e.y / toDeg;
    if (Math.abs(x2) > range + 6e-3 || Math.abs(drift) > 0.024 || Math.abs(angle3) > 0.47 || Math.abs(x2 - s.shift) > maxShift || Math.abs(angle3 - s.yaw) > maxYaw || Math.hypot(e.x, e.z) > 4 || displacement.clone().sub(dir.clone().mulScalar(x2)).length() > 0.03) continue;
    if (!best || best.verified < verified) best = { x: x2, drift, angle: angle3, score, verified, displacement, rotation: rotation2 };
  }
  return best;
}
function anchors(image, k, ref, stage, meters) {
  const camera = ref.getWorldTransform().clone().invert(), up = camera.transformVector(stage.up);
  const height = ref.getPosition().clone().sub(stage.getPosition()).dot(stage.up) * meters;
  if (!(height > 0.09 && height < 1.4 && Math.abs(up.x) < 0.5)) return null;
  const u = ref.up.clone().cross(ref.up, stage.up).normalize();
  const dir = camera.transformVector(u);
  const study2 = [], verify = [];
  for (let j = 0; j < 17; j++) for (let i = 0; i < 14; i++) {
    const px = Math.round(image.width * (0.065 + 0.87 * (i + 0.31 * Math.sin(17 * i + j)) / 13));
    const py = Math.round(image.height * (0.12 + 0.8 * (j + 0.32 * Math.sin(3 * j + i)) / 16));
    const a = (px - k.cx) / k.fx, b = (k.cy - py) / k.fy;
    const depth = height / (up.z - a * up.x - b * up.y);
    if (!(depth > 0.12 && depth < 1.4)) continue;
    const l = image.data[(py * image.width + px) * 4 + 1];
    if (l < 4 || l > 250) continue;
    ((i + j) % 2 ? study2 : verify).push({ x: a * depth, y: b * depth, z: -depth, l });
  }
  const v = u.clone().cross(stage.up, u);
  return { u, dir, v, other: camera.transformVector(v), study: study2, verify };
}
function correlate(samples2, dir, im, k, x2, angle3, confirm = false) {
  let n = 0, a = 0, b = 0, ab = 0, aa = 0, bb = 0, mask = 0;
  const c = Math.cos(angle3), s = Math.sin(angle3), data = im.data, w = im.width, h = im.height;
  const vx = x2 * dir.x, vy = x2 * dir.y, vz = x2 * dir.z;
  for (let i = 0; i < samples2.length; i++) {
    const t = samples2[i], dx = t.x - vx, dz = t.z - vz, d = -s * dx - c * dz;
    if (d < 0.08) continue;
    const px = k.cx + k.fx * (c * dx - s * dz) / d, py = k.cy - k.fy * (t.y - vy) / d;
    if (px < 2 || px > w - 3 || py < 2 || py > h - 3) continue;
    const p = t.l, z2 = 4 * ((py | 0) * w + (px | 0)) + 1, ax = px % 1, ay = py % 1;
    const q2 = (1 - ay) * ((1 - ax) * data[z2] + ax * data[z2 + 4]) + ay * ((1 - ax) * data[z2 + 4 * w] + ax * data[z2 + 4 * w + 4]);
    a += p;
    b += q2;
    aa += p * p;
    ab += p * q2;
    bb += q2 * q2;
    n++;
    if (confirm) mask |= 1 << (px >= k.cx ? 1 : 0) + (py >= k.cy ? 2 : 0);
  }
  if (n < Math.max(32, samples2.length * 0.32) || confirm && !(mask === 15 || mask === 7 || mask === 11 || mask === 13 || mask === 14)) return -1;
  const A = n * aa - a * a, B = n * bb - b * b;
  return A > n * n * 14 && B > n * n * 14 ? (n * ab - a * b) / Math.sqrt(A * B) : -1;
}
function estimate(set, im, k, range, slope) {
  const { dir, study: study2, verify } = set;
  if (study2.length < 40 || verify.length < 40) return null;
  let top = -1, x2 = 0, angle3 = 0, drift = 0;
  const trial = dir.clone();
  const attempt = (dx, yaw, dz = dx * slope) => {
    const ratio = dx === 0 ? 0 : dz / dx;
    trial.x = dir.x + set.other.x * ratio;
    trial.y = dir.y + set.other.y * ratio;
    trial.z = dir.z + set.other.z * ratio;
    const value = correlate(study2, trial, im, k, dx, yaw);
    if (value > top) {
      top = value;
      x2 = dx;
      angle3 = yaw;
      drift = dz;
    }
  };
  for (let dx = -range; dx <= range; dx += 6e-3)
    for (let yaw = -0.46; yaw <= 0.46; yaw += 0.012) attempt(dx, yaw);
  if (range < 0.16) for (let dx = -0.06; dx <= 0.06; dx += 3e-3)
    for (let yaw = -0.16; yaw <= 0.16; yaw += 6e-3) attempt(dx, yaw);
  if (top < 0.52) return null;
  for (const f of [0.25, 0.0625]) {
    const bx = x2, ba = angle3, bz = drift;
    for (let l = -3; l <= 3; l++)
      for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) attempt(bx + i * 6e-3 * f, ba + j * 0.012 * f, bz + l * 4e-3 * f);
  }
  if (top < 0.86) return null;
  if (Math.abs(x2) < 5e-3) return null;
  trial.x = dir.x + set.other.x * drift / x2;
  trial.y = dir.y + set.other.y * drift / x2;
  trial.z = dir.z + set.other.z * drift / x2;
  const second = correlate(verify, trial, im, k, x2, angle3, true);
  return second > 0.84 ? { x: x2, angle: angle3, drift, score: top, verified: second } : null;
}
var SwingContinuity = class extends AngleContinuity {
  constructor(log = {}) {
    super(log);
    this.swing = log.swing ??= { attempts: 0, accepted: 0, samples: [] };
  }
  reset() {
    super.reset();
    this.swingSet = null;
    this.localized = null;
    this.shift = 0;
    this.yaw = 0;
    this.slope = 0;
  }
  bridge(image, k, camera, meters, exposure) {
    const old = { ...this.log.reasons };
    if (super.bridge(image, k, camera, meters, exposure)) return true;
    const age = exposure - this.origin, step3 = exposure - this.last;
    if (!(this.native && this.key && age > 0 && age <= 460 && step3 > 0 && step3 <= 145 && meters > 0)) return false;
    const d = this.swing;
    d.attempts++;
    this.swingSet ??= anchors(this.key, k, this.reference, this.stage, meters);
    if (!this.swingSet) return false;
    const range = Math.min(0.31, 0.02 + age * 19e-4);
    let result = estimate(this.swingSet, image, k, range, this.slope);
    if (!result) result = refine(this, image, k, range, step3, meters);
    if (!result || Math.abs(result.x - this.shift) > 0.016 + step3 * 21e-4 || Math.abs(result.angle - this.yaw) > 0.05 + step3 * 5e-3) return false;
    const eye = this.reference.getPosition().clone().add(this.swingSet.u.clone().mulScalar(result.x / meters)).add(this.swingSet.v.clone().mulScalar(result.drift / meters));
    camera.setPosition(eye);
    camera.setRotation(this.reference.getRotation());
    camera.rotateLocal(0, result.angle * 180 / Math.PI, 0);
    if (result.rotation) {
      const { displacement, rotation: rotation2 } = result;
      eye.copy(this.reference.getPosition()).add(this.reference.getRotation().transformVector(displacement).mulScalar(1 / meters));
      camera.setPosition(eye);
      camera.setRotation(this.reference.getRotation().clone().mul(rotation2));
      result.refined = true;
      delete result.rotation;
      delete result.displacement;
    }
    this.predicted.setPosition(eye);
    this.predicted.setRotation(camera.getRotation());
    if (Math.abs(result.x) > 0.028) this.slope = Math.max(-0.04, Math.min(0.04, result.drift / result.x));
    this.last = exposure;
    this.prior = null;
    this.shift = result.x;
    this.yaw = result.angle;
    this.log.reasons = old;
    this.log.accepted++;
    d.accepted++;
    if (d.samples.length < 90) d.samples.push({ ageMs: age, ...result });
    return true;
  }
};

// review:/reviews/torafugu-nabe-set/20261218-nabe-desk-b-122-124/native-return.mjs
var minSupport2 = 8, minVerified2 = 9;
function sites2(image, cols2, rows2, margin) {
  const result = [];
  for (let i = 0; i < cols2; i++) for (let j = 0; j < rows2; j++)
    result.push([image.width * (margin + (1 - 2 * margin) * i / (cols2 - 1)), image.height * (margin + (1 - 2 * margin) * j / (rows2 - 1))]);
  return result;
}
function solve5(samples2) {
  const m = Array.from({ length: 6 }, () => new Float64Array(7));
  for (const s of samples2) for (const v of [s.a, s.b])
    for (let i = 0; i < 6; i++) for (let j = 0; j < 7; j++) m[i][j] += v[i] * v[j];
  for (let i = 0; i < 6; i++) {
    let k = i;
    for (let j = i + 1; j < 6; j++) if (Math.abs(m[j][i]) > Math.abs(m[k][i])) k = j;
    [m[i], m[k]] = [m[k], m[i]];
    const scale = m[i][i];
    if (!(Math.abs(scale) > 1e-7)) return null;
    for (let j = i; j < 7; j++) m[i][j] /= scale;
    for (let r = 0; r < 6; r++) if (r !== i) {
      const v = m[r][i];
      for (let j = i; j < 7; j++) m[r][j] -= v * m[i][j];
    }
  }
  const fit8 = m.map((r) => r[6]);
  return fit8.every(Number.isFinite) ? fit8 : null;
}
function residual4(row, solution) {
  let d = -row[6];
  for (let i = 0; i < 6; i++) d += row[i] * solution[i];
  return d;
}
function fitMotion2(refs, image, k, camera) {
  const view = camera.getWorldTransform().clone().invert(), samples2 = [];
  for (const ref of refs) {
    const hit = matchPoint(ref, image, k, view);
    if (!hit) continue;
    const x2 = hit.x - k.cx, y2 = hit.y - k.cy, z2 = -view.transformPoint(ref.points[6]).z;
    if (!(z2 > 0)) continue;
    samples2.push({
      sector: (x2 >= 0 ? 1 : 0) + (y2 >= 0 ? 2 : 0),
      a: [-k.fx / z2, 0, -x2 / z2, x2 * y2 / k.fy, k.fx + x2 * x2 / k.fx, -y2 * k.fx / k.fy, hit.dx],
      b: [0, k.fy / z2, -y2 / z2, k.fy + y2 * y2 / k.fy, x2 * y2 / k.fx, x2 * k.fy / k.fx, hit.dy]
    });
  }
  const total = samples2.length, need = Math.max(minSupport2, Math.ceil(total * 0.65));
  while (samples2.length >= need) {
    const fit8 = solve5(samples2);
    if (!fit8) return null;
    let worst = 0, max = 0;
    for (const [i, s] of samples2.entries()) {
      const error2 = Math.hypot(residual4(s.a, fit8), residual4(s.b, fit8));
      if (error2 > max) {
        worst = i;
        max = error2;
      }
    }
    if (max <= 1.25) {
      if (new Set(samples2.map((s) => s.sector)).size < 3) return null;
      return { fit: fit8, matches: total, inliers: samples2.length, maxPx: max };
    }
    samples2.splice(worst, 1);
  }
  return null;
}
function pixel2(image, x2, y2) {
  const u = x2 | 0, v = y2 | 0, i = 4 * (v * image.width + u) + 1, stride6 = 4 * image.width, a = x2 - u, b = y2 - v, t = image.data;
  return (1 - b) * ((1 - a) * t[i] + a * t[i + 4]) + b * ((1 - a) * t[i + stride6] + a * t[i + stride6 + 4]);
}
function checkIndependent2(checks, image, k, camera) {
  const view = camera.getWorldTransform().clone().invert();
  let n = 0, inView = 0, sectors = 0;
  for (const c of checks) {
    let dot12 = 0, sum = 0, sq = 0, mask = 0;
    for (let i = 0; i < c.points.length; i++) {
      const p = project3(view.transformPoint(c.points[i]), k);
      if (!p || p.x < 0 || p.x >= image.width - 1 || p.y < 0 || p.y >= image.height - 1) {
        mask = 0;
        break;
      }
      const v = pixel2(image, p.x, p.y);
      if (i === 6) mask = 1 << (p.x >= k.cx ? 1 : 0) + (p.y >= k.cy ? 2 : 0);
      dot12 += v * c.contrast[i];
      sum += v;
      sq += v * v;
    }
    if (!mask) continue;
    inView++;
    const power = sq - sum * sum / c.points.length;
    if (power > 60 && dot12 > 0.84 * Math.sqrt(c.energy * power)) {
      n++;
      sectors |= mask;
    }
  }
  const spread = Number(!!(sectors & 1)) + Number(!!(sectors & 2)) + Number(!!(sectors & 4)) + Number(!!(sectors & 8));
  return spread >= 3 && n >= Math.max(minVerified2, inView * 0.55) ? n : 0;
}
var rad = 180 / Math.PI;
function rotation(a, b) {
  return 2 * Math.acos(Math.min(1, Math.abs(a.dot(b))));
}
function snapshot(c, ms2) {
  return { p: c.getPosition().clone(), q: c.getRotation().clone(), ms: ms2 };
}
function progress(seed3, current2, pred) {
  const c = new pc.GraphNode(), delta4 = pred.q.clone().mul(seed3.q.clone().invert());
  c.setPosition(pred.p.clone().add(delta4.transformVector(current2.p.clone().sub(seed3.p))));
  c.setRotation(delta4.mul(current2.q));
  return c;
}
function nearPose(k, image, key3, start3, meters) {
  const hit = fitMotion2(key3.features, image, k, start3);
  if (!hit) return null;
  const [x2, y2, z2, a, b, c] = hit.fit;
  if (Math.hypot(x2, y2, z2) * meters > 0.05 || Math.hypot(a, b, c) > 0.1) return null;
  start3.translateLocal(x2, y2, z2);
  start3.rotateLocal(a * rad, b * rad, c * rad);
  const seen = checkIndependent2(key3.checks, image, k, start3);
  if (!seen) return null;
  return { camera: start3, seen, inliers: hit.inliers };
}
var NativeReturn = class {
  constructor(log = {}) {
    this.log = log;
    log.trials ??= 0;
    log.hits ??= 0;
    log.applied ??= 0;
    log.samples ??= [];
    this.reset();
  }
  reset() {
    this.last = this.key = this.proposal = null;
    this.active = false;
    this.until = 0;
    this.fast = -Infinity;
  }
  apply(image, k, camera, stage, meters, ms2) {
    if (!(meters > 0 && Number.isFinite(ms2))) return false;
    const old = this.last, current2 = snapshot(camera, ms2);
    if (old && ms2 <= old.ms) return false;
    if (old && ms2 - old.ms > 250) this.reset();
    const prev = this.last;
    this.last = current2;
    const dt2 = prev ? (ms2 - prev.ms) * 1e-3 : 1;
    const travel = prev ? current2.p.distance(prev.p) * meters / dt2 : 0;
    const turn = prev ? rotation(current2.q, prev.q) / dt2 : 0;
    if (travel > 0.32 || turn > 1.15) {
      this.fast = ms2;
      this.proposal = null;
      if (this.key) {
        this.active = true;
        this.until = ms2 + 2400;
      }
      return false;
    }
    if (!this.active || ms2 > this.until) {
      this.active = false;
      this.proposal = null;
      if ((!this.key || ms2 - this.key.ms > 350) && travel < 0.095 && turn < 0.37) {
        this.key = {
          ...current2,
          features: seed(image, k, camera, stage, sites2(image, 9, 9, 0.1)),
          checks: seed(image, k, camera, stage, sites2(image, 8, 8, 0.15))
        };
      }
      return false;
    }
    const key3 = this.key;
    if (!key3 || key3.features.length < 16 || key3.checks.length < 12 || ms2 - this.fast < 65 || travel > 0.17 || turn > 0.55 || rotation(key3.q, current2.q) > 0.25) return false;
    const tracking = this.proposal?.confirmed && ms2 - this.proposal.current.ms <= 180;
    if (current2.p.distance(key3.p) * meters > (tracking ? 0.24 : 0.13)) return false;
    const previous3 = this.proposal;
    const prior = previous3 && ms2 - previous3.current.ms <= 180 ? progress(previous3.current, current2, previous3.fitted) : null;
    let start3 = prior ?? progress(key3, key3, key3);
    this.log.trials++;
    let result = nearPose(k, image, key3, start3, meters);
    if (!prior && !result) {
      const across = key3.q.transformVector(pc.Vec3.RIGHT);
      across.addScaled(stage.up, -across.dot(stage.up)).normalize();
      for (const dx of [-0.017, 0.017]) {
        const near = progress(key3, key3, key3);
        near.setPosition(key3.p.clone().addScaled(across, dx / meters));
        result = nearPose(k, image, key3, near, meters);
        if (result) break;
      }
    }
    if (!result) {
      this.proposal = null;
      return false;
    }
    const fitted = snapshot(result.camera, ms2);
    const distance2 = current2.p.distance(fitted.p) * meters, angle3 = rotation(current2.q, fitted.q);
    if (distance2 > 0.095 || angle3 > 0.17 || distance2 < 7e-3 && angle3 < 0.015) {
      this.proposal = null;
      return false;
    }
    this.log.hits++;
    this.proposal = { current: current2, fitted };
    if (!prior) return false;
    const check = progress(previous3.current, current2, previous3.fitted);
    if (check.getPosition().distance(fitted.p) * meters > 8e-3 || rotation(check.getRotation(), fitted.q) > 0.013) return false;
    this.proposal.confirmed = true;
    camera.setPosition(fitted.p);
    camera.setRotation(fitted.q);
    this.until = ms2 + 2400;
    this.log.applied++;
    if (this.log.samples.length < 60) this.log.samples.push({ ms: ms2, mm: distance2 * 1e3, degrees: angle3 * rad, seen: result.seen, inliers: result.inliers });
    return true;
  }
};

// review:/reviews/torafugu-nabe-set/20261218-nabe-desk-b-122-124/light-rest.mjs
function flow2(a, b, k) {
  const { width: w, height: h } = b;
  if (a.width !== w || a.height !== h) return null;
  const p = a.data, q2 = b.data, row = 4 * w;
  const m = Array.from({ length: 5 }, () => new Float64Array(6));
  let n = 0, total = 0, xx = 0, xy = 0, yy = 0;
  for (let y3 = Math.floor(0.15 * h); y3 < 0.85 * h; y3 += 12) {
    for (let x3 = Math.floor(0.1 * w); x3 < 0.9 * w; x3 += 12) {
      const i = y3 * row + 4 * x3 + 1;
      const gx = (p[i + 4] - p[i - 4] + q2[i + 4] - q2[i - 4]) * 0.125 + (p[i + row + 4] - p[i + row - 4] + q2[i + row + 4] - q2[i + row - 4] + p[i - row + 4] - p[i - row - 4] + q2[i - row + 4] - q2[i - row - 4]) * 0.0625;
      const gy = (p[i + row] - p[i - row] + q2[i + row] - q2[i - row]) * 0.125 + (p[i + row + 4] - p[i - row + 4] + q2[i + row + 4] - q2[i - row + 4] + p[i + row - 4] - p[i - row - 4] + q2[i + row - 4] - q2[i - row - 4]) * 0.0625;
      const d = (4 * (p[i] - q2[i]) + 2 * (p[i + 4] - q2[i + 4] + p[i - 4] - q2[i - 4] + p[i + row] - q2[i + row] + p[i - row] - q2[i - row]) + p[i + row + 4] - q2[i + row + 4] + p[i + row - 4] - q2[i + row - 4] + p[i - row + 4] - q2[i - row + 4] + p[i - row - 4] - q2[i - row - 4]) * 0.0625;
      const u = (x3 - k.cx) / k.fx, v = (y3 - k.cy) / k.fy;
      const r2 = [gx, gy, gx * u + gy * v, gy * u - gx * v, 1, d];
      for (let j = 0; j < 5; j++) for (let l = j; l <= 5; l++) m[j][l] += r2[j] * r2[l];
      n++;
      xx += gx * gx;
      xy += gx * gy;
      yy += gy * gy;
      total += d * d;
    }
  }
  if (n < 150 || xx * yy - xy * xy < n * (xx + yy) * 0.14) return null;
  const rhs = m.map((r2) => r2[5]);
  for (let j = 0; j < 5; j++) for (let l = 0; l < j; l++) m[j][l] = m[l][j];
  for (let j = 0; j < 5; j++) {
    const pivot = m[j][j];
    if (!(pivot > 1e-5)) return null;
    for (let l = j; l <= 5; l++) m[j][l] /= pivot;
    for (let i = 0; i < 5; i++) if (i !== j) {
      const coeff = m[i][j];
      for (let l = j; l <= 5; l++) m[i][l] -= coeff * m[j][l];
    }
  }
  const z2 = m.map((r2) => r2[5]);
  const residual5 = total - z2.reduce((acc, v, j) => acc + v * rhs[j], 0);
  const [x2, y2, s, r] = z2;
  const offset3 = z2[4];
  if (Math.abs(offset3) > 10) return null;
  const limit2 = Math.min(n * 8, n * 1.8 + 0.11 * (xx + yy));
  if (residual5 > limit2 || residual5 > 0.4 * Math.max(0, total - offset3 * offset3 * n) + n * 0.95 || Math.hypot(x2, y2) > 2 || Math.hypot(s, r) > 2) return null;
  return { x: x2, y: y2, scale: s / k.fx, angle: r / k.fx, rms: Math.sqrt(Math.max(0, residual5 / n)) };
}
var RestRim2 = class extends SettledRim {
  reset() {
    super.reset();
    this.rest = null;
  }
  apply(image, k, camera, stage, meters, exposure, source) {
    if (!Number.isFinite(exposure) || exposure <= this.last || !(meters > 0 && Number.isFinite(meters))) return;
    const ref = this.rest, age = exposure - this.last;
    const rawP = camera.getPosition().clone(), rawQ = camera.getRotation().clone();
    super.apply(image, k, camera, stage, meters, exposure, source);
    const log = this.log;
    const keep = () => {
      this.rest = {
        image,
        p: camera.getPosition().clone(),
        q: camera.getRotation().clone(),
        exposure,
        d: -camera.getWorldTransform().clone().invert().transformPoint(stage.getPosition()).z
      };
    };
    if (!ref || !(ref.d > 0) || age > 120) return keep();
    const hit = flow2(ref.image, image, k);
    if (!hit) return keep();
    const p = camera.getPosition().clone(), q2 = camera.getRotation().clone();
    camera.setPosition(ref.p);
    camera.setRotation(ref.q);
    camera.translateLocal(-hit.x * ref.d / k.fx, hit.y * ref.d / k.fy, -hit.scale * ref.d);
    camera.rotateLocal(0, 0, hit.angle * 180 / Math.PI);
    const delta4 = p.distance(camera.getPosition()) * meters;
    const angle3 = 2 * Math.acos(Math.min(1, Math.abs(q2.dot(camera.getRotation()))));
    if (!(delta4 <= 0.012 && angle3 <= 0.025)) {
      camera.setPosition(p);
      camera.setRotation(q2);
      return keep();
    }
    if (rawP.distance(camera.getPosition()) * meters > 0.012 || Math.abs(rawQ.dot(camera.getRotation())) < Math.cos(0.025 / 2)) {
      camera.setPosition(p);
      camera.setRotation(q2);
      return keep();
    }
    const weight = 1 - Math.exp(-age / 1500);
    const next = camera.getPosition().clone().lerp(camera.getPosition(), rawP, weight);
    const turn = camera.getRotation().clone().slerp(camera.getRotation(), rawQ, weight);
    camera.setPosition(next);
    camera.setRotation(turn);
    log.latest.rest = { applied: true, ageMs: exposure - ref.exposure, deltaMm: 1e3 * delta4, angle: angle3, rms: hit.rms };
    log.restApplied = (log.restApplied ?? 0) + 1;
    keep();
  }
};

// review:/reviews/torafugu-nabe-set/20261218-nabe-desk-b-122-124/swing.mjs
function anchors2(image, k, ref, stage, meters) {
  const camera = ref.getWorldTransform().clone().invert(), up = camera.transformVector(stage.up);
  const height = ref.getPosition().clone().sub(stage.getPosition()).dot(stage.up) * meters;
  if (!(height > 0.09 && height < 1.4 && Math.abs(up.x) < 0.5)) return null;
  const u = ref.up.clone().cross(ref.up, stage.up).normalize();
  const dir = camera.transformVector(u);
  const study2 = [], verify = [];
  for (let j = 0; j < 17; j++) for (let i = 0; i < 14; i++) {
    const px = Math.round(image.width * (0.065 + 0.87 * (i + 0.31 * Math.sin(17 * i + j)) / 13));
    const py = Math.round(image.height * (0.12 + 0.8 * (j + 0.32 * Math.sin(3 * j + i)) / 16));
    const a = (px - k.cx) / k.fx, b = (k.cy - py) / k.fy;
    const depth = height / (up.z - a * up.x - b * up.y);
    if (!(depth > 0.12 && depth < 1.4)) continue;
    const l = image.data[(py * image.width + px) * 4 + 1];
    if (l < 4 || l > 250) continue;
    ((i + j) % 2 ? study2 : verify).push({ x: a * depth, y: b * depth, z: -depth, l });
  }
  const v = u.clone().cross(stage.up, u);
  return { u, dir, v, other: camera.transformVector(v), study: study2, verify };
}
function correlate2(samples2, dir, im, k, x2, angle3, confirm = false) {
  let n = 0, a = 0, b = 0, ab = 0, aa = 0, bb = 0, mask = 0;
  const c = Math.cos(angle3), s = Math.sin(angle3), data = im.data, w = im.width, h = im.height;
  const vx = x2 * dir.x, vy = x2 * dir.y, vz = x2 * dir.z;
  for (let i = 0; i < samples2.length; i++) {
    const t = samples2[i], dx = t.x - vx, dz = t.z - vz, d = -s * dx - c * dz;
    if (d < 0.08) continue;
    const px = k.cx + k.fx * (c * dx - s * dz) / d, py = k.cy - k.fy * (t.y - vy) / d;
    if (px < 2 || px > w - 3 || py < 2 || py > h - 3) continue;
    const p = t.l, z2 = 4 * ((py | 0) * w + (px | 0)) + 1, ax = px % 1, ay = py % 1;
    const q2 = (1 - ay) * ((1 - ax) * data[z2] + ax * data[z2 + 4]) + ay * ((1 - ax) * data[z2 + 4 * w] + ax * data[z2 + 4 * w + 4]);
    a += p;
    b += q2;
    aa += p * p;
    ab += p * q2;
    bb += q2 * q2;
    n++;
    if (confirm) mask |= 1 << (px >= k.cx ? 1 : 0) + (py >= k.cy ? 2 : 0);
  }
  if (n < Math.max(32, samples2.length * 0.32) || confirm && !(mask === 15 || mask === 7 || mask === 11 || mask === 13 || mask === 14)) return -1;
  const A = n * aa - a * a, B = n * bb - b * b;
  return A > n * n * 14 && B > n * n * 14 ? (n * ab - a * b) / Math.sqrt(A * B) : -1;
}
function estimate2(set, im, k, range, slope) {
  const { dir, study: study2, verify } = set;
  if (study2.length < 40 || verify.length < 40) return null;
  let top = -1, x2 = 0, angle3 = 0, drift = 0;
  const trial = dir.clone();
  const attempt = (dx, yaw, dz = dx * slope) => {
    const ratio = dx === 0 ? 0 : dz / dx;
    trial.x = dir.x + set.other.x * ratio;
    trial.y = dir.y + set.other.y * ratio;
    trial.z = dir.z + set.other.z * ratio;
    const value = correlate2(study2, trial, im, k, dx, yaw);
    if (value > top) {
      top = value;
      x2 = dx;
      angle3 = yaw;
      drift = dz;
    }
  };
  for (let dx = -range; dx <= range; dx += 6e-3)
    for (let yaw = -0.46; yaw <= 0.46; yaw += 0.012) attempt(dx, yaw);
  if (range < 0.16) for (let dx = -0.06; dx <= 0.06; dx += 3e-3)
    for (let yaw = -0.16; yaw <= 0.16; yaw += 6e-3) attempt(dx, yaw);
  if (top < 0.52) return null;
  for (const f of [0.25, 0.0625]) {
    const bx = x2, ba = angle3, bz = drift;
    for (let l = -3; l <= 3; l++)
      for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) attempt(bx + i * 6e-3 * f, ba + j * 0.012 * f, bz + l * 4e-3 * f);
  }
  if (top < 0.86) return null;
  if (Math.abs(x2) < 5e-3) return null;
  trial.x = dir.x + set.other.x * drift / x2;
  trial.y = dir.y + set.other.y * drift / x2;
  trial.z = dir.z + set.other.z * drift / x2;
  const second = correlate2(verify, trial, im, k, x2, angle3, true);
  return second > 0.84 ? { x: x2, angle: angle3, drift, score: top, verified: second } : null;
}
var SwingContinuity2 = class extends AngleContinuity {
  constructor(log = {}) {
    super(log);
    this.swing = log.swing ??= { attempts: 0, accepted: 0, samples: [] };
  }
  reset() {
    super.reset();
    this.swingSet = null;
    this.shift = 0;
    this.yaw = 0;
    this.slope = 0;
  }
  bridge(image, k, camera, meters, exposure) {
    const old = { ...this.log.reasons };
    if (super.bridge(image, k, camera, meters, exposure)) return true;
    const age = exposure - this.origin, step3 = exposure - this.last;
    if (!(this.native && this.key && age > 0 && age <= 460 && step3 > 0 && step3 <= 145 && meters > 0)) return false;
    const d = this.swing;
    d.attempts++;
    this.swingSet ??= anchors2(this.key, k, this.reference, this.stage, meters);
    if (!this.swingSet) return false;
    const result = estimate2(this.swingSet, image, k, Math.min(0.31, 0.02 + age * 19e-4), this.slope);
    if (!result || Math.abs(result.x - this.shift) > 0.016 + step3 * 21e-4 || Math.abs(result.angle - this.yaw) > 0.05 + step3 * 5e-3) return false;
    const eye = this.reference.getPosition().clone().add(this.swingSet.u.clone().mulScalar(result.x / meters)).add(this.swingSet.v.clone().mulScalar(result.drift / meters));
    camera.setPosition(eye);
    camera.setRotation(this.reference.getRotation());
    camera.rotateLocal(0, result.angle * 180 / Math.PI, 0);
    this.predicted.setPosition(eye);
    this.predicted.setRotation(camera.getRotation());
    if (Math.abs(result.x) > 0.028) this.slope = Math.max(-0.04, Math.min(0.04, result.drift / result.x));
    this.last = exposure;
    this.prior = null;
    this.shift = result.x;
    this.yaw = result.angle;
    this.log.reasons = old;
    this.log.accepted++;
    d.accepted++;
    if (d.samples.length < 90) d.samples.push({ ageMs: age, ...result });
    return true;
  }
};

// review:/reviews/torafugu-nabe-set/20261218-nabe-desk-b-122-124/framing.mjs
var limit = 2, resume = 1.8;
var held = /* @__PURE__ */ new WeakSet();
function checkFraming(t, hit, now, diameter, enabled) {
  const fx = t.optics?.intrinsics?.fx;
  const width = t.crop?.w ?? t.optics?.capture?.width;
  const depthM = hit.depth * t.metric.mapMeters;
  const ratio = diameter * fx / (depthM * width);
  if (!Number.isFinite(ratio) || !(ratio > 0)) return true;
  const key3 = t.chosen?.windows ?? t;
  const blocked = !!enabled && ratio > (held.has(key3) ? resume : limit);
  if (blocked) held.add(key3);
  else held.delete(key3);
  const data = t.log.initialFraming ??= { enabled: !!enabled, limit, resume, checks: 0, blockedChecks: 0, transitions: [] };
  data.checks++;
  if (blocked) data.blockedChecks++;
  if (!data.latest || data.latest.blocked !== blocked) {
    const event = { ms: Math.round(now - t.began), ratio, depthM, width, blocked };
    if (data.transitions.length < 32) data.transitions.push(event);
    data.latest = event;
  }
  return !blocked;
}

// review:/reviews/torafugu-nabe-set/20261218-nabe-desk-b-122-124/placement-review.mjs
var round3 = (value) => Math.round(value * 1e3) / 1e3;
var vector = (v) => [round3(v.x), round3(v.y), round3(v.z)];
var mm2 = (v) => vector(v.mulScalar(1e3));
var windowMs2 = 1500;
var history2 = /* @__PURE__ */ new WeakMap();
function session(t) {
  const placement = t.log.contactReview.placements.length;
  let state = history2.get(t);
  if (!state || state.placement !== placement) {
    state = { placement, frames: [], pending: [], raw: null, index: 0 };
    history2.set(t, state);
  }
  return state;
}
function captureRawPose(t, exposure) {
  session(t).raw = { exposure, view: t.scene.camera.getWorldTransform().clone().invert() };
}
function samplePlacement(t, sourceRim2, exposure) {
  const review = t.log.sizeReview ??= { samples: [], marks: [] };
  const state = session(t);
  const placement = state.placement;
  const frameTime = performance.now() - t.began;
  const now = Math.round(frameTime);
  const { camera, stage } = t.scene;
  const { fx, fy, cx, cy } = t.optics.intrinsics;
  const meters = t.anchor.meters;
  const scale = stage.getWorldTransform().getScale().x;
  const radius5 = sourceRim2 * scale / 2;
  const table2 = stage.getPosition().clone();
  const shift = t.contactReview.current?.appliedHeightMm ?? 0;
  const origin = table2.clone().add(stage.up.clone().mulScalar(shift / (1e3 * meters)));
  const right = stage.right.clone().mulScalar(radius5);
  const leftEdge = origin.clone().sub(right);
  const rightEdge = origin.clone().add(right);
  function project6(view2, point) {
    const p = view2.transformPoint(point);
    if (p.z >= -1e-4) return null;
    return [round3(cx - fx * p.x / p.z), round3(cy + fy * p.y / p.z)];
  }
  const view = camera.getWorldTransform().clone().invert();
  const centerPx = project6(view, origin);
  const leftPx = project6(view, leftEdge);
  const rightPx = project6(view, rightEdge);
  const depth = t.photoDrawing ? null : t.log.depthStability?.latest;
  const exposureMs = round3(exposure - t.began);
  const source = t.photoDrawing ? t.photoSource : t.deskPhotos?.corrected ? "native-wood" : "native";
  const previous3 = state.frames.at(-1);
  const raw = state.raw?.exposure === exposure ? state.raw.view : null;
  state.raw = null;
  const frame = {
    frame: ++state.index,
    ms: frameTime,
    exposureMs,
    source,
    returnAdjusted: t.returnAppliedAt === exposure,
    rangeStartedMs: t.log.rangeMarks?.at(-1)?.placement === placement ? t.log.rangeMarks.at(-1).ms : null,
    switchedFrom: previous3 && previous3.source !== source ? previous3.source : null,
    resumed: !!previous3 && !t.wasDrawn,
    centerPx,
    leftPx,
    rightPx,
    appliedHeightMm: shift,
    depthAdjustmentMm: depth?.appliedMm ?? 0,
    // Use identical rim geometry in both views to isolate the camera filters.
    rawCenterPx: raw && project6(raw, origin),
    rawLeftPx: raw && project6(raw, leftEdge),
    rawRightPx: raw && project6(raw, rightEdge)
  };
  state.frames.push(frame);
  while (state.frames[0].ms < frameTime - windowMs2) state.frames.shift();
  while (state.pending.length && frameTime - state.pending[0].ms > windowMs2) state.pending.shift();
  for (const mark2 of state.pending) mark2.framesAfter.push(frame);
  const last = review.samples.at(-1);
  if (last?.placement === placement && now - last.ms < 100) return;
  const rotation2 = camera.getRotation();
  const row = {
    ms: now,
    exposureMs: Math.round(exposure - t.began),
    placement,
    source: t.photoDrawing ? t.photoSource : "native",
    cameraFromTableMm: mm2(camera.getPosition().clone().sub(table2).mulScalar(meters)),
    cameraRotation: [...vector(rotation2), round3(rotation2.w)],
    tableNormal: vector(stage.up),
    modelScale: scale,
    metersPerMapUnit: meters,
    configuredWidthCm: round3(radius5 * 200 * meters),
    centerPx,
    leftPx,
    rightPx,
    projectedDiameterPx: leftPx && rightPx ? round3(Math.hypot(leftPx[0] - rightPx[0], leftPx[1] - rightPx[1])) : null,
    appliedHeightMm: shift,
    woodHeight: t.contactReview.latest?.centralSilhouetteAboveWoodMm ?? null,
    woodSampleMs: t.contactReview.latest?.ms ?? null,
    depthAdjustmentMm: depth?.appliedMm ?? 0,
    woodMatches: depth?.inliers ?? null
  };
  if (review.samples.length >= 600) review.samples.splice(1, 1);
  review.samples.push(row);
  for (const mark2 of state.pending) if (now >= mark2.ms && now - mark2.ms <= windowMs2) mark2.after.push(row);
}
function lossWindow(t, hiddenMs) {
  const state = history2.get(t);
  if (!state || state.placement !== t.log.contactReview?.placements?.length) return [];
  return state.frames.filter((f) => f.ms >= hiddenMs - windowMs2 && f.ms <= hiddenMs + 1).map((f) => ({
    frame: f.frame,
    ms: Math.round(f.ms),
    exposureMs: f.exposureMs,
    source: f.source,
    rawCenterPx: f.rawCenterPx,
    centerPx: f.centerPx,
    leftPx: f.leftPx,
    rightPx: f.rightPx
  }));
}
function markPlacement(t, kind) {
  const review = t.log.sizeReview ??= { samples: [], marks: [] };
  const state = session(t);
  const ms2 = t.log.visualMarks.at(-1).ms;
  const placement = state.placement;
  const before = review.samples.filter((row) => row.placement === placement && ms2 - row.ms <= windowMs2);
  const framesBefore = state.frames.filter((f) => ms2 - f.ms <= windowMs2);
  const mark2 = {
    kind,
    ms: ms2,
    placement,
    before,
    after: [],
    framesBefore,
    framesAfter: [],
    lastDraw: t.lastDrawInfo ?? null,
    lastFrameCheck: t.lastFrameCheck ?? null,
    lastKnownPoseMs: Number.isFinite(t.lastPose) ? round3(t.lastPose - t.began) : null
  };
  review.marks.push(mark2);
  state.pending.push(mark2);
}

// review:/reviews/torafugu-nabe-set/20261211-nabe-desk-b-086-088/curvature.mjs
var dot2 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
var norm2 = (a) => Math.hypot(...a);
var delta = (a, b) => a.map((v, k) => v - b[k]);
var qdot = (a, b) => dot2(a, b) + a[3] * b[3];
function rotate(q2, v) {
  const [x2, y2, z2, w] = q2, [a, b, c] = v;
  const tx = 2 * (y2 * c - z2 * b), ty = 2 * (z2 * a - x2 * c), tz = 2 * (x2 * b - y2 * a);
  return [a + w * tx + y2 * tz - z2 * ty, b + w * ty + z2 * tx - x2 * tz, c + w * tz + x2 * ty - y2 * tx];
}
function trajectory2(poses, imu, lag) {
  let j = 0;
  const v = [0, 0, 0], x2 = [0, 0, 0], rows2 = [{ ...poses[0], x: x2.slice() }];
  for (let i = 1; i < poses.length; i++) {
    const prev = poses[i - 1], p = poses[i], lo = prev.time + lag, hi = p.time + lag;
    const same = qdot(prev.q, p.q);
    if (hi - lo > 110 || hi <= lo || Math.abs(same) < 0.999) return null;
    while (j + 1 < imu.length && imu[j + 1].time <= lo) j++;
    let t = lo;
    while (t < hi) {
      const a = imu[j], b = imu[j + 1];
      if (!b || a.time > t || b.time - a.time > 65 || b.time <= a.time) return null;
      const end = Math.min(b.time, hi);
      const sample5 = (time) => {
        const u = (time - a.time) / (b.time - a.time), w = (time - lo) / (hi - lo), sign = same < 0 ? -1 : 1;
        const q2 = prev.q.map((val, k) => val + (sign * p.q[k] - val) * w);
        const len = norm2(q2);
        return rotate(q2.map((val) => val / len), a.a.map((val, k) => val + (b.a[k] - val) * u));
      };
      const g = sample5(t), h = sample5(end), dt2 = (end - t) / 1e3;
      for (let k = 0; k < 3; k++) {
        x2[k] += v[k] * dt2 + dt2 * dt2 * (2 * g[k] + h[k]) / 6;
        v[k] += (g[k] + h[k]) * dt2 / 2;
      }
      t = end;
      if (t === b.time && t < hi) j++;
    }
    rows2.push({ ...p, x: x2.slice() });
  }
  return rows2;
}
function fit4(rows2, from, to) {
  const n = to - from;
  if (n < 6) return null;
  const t0 = rows2[from].time, dt2 = (rows2[to - 1].time - t0) / 1e3;
  let meanU = 0;
  const mp = [0, 0, 0], mx = [0, 0, 0];
  for (let i = from; i < to; i++) {
    const r = rows2[i];
    meanU += (r.time - t0) / 1e3 / n;
    for (let k = 0; k < 3; k++) {
      mp[k] += r.p[k] / n;
      mx[k] += r.x[k] / n;
    }
  }
  let uu = 0, uq = 0, meanQ = 0;
  const vp = [0, 0, 0], vx = [0, 0, 0];
  for (let i = from; i < to; i++) {
    const r = rows2[i], u = (r.time - t0) / 1e3 - meanU, q2 = u * u * 0.5;
    uu += u * u;
    uq += u * q2;
    meanQ += q2 / n;
    for (let k = 0; k < 3; k++) {
      vp[k] += u * (r.p[k] - mp[k]);
      vx[k] += u * (r.x[k] - mx[k]);
    }
  }
  if (!uu) return null;
  let pp = 0, xx = 0, px = 0, qq = 0;
  const qp = [0, 0, 0], qx = [0, 0, 0];
  for (let i = from; i < to; i++) {
    const r = rows2[i], u = (r.time - t0) / 1e3 - meanU, q2 = 0.5 * u * u - meanQ - u * uq / uu;
    for (let k = 0; k < 3; k++) {
      const p = r.p[k] - mp[k] - u * vp[k] / uu, x2 = r.x[k] - mx[k] - u * vx[k] / uu;
      pp += p * p;
      xx += x2 * x2;
      px += p * x2;
      qp[k] += q2 * p;
      qx[k] += q2 * x2;
    }
    qq += q2 * q2;
  }
  if (!pp || !xx || !qq) return null;
  const s = px / pp;
  const variableP = pp - dot2(qp, qp) / qq, variableX = xx - dot2(qx, qx) / qq, variablePX = px - dot2(qp, qx) / qq;
  return {
    s,
    time: dt2,
    signal: Math.sqrt(xx / n),
    error: Math.sqrt(Math.max(0, xx - px * s) / n),
    strength: norm2(qx) / qq,
    a: qx.map((z2) => z2 / qq),
    quality: px * px / (pp * xx),
    free: variablePX / variableP,
    freeSignal: Math.sqrt(Math.max(0, variableX) / n),
    freeQuality: variablePX * variablePX / (variableP * variableX),
    bias: qx.map((z2, k) => (z2 - s * qp[k]) / qq),
    freeBias: qx.map((z2, k) => (z2 - variablePX / variableP * qp[k]) / qq)
  };
}

// review:/reviews/torafugu-nabe-set/20261212-nabe-desk-b-095-097/early-scale.mjs
function estimate3(poses, motion, lag) {
  const rows2 = trajectory2(poses, motion, lag);
  if (!rows2) return null;
  const n = rows2.length, full = fit4(rows2, 0, n);
  if (!full || full.quality < 0.75 || full.freeQuality < 0.9 || full.freeSignal < 6e-4 || full.signal < 13e-4) return null;
  const edge = Math.max(2, Math.floor(n / 5));
  const earlier = fit4(rows2, 0, n - edge), later = fit4(rows2, edge, n);
  if (!earlier || !later || Math.min(earlier.freeQuality, later.freeQuality) < 0.85 || Math.abs(earlier.free / full.free - 1) > 0.085 || Math.abs(later.free / full.free - 1) > 0.085) return null;
  const gain = Math.abs(full.free);
  if (!(gain > 1e-3 && gain < 12) || Math.hypot(...full.freeBias) > 0.85) return null;
  return { gain, sign: Math.sign(full.free), quality: full.freeQuality, lag };
}
var EarlyScale = class {
  constructor(log) {
    this.log = log;
    this.reset();
  }
  reset() {
    this.last = null;
    this.previous = null;
    this.origin = null;
  }
  choose(poses, motion, now) {
    if (poses.length < 11 || motion.length < 14) return null;
    const end = poses.at(-1).time;
    if (this.last != null && (end < this.last || end - this.last > 160)) this.reset();
    if (this.last != null && end - this.last < 65) return null;
    this.last = end;
    const maxTime = Math.min(end, motion.at(-1).time - 24);
    const recent = poses.filter((r) => r.time <= maxTime && r.time >= maxTime - 760 && r.time >= motion[0].time + 24);
    if (recent.length < 10 || recent.at(-1).time - recent[0].time < 320 || now - recent.at(-1).time > 155) return null;
    const fits = [-24, 0, 24].map((lag) => estimate3(recent, motion, lag)).filter(Boolean).sort((a, b) => b.quality - a.quality);
    if (!fits.length) return null;
    const fit8 = fits[0];
    if (fits.some((f) => f.quality > fit8.quality - 8e-5 && Math.abs(f.gain / fit8.gain - 1) > 0.045)) return null;
    const old = this.previous;
    this.previous = { ...fit8, time: end };
    this.log.candidates++;
    if (!old || old.sign !== fit8.sign || end - old.time > 350 || Math.abs(fit8.gain / old.gain - 1) > 0.035) return null;
    this.log.confirmed = { lag: fit8.lag, quality: fit8.quality, frames: recent.length, spanMs: Math.round(recent.at(-1).time - recent[0].time) };
    return { method: "short-bias-checked-motion", metersPerMapUnit: (fit8.gain + old.gain) / 2 };
  }
};

// review:/reviews/torafugu-nabe-set/20261212-nabe-desk-b-098-100/reversal-scale.mjs
var EarlyScale2 = class {
  constructor(log) {
    this.log = log;
    this.prior = new EarlyScale(log);
    this.reset();
  }
  reset() {
    this.prior.reset();
    this.last = null;
    this.witnesses = [];
  }
  choose(poses, motion, now) {
    const standard = this.prior.choose(poses, motion, now);
    if (standard || poses.length < 11 || motion.length < 18) return standard;
    const end = Math.min(poses.at(-1).time, motion.at(-1).time - 24);
    if (this.last != null && (this.last > end || end - this.last > 160)) this.witnesses = [];
    if (this.last != null && end >= this.last && end - this.last < 85) return null;
    this.last = end;
    const views = poses.filter((p) => p.time <= end && p.time >= end - 1200 && p.time >= motion[0].time + 24);
    if (views.length < 10 || now - views.at(-1).time > 155) return null;
    let best = null;
    for (const lag of [-24, 0, 24]) {
      const data = trajectory2(views, motion, lag);
      if (!data) continue;
      for (const span2 of [550, 850, 1150]) {
        const start3 = data.findIndex((r) => r.time >= end - span2);
        if (start3 < 0 || data.length - start3 < 10 || end - data[start3].time < span2 * 0.78) continue;
        const full = fit4(data, start3, data.length);
        if (!full || full.freeQuality < 0.84 || full.freeSignal < 11e-4 || full.signal < 2e-3 || Math.hypot(...full.freeBias) > 0.62 || !(Math.abs(full.free) > 1e-3 && Math.abs(full.free) < 12)) continue;
        const cut = Math.max(2, Math.floor((data.length - start3) / 5));
        const halves = [fit4(data, start3 + cut, data.length), fit4(data, start3, data.length - cut)];
        if (halves.some((f) => !f || f.freeQuality < 0.74 || Math.abs(f.free / full.free - 1) > 0.15)) continue;
        if (!best || full.freeQuality > best.quality) best = { gain: full.free, quality: full.freeQuality, lag, span: span2, end };
      }
    }
    this.witnesses = this.witnesses.filter((w) => end - w.end <= 1800);
    if (!best) return null;
    const supporting = this.witnesses.filter((w) => end - w.end >= 170 && Math.abs(w.gain / best.gain - 1) <= 0.055);
    this.witnesses.push(best);
    if (!supporting.length) return null;
    const values = [...supporting, best].map((w) => Math.abs(w.gain)).sort((a, b) => a - b);
    this.log.reversal = { span: best.span, lag: best.lag, quality: best.quality, support: supporting.length + 1 };
    return { method: "corroborated-reversal", metersPerMapUnit: values[Math.floor(values.length / 2)] };
  }
};

// review:/reviews/torafugu-nabe-set/20261208-nabe-desk-recovery-v074/desk-search.mjs
function contextImage({ gray, w, h }) {
  const data = new Float32Array(w * h);
  for (let y2 = 1; y2 < h - 1; y2++) for (let x2 = 1; x2 < w - 1; x2++) {
    const p = y2 * w + x2;
    data[p] = (gray[p] * 4 + 2 * (gray[p - 1] + gray[p + 1] + gray[p - w] + gray[p + w]) + gray[p - w - 1] + gray[p - w + 1] + gray[p + w - 1] + gray[p + w + 1]) / 16;
  }
  return { data, w, h };
}
var radius2 = 10;
function contextPattern(c, x2, y2) {
  if (x2 <= radius2 || y2 <= radius2 || x2 >= c.w - radius2 - 1 || y2 >= c.h - radius2 - 1) return null;
  const raw = [];
  for (let j = -radius2; j <= radius2; j += 2) for (let i = -radius2; i <= radius2; i += 2) raw.push(c.data[(y2 + j) * c.w + x2 + i]);
  const mean = raw.reduce((a, b) => a + b, 0) / raw.length;
  const energy2 = Math.sqrt(raw.reduce((s, v) => s + (v - mean) ** 2, 0));
  return energy2 > 1 ? Float32Array.from(raw, (v) => (v - mean) / energy2) : null;
}
function contextScore(pattern, c, x2, y2) {
  if (x2 <= radius2 || y2 <= radius2 || x2 >= c.w - radius2 - 1 || y2 >= c.h - radius2 - 1) return -2;
  let sum = 0, sq = 0, dot12 = 0, n = 0;
  for (let j = -radius2; j <= radius2; j += 2) for (let i = -radius2; i <= radius2; i += 2) {
    const v = c.data[(y2 + j) * c.w + x2 + i];
    sum += v;
    sq += v * v;
    dot12 += pattern[n++] * v;
  }
  const energy2 = sq - sum * sum / n;
  return energy2 > 1 ? dot12 / Math.sqrt(energy2) : -2;
}
function imagePatches(frame) {
  const { gray, w, h } = frame, energies = new Float32Array(w * h);
  const positions = [], packed = new Float32Array(Math.max(0, (w - 4) * (h - 4)) * 25);
  let offset3 = 0;
  for (let y2 = 2; y2 < h - 2; y2++) for (let x2 = 2; x2 < w - 2; x2++) {
    let sum = 0, squares = 0;
    const pos = y2 * w + x2;
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
      const val = gray[pos + dy * w + dx];
      sum += val;
      squares += val * val;
    }
    const energy2 = squares - sum * sum / 25;
    if (energy2 <= 40) continue;
    positions.push(pos);
    energies[pos] = 1 / Math.sqrt(energy2);
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) packed[offset3++] = gray[pos + dy * w + dx] - sum / 25;
  }
  return { packed, positions, energies, w, h, context: contextImage(frame) };
}
function searchPoint(anchor, patches, scores) {
  const { packed, positions, energies, w, h } = patches, pattern = anchor.pattern;
  let best = -2, bestAt = -1;
  for (let i = 0; i < positions.length; i++) {
    let dot12 = 0;
    const offset4 = i * 25, pos = positions[i];
    for (let j = 0; j < 25; j++) dot12 += packed[offset4 + j] * pattern[j];
    const score = dot12 * energies[pos];
    scores[pos] = score;
    if (score > best) {
      best = score;
      bestAt = pos;
    }
  }
  if (anchor.context && best > 0.67) {
    let winner = -2, winnerAt = -1;
    for (const pos of positions) {
      const small = scores[pos];
      if (small < 0.62) {
        scores[pos] = -2;
        continue;
      }
      const large = contextScore(anchor.context, patches.context, pos % w, Math.floor(pos / w));
      const joint = large >= 0.63 ? 0.3 * small + 0.7 * large : -2;
      scores[pos] = joint;
      if (joint > winner) {
        winner = joint;
        winnerAt = pos;
      }
    }
    best = winner;
    bestAt = winnerAt;
    if (best < 0.77) return null;
  } else if (best < 0.87) return null;
  const x2 = bestAt % w, y2 = Math.floor(bestAt / w);
  for (const pos of positions) {
    if (scores[pos] <= best - 0.055) continue;
    const dx = pos % w - x2, dy = Math.floor(pos / w) - y2;
    if (dx * dx + dy * dy > 2) return null;
  }
  function offset3(step3) {
    const a = scores[bestAt - step3], b = scores[bestAt + step3], curve = a + b - 2 * best;
    return a > -0.99 && b > -0.99 && curve < -2e-3 ? Math.max(-0.5, Math.min(0.5, (a - b) / (2 * curve))) : 0;
  }
  return {
    id: anchor.id,
    X: anchor.X,
    Y: anchor.Y,
    sector: anchor.sector,
    u: 4 * (x2 + (x2 > 2 && x2 < w - 3 ? offset3(1) : 0)) + 1,
    v: 4 * (y2 + (y2 > 2 && y2 < h - 3 ? offset3(w) : 0)) + 1
  };
}
function* searchSteps(job) {
  const patches = imagePatches(job.frame), hits = [];
  const summary = { textured: patches.positions.length, points: 0, sectors: 0, spanX: 0, spanY: 0, inliers: 0, residualPx: null };
  if (patches.positions.length < 10) return { reason: "no-texture", summary };
  const scores = new Float32Array(patches.w * patches.h).fill(-2);
  for (let i = 0; i < job.anchors.length; i++) {
    const hit = searchPoint(job.anchors[i], patches, scores);
    if (hit) hits.push(hit);
    if (i % 4 === 3) yield;
  }
  summary.points = hits.length;
  summary.sectors = new Set(hits.map((r) => r.sector)).size;
  if (hits.length < 10) return { reason: "few-unique-points", summary };
  const x2 = hits.map((p) => p.u), y2 = hits.map((p) => p.v);
  summary.spanX = (Math.max(...x2) - Math.min(...x2)) / job.width;
  summary.spanY = (Math.max(...y2) - Math.min(...y2)) / job.height;
  if (summary.sectors < 3 || summary.spanX <= 0.24 || summary.spanY <= 0.2) return { reason: "narrow-coverage", summary };
  const fit8 = photoPose(hits, job.k, job.width, job.height);
  if (fit8) {
    summary.inliers = fit8.count;
    summary.residualPx = fit8.medianErrorPx;
  }
  return { reason: fit8 && fit8.count >= 10 ? "fit" : "geometry", fit: fit8, hits, summary };
}
function search(job) {
  const steps = searchSteps(job);
  let result = steps.next();
  while (!result.done) result = steps.next();
  return result.value;
}

// review:/reviews/torafugu-nabe-set/20261208-nabe-desk-recovery-v074/desk-recovery.mjs
var degreesDot = (degrees2) => Math.cos(degrees2 * Math.PI / 360);
var brief = () => ({ points: 0, sectors: 0, reason: "few-points" });
var round4 = (x2) => Math.round(x2 * 100) / 100;
var SearchRunner = class {
  constructor(stats, receive) {
    this.stats = stats;
    this.receive = receive;
    this.job = null;
    this.timer = null;
    this.closed = false;
    try {
      this.worker = new Worker(new URL("./desk-worker.mjs", new URL("../20261208-nabe-desk-recovery-v074/desk-recovery.mjs", import.meta.url).href), { type: "module" });
      this.worker.onmessage = (event) => this.finish(event.data);
      this.worker.onerror = (event) => {
        event.preventDefault();
        this.worker?.terminate();
        this.worker = null;
        this.job = null;
        stats.backend = "sliced";
        stats.workerErrors++;
      };
      stats.backend = "worker";
    } catch {
      this.worker = null;
      stats.backend = "sliced";
      stats.workerErrors++;
    }
  }
  submit(job, context) {
    if (this.closed || this.job) return;
    this.job = context;
    if (this.worker) {
      try {
        this.worker.postMessage(job, [job.frame.gray.buffer]);
        return;
      } catch {
        this.worker.terminate();
        this.worker = null;
        this.stats.backend = "sliced";
        this.stats.workerErrors++;
      }
    }
    const steps = searchSteps(job);
    let cpu = 0;
    const tick = () => {
      if (this.closed || this.job !== context) return;
      const start3 = performance.now();
      let next;
      do {
        next = steps.next();
      } while (!next.done && performance.now() - start3 < 3);
      cpu += performance.now() - start3;
      if (next.done) this.finish({ ...next.value, workMs: cpu });
      else this.timer = setTimeout(tick, 0);
    };
    this.timer = setTimeout(tick, 0);
  }
  finish(result) {
    const job = this.job;
    this.job = null;
    if (!this.closed && job) this.receive(job, result);
  }
  close() {
    this.closed = true;
    this.job = null;
    clearTimeout(this.timer);
    this.worker?.terminate();
    this.worker = null;
  }
};
var DeskPhotos = class extends LocalDesk {
  constructor(stats, began, report) {
    super(stats);
    this.began = began;
    this.log = report;
    Object.assign(report, {
      backend: null,
      workerErrors: 0,
      requested: 0,
      finished: 0,
      discarded: 0,
      candidates: 0,
      confirmed: 0,
      firstRequestMs: null,
      firstCandidateMs: null,
      firstConfirmedMs: null,
      maxWorkerMs: 0,
      localRejects: {},
      wideOutcomes: {},
      confirmRejects: {},
      samples: []
    });
    this.runner = new SearchRunner(report, (job, result) => this.receive(job, result));
    this.epoch = 0;
    this.cursor = 0;
    this.nextAt = -Infinity;
    this.exposureSerial = 0;
    this.anchorPatterns = /* @__PURE__ */ new WeakMap();
  }
  note(now, event, details = {}) {
    if (this.log.samples.length < 160) this.log.samples.push({ ms: Math.round(now - this.began), event, ...details });
    this.log.latest = { ms: Math.round(now - this.began), event, ...details };
  }
  count(group, name) {
    group[name] = (group[name] || 0) + 1;
  }
  interrupt() {
    this.epoch++;
    this.pending = null;
    this.nextAt = -Infinity;
    this.cursor = 0;
  }
  close() {
    this.interrupt();
    this.runner.close();
  }
  observe(image, k, camera, stage, meters, now, attitude2) {
    if (this.lost) {
      this.interrupt();
      this.lost = false;
    }
    super.observe(image, k, camera, stage, meters, now, attitude2);
  }
  patterns(ref) {
    let anchors3 = this.anchorPatterns.get(ref);
    if (!anchors3) {
      const context = contextImage(ref.frame);
      anchors3 = [...ref.points, ...ref.reserve].map((p, id) => ({
        id,
        X: p.X,
        Y: p.Y,
        sector: p.sector,
        pattern: Float32Array.from(p.f.pattern, (v) => v / Math.sqrt(p.f.energy)),
        context: contextPattern(context, p.f.x, p.f.y)
      }));
      this.anchorPatterns.set(ref, anchors3);
    }
    return anchors3;
  }
  request(frame, image, k, now, exposure, sequence, attitude2) {
    if (this.runner.job || now < this.nextAt || !this.refs.length) return;
    const index = this.refs.length - 1 - this.cursor++ % this.refs.length, ref = this.refs[index];
    const params = { fx: k.fx, fy: k.fy, cx: k.cx, cy: k.cy };
    const data = { width: image.width, height: image.height, frame, k: params, anchors: this.patterns(ref) };
    const context = {
      epoch: this.epoch,
      ref,
      index,
      now,
      exposure,
      sequence,
      k: params,
      q: this.registeredAttitude(attitude2),
      last: this.last,
      width: image.width,
      height: image.height
    };
    this.log.requested++;
    this.log.firstRequestMs ??= Math.round(now - this.began);
    if (this.log.requested === 1 || this.log.requested % 12 === 0) this.note(now, "wide-start", { reference: index, localAgeMs: Math.round(now - this.last.time) });
    this.nextAt = now + 70;
    const near = brief();
    const pose = this.locate(ref, frame, k, image.width, image.height, ref.view, 140, context.q, near, 10);
    if (pose) {
      this.queuePose(context, pose, now, {
        reference: index,
        method: "reference-view",
        points: near.points,
        sectors: near.sectors,
        inliers: pose.count,
        residualPx: round4(pose.medianErrorPx)
      });
      this.count(this.log.wideOutcomes, "reference-view");
      return;
    }
    this.runner.submit(data, context);
  }
  receive(job, result) {
    this.log.finished++;
    this.log.maxWorkerMs = Math.max(this.log.maxWorkerMs, round4(result.workMs));
    if (job.epoch !== this.epoch || !this.refs.includes(job.ref)) {
      this.log.discarded++;
      return;
    }
    const { ref, q: q2 } = job;
    const { fit: fit8 } = result;
    let pose = null, source = result.reason;
    if (fit8 && fit8.count >= 10) pose = { ...unpack(ref, fit8), count: fit8.count, medianErrorPx: fit8.medianErrorPx };
    if (q2 && result.hits && (!pose || Math.abs(pose.q.dot(q2)) < degreesDot(4))) {
      const points3 = [...ref.points, ...ref.reserve];
      const found = result.hits.map((h) => ({ ...h, point: points3[h.id].point }));
      const constrained = rotatedPose(found, q2, job.last, job.k);
      pose = constrained && constrained.count >= 10 ? constrained : null;
      source = pose ? "attitude-fit" : "geometry";
    }
    if (pose && !(pose.p.clone().sub(ref.origin).dot(ref.normal) > 0)) pose = null;
    const now = performance.now(), latency = now - job.now;
    this.count(this.log.wideOutcomes, source);
    const details = {
      reference: job.index,
      points: result.summary.points,
      sectors: result.summary.sectors,
      spanX: round4(result.summary.spanX),
      spanY: round4(result.summary.spanY),
      inliers: pose?.count ?? result.summary.inliers,
      residualPx: pose ? round4(pose.medianErrorPx) : null,
      workMs: round4(result.workMs),
      latencyMs: round4(latency)
    };
    if (!pose || latency > 420) {
      if (pose) this.count(this.log.confirmRejects, "worker-result-aged");
      if (this.log.finished < 6 || this.log.finished % 10 === 0) this.note(now, pose ? "result-aged" : source, details);
      return;
    }
    this.queuePose(job, pose, now, details);
  }
  queuePose(job, pose, now, details) {
    this.pending = { ...job, pose, details };
    this.log.candidates++;
    this.log.firstCandidateMs ??= Math.round(now - this.began);
    this.note(now, "wide-candidate", details);
  }
  confirm(frame, image, k, now, exposure, sequence, attitude2) {
    const c = this.pending;
    const age = exposure - c.exposure;
    if (c.epoch !== this.epoch || age > 420 || c.width !== image.width || c.height !== image.height) {
      this.pending = null;
      this.count(this.log.confirmRejects, "expired-or-new-stream");
      return null;
    }
    if (age < 50 || sequence <= c.sequence) return null;
    const detail = brief();
    const pose = this.locate(c.ref, frame, k, image.width, image.height, c.pose, age, this.registeredAttitude(attitude2), detail, 10);
    const shift = pose ? pose.p.distance(c.pose.p) * this.meters : null;
    const agrees2 = pose && shift <= 0.035 && Math.abs(pose.q.dot(c.pose.q)) >= degreesDot(4);
    if (!agrees2) {
      this.count(this.log.confirmRejects, pose ? "two-poses-disagree" : detail.reason);
      this.note(now, "confirmation-miss", { points: detail.points, sectors: detail.sectors, reason: pose ? "two-poses-disagree" : detail.reason });
      this.pending = null;
      return null;
    }
    this.log.confirmed++;
    this.log.firstConfirmedMs ??= Math.round(now - this.began);
    this.note(now, "confirmed", {
      reference: c.index,
      frameSeparationMs: round4(age),
      inliers: pose.count,
      firstInliers: c.pose.count,
      residualPx: round4(pose.medianErrorPx),
      betweenCm: round4(100 * shift)
    });
    pose.source = "desk-wide";
    return pose;
  }
  accept(pose, now) {
    this.last = { ...pose, time: now };
    this.stats.matched++;
    this.stats.lastInliers = pose.count;
    this.stats.lastErrorPx = round4(pose.medianErrorPx);
    if (pose.usedReserve) this.stats.reserveFrames = (this.stats.reserveFrames || 0) + 1;
    this.interrupt();
    return pose;
  }
  estimate(image, k, now, attitude2, exposure = now) {
    if (!this.last || !this.refs.length) return null;
    const sequence = ++this.exposureSerial, dt2 = now - this.last.time;
    this.lost = true;
    this.stats.attempts++;
    const frame = sampleImage(image), detail = brief();
    if (dt2 >= 0 && dt2 <= 420) {
      const q2 = this.registeredAttitude(attitude2);
      for (let j = this.refs.length - 1; j >= 0; j--) {
        const near = this.locate(this.refs[j], frame, k, image.width, image.height, this.last, dt2, q2, detail);
        if (near) return this.accept(near, now);
      }
      this.stats.unmatched++;
    } else {
      this.stats.gaps++;
      detail.reason = "local-age";
    }
    this.count(this.log.localRejects, detail.reason);
    if (this.log.requested === 0 || this.stats.attempts % 20 === 0) this.note(now, "near-miss", { ...detail, ageMs: Math.round(dt2) });
    if (this.pending) {
      const pose = this.confirm(frame, image, k, now, exposure, sequence, attitude2);
      if (pose) return this.accept(pose, now);
    }
    if (!this.pending) this.request(frame, image, k, now, exposure, sequence, attitude2);
    return null;
  }
};

// review:/reviews/torafugu-nabe-set/20261208-nabe-surface-light-v075/point-layout.mjs
function peaks(p, frame, radius5, k) {
  const { w, h, gray } = frame, fx = Math.round((p.u - 1) / 4), fy = Math.round((p.y - 1) / 4);
  const options = [], f = p.f;
  for (let y2 = Math.max(2, fy - radius5); y2 <= Math.min(h - 3, fy + radius5); y2++)
    for (let x2 = Math.max(2, fx - radius5); x2 <= Math.min(w - 3, fx + radius5); x2++) {
      let i = 0, sum = 0, sq = 0, dot12 = 0;
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
        const v = gray[(y2 + dy) * w + x2 + dx];
        sum += v;
        sq += v * v;
        dot12 += v * f.pattern[i++];
      }
      const e = sq - sum * sum / 25;
      if (e < 40) continue;
      const score = dot12 / Math.sqrt(e * f.energy);
      if (score >= 0.79) options.push({ x: x2, y: y2, score });
    }
  if (!options.length) return [];
  options.sort((a, b) => b.score - a.score);
  const chosen = [], top = options[0].score;
  for (const v of options) {
    if (v.score < top - 0.13) break;
    if (chosen.some((q2) => (v.x - q2.x) ** 2 + (v.y - q2.y) ** 2 <= 2)) continue;
    if (chosen.length === 4) {
      if (v.score >= top - 0.04) return [];
      break;
    }
    const u = v.x * 4 + 1, y2 = v.y * 4 + 1;
    chosen.push({ ...v, u, v: y2, nx: (u - k.cx) / k.fx, ny: (k.cy - y2) / k.fy });
  }
  if (chosen.length) chosen[0].unique = top >= 0.84 && (!chosen[1] || top - chosen[1].score >= 0.055);
  return chosen;
}
function solveLayout(landmarks, frame, k, last, q2, dt2, ref, meters) {
  const inverse = q2.clone().invert(), records = [];
  for (const p of landmarks) {
    const options = peaks(p, frame, dt2 > 90 ? 9 : 6, k);
    if (!options.length) continue;
    const ray3 = inverse.transformVector(p.point.clone().sub(last.p));
    for (const h of options) {
      h.bx = ray3.x + h.nx * ray3.z;
      h.by = ray3.y + h.ny * ray3.z;
    }
    records.push({ p, options, ray: ray3 });
  }
  const seeds = records.filter((r) => r.options[0].unique).sort((a, b) => b.options[0].score - a.options[0].score);
  if (records.length < 10 || seeds.length < 3 || new Set(seeds.map((r) => r.p.sector)).size < 2) return null;
  let best = null;
  const modes = [];
  for (const r of seeds.slice(0, 12)) {
    const h = r.options[0];
    for (const other of records) {
      if (r.p.sector === other.p.sector) continue;
      for (const g of other.options.slice(0, 2)) {
        const nx = h.nx - g.nx, ny = h.ny - g.ny, spread = nx * nx + ny * ny;
        if (spread < 0.038) continue;
        const z2 = (nx * (h.bx - g.bx) + ny * (h.by - g.by)) / spread;
        const x2 = (h.bx + g.bx - (h.nx + g.nx) * z2) / 2, y2 = (h.by + g.by - (h.ny + g.ny) * z2) / 2;
        if (Math.hypot(x2, y2, z2) * meters >= Math.min(0.15, 0.028 + 1e-3 * dt2)) continue;
        let cost = 0, unique = 0, strong = 0, sectors = 0;
        const hits = [];
        for (const entry of records) {
          const d = z2 - entry.ray.z;
          if (d <= 0) continue;
          const u = k.cx + k.fx * (entry.ray.x - x2) / d, v = k.cy - k.fy * (entry.ray.y - y2) / d;
          let bestError = 6.25, hit = null;
          for (const option of entry.options) {
            const err = (option.u - u) ** 2 + (option.v - v) ** 2;
            if (err < bestError) {
              hit = option;
              bestError = err;
            }
          }
          if (!hit) continue;
          const p = entry.p;
          hits.push({ X: p.X, Y: p.Y, sector: p.sector, point: p.point, u: hit.u, v: hit.v });
          if (hit.unique) unique++;
          if (hit.score >= 0.84) strong++;
          sectors |= 1 << p.sector;
          cost += bestError;
        }
        if (hits.length < 10 || unique < 3 || strong < 7 || (sectors & 1) + (sectors >> 1 & 1) + (sectors >> 2 & 1) + (sectors >> 3 & 1) < 3) continue;
        const xs = hits.map((h2) => h2.u), ys = hits.map((h2) => h2.v);
        if (Math.max(...xs) - Math.min(...xs) < 0.24 * frame.w * 4 || Math.max(...ys) - Math.min(...ys) < 0.2 * frame.h * 4) continue;
        const score = hits.length - cost / (10 * hits.length);
        const mode2 = modes.find((m) => Math.hypot(x2 - m.x, y2 - m.y, z2 - m.z) * meters < 0.02);
        if (mode2 && mode2.score >= score) continue;
        const item = mode2 || {};
        Object.assign(item, { x: x2, y: y2, z: z2, score, hits });
        if (!mode2) modes.push(item);
        if (!best || item.score > best.score) best = item;
      }
    }
  }
  if (!best || modes.some((m) => m !== best && m.score > best.score - 2 && Math.hypot(m.x - best.x, m.y - best.y, m.z - best.z) * meters >= 0.025)) return null;
  const pose = rotatedPose(best.hits, q2, last, k);
  if (!pose || pose.count < 10 || Math.abs(last.q.dot(pose.q)) <= 0.985 || pose.p.distance(last.p) * meters >= Math.min(0.15, 0.028 + 1e-3 * dt2) || pose.p.clone().sub(ref.origin).dot(ref.normal) <= 0) return null;
  return pose;
}

// review:/reviews/torafugu-nabe-set/20261208-nabe-surface-light-v075/surface-evidence.mjs
var stride3 = 4;
var vec3 = (x2, y2, z2) => new pc.Vec3(x2, y2, z2);
function rememberView(t, image, camera, now) {
  const history4 = t.deskStartViews ??= [];
  if (history4.length && now - history4.at(-1).view.time < 150) return;
  const p = camera.getPosition().clone(), q2 = camera.getRotation().clone();
  history4.push({ frame: sampleImage(image), view: { p, q: q2, time: now, inv: camera.getWorldTransform().clone().invert() } });
  while (history4.length > 10 || now - history4[0].view.time > 1900) history4.shift();
}
function align2(ref, view, other, k) {
  const { w, h } = ref.frame, old = other.frame, previous3 = other.view.inv;
  const base = previous3.transformPoint(view.p), height = ref.origin.clone().sub(view.p).dot(ref.normal);
  function column(x2, y2) {
    const ray3 = view.q.transformVector(vec3((stride3 * x2 + 1 - k.cx) / k.fx, (k.cy - stride3 * y2 - 1) / k.fy, -1));
    const v = previous3.transformVector(ray3).mulScalar(height).addScaled(base, ref.normal.dot(ray3));
    return [(k.cx - 1) * v.z - k.fx * v.x, (k.cy - 1) * v.z + k.fy * v.y, stride3 * v.z];
  }
  const c = column(0, 0), a = column(1, 0).map((v, i) => v - c[i]), b = column(0, 1).map((v, i) => v - c[i]);
  const pixels = new Float32Array(w * h).fill(NaN);
  for (let y2 = 0; y2 < h; y2++) {
    let u = c[0] + b[0] * y2, v = c[1] + b[1] * y2, d = c[2] + b[2] * y2;
    for (let x2 = 0; x2 < w; x2++, u += a[0], v += a[1], d += a[2]) {
      if (d <= 1e-8) continue;
      const sx = u / d, sy = v / d, ix = Math.floor(sx), iy = Math.floor(sy);
      if (ix < 0 || iy < 0 || ix >= old.w - 1 || iy >= old.h - 1) continue;
      const i = iy * old.w + ix, fx = sx - ix, fy = sy - iy, g = old.gray;
      pixels[y2 * w + x2] = (1 - fy) * ((1 - fx) * g[i] + fx * g[i + 1]) + fy * ((1 - fx) * g[i + old.w] + fx * g[i + old.w + 1]);
    }
  }
  return pixels;
}
function compare(f, source, aligned) {
  const { w, gray } = source, p = f.y * w + f.x;
  const stencil2 = [];
  let mean = 0;
  for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) {
    const v = gray[p + j * w + i];
    mean += v;
    stencil2.push(v);
  }
  mean /= stencil2.length;
  let energy2 = 0;
  for (let i = 0; i < stencil2.length; i++) {
    stencil2[i] -= mean;
    energy2 += stencil2[i] * stencil2[i];
  }
  if (energy2 < 50) return "weak";
  function corr(dx, dy) {
    let sum = 0, sq = 0, dot12 = 0, n = 0;
    for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) {
      const v = aligned[p + (j + dy) * w + i + dx];
      sum += v;
      sq += v * v;
      dot12 += v * stencil2[n++];
    }
    const e = sq - sum * sum / n;
    return Number.isFinite(e) && e > energy2 * 0.16 && e < energy2 * 6.25 ? dot12 / Math.sqrt(e * energy2) : -2;
  }
  const at = corr(0, 0);
  if (at < 0.73) return "appearance";
  for (const [dx, dy] of [[-2, 0], [2, 0], [0, -2], [0, 2], [-2, -2], [2, -2], [-2, 2], [2, 2]]) {
    if (corr(dx, dy) > at + 0.035) return "different-motion";
  }
  return "supported";
}
function corners(frame, supported) {
  const { w, h, gray } = frame, rows2 = [];
  for (let y2 = 7; y2 < h - 7; y2 += 2) for (let x2 = 7; x2 < w - 7; x2 += 2) {
    let xx = 0, xy = 0, yy = 0;
    for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) {
      const n = (y2 + j) * w + x2 + i, gx = gray[n + 1] - gray[n - 1], gy = gray[n + w] - gray[n - w];
      xx += gx * gx;
      xy += gx * gy;
      yy += gy * gy;
    }
    const score = (xx + yy - Math.hypot(xx - yy, 2 * xy)) / 2;
    if (score > 33) rows2.push({ x: x2, y: y2, score, tile: Math.floor(x2 * 8 / w) + 8 * Math.floor(y2 * 8 / h), quadrant: (x2 >= w / 2 ? 1 : 0) + (y2 >= h / 2 ? 2 : 0) });
  }
  const tiles = /* @__PURE__ */ new Map(), attempts = /* @__PURE__ */ new Map(), out = [];
  for (const f of rows2.sort((a, b) => b.score - a.score)) {
    const group = tiles.get(f.tile) || [];
    if (group.length >= 2 || group.some((g) => (g.x - f.x) ** 2 + (g.y - f.y) ** 2 < 22)) continue;
    const tries = attempts.get(f.tile) ?? 0;
    if (tries >= 24) continue;
    attempts.set(f.tile, tries + 1);
    if (!supported(f)) continue;
    const values = [];
    for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) values.push(gray[(f.y + j) * w + f.x + i]);
    const mean = values.reduce((s, v) => s + v, 0) / 25;
    f.pattern = values.map((v) => v - mean);
    f.energy = f.pattern.reduce((s, v) => s + v * v, 0);
    if (f.energy < 40) continue;
    group.push(f);
    tiles.set(f.tile, group);
    out.push(f);
  }
  return out;
}
function landmark(f, ref, view, k, meters) {
  const ray3 = view.q.transformVector(vec3((f.x * stride3 + 1 - k.cx) / k.fx, (k.cy - f.y * stride3 - 1) / k.fy, -1));
  const distance2 = ref.origin.clone().sub(view.p).dot(ref.normal) / ref.normal.dot(ray3);
  if (!(distance2 > 0 && distance2 < ref.depth * 2.5)) return null;
  const point = view.p.clone().addScaled(ray3, distance2), off = point.clone().sub(ref.origin);
  if (off.length() * meters > 0.55) return null;
  return { f, point, X: off.dot(ref.ex) / ref.depth, Y: off.dot(ref.ey) / ref.depth, sector: f.quadrant };
}
var SurfaceDesk = class extends DeskPhotos {
  constructor(stats, began, report) {
    super(stats, began, report);
    this.views = [];
    this.lastWitness = -Infinity;
    this.extensions = [];
    this.rootViews = [];
    this.surface = report.surfaceEvidence = {
      examined: 0,
      captured: 0,
      noBaseline: 0,
      tooFew: 0,
      checked: 0,
      supported: 0,
      appearance: 0,
      moved: 0,
      latest: [],
      maxRetained: 0,
      extensions: 0,
      extensionFrames: 0,
      firstNativeReferenceMs: null,
      unwitnessedFrames: 0,
      maxSelectionMs: 0
    };
  }
  observe(image, k, camera, stage, meters, now, attitude2) {
    this.k = k;
    if (this.lost) {
      this.interrupt();
      this.lost = false;
    }
    this.meters = meters;
    const p = camera.getPosition().clone(), q2 = camera.getRotation().clone();
    this.last = { p, q: q2, inv: camera.getWorldTransform().clone().invert(), time: now };
    this.registration = attitude2 ? { id: attitude2.id, q: q2.clone().mul(attitude2.q.clone().invert()) } : null;
    if (this.primeOne(now)) return;
    if (now - this.lastPhoto < (this.refs.length ? 245 : 120)) return;
    this.lastPhoto = now;
    const origin = stage.getPosition().clone(), normal = stage.up.clone().normalize(), depth = origin.distance(p);
    if (!(depth > 0 && meters > 0 && origin.clone().sub(p).dot(normal) < 0)) return;
    const ex = stage.right.clone().normalize(), ey = normal.clone().cross(normal, ex).normalize();
    const started = performance.now();
    this.retain({ origin, ex, ey, normal, depth, frame: sampleImage(image) });
    this.surface.maxSelectionMs = Math.max(this.surface.maxSelectionMs, Math.round(performance.now() - started));
  }
  retain(ref) {
    const view = this.last;
    const supported = this.select(ref, view, this.views);
    if (view.time - this.lastWitness >= 120) {
      this.views.push({ frame: ref.frame, view });
      if (this.views.length > 7) this.views.splice(1, 1);
      this.lastWitness = view.time;
    }
    if (supported) this.storeReference(ref, view, view.time);
  }
  storeReference(ref, view, now) {
    this.surface.captured++;
    this.stats.captured++;
    this.stats.maxPatches = Math.max(this.stats.maxPatches, ref.points.length);
    this.surface.firstNativeReferenceMs ??= Math.round(now - this.began);
    const live = this.last;
    this.last = view;
    try {
      super.retain(ref);
    } finally {
      this.last = live;
    }
  }
  prime(history4, k, stage, meters, now) {
    this.k = k;
    this.meters = meters;
    const origin = stage.getPosition().clone(), normal = stage.up.clone().normalize(), ex = stage.right.clone().normalize();
    this.plane = { origin, normal, ex, ey: normal.clone().cross(normal, ex).normalize() };
    this.views = (history4 ?? []).filter((s) => now - s.view.time <= 1900 && s.view.p.clone().sub(origin).dot(normal) > 0);
    const queue = [];
    for (const item of [...this.views].reverse()) {
      if (queue.every((s) => s.view.p.distance(item.view.p) * meters >= 0.028)) queue.push(item);
      if (queue.length === 3) break;
    }
    this.seedQueue = queue;
    this.nextSeedAt = now;
    this.surface.prePlacementViews = this.views.length;
    this.surface.prePlacementReferences = 0;
  }
  primeOne(now) {
    if (!this.seedQueue?.length || now < this.nextSeedAt) return false;
    const { view, frame } = this.seedQueue.shift(), ref = { ...this.plane, depth: view.p.distance(this.plane.origin), frame };
    const start3 = performance.now();
    if (this.select(ref, view, this.views)) {
      this.storeReference(ref, view, now);
      this.surface.prePlacementReferences++;
    }
    this.surface.maxSelectionMs = Math.max(this.surface.maxSelectionMs, Math.round(performance.now() - start3));
    this.nextSeedAt = now + 70;
    return true;
  }
  select(ref, view, views) {
    const k = this.k, stats = this.surface;
    const recent = views.filter((r) => r.frame.w === ref.frame.w && r.frame.h === ref.frame.h);
    const witnesses = recent.map((r) => {
      const delta4 = view.p.clone().sub(r.view.p);
      const baseline = this.meters * Math.hypot(delta4.dot(ref.ex), delta4.dot(ref.ey));
      return { r, baseline };
    }).filter((w) => w.baseline >= 0.025 && w.baseline <= 0.2 && w.baseline * k.fx / (ref.depth * this.meters) >= 9).sort((a, b) => Math.abs(a.baseline - 0.055) - Math.abs(b.baseline - 0.055)).slice(0, 2);
    stats.examined++;
    if (!witnesses.length) {
      stats.noBaseline++;
      return;
    }
    const aligned = witnesses.map((w) => align2(ref, view, w.r, k));
    const byTile = /* @__PURE__ */ new Map(), kept = [], rejected2 = { appearance: 0, moved: 0 };
    const candidates = corners(ref.frame, (f) => {
      const results = aligned.map((pixels) => compare(f, ref.frame, pixels));
      stats.checked++;
      if (!results.includes("supported")) {
        if (results.includes("different-motion")) rejected2.moved++;
        else rejected2.appearance++;
        return false;
      }
      return true;
    });
    for (const f of candidates) {
      const p = landmark(f, ref, view, k, this.meters);
      if (!p) continue;
      const area = byTile.get(f.tile) || [];
      if (area.length >= 2 || kept.some((o) => (o.f.x - f.x) ** 2 + (o.f.y - f.y) ** 2 < 22)) continue;
      area.push(p);
      byTile.set(f.tile, area);
      kept.push(p);
    }
    stats.appearance += rejected2.appearance;
    stats.moved += rejected2.moved;
    stats.supported += kept.length;
    const sectors = new Set(kept.map((p) => p.sector)).size;
    const sample5 = {
      ms: Math.round(view.time - this.began),
      baseCm: witnesses.map((w) => Math.round(1e3 * w.baseline) / 10),
      supported: kept.length,
      sectors,
      ...rejected2
    };
    stats.latest.push(sample5);
    if (stats.latest.length > 16) stats.latest.shift();
    if (kept.length < 10 || sectors < 3) {
      stats.tooFew++;
      return;
    }
    const first = [...byTile.values()].map((a) => a[0]), rest = [...byTile.values()].map((a) => a[1]).filter(Boolean);
    const ordered = [...first, ...rest].slice(0, 64), points3 = [], reserve = [];
    for (const sector of [0, 1, 2, 3]) {
      const part = ordered.filter((p) => p.sector === sector);
      points3.push(...part.slice(0, 7));
      reserve.push(...part.slice(7, 16));
    }
    ref.points = points3;
    ref.reserve = reserve;
    stats.maxRetained = Math.max(stats.maxRetained, points3.length + reserve.length);
    return true;
  }
  estimate(image, k, now, attitude2, exposure = now) {
    if (!this.refs.length) this.primeOne(now);
    if (!this.refs.length) this.surface.unwitnessedFrames++;
    const pose = super.estimate(image, k, now, attitude2, exposure);
    if (!pose || pose.extension || pose.count < 10 || pose.medianErrorPx > 1.3 || !this.refs.length) return pose;
    const old = this.rootViews.at(-1)?.view;
    if (old && (now - old.time < 170 || old.p.distance(pose.p) * this.meters < 0.023)) return pose;
    const base = this.refs[0], view = this.last, frame = sampleImage(image);
    const ref = {
      origin: base.origin,
      normal: base.normal,
      ex: base.ex,
      ey: base.ey,
      depth: view.p.distance(base.origin),
      view,
      frame
    };
    const independent2 = this.rootViews.filter((w) => now - w.view.time < 900);
    const started = performance.now();
    if (independent2.length && this.select(ref, view, independent2)) {
      this.extensions.push(ref);
      if (this.extensions.length > 3) this.extensions.shift();
      this.surface.extensions++;
    }
    this.surface.maxSelectionMs = Math.max(this.surface.maxSelectionMs, Math.round(performance.now() - started));
    this.rootViews.push({ frame, view });
    if (this.rootViews.length > 4) this.rootViews.shift();
    return pose;
  }
  locate(ref, frame, k, width, height, last, dt2, q2, detail, minPoints = 7) {
    const single = super.locate(ref, frame, k, width, height, last, dt2, q2, detail, minPoints);
    if (single || !q2 || minPoints === 7 && ref !== this.refs[0]) return single;
    if (minPoints === 7) {
      for (let i = this.extensions.length - 1; i >= 0; i--) {
        const extra = super.locate(this.extensions[i], frame, k, width, height, last, dt2, q2, detail, 10);
        if (extra) {
          extra.extension = true;
          this.surface.extensionFrames++;
          return extra;
        }
      }
    }
    const direct = this.pooled(this.refs, ref, frame, k, width, height, last, dt2, q2, detail);
    if (direct) {
      this.surface.joined = (this.surface.joined ?? 0) + 1;
      return direct;
    }
    if (!this.extensions.length || minPoints !== 7) return null;
    const mixed = this.pooled([...this.refs, ...this.extensions], ref, frame, k, width, height, last, dt2, q2, detail);
    if (mixed) {
      mixed.extension = true;
      this.surface.extensionFrames++;
    }
    return mixed;
  }
  pooled(sources, ref, frame, k, width, height, last, dt2, q2, detail) {
    if (sources.length < 2) return null;
    const inv3 = new pc.Mat4().setTRS(last.p, q2, pc.Vec3.ONE).invert();
    const bins = Array.from({ length: 48 }, () => []), kept = [];
    const views = [...sources].sort((a, b) => a.view.p.distance(last.p) - b.view.p.distance(last.p));
    for (const saved2 of views) for (const p of [...saved2.points, ...saved2.reserve]) {
      const v = inv3.transformPoint(p.point);
      if (v.z >= -0.01 * ref.depth) continue;
      const u = k.cx - k.fx * v.x / v.z, y2 = k.cy + k.fy * v.y / v.z;
      if (u < 10 || u >= width - 10 || y2 < 10 || y2 >= height - 10) continue;
      const tile = Math.floor(u * 6 / width) + 6 * Math.floor(y2 * 8 / height), bucket = bins[tile];
      if (bucket.length >= 4 || kept.some((i) => (i.u - u) ** 2 + (i.y - y2) ** 2 < 100)) continue;
      const offset3 = p.point.clone().sub(ref.origin);
      const item = {
        f: p.f,
        point: p.point,
        u,
        y: y2,
        X: offset3.dot(ref.ex) / ref.depth,
        Y: offset3.dot(ref.ey) / ref.depth,
        sector: (u >= width / 2 ? 1 : 0) + (y2 >= height / 2 ? 2 : 0)
      };
      bucket.push(item);
      kept.push(item);
    }
    const all = [];
    for (let rank = 0; rank < 4; rank++) for (const bucket of bins) if (bucket[rank]) all.push(bucket[rank]);
    if (all.length < 10) return null;
    const joined = { ...ref, points: all.slice(0, 32), reserve: all.slice(32, 98) };
    return super.locate(joined, frame, k, width, height, last, dt2, q2, detail, 10) || solveLayout([...joined.points, ...joined.reserve], frame, k, last, q2, dt2, ref, this.meters);
  }
  close() {
    super.close();
    this.views.length = 0;
    this.rootViews.length = 0;
    this.extensions.length = 0;
    this.seedQueue = [];
  }
};

// review:/reviews/torafugu-nabe-set/20261208-nabe-desk-b-076-078/wide-layout.mjs
var tolerance = 3.6;
function rays(record, basis, k) {
  const { anchor, options, unique } = record;
  const world3 = basis[0].map((v, i) => v * anchor.X + basis[1][i] * anchor.Y);
  return { anchor, unique, world: world3, options: options.map((hit) => {
    const x2 = (hit.u - k.cx) / k.fx, y2 = (k.cy - hit.v) / k.fy;
    return { hit, x: x2, y: y2, bx: world3[0] + x2 * world3[2], by: world3[1] + y2 * world3[2] };
  }) };
}
function solve6(points3) {
  const n = points3.length;
  let x2 = 0, y2 = 0, bx = 0, by = 0;
  for (const p of points3) {
    x2 += p.x;
    y2 += p.y;
    bx += p.bx;
    by += p.by;
  }
  x2 /= n;
  y2 /= n;
  bx /= n;
  by /= n;
  let xx = 0, xy = 0;
  for (const p of points3) {
    xx += (p.x - x2) ** 2 + (p.y - y2) ** 2;
    xy += (p.x - x2) * (p.bx - bx) + (p.y - y2) * (p.by - by);
  }
  const z2 = xy / xx;
  if (!(z2 > 0.3 && z2 < 2.8 && xx / n > 15e-4)) return null;
  return [bx - x2 * z2, by - y2 * z2, z2];
}
function match3(rows2, pose, k) {
  const [tx, ty, tz] = pose, claims = /* @__PURE__ */ new Map();
  for (const row of rows2) {
    const [X, Y, Z] = row.world, depth = tz - Z;
    if (depth < 0.18) continue;
    const u = k.cx + k.fx * (X - tx) / depth, v = k.cy - k.fy * (Y - ty) / depth;
    let best = null, error2 = tolerance ** 2;
    for (const p of row.options) {
      const e = (p.hit.u - u) ** 2 + (p.hit.v - v) ** 2;
      if (e < error2) {
        error2 = e;
        best = p;
      }
    }
    if (!best) continue;
    const cell2 = best.hit.cell;
    if (!claims.has(cell2) || error2 < claims.get(cell2).error) claims.set(cell2, { p: best, error: error2, unique: row.unique });
  }
  const items = Array.from(claims.values()).sort((a, b) => a.error - b.error);
  return { pose, items, count: items.length, cost: items.length ? items.reduce((s, c) => s + c.error, 0) / items.length : Infinity };
}
function coverage2(fit8, w, h) {
  const hits = fit8.items.map((r) => r.p.hit), span2 = (xs) => Math.max(...xs) - Math.min(...xs);
  return new Set(hits.map((r) => r.sector)).size >= 3 && span2(hits.map((r) => r.u)) > 0.24 * w && span2(hits.map((r) => r.v)) > 0.2 * h;
}
var better = (a, b) => a.count > b.count || a.count === b.count && a.cost < b.cost;
function* layoutSteps(records, job) {
  const stats = { groups: records.length, ambiguous: records.filter((r) => !r.unique).length, proposals: 0, inliers: 0 };
  const end = (reason) => ({ reason, stats });
  if (!job.basis || !stats.ambiguous || records.length < 10) return end("layout-insufficient");
  const rows2 = records.map((r) => rays(r, job.basis, job.k));
  const buckets = [0, 1, 2, 3].map((s) => rows2.filter((r) => r.anchor.sector === s).sort((a, b) => a.options.length - b.options.length));
  const seeds = [];
  for (let j = 0; j < 4; j++) for (const bucket of buckets) if (bucket[j]) seeds.push(bucket[j]);
  const poses = [];
  for (let i = 0; i < seeds.length; i++) {
    const a = seeds[i];
    for (let j = 0; j < i; j++) {
      const b = seeds[j];
      if (a.anchor.sector === b.anchor.sector) continue;
      for (const first of a.options) for (const second of b.options) {
        const p = solve6([first, second]);
        if (!p) continue;
        stats.proposals++;
        const fit8 = match3(rows2, p, job.k);
        if (fit8.count < 9 || !coverage2(fit8, job.width, job.height)) continue;
        const refined = solve6(fit8.items.map((v) => v.p));
        if (!refined) continue;
        const final = match3(rows2, refined, job.k);
        if (final.count < 10 || !coverage2(final, job.width, job.height)) continue;
        const same = poses.findIndex((old) => Math.hypot(...old.pose.map((v, n) => v - refined[n])) < 0.025);
        if (same < 0) poses.push(final);
        else if (better(final, poses[same])) poses[same] = final;
      }
    }
    if (i % 2 === 1) yield;
  }
  poses.sort((a, b) => b.count - a.count || a.cost - b.cost);
  const win = poses[0];
  if (!win) return end("layout-no-consensus");
  stats.inliers = win.count;
  if (poses.slice(1).some((p) => p.count >= win.count - 2 && p.cost <= win.cost + 4)) return end("layout-competing-geometry");
  if (win.count < Math.ceil(rows2.length * 0.65) || win.items.filter((v) => v.unique).length < 2 && win.count < 13)
    return end("layout-weak-support");
  return { reason: "layout-fit", stats, hits: win.items.map((c) => c.p.hit) };
}

// review:/reviews/torafugu-nabe-set/20261208-nabe-desk-b-076-078/desk-search.mjs
function contextImage2({ gray, w, h }) {
  const data = new Float32Array(w * h);
  for (let y2 = 1; y2 < h - 1; y2++) for (let x2 = 1; x2 < w - 1; x2++) {
    const p = y2 * w + x2;
    data[p] = (gray[p] * 4 + 2 * (gray[p - 1] + gray[p + 1] + gray[p - w] + gray[p + w]) + gray[p - w - 1] + gray[p - w + 1] + gray[p + w - 1] + gray[p + w + 1]) / 16;
  }
  return { data, w, h };
}
var radius3 = 10;
function contextPattern2(c, x2, y2) {
  if (x2 <= radius3 || y2 <= radius3 || x2 >= c.w - radius3 - 1 || y2 >= c.h - radius3 - 1) return null;
  const raw = [];
  for (let j = -radius3; j <= radius3; j += 2) for (let i = -radius3; i <= radius3; i += 2) raw.push(c.data[(y2 + j) * c.w + x2 + i]);
  const mean = raw.reduce((a, b) => a + b, 0) / raw.length;
  const energy2 = Math.sqrt(raw.reduce((s, v) => s + (v - mean) ** 2, 0));
  return energy2 > 1 ? Float32Array.from(raw, (v) => (v - mean) / energy2) : null;
}
function contextScore2(pattern, c, x2, y2) {
  if (x2 <= radius3 || y2 <= radius3 || x2 >= c.w - radius3 - 1 || y2 >= c.h - radius3 - 1) return -2;
  let sum = 0, sq = 0, dot12 = 0, n = 0;
  for (let j = -radius3; j <= radius3; j += 2) for (let i = -radius3; i <= radius3; i += 2) {
    const v = c.data[(y2 + j) * c.w + x2 + i];
    sum += v;
    sq += v * v;
    dot12 += pattern[n++] * v;
  }
  const energy2 = sq - sum * sum / n;
  return energy2 > 1 ? dot12 / Math.sqrt(energy2) : -2;
}
function imagePatches2(frame) {
  const { gray, w, h } = frame, energies = new Float32Array(w * h);
  const positions = [], packed = new Float32Array(Math.max(0, (w - 4) * (h - 4)) * 25);
  let offset3 = 0;
  for (let y2 = 2; y2 < h - 2; y2++) for (let x2 = 2; x2 < w - 2; x2++) {
    let sum = 0, squares = 0;
    const pos = y2 * w + x2;
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
      const val = gray[pos + dy * w + dx];
      sum += val;
      squares += val * val;
    }
    const energy2 = squares - sum * sum / 25;
    if (energy2 <= 40) continue;
    positions.push(pos);
    energies[pos] = 1 / Math.sqrt(energy2);
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) packed[offset3++] = gray[pos + dy * w + dx] - sum / 25;
  }
  return { packed, positions, energies, w, h, context: contextImage2(frame) };
}
function searchPoint2(anchor, patches, scores, records) {
  const { packed, positions, energies, w, h } = patches, pattern = anchor.pattern;
  let best = -2, bestAt = -1;
  for (let i = 0; i < positions.length; i++) {
    let dot12 = 0;
    const offset3 = i * 25, pos = positions[i];
    for (let j = 0; j < 25; j++) dot12 += packed[offset3 + j] * pattern[j];
    const score = dot12 * energies[pos];
    scores[pos] = score;
    if (score > best) {
      best = score;
      bestAt = pos;
    }
  }
  if (anchor.context && best > 0.67) {
    let winner = -2, winnerAt = -1;
    for (const pos of positions) {
      const small = scores[pos];
      if (small < 0.62) {
        scores[pos] = -2;
        continue;
      }
      const large = contextScore2(anchor.context, patches.context, pos % w, Math.floor(pos / w));
      const joint = large >= 0.63 ? 0.3 * small + 0.7 * large : -2;
      scores[pos] = joint;
      if (joint > winner) {
        winner = joint;
        winnerAt = pos;
      }
    }
    best = winner;
    bestAt = winnerAt;
    if (best < 0.77) return null;
  } else if (best < 0.87) return null;
  const peaks3 = [];
  const floor = anchor.context ? 0.77 : 0.87;
  const eligible = positions.filter((p) => scores[p] >= floor && scores[p] > best - 0.055).sort((a, b) => scores[b] - scores[a]);
  for (const at of eligible) {
    const x2 = at % w, y2 = Math.floor(at / w);
    if (peaks3.some((p) => (x2 - p.x) ** 2 + (y2 - p.y) ** 2 <= 2)) continue;
    peaks3.push({ at, x: x2, y: y2 });
    if (peaks3.length > 4) return null;
  }
  const options = peaks3.map(({ at, x: x2, y: y2 }) => {
    function offset3(step3) {
      const a = scores[at - step3], b = scores[at + step3], v = scores[at], curve = a + b - 2 * v;
      return a > -0.99 && b > -0.99 && a <= v && b <= v && curve < -2e-3 ? Math.max(-0.5, Math.min(0.5, (a - b) / (2 * curve))) : 0;
    }
    return {
      id: anchor.id,
      X: anchor.X,
      Y: anchor.Y,
      sector: anchor.sector,
      cell: at,
      u: 4 * (x2 + (x2 > 2 && x2 < w - 3 ? offset3(1) : 0)) + 1,
      v: 4 * (y2 + (y2 > 2 && y2 < h - 3 ? offset3(w) : 0)) + 1
    };
  });
  const unique = options.length === 1 && positions.every((pos) => scores[pos] <= best - 0.055 || (pos % w - bestAt % w) ** 2 + (Math.floor(pos / w) - Math.floor(bestAt / w)) ** 2 <= 2);
  if (options.length) records.push({ anchor, options, unique });
  return unique ? options[0] : null;
}
function* searchSteps2(job) {
  const patches = imagePatches2(job.frame), hits = [], records = [];
  const summary = { textured: patches.positions.length, points: 0, sectors: 0, spanX: 0, spanY: 0, inliers: 0, residualPx: null };
  if (patches.positions.length < 10) return { reason: "no-texture", summary };
  const scores = new Float32Array(patches.w * patches.h).fill(-2);
  for (let i = 0; i < job.anchors.length; i++) {
    const hit = searchPoint2(job.anchors[i], patches, scores, records);
    if (hit) hits.push(hit);
    if (i % 4 === 3) yield;
  }
  summary.points = hits.length;
  summary.sectors = new Set(hits.map((r) => r.sector)).size;
  function check(points3) {
    if (points3.length < 10) return { reason: "few-unique-points", summary };
    const x2 = points3.map((p) => p.u), y2 = points3.map((p) => p.v);
    summary.points = points3.length;
    summary.sectors = new Set(points3.map((p) => p.sector)).size;
    summary.spanX = (Math.max(...x2) - Math.min(...x2)) / job.width;
    summary.spanY = (Math.max(...y2) - Math.min(...y2)) / job.height;
    if (summary.sectors < 3 || summary.spanX <= 0.24 || summary.spanY <= 0.2) return { reason: "narrow-coverage", summary };
    const fit8 = photoPose(points3, job.k, job.width, job.height);
    if (fit8) {
      summary.inliers = fit8.count;
      summary.residualPx = fit8.medianErrorPx;
    }
    return { reason: fit8 && fit8.count >= 10 ? "fit" : "geometry", fit: fit8, hits: points3, summary };
  }
  const single = check(hits);
  if (single.reason === "fit") return single;
  const layout2 = yield* layoutSteps(records, job);
  summary.layout = { ...layout2.stats, reason: layout2.reason, unique: hits.length };
  if (!layout2.hits) return single;
  const group = check(layout2.hits);
  if (group.hits) group.reason = "layout-fit";
  return group;
}
function search2(job) {
  const steps = searchSteps2(job);
  let result = steps.next();
  while (!result.done) result = steps.next();
  return result.value;
}

// review:/reviews/torafugu-nabe-set/20261207-nabe-startup-070-072/inertial-fit.mjs
var dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
var norm3 = (a) => Math.hypot(...a);
var delta2 = (a, b) => a.map((v, k) => v - b[k]);
var qdot2 = (a, b) => dot3(a, b) + a[3] * b[3];
function rotate2(q2, v) {
  const [x2, y2, z2, w] = q2, [a, b, c] = v;
  const tx = 2 * (y2 * c - z2 * b), ty = 2 * (z2 * a - x2 * c), tz = 2 * (x2 * b - y2 * a);
  return [a + w * tx + y2 * tz - z2 * ty, b + w * ty + z2 * tx - x2 * tz, c + w * tz + x2 * ty - y2 * tx];
}
function trajectory3(poses, imu, lag) {
  let j = 0;
  const v = [0, 0, 0], x2 = [0, 0, 0], rows2 = [{ ...poses[0], x: x2.slice() }];
  for (let i = 1; i < poses.length; i++) {
    const prev = poses[i - 1], p = poses[i], lo = prev.time + lag, hi = p.time + lag;
    const same = qdot2(prev.q, p.q);
    if (hi - lo > 110 || hi <= lo || Math.abs(same) < 0.999) return null;
    while (j + 1 < imu.length && imu[j + 1].time <= lo) j++;
    let t = lo;
    while (t < hi) {
      const a = imu[j], b = imu[j + 1];
      if (!b || a.time > t || b.time - a.time > 65 || b.time <= a.time) return null;
      const end = Math.min(b.time, hi);
      const sample5 = (time) => {
        const u = (time - a.time) / (b.time - a.time), w = (time - lo) / (hi - lo), sign = same < 0 ? -1 : 1;
        const q2 = prev.q.map((val, k) => val + (sign * p.q[k] - val) * w);
        const len = norm3(q2);
        return rotate2(q2.map((val) => val / len), a.a.map((val, k) => val + (b.a[k] - val) * u));
      };
      const g = sample5(t), h = sample5(end), dt2 = (end - t) / 1e3;
      for (let k = 0; k < 3; k++) {
        x2[k] += v[k] * dt2 + dt2 * dt2 * (2 * g[k] + h[k]) / 6;
        v[k] += (g[k] + h[k]) * dt2 / 2;
      }
      t = end;
      if (t === b.time && t < hi) j++;
    }
    rows2.push({ ...p, x: x2.slice() });
  }
  return rows2;
}
function fit5(rows2, from, to) {
  const n = to - from;
  if (n < 6) return null;
  const t0 = rows2[from].time, dt2 = (rows2[to - 1].time - t0) / 1e3;
  let meanU = 0;
  const mp = [0, 0, 0], mx = [0, 0, 0];
  for (let i = from; i < to; i++) {
    const r = rows2[i];
    meanU += (r.time - t0) / 1e3 / n;
    for (let k = 0; k < 3; k++) {
      mp[k] += r.p[k] / n;
      mx[k] += r.x[k] / n;
    }
  }
  let uu = 0, uq = 0, meanQ = 0;
  const vp = [0, 0, 0], vx = [0, 0, 0];
  for (let i = from; i < to; i++) {
    const r = rows2[i], u = (r.time - t0) / 1e3 - meanU, q2 = u * u * 0.5;
    uu += u * u;
    uq += u * q2;
    meanQ += q2 / n;
    for (let k = 0; k < 3; k++) {
      vp[k] += u * (r.p[k] - mp[k]);
      vx[k] += u * (r.x[k] - mx[k]);
    }
  }
  if (!uu) return null;
  let pp = 0, xx = 0, px = 0, qq = 0;
  const qp = [0, 0, 0], qx = [0, 0, 0];
  for (let i = from; i < to; i++) {
    const r = rows2[i], u = (r.time - t0) / 1e3 - meanU, q2 = 0.5 * u * u - meanQ - u * uq / uu;
    for (let k = 0; k < 3; k++) {
      const p = r.p[k] - mp[k] - u * vp[k] / uu, x2 = r.x[k] - mx[k] - u * vx[k] / uu;
      pp += p * p;
      xx += x2 * x2;
      px += p * x2;
      qp[k] += q2 * p;
      qx[k] += q2 * x2;
    }
    qq += q2 * q2;
  }
  if (!pp || !xx || !qq) return null;
  const s = px / pp;
  const variableP = pp - dot3(qp, qp) / qq, variableX = xx - dot3(qx, qx) / qq, variablePX = px - dot3(qp, qx) / qq;
  return {
    s,
    time: dt2,
    signal: Math.sqrt(xx / n),
    error: Math.sqrt(Math.max(0, xx - px * s) / n),
    strength: norm3(qx) / qq,
    a: qx.map((z2) => z2 / qq),
    quality: px * px / (pp * xx),
    free: variablePX / variableP,
    freeSignal: Math.sqrt(Math.max(0, variableX) / n),
    freeQuality: variablePX * variablePX / (variableP * variableX),
    bias: qx.map((z2, k) => (z2 - s * qp[k]) / qq)
  };
}

// review:/reviews/torafugu-nabe-set/20261208-nabe-desk-b-079-081/angle-image.mjs
function relativeAttitude(ref, current2) {
  if (!ref?.view?.q || !current2) return null;
  const q2 = ref.view.q.clone().invert().mul(current2).normalize(), w = Math.abs(q2.w);
  if (!(w < Math.cos(1.5 * Math.PI / 180) && w > Math.cos(30 * Math.PI / 180))) return null;
  return [q2.x, q2.y, q2.z, q2.w];
}
function viewTransform(q2, k) {
  const inverse = [-q2[0], -q2[1], -q2[2], q2[3]];
  const u = rotate2(inverse, [1 / k.fx, 0, 0]), v = rotate2(inverse, [0, -1 / k.fy, 0]);
  const o = rotate2(inverse, [-k.cx / k.fx, k.cy / k.fy, -1]);
  return { u, v, o, k };
}
function currentPixel(t, u, v) {
  const z2 = t.o[2] + u * t.u[2] + v * t.v[2];
  if (!(z2 < -0.12)) return null;
  return {
    u: t.k.cx - t.k.fx * (t.o[0] + u * t.u[0] + v * t.v[0]) / z2,
    v: t.k.cy + t.k.fy * (t.o[1] + u * t.u[1] + v * t.v[1]) / z2
  };
}
function hasSupport(t, u, v, margin, w, h) {
  for (const dx of [-margin, margin]) for (const dy of [-margin, margin]) {
    const p = currentPixel(t, u + dx, v + dy);
    if (!p || p.u < 1 || p.u > 4 * (w - 1) + 1 || p.v < 1 || p.v > 4 * (h - 1) + 1) return false;
  }
  return true;
}
function rectify(frame, t) {
  const { w, h, gray } = frame, out = new Uint8Array(w * h);
  for (let y2 = 0; y2 < h; y2++) {
    const row = 4 * y2 + 1;
    const x0 = t.o[0] + row * t.v[0], y0 = t.o[1] + row * t.v[1], z0 = t.o[2] + row * t.v[2];
    for (let x2 = 0; x2 < w; x2++) {
      const u = 4 * x2 + 1, z2 = z0 + u * t.u[2];
      if (z2 >= -0.12) continue;
      const px = (t.k.cx - t.k.fx * (x0 + u * t.u[0]) / z2 - 1) * 0.25;
      const py = (t.k.cy + t.k.fy * (y0 + u * t.u[1]) / z2 - 1) * 0.25;
      if (px < 0 || py < 0 || px >= w - 1 || py >= h - 1) continue;
      const a = Math.floor(px), b = Math.floor(py), i = b * w + a, fx = px - a, fy = py - b;
      out[y2 * w + x2] = Math.round((1 - fy) * (gray[i] * (1 - fx) + gray[i + 1] * fx) + fy * (gray[i + w] * (1 - fx) + gray[i + w + 1] * fx));
    }
  }
  return { w, h, gray: out };
}

// review:/reviews/torafugu-nabe-set/20261208-nabe-desk-b-079-081/angle-search.mjs
function* searchSteps3(job) {
  if (!job.relative) return yield* searchSteps2(job);
  const transform = viewTransform(job.relative, job.k);
  const rotated = yield* searchSteps2({ ...job, frame: rectify(job.frame, transform), basis: job.referenceBasis });
  const hits = (rotated.hits || []).filter((h) => hasSupport(transform, h.u, h.v, 42, job.frame.w, job.frame.h)).map((h) => ({ ...h, ...currentPixel(transform, h.u, h.v) }));
  const fit8 = hits.length >= 10 ? photoPose(hits, job.k, job.width, job.height) : null;
  if (fit8?.count >= 10) {
    const span2 = (key3) => Math.max(...hits.map((h) => h[key3])) - Math.min(...hits.map((h) => h[key3]));
    return { reason: "angle-fit", hits, fit: fit8, summary: {
      ...rotated.summary,
      points: hits.length,
      sectors: new Set(hits.map((h) => h.sector)).size,
      spanX: span2("u") / job.width,
      spanY: span2("v") / job.height,
      inliers: fit8.count,
      residualPx: fit8.medianErrorPx,
      angle: "fit"
    } };
  }
  yield;
  const raw = yield* searchSteps2(job);
  raw.summary.angle = hits.length < 10 ? "few-supported-points" : "geometry";
  return raw;
}

// review:/reviews/torafugu-nabe-set/20261208-nabe-desk-b-079-081/angle-local.mjs
function localAligned(desk2, ref, frame, k, width, height, last, age, q2, detail) {
  const relative = relativeAttitude(ref, q2);
  if (!relative) return null;
  const rot = ref.view.q, inv3 = new pc.Mat4().setTRS(last.p, rot, pc.Vec3.ONE).invert();
  let cached = desk2.alignedFrames.get(ref);
  if (!cached || cached.frame !== frame || cached.q.some((v, i) => Math.abs(v - relative[i]) > 1e-7)) {
    const transform = viewTransform(relative, k);
    cached = { frame, q: relative, transform, aligned: null };
    desk2.alignedFrames.set(ref, cached);
  }
  const usable = (p) => {
    const cam = inv3.transformPoint(p.point);
    return cam.z < -0.01 * ref.depth && hasSupport(cached.transform, k.cx - k.fx * cam.x / cam.z, k.cy + k.fy * cam.y / cam.z, 30, frame.w, frame.h);
  };
  const points3 = ref.points.filter(usable), reserve = ref.reserve.filter(usable);
  if (points3.length + reserve.length < 10) return null;
  cached.aligned ??= rectify(frame, cached.transform);
  const pose = LocalDesk.prototype.locate.call(
    desk2,
    { ...ref, points: points3, reserve },
    cached.aligned,
    k,
    width,
    height,
    { p: last.p, q: rot, inv: inv3 },
    age,
    rot,
    detail,
    10
  );
  if (!pose || Math.abs(pose.q.dot(rot)) < Math.cos(2 * Math.PI / 180)) return null;
  const live = pose.q.clone().mul(new pc.Quat(...relative)).normalize();
  return { ...pose, q: live, inv: new pc.Mat4().setTRS(pose.p, live, pc.Vec3.ONE).invert(), source: "desk-angle" };
}

// review:/reviews/torafugu-nabe-set/20261208-nabe-desk-b-079-081/desk-recovery.mjs
var degreesDot2 = (degrees2) => Math.cos(degrees2 * Math.PI / 360);
var brief2 = () => ({ points: 0, sectors: 0, reason: "few-points" });
var round5 = (x2) => Math.round(x2 * 100) / 100;
var SearchRunner2 = class {
  constructor(stats, receive) {
    this.stats = stats;
    this.receive = receive;
    this.job = null;
    this.timer = null;
    this.closed = false;
    try {
      this.worker = new Worker(new URL("./desk-worker.mjs", new URL("../20261208-nabe-desk-b-079-081/desk-recovery.mjs", import.meta.url).href), { type: "module" });
      this.worker.onmessage = (event) => this.finish(event.data);
      this.worker.onerror = (event) => {
        event.preventDefault();
        this.worker?.terminate();
        this.worker = null;
        this.job = null;
        stats.backend = "sliced";
        stats.workerErrors++;
      };
      stats.backend = "worker";
    } catch {
      this.worker = null;
      stats.backend = "sliced";
      stats.workerErrors++;
    }
  }
  submit(job, context) {
    if (this.closed || this.job) return;
    this.job = context;
    if (this.worker) {
      try {
        this.worker.postMessage(job, [job.frame.gray.buffer]);
        return;
      } catch {
        this.worker.terminate();
        this.worker = null;
        this.stats.backend = "sliced";
        this.stats.workerErrors++;
      }
    }
    const steps = searchSteps3(job);
    let cpu = 0;
    const tick = () => {
      if (this.closed || this.job !== context) return;
      const start3 = performance.now();
      let next;
      do {
        next = steps.next();
      } while (!next.done && performance.now() - start3 < 3);
      cpu += performance.now() - start3;
      if (next.done) this.finish({ ...next.value, workMs: cpu });
      else this.timer = setTimeout(tick, 0);
    };
    this.timer = setTimeout(tick, 0);
  }
  finish(result) {
    const job = this.job;
    this.job = null;
    if (!this.closed && job) this.receive(job, result);
  }
  close() {
    this.closed = true;
    this.job = null;
    clearTimeout(this.timer);
    this.worker?.terminate();
    this.worker = null;
  }
};
var DeskPhotos2 = class extends LocalDesk {
  constructor(stats, began, report) {
    super(stats);
    this.began = began;
    this.log = report;
    Object.assign(report, {
      backend: null,
      workerErrors: 0,
      requested: 0,
      finished: 0,
      discarded: 0,
      candidates: 0,
      confirmed: 0,
      firstRequestMs: null,
      firstCandidateMs: null,
      firstConfirmedMs: null,
      maxWorkerMs: 0,
      localRejects: {},
      wideOutcomes: {},
      confirmRejects: {},
      samples: []
    });
    this.runner = new SearchRunner2(report, (job, result) => this.receive(job, result));
    this.epoch = 0;
    this.cursor = 0;
    this.nextAt = -Infinity;
    this.exposureSerial = 0;
    this.anchorPatterns = /* @__PURE__ */ new WeakMap();
    this.alignedFrames = /* @__PURE__ */ new WeakMap();
    this.angle = report.angleRecovery = { localTests: 0, localCandidates: 0, workerTests: 0, workerFits: 0, confirmed: 0, continued: 0, outcomes: {} };
    this.angleChain = null;
  }
  note(now, event, details = {}) {
    if (this.log.samples.length < 160) this.log.samples.push({ ms: Math.round(now - this.began), event, ...details });
    this.log.latest = { ms: Math.round(now - this.began), event, ...details };
  }
  count(group, name) {
    group[name] = (group[name] || 0) + 1;
  }
  interrupt() {
    this.angleChain = null;
    this.epoch++;
    this.pending = null;
    this.nextAt = -Infinity;
    this.cursor = 0;
  }
  close() {
    this.interrupt();
    this.runner.close();
  }
  observe(image, k, camera, stage, meters, now, attitude2) {
    if (this.lost) {
      this.interrupt();
      this.lost = false;
    }
    super.observe(image, k, camera, stage, meters, now, attitude2);
  }
  patterns(ref) {
    let anchors3 = this.anchorPatterns.get(ref);
    if (!anchors3) {
      const context = contextImage2(ref.frame);
      anchors3 = [...ref.points, ...ref.reserve].map((p, id) => ({
        id,
        X: p.X,
        Y: p.Y,
        sector: p.sector,
        pattern: Float32Array.from(p.f.pattern, (v) => v / Math.sqrt(p.f.energy)),
        context: contextPattern2(context, p.f.x, p.f.y)
      }));
      this.anchorPatterns.set(ref, anchors3);
    }
    return anchors3;
  }
  request(frame, image, k, now, exposure, sequence, attitude2) {
    if (this.runner.job || now < this.nextAt || !this.refs.length) return;
    const index = this.refs.length - 1 - this.cursor++ % this.refs.length, ref = this.refs[index];
    const params = { fx: k.fx, fy: k.fy, cx: k.cx, cy: k.cy };
    const data = { width: image.width, height: image.height, frame, k: params, anchors: this.patterns(ref) };
    const context = {
      epoch: this.epoch,
      ref,
      index,
      now,
      exposure,
      sequence,
      k: params,
      q: this.registeredAttitude(attitude2),
      last: this.last,
      width: image.width,
      height: image.height
    };
    this.log.requested++;
    this.log.firstRequestMs ??= Math.round(now - this.began);
    if (this.log.requested === 1 || this.log.requested % 12 === 0) this.note(now, "wide-start", { reference: index, localAgeMs: Math.round(now - this.last.time) });
    this.nextAt = now + 70;
    const relative = relativeAttitude(ref, context.q);
    const near = brief2();
    const pose = this.locate(ref, frame, k, image.width, image.height, ref.view, 140, context.q, near, 10);
    if (pose) {
      this.queuePose(context, pose, now, {
        reference: index,
        method: "reference-view",
        points: near.points,
        sectors: near.sectors,
        inliers: pose.count,
        residualPx: round5(pose.medianErrorPx)
      });
      this.count(this.log.wideOutcomes, "reference-view");
      return;
    }
    if (relative) {
      this.angle.localTests++;
      const aligned = localAligned(this, ref, frame, k, image.width, image.height, ref.view, 140, context.q, near);
      if (aligned) {
        this.angle.localCandidates++;
        this.queuePose(context, aligned, now, { reference: index, angle: true, method: "angle-reference-view", inliers: aligned.count });
        return;
      }
      data.relative = relative;
      const saved2 = ref.view.q.clone().invert();
      data.referenceBasis = [ref.ex, ref.ey].map((axis3) => {
        const v = saved2.transformVector(axis3);
        return [v.x, v.y, v.z];
      });
      this.angle.workerTests++;
    }
    if (context.q) {
      const view = context.q.clone().invert();
      data.basis = [ref.ex, ref.ey].map((axis3) => {
        const v = view.transformVector(axis3);
        return [v.x, v.y, v.z];
      });
    }
    this.runner.submit(data, context);
  }
  receive(job, result) {
    this.log.finished++;
    this.log.maxWorkerMs = Math.max(this.log.maxWorkerMs, round5(result.workMs));
    if (job.epoch !== this.epoch || !this.refs.includes(job.ref)) {
      this.log.discarded++;
      return;
    }
    if (result.summary.angle) {
      this.count(this.angle.outcomes, result.summary.angle);
      if (result.summary.angle === "fit") this.angle.workerFits++;
    }
    const { ref, q: q2 } = job;
    const { fit: fit8 } = result;
    let pose = null, source = result.reason;
    if (fit8 && fit8.count >= 10) pose = { ...unpack(ref, fit8), count: fit8.count, medianErrorPx: fit8.medianErrorPx };
    if (q2 && result.hits && (!pose || Math.abs(pose.q.dot(q2)) < degreesDot2(4))) {
      const points3 = [...ref.points, ...ref.reserve];
      const found = result.hits.map((h) => ({ ...h, point: points3[h.id].point }));
      const constrained = rotatedPose(found, q2, job.last, job.k);
      pose = constrained && constrained.count >= 10 ? constrained : null;
      source = pose ? "attitude-fit" : "geometry";
    }
    if (pose && !(pose.p.clone().sub(ref.origin).dot(ref.normal) > 0)) pose = null;
    const now = performance.now(), latency = now - job.now;
    this.count(this.log.wideOutcomes, source);
    if (result.summary.layout) {
      const reasons = this.log.layoutOutcomes ??= {};
      this.count(reasons, result.summary.layout.reason);
    }
    const details = {
      angle: result.summary.angle === "fit",
      layout: result.summary.layout ?? null,
      reference: job.index,
      points: result.summary.points,
      sectors: result.summary.sectors,
      spanX: round5(result.summary.spanX),
      spanY: round5(result.summary.spanY),
      inliers: pose?.count ?? result.summary.inliers,
      residualPx: pose ? round5(pose.medianErrorPx) : null,
      workMs: round5(result.workMs),
      latencyMs: round5(latency)
    };
    if (!pose || latency > 420) {
      if (pose) this.count(this.log.confirmRejects, "worker-result-aged");
      if (this.log.finished < 6 || this.log.finished % 10 === 0) this.note(now, pose ? "result-aged" : source, details);
      return;
    }
    this.queuePose(job, pose, now, details);
  }
  queuePose(job, pose, now, details) {
    this.pending = { ...job, pose, details };
    this.log.candidates++;
    this.log.firstCandidateMs ??= Math.round(now - this.began);
    this.note(now, "wide-candidate", details);
  }
  confirm(frame, image, k, now, exposure, sequence, attitude2) {
    const c = this.pending;
    const age = exposure - c.exposure;
    if (c.epoch !== this.epoch || age > 420 || c.width !== image.width || c.height !== image.height) {
      this.pending = null;
      this.count(this.log.confirmRejects, "expired-or-new-stream");
      return null;
    }
    if (age < 50 || sequence <= c.sequence) return null;
    const detail = brief2();
    const currentQ = this.registeredAttitude(attitude2);
    let pose = this.locate(c.ref, frame, k, image.width, image.height, c.pose, age, currentQ, detail, 10);
    if (!pose && currentQ) pose = localAligned(this, c.ref, frame, k, image.width, image.height, c.pose, age, currentQ, detail);
    const shift = pose ? pose.p.distance(c.pose.p) * this.meters : null;
    const agrees2 = pose && shift <= 0.035 && Math.abs(pose.q.dot(c.pose.q)) >= degreesDot2(4);
    if (!agrees2) {
      this.count(this.log.confirmRejects, pose ? "two-poses-disagree" : detail.reason);
      this.note(now, "confirmation-miss", { points: detail.points, sectors: detail.sectors, reason: pose ? "two-poses-disagree" : detail.reason });
      this.pending = null;
      return null;
    }
    this.log.confirmed++;
    this.log.firstConfirmedMs ??= Math.round(now - this.began);
    this.note(now, "confirmed", {
      reference: c.index,
      frameSeparationMs: round5(age),
      inliers: pose.count,
      firstInliers: c.pose.count,
      residualPx: round5(pose.medianErrorPx),
      betweenCm: round5(100 * shift)
    });
    if (c.details.angle || pose.source === "desk-angle") {
      this.angle.confirmed++;
      pose.source = "desk-angle";
      pose.angleConfirmed = true;
      pose.alignedReference = c.ref;
      pose.exposure = exposure;
    } else {
      pose.source = "desk-wide";
    }
    return pose;
  }
  accept(pose, now) {
    this.last = { ...pose, time: now };
    this.stats.matched++;
    this.stats.lastInliers = pose.count;
    this.stats.lastErrorPx = round5(pose.medianErrorPx);
    if (pose.usedReserve) this.stats.reserveFrames = (this.stats.reserveFrames || 0) + 1;
    this.interrupt();
    if (pose.alignedReference) this.angleChain = { ref: pose.alignedReference, exposure: pose.exposure };
    return pose;
  }
  estimate(image, k, now, attitude2, exposure = now) {
    if (!this.last || !this.refs.length) return null;
    const sequence = ++this.exposureSerial, dt2 = now - this.last.time;
    this.lost = true;
    this.stats.attempts++;
    const frame = sampleImage(image), detail = brief2();
    if (dt2 >= 0 && dt2 <= 420) {
      const q2 = this.registeredAttitude(attitude2);
      for (let j = this.refs.length - 1; j >= 0; j--) {
        const near = this.locate(this.refs[j], frame, k, image.width, image.height, this.last, dt2, q2, detail);
        if (near) return this.accept(near, now);
      }
      const chain = this.angleChain;
      this.angleChain = null;
      if (chain && q2 && exposure > chain.exposure && exposure - chain.exposure <= 110 && this.refs.includes(chain.ref)) {
        const aligned = localAligned(this, chain.ref, frame, k, image.width, image.height, this.last, dt2, q2, detail);
        if (aligned) {
          this.angle.continued++;
          aligned.alignedReference = chain.ref;
          aligned.exposure = exposure;
          return this.accept(aligned, now);
        }
      }
      this.stats.unmatched++;
    } else {
      this.stats.gaps++;
      detail.reason = "local-age";
    }
    this.count(this.log.localRejects, detail.reason);
    if (this.log.requested === 0 || this.stats.attempts % 20 === 0) this.note(now, "near-miss", { ...detail, ageMs: Math.round(dt2) });
    if (this.pending) {
      const pose = this.confirm(frame, image, k, now, exposure, sequence, attitude2);
      if (pose) return this.accept(pose, now);
    }
    if (!this.pending) this.request(frame, image, k, now, exposure, sequence, attitude2);
    return null;
  }
};

// review:/reviews/torafugu-nabe-set/20261208-nabe-desk-b-079-081/surface-evidence.mjs
var stride4 = 4;
var vec4 = (x2, y2, z2) => new pc.Vec3(x2, y2, z2);
function rememberView2(t, image, camera, now) {
  const history4 = t.deskStartViews ??= [];
  if (history4.length && now - history4.at(-1).view.time < 150) return;
  const p = camera.getPosition().clone(), q2 = camera.getRotation().clone();
  history4.push({ frame: sampleImage(image), view: { p, q: q2, time: now, inv: camera.getWorldTransform().clone().invert() } });
  while (history4.length > 10 || now - history4[0].view.time > 1900) history4.shift();
}
function align3(ref, view, other, k) {
  const { w, h } = ref.frame, old = other.frame, previous3 = other.view.inv;
  const base = previous3.transformPoint(view.p), height = ref.origin.clone().sub(view.p).dot(ref.normal);
  function column(x2, y2) {
    const ray3 = view.q.transformVector(vec4((stride4 * x2 + 1 - k.cx) / k.fx, (k.cy - stride4 * y2 - 1) / k.fy, -1));
    const v = previous3.transformVector(ray3).mulScalar(height).addScaled(base, ref.normal.dot(ray3));
    return [(k.cx - 1) * v.z - k.fx * v.x, (k.cy - 1) * v.z + k.fy * v.y, stride4 * v.z];
  }
  const c = column(0, 0), a = column(1, 0).map((v, i) => v - c[i]), b = column(0, 1).map((v, i) => v - c[i]);
  const pixels = new Float32Array(w * h).fill(NaN);
  for (let y2 = 0; y2 < h; y2++) {
    let u = c[0] + b[0] * y2, v = c[1] + b[1] * y2, d = c[2] + b[2] * y2;
    for (let x2 = 0; x2 < w; x2++, u += a[0], v += a[1], d += a[2]) {
      if (d <= 1e-8) continue;
      const sx = u / d, sy = v / d, ix = Math.floor(sx), iy = Math.floor(sy);
      if (ix < 0 || iy < 0 || ix >= old.w - 1 || iy >= old.h - 1) continue;
      const i = iy * old.w + ix, fx = sx - ix, fy = sy - iy, g = old.gray;
      pixels[y2 * w + x2] = (1 - fy) * ((1 - fx) * g[i] + fx * g[i + 1]) + fy * ((1 - fx) * g[i + old.w] + fx * g[i + old.w + 1]);
    }
  }
  return pixels;
}
function compare2(f, source, aligned) {
  const { w, gray } = source, p = f.y * w + f.x;
  const stencil2 = [];
  let mean = 0;
  for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) {
    const v = gray[p + j * w + i];
    mean += v;
    stencil2.push(v);
  }
  mean /= stencil2.length;
  let energy2 = 0;
  for (let i = 0; i < stencil2.length; i++) {
    stencil2[i] -= mean;
    energy2 += stencil2[i] * stencil2[i];
  }
  if (energy2 < 50) return "weak";
  function corr(dx, dy) {
    let sum = 0, sq = 0, dot12 = 0, n = 0;
    for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) {
      const v = aligned[p + (j + dy) * w + i + dx];
      sum += v;
      sq += v * v;
      dot12 += v * stencil2[n++];
    }
    const e = sq - sum * sum / n;
    return Number.isFinite(e) && e > energy2 * 0.16 && e < energy2 * 6.25 ? dot12 / Math.sqrt(e * energy2) : -2;
  }
  const at = corr(0, 0);
  if (at < 0.73) return "appearance";
  for (const [dx, dy] of [[-2, 0], [2, 0], [0, -2], [0, 2], [-2, -2], [2, -2], [-2, 2], [2, 2]]) {
    if (corr(dx, dy) > at + 0.035) return "different-motion";
  }
  return "supported";
}
function corners2(frame, supported) {
  const { w, h, gray } = frame, rows2 = [];
  for (let y2 = 7; y2 < h - 7; y2 += 2) for (let x2 = 7; x2 < w - 7; x2 += 2) {
    let xx = 0, xy = 0, yy = 0;
    for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) {
      const n = (y2 + j) * w + x2 + i, gx = gray[n + 1] - gray[n - 1], gy = gray[n + w] - gray[n - w];
      xx += gx * gx;
      xy += gx * gy;
      yy += gy * gy;
    }
    const score = (xx + yy - Math.hypot(xx - yy, 2 * xy)) / 2;
    if (score > 33) rows2.push({ x: x2, y: y2, score, tile: Math.floor(x2 * 8 / w) + 8 * Math.floor(y2 * 8 / h), quadrant: (x2 >= w / 2 ? 1 : 0) + (y2 >= h / 2 ? 2 : 0) });
  }
  const tiles = /* @__PURE__ */ new Map(), attempts = /* @__PURE__ */ new Map(), out = [];
  for (const f of rows2.sort((a, b) => b.score - a.score)) {
    const group = tiles.get(f.tile) || [];
    if (group.length >= 2 || group.some((g) => (g.x - f.x) ** 2 + (g.y - f.y) ** 2 < 22)) continue;
    const tries = attempts.get(f.tile) ?? 0;
    if (tries >= 24) continue;
    attempts.set(f.tile, tries + 1);
    if (!supported(f)) continue;
    const values = [];
    for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) values.push(gray[(f.y + j) * w + f.x + i]);
    const mean = values.reduce((s, v) => s + v, 0) / 25;
    f.pattern = values.map((v) => v - mean);
    f.energy = f.pattern.reduce((s, v) => s + v * v, 0);
    if (f.energy < 40) continue;
    group.push(f);
    tiles.set(f.tile, group);
    out.push(f);
  }
  return out;
}
function landmark2(f, ref, view, k, meters) {
  const ray3 = view.q.transformVector(vec4((f.x * stride4 + 1 - k.cx) / k.fx, (k.cy - f.y * stride4 - 1) / k.fy, -1));
  const distance2 = ref.origin.clone().sub(view.p).dot(ref.normal) / ref.normal.dot(ray3);
  if (!(distance2 > 0 && distance2 < ref.depth * 2.5)) return null;
  const point = view.p.clone().addScaled(ray3, distance2), off = point.clone().sub(ref.origin);
  if (off.length() * meters > 0.55) return null;
  return { f, point, X: off.dot(ref.ex) / ref.depth, Y: off.dot(ref.ey) / ref.depth, sector: f.quadrant };
}
var SurfaceDesk2 = class extends DeskPhotos2 {
  constructor(stats, began, report) {
    super(stats, began, report);
    this.views = [];
    this.lastWitness = -Infinity;
    this.extensions = [];
    this.rootViews = [];
    this.surface = report.surfaceEvidence = {
      examined: 0,
      captured: 0,
      noBaseline: 0,
      tooFew: 0,
      checked: 0,
      supported: 0,
      appearance: 0,
      moved: 0,
      latest: [],
      maxRetained: 0,
      extensions: 0,
      extensionFrames: 0,
      firstNativeReferenceMs: null,
      unwitnessedFrames: 0,
      maxSelectionMs: 0
    };
  }
  observe(image, k, camera, stage, meters, now, attitude2) {
    this.k = k;
    if (this.lost) {
      this.interrupt();
      this.lost = false;
    }
    this.meters = meters;
    const p = camera.getPosition().clone(), q2 = camera.getRotation().clone();
    this.last = { p, q: q2, inv: camera.getWorldTransform().clone().invert(), time: now };
    this.registration = attitude2 ? { id: attitude2.id, q: q2.clone().mul(attitude2.q.clone().invert()) } : null;
    if (this.primeOne(now)) return;
    if (now - this.lastPhoto < (this.refs.length ? 245 : 120)) return;
    this.lastPhoto = now;
    const origin = stage.getPosition().clone(), normal = stage.up.clone().normalize(), depth = origin.distance(p);
    if (!(depth > 0 && meters > 0 && origin.clone().sub(p).dot(normal) < 0)) return;
    const ex = stage.right.clone().normalize(), ey = normal.clone().cross(normal, ex).normalize();
    const started = performance.now();
    this.retain({ origin, ex, ey, normal, depth, frame: sampleImage(image) });
    this.surface.maxSelectionMs = Math.max(this.surface.maxSelectionMs, Math.round(performance.now() - started));
  }
  retain(ref) {
    const view = this.last;
    const supported = this.select(ref, view, this.views);
    if (view.time - this.lastWitness >= 120) {
      this.views.push({ frame: ref.frame, view });
      if (this.views.length > 7) this.views.splice(1, 1);
      this.lastWitness = view.time;
    }
    if (supported) this.storeReference(ref, view, view.time);
  }
  storeReference(ref, view, now) {
    this.surface.captured++;
    this.stats.captured++;
    this.stats.maxPatches = Math.max(this.stats.maxPatches, ref.points.length);
    this.surface.firstNativeReferenceMs ??= Math.round(now - this.began);
    const live = this.last;
    this.last = view;
    try {
      super.retain(ref);
    } finally {
      this.last = live;
    }
  }
  prime(history4, k, stage, meters, now) {
    this.k = k;
    this.meters = meters;
    const origin = stage.getPosition().clone(), normal = stage.up.clone().normalize(), ex = stage.right.clone().normalize();
    this.plane = { origin, normal, ex, ey: normal.clone().cross(normal, ex).normalize() };
    this.views = (history4 ?? []).filter((s) => now - s.view.time <= 1900 && s.view.p.clone().sub(origin).dot(normal) > 0);
    const queue = [];
    for (const item of [...this.views].reverse()) {
      if (queue.every((s) => s.view.p.distance(item.view.p) * meters >= 0.028)) queue.push(item);
      if (queue.length === 3) break;
    }
    this.seedQueue = queue;
    this.nextSeedAt = now;
    this.surface.prePlacementViews = this.views.length;
    this.surface.prePlacementReferences = 0;
  }
  primeOne(now) {
    if (!this.seedQueue?.length || now < this.nextSeedAt) return false;
    const { view, frame } = this.seedQueue.shift(), ref = { ...this.plane, depth: view.p.distance(this.plane.origin), frame };
    const start3 = performance.now();
    if (this.select(ref, view, this.views)) {
      this.storeReference(ref, view, now);
      this.surface.prePlacementReferences++;
    }
    this.surface.maxSelectionMs = Math.max(this.surface.maxSelectionMs, Math.round(performance.now() - start3));
    this.nextSeedAt = now + 70;
    return true;
  }
  select(ref, view, views) {
    const k = this.k, stats = this.surface;
    const recent = views.filter((r) => r.frame.w === ref.frame.w && r.frame.h === ref.frame.h);
    const witnesses = recent.map((r) => {
      const delta4 = view.p.clone().sub(r.view.p);
      const baseline = this.meters * Math.hypot(delta4.dot(ref.ex), delta4.dot(ref.ey));
      return { r, baseline };
    }).filter((w) => w.baseline >= 0.025 && w.baseline <= 0.2 && w.baseline * k.fx / (ref.depth * this.meters) >= 9).sort((a, b) => Math.abs(a.baseline - 0.055) - Math.abs(b.baseline - 0.055)).slice(0, 2);
    stats.examined++;
    if (!witnesses.length) {
      stats.noBaseline++;
      return;
    }
    const aligned = witnesses.map((w) => align3(ref, view, w.r, k));
    const byTile = /* @__PURE__ */ new Map(), kept = [], rejected2 = { appearance: 0, moved: 0 };
    const candidates = corners2(ref.frame, (f) => {
      const results = aligned.map((pixels) => compare2(f, ref.frame, pixels));
      stats.checked++;
      if (!results.includes("supported")) {
        if (results.includes("different-motion")) rejected2.moved++;
        else rejected2.appearance++;
        return false;
      }
      return true;
    });
    for (const f of candidates) {
      const p = landmark2(f, ref, view, k, this.meters);
      if (!p) continue;
      const area = byTile.get(f.tile) || [];
      if (area.length >= 2 || kept.some((o) => (o.f.x - f.x) ** 2 + (o.f.y - f.y) ** 2 < 22)) continue;
      area.push(p);
      byTile.set(f.tile, area);
      kept.push(p);
    }
    stats.appearance += rejected2.appearance;
    stats.moved += rejected2.moved;
    stats.supported += kept.length;
    const sectors = new Set(kept.map((p) => p.sector)).size;
    const sample5 = {
      ms: Math.round(view.time - this.began),
      baseCm: witnesses.map((w) => Math.round(1e3 * w.baseline) / 10),
      supported: kept.length,
      sectors,
      ...rejected2
    };
    stats.latest.push(sample5);
    if (stats.latest.length > 16) stats.latest.shift();
    if (kept.length < 10 || sectors < 3) {
      stats.tooFew++;
      return;
    }
    const first = [...byTile.values()].map((a) => a[0]), rest = [...byTile.values()].map((a) => a[1]).filter(Boolean);
    const ordered = [...first, ...rest].slice(0, 64), points3 = [], reserve = [];
    for (const sector of [0, 1, 2, 3]) {
      const part = ordered.filter((p) => p.sector === sector);
      points3.push(...part.slice(0, 7));
      reserve.push(...part.slice(7, 16));
    }
    ref.points = points3;
    ref.reserve = reserve;
    stats.maxRetained = Math.max(stats.maxRetained, points3.length + reserve.length);
    return true;
  }
  estimate(image, k, now, attitude2, exposure = now) {
    if (!this.refs.length) this.primeOne(now);
    if (!this.refs.length) this.surface.unwitnessedFrames++;
    const pose = super.estimate(image, k, now, attitude2, exposure);
    if (!pose || pose.extension || pose.count < 10 || pose.medianErrorPx > 1.3 || !this.refs.length) return pose;
    const old = this.rootViews.at(-1)?.view;
    if (old && (now - old.time < 170 || old.p.distance(pose.p) * this.meters < 0.023)) return pose;
    const base = this.refs[0], view = this.last, frame = sampleImage(image);
    const ref = {
      origin: base.origin,
      normal: base.normal,
      ex: base.ex,
      ey: base.ey,
      depth: view.p.distance(base.origin),
      view,
      frame
    };
    const independent2 = this.rootViews.filter((w) => now - w.view.time < 900);
    const started = performance.now();
    if (independent2.length && this.select(ref, view, independent2)) {
      this.extensions.push(ref);
      if (this.extensions.length > 3) this.extensions.shift();
      this.surface.extensions++;
    }
    this.surface.maxSelectionMs = Math.max(this.surface.maxSelectionMs, Math.round(performance.now() - started));
    this.rootViews.push({ frame, view });
    if (this.rootViews.length > 4) this.rootViews.shift();
    return pose;
  }
  locate(ref, frame, k, width, height, last, dt2, q2, detail, minPoints = 7) {
    const single = super.locate(ref, frame, k, width, height, last, dt2, q2, detail, minPoints);
    if (single || !q2 || minPoints === 7 && ref !== this.refs[0]) return single;
    if (minPoints === 7) {
      for (let i = this.extensions.length - 1; i >= 0; i--) {
        const extra = super.locate(this.extensions[i], frame, k, width, height, last, dt2, q2, detail, 10);
        if (extra) {
          extra.extension = true;
          this.surface.extensionFrames++;
          return extra;
        }
      }
    }
    const direct = this.pooled(this.refs, ref, frame, k, width, height, last, dt2, q2, detail);
    if (direct) {
      this.surface.joined = (this.surface.joined ?? 0) + 1;
      return direct;
    }
    if (!this.extensions.length || minPoints !== 7) return null;
    const mixed = this.pooled([...this.refs, ...this.extensions], ref, frame, k, width, height, last, dt2, q2, detail);
    if (mixed) {
      mixed.extension = true;
      this.surface.extensionFrames++;
    }
    return mixed;
  }
  pooled(sources, ref, frame, k, width, height, last, dt2, q2, detail) {
    if (sources.length < 2) return null;
    const inv3 = new pc.Mat4().setTRS(last.p, q2, pc.Vec3.ONE).invert();
    const bins = Array.from({ length: 48 }, () => []), kept = [];
    const views = [...sources].sort((a, b) => a.view.p.distance(last.p) - b.view.p.distance(last.p));
    for (const saved2 of views) for (const p of [...saved2.points, ...saved2.reserve]) {
      const v = inv3.transformPoint(p.point);
      if (v.z >= -0.01 * ref.depth) continue;
      const u = k.cx - k.fx * v.x / v.z, y2 = k.cy + k.fy * v.y / v.z;
      if (u < 10 || u >= width - 10 || y2 < 10 || y2 >= height - 10) continue;
      const tile = Math.floor(u * 6 / width) + 6 * Math.floor(y2 * 8 / height), bucket = bins[tile];
      if (bucket.length >= 4 || kept.some((i) => (i.u - u) ** 2 + (i.y - y2) ** 2 < 100)) continue;
      const offset3 = p.point.clone().sub(ref.origin);
      const item = {
        f: p.f,
        point: p.point,
        u,
        y: y2,
        X: offset3.dot(ref.ex) / ref.depth,
        Y: offset3.dot(ref.ey) / ref.depth,
        sector: (u >= width / 2 ? 1 : 0) + (y2 >= height / 2 ? 2 : 0)
      };
      bucket.push(item);
      kept.push(item);
    }
    const all = [];
    for (let rank = 0; rank < 4; rank++) for (const bucket of bins) if (bucket[rank]) all.push(bucket[rank]);
    if (all.length < 10) return null;
    const joined = { ...ref, points: all.slice(0, 32), reserve: all.slice(32, 98) };
    return super.locate(joined, frame, k, width, height, last, dt2, q2, detail, 10) || solveLayout([...joined.points, ...joined.reserve], frame, k, last, q2, dt2, ref, this.meters);
  }
  close() {
    super.close();
    this.views.length = 0;
    this.rootViews.length = 0;
    this.extensions.length = 0;
    this.seedQueue = [];
  }
};

// review:/reviews/torafugu-nabe-set/20261211-nabe-desk-b-v085/recovery.mjs
var offsets2 = [];
for (let y2 = -4; y2 <= 4; y2 += 2) {
  for (let x2 = -4; x2 <= 4; x2 += 2) offsets2.push([x2, y2]);
}
var dimensions2 = /* @__PURE__ */ new WeakMap();
function planePoint2(ref, k, x2, y2) {
  const ray3 = ref.view.q.transformVector(new pc.Vec3((4 * x2 + 1 - k.cx) / k.fx, (k.cy - 4 * y2 - 1) / k.fy, -1));
  const distance2 = ref.origin.clone().sub(ref.view.p).dot(ref.normal) / ray3.dot(ref.normal);
  return distance2 > 0 ? ref.view.p.clone().addScaled(ray3, distance2) : null;
}
function templates2(ref, k) {
  if (dimensions2.has(ref)) return dimensions2.get(ref);
  const { w, h, gray } = ref.frame;
  const groups = [[], [], [], []];
  for (const anchor of [...ref.points, ...ref.reserve]) {
    const { x: x2, y: y2 } = anchor.f;
    if (x2 < 5 || y2 < 5 || x2 >= w - 5 || y2 >= h - 5) continue;
    const values = offsets2.map(([dx, dy]) => gray[(y2 + dy) * w + x2 + dx]);
    const mean = values.reduce((sum, v) => sum + v, 0) / values.length;
    const pattern = values.map((v) => v - mean);
    const energy2 = Math.hypot(...pattern);
    if (energy2 < 18) continue;
    const right = planePoint2(ref, k, x2 + 1, y2), down = planePoint2(ref, k, x2, y2 + 1);
    if (!right || !down) continue;
    groups[anchor.sector].push({ point: anchor.point, right, down, pattern: pattern.map((v) => v / energy2), energy: energy2, ref });
  }
  for (const group of groups) group.sort((a, b) => b.energy - a.energy);
  const result = [];
  for (let i = 0; i < 8; i++) for (const group of groups) if (group[i]) result.push(group[i]);
  dimensions2.set(ref, result);
  return result;
}
function project5(inverse, point, k) {
  const v = inverse.transformPoint(point);
  if (v.z >= -1e-5) return null;
  return [(k.cx - k.fx * v.x / v.z - 1) / 4, (k.cy + k.fy * v.y / v.z - 1) / 4];
}
function match4(t, inverse, frame, k, radius5) {
  const center = project5(inverse, t.point, k), right = project5(inverse, t.right, k), down = project5(inverse, t.down, k);
  if (!center || !right || !down) return null;
  const [u, v] = center, { w, h, gray } = frame;
  if (u < -radius5 || v < -radius5 || u > w + radius5 || v > h + radius5) return null;
  const ax = right[0] - u, ay = right[1] - v, bx = down[0] - u, by = down[1] - v;
  const determinant = ax * by - ay * bx;
  if (determinant < 0.2 || determinant > 5) return null;
  const mx = Math.ceil(4 * (Math.abs(ax) + Math.abs(bx))) + 1, my = Math.ceil(4 * (Math.abs(ay) + Math.abs(by))) + 1;
  const x0 = Math.max(mx, Math.round(u) - radius5), x1 = Math.min(w - 1 - mx, Math.round(u) + radius5);
  const y0 = Math.max(my, Math.round(v) - radius5), y1 = Math.min(h - 1 - my, Math.round(v) + radius5);
  if (x1 < x0 || y1 < y0) return null;
  const warp = offsets2.map(([x3, y3]) => {
    const sx = ax * x3 + bx * y3, sy = ay * x3 + by * y3, ix = Math.floor(sx), iy = Math.floor(sy);
    return [iy * w + ix, sx - ix, sy - iy];
  });
  function score(x3, y3) {
    let sum = 0, square = 0, dot12 = 0;
    const base = y3 * w + x3;
    for (let i = 0; i < warp.length; i++) {
      const [pos, fx, fy] = warp[i], p = base + pos;
      const a = gray[p] + fx * (gray[p + 1] - gray[p]), b = gray[p + w] + fx * (gray[p + w + 1] - gray[p + w]);
      const val = a + fy * (b - a);
      sum += val;
      square += val * val;
      dot12 += t.pattern[i] * val;
    }
    const variance = square - sum * sum / warp.length;
    return variance > 100 ? dot12 / Math.sqrt(variance) : -1;
  }
  let best = -1, second = -1, bestX = 0, bestY = 0;
  const stride6 = radius5 > 8 ? 2 : 1;
  const peaks3 = [];
  for (let y3 = y0; y3 <= y1; y3 += stride6) {
    for (let x3 = x0; x3 <= x1; x3 += stride6) {
      const s = score(x3, y3);
      if (s > 0.55) peaks3.push([x3, y3, s]);
      if (s > best) {
        best = s;
        bestX = x3;
        bestY = y3;
      }
    }
  }
  if (best < 0.65) return null;
  const cx = bestX, cy = bestY;
  if (stride6 > 1) for (let y3 = Math.max(y0, cy - 1); y3 <= Math.min(y1, cy + 1); y3++) {
    for (let x3 = Math.max(x0, cx - 1); x3 <= Math.min(x1, cx + 1); x3++) {
      const s = score(x3, y3);
      if (s > best) {
        best = s;
        bestX = x3;
        bestY = y3;
      }
    }
  }
  if (best < 0.82) return null;
  for (const [x3, y3, s] of peaks3) if ((x3 - bestX) ** 2 + (y3 - bestY) ** 2 > 6) second = Math.max(second, s);
  if (best - second < 0.055) return null;
  function subpixel(a, b) {
    const curve = a + b - 2 * best;
    return curve < -8e-3 ? Math.max(-0.5, Math.min(0.5, (a - b) / (2 * curve))) : 0;
  }
  const x2 = bestX + (bestX > x0 && bestX < x1 ? subpixel(score(bestX - 1, bestY), score(bestX + 1, bestY)) : 0);
  const y2 = bestY + (bestY > y0 && bestY < y1 ? subpixel(score(bestX, bestY - 1), score(bestX, bestY + 1)) : 0);
  return { u: 4 * x2 + 1, v: 4 * y2 + 1, sector: (x2 > w / 2 ? 1 : 0) + (y2 > h / 2 ? 2 : 0), point: t.point, ref: t.ref, score: best };
}
function fitFrame2(refs, frame, k, position, rotation2, radius5, meters, sensorRotation, fixedRotation = false) {
  const inverse = new pc.Mat4().setTRS(position, rotation2, pc.Vec3.ONE).invert();
  const hits = [];
  for (const ref of refs) {
    for (const template of templates2(ref, k)) {
      const hit = match4(template, inverse, frame, k, radius5);
      if (hit) hits.push(hit);
    }
  }
  hits.sort((a, b) => b.score - a.score);
  const unique = [];
  for (const h of hits) {
    if (unique.some((p) => p.point.distance(h.point) * meters < 9e-3 || (p.u - h.u) ** 2 + (p.v - h.v) ** 2 < 36)) continue;
    unique.push(h);
  }
  if (unique.length < 9 || new Set(unique.map((h) => h.ref)).size < 2) return null;
  const base = refs[0];
  for (const h of unique) {
    const delta4 = h.point.clone().sub(base.origin);
    h.X = delta4.dot(base.ex) / base.depth;
    h.Y = delta4.dot(base.ey) / base.depth;
  }
  const fit8 = fixedRotation ? null : photoPose(unique, k, frame.w * 4, frame.h * 4);
  let pose = fit8 ? { ...unpack(base, fit8), count: fit8.count, medianErrorPx: fit8.medianErrorPx } : null;
  if (sensorRotation && (!pose || Math.abs(pose.q.dot(rotation2)) < 0.9995)) {
    const constrained = rotatedPose(unique, rotation2, { p: position }, k);
    if (constrained) pose = constrained;
    else if (fixedRotation || !pose || Math.abs(pose.q.dot(rotation2)) < 0.9962) return null;
  }
  if (!pose || pose.p.clone().sub(base.origin).dot(base.normal) <= 0) return null;
  const inliers = unique.filter((h) => {
    const uv = project5(pose.inv, h.point, k);
    return uv && Math.hypot(4 * uv[0] + 1 - h.u, 4 * uv[1] + 1 - h.v) < 2.7;
  });
  const sources = new Set(inliers.map((h) => h.ref)).size;
  const span2 = (key3) => Math.max(...inliers.map((h) => h[key3])) - Math.min(...inliers.map((h) => h[key3]));
  if (inliers.length < 9 || inliers.length < unique.length * 0.67 || sources < 2 || new Set(inliers.map((h) => h.sector)).size < 3 || span2("u") < frame.w * 0.85 || span2("v") < frame.h * 0.73) return null;
  return { ...pose, source: "desk-multiview", count: inliers.length, views: sources };
}
var MultiViewDesk = class extends SurfaceDesk2 {
  constructor(stats, began, report) {
    super(stats, began, report);
    this.multi = report.multiView = { examined: 0, proposals: 0, drawn: 0, samples: [] };
    this.heightViews = [];
    this.normalOffset = 0;
    this.normalReadings = [];
    this.heightAudit = report.nativeHeight = { checked: 0, verified: 0, samples: [] };
  }
  observe(image, k, camera, stage, meters, now, attitude2) {
    super.observe(image, k, camera, stage, meters, now, attitude2);
    for (const view of this.refs) {
      if (this.heightViews.length >= 4) break;
      if (this.heightViews.includes(view)) continue;
      if (this.heightViews.every((ref) => ref.view.p.distance(view.view.p) * meters > 0.017)) {
        this.heightViews.push(view);
      }
    }
  }
  stabilizeNativeHeight(image, k, camera, stage, meters, now, exposure) {
    if (this.heightViews.length < 2) return;
    const position = camera.getPosition().clone(), normal = stage.up, rotation2 = camera.getRotation();
    if (exposure - (this.heightCheck ?? -Infinity) >= 85) {
      this.heightCheck = exposure;
      const refs = this.heightViews.slice().sort((a, b) => Math.abs(rotation2.dot(b.view.q)) - Math.abs(rotation2.dot(a.view.q))).slice(0, 3);
      const guess = position.clone().addScaled(normal, this.normalOffset / (1e3 * meters));
      const pose = fitFrame2(refs, sampleImage(image), k, guess, rotation2, 5, meters, true, true);
      this.heightAudit.checked++;
      if (pose) {
        const difference = pose.p.clone().sub(position).mulScalar(meters);
        const mm3 = 1e3 * difference.dot(normal);
        const lateral = difference.clone().addScaled(normal, -mm3 / 1e3).length();
        if (Math.abs(mm3) <= 35 && lateral < 0.028 && Math.abs(rotation2.dot(pose.q)) > 0.9996) {
          this.normalReadings = this.normalReadings.filter((s) => exposure - s.t <= 420);
          this.normalReadings.push({ t: exposure, mm: mm3 });
          const last = this.normalReadings.slice(-3).map((s) => s.mm).sort((a, b) => a - b);
          if (last.length === 3 && last[2] - last[0] < 6) {
            const recent = this.normalReadings.slice(-3).map((s) => s.mm);
            const trending = (recent[1] - recent[0]) * (recent[2] - recent[1]) >= 0;
            const mm4 = trending ? recent[2] : last[1];
            if (Math.abs(mm4) >= 3.8) this.normalEngaged = true;
            if (Math.abs(mm4) <= 1.6) this.normalEngaged = false;
            this.normalTarget = this.normalEngaged ? mm4 : 0;
            this.lastNormalObservation = exposure;
            this.heightAudit.verified++;
            if (this.heightAudit.samples.length < 120) this.heightAudit.samples.push({ ms: Math.round(now - this.began), normalMm: Math.round(mm4 * 10) / 10, inliers: pose.count });
          }
        }
      }
    }
    const dt2 = Math.max(0, Math.min(150, exposure - (this.normalFrame ?? exposure)));
    this.normalFrame = exposure;
    if (exposure - (this.lastNormalObservation ?? -Infinity) < 300) {
      const step3 = 0.07 * dt2;
      this.normalOffset += Math.max(-step3, Math.min(step3, this.normalTarget - this.normalOffset));
    }
    camera.setPosition(position.addScaled(normal, this.normalOffset / (1e3 * meters)));
    this.heightAudit.appliedMm = Math.round(this.normalOffset * 10) / 10;
  }
  interrupt() {
    super.interrupt();
    this.proposal = null;
    this.normalReadings = [];
    this.lastNormalObservation = null;
  }
  estimate(image, k, now, attitude2, exposure = now) {
    if (this.refs.length < 2 || !this.last) return super.estimate(image, k, now, attitude2, exposure);
    const measured = this.registeredAttitude(attitude2);
    const rotation2 = measured || this.last.q;
    const rank = (ref) => 1 - Math.abs(rotation2.dot(ref.view.q)) + 0.07 * this.meters * ref.view.p.distance(this.last.p);
    const refs = this.refs.slice().sort((a, b) => rank(a) - rank(b)).slice(0, 3);
    const frame = sampleImage(image), age = now - this.last.time;
    let low = 255, high = 0;
    for (let i = 0; i < frame.gray.length; i += 29) {
      low = Math.min(low, frame.gray[i]);
      high = Math.max(high, frame.gray[i]);
    }
    if (high - low < 7) {
      this.proposal = null;
      return super.estimate(image, k, now, attitude2, exposure);
    }
    this.multi.examined++;
    const p = this.proposal;
    const fresh = p && exposure > p.exposure && exposure - p.exposure < 280;
    const position = fresh ? p.pose.p : this.last.p;
    let pose = fitFrame2(refs, frame, k, position, rotation2, age < 150 || fresh ? 6 : 13, this.meters, !!measured);
    if (!pose && (age < 150 || fresh)) {
      pose = fitFrame2(refs, frame, k, position, rotation2, 12, this.meters, !!measured);
    }
    if (!pose && age >= 150 && !fresh) {
      const ref = refs[this.multi.examined % refs.length];
      if (ref.view.p.distance(position) * this.meters > 0.035 || !measured) {
        pose = fitFrame2(refs, frame, k, ref.view.p, measured || ref.view.q, 10, this.meters, !!measured);
      }
    }
    if (pose) {
      this.multi.proposals++;
      const consecutive = fresh && pose.p.distance(p.pose.p) * this.meters < 0.04 + 1e-3 * (exposure - p.exposure);
      const adjacent = age >= 0 && age <= 135 && pose.p.distance(this.last.p) * this.meters < 0.012 + 9e-4 * age;
      if (consecutive || adjacent) {
        this.lost = true;
        this.stats.attempts++;
        this.multi.drawn++;
        if (this.multi.samples.length < 80) this.multi.samples.push({ ms: Math.round(now - this.began), inliers: pose.count, views: pose.views, errorPx: pose.medianErrorPx });
        const accepted = this.accept(pose, now);
        this.proposal = { pose, exposure };
        return accepted;
      }
      this.proposal = { pose, exposure };
    } else this.proposal = null;
    return super.estimate(image, k, now, attitude2, exposure);
  }
};

// review:/reviews/torafugu-nabe-set/20261211-nabe-desk-b-089-091/grain-layout.mjs
var taps = [[6, -2, -2], [8, 2, -2], [12, 0, 0], [16, -2, 2], [18, 2, 2]];
function layout(ref, inverse, k, frame) {
  const points3 = [];
  for (const t of templates(ref, k)) {
    const center = project(inverse, t.point, k), right = project(inverse, t.right, k), down = project(inverse, t.down, k);
    if (!center || !right || !down) continue;
    const [x2, y2] = center, ax = right[0] - x2, ay = right[1] - y2, bx = down[0] - x2, by = down[1] - y2;
    const area = ax * by - ay * bx;
    if (area < 0.25 || area > 4) continue;
    const values = taps.map(([i]) => t.pattern[i]);
    const mean = values.reduce((a, b) => a + b, 0) / values.length;
    const centered = values.map((v) => v - mean), energy2 = Math.hypot(...centered);
    if (energy2 < 0.13) continue;
    const samples2 = taps.map(([, dx, dy], i) => {
      const u = x2 + dx * ax + dy * bx, v = y2 + dx * ay + dy * by;
      return { u: Math.round(u), v: Math.round(v), weight: centered[i] / energy2 };
    });
    const us = samples2.map((t2) => t2.u), vs = samples2.map((t2) => t2.v);
    const local = inverse.transformPoint(t.point), depth = -local.z;
    points3.push({
      samples: samples2.map((t2) => ({ ...t2, index: t2.v * frame.w + t2.u })),
      depth,
      nx: local.x / depth,
      ny: local.y / depth,
      left: -Math.min(...us),
      right: frame.w - 1 - Math.max(...us),
      top: -Math.min(...vs),
      bottom: frame.h - 1 - Math.max(...vs)
    });
    if (points3.length === 18) break;
  }
  return points3;
}
function cameraShift(pivot, normal, k, x2, y2) {
  const u = -pivot.x / pivot.z + 4 * x2 / k.fx, v = -pivot.y / pivot.z - 4 * y2 / k.fy;
  const depth = normal.dot(pivot) / (normal.x * u + normal.y * v - normal.z);
  return depth > 0 ? { x: pivot.x - u * depth, y: pivot.y - v * depth, z: pivot.z + depth } : null;
}
function shiftScore(points3, frame, k, translation) {
  if (!translation) return -1;
  const gray = frame.gray;
  let count = 0, score = 0;
  for (const t of points3) {
    const depth = t.depth + translation.z;
    if (depth <= 0) continue;
    const x2 = Math.round((-translation.x - t.nx * translation.z) * k.fx / (4 * depth));
    const y2 = Math.round((translation.y + t.ny * translation.z) * k.fy / (4 * depth));
    if (x2 < t.left || x2 > t.right || y2 < t.top || y2 > t.bottom) continue;
    const shift = y2 * frame.w + x2;
    let sum = 0, square = 0, dot12 = 0;
    for (const s of t.samples) {
      const v = gray[s.index + shift];
      sum += v;
      square += v * v;
      dot12 += s.weight * v;
    }
    const variance = square - sum * sum / 5;
    if (variance < 35) continue;
    score += Math.max(-0.4, dot12 / Math.sqrt(variance));
    count++;
  }
  return count >= 8 ? score / count - 0.013 * Math.max(0, 14 - count) : -1;
}
function peaks2(points3, frame, k, wide, pivot, normal) {
  const rx = wide ? Math.min(45, Math.round(frame.w * 0.48)) : 6, ry = wide ? Math.min(32, Math.round(frame.h * 0.24)) : 6;
  const candidates = [];
  for (let y2 = -ry; y2 <= ry; y2 += 2) for (let x2 = -rx; x2 <= rx; x2 += 2) {
    const shift = cameraShift(pivot, normal, k, x2, y2), score = shiftScore(points3, frame, k, shift);
    if (score > 0.33) candidates.push({ x: x2, y: y2, score, shift });
  }
  candidates.sort((a, b) => b.score - a.score);
  const peaks3 = [];
  for (const p of candidates) {
    if (peaks3.some((q2) => Math.hypot(q2.x - p.x, q2.y - p.y) < 6)) continue;
    let best = p;
    for (let y2 = p.y - 1; y2 <= p.y + 1; y2++) for (let x2 = p.x - 1; x2 <= p.x + 1; x2++) {
      const shift = cameraShift(pivot, normal, k, x2, y2), score = shiftScore(points3, frame, k, shift);
      if (score > best.score) best = { x: x2, y: y2, score, shift };
    }
    peaks3.push(best);
    if (peaks3.length === 3) break;
  }
  return peaks3.sort((a, b) => b.score - a.score);
}
function solveLayout2(refs, frame, k, position, rotation2, meters, { wide, measured, rejects }) {
  const reject = (reason) => {
    rejects[reason] = (rejects[reason] || 0) + 1;
  };
  const view = new pc.Mat4().setTRS(position, rotation2, pc.Vec3.ONE).invert();
  for (const ref of refs) {
    const points3 = layout(ref, view, k, frame);
    if (points3.length < 9) {
      reject("fewPatches");
      continue;
    }
    const pivot = view.transformPoint(ref.origin), normal = view.transformVector(ref.normal);
    if (pivot.z >= -1e-5) continue;
    const [best, next] = peaks2(points3, frame, k, wide, pivot, normal);
    if (!best || best.score < 0.48) {
      reject("weakLayout");
      continue;
    }
    if (next && best.score - next.score < 0.04) {
      reject("ambiguousLayout");
      continue;
    }
    const shift = new pc.Vec3(best.shift.x, best.shift.y, best.shift.z);
    const guess = position.clone().add(rotation2.transformVector(shift));
    const pose = fitFrame([ref], frame, k, guess, rotation2, wide ? 6 : 4, meters, measured, measured);
    if (pose && pose.count >= 10 && pose.medianErrorPx <= 1.65) {
      return { ...pose, source: "desk-layout", layoutScore: best.score, offset: [best.x, best.y] };
    }
    reject("geometry");
  }
  return null;
}

// review:/reviews/torafugu-nabe-set/20261211-nabe-desk-b-089-091/motion-desk.mjs
var round6 = (x2) => Math.round(10 * x2) / 10;
var angle = (a, b) => 2 * Math.acos(Math.min(1, Math.abs(a.dot(b)))) * 180 / Math.PI;
var sample2 = (a, row) => {
  if (a.length < 160) a.push(row);
};
var MotionDesk = class extends MultiViewDesk {
  constructor(stats, began, report, mode2) {
    super(stats, began, report);
    this.mode = mode2;
    this.audit = report.motionReview = {
      guardEnabled: mode2.motionGuard,
      returnEnabled: mode2.grainReturn,
      guardChecks: 0,
      guardApplied: 0,
      layoutChecks: 0,
      layoutCandidates: 0,
      layoutDrawn: 0,
      nativeRejoined: 0,
      rejects: {},
      samples: [],
      marks: []
    };
    this.corrected = false;
    this.mapViews = [];
  }
  hasMap() {
    return !!(this.refs.length || this.mapViews.length);
  }
  rememberRoots() {
    if (!this.refs.length) return;
    const map = this.mapViews;
    for (const ref of this.refs) {
      if (map.includes(ref)) continue;
      if (!map.length) {
        map.push(ref);
        continue;
      }
      const spread = (a, b) => this.meters * a.view.p.distance(b.view.p) + 3e-3 * angle(a.view.q, b.view.q);
      if (map.every((a) => spread(a, ref) > 0.035)) {
        map.push(ref);
        if (map.length > 6) {
          let remove = 1, nearest = Infinity;
          for (let i = 1; i < map.length - 1; i++) {
            const d = Math.min(...map.filter((_, j) => j !== i).map((a) => spread(a, map[i])));
            if (d < nearest) {
              nearest = d;
              remove = i;
            }
          }
          map.splice(remove, 1);
        }
      }
    }
  }
  measured(attitude2) {
    return attitude2 && this.alignment?.id === attitude2.id ? this.alignment.q.clone().mul(attitude2.q).normalize() : null;
  }
  find(image, k, p, q2, wide, measured) {
    const rank = (r) => angle(r.view.q, q2) * 3e-3 + this.meters * r.view.p.distance(p);
    const refs = [.../* @__PURE__ */ new Set([...this.mapViews, ...this.refs])].sort((a, b) => rank(a) - rank(b)).slice(0, wide ? 3 : 2);
    if (this.inputImage !== image) {
      this.inputImage = image;
      this.inputFrame = sampleImage(image);
      let low = 255, high = 0;
      for (let i = 0; i < this.inputFrame.gray.length; i += 19) {
        const value = this.inputFrame.gray[i];
        low = Math.min(low, value);
        high = Math.max(high, value);
      }
      this.inputTextured = high - low >= 7;
    }
    if (!this.inputTextured) return null;
    const frame = this.inputFrame, options = { wide, measured: !!measured, rejects: this.audit.rejects };
    const direct = solveLayout2(refs, frame, k, p, q2, this.meters, options);
    if (direct || !wide) return direct;
    for (const ref of refs) {
      if (ref.view.p.distance(p) * this.meters < 0.025) continue;
      const pose = solveLayout2([ref], frame, k, ref.view.p, q2, this.meters, options);
      if (pose) return pose;
    }
    return null;
  }
  stabilizeNativeHeight(image, k, camera, stage, meters, now, exposure, attitude2) {
    const p = camera.getPosition().clone(), q2 = camera.getRotation().clone(), sensor = this.measured(attitude2);
    this.corrected = false;
    this.skipLearning = false;
    if (!this.mode.motionGuard || !this.last || !this.hasMap()) {
      super.stabilizeNativeHeight(image, k, camera, stage, meters, now, exposure);
      return;
    }
    const dt2 = Math.max(1, exposure - (this.nativeExposure ?? exposure - 33));
    const delta4 = p.clone().sub(this.nativePosition ?? this.last.p).mulScalar(meters), normal = stage.up;
    this.nativeExposure = exposure;
    this.nativePosition = p.clone();
    const height = delta4.dot(normal), speed = delta4.addScaled(normal, -height).length() * 1e3 / dt2;
    const disagreement = sensor ? angle(q2, sensor) : 0;
    const suspect = disagreement > 1.35 || Math.abs(height) > 5e-3 || speed > 0.42;
    if (suspect) this.guardUntil = exposure + 150;
    if (!suspect && !(exposure <= this.guardUntil)) {
      super.stabilizeNativeHeight(image, k, camera, stage, meters, now, exposure);
      return;
    }
    this.audit.guardChecks++;
    let pose = this.find(image, k, p, sensor || q2, false, sensor);
    if (!pose) {
      const step3 = this.last.p.clone().sub(p).dot(normal) * meters;
      if (Math.abs(step3) > 4e-3 && Math.abs(step3) < 0.095) {
        const guess = p.clone().addScaled(normal, step3 / meters);
        pose = this.find(image, k, guess, sensor || q2, false, sensor);
      }
    }
    if (!pose) {
      this.skipLearning = true;
      super.stabilizeNativeHeight(image, k, camera, stage, meters, now, exposure);
      return;
    }
    const normalMm = 1e3 * pose.p.clone().sub(p).dot(normal) * meters, turn = angle(q2, pose.q);
    if (Math.abs(normalMm) > 65 || turn > 18 || pose.p.distance(p) * meters > 0.11) {
      this.skipLearning = true;
      return;
    }
    if (Math.abs(normalMm) < 2.5 && turn < 0.9) {
      super.stabilizeNativeHeight(image, k, camera, stage, meters, now, exposure);
      return;
    }
    camera.setPosition(p.addScaled(normal, normalMm / (1e3 * meters)));
    camera.setRotation(pose.q);
    this.corrected = true;
    this.audit.guardApplied++;
    this.recordEvidence("guard", now, { normalMm: round6(normalMm), degrees: round6(turn), points: pose.count });
  }
  observe(image, k, camera, stage, meters, now, attitude2) {
    if (this.skipLearning) return;
    if (this.corrected) {
      this.last = { p: camera.getPosition().clone(), q: camera.getRotation().clone(), inv: camera.getWorldTransform().clone().invert(), time: now };
      this.pendingLayout = null;
      return;
    }
    super.observe(image, k, camera, stage, meters, now, attitude2);
    this.rememberRoots();
    if (attitude2) {
      const q2 = camera.getRotation().clone().mul(attitude2.q.clone().invert());
      if (this.alignment?.id !== attitude2.id) this.alignment = { id: attitude2.id, q: q2 };
      else if (!this.corrected && angle(q2, this.alignment.q) < 2) this.alignment.q.slerp(this.alignment.q, q2, 0.05);
    }
    this.pendingLayout = null;
  }
  recordEvidence(kind, now, values) {
    this.latest = { ms: Math.round(now - this.began), kind, ...values };
    sample2(this.audit.samples, this.latest);
  }
  mark(kind, now) {
    sample2(this.audit.marks, { ms: Math.round(now - this.began), kind, lastEvidence: this.latest ?? null });
  }
  nativeAgrees(pose, camera, meters, exposure) {
    const normal = this.refs[0]?.normal ?? this.mapViews[0]?.normal;
    const delta4 = pose && pose.p.clone().sub(camera.getPosition()).mulScalar(meters);
    if (!delta4 || !normal || delta4.length() > 0.02 || Math.abs(delta4.dot(normal)) > 8e-3 || angle(pose.q, camera.getRotation()) > 2) {
      this.agreeExposure = null;
      return false;
    }
    const previous3 = this.agreeExposure;
    this.agreeExposure = exposure;
    const consistent = previous3 != null && exposure > previous3 && exposure - previous3 < 240;
    if (consistent) {
      this.audit.nativeRejoined++;
      this.agreeExposure = null;
    }
    return consistent;
  }
  interrupt() {
    super.interrupt();
    this.pendingLayout = null;
    this.guardUntil = -Infinity;
    this.nativeExposure = null;
    this.nativePosition = null;
    this.skipLearning = false;
    this.corrected = false;
  }
  estimate(image, k, now, attitude2, exposure = now) {
    if (!this.mode.grainReturn || !this.hasMap() || !this.last) return super.estimate(image, k, now, attitude2, exposure);
    const measured = this.measured(attitude2), prior = this.pendingLayout, age = prior ? exposure - prior.exposure : Infinity;
    const fresh = age > 0 && age <= 360, guess = fresh ? prior.pose : this.last;
    this.audit.layoutChecks++;
    const rotation2 = measured || guess.q;
    const nearby = fresh && this.find(image, k, guess.p, rotation2, false, measured);
    const found = nearby || this.find(image, k, guess.p, rotation2, true, measured);
    if (found) {
      this.audit.layoutCandidates++;
      this.pendingLayout = { pose: found, exposure };
      if (fresh && found.p.distance(prior.pose.p) * this.meters < 0.018 + 11e-4 * age && angle(found.q, prior.pose.q) < 35) {
        this.lost = true;
        this.stats.attempts++;
        this.audit.layoutDrawn++;
        this.recordEvidence("return", now, { points: found.count, errorPx: round6(found.medianErrorPx), offset: found.offset });
        const accepted = this.accept(found, now);
        this.pendingLayout = { pose: found, exposure };
        return accepted;
      }
    } else this.pendingLayout = null;
    const fallback = super.estimate(image, k, now, attitude2, exposure);
    if (found) this.pendingLayout = { pose: found, exposure };
    return fallback;
  }
};

// review:/reviews/torafugu-nabe-set/20261212-nabe-desk-b-092-094/return-desk.mjs
var ReturnDesk = class extends MotionDesk {
  estimate(image, k, now, attitude2, exposure = now) {
    const drawn = super.estimate(image, k, now, attitude2, exposure);
    const proposed = this.pendingLayout;
    if (drawn || proposed?.exposure !== exposure || !this.measured(attitude2)) return drawn;
    const first = proposed.pose, verified = [];
    const ranked = [.../* @__PURE__ */ new Set([...this.mapViews, ...this.refs])].sort((a, b) => a.view.p.distance(first.p) - b.view.p.distance(first.p));
    for (const ref of ranked.slice(0, 5)) {
      const pose = fitFrame([ref], this.inputFrame, k, first.p, first.q, 4, this.meters, true, true);
      if (!pose || pose.count < 12 || pose.medianErrorPx > 1.3 || pose.p.distance(first.p) * this.meters > 6e-3) continue;
      const pair2 = verified.find((old) => old.ref.view.p.distance(ref.view.p) * this.meters >= 0.035 && old.pose.p.distance(pose.p) * this.meters <= 4e-3);
      if (!pair2) {
        verified.push({ ref, pose });
        continue;
      }
      const best = pair2.pose.medianErrorPx < pose.medianErrorPx ? pair2.pose : pose;
      const solution = { ...best, source: "desk-layout" };
      this.stats.attempts++;
      this.audit.layoutDrawn++;
      this.lost = true;
      this.recordEvidence("independent-photo-return", now, { points: solution.count, views: 2 });
      const result = this.accept(solution, now);
      this.pendingLayout = { pose: solution, exposure };
      return result;
    }
    return null;
  }
};

// review:/reviews/torafugu-nabe-set/20261218-nabe-desk-b-122-124/observation.mjs
var element = (id) => document.getElementById(id);
function onScreen(button2) {
  if (document.hidden || !button2.getClientRects().length) return false;
  const box = button2.getBoundingClientRect();
  if (box.bottom <= 0 || box.right <= 0 || box.top >= innerHeight || box.left >= innerWidth) return false;
  const style = getComputedStyle(button2);
  return style.visibility === "visible" && style.opacity !== "0";
}
function waitingHint(t) {
  if (t.suspended || !element("resume-camera").hidden) return "「カメラを再開」を押してください。";
  if (t.log.events.cameraPlayingMs == null) return "カメラの最初の映像を待っています。";
  if (!t.hit?.visual && !t.observedTable) return "置きたい場所の木目を画面中央に映してください。";
  if (!(t.metric?.mapMeters > 0)) return "実寸を確認中です。同じ木目に向けてスマホを少し横へ動かし、戻してください。";
  if (!t.ready) return "鍋のデータを読み込んでいます。";
  if (t.contactFailure === "too-close" && performance.now() - t.lastPose <= 220) return "同じ木目を映したまま、スマホを少し机から離してください。";
  return "同じ木目を中央に映したまま、机面の確認をお待ちください。";
}
function revealPlacement(t) {
  const button2 = element("place"), hint = element("trial-hint");
  if (button2.disabled) {
    hint.textContent = waitingHint(t);
    hint.hidden = false;
    element("bottom").setAttribute("data-trial-guidance", "");
  }
  button2.hidden = false;
}
function observeTrial(t) {
  const button2 = element("place"), hint = element("trial-hint");
  const timing = t.log.presentation = {
    clock: "performance.now relative to trial start",
    startPerformanceMs: t.began,
    startActionPerformanceMs: t.startActionAt,
    startAction: t.startAction,
    cameraRequestMs: null,
    permissionTapMs: null,
    permissionReference: "getUserMedia resolved",
    streamResolvedMs: null,
    visibleMs: null,
    enabledMs: null,
    firstDrawMs: null
  };
  t.log.visualMarks = [];
  let raf;
  const frame = () => {
    const shown = !t.placed && onScreen(button2);
    if (shown) {
      const elapsed2 = performance.now() - t.began;
      timing.visibleMs ??= elapsed2;
      if (!button2.disabled) timing.enabledMs ??= elapsed2;
    }
    const lost = t.placed && !t.wasDrawn && !!t.anchor?.loss;
    const note = lost ? "鍋が見えなくなりました。「置き直す」を押し、置きたい場所の木目を映してください。" : shown && button2.disabled ? waitingHint(t) : "";
    if (hint.textContent !== note) hint.textContent = note;
    hint.hidden = !note;
    element("bottom").toggleAttribute("data-trial-guidance", !!note);
    element("mark-gone").hidden = !t.placed;
    raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);
  t.cleanup.push(() => {
    cancelAnimationFrame(raf);
    hint.hidden = true;
    element("bottom").removeAttribute("data-trial-guidance");
    element("mark-gone").hidden = true;
  });
}
function endObservation(t, reason) {
  const p = t.log.presentation;
  const times = { buttonVisible: p.visibleMs, buttonEnabled: p.enabledMs, firstDish: p.firstDrawMs };
  p.milestones = Object.fromEntries(Object.entries(times).map(([key3, ms2]) => [key3, {
    status: ms2 == null ? "not-reached" : "reached",
    trialMs: ms2,
    sinceStartActionMs: ms2 == null ? null : t.began + ms2 - t.startActionAt,
    sinceCameraRequestMs: ms2 == null || p.cameraRequestMs == null ? null : ms2 - p.cameraRequestMs,
    sinceStreamMs: ms2 == null || p.streamResolvedMs == null ? null : ms2 - p.streamResolvedMs
  }]));
  p.progress = {
    stream: p.streamResolvedMs != null,
    decodedCamera: t.log.events.cameraPlayingMs != null,
    table: !!(t.hit?.visual || t.observedTable || t.log.events.tableMs != null || t.log.grain?.firstTableMs != null || t.placed),
    scale: t.log.comparison?.windows?.scaleMs != null,
    model: !!t.ready,
    placed: t.log.events.placedMs != null
  };
  p.endReason = reason || (p.firstDrawMs == null ? "ended-before-first-draw" : "ended-after-draw");
}
function markVisual(t, kind) {
  if (!t?.placed) return;
  const now = performance.now();
  t.log.visualMarks.push({
    kind,
    ms: now - t.began,
    drawing: t.wasDrawn === true,
    source: t.wasDrawn ? t.photoDrawing ? t.photoSource : "native" : "hidden",
    lastExposureMs: Number.isFinite(t.lastDrawnExposure) ? t.lastDrawnExposure - t.began : null,
    trackingLoss: t.anchor?.loss?.reason ?? null
  });
  if (kind !== "gone" && t.wasDrawn) t.contactReview.mark(now, kind);
  t.deskPhotos?.mark?.(kind, now);
}

// review:/reviews/torafugu-nabe-set/20261207-nabe-startup-070-072/first-slide.mjs
var identity = [0, 0, 0, 1], radians = Math.PI / 180;
var dot4 = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);
var inv = (q2) => [-q2[0], -q2[1], -q2[2], q2[3]];
function product([x2, y2, z2, w], [a, b, c, d]) {
  return [w * a + x2 * d + y2 * c - z2 * b, w * b + y2 * d + z2 * a - x2 * c, w * c + z2 * d + x2 * b - y2 * a, w * d - x2 * a - y2 * b - z2 * c];
}
function axis(i, degrees2) {
  const q2 = [0, 0, 0, Math.cos(degrees2 * radians / 2)];
  q2[i] = Math.sin(degrees2 * radians / 2);
  return q2;
}
function attitude(e, screen2) {
  if (![e.alpha, e.beta, e.gamma, screen2].every(Number.isFinite)) return null;
  return product(product(product(axis(2, e.alpha), axis(0, e.beta)), axis(1, e.gamma)), axis(2, -screen2));
}
var median6 = (a) => {
  const s = a.slice().sort((x2, y2) => x2 - y2), i = s.length >> 1;
  return s.length % 2 ? s[i] : (s[i - 1] + s[i]) / 2;
};
var span = (a) => Math.max(...a) - Math.min(...a);
var round7 = (x2) => Math.round(x2 * 1e4) / 1e4;
function regression(x2, y2) {
  const mx = x2.reduce((a, b) => a + b, 0) / x2.length, my = y2.reduce((a, b) => a + b, 0) / y2.length;
  let xx = 0, xy = 0, yy = 0;
  for (let i = 0; i < x2.length; i++) {
    const a = x2[i] - mx, b = y2[i] - my;
    xx += a * a;
    xy += a * b;
    yy += b * b;
  }
  if (!(xx > 0 && yy > 0 && xy > 0)) return null;
  return { s: xy / xx, quality: xy * xy / (xx * yy) };
}
var FirstSlide = class {
  constructor(version2, began, log) {
    this.scale = version2 === "v070" || version2 === "v072";
    this.grain = version2 === "v071" || version2 === "v072";
    this.began = began;
    this.log = log;
    Object.assign(log, { scale: this.scale, grain: this.grain, candidates: [], reasons: {}, samples: [], segments: 0 });
    this.imu = [];
    this.reset();
  }
  reset() {
    this.track = null;
    this.photo = null;
    this.poseSeen = false;
    this.nativeStarted = false;
    this.lastTime = -Infinity;
    this.lastCandidate = null;
    this.poseFrame = null;
    this.active = true;
    this.imu.length = 0;
    this.lastReason = null;
    this.orientation = null;
    this.gyro = null;
    this.gyroEpoch = 0;
    this.log.segments++;
  }
  end() {
    this.active = false;
    this.poseFrame = false;
    this.track = null;
    this.photo = null;
    this.imu.length = 0;
  }
  sensor(time, a, rate, screen2) {
    if (!this.active) return;
    this.imu.push({ time, a });
    while (this.imu.length > 210) this.imu.shift();
    if (!rate || ![rate.beta, rate.gamma, rate.alpha].every(Number.isFinite)) return;
    const s = screen2 * radians, omega = [
      rate.beta * Math.cos(s) - rate.gamma * Math.sin(s),
      rate.beta * Math.sin(s) + rate.gamma * Math.cos(s),
      rate.alpha
    ].map((v2) => v2 * radians);
    const old = this.gyro, dt2 = old ? (time - old.time) / 1e3 : 0;
    if (!old || dt2 <= 0 || dt2 > 0.085 || old.screen !== screen2) {
      this.gyro = { time, q: identity, omega, screen: screen2, epoch: ++this.gyroEpoch };
      return;
    }
    const v = omega.map((w, i) => (old.omega[i] + w) * dt2 / 2), theta = Math.hypot(...v);
    const f = theta ? Math.sin(theta / 2) / theta : 0.5;
    const next = product(old.q, [v[0] * f, v[1] * f, v[2] * f, Math.cos(theta / 2)]);
    this.gyro = { time, q: next, omega, screen: screen2, epoch: old.epoch };
  }
  orient(time, e, screen2) {
    if (this.active) this.orientation = { time, q: attitude(e, screen2), beta: e.beta, gamma: e.gamma, screen: screen2, source: "attitude" };
  }
  reason(time, why, gain = null, details = {}) {
    const ms2 = Math.round(time - this.began), log = this.log;
    log.reasons[why] = (log.reasons[why] || 0) + 1;
    if (gain !== null) log.firstCandidateMs ??= ms2;
    if ((why !== this.lastReason || gain !== null) && log.candidates.length < 180)
      log.candidates.push({ ms: ms2, reason: why, metersPerMapUnit: gain === null ? null : round7(gain), ...details });
    this.lastReason = why;
  }
  capture(image, time) {
    if (!this.active || time <= this.lastTime + 3) return;
    const gap = time - this.lastTime;
    this.lastTime = time;
    if (time - this.began > 6500) {
      this.reason(time, "startup-deadline");
      this.end();
      return;
    }
    const base = this.track, frame = sampleImage(image);
    this.log.firstExposureMs ??= Math.round(time - this.began);
    const o = this.orientation;
    let orientation = o && Math.abs(time - o.time) <= 100 ? o : null;
    if (orientation && !o.q && this.gyro && Math.abs(time - this.gyro.time) <= 65)
      orientation = { ...o, q: this.gyro.q, source: "gyro-" + this.gyro.epoch };
    if (!base || gap > 125 || base.w !== frame.w || base.h !== frame.h || time - base.start > 1400) {
      this.startTrack(frame, time, orientation, image);
      return;
    }
    const good = [];
    for (const p of base.points) {
      const m = match(p, frame, Math.round(p.dx), Math.round(p.dy));
      if (m) good.push(m);
    }
    if (good.length < 6 || new Set(good.map((m) => m.feature.quadrant)).size < 3) {
      this.reason(time, "insufficient-distinct-patches");
      this.startTrack(frame, time, orientation, image);
      return;
    }
    for (const m of good) {
      m.feature.dx = m.dx;
      m.feature.dy = m.dy;
    }
    const step3 = median6(good.map((m) => m.dx)) * 4;
    const row = { time, orientation, matches: good.map((m) => [m.feature.x * 4 + 1, m.feature.y * 4 + 1, m.dx * 4, m.dy * 4, m.feature.quadrant]) };
    base.rows.push(row);
    base.lastStep = step3;
    this.log.firstWoodMs ??= Math.round(time - this.began);
    if (this.log.samples.length < 100) this.log.samples.push({ ms: Math.round(time - this.began), patches: good.length, shiftPx: round7(step3), preMap: !this.poseSeen });
  }
  startTrack(frame, time, orientation, image) {
    this.photo = null;
    this.lastCandidate = null;
    const points3 = features(frame, this.grain);
    this.track = points3.length >= 6 ? { start: time, orientation, points: points3, rows: [], w: frame.w, h: frame.h, lastStep: 0 } : null;
    if (this.track) {
      this.track.rows.push({ time, orientation, matches: points3.map((p) => [p.x * 4 + 1, p.y * 4 + 1, 0, 0, p.quadrant]) });
      if (this.grain && !this.nativeStarted) this.photo = image;
    }
  }
  warmReference(exposure) {
    this.nativeStarted = true;
    const t = this.track, photo = this.photo;
    this.photo = null;
    if (!this.grain || !photo || !t || t.start >= exposure - 30 || exposure - t.start > 270) return null;
    const match7 = t.rows.find((r) => Math.abs(exposure - r.time) < 4), q2 = t.orientation?.q, h = match7?.orientation?.q;
    if (!q2 || !h || t.orientation.source !== match7.orientation.source || Math.abs(dot4(q2, h)) < 0.99991 || match7.matches.length < 8 || Math.abs(median6(match7.matches.map((p) => p[2]))) < 7) return null;
    this.log.seedPairMs = Math.round(exposure - this.began);
    return { image: photo, time: t.start };
  }
  pose(time, p, q2, k) {
    if (!this.active) return;
    this.poseSeen = true;
    const t = this.track, row = t?.rows.findLast((r) => Math.abs(time - r.time) < 4);
    if (!row) return;
    row.p = p;
    row.q = q2;
    this.k = k;
  }
  optical(t, row, k) {
    if (!t.orientation?.q || !row.orientation?.q || t.orientation.source !== row.orientation.source) return null;
    const anchor = t.orientation, rel = product(inv(anchor.q), row.orientation.q);
    if (Math.abs(rel[3]) < 0.998) return null;
    const b = anchor.beta * radians, g = anchor.gamma * radians, s = anchor.screen * radians;
    const gx = -Math.cos(b) * Math.sin(g), gy = Math.sin(b);
    const n = [gx * Math.cos(s) - gy * Math.sin(s), gx * Math.sin(s) + gy * Math.cos(s), Math.cos(b) * Math.cos(g)];
    if (n[2] < 0.24) return null;
    const flow3 = [], vertical = [], split = [[], []];
    for (const [u, v, dx, dy, sector] of row.matches) {
      const x2 = (u - k.cx) / k.fx, y2 = (k.cy - v) / k.fy;
      const ray3 = rotate2(rel, [x2 + dx / k.fx, y2 - dy / k.fy, -1]);
      const f = -n[2] / (n[0] * x2 + n[1] * y2 - n[2]);
      if (f <= 0.35 || f > 2.5 || ray3[2] >= -0.7) continue;
      const h = f * (x2 + ray3[0] / ray3[2]), w = f * (y2 + ray3[1] / ray3[2]);
      flow3.push(h);
      vertical.push(w);
      split[sector === 0 || sector === 3 ? 0 : 1].push(h);
    }
    if (flow3.length < 6 || split.some((a) => a.length < 2)) return null;
    const value = median6(flow3), sigma = median6(flow3.map((x2) => Math.abs(x2 - value))) * k.fx;
    if (sigma > 1.5 || Math.abs(median6(vertical)) * k.fy > Math.max(2.1, Math.abs(value) * k.fx * 0.1)) return null;
    return { time: row.time, q: rel, p: [value, 0, 0], halves: split.map(median6), map: row.p, mapQ: row.q, count: flow3.length };
  }
  calibration(rows2, k) {
    const m = rows2.filter((r) => r.map);
    this.calibrationReason = "need-four-map-exposures";
    if (m.length < 4 || m.at(-1).time - m[0].time < 95) return null;
    const first = m[0], toReference = product(first.q, inv(first.mapQ));
    const xyz = m.map((r) => rotate2(toReference, r.map.map((p, i) => p - first.map[i])));
    this.calibrationReason = "map-and-sensor-rotation-disagree";
    if (m.some((r) => Math.abs(dot4(product(toReference, r.mapQ), r.q)) < 0.99994)) return null;
    const x2 = xyz.map((p) => p[0]), optical = m.map((r) => r.p[0]), range = span(optical);
    this.calibrationReason = "short-or-nonlateral-parallax";
    if (range * k.fx < 8 || span(x2) <= 1e-6 || Math.max(...[1, 2].map((i) => span(xyz.map((p) => p[i])))) > span(x2) * 0.11) return null;
    const all = regression(optical, x2), halves = [0, 1].map((i) => regression(m.map((r) => r.halves[i]), x2));
    this.calibrationReason = "independent-patches-disagree-on-map-depth";
    if (!all || all.quality < 0.995 || halves.some((h) => !h || h.quality < 0.984 || Math.abs(h.s / all.s - 1) > 0.04)) return null;
    const levels = new Set(optical.map((v) => Math.min(3, Math.floor(4 * (v - Math.min(...optical)) / range))));
    this.calibrationReason = "need-three-distinct-viewpoints";
    if (levels.size < 3) return null;
    const lo = Math.min(...optical), hi = Math.max(...optical);
    const midPx = Math.max(...optical.map((v) => Math.min(v - lo, hi - v))) * k.fx;
    return { depth: all.s, first, last: m.at(-1), rangePx: range * k.fx, midPx, quality: all.quality, m, toReference };
  }
  evidence() {
    const t = this.track, k = this.k;
    if (!t || !k || !t.rows.at(-1)?.q) return null;
    if (t.cacheTime === t.rows.at(-1).time) return t.cache;
    const rows2 = [];
    for (const row of t.rows) {
      if (row.flow === void 0) row.flow = this.optical(t, row, k);
      const item = row.flow && { ...row.flow, map: row.p, mapQ: row.q };
      if (!item) {
        rows2.length = 0;
        continue;
      }
      rows2.push(item);
    }
    t.cacheTime = t.rows.at(-1).time;
    return t.cache = { rows: rows2, cal: this.calibration(rows2, k) };
  }
  plane(camera, up, time) {
    if (!this.grain || !this.active || !up) return null;
    const e = this.evidence(), c = e?.cal;
    if (!c || c.m.length < 5 || c.rangePx < 14 || c.midPx < 4 || c.last.time < this.lastTime - 4) return null;
    const n = camera.forward.dot(up);
    if (n >= -0.24) return null;
    const refToMap = inv(c.toReference), forward = rotate2(refToMap, [0, 0, -1]);
    const vertical = [up.x, up.y, up.z], first = c.first;
    const eye = first.map, center = eye.map((v, i) => v + c.depth * (forward[i] - first.p[0] * rotate2(refToMap, [1, 0, 0])[i]));
    const pos = camera.getPosition(), depth = dot4([center[0] - pos.x, center[1] - pos.y, center[2] - pos.z], vertical) / n;
    if (!(depth > 0 && Number.isFinite(depth))) return null;
    this.log.firstStartupPlaneMs ??= Math.round(time - this.began);
    return {
      point: pos.clone().add(camera.forward.clone().mulScalar(depth)),
      up: up.clone(),
      depth,
      visual: true,
      multiview: true,
      threeFrameGrain: true,
      referenceCount: c.m.length - 1,
      parallaxPx: [c.rangePx, c.midPx],
      commonPatches: Math.min(...c.m.map((r) => r.count)),
      score: c.quality,
      startupGrain: true
    };
  }
  estimate(time) {
    if (!this.scale || !this.active) return null;
    const e = this.evidence(), c = e?.cal;
    if (!c) {
      this.reason(time, !this.track?.orientation?.q ? "waiting-for-synchronized-orientation" : this.calibrationReason || "waiting-for-calibrated-sideways-parallax");
      return null;
    }
    const rows2 = e.rows.filter((r) => r.time >= this.imu[0]?.time + 48 && r.time <= this.imu.at(-1)?.time - 48);
    if (rows2.length < 8 || rows2.at(-1).time - rows2[0].time < 275) {
      this.reason(time, "short-exposure-or-imu-span");
      return null;
    }
    const n = rows2.length, options = [];
    for (const lag of [-48, -32, -16, 0, 16, 32, 48]) {
      const integrated = trajectory3(rows2, this.imu, lag);
      if (!integrated) continue;
      const axial = integrated.map((r) => ({ ...r, x: [r.x[0], 0, 0] })), full2 = fit5(axial, 0, n), spatial = fit5(integrated, 0, n);
      if (!full2 || !spatial || !(full2.s > 0 && Number.isFinite(full2.s)) || spatial.quality < 0.93) continue;
      const edge = [fit5(axial, 1, n), fit5(axial, 0, n - 1)];
      if (edge.some((f) => !f || Math.abs(f.s / full2.s - 1) > 0.026)) continue;
      const halves = [0, 1].map((i) => fit5(axial.map((r, j) => ({ ...r, p: [rows2[j].halves[i], 0, 0] })), 0, n));
      if (halves.some((f) => !f || Math.abs(f.s / full2.s - 1) > 0.032)) continue;
      options.push({ lag, full: full2 });
    }
    if (!options.length) {
      this.reason(time, "clock-coverage-or-patch-disagreement");
      return null;
    }
    const best = options.reduce((a, b) => a.full.quality >= b.full.quality ? a : b), full = best.full;
    const gain = full.s / c.depth, details = {
      depthMeters: round7(full.s),
      frames: n,
      preMapFrames: rows2.filter((r) => !r.map).length,
      parallaxPx: round7(c.rangePx),
      quality: round7(full.quality),
      signalMm: round7(full.signal * 1e3),
      clockOffsetMs: best.lag
    };
    const near = options.filter((o) => o.full.quality >= full.quality - 1e-3);
    if (full.signal < 2e-3 || full.quality < 0.993 || full.freeSignal < 3e-4 || !Number.isFinite(full.free) || full.freeQuality < 0.85 || Math.abs(full.free / full.s - 1) > 0.09 || near.some((o) => Math.abs(o.full.s / full.s - 1) > 0.033) || full.s < 0.14 || full.s > 1.9) {
      this.reason(time, "clock-depth-or-curvature-ambiguous", gain, details);
      return null;
    }
    const old = this.lastCandidate;
    if (!old || time - old.time > 260 || Math.abs(gain / old.gain - 1) > 0.033) {
      this.lastCandidate = { time, gain, end: rows2.at(-1).time };
      this.reason(time, "awaiting-distinct-exposure", gain, details);
      return null;
    }
    if (rows2.at(-1).time - old.end < 48) return null;
    this.reason(time, "accepted", gain, details);
    this.log.acceptedMs = Math.round(time - this.began);
    return { metersPerMapUnit: (gain + old.gain) / 2, method: "first-slide-image-imu", durationsMs: [Math.round(rows2.at(-1).time - rows2[0].time)] };
  }
};

// review:/reviews/torafugu-nabe-set/20261208-nabe-iphone-grain-anchor-v073/startup-observation.mjs
var FirstSlide2 = class extends FirstSlide {
  constructor(...args) {
    super(...args);
    this.log.woodContinuity = {
      referenceAttempts: 0,
      emptyReferences: 0,
      replacedTrackedReferences: 0,
      longestReferenceMs: 0,
      opticalRejected: {},
      longestMappedRun: 0,
      longestMappedSpanMs: 0,
      samples: []
    };
  }
  capture(image, time) {
    super.capture(image, time);
    const track = this.track;
    if (track?.rows.length > 1) {
      const duration = Math.round(track.rows.at(-1).time - track.start);
      this.log.woodContinuity.longestReferenceMs = Math.max(this.log.woodContinuity.longestReferenceMs, duration);
    }
  }
  startTrack(frame, time, orientation, image) {
    const stats = this.log.woodContinuity;
    const previous3 = this.track;
    if (previous3 && previous3.rows.length > 1) {
      stats.replacedTrackedReferences++;
      const duration = previous3.rows.at(-1).time - previous3.start;
      stats.longestReferenceMs = Math.max(stats.longestReferenceMs, Math.round(duration));
    }
    super.startTrack(frame, time, orientation, image);
    stats.referenceAttempts++;
    if (!this.track) stats.emptyReferences++;
  }
  optical(reference2, row, intrinsics) {
    const result = super.optical(reference2, row, intrinsics);
    if (!result) {
      const first = reference2.orientation, current2 = row.orientation;
      let reason = "rotation-plane-or-patch-flow";
      if (!first?.q || !current2?.q) reason = "missing-synchronized-attitude";
      else if (first.source !== current2.source) reason = "attitude-source-changed";
      const counts = this.log.woodContinuity.opticalRejected;
      counts[reason] = (counts[reason] || 0) + 1;
    }
    return result;
  }
  calibration(rows2, intrinsics) {
    const result = super.calibration(rows2, intrinsics);
    const stats = this.log.woodContinuity;
    let count = 0, first, last;
    for (const row of rows2) {
      if (!row.map) continue;
      first ??= row.time;
      last = row.time;
      count++;
    }
    const spanMs = count ? Math.round(last - first) : 0;
    stats.longestMappedRun = Math.max(stats.longestMappedRun, count);
    stats.longestMappedSpanMs = Math.max(stats.longestMappedSpanMs, spanMs);
    const reason = result ? "supported" : this.calibrationReason;
    const ms2 = Math.round(this.lastTime - this.began), previous3 = stats.samples.at(-1);
    if (stats.samples.length < 150 && (!previous3 || previous3.reason !== reason || Math.min(previous3.mapped, 4) !== Math.min(count, 4) || ms2 - previous3.ms >= 220)) {
      stats.samples.push({ ms: ms2, optical: rows2.length, mapped: count, spanMs, reason });
    }
    return result;
  }
};

// review:/reviews/torafugu-nabe-set/20261208-nabe-desk-b-076-078/paired-slide.mjs
var key = (x2, y2) => x2 + "," + y2;
function relativeMatches(origin, row) {
  if (!origin.byCorner) origin.byCorner = new Map(origin.matches.map((p) => [key(p[0], p[1]), p]));
  const shared = [];
  for (const [x2, y2, dx, dy, sector] of row.matches) {
    const p = origin.byCorner.get(key(x2, y2));
    if (p) shared.push([x2 + p[2], y2 + p[3], dx - p[2], dy - p[3], sector]);
  }
  return shared;
}
var PairedSlide = class extends FirstSlide2 {
  constructor(...args) {
    super(...args);
    this.log.pairedExposure = {
      captured: 0,
      paired: 0,
      duplicate: 0,
      unmatched: 0,
      mapEpochs: 0,
      referenceGaps: 0,
      windows: 0,
      rebased: 0,
      bridged: 0,
      reasons: {},
      samples: []
    };
  }
  reset() {
    super.reset();
    this.mapInterrupted = false;
  }
  capture(image, time) {
    const before = this.lastTime;
    super.capture(image, time);
    if (time === this.lastTime && before !== time) this.log.pairedExposure.captured++;
  }
  startTrack(frame, time, attitude2, image) {
    const t = this.track, last = t?.rows.at(-1);
    if (t && !t.skipped && time - last.time <= 88 && time - t.start <= 1400 && frame.w === t.w && frame.h === t.h && attitude2?.q && last.orientation?.q && attitude2.source === last.orientation.source) {
      t.skipped = time;
      this.log.pairedExposure.referenceGaps++;
      return;
    }
    super.startTrack(frame, time, attitude2, image);
  }
  missingPose() {
    if (this.mapInterrupted) return;
    this.mapInterrupted = true;
    this.log.pairedExposure.mapEpochs++;
    for (const row of this.track?.rows || []) {
      delete row.p;
      delete row.q;
    }
    if (this.track) delete this.track.pairedCache;
    this.lastCandidate = null;
    this.poseFrame = false;
  }
  pose(time, p, q2, k, exposure = time) {
    if (!this.active) return;
    this.poseSeen = true;
    const s = this.log.pairedExposure, t = this.track;
    const row = t?.rows.findLast((r) => r.time === exposure);
    if (!row) {
      s.unmatched++;
      return;
    }
    if (row.q) {
      s.duplicate++;
      return;
    }
    s.paired++;
    this.mapInterrupted = false;
    this.k = k;
    row.p = p.slice();
    row.q = q2.slice();
    delete t.pairedCache;
    if (t.skipped && row.time > t.skipped) t.skipped = null;
  }
  window(t, origin, k) {
    const rows2 = [];
    let bridged = 0, missing = 0;
    for (const row of t.rows) {
      if (row.time < origin.time) continue;
      const cache = row.relativeFlow ??= /* @__PURE__ */ new Map();
      if (!cache.has(origin.time)) cache.set(
        origin.time,
        this.optical(origin, {
          orientation: row.orientation,
          time: row.time,
          matches: relativeMatches(origin, row)
        }, k)
      );
      const flow3 = cache.get(origin.time);
      if (!flow3) {
        missing++;
        continue;
      }
      if (rows2.length && (missing > 1 || row.time - rows2.at(-1).time > 112)) {
        rows2.length = 0;
        bridged = 0;
      } else if (missing && rows2.length) bridged++;
      missing = 0;
      rows2.push({ ...flow3, map: row.p, mapQ: row.q });
    }
    if (missing || rows2.at(-1)?.time !== this.lastTime) return null;
    const cal = this.calibration(rows2, k);
    if (!cal) return null;
    return { cal, rows: rows2, bridged, origin: origin.time };
  }
  evidence() {
    const t = this.track, k = this.k, newest = t?.rows.at(-1);
    if (!k || !newest?.q || newest.time !== this.lastTime) return null;
    if (t.pairedCache?.time === newest.time) return t.pairedCache.result;
    const origins = [t.rows[0]];
    for (const row of t.rows) {
      if (row.time - origins.at(-1).time >= 100 && newest.time - row.time >= 95) origins.push(row);
    }
    const candidates = [origins[0], ...origins.slice(1).slice(-5)];
    let evidence = null;
    const s = this.log.pairedExposure;
    for (const origin of candidates) {
      s.windows++;
      evidence = this.window(t, origin, k);
      if (evidence) break;
      const why = this.calibrationReason || "missing-optical-evidence";
      s.reasons[why] = (s.reasons[why] || 0) + 1;
    }
    if (evidence) {
      if (evidence.origin !== t.start) s.rebased++;
      if (evidence.bridged) s.bridged++;
    }
    if (s.samples.length < 95 && (!s.samples.length || newest.time - this.began - s.samples.at(-1).ms >= 85)) {
      s.samples.push({
        ms: Math.round(newest.time - this.began),
        paired: t.rows.filter((r) => r.q).length,
        firstMs: evidence ? Math.round(evidence.origin - this.began) : null,
        mapped: evidence?.cal.m.length ?? 0,
        reason: evidence ? "calibrated" : this.calibrationReason || "missing-optical-evidence"
      });
    }
    t.pairedCache = { time: newest.time, result: evidence };
    return evidence;
  }
};

// review:/reviews/torafugu-nabe-set/20261208-nabe-iphone-grain-anchor-v073/attitude.mjs
var x = new pc.Vec3(1, 0, 0), y = new pc.Vec3(0, 1, 0), z = new pc.Vec3(0, 0, 1);
var axis2 = (v, a) => new pc.Quat().setFromAxisAngle(v, a);
var DeskAttitude = class {
  orient(time, e, screen2) {
    if ([e.alpha, e.beta, e.gamma].every(Number.isFinite))
      this.absolute = { time, id: "orientation-" + screen2, q: axis2(z, e.alpha).mul(axis2(x, e.beta)).mul(axis2(y, e.gamma)).mul(axis2(z, -screen2)) };
  }
  motion(time, rate, screen2) {
    if (!rate || ![rate.alpha, rate.beta, rate.gamma].every(Number.isFinite)) return;
    const a = screen2 * Math.PI / 180;
    const w = new pc.Vec3(rate.beta * Math.cos(a) - rate.gamma * Math.sin(a), rate.beta * Math.sin(a) + rate.gamma * Math.cos(a), rate.alpha);
    const old = this.gyro, dt2 = old ? (time - old.time) / 1e3 : 0;
    if (!old || !(dt2 > 0 && dt2 <= 0.085) || old.screen !== screen2) {
      this.gyro = { time, id: "gyro-" + time, q: new pc.Quat(), w, screen: screen2 };
      return;
    }
    const avg = w.clone().add(old.w).mulScalar(0.5), m = avg.length(), q2 = old.q.clone();
    if (m > 0) q2.mul(axis2(avg.mulScalar(1 / m), m * dt2)).normalize();
    this.gyro = { time, id: old.id, q: q2, w, screen: screen2 };
  }
  at(time) {
    for (const s of [this.absolute, this.gyro]) if (s && Math.abs(time - s.time) <= 85) return s;
    return null;
  }
};

// review:/reviews/torafugu-nabe-set/20261208-nabe-desk-b-079-081/exposure-attitude.mjs
var ExposureAttitude = class extends DeskAttitude {
  constructor() {
    super();
    this.absoluteHistory = [];
    this.gyroHistory = [];
  }
  save(history4, sample5, time) {
    if (!sample5 || sample5.time !== time || history4.at(-1) === sample5) return;
    if (history4.length && (history4.at(-1).id !== sample5.id || time < history4.at(-1).time)) history4.length = 0;
    history4.push(sample5);
    while (history4.length > 2 && time - history4[0].time > 260) history4.shift();
  }
  orient(time, event, screen2) {
    super.orient(time, event, screen2);
    this.save(this.absoluteHistory, this.absolute, time);
  }
  motion(time, rate, screen2) {
    super.motion(time, rate, screen2);
    this.save(this.gyroHistory, this.gyro, time);
  }
  at(time) {
    for (const history4 of [this.absoluteHistory, this.gyroHistory]) {
      let left, right;
      for (const sample5 of history4) {
        if (sample5.time <= time) left = sample5;
        if (sample5.time >= time) {
          right = sample5;
          break;
        }
      }
      if (left && right && right.time > left.time && right.time - left.time <= 85) {
        const f = (time - left.time) / (right.time - left.time);
        return { id: left.id, time, q: left.q.clone().slerp(left.q, right.q, f).normalize() };
      }
      const nearest = [left, right].filter(Boolean).sort((a, b) => Math.abs(time - a.time) - Math.abs(time - b.time))[0];
      if (nearest && Math.abs(time - nearest.time) <= 55) return nearest;
    }
    return null;
  }
};

// review:/reviews/torafugu-nabe-set/20261211-nabe-desk-b-086-088/scale.mjs
function measure2(rows2, lag) {
  if (!rows2) return null;
  const n = rows2.length, mid = n >> 1;
  const spatial = fit4(rows2, 0, n);
  if (!spatial || Math.max(spatial.quality, spatial.freeQuality) < 0.84 || spatial.signal < 3e-3) return null;
  const axis3 = spatial.a.slice();
  let furthest = 0;
  for (const p of rows2) {
    const d = p.p.map((v, k) => v - rows2[0].p[k]), len = Math.hypot(...d);
    if (len > furthest) {
      furthest = len;
      for (let k = 0; k < 3; k++) axis3[k] = d[k] / len;
    }
  }
  if (!furthest) return null;
  const polarity = Math.sign(spatial.free);
  const axial = rows2.map((r) => ({ time: r.time, p: [dot2(r.p, axis3), 0, 0], x: [polarity * dot2(r.x, axis3), 0, 0] }));
  const full = fit4(axial, 0, n);
  if (!full || full.freeQuality < 0.94 || full.freeSignal < 11e-4 || !(full.free > 2e-3 && full.free < 20) || Math.abs(full.free / Math.abs(spatial.free) - 1) > 0.075 || Math.abs(full.freeBias[0]) > 1.2) return null;
  const corrected = axial.map((r) => ({ ...r, x: [r.x[0] - 0.5 * full.freeBias[0] * ((r.time - axial[0].time) / 1e3) ** 2, 0, 0] }));
  const left = fit4(corrected, 0, mid), right = fit4(corrected, mid, n);
  if (!left || !right || Math.min(left.time, right.time) < 0.15 || Math.min(left.quality, right.quality) < 0.93 || Math.min(left.signal, right.signal) < 75e-5 || Math.abs(left.a[0] - right.a[0]) < 0.3) return null;
  const spread = Math.max(Math.abs(left.s / full.free - 1), Math.abs(right.s / full.free - 1), Math.abs(left.s / right.s - 1));
  if (!(spread < 0.085)) return null;
  return {
    metersPerMapUnit: full.free,
    polarity,
    lagMs: lag,
    spread,
    quality: full.freeQuality,
    score: spread * 0.5 + (1 - full.freeQuality) + 14e-5 * Math.abs(lag),
    intervals: [[rows2[0].time, rows2[mid - 1].time, left.s], [rows2[mid].time, rows2[n - 1].time, right.s]]
  };
}
function independent(poses, motion, history4) {
  if (poses.length < 14 || motion.length < 16) return null;
  const last = poses.at(-1).time, tail = motion.at(-1).time;
  let begin = Math.max(poses[0].time, motion[0].time + 35, last - 1450);
  for (let i = poses.length - 1; i > 0 && poses[i].time > begin; i--) {
    if (poses[i].time - poses[i - 1].time > 110) {
      begin = poses[i].time;
      break;
    }
  }
  for (let i = motion.length - 1; i > 0 && motion[i].time > begin; i--) {
    if (motion[i].time - motion[i - 1].time > 65) {
      begin = Math.max(begin, motion[i].time + 35);
      break;
    }
  }
  const p = poses.filter((r) => r.time >= begin && r.time <= tail - 35);
  if (p.length < 14 || p.at(-1).time - p[0].time < 495 || p.some((r) => Math.abs(qdot(p[0].q, r.q)) < 0.993)) return null;
  const gaps = p.slice(1).map((r, i) => r.time - p[i].time);
  if (gaps.filter((g) => g > 50).length > Math.max(1, Math.floor(p.length / 20)) || (p.at(-1).time - p[0].time) / (p.length - 1) > 43) return null;
  const imu = motion.filter((r) => r.time >= p[0].time - 110);
  const fits = [], arcSamples = [];
  const short = p.filter((r) => r.time >= p.at(-1).time - 850);
  for (const window2 of p.length - short.length >= 4 && short.length >= 14 ? [short, p] : [p]) {
    for (const lag of [0, -30, 30]) {
      const rows2 = trajectory2(window2, imu, lag);
      const result = measure2(rows2, lag);
      if (result) fits.push(result);
      if (window2 === short || window2 === p && p.length - short.length < 4) {
        const arc = rows2 && fit4(rows2, 0, rows2.length);
        if (arc && arc.freeQuality > 0.9 && arc.freeSignal > 75e-5 && Math.hypot(...arc.freeBias) < 1.2 && Math.abs(arc.free) > 2e-3 && Math.abs(arc.free) < 20)
          arcSamples.push({
            metersPerMapUnit: Math.abs(arc.free),
            polarity: Math.sign(arc.free),
            lagMs: lag,
            start: rows2[0].time,
            end: rows2.at(-1).time,
            quality: arc.freeQuality
          });
      }
    }
  }
  if (short.length >= 14 && short.at(-1).time - short[0].time >= 500) {
    const samples2 = arcSamples;
    samples2.sort((a, b) => b.quality - a.quality);
    const arc = samples2[0];
    if (arc && !samples2.some((s) => s.quality > arc.quality - 0.025 && Math.abs(s.metersPerMapUnit / arc.metersPerMapUnit - 1) > 0.065)) {
      while (history4.length && arc.end - history4[0].end > 3500) history4.shift();
      const match7 = history4.filter((a) => a.end + 65 < arc.start && a.polarity === arc.polarity && Math.abs(a.metersPerMapUnit / arc.metersPerMapUnit - 1) < 0.065).sort((a, b) => b.quality - a.quality)[0];
      if (match7) {
        const spread = Math.abs(match7.metersPerMapUnit / arc.metersPerMapUnit - 1);
        fits.push({
          ...arc,
          metersPerMapUnit: (match7.metersPerMapUnit + arc.metersPerMapUnit) * 0.5,
          spread,
          score: spread * 0.5 + 1 - Math.min(match7.quality, arc.quality),
          intervals: [match7, arc].map((a) => [a.start, a.end, a.metersPerMapUnit])
        });
      }
      history4.push(arc);
    }
  }
  fits.sort((a, b) => a.score - b.score);
  if (!fits.length || fits.some((f) => f.score < fits[0].score + 0.018 && Math.abs(f.metersPerMapUnit / fits[0].metersPerMapUnit - 1) > 0.075)) return null;
  return fits[0];
}
var ScaleAgreement = class {
  constructor(log = {}) {
    this.log = log;
    this.reset();
  }
  reset() {
    this.last = -Infinity;
    this.candidate = null;
    this.fallback = null;
    this.lastIMU = null;
    this.arcs = [];
  }
  choose(poses, motion, now, previous3) {
    if (!poses.length || !motion.length) return null;
    const end = poses.at(-1).time;
    if (Number.isFinite(this.last) && (poses[0].time > this.last || end - this.last > 145 || this.lastIMU !== null && motion[0].time > this.lastIMU)) this.reset();
    for (let i = motion.length - 1; this.lastIMU !== null && i > 0 && motion[i].time > this.lastIMU; i--) {
      if (motion[i].time - motion[i - 1].time > 65) {
        this.reset();
        break;
      }
    }
    this.lastIMU = motion.at(-1).time;
    if (end - this.last >= 55) {
      this.last = end;
      const fit8 = independent(poses, motion, this.arcs);
      if (fit8) {
        const old = this.candidate;
        if (old && old.fit.polarity === fit8.polarity && end - old.time >= 55 && end - old.time <= 320 && Math.abs(fit8.metersPerMapUnit / old.fit.metersPerMapUnit - 1) < 0.04) {
          const scale = 0.5 * (fit8.metersPerMapUnit + old.fit.metersPerMapUnit);
          Object.assign(this.log, {
            route: "independent",
            previous: previous3?.metersPerMapUnit ?? null,
            polarity: fit8.polarity,
            lagMs: fit8.lagMs,
            intervals: fit8.intervals,
            spread: fit8.spread,
            quality: fit8.quality
          });
          return { method: "independent-motion-windows", metersPerMapUnit: scale };
        }
        this.candidate = { time: end, fit: fit8 };
      }
    }
    if (previous3 && !this.fallback) this.fallback = { at: now, lock: previous3 };
    if (!this.fallback) return null;
    const witness = this.candidate && end - this.candidate.time < 420 ? this.candidate.fit : null;
    const agreement = witness && Math.abs(witness.metersPerMapUnit / this.fallback.lock.metersPerMapUnit - 1) < 0.04;
    if (witness && !agreement && now - this.fallback.at < 320) return null;
    Object.assign(this.log, {
      route: "previous",
      corroborated: !!agreement,
      recheckMs: Math.round(now - this.fallback.at),
      measuredScale: witness?.metersPerMapUnit ?? null
    });
    return this.fallback.lock;
  }
};

// review:/reviews/torafugu-nabe-set/20261207-nabe-startup-070-072/asset.mjs
import * as pc2 from "../20261117-splatfacto-camera-color-v001/playcanvas.mjs";
var configURL = new URL("../20261207-nabe-colmap-18dec-compare-v064/model.json", new URL("../20261207-nabe-startup-070-072/asset.mjs", import.meta.url).href);
var packageURL = new URL("../20261207-nabe-colmap-18dec-compare-v064/nabe-color-color-18dec.compressed.ply", new URL("../20261207-nabe-startup-070-072/asset.mjs", import.meta.url).href);
var sourceHash = "b71245ab113f990b14effc9d569e983d2861bc9ac207e2a89d55a5c46337ecd9";
var bytes = 6117242;
async function loadDish(app, _variant, signal) {
  const start3 = performance.now();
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
    return { asset, timing: { variant: "color-color-18dec", packageBytes: bytes, originalBytes: bytes, verifiedSha256: hash, modelReadyMs: Math.round(performance.now() - start3) } };
  } catch (error2) {
    if (app.assets?.get(asset.id) === asset) {
      app.assets.remove(asset);
      asset.unload();
    }
    throw error2;
  }
}

// review:/reviews/torafugu-nabe-set/20261211-nabe-desk-b-086-088/delivery.mjs
import * as pc3 from "../20261117-splatfacto-camera-color-v001/playcanvas.mjs";
var bytes2 = 6117242;
var queued;
async function fetchAndVerify(signal, began) {
  const start3 = performance.now();
  const requestMs = Math.round(start3 - began);
  const checked2 = async (url, cache) => {
    const response = await fetch(url, { signal, cache });
    if (!response.ok) throw Error("鍋データを取得できませんでした。");
    return response;
  };
  const cold = new URL(location.href).searchParams.get("load") === "cold";
  const [config, data] = await Promise.all([
    checked2(configURL, "default").then((r) => r.json()),
    checked2(packageURL, cold ? "reload" : "default").then((r) => r.arrayBuffer())
  ]);
  const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", data));
  const hash = Array.from(digest, (b) => b.toString(16).padStart(2, "0")).join("");
  if (config.sourceSHA256 !== sourceHash || hash !== sourceHash || data.byteLength !== bytes2)
    throw Error("鍋の寸法設定とPLYを照合できませんでした。");
  signal.throwIfAborted();
  return { data, hash, config, start: start3, requestMs, verifiedMs: Math.round(performance.now() - began) };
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
async function loadDish2(app, signal, { data, hash, start: start3, requestMs, verifiedMs }) {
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
    return { asset, timing: { variant: "color-color-18dec", packageBytes: bytes2, originalBytes: bytes2, verifiedSha256: hash, modelReadyMs: Math.round(performance.now() - start3), requestMs, bytesVerifiedMs: verifiedMs } };
  } catch (error2) {
    if (app.assets?.get(asset.id) === asset) {
      app.assets.remove(asset);
      asset.unload();
    }
    throw error2;
  }
}

// review:/reviews/torafugu-nabe-set/20261219-nabe-v124-formats/formats.mjs
var study = "nabe-v124-bc-s2-20261228";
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
  const start3 = clock();
  out.requestMs = ms(start3 - began);
  const cold = new URL(location.href).searchParams.get("load") === "cold";
  out.cacheMode = cold ? "reload" : "default";
  const checked2 = async (url, cache) => {
    const response = await fetch(url, { signal, cache });
    if (!response.ok) throw Error(url.pathname.split("/").pop() + " の取得失敗 (HTTP " + response.status + ")");
    return response;
  };
  let stage = "fetch";
  try {
    const [config, data] = await Promise.all([
      checked2(configURL, "default").then((r) => r.json()),
      (async () => {
        const at = clock();
        const response = await checked2(packageURL2, out.cacheMode);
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
    return { data, hash, config, start: start3, requestMs: out.requestMs, verifiedMs: ms(clock() - began), out };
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
  const { data, hash, start: start3, requestMs, verifiedMs, out } = prepared;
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
    out.modelReadyMs = ms(ready - start3);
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

// review:/reviews/torafugu-nabe-set/20261212-nabe-desk-b-095-097/variants.mjs
function variant(version2) {
  const stabilize = version2 === "v095" || version2 === "v097";
  return {
    scale: false,
    contact: true,
    grainReturn: true,
    earlyButton: true,
    motionGuard: stabilize,
    viewContact: stabilize,
    fastScale: version2 === "v096" || version2 === "v097"
  };
}

// review:/reviews/torafugu-nabe-set/20261212-nabe-desk-b-098-100/variants.mjs
function variant2(version2) {
  return { ...variant("v097"), lowContact: version2 === "v098" || version2 === "v100", reversalScale: version2 === "v099" || version2 === "v100" };
}

// review:/reviews/torafugu-nabe-set/20261212-nabe-desk-b-101-103/variants.mjs
function variant3(version2) {
  return { ...variant2("v100"), rimJitter: version2 === "v101" || version2 === "v103", startupSpeed: version2 === "v102" || version2 === "v103" };
}

// review:/reviews/torafugu-nabe-set/20261215-nabe-desk-b-104-106/variants.mjs
function variant4(version2) {
  return {
    ...variant3("v102"),
    heightStable: version2 === "v104" || version2 === "v106",
    depthStable: version2 === "v105" || version2 === "v106"
  };
}

// review:/reviews/torafugu-nabe-set/20261215-nabe-desk-b-107-109/variants.mjs
function variant5(version2) {
  return { ...variant4("v106"), rimJitter: version2 === "v107" || version2 === "v109", steadyReturn: version2 === "v108" || version2 === "v109" };
}

// review:/reviews/torafugu-nabe-set/20261216-nabe-desk-b-110-112/variants.mjs
function variant6(version2) {
  return {
    ...variant5("v109"),
    settle: version2 === "v110" || version2 === "v112",
    continuity: version2 === "v111" || version2 === "v112"
  };
}

// review:/reviews/torafugu-nabe-set/20261217-nabe-desk-b-113-115/variants.mjs
function variant7(version2) {
  return { ...variant6("v112"), rest: version2 === "v113" || version2 === "v115", angle: version2 === "v114" || version2 === "v115" };
}

// review:/reviews/torafugu-nabe-set/20261217-nabe-desk-b-116-118/variants.mjs
function variant8(version2) {
  return { ...variant7("v115"), swing: version2 === "v116" || version2 === "v118", framing: version2 === "v117" || version2 === "v118" };
}

// review:/reviews/torafugu-nabe-set/20261218-nabe-desk-b-119-121/variants.mjs
function variant9(version2) {
  return { ...variant8("v118"), lateWood: version2 === "v119" || version2 === "v121", restLight: version2 === "v120" || version2 === "v121" };
}

// review:/reviews/torafugu-nabe-set/20261218-nabe-desk-b-122-124/variants.mjs
function variant10(version2) {
  return { ...variant9("v120"), orbitWood: version2 === "v122" || version2 === "v124", nativeReturn: version2 === "v123" || version2 === "v124" };
}

// review:/reviews/torafugu-nabe-set/20261209-nabe-desk-b-082-084/short-sweep.mjs
var dot5 = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);
var inv2 = (q2) => [-q2[0], -q2[1], -q2[2], q2[3]];
var median7 = (v) => v.slice().sort((a, b) => a - b)[v.length >> 1];
function observedStep(prev, frame, q2, k) {
  const sides = [[], []], vertical = [];
  for (const f of prev.features) {
    const x2 = 4 * f.x + 1, y2 = 4 * f.y + 1;
    const r = rotate2(inv2(q2), rotate2(prev.q, [(x2 - k.cx) / k.fx, (k.cy - y2) / k.fy, -1]));
    if (r[2] > -0.5) continue;
    const dx = (k.cx - k.fx * r[0] / r[2] - x2) / 4, dy = (k.cy + k.fy * r[1] / r[2] - y2) / 4;
    const hit = match(f, frame, Math.round(dx), Math.round(dy));
    if (!hit) continue;
    sides[x2 < k.cx ? 0 : 1].push(4 * (hit.dx - dx));
    vertical.push(4 * (hit.dy - dy));
  }
  if (sides.some((a) => a.length < 2)) return null;
  const [left, right] = sides.map(median7);
  if (Math.abs(left - right) > 2.4 + 0.38 * Math.abs(left + right) || Math.abs(median7(vertical)) > 1.6 + 0.29 * Math.abs(left + right)) return null;
  return { left, right };
}
function imageAgreement(rows2) {
  const axis3 = rotate2(rows2[0].q, [1, 0, 0]);
  let energy2 = 0, verticalEnergy = 0;
  const sides = [{ pv: 0, vv: 0 }, { pv: 0, vv: 0 }];
  for (let i = 1; i < rows2.length; i++) {
    const row = rows2[i], prev = rows2[i - 1], step3 = row.step;
    const d = row.p.map((x3, k) => x3 - prev.p[k]), x2 = dot5(d, axis3);
    energy2 += x2 * x2;
    verticalEnergy += Math.max(0, dot5(d, d) - x2 * x2);
    if (!step3) continue;
    for (const [j, field] of ["left", "right"].entries()) {
      const v = -step3[field];
      sides[j].pv += x2 * v;
      sides[j].vv += v * v;
    }
  }
  const good = rows2.slice(1).filter((r) => r.step);
  if (good.length < (rows2.length - 1) * 0.72 || energy2 <= 0 || verticalEnergy > energy2 * 0.16) return false;
  return sides.every((s) => s.vv > 6 && s.pv > 0 && s.pv * s.pv / (s.vv * energy2) > 0.68);
}
var ShortSweep = class {
  constructor(log, began) {
    this.log = log;
    this.began = began;
    this.imu = [];
    this.reset();
  }
  reset() {
    this.rows = [];
    this.prev = null;
    this.candidate = null;
    this.started = null;
    this.lastFit = -Infinity;
    this.imu = [];
  }
  acceleration(time, a) {
    const last = this.imu.at(-1);
    if (last && time <= last.time) return;
    this.imu.push({ time, a });
    while (this.imu.length && time - this.imu[0].time > 2200) this.imu.shift();
  }
  reject(reason) {
    const out = this.log.reasons;
    out[reason] = (out[reason] || 0) + 1;
    return null;
  }
  frame(image, k, time, p, q2) {
    if (this.prev && time <= this.prev.time) return;
    if (this.prev && time - this.prev.time > 105) this.reset();
    this.started ??= time;
    if (time - this.started > 4300) return;
    if (this.prev && time - this.prev.time < 23) return;
    const frame = sampleImage(image), step3 = this.prev ? observedStep(this.prev, frame, q2, k) : null;
    this.prev = { q: q2, time, features: features(frame, true) };
    this.rows.push({ time, p, q: q2, step: step3 });
    while (this.rows.length && time - this.rows[0].time > 1300) this.rows.shift();
    if (step3) this.log.supportedIntervals++;
  }
  estimate(now) {
    if (now - this.lastFit < 52 || this.rows.length < 10 || this.imu.length < 12) return null;
    this.lastFit = now;
    const end = this.imu.at(-1).time - 32;
    const usable = this.rows.filter((r) => r.time <= end && r.time >= this.imu[0].time + 32);
    const last = usable.at(-1);
    if (!last || now - last.time > 145) return this.reject("exposure-or-sensor-gap");
    let reason = "short-window";
    for (const ms2 of [520, 720, 940, 1120]) {
      const r = usable.filter((x2) => last.time - x2.time <= ms2);
      if (r.length < 10 || last.time - r[0].time < 365) continue;
      if (!imageAgreement(r)) {
        reason = "image-and-map";
        continue;
      }
      const right = rotate2(r[0].q, [1, 0, 0]), speeds = this.imu.filter((v) => v.time >= r[0].time && v.time <= last.time).map((v) => dot5(rotate2(r[0].q, v.a), right));
      if (!speeds.some((v) => v > 0.22) || !speeds.some((v) => v < -0.22)) {
        reason = "need-acceleration-and-braking";
        continue;
      }
      const options = [];
      for (const lag of [-32, -16, 0, 16, 32]) {
        const x2 = trajectory3(r, this.imu, lag);
        if (!x2) continue;
        const f = fit5(x2, 0, x2.length);
        if (!(f?.s > 1e-4 && f.s < 8 && f.quality > 0.977 && f.signal > 145e-5 && f.freeSignal > 42e-5 && f.freeQuality > 0.92 && Math.abs(f.free / f.s - 1) < 0.055 && Math.hypot(...f.bias) < 0.5)) continue;
        const edge = Math.max(2, Math.round(x2.length * 0.17));
        if ([fit5(x2, edge, x2.length), fit5(x2, 0, x2.length - edge)].some((g) => !g || Math.abs(g.s / f.s - 1) > 0.048)) continue;
        options.push({ lag, f });
      }
      if (!options.length) {
        reason = "scale-or-bias-disagreement";
        continue;
      }
      const best = options.reduce((a, b) => a.f.quality > b.f.quality ? a : b);
      if (options.some((o) => o.f.quality >= best.f.quality - 3e-3 && Math.abs(o.f.s / best.f.s - 1) > 0.04)) {
        reason = "ambiguous-time-offset";
        continue;
      }
      const gain = best.f.s, c = this.candidate, span2 = Math.round(last.time - r[0].time);
      const evidence = { ms: Math.round(now - this.began), gain, spanMs: span2, lagMs: best.lag, quality: best.f.quality, frames: r.length };
      this.log.numeric++;
      this.log.firstNumericMs ??= evidence.ms;
      if (this.log.candidates.length < 32) this.log.candidates.push(evidence);
      if (!c || last.time - c.end > 260 || Math.abs(gain / c.gain - 1) > 0.038) {
        this.candidate = { end: last.time, gain };
        return this.reject("confirm-next-exposure");
      }
      if (last.time - c.end < 60) return null;
      this.log.accepted = evidence;
      return { method: "short-horizontal-image-imu", metersPerMapUnit: (gain + c.gain) / 2, durationsMs: [span2] };
    }
    return this.reject(reason);
  }
};

// review:/reviews/torafugu-nabe-set/20261121-brush-alva-blippar-v007/table.mjs
var vec5 = (x2, y2, z2) => new pc.Vec3(x2, y2, z2);
function intersectTable(center, up, camera) {
  const eye = camera.getPosition(), forward = camera.forward;
  const incidence = -up.dot(forward);
  if (incidence < 0.18) return null;
  const depth = eye.clone().sub(center).dot(up) / incidence;
  if (!Number.isFinite(depth) || depth <= 0 || center.distance(eye.clone().add(forward.clone().mulScalar(depth))) > depth * 0.4) return null;
  return { point: eye.clone().add(forward.clone().mulScalar(depth)), up, depth };
}
function measuredUp(beta, gamma, screenAngle, rotation2) {
  const rad2 = Math.PI / 180, b = beta * rad2, g = gamma * rad2, s = screenAngle * rad2;
  const x2 = -Math.cos(b) * Math.sin(g), y2 = Math.sin(b);
  return rotation2.transformVector(vec5(x2 * Math.cos(s) - y2 * Math.sin(s), x2 * Math.sin(s) + y2 * Math.cos(s), Math.cos(b) * Math.cos(g))).normalize();
}
var WorldVertical = class {
  reset() {
    this.last = null;
    this.up = null;
    this.sampleTime = -Infinity;
  }
  constructor() {
    this.reset();
  }
  read(sample5, screenAngle, camera, now) {
    if (!sample5 || now - sample5.time > 250) return now - this.sampleTime < 650 ? this.up : null;
    if (sample5.time === this.sampleTime) return this.up;
    const up = measuredUp(sample5.beta, sample5.gamma, screenAngle, camera.getRotation());
    const agrees2 = this.last && sample5.time - this.sampleTime < 450 && this.last.dot(up) > 0.978;
    this.up = agrees2 ? this.last.clone().add(up).normalize() : null;
    this.last = up;
    this.sampleTime = sample5.time;
    return this.up;
  }
};
var DeskCandidates = class {
  reset() {
    this.previous = null;
    this.hit = null;
    this.seen = -Infinity;
  }
  constructor() {
    this.reset();
  }
  offer(candidate3, vertical, now) {
    if (!candidate3) {
      if (now - this.seen > 1100) this.reset();
      return this.hit;
    }
    const previous3 = now - this.seen <= 320 ? this.previous : null;
    const agrees2 = previous3 && candidate3.up.dot(previous3.up) > 0.97 && candidate3.point.distance(previous3.point) < 0.12 * candidate3.depth;
    const quick = !previous3 && vertical && candidate3.wellSupported;
    this.hit = agrees2 || quick ? { ...candidate3, up: vertical || candidate3.up.clone().add(previous3.up).normalize() } : null;
    this.previous = candidate3;
    this.seen = now;
    return this.hit;
  }
  current(vertical, now) {
    if (now - this.seen > 1100 || vertical && this.hit && this.hit.up.dot(vertical) < 0.97) this.reset();
    return this.hit;
  }
};
function plateScale(heightInMapUnits, cameraHeightMeters) {
  const sourceRimMeters2 = 0.250592466102044, actualRimMeters = 0.25;
  return heightInMapUnits / cameraHeightMeters * (actualRimMeters / sourceRimMeters2);
}
function luminance(pixels, width, x2, y2) {
  const i = 4 * (y2 * width + x2);
  return (pixels[i] + 2 * pixels[i + 1] + pixels[i + 2]) * 0.25;
}
var offsets3 = [-4, -2, 0, 2, 4];
function patch(pixels, width, x2, y2) {
  const samples2 = [];
  for (const j of offsets3) for (const i of offsets3) samples2.push(luminance(pixels, width, x2 + i, y2 + j));
  const mean = samples2.reduce((sum, value) => sum + value, 0) / samples2.length;
  for (let i = 0; i < samples2.length; i++) samples2[i] -= mean;
  return samples2;
}
function reference(image, camera, k) {
  const { width: w, height: h, data } = image, points3 = [];
  for (let iy = -2; iy <= 2; iy++) for (let ix = -2; ix <= 2; ix++) {
    let best = null, bestEnergy = 0;
    for (const j of [-5, 0, 5]) for (const i of [-5, 0, 5]) {
      const x2 = Math.round(w * (0.5 + 0.082 * ix)) + i, y2 = Math.round(h * (0.5 + 0.077 * iy)) + j;
      if (x2 < 5 || y2 < 5 || x2 >= w - 5 || y2 >= h - 5) continue;
      const samples2 = patch(data, w, x2, y2), energy2 = samples2.reduce((sum, v) => sum + v * v, 0);
      if (energy2 > bestEnergy) {
        bestEnergy = energy2;
        best = { ray: vec5((x2 - k.cx) / k.fx, (k.cy - y2) / k.fy, -1), samples: samples2, energy: energy2 };
      }
    }
    if (bestEnergy > 25 * 16) points3.push(best);
  }
  return { world: camera.getWorldTransform().clone(), points: points3 };
}
function correlation2(data, w, x2, y2, ref) {
  let sum = 0, sq = 0, dot12 = 0, n = 0;
  for (const dy of offsets3) for (const dx of offsets3) {
    const v = luminance(data, w, x2 + dx, y2 + dy);
    sum += v;
    sq += v * v;
    dot12 += v * ref.samples[n++];
  }
  const norm5 = sq - sum * sum / n;
  return norm5 > 100 ? dot12 / Math.sqrt(norm5 * ref.energy) : 0;
}
function match5(ref, image, relative, t, k) {
  const r = relative.transformVector(ref.ray), { width: w, height: h, data } = image;
  const samples2 = [];
  let best = null, lastX = -1, lastY = -1;
  for (let i = 1; i <= 80; i++) {
    const u = i / k.fx, denom = -r.z - t.z * u;
    if (denom <= 0) continue;
    const x2 = Math.round(k.cx + k.fx * (r.x + t.x * u) / denom), y2 = Math.round(k.cy - k.fy * (r.y + t.y * u) / denom);
    if (x2 < 5 || x2 >= w - 5 || y2 < 5 || y2 >= h - 5 || x2 === lastX && y2 === lastY) continue;
    lastX = x2;
    lastY = y2;
    const s = { x: x2, y: y2, u, score: correlation2(data, w, x2, y2, ref) };
    samples2.push(s);
    if (!best || s.score > best.score) best = s;
  }
  if (!best || best.score < 0.82 || best.u * k.fx < 3 || best === samples2.at(-1)) return null;
  if (samples2.some((s) => Math.hypot(s.x - best.x, s.y - best.y) > 2.5 && s.score > best.score - 0.065)) return null;
  return { x: ref.ray.x, y: ref.ray.y, u: best.u };
}
function fitPlane(matches, fx) {
  let best = null;
  for (let i = 0; i < matches.length; i++) for (let j = i + 1; j < matches.length; j++) for (let l = j + 1; l < matches.length; l++) {
    const p = matches[i], q2 = matches[j], r = matches[l], dx = q2.x - p.x, dy = q2.y - p.y, ex = r.x - p.x, ey = r.y - p.y;
    const det = dx * ey - dy * ex;
    if (Math.abs(det) < 3e-3) continue;
    const a = ((q2.u - p.u) * ey - (r.u - p.u) * dy) / det, b = (dx * (r.u - p.u) - ex * (q2.u - p.u)) / det, c = p.u - a * p.x - b * p.y;
    if (c <= 0) continue;
    const inliers = matches.filter((v) => Math.abs(a * v.x + b * v.y + c - v.u) < 1.55 / fx);
    if (inliers.length < 6 || inliers.length < matches.length * 0.55) continue;
    if (!["x", "y"].every((axis3) => inliers.some((v) => v[axis3] < -0.025) && inliers.some((v) => v[axis3] > 0.025))) continue;
    const loss = inliers.reduce((s, v) => s + Math.abs(a * v.x + b * v.y + c - v.u), 0);
    if (!best || inliers.length > best.count || inliers.length === best.count && loss < best.loss) best = { a, b, c, count: inliers.length, loss };
  }
  return best;
}
function patchTable(ref, image, camera, k, vertical) {
  const relative = new pc.Mat4().mul2(camera.getWorldTransform().clone().invert(), ref.world);
  const delta4 = relative.getTranslation(), baseline = delta4.length();
  if (baseline < 1e-6 || Math.hypot(delta4.x, delta4.y) < 0.45 * baseline) return null;
  const t = delta4.mulScalar(1 / baseline);
  const matches = ref.points.map((pt) => match5(pt, image, relative, t, k)).filter(Boolean);
  if (vertical) {
    const up2 = ref.world.clone().invert().transformVector(vertical);
    const votes = matches.map((p) => ({ p, f: up2.z - up2.x * p.x - up2.y * p.y })).filter((v) => v.f > 0.16);
    if (votes.length >= 4) {
      const slopes = votes.map((v) => v.p.u / v.f).sort((a, b) => a - b), scale = slopes[Math.floor(slopes.length / 2)];
      const good = votes.filter((v) => Math.abs(v.p.u - scale * v.f) * k.fx < 1.3);
      if (up2.z > 0.18 && good.length >= 4 && good.length >= votes.length * 0.7 && scale * up2.z * k.fx >= 4 && ["x", "y"].every((axis3) => good.some((v) => v.p[axis3] < -0.02) && good.some((v) => v.p[axis3] > 0.02))) {
        const center2 = ref.world.transformPoint(vec5(0, 0, -baseline / (scale * up2.z)));
        const hit2 = intersectTable(center2, vertical, camera);
        if (hit2) {
          hit2.wellSupported = true;
          return hit2;
        }
      }
    }
  }
  const plane = fitPlane(matches, k.fx);
  if (!plane) return null;
  const up = ref.world.transformVector(vec5(-plane.a, -plane.b, plane.c)).normalize();
  if (vertical && up.dot(vertical) < 0.84) return null;
  const center = ref.world.transformPoint(vec5(0, 0, -baseline / plane.c));
  const hit = intersectTable(center, vertical || up, camera);
  if (hit) hit.wellSupported = plane.count >= 10 && plane.c * k.fx >= 8 && plane.loss * k.fx / plane.count < 0.8;
  return hit;
}
function sdkTable(raw, camera, vertical) {
  if (raw?.length !== 16 || !raw.every(Number.isFinite)) return null;
  const center = vec5(raw[12], -raw[13], -raw[14]);
  const normal = vec5(raw[0], -raw[1], -raw[2]).normalize();
  if (camera.getPosition().clone().sub(center).dot(normal) < 0) normal.mulScalar(-1);
  const placeholder = Math.abs(raw[0] - 1) < 1e-6 && Math.abs(raw[5] - 1) < 1e-6 && Math.abs(raw[10] - 1) < 1e-6;
  if (!vertical && placeholder) return null;
  if (vertical && !placeholder && normal.dot(vertical) < 0.8) return null;
  return intersectTable(center, vertical || normal, camera);
}

// review:/reviews/torafugu-nabe-set/20261124-brush-alva-placement-v022/placement.mjs
var holdMs = 5e3;
function rememberPlane(hit, camera, meters, reference2, now) {
  const eye = camera.getPosition().clone(), world3 = camera.getWorldTransform();
  const offset3 = hit.point.clone().sub(eye).dot(hit.up);
  const patches = [];
  for (const group of reference2.groups) {
    const taps2 = [];
    for (const [x2, y2, value] of group.taps) {
      const ray3 = world3.transformVector(new pc.Vec3(x2, y2, -1));
      const distance2 = offset3 / hit.up.dot(ray3);
      if (!(distance2 > 0 && Number.isFinite(distance2))) break;
      taps2.push({ point: ray3.mulScalar(distance2).add(eye), value });
    }
    if (taps2.length === group.taps.length) patches.push({ x: group.x, y: group.y, taps: taps2, energy: group.e });
  }
  if (patches.length < 5) return null;
  return {
    point: hit.point.clone(),
    up: hit.up.clone(),
    eye,
    forward: camera.forward.clone(),
    meters,
    patches,
    observed: now,
    matched: now
  };
}
function retainedContact(saved2, camera, meters, now) {
  if (!saved2 || meters !== saved2.meters || now - saved2.observed > holdMs || now - saved2.matched > 220) return null;
  if (camera.getPosition().distance(saved2.eye) * meters > 0.05 || camera.forward.dot(saved2.forward) < 0.989) return null;
  const hit = intersectTable(saved2.point, saved2.up, camera);
  if (!hit || hit.point.distance(saved2.point) * meters > 0.025) return null;
  return hit;
}
function intensity(image, x2, y2) {
  const i = Math.floor(x2), j = Math.floor(y2);
  if (i < 0 || j < 0 || i + 1 >= image.width || j + 1 >= image.height) return NaN;
  const u = x2 - i, v = y2 - j, p = j * image.width + i, w = image.width, g = image.gray;
  return (1 - v) * ((1 - u) * g[p] + u * g[p + 1]) + v * ((1 - u) * g[p + w] + u * g[p + w + 1]);
}
function sameTexture(saved2, image, k, camera) {
  const view = camera.getWorldTransform().clone().invert(), pixel3 = new pc.Vec3();
  let count = 0;
  const quadrants = /* @__PURE__ */ new Set();
  for (const patch2 of saved2.patches) {
    let sum = 0, squared = 0, dot12 = 0;
    for (const tap of patch2.taps) {
      view.transformPoint(tap.point, pixel3);
      if (pixel3.z >= 0) {
        squared = NaN;
        break;
      }
      const value = intensity(image, k.cx - k.fx * pixel3.x / pixel3.z, k.cy + k.fy * pixel3.y / pixel3.z);
      sum += value;
      squared += value * value;
      dot12 += value * tap.value;
    }
    const variance = squared - sum * sum / patch2.taps.length;
    if (variance > 100 && dot12 / Math.sqrt(variance * patch2.energy) > 0.72) {
      count++;
      if (patch2.x && patch2.y) quadrants.add((patch2.x > 0 ? 1 : 0) + (patch2.y > 0 ? 2 : 0));
    }
  }
  return count >= Math.max(5, saved2.patches.length * 0.5) && quadrants.size >= 2;
}

// review:/reviews/torafugu-nabe-set/20261126-brush-alva-grain-tracks-v041/grain-tracks.mjs
function intensity2(image, x2, y2) {
  const i = Math.floor(x2), j = Math.floor(y2);
  if (i < 0 || j < 0 || i + 1 >= image.width || j + 1 >= image.height) return NaN;
  const u = x2 - i, v = y2 - j, index = j * image.width + i, g = image.gray;
  return (1 - v) * ((1 - u) * g[index] + u * g[index + 1]) + v * ((1 - u) * g[index + image.width] + u * g[index + image.width + 1]);
}
function correlation3(image, pixels, dx, dy, energy2) {
  let sum = 0, squared = 0, dot12 = 0;
  for (const [x2, y2, weight] of pixels) {
    const value = intensity2(image, x2 + dx, y2 + dy);
    sum += value;
    squared += value * value;
    dot12 += value * weight;
  }
  const variance = squared - sum * sum / pixels.length;
  return variance > 100 ? dot12 / Math.sqrt(variance * energy2) : -1;
}
function projectPatch(patch2, view, k, image) {
  const ray3 = new pc.Vec3(), pixels = [];
  for (const { point, value } of patch2.taps) {
    view.transformPoint(point, ray3);
    if (ray3.z >= 0) return null;
    pixels.push([k.cx - k.fx * ray3.x / ray3.z, k.cy + k.fy * ray3.y / ray3.z, value]);
  }
  const [u, v] = pixels[4], x2 = Math.round((u / image.width - 0.5) / 0.075), y2 = Math.round((v / image.height - 0.5) / 0.065);
  if (Math.abs(x2) > 2 || Math.abs(y2) > 2) return null;
  const score = correlation3(image, pixels, 0, 0, patch2.energy);
  if (score < 0.76) return null;
  for (const [dx, dy] of [[-4, 0], [4, 0], [0, 4], [0, -4]]) {
    if (correlation3(image, pixels, dx, dy, patch2.energy) > score - 0.06) return null;
  }
  const taps2 = pixels.map(([u2, v2, w]) => [(u2 - k.cx) / k.fx, (k.cy - v2) / k.fy, w]);
  return { x: x2, y: y2, e: patch2.energy, taps: taps2, score };
}
var cell = (g) => (g.y + 2) * 5 + g.x + 2;
var GrainTracks = class _GrainTracks {
  constructor(mode2, stats) {
    this.mode = mode2;
    this.stats = stats;
    this.tracks = [];
    this.lastCheck = -Infinity;
  }
  fork() {
    const copy = new _GrainTracks(this.mode, null);
    copy.tracks = this.tracks.slice();
    copy.lastCheck = this.lastCheck;
    return copy;
  }
  clear() {
    if (this.stats && !this.stats.finished) this.stats.tested += this.tracks.length;
    this.tracks = [];
    this.lastCheck = -Infinity;
  }
  update(fresh, image, k, camera, up, now) {
    const previous3 = this.tracks, view = camera.getWorldTransform().clone().invert();
    const cells = /* @__PURE__ */ new Map();
    for (const track of previous3) {
      if (!up || up.dot(track.up) < 0.985 || now - this.lastCheck > 750 || now - track.born > 2e3) continue;
      const group = projectPatch(track.patch, view, k, image);
      if (!group) continue;
      const key3 = cell(group), old = cells.get(key3);
      if (!old || group.score > old.group.score) cells.set(key3, { group, track });
    }
    const s = this.stats;
    if (s && !s.finished) {
      s.tested += previous3.length;
      s.matched += cells.size;
      if (previous3.length) s.comparisons++;
    }
    this.lastCheck = now;
    if (this.mode === "standard") {
      this.tracks = [];
      return fresh;
    }
    this.tracks = Array.from(cells.values(), (entry) => ({ ...entry.track, cell: cell(entry.group) }));
    if (!cells.size) return fresh;
    const groups = Array.from(cells.values(), (entry) => entry.group);
    for (const g of fresh.groups) if (!cells.has(cell(g))) groups.push(g);
    return { ...fresh, groups };
  }
  // Only introduce new world points after the existing independent multi-view checks.
  seed(hit, camera, fresh, now) {
    this.tracks = this.tracks.filter((t) => {
      const delta4 = t.patch.taps[4].point.clone().sub(hit.point);
      return t.up.dot(hit.up) > 0.985 && Math.abs(delta4.dot(hit.up)) < 0.015 * hit.depth;
    });
    const occupied = new Set(this.tracks.map((t) => t.cell));
    const groups = fresh.groups.filter((g) => !occupied.has(cell(g)));
    if (!groups.length) return;
    const saved2 = rememberPlane(hit, camera, null, fresh, now);
    if (!saved2) return;
    for (const patch2 of saved2.patches) {
      const key3 = cell(patch2);
      if (!occupied.has(key3)) this.tracks.push({ patch: patch2, cell: key3, born: now, up: saved2.up });
    }
  }
};
function newGrainStats(mode2) {
  return {
    mode: mode2,
    tested: 0,
    matched: 0,
    comparisons: 0,
    retentionPercent: null,
    firstSurfaceMs: null,
    lastSurfaceMs: null,
    lostMs: null,
    finished: false
  };
}
function noteSurface(s, ms2) {
  if (!s || s.finished) return;
  if (s.firstSurfaceMs === null) {
    s.firstSurfaceMs = ms2;
    s.lostMs = 0;
  } else s.lostMs += Math.max(0, ms2 - s.lastSurfaceMs - 220);
  s.lastSurfaceMs = ms2;
}
function finishGrain(s, ms2) {
  if (!s || s.finished) return;
  if (s.lastSurfaceMs !== null) s.lostMs += Math.max(0, ms2 - s.lastSurfaceMs - 220);
  if (s.tested) s.retentionPercent = Math.round(1e3 * s.matched / s.tested) / 10;
  s.endMs = ms2;
  s.finished = true;
}

// review:/reviews/torafugu-nabe-set/20261126-brush-alva-grain-scale-v042/spread.mjs
function coversTable(tracks) {
  if (tracks.length < 5) return false;
  const quadrants = /* @__PURE__ */ new Set();
  for (const { cell: cell2 } of tracks) {
    const x2 = cell2 % 5 - 2;
    const y2 = Math.floor(cell2 / 5) - 2;
    if (x2 && y2) quadrants.add((x2 > 0 ? 1 : 0) + (y2 > 0 ? 2 : 0));
  }
  return quadrants.size >= 3;
}
var SpreadTracks = class _SpreadTracks extends GrainTracks {
  fork() {
    const copy = new _SpreadTracks(this.mode, null);
    copy.tracks = this.tracks.slice();
    copy.lastCheck = this.lastCheck;
    return copy;
  }
  update(fresh, image, k, camera, up, now) {
    const candidate3 = super.update(fresh, image, k, camera, up, now);
    if (candidate3 === fresh) return fresh;
    if (coversTable(this.tracks)) {
      if (this.stats && !this.stats.finished) this.stats.spreadAccepted++;
      return candidate3;
    }
    if (this.stats && !this.stats.finished) this.stats.spreadFallback++;
    this.tracks = [];
    return fresh;
  }
};

// review:/reviews/torafugu-nabe-set/20261129-brush-alva-preview-v057/tracker-runtime.mjs
var runtimePromise;
var arenas = /* @__PURE__ */ new WeakMap();
var maxTrackingSide = 640;
function trackingRuntime(createRuntime) {
  if (!runtimePromise) {
    runtimePromise = createRuntime().catch((error2) => {
      runtimePromise = void 0;
      throw error2;
    });
  }
  return runtimePromise;
}
function acquireTracker(AlvaAR, module, width, height) {
  if (!Number.isInteger(width) || !Number.isInteger(height) || width < 1 || height < 1 || width > maxTrackingSide || height > maxTrackingSide) throw Error("追跡画像の寸法が対応範囲外です。");
  let arena = arenas.get(module);
  if (!arena) {
    const buffers = new AlvaAR({ module }, maxTrackingSide, maxTrackingSide, 45);
    buffers.system.delete();
    buffers.system = null;
    arena = { buffers, active: null };
    arenas.set(module, arena);
  }
  if (arena.active) throw Error("前回の追跡処理がまだ終了していません。");
  const tracker = Object.create(arena.buffers);
  const k = tracker.getCameraIntrinsics(width, height, 45);
  tracker.intrinsics = k;
  tracker.system = new module.System();
  try {
    tracker.system.configure(k.width, k.height, k.fx, k.fy, k.cx, k.cy, k.k1, k.k2, k.p1, k.p2);
  } catch (error2) {
    tracker.system.delete();
    throw error2;
  }
  arena.active = tracker;
  return tracker;
}
function releaseTracker(tracker) {
  const arena = arenas.get(tracker.wasm.module);
  if (arena?.active !== tracker) return;
  tracker.system.delete();
  tracker.system = null;
  arena.active = null;
}

// review:/reviews/torafugu-nabe-set/20261121-brush-alva-stable-v010/surface.mjs
var sample3 = (img, x2, y2) => {
  if (x2 < 0 || y2 < 0 || x2 >= img.width - 1 || y2 >= img.height - 1) return NaN;
  const i = Math.floor(x2), j = Math.floor(y2), u = x2 - i, v = y2 - j, k = j * img.width + i, w = img.width, p = img.gray;
  return (1 - v) * ((1 - u) * p[k] + u * p[k + 1]) + v * ((1 - u) * p[k + w] + u * p[k + w + 1]);
};
function grayscale(image) {
  const gray = new Uint8Array(image.width * image.height);
  for (let i = 0; i < gray.length; i++) gray[i] = image.data[4 * i] + 2 * image.data[4 * i + 1] + image.data[4 * i + 2] >> 2;
  return { width: image.width, height: image.height, gray };
}
var offsets4 = [[-3, -3], [0, -3], [3, -3], [-3, 0], [0, 0], [3, 0], [-3, 3], [0, 3], [3, 3]];
function makeReference(img, k, camera) {
  const groups = [];
  for (let y2 = -2; y2 <= 2; y2++) for (let x2 = -2; x2 <= 2; x2++) {
    let best = null, strength = 0;
    for (const dy of [-6, 0, 6]) for (const dx of [-6, 0, 6]) {
      const u = Math.round(img.width * (0.5 + x2 * 0.075)) + dx, v = Math.round(img.height * (0.5 + y2 * 0.065)) + dy;
      const taps2 = offsets4.map(([ox, oy]) => [(u + ox - k.cx) / k.fx, (k.cy - v - oy) / k.fy, sample3(img, u + ox, v + oy)]);
      const avg = taps2.reduce((n, t) => n + t[2], 0) / 9;
      taps2.forEach((t) => t[2] -= avg);
      const e = taps2.reduce((n, t) => n + t[2] * t[2], 0);
      if (e > strength) {
        strength = e;
        best = { taps: taps2, e, x: x2, y: y2 };
      }
    }
    if (strength > 9 * 10 ** 2) groups.push(best);
  }
  return { world: camera.getWorldTransform().clone(), groups };
}
function locateSurface(ref, img, k, camera, vertical, meters) {
  const view = camera.getWorldTransform().clone().invert(), rel = view.clone().mul(ref.world).data;
  const n = view.transformVector(vertical), t = [rel[12], rel[13], rel[14]], lateral = Math.hypot(t[0], t[1]);
  if (n.z < 0.18 || lateral < 1e-7 || ref.groups.length < 8) return null;
  const baselinePixels = k.fx * lateral;
  const dotOrigin = n.x * t[0] + n.y * t[1] + n.z * t[2];
  const groups = ref.groups.map((g) => ({ ...g, taps: g.taps.map(([x2, y2, value]) => {
    const rx = rel[0] * x2 + rel[4] * y2 - rel[8], ry = rel[1] * x2 + rel[5] * y2 - rel[9], rz = rel[2] * x2 + rel[6] * y2 - rel[10];
    return { rx, ry, rz, inv: 1 / (n.x * rx + n.y * ry + n.z * rz), value };
  }) }));
  const score = (disparity) => {
    const depth2 = baselinePixels / disparity, d = -depth2 * n.z - dotOrigin, good = [];
    for (const group of groups) {
      let sum = 0, sq = 0, xy = 0;
      for (const tap of group.taps) {
        const f = d * tap.inv, z2 = -(t[2] + f * tap.rz);
        if (f <= 0 || z2 <= 0) {
          sq = NaN;
          break;
        }
        const g = sample3(img, k.cx + k.fx * (t[0] + f * tap.rx) / z2, k.cy - k.fy * (t[1] + f * tap.ry) / z2);
        sum += g;
        sq += g * g;
        xy += g * tap.value;
      }
      const corr = xy / Math.sqrt((sq - sum * sum / 9) * group.e);
      if (corr > 0.72) good.push({ group, corr });
    }
    if (good.length < 7 || good.length < groups.length * 0.5 || !["x", "y"].every((axis3) => good.some((v) => v.group[axis3] > 0) && good.some((v) => v.group[axis3] < 0))) return 0;
    return good.reduce((s, v) => s + v.corr, 0) / groups.length;
  };
  const lo = meters ? Math.max(5, baselinePixels * meters / 1.6) : 5;
  const hi = meters ? Math.min(110, baselinePixels * meters / 0.18) : 85;
  if (hi - lo < 3) return null;
  const step3 = 1, scores = [];
  for (let u = lo; u <= hi; u += step3) scores.push({ u, value: score(u) });
  const best = scores.reduce((a, b) => a.value > b.value ? a : b);
  if (best.value < 0.48 || best.u === scores[0].u || best.u === scores.at(-1).u || scores.some((s) => Math.abs(s.u - best.u) > 3 && s.value > best.value - 0.1)) return null;
  let peak = best;
  for (const d of [-0.5, 0.5]) {
    const u = best.u + d * step3, value = score(u);
    if (value > peak.value) peak = { u, value };
  }
  const depth = baselinePixels / peak.u, point = camera.getPosition().clone().add(camera.forward.clone().mulScalar(depth));
  return { point, depth, up: vertical.clone() };
}

// review:/reviews/torafugu-nabe-set/20261125-brush-alva-scale-contact-v034/contact.mjs
function storeUnscaled(hit, camera, ref, now) {
  const saved2 = rememberPlane(hit, camera, null, ref, now);
  return saved2 ? { saved: saved2, ref } : null;
}
function verifyContact(seed3, candidate3, gray, k, camera, vertical, meters, now) {
  const saved2 = seed3.saved;
  if (now - saved2.observed > 1400) return { reason: "expired", discard: true };
  if (!(meters > 0) || !vertical) return { reason: "waiting-metric-or-up" };
  if (vertical.dot(saved2.up) < 0.985) return { reason: "changed-normal", discard: true };
  const metricPlane = { ...saved2, meters, matched: now, source: "pre-scale" };
  const contact = retainedContact(metricPlane, camera, meters, now);
  if (!contact || contact.depth * meters < 0.18 || contact.depth * meters > 1.6) return { reason: "viewpoint" };
  const conflicts = (hit) => hit.up.dot(saved2.up) < 0.985 || Math.abs(hit.point.clone().sub(saved2.point).dot(saved2.up)) * meters > 0.015;
  if (candidate3 && conflicts(candidate3)) return { reason: "changed-height", discard: true };
  const measured = candidate3?.visual ? candidate3 : locateSurface(seed3.ref, gray, k, camera, vertical, meters);
  if (!measured) return { reason: "waiting-height" };
  if (conflicts(measured)) return { reason: "changed-height", discard: true };
  if (!sameTexture(saved2, gray, k, camera)) return { reason: "changed-texture", discard: true };
  return { reason: "confirmed", plane: metricPlane };
}

// review:/reviews/torafugu-nabe-set/20261128-brush-alva-speed-v043/surface-speed.mjs
function rememberSurfaceSeed(seed3, previous3) {
  if (!previous3 || previous3.segment !== seed3.segment) return seed3;
  const recent = [previous3, ...previous3.earlier || []];
  seed3.earlier = recent.filter((other) => seed3.saved.observed - other.saved.observed <= 1400 && seed3.saved.up.dot(other.saved.up) >= 0.985).slice(0, 8).map(({ saved: saved2, ref, segment }) => ({ saved: saved2, ref, segment }));
  return seed3;
}
function verifySurfaceHistory(seed3, candidate3, image, k, camera, vertical, meters, now) {
  const current2 = verifyContact(seed3, candidate3, image, k, camera, vertical, meters, now);
  if (current2.reason !== "viewpoint" && current2.reason !== "waiting-height") return current2;
  let best = null, bestDistance = Infinity;
  for (const earlier of seed3.earlier || []) {
    const saved2 = earlier.saved;
    if (earlier.segment !== seed3.segment || now - saved2.observed > 1400 || saved2.up.dot(vertical) < 0.985) continue;
    const separation = seed3.saved.point.clone().sub(saved2.point).dot(saved2.up);
    if (Math.abs(separation) * meters > 0.015) continue;
    const contact = retainedContact({ ...saved2, meters, matched: now }, camera, meters, now);
    if (!contact || contact.depth * meters < 0.18 || contact.depth * meters > 1.6) continue;
    const offset3 = camera.getPosition().clone().sub(saved2.eye);
    let distance2 = offset3.length() * meters;
    if (!candidate3?.visual) {
      const pixels = k.fx * Math.hypot(camera.right.dot(offset3), camera.up.dot(offset3)) / contact.depth;
      if (pixels < 5 || pixels > 110) continue;
      distance2 = Math.abs(pixels - 12);
    }
    if (distance2 < bestDistance) {
      best = earlier;
      bestDistance = distance2;
    }
  }
  if (!best) return current2;
  const alternative = verifyContact(best, candidate3, image, k, camera, vertical, meters, now);
  return alternative.plane ? { ...alternative, usedEarlier: true } : current2;
}

// review:/reviews/torafugu-nabe-set/20261121-brush-alva-metric-v011/trial-model.mjs
var referenceMode = new URLSearchParams(location.search).get("asset") === "reference";
function createScene2(canvas) {
  const scene = createScene(canvas);
  if (referenceMode) {
    scene.load = async () => {
      const { dish } = scene;
      dish.addComponent("render", { type: "cylinder" });
      dish.setLocalScale(0.250592466102044, 8e-3, 0.250592466102044);
      dish.setLocalPosition(0, 4e-3, 0);
      return { rimYawOffsetDegrees: 0 };
    };
  }
  return scene;
}

// review:/reviews/torafugu-nabe-set/20261211-nabe-desk-b-086-088/ar-model.mjs
function createScene3(canvas) {
  const scene = createScene2(canvas);
  if (referenceMode) return scene;
  const controller = new AbortController();
  const signal = controller.signal;
  return { ...scene, async load(onMetadata) {
    const prepared = await takeDelivery2(signal);
    const config = prepared.config;
    onMetadata?.(config);
    const { asset, timing } = await loadDish3(scene.app, signal, prepared);
    if (signal.aborted) return;
    scene.dish.addComponent("gsplat", { asset, unified: false });
    const rotation2 = new pc.Mat4();
    rotation2.data.set(config.rotationColumnMajor);
    scene.dish.setLocalRotation(new pc.Quat().setFromMat4(rotation2));
    scene.dish.setLocalScale(config.scale, config.scale, config.scale);
    scene.dish.setLocalPosition(...config.translation);
    return { ...config, modelDelivery: timing };
  }, dispose() {
    controller.abort();
    scene.dispose();
  } };
}

// review:/reviews/torafugu-nabe-set/20261219-nabe-v124-formats/scene.mjs
function createScene4(canvas) {
  const scene = createScene3(canvas);
  const frames = { count: 0, first: null, last: null, longestGapMs: null };
  scene.app.on("postrender", () => {
    if (!scene.dish.enabled || !scene.dish.gsplat) return;
    const at = performance.now();
    frames.first ??= at;
    if (frames.last !== null) frames.longestGapMs = Math.max(frames.longestGapMs ?? 0, at - frames.last);
    frames.last = at;
    frames.count++;
  });
  return { ...scene, frames, async load(onMetadata) {
    const config = await scene.load(onMetadata);
    if (config) {
      const hash = config.modelDelivery.renderedSha256;
      canvas.dataset.modelHash = hash;
      canvas.dataset.packageHash=config.modelDelivery.verifiedSha256;
      document.dispatchEvent(new CustomEvent("dish-change", { detail: { model: format, hash } }));
    }
    return config;
  } };
}

// review:/reviews/torafugu-nabe-set/20261219-nabe-v124-formats/metrics.mjs
var rounded4 = (n) => Number.isFinite(n) ? Math.round(n * 10) / 10 : null;
function beginMetrics(t) {
  const d = t.log.formatMetrics = initial();
  d.usedJSHeapBytesAtStart = memory();
  t.cleanup.push(attach(t.began, d));
  t.log.asset = spec.label;
  t.log.load = t.log.loadCondition;
  t.log.appTrial.format = format;
  t.log.appTrial.fileSha256 = spec.sha256;
  document.getElementById("format-report").hidden = true;
}
function finishMetrics(t, msg) {
  const d = t.log.formatMetrics, p = t.log.presentation, ev = t.log.events;
  const frames = t.scene?.frames;
  const elapsed2 = frames?.count > 1 ? frames.last - frames.first : 0;
  d.renderedFrames = frames?.count ?? 0;
  d.fps = elapsed2 ? rounded4((frames.count - 1) * 1e3 / elapsed2) : null;
  d.frameSpanMs = rounded4(elapsed2);
  d.longestRenderGapMs = rounded4(frames?.longestGapMs);
  d.usedJSHeapBytesAtEnd = memory();
  d.memoryScope = "performance.memory.usedJSHeapSize only; null if unavailable";
  d.firstDrawMs = rounded4(p.firstDrawMs);
  d.placementEnabledMs = rounded4(p.enabledMs);
  d.assetReadyMs = ev.assetReadyMs ?? null;
  d.firstDrawFromStreamMs = rounded4(p.milestones?.firstDish?.sinceStreamMs);
  d.placementEnabledFromStreamMs = rounded4(p.milestones?.buttonEnabled?.sinceStreamMs);
  d.drawAfterPlacementMs = p.firstDrawMs != null && ev.placedMs != null ? rounded4(p.firstDrawMs - ev.placedMs) : null;
  d.clock = "download, verify, decode are durations; modelReadyMs from model request; assetReadyMs, firstDrawMs and placementEnabledMs from trial start";
  if(format==="d") d.restoreScope="restoreMs includes gzip, inverse shuffle and SH reconstruction. restoreAndVerifyMs adds the original SHA-256 check. decodeIncludingImportMs also includes PLY asset preparation.";
  d.symptomMarks = Object.fromEntries(["gone", "shift", "shake"].map((k) => [k, t.log.visualMarks.filter((x2) => x2.kind === k).length]));
  d.trackingGapCount = t.log.trackingVisibilityGaps?.length ?? 0;
  d.frameScope = "enabled dish renders from first to last, including pauses between renders";
  if (p.startAction !== "AR start click" && t.log.review) {
    t.log.review = { ...t.log.review, actualButtonMs: null };
  }
  if (msg && p.firstDrawMs == null && !d.error && msg !== "再試行" && !t.calibrating) d.error = { stage: p.streamResolvedMs == null ? "camera" : "startup", message: msg };
  const cache = { unknown: "判定不可", cache: "キャッシュ", network: "通信あり", revalidated: "再検証" };
  const seconds = (x2) => x2 == null ? "—" : (x2 / 1e3).toFixed(3) + " 秒";
  const panel = document.getElementById("format-report");
  panel.hidden = false;
  panel.textContent = [
    spec.label + "　" + (spec.bytes / 1e6).toFixed(2) + " MB　" + cache[d.cache],
    "取得　" + seconds(d.downloadMs) + "　展開・準備　" + seconds(d.decodeIncludingImportMs),
    format==="d" ? "PLY復元　"+seconds(d.restoreMs)+"　照合　"+seconds(d.restoredVerifyMs) : "",
    "取得開始からモデル準備　" + seconds(d.modelReadyMs),
    "カメラ取得から配置可能　" + seconds(d.placementEnabledFromStreamMs),
    "カメラ取得から初描画　" + seconds(d.firstDrawFromStreamMs),
    "描画　" + (d.fps == null ? "—" : d.fps + " FPS"),
    d.error ? "エラー　" + d.error.message : ""
  ].filter(Boolean).join("\n");
}

// review:/reviews/torafugu-nabe-set/20261219-nabe-v124-formats/measurement.mjs
var q = new URLSearchParams(location.search);
var referenceMode2 = q.get("asset") === "reference";
var key2 = "fukahiro-"+study+"-"+document.body.dataset.candidate;
var isReview = q.get("review") === "1";
var round8 = (ms2) => Math.round(ms2);
var elapsed = (t) => round8(performance.now() - t.began);
var history3 = () => {
  try {
    return JSON.parse(localStorage.getItem(key2) || "[]");
  } catch {
    return [];
  }
};
function persist(row) {
  try {
    const rows2 = history3(), i = rows2.findIndex((r) => r.id === row.id);
    if (i < 0) rows2.push(row);
    else rows2[i] = row;
    localStorage.setItem(key2, JSON.stringify(rows2.slice(-3)));
    return true;
  } catch {
    return false;
  }
}
function recordMilestone(t, name) {
  const stats = t.log.historyStorage;
  if (stats?.mode !== "immediate" || t.log.endMs != null) return;
  const beforeReady = t.log.events.readyMs == null || name === "readyMs";
  const start3 = performance.now();
  const saved2 = persist(t.log);
  if (!saved2) stats.failedWrites++;
  if (beforeReady) {
    if (saved2) stats.preReadyWrites++;
    stats.preReadyStorageMs += performance.now() - start3;
  }
}
function savePlacement(t) {
  if (t.log.historyStorage?.mode !== "buffered" || t.savedPlacement || t.log.endMs != null) return;
  t.savedPlacement = persist(t.log);
  if (!t.savedPlacement) t.log.historyStorage.failedWrites++;
}
function beginTrial(t, mode2) {
  if (isReview) {
    let badge = document.getElementById("measure-ready");
    if (!badge) {
      badge = document.createElement("span");
      badge.id = "measure-ready";
      badge.style.cssText = "background:#183a31;color:white;padding:3px 8px;border-radius:6px;font-size:13px";
      document.getElementById("tools").prepend(badge);
    }
    badge.textContent = "計測中";
  }
  t.began = performance.now();
  t.log = {
    id: (/* @__PURE__ */ new Date()).toISOString(),
    version: document.body.dataset.version,
    asset: referenceMode2 ? "25cm基準円盤" : "Brush PLY",
    desk: q.get("desk") || "未指定",
    load: q.get("load") || "未指定",
    browser: navigator.userAgent,
    events: {},
    reason: "計測中"
  };
  t.log.historyStorage = { mode: mode2, preReadyWrites: 0, preReadyStorageMs: 0, failedWrites: 0 };
  t.log.trackingFramesBeforeReady = { frames: 0, gapsOver110ms: 0, longestGapMs: 0 };
  recordMilestone(t, "start");
}
function mark(t, name) {
  if (t.log.events[name] !== void 0) return;
  if (name === "cameraPlayingMs") {
    const video2 = document.getElementById("camera-feed"), track = video2.srcObject?.getVideoTracks()[0];
    const cfg = track?.getSettings?.() || {};
    t.log.camera = {
      frame: [video2.videoWidth, video2.videoHeight],
      width: cfg.width,
      height: cfg.height,
      zoom: cfg.zoom,
      facingMode: cfg.facingMode,
      fieldOfView: cfg.fieldOfView
    };
  }
  t.log.events[name] = elapsed(t);
  recordMilestone(t, name);
}
function permission(t, name) {
  mark(t, name);
}
function sample4(t, now, available = !!(t.ready && t.hit?.visual && Number.isFinite(t.metric.mapMeters) && t.metric.mapMeters > 0)) {
  if (t.hit?.visual) mark(t, "tableMs");
  if (t.metric.mapMeters > 0) mark(t, "scaleMs");
  if (available && t.log.events.readyMs === void 0) {
    t.log.mapMeters = t.metric.mapMeters;
    t.log.planeDistanceMeters = t.hit.depth * t.metric.mapMeters;
    t.log.renderFovY = t.scene.camera.camera.fov;
    mark(t, "readyMs");
  }
  if (isReview) {
    const badge = document.getElementById("measure-ready");
    badge.textContent = available ? "机面・尺度・モデル準備完了" : "計測中";
  }
  return available;
}
function finish(t, msg) {
  t.log.reason = msg || "終了";
  t.log.endMs = elapsed(t);
  t.log.plyTransfers = performance.getEntriesByType("resource").filter((r) => r.name.includes(".compressed.ply") && r.startTime >= t.began).map((r) => ({ bytes: r.transferSize, decoded: r.decodedBodySize }));
  if (!persist(t.log)) t.log.historyStorage.failedWrites++;
  window.dispatchEvent(new Event("trial-finished"));
}
function lastRecord() {
  return history3().at(-1);
}
function updateRecord(id, values) {
  const row = history3().find((r) => r.id === id);
  if (row) {
    Object.assign(row, values);
    persist(row);
  }
}

// review:/reviews/torafugu-nabe-set/20261130-brush-ply-gzip-v062/ar-record.mjs
function recordDelivery(t) {
  if (!t.config?.modelDelivery) return;
  const transfer = performance.getEntriesByName(packageURL2.href).filter((e) => e.startTime >= t.began).at(-1);
  t.log.modelDelivery = { ...t.config.modelDelivery };
  if (transfer) {
    t.log.modelDelivery.httpEncodedBodyBytes = transfer.encodedBodySize;
    t.log.modelDelivery.httpTransferBytes = transfer.transferSize;
  }
}
function finish2(t, message) {
  recordDelivery(t);
  return finish(t, message);
}
function savePlacement2(t) {
  recordDelivery(t);
  return savePlacement(t);
}

// review:/reviews/torafugu-nabe-set/20261207-nabe-startup-070-072/review-metrics.mjs
var button = document.querySelector("#place"), start = document.querySelector("#start");
var current, observer;
var get = (key3, create) => {
  try {
    let v = localStorage.getItem(key3);
    if (!v && create) {
      v = create();
      localStorage.setItem(key3, v);
    }
    return v;
  } catch {
    return null;
  }
};
start.addEventListener("click", () => {
  observer?.disconnect();
  const began = performance.now(), params = new URLSearchParams(location.search);
  current = {
    actualButtonMs: null,
    deviceGroup: get("nabe-review-device", () => crypto.randomUUID()),
    tableGroup: params.get("table") || null,
    lightGroup: params.get("light") || null,
    requestedLoad: params.get("load") || "warm",
    userAgent: navigator.userAgent
  };
  observer = new MutationObserver(() => {
    if (button.disabled || !button.getClientRects().length || getComputedStyle(button).visibility !== "visible") return;
    current.actualButtonMs = performance.now() - began;
    observer.disconnect();
  });
  observer.observe(button, { attributes: true, attributeFilter: ["hidden", "disabled"] });
}, { capture: true });
var reviewMetrics = () => current;

// review:/reviews/torafugu-nabe-set/20261219-nabe-v124-formats/record.mjs
function finish3(t, msg) {
  finishMetrics(t, msg);
  return finish2(t, msg);
}
function beginTrial2(t, mode2) {
  beginTrial(t, mode2);
  t.log.review = reviewMetrics();
  const algorithm = document.body.dataset.algorithm;
  t.log.loadCondition = new URLSearchParams(location.search).get("load") || "warm";
  t.log.appTrial = { study, trackingBaseline: "v124-C", feedbackFormat: "free-text-v1", algorithm, mode: "spread", base: "v120", changes: { orbitWood: variant10(algorithm).orbitWood, nativeReturn: variant10(algorithm).nativeReturn, lateWood: variant10(algorithm).lateWood, restLight: variant10(algorithm).restLight, swing: variant10(algorithm).swing, framing: variant10(algorithm).framing, rest: variant10(algorithm).rest, angle: variant10(algorithm).angle, settle: variant10(algorithm).settle, continuity: variant10(algorithm).continuity, steadyReturn: variant10(algorithm).steadyReturn, heightStable: variant10(algorithm).heightStable, depthStable: variant10(algorithm).depthStable, startupChanges: variant10(algorithm).startupSpeed ? ["b1"] : [], rimJitter: variant10(algorithm).rimJitter, startupSpeed: variant10(algorithm).startupSpeed, lowContact: variant10(algorithm).lowContact, reversalScale: variant10(algorithm).reversalScale, viewContact: variant10(algorithm).viewContact, fastScale: variant10(algorithm).fastScale, earlyButton: variant10(algorithm).earlyButton, nativeMotionGuard: variant10(algorithm).motionGuard, placedGrainReturn: variant10(algorithm).grainReturn, independentScale: variant10(algorithm).scale, parallelModel: variant10(algorithm).scale || variant10(algorithm).startupSpeed, sideContact: variant10(algorithm).contact, subpixelRim: true, wideGrainLayout: true, pairedExposureScale: true, obliqueMetric: false, alignedGrain: true, contactReview: true, tangentRim: true, shortHorizontal: false, multiViewRecovery: true, contactHeightCorrection: true, jointScale: true, threeFramePlane: true, initialScale: true, startupGrain: true, placedDeskPhotos: true, wideDeskRecovery: true, planeSupportedLandmarks: true }, packageBytes: spec.bytes, sourceSha256: sourceHash };
  beginMetrics(t);
  const candidate=document.body.dataset.candidate;
  t.log.appTrial.launchRevision = "bc-s2-20261228";
  t.log.appTrial.candidate = candidate;
  t.log.appTrial.format = format;
  t.log.appTrial.preparation = prepMode;
  t.log.sogStart={mode:prepMode,frames:[]};
  t.log.displayedModels = [];
  const remember = (e) => t.log.displayedModels.push({ model: e.detail.model, sha256: e.detail.hash, ms: Math.round(performance.now() - t.began) });
  document.addEventListener("dish-change", remember);
  t.cleanup.push(() => document.removeEventListener("dish-change", remember));
}
function updateRecord2(id, values) {
  return updateRecord(id, values);
}

// review:/reviews/torafugu-nabe-set/20261129-brush-alva-repeat-v056/joint-results.mjs
function initializeDeskPicker(select, onChange) {
  const current2 = new URLSearchParams(location.search).get("desk");
  const known = Array.from(select.options, (o) => o.value);
  select.value = known.includes(current2) ? current2 : current2 === "light-wood" ? "weak" : "unspecified";
  const related = Array.from(document.querySelectorAll('a[href^="?"]'));
  function syncLinks() {
    for (const link of related) {
      const url = new URL(link.href);
      url.searchParams.set("desk", select.value);
      link.href = url.href;
    }
  }
  syncLinks();
  select.addEventListener("change", () => {
    syncLinks();
    onChange();
  });
  return select;
}
function reading(row) {
  const e = row.events || {}, m = row.manual || {};
  const ready = Number.isFinite(e.placeButtonEnabledMs) ? e.placeButtonEnabledMs : null;
  const drawn = ready !== null && Number.isFinite(e.placedMs) && Number.isFinite(e.firstDishFrameMs) && e.placedMs >= ready && e.firstDishFrameMs >= e.placedMs;
  return {
    id: row.id,
    ready,
    drawn,
    width: m.widthCm ?? null,
    drift: m.driftAt30Cm ?? null,
    replaced: !!row.anchorEvents?.some((x2) => x2.event === "manual-replace")
  };
}
function latestDeskReadings(saved2, records, version2, desk2, lastAttempt2) {
  const byId = new Map(saved2.map((row) => [row.id, row]));
  for (const row of [...records, lastAttempt2]) {
    if (!row || row.version !== version2 || row.desk !== desk2 || row.asset !== "Brush PLY" || !Number.isFinite(row.endMs) || typeof row.id !== "string") continue;
    byId.set(row.id, reading(row));
  }
  return [...byId.values()].sort((a, b) => a.id.localeCompare(b.id)).slice(-10);
}
function deskResultText(rows2) {
  const placed = rows2.filter((row) => row.drawn), times = placed.map((row) => row.ready);
  const measured = placed.filter((row) => !row.replaced);
  const widths = measured.map((row) => row.width).filter(Number.isFinite);
  const drifts = measured.map((row) => row.drift).filter(Number.isFinite);
  const passed = measured.filter((row) => row.ready < 2e3 && Number.isFinite(row.width) && row.width >= 23.75 && row.width <= 26.25 && Number.isFinite(row.drift) && row.drift >= 0 && row.drift <= 3).length;
  const finiteRange = (values) => Math.min(...values).toFixed(2) + "〜" + Math.max(...values).toFixed(2) + "cm";
  const seconds = (ms2) => (ms2 / 1e3).toFixed(3) + "秒";
  const stats = ["この机の直近" + rows2.length + "回", "配置・描画 " + placed.length + "回", "全条件合格 " + passed + "回"];
  if (times.length) stats.push("置けた回の最速 " + seconds(Math.min(...times)) + "、最遅 " + seconds(Math.max(...times)));
  if (placed.length < rows2.length) stats.push("全試行の最遅は未確定");
  stats.push(
    "皿幅 " + (widths.length ? finiteRange(widths) + "（" + widths.length + "回）" : "未測定"),
    "ずれの最大 " + (drifts.length ? Math.max(...drifts).toFixed(2) + "cm（" + drifts.length + "回）" : "未測定")
  );
  return stats.join(" ／ ");
}
function displayDeskTrials(panel, records, version2, desk2, referenceMode3, lastAttempt2) {
  if (referenceMode3) {
    panel.hidden = true;
    return;
  }
  const key3 = "fukahiro-trial-summary:" + version2 + ":" + desk2;
  let saved2 = [];
  try {
    const stored = JSON.parse(localStorage.getItem(key3));
    if (Array.isArray(stored)) saved2 = stored;
  } catch {
  }
  const rows2 = latestDeskReadings(saved2, records, version2, desk2, lastAttempt2);
  panel.hidden = rows2.length === 0;
  if (rows2.length) {
    panel.textContent = deskResultText(rows2);
    try {
      localStorage.setItem(key3, JSON.stringify(rows2));
    } catch {
    }
  }
}

// review:/reviews/torafugu-nabe-set/20261219-nabe-v124-formats/results.mjs
function withinWidth(value) {
  return Number.isFinite(value) && value >= 23.75 && value <= 26.25;
}
function showConditionResults(panel, history4, version2, desk2, last) {
  const params = new URL(location.href).searchParams;
  const cond = {
    desk: desk2,
    table: params.get("table") || "机B",
    light: params.get("light") || "通常",
    load: params.get("load") || "cold"
  };
  let device = last?.review?.deviceGroup;
  try {
    device ??= localStorage.getItem("nabe-review-device");
  } catch {
  }
  device ??= history4.find((t) => t.appTrial?.study === study)?.review?.deviceGroup;
  const key3 = "fukahiro:" + JSON.stringify([study, format, version2, device ?? null, cond]);
  let saved2 = [];
  try {
    const value = JSON.parse(localStorage.getItem(key3));
    if (Array.isArray(value)) saved2 = value;
  } catch {
  }
  const byId = new Map(saved2.map((row) => [row.id, row]));
  for (const trial of [...history4, last]) {
    if (!trial || typeof trial.id !== "string" || trial.appTrial?.study !== study || trial.appTrial.format !== format || trial.appTrial.algorithm !== version2 || trial.desk !== desk2 || !Number.isFinite(trial.endMs)) continue;
    const r = trial.review;
    if (!r || r.tableGroup !== cond.table || r.lightGroup !== cond.light || r.requestedLoad !== cond.load || device && r.deviceGroup !== device) continue;
    byId.set(trial.id, {
      id: trial.id,
      button: trial.presentation?.milestones?.buttonVisible?.sinceStreamMs ?? null,
      drawn: Number.isFinite(trial.events?.firstDishFrameMs),
      dishMs: Number.isFinite(trial.events?.firstDishFrameMs) && Number.isFinite(trial.events?.cameraStreamMs) ? trial.events.firstDishFrameMs - trial.events.cameraStreamMs : null,
      width: trial.manual?.widthCm ?? null,
      returnWidth: trial.manual?.returnWidthCm ?? null,
      drift: trial.manual?.driftAt30Cm ?? null,
      shakeMarked: trial.visualMarks?.some((m) => m.kind === "shake") ?? false,
      hasFeedback: !!trial.manual?.feedbackText
    });
  }
  const rows2 = [...byId.values()].sort((a, b) => a.id.localeCompare(b.id)).slice(-10);
  panel.hidden = !rows2.length;
  if (!rows2.length) return;
  const times = rows2.map((r) => r.button).filter(Number.isFinite);
  const worst = times.length === rows2.length ? (Math.max(...times) / 1e3).toFixed(3) + "秒" : "未到達を含む";
  const drifts = rows2.map((r) => r.drift).filter((v) => Number.isFinite(v) && v >= 0);
  const initial2 = rows2.filter((r) => Number.isFinite(r.width));
  const paired = initial2.filter((r) => Number.isFinite(r.returnWidth));
  const stable = paired.filter((r) => Math.abs(r.width - r.returnWidth) <= 1);
  const dish = rows2.map((r) => r.dishMs).filter(Number.isFinite).sort((a, b) => a - b);
  const n = dish.length;
  const seconds = (ms2) => (ms2 / 1e3).toFixed(3) + "秒";
  const drawSummary = n ? "中央値 " + seconds((dish[n - 1 >> 1] + dish[n >> 1]) / 2) + " ／ 最遅 " + seconds(dish[n - 1]) + "（" + n + "/" + rows2.length + "回）" : "未到達";
  const lines = [
    "同じ条件で直近" + rows2.length + "回のうち、鍋を表示 " + rows2.filter((r) => r.drawn).length + "回",
    "カメラ取得完了から鍋の表示　" + drawSummary,
    "目標　中央値3秒以内・最遅5秒以内",
    "「震えた」を押した試行　" + rows2.filter((r) => r.shakeMarked).length + "/" + rows2.length + "回",
    "配置直後の外幅が範囲内　" + (initial2.length ? initial2.filter((r) => withinWidth(r.width)).length + "/" + initial2.length + "回" : "未入力"),
    "戻った後の幅の差が1 cm以内　" + (paired.length ? stable.length + "/" + paired.length + "回" : "未入力"),
    "横30 cmでのずれ　" + (drifts.length ? "最大" + Math.max(...drifts).toFixed(2) + " cm（" + drifts.length + "回）" : "未入力"),
    "カメラ取得完了からボタン表示の最遅 " + worst + " ／ 自由記述 " + rows2.filter((r) => r.hasFeedback).length + "件"
  ];
  panel.textContent = lines.join("\n");
  try {
    localStorage.setItem(key3, JSON.stringify(rows2));
  } catch {
  }
}

// review:/reviews/torafugu-nabe-set/20261129-brush-alva-repeat-v056/frame-monitor.mjs
function createFrameMonitor(startedAt) {
  let lastFrame = startedAt;
  let lastPoll = startedAt;
  let rearmed = false;
  function received(now) {
    lastFrame = now;
    rearmed = false;
  }
  function poll(now) {
    if (now - lastPoll > 1200) received(now);
    lastPoll = now;
    const quiet = now - lastFrame;
    if (quiet >= 3e3) return "reconnect";
    if (quiet < 1400 || rearmed) return null;
    rearmed = true;
    return "rearm";
  }
  return { received, poll };
}

// review:/reviews/torafugu-nabe-set/20261129-brush-alva-preview-v057/camera-frames.mjs
function watchCameraFrames(video2, processFrame, active, stats = { nativeFrames: 0, fallbackFrames: 0, longestGapMs: 0 }) {
  const native = typeof video2.requestVideoFrameCallback === "function";
  let token, generation = 0, stopped = false;
  let lastDelivery = performance.now(), lastMedia, lastPresented, lastDecoded;
  let probing = false, previousPixels, lastNativeNotice = 0, lastArm = 0;
  const probe = document.createElement("canvas");
  probe.width = 24;
  probe.height = 18;
  const ctx = probe.getContext("2d", { willReadFrequently: true });
  const available = () => active() && !video2.paused && video2.readyState >= 2 && video2.videoWidth > 0;
  function decoded() {
    const q2 = video2.getVideoPlaybackQuality?.();
    if (q2 && q2.totalVideoFrames > 0) return q2.totalVideoFrames - q2.droppedVideoFrames;
    return void 0;
  }
  function pictureChanged() {
    ctx.drawImage(video2, 0, 0, probe.width, probe.height);
    const pixels = ctx.getImageData(0, 0, probe.width, probe.height).data;
    const old = previousPixels;
    previousPixels = pixels;
    if (!old) return false;
    return pixels.some((value, i) => value !== old[i]);
  }
  function deliver(now, meta, fallback) {
    stats.longestGapMs = Math.max(stats.longestGapMs, Math.round(now - lastDelivery));
    stats[fallback ? "fallbackFrames" : "nativeFrames"]++;
    stats.framesSinceReset++;
    lastDelivery = now;
    processFrame(now, meta);
  }
  function request() {
    if (stopped || !native) return;
    const gen = generation;
    token = video2.requestVideoFrameCallback((now, meta) => {
      if (gen !== generation || stopped) return;
      lastNativeNotice = performance.now();
      if (available()) {
        const count = decoded();
        const fresh = meta.mediaTime !== lastMedia || Number.isFinite(meta.presentedFrames) && meta.presentedFrames !== lastPresented;
        const duplicate = probing && (count !== void 0 ? count === lastDecoded : now - lastDelivery < 14);
        lastMedia = meta.mediaTime;
        lastPresented = meta.presentedFrames;
        if (fresh) {
          lastDecoded = count;
          probing = false;
          previousPixels = void 0;
          if (!duplicate) deliver(now, meta, false);
          else lastDelivery = now;
        }
      }
      if (gen === generation) request();
    });
  }
  function poll() {
    if (!available()) return;
    const now = performance.now();
    if (native && !probing && now - lastDelivery < 150) return;
    probing = true;
    const count = decoded();
    const advanced = count !== void 0 && lastDecoded !== void 0 && count > lastDecoded;
    const fresh = advanced || pictureChanged();
    if (advanced) previousPixels = void 0;
    lastDecoded = count;
    if (fresh) {
      deliver(now, void 0, true);
      if (!stopped && native && now - Math.max(lastNativeNotice, lastArm) > 700) rearm();
    }
  }
  function rearm() {
    lastArm = performance.now();
    generation++;
    if (native) video2.cancelVideoFrameCallback?.(token);
    request();
  }
  function reset() {
    lastDelivery = performance.now();
    lastMedia = lastPresented = previousPixels = void 0;
    lastDecoded = decoded();
    probing = false;
    stats.framesSinceReset = 0;
    rearm();
  }
  const pollTimer = setInterval(poll, 32);
  reset();
  return { reset, rearm, stop() {
    stopped = true;
    generation++;
    if (native) video2.cancelVideoFrameCallback?.(token);
    clearInterval(pollTimer);
  } };
}

// review:/reviews/torafugu-nabe-set/20261123-brush-alva-table-v018/table-search.mjs
function tabletopReference(image, k, camera) {
  const ref = makeReference(image, k, camera);
  ref.originalCount = ref.groups.length;
  if (ref.originalCount >= 8) return ref;
  const { gray, width, height } = image;
  const extra = [];
  const halfX = Math.floor(width * 0.075 / 2), halfY = Math.floor(height * 0.065 / 2);
  for (let y2 = -2; y2 <= 2; y2++) for (let x2 = -2; x2 <= 2; x2++) {
    if (ref.groups.some((g) => g.x === x2 && g.y === y2)) continue;
    const cx = Math.round(width * (0.5 + x2 * 0.075)), cy = Math.round(height * (0.5 + y2 * 0.065));
    let peak = 900, best = null;
    for (let v = cy - halfY + 3; v <= cy + halfY - 3; v += 4) for (let u = cx - halfX + 3; u <= cx + halfX - 3; u += 4) {
      let sum = 0, square = 0;
      for (let dy = -3; dy <= 3; dy += 3) for (let dx = -3; dx <= 3; dx += 3) {
        const value = gray[(v + dy) * width + u + dx];
        sum += value;
        square += value * value;
      }
      const e = square - sum * sum / 9;
      if (e > peak) {
        peak = e;
        best = { u, v, mean: sum / 9 };
      }
    }
    if (!best) continue;
    const taps2 = [];
    for (let dy = -3; dy <= 3; dy += 3) for (let dx = -3; dx <= 3; dx += 3) {
      const u = best.u + dx, v = best.v + dy;
      taps2.push([(u - k.cx) / k.fx, (k.cy - v) / k.fy, gray[v * width + u] - best.mean]);
    }
    extra.push({ x: x2, y: y2, e: peak, taps: taps2 });
  }
  const groups = ref.groups.concat(extra);
  const quadrants = new Set(groups.filter((g) => g.x && g.y).map((g) => (g.x > 0 ? 1 : 0) + (g.y > 0 ? 2 : 0)));
  if (groups.length >= 8 && quadrants.size >= 3 && groups.filter((g) => Math.abs(g.x) <= 1 && Math.abs(g.y) <= 1).length >= 2) ref.groups = groups;
  return ref;
}
function waitStage(t, now) {
  if (!t.optics) return "startup";
  if (now - (t.frameTime ?? -Infinity) > 800) return "frames";
  if (now - t.lastPose > 500) return "tracking";
  if (now - t.lastTableSeen > 650) return "surface";
  if (!(t.metric.mapMeters > 0)) {
    if (!t.motionCount || now - t.lastMotionAt > 1e3) return "sensor";
    return "scale";
  }
  return t.ready ? "contact" : "loading";
}
var help = {
  startup: ["カメラと追跡を準備中", "利用許可が表示されたら許可してください。"],
  frames: ["カメラ映像の更新待ち", "映像が動かなければ「再試行」でカメラを開き直してください。"],
  tracking: ["カメラの動きを追跡中", "置く場所を中央にしたまま、机の縁や周囲が少し入るように構え、ゆっくり横へずらしてください。"],
  surface: ["置く場所の机面を確認中", "中央の丸を、木目や濃淡が見える天板の内側へ。照明の映り込みは避けてください。"],
  sensor: ["動きセンサーの受信待ち", "「再試行」で動きの利用を許可してください。"],
  scale: ["25cmの尺度を確認中", "向きを保ち、横へスマホ1台分を1〜2秒で動かし、一度止めます。"],
  contact: ["配置位置を再確認中", "先ほど映した机の面を中央に保ってください。"],
  loading: ["表示データを読み込み中", "机を画面に入れたままお待ちください。"]
};

// review:/reviews/torafugu-nabe-set/20261123-brush-alva-height-v021/surface-guide.mjs
var regions = [
  { id: "aimLeft", x: 0.22, y: 0.54 },
  { id: "aimRight", x: 0.78, y: 0.54 },
  { id: "aimNear", x: 0.5, y: 0.71 }
];
var aimCues = {
  aimLeft: ["左の黄色い印に、中央の丸を合わせます", "印が天板の上にあることを確かめてください。", "←"],
  aimRight: ["右の黄色い印に、中央の丸を合わせます", "印が天板の上にあることを確かめてください。", "→"],
  aimNear: ["手前の黄色い印に、中央の丸を合わせます", "印が天板の上にあることを確かめてください。", "↓"],
  noDetail: ["白い枠に机の模様を入れます", "木目が小さすぎるときは少し近づけます。ぼやけたら少し離してください。", ""]
};
var frameCues = {
  aim: ["白い枠に、置きたい場所を映します", "机を斜め上から。木目が見分けられる高さで構えます。"],
  find: ["白い枠に天板の模様を入れます", "木目の分かれ目や小さな色むらが目安です。向きを保ち、ゆっくり横へずらします。"],
  tracking: ["置きたい所の木目を白い枠に入れます", "机の奥の縁も画面に入れ、iPhoneを少し横へずらします。"],
  surface: ["白い枠の中で机面を確認中", "水色の小さな丸は、カメラが拾った模様の候補です。"],
  reacquire: ["置きたい場所を白い枠へ", "机の上の模様が映るように構え、ゆっくり横へずらします。"],
  right: ["大きさを確認中 · 右へゆっくり", "同じ木目を枠内に映したまま、iPhoneを横へ1台分ずらします。"],
  left: ["大きさを確認中 · 左へゆっくり", "同じ木目を枠内に映したまま、iPhoneを元の位置へ戻します。"],
  pause: ["そこで一度止めます", "同じ場所を枠内に映したまま、次の案内を待ちます。"],
  scale: ["大きさを確認中", "同じ木目を枠内に映したまま、横へ1台分を1〜2秒で動かし、一度止めます。"]
};
var heightCues = {
  grainVisible: ["模様が見えています。この高さで", "構えた向きを保って少し横へずらすと、机の面を確認できます。"],
  levelSweep: ["この高さで、横にひと往復", "大きさを確認中です。横へスマホ1台分ゆっくりずらし、一度止めて戻します。"]
};
function heightCue(now, t, stage) {
  if (t.metric.mapMeters > 0 || now - t.lastPose > 220 || ["lower", "lift", "ready", "sensor", "frames", "loading"].includes(stage)) return null;
  if (now - t.lastTableSeen <= 1500 && t.motionCount > 0 && now - t.lastMotionAt <= 1e3) return "levelSweep";
  if (["find", "surface", "noDetail", "reacquire"].includes(stage) && t.centralSample?.points.length && now - t.centralSample.time <= 380) return "grainVisible";
  return null;
}
function visibleCrop(width, height, viewWidth, viewHeight) {
  const scale = Math.max(viewWidth / width, viewHeight / height);
  const w = viewWidth / scale, h = viewHeight / scale;
  return { x: (width - w) / 2, y: (height - h) / 2, w, h };
}
function findCorner(image, left, top, width, height) {
  const { gray, width: stride6 } = image;
  for (let y2 = Math.ceil(top) + 3; y2 < top + height - 3; y2 += 4) for (let x2 = Math.ceil(left) + 3; x2 < left + width - 3; x2 += 4) {
    let xx = 0, xy = 0, yy = 0, light4 = 0;
    for (let dy = -2; dy <= 2; dy += 2) for (let dx = -2; dx <= 2; dx += 2) {
      const i = (y2 + dy) * stride6 + x2 + dx;
      const gx = gray[i + 1] - gray[i - 1], gy = gray[i + stride6] - gray[i - stride6];
      xx += gx * gx;
      yy += gy * gy;
      xy += gx * gy;
      light4 += gray[i];
    }
    const sum = xx + yy, det = xx * yy - xy * xy;
    if (light4 > 9 * 12 && light4 < 9 * 242 && sum > 0 && det / sum > 1100 && det > 0.045 * sum * sum) return { x: x2, y: y2 };
  }
  return null;
}
function nearbyDetail(points3, crop, image) {
  const scores = regions.map(({ id, x: x2, y: y2 }) => {
    const cells = /* @__PURE__ */ new Set(), w = 0.32, h = 0.18;
    for (const p of points3) {
      const col = Math.floor((((p.x - crop.x) / crop.w - x2) / w + 0.5) * 3);
      const row = Math.floor((((p.y - crop.y) / crop.h - y2) / h + 0.5) * 3);
      if (col >= 0 && col < 3 && row >= 0 && row < 3) cells.add(row * 3 + col);
    }
    const stepX = crop.w * w / 3, stepY = crop.h * h / 3;
    let textured = 0, feature = null, bestDistance = Infinity;
    for (let row = 0; row < 3; row++) for (let col = 0; col < 3; col++) {
      const left = crop.x + crop.w * (x2 - w / 2) + col * stepX, top = crop.y + crop.h * (y2 - h / 2) + row * stepY;
      const corner = findCorner(image, left, top, stepX, stepY);
      if (!corner) continue;
      textured++;
      const u = (corner.x - crop.x) / crop.w, v = (corner.y - crop.y) / crop.h;
      const distance2 = (u - x2) ** 2 + (v - y2) ** 2;
      if (distance2 < bestDistance) {
        bestDistance = distance2;
        feature = { u, v };
      }
    }
    return { id, feature, score: textured + (textured >= 5 && cells.size > 0 ? 1 : 0) };
  }).sort((a, b) => b.score - a.score);
  const [best, next] = scores;
  return {
    feature: best.feature,
    choice: best.score >= 6 && best.score - next.score >= 2 ? best.id : "noDetail",
    cells: Object.fromEntries(scores.map((r) => [r.id, r.score]))
  };
}
var SurfaceGuide = class {
  constructor() {
    this.reset();
  }
  reset() {
    this.choice = null;
    this.count = 0;
    this.last = -Infinity;
    this.stable = null;
    this.feature = null;
  }
  observe(now, points3, crop, image) {
    const result = nearbyDetail(points3, crop, image), choice = result.choice;
    if (choice !== this.choice || now - this.last > 600) {
      this.choice = choice;
      this.since = now;
      this.count = 0;
      this.stable = null;
    }
    this.last = now;
    this.count++;
    this.feature = choice === "noDetail" ? null : result.feature;
    if (this.count >= 3 && now - this.since >= 400) this.stable = choice;
    return result.cells;
  }
  current(now) {
    return now - this.last <= 550 ? this.stable : null;
  }
};
function centralFeatures(groups, k, crop) {
  const points3 = [];
  for (const group of [...groups].sort((a, b) => b.e - a.e)) {
    const [x2, y2] = group.taps[4];
    const u = (k.cx + k.fx * x2 - crop.x) / crop.w, v = (k.cy - k.fy * y2 - crop.y) / crop.h;
    if (u < 0.04 || u > 0.96 || v < 0.06 || v > 0.94) continue;
    if (points3.every((p) => Math.hypot(u - p.u, v - p.v) > 0.07)) points3.push({ u, v });
    if (points3.length === 3) break;
  }
  return points3;
}

// review:/reviews/torafugu-nabe-set/20261121-brush-alva-blippar-v007/calibration.mjs
var error = (message) => {
  throw Error(message);
};
var sourceRimMeters = 0.250592466102044;
var physicalRimMeters = 0.25;
function ray2(view, point) {
  const { fx, fy, cx, cy } = view.k;
  return view.world.transformVector(new pc.Vec3((point.x - cx) / fx, (cy - point.y) / fy, -1)).normalize();
}
function triangulate(first, second, index) {
  const a = first.world.getTranslation(), b = second.world.getTranslation();
  const u = ray2(first, first.points[index]), v = ray2(second, second.points[index]);
  const baseline = b.clone().sub(a), dot12 = u.dot(v), denom = 1 - dot12 * dot12;
  if (dot12 <= 0 || denom < 49e-4) error("視点が近すぎます。カメラをもう少し横に移して、2枚目を撮り直してください。");
  const p = baseline.dot(u), q2 = baseline.dot(v);
  const t = (p - dot12 * q2) / denom, s = (dot12 * p - q2) / denom;
  if (t <= 0 || s <= 0) error("同じ角を同じ順に選んでください。");
  const left = a.add(u.mulScalar(t)), right = b.add(v.mulScalar(s));
  if (left.distance(right) > 9e-3 * Math.min(t, s)) error("2枚の角の位置が合いません。2枚目で同じ3点を選び直してください。");
  return left.add(right).mulScalar(0.5);
}
function measureDesk(first, second, widthMeters, gravity) {
  if (!Number.isFinite(widthMeters) || widthMeters <= 0) error("手前の辺の実測値を入力してください。");
  const [a, b, c] = [0, 1, 2].map((i) => triangulate(first, second, i));
  const ab = b.clone().sub(a), ac = c.clone().sub(a), width = ab.length(), depth = ac.length();
  if (!(width > 0 && depth > 0) || Math.abs(ab.dot(ac) / (width * depth)) > 0.24) error("直角になる3つの角を選んでください。");
  const right = ab.clone().normalize(), up = new pc.Vec3().cross(right, ac).normalize();
  const eye = second.world.getTranslation();
  if (up.dot(eye.clone().sub(a)) < 0) up.mulScalar(-1);
  if (gravity && gravity.dot(up) < 0.94) error("机の傾きと端末の向きが合いません。平らな机の同じ3点を選び直してください。");
  const back = ac.sub(right.clone().mulScalar(ac.dot(right))).normalize();
  const scale = width / widthMeters * physicalRimMeters / sourceRimMeters;
  return { a, b, c, right, up, back, width, widthMeters, depth: c.clone().sub(a).dot(back), scale };
}
function deskHit(desk2, camera) {
  const eye = camera.getPosition(), incidence = -desk2.up.dot(camera.forward);
  if (incidence < 0.12) return null;
  const depth = eye.clone().sub(desk2.a).dot(desk2.up) / incidence;
  if (depth <= 0) return null;
  const point = eye.clone().add(camera.forward.clone().mulScalar(depth));
  const d = point.clone().sub(desk2.a), x2 = d.dot(desk2.right) / desk2.width, y2 = d.dot(desk2.back) / desk2.depth;
  if (x2 < -0.02 || x2 > 1.02 || y2 < -0.02 || y2 > 1.02) return null;
  return { point, depth, up: desk2.up };
}
function deskGuide(physicalWidth, onComplete) {
  const panel = document.getElementById("desk-guide"), still = document.getElementById("desk-still");
  const note = document.getElementById("desk-step"), take = document.getElementById("desk-freeze"), undo = document.getElementById("desk-undo"), again = document.getElementById("desk-again");
  const ctx = still.getContext("2d"), names = ["手前の左角", "手前の右角", "奥の左角"];
  let first = null, view = null, latest = null, sessionGravity = null, finished = false;
  function aim(message) {
    view = null;
    again.hidden = !first;
    panel.hidden = false;
    still.hidden = true;
    undo.hidden = true;
    take.hidden = false;
    take.disabled = true;
    latest = null;
    take.textContent = first ? "2枚目を止める" : "1枚目を止める";
    note.textContent = message || (first ? "横に一歩移動し、先ほどと同じ3つの角を映してください。" : "机の手前の左右と奥の左角を映し、少し横に動いてください。");
  }
  function draw() {
    ctx.drawImage(view.image, 0, 0);
    for (const [i, p] of view.points.entries()) {
      ctx.beginPath();
      ctx.arc(p.x, p.y, 9, 0, Math.PI * 2);
      ctx.fillStyle = "#184c37";
      ctx.fill();
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.font = "bold 12px sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = "#fff";
      ctx.fillText(String(i + 1), p.x, p.y + 4);
    }
    note.textContent = (first ? "2枚目" : "1枚目") + " · " + names[view.points.length] + "をタップ";
  }
  take.onclick = () => {
    if (!latest || performance.now() - latest.now > 350) {
      take.disabled = true;
      note.textContent = "位置を確認中です。ゆっくり横に動いてください。";
      return;
    }
    const { image, world: world3, k } = latest, copy = document.createElement("canvas");
    copy.width = still.width = image.width;
    copy.height = still.height = image.height;
    copy.getContext("2d").drawImage(image, 0, 0);
    view = { image: copy, world: world3.clone(), k, points: [] };
    still.hidden = false;
    take.hidden = true;
    undo.hidden = false;
    draw();
  };
  again.onclick = () => {
    first = null;
    aim();
  };
  undo.onclick = () => {
    if (view?.points.length) {
      view.points.pop();
      draw();
    } else aim();
  };
  still.onclick = (e) => {
    if (!view) return;
    const box = still.getBoundingClientRect();
    const x2 = (e.clientX - box.left) * still.width / box.width, y2 = (e.clientY - box.top) * still.height / box.height;
    view.points.push({ x: x2, y: y2 });
    if (view.points.length < 3) {
      draw();
      return;
    }
    if (!first) {
      first = view;
      aim();
      return;
    }
    try {
      const desk2 = measureDesk(first, view, physicalWidth, sessionGravity);
      finished = true;
      panel.hidden = true;
      view = first = latest = null;
      onComplete(desk2);
    } catch (err) {
      aim(err.message);
    }
  };
  aim();
  return {
    frame(image, camera, k, now, vertical) {
      if (finished) return;
      sessionGravity = vertical;
      if (view) return;
      latest = { image, world: camera.getWorldTransform(), k, now };
      take.disabled = false;
    },
    lost() {
      if (!finished) {
        latest = null;
        take.disabled = true;
      }
    },
    reset() {
      finished = false;
      first = null;
      sessionGravity = null;
      aim("机の追跡をやり直します。3つの角を映してください。");
    },
    dispose() {
      panel.hidden = true;
      still.onclick = take.onclick = undo.onclick = again.onclick = null;
      view = first = latest = null;
    }
  };
}
function outlineDesk(desk2, camera, visible) {
  const canvas = document.getElementById("desk-outline");
  canvas.hidden = !visible;
  if (!visible) return;
  const width = canvas.clientWidth, height = canvas.clientHeight, dpr = Math.min(devicePixelRatio || 1, 2);
  if (canvas.width !== Math.round(width * dpr) || canvas.height !== Math.round(height * dpr)) {
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
  }
  const ctx = canvas.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, width, height);
  const screen2 = (p) => camera.camera.worldToScreen(p);
  const pts = [desk2.c, desk2.a, desk2.b].map(screen2);
  if ([desk2.c, desk2.a, desk2.b].some((p) => p.clone().sub(camera.getPosition()).dot(camera.forward) <= 0)) return;
  function path(points3, color, thickness) {
    ctx.beginPath();
    ctx.moveTo(points3[0].x, points3[0].y);
    for (const p of points3.slice(1)) ctx.lineTo(p.x, p.y);
    ctx.lineWidth = thickness;
    ctx.strokeStyle = color;
    ctx.stroke();
  }
  path(pts, "#173f32", 4);
  path(pts, "#bbf3ce", 2);
  const start3 = desk2.a.clone().add(desk2.back.clone().mulScalar(0.12 * desk2.depth));
  const end = start3.clone().add(desk2.right.clone().mulScalar(0.25 * desk2.width / desk2.widthMeters));
  if (desk2.widthMeters >= 0.25) {
    const a = screen2(start3), b = screen2(end);
    path([a, b], "#142c22", 6);
    path([a, b], "white", 3);
    const x2 = (a.x + b.x) / 2, y2 = (a.y + b.y) / 2 - 7;
    ctx.font = "bold 16px sans-serif";
    ctx.textAlign = "center";
    ctx.lineWidth = 4;
    ctx.strokeStyle = "#142c22";
    ctx.strokeText("25 cm", x2, y2);
    ctx.fillStyle = "white";
    ctx.fillText("25 cm", x2, y2);
  }
}

// review:/reviews/torafugu-nabe-set/20261121-brush-alva-blippar-v007/alva.mjs
var finite = (m) => m?.length === 16 && m.every(Number.isFinite);
var quatAgreement = (a, b) => Math.abs(a.x * b.x + a.y * b.y + a.z * b.z + a.w * b.w);
function tableRotation(right, up) {
  const x2 = right.clone().sub(up.clone().mulScalar(right.dot(up)));
  if (x2.lengthSq() < 0.04) return null;
  x2.normalize();
  const z2 = new pc.Vec3().cross(x2, up).normalize(), basis = new pc.Mat4();
  basis.data.set([x2.x, x2.y, x2.z, 0, up.x, up.y, up.z, 0, z2.x, z2.y, z2.z, 0, 0, 0, 0, 1]);
  return new pc.Quat().setFromMat4(basis);
}
function setTrackedCamera(raw, camera) {
  const m = new pc.Mat4();
  m.data.set(raw);
  const q2 = new pc.Quat().setFromMat4(m);
  camera.setRotation(-q2.x, q2.y, q2.z, q2.w);
  camera.setPosition(raw[12], -raw[13], -raw[14]);
}
async function startAlva(api, scene, streamPromise, runtime, tilt) {
  const video2 = document.getElementById("camera-feed");
  let stream, frameToken;
  const useVideoFrame = !!video2.requestVideoFrameCallback;
  const next = (fn) => {
    frameToken = useVideoFrame ? video2.requestVideoFrameCallback(fn) : requestAnimationFrame(fn);
  };
  api.cleanup(() => {
    if (useVideoFrame) video2.cancelVideoFrameCallback(frameToken);
    else cancelAnimationFrame(frameToken);
    stream?.getTracks().forEach((t) => t.stop());
    video2.pause();
    video2.srcObject = null;
  });
  stream = await streamPromise;
  if (!api.live()) {
    stream.getTracks().forEach((t) => t.stop());
    return;
  }
  video2.srcObject = stream;
  await video2.play();
  if (!api.live()) return;
  next(() => {
    api.mark("camera");
  });
  const { AlvaAR } = await runtime;
  if (!api.live()) return;
  const w = video2.videoWidth, h = video2.videoHeight, ratio = Math.min(1, 640 / Math.max(w, h));
  const capture2 = document.createElement("canvas");
  capture2.width = Math.max(1, Math.round(w * ratio));
  capture2.height = Math.max(1, Math.round(h * ratio));
  const ctx = capture2.getContext("2d", { willReadFrequently: true, alpha: false });
  const alva = await AlvaAR.Initialize(capture2.width, capture2.height);
  if (!api.live()) return;
  const { camera, stage, dish } = scene;
  scene.app.autoRender = false;
  const surface = new DeskCandidates(), gravity = new WorldVertical();
  let hit = null, scanAt = -Infinity, placed = false, previousTime = -1, hadPose = false;
  let needsClear = false, older = null, ref = null, refAt = 0, scanStart = performance.now(), anchorUp = null, mismatchAt = null, yaw = 0;
  let lostAt = null, lastPoseAt = -Infinity, anchorDepth = 0;
  const hint = "置きたい場所を中央に映し、向きを保って左右に少し動かしてください。";
  let desk2 = null, trackingOrigin = null, travel = 0;
  const guide = api.deskWidthMeters ? deskGuide(api.deskWidthMeters, (calibrated) => {
    desk2 = calibrated;
    api.calibrating(false);
    api.say("線が机の辺に合っていることを確認し、置きたい場所を中央に映してください。");
  }) : null;
  if (guide) api.cleanup(() => {
    guide.dispose();
    outlineDesk(null, camera, false);
  });
  function resize() {
    const rect = video2.getBoundingClientRect(), s = Math.max(rect.width / capture2.width, rect.height / capture2.height);
    camera.camera.fov = 2 * Math.atan(rect.height / (2 * alva.intrinsics.fy * s)) * 180 / Math.PI;
  }
  const observer2 = new ResizeObserver(resize);
  observer2.observe(video2);
  api.cleanup(() => observer2.disconnect());
  resize();
  function clear(newMap = false) {
    if (newMap) {
      trackingOrigin = null;
      travel = 0;
    }
    if (newMap && guide) {
      desk2 = null;
      guide.reset();
      api.calibrating(true);
    }
    placed = false;
    dish.enabled = false;
    hit = null;
    surface.reset();
    anchorUp = null;
    mismatchAt = null;
    ref = null;
    older = null;
    scanAt = -Infinity;
    scanStart = performance.now();
    api.offer(null);
  }
  api.controls({
    measureAgain() {
      if (guide) {
        yaw = 0;
        clear(true);
      }
    },
    replace() {
      yaw = 0;
      clear();
      api.say(hint);
    },
    rotate(angle3) {
      if (placed) {
        stage.rotateLocal(0, angle3, 0);
        yaw += angle3;
      }
    },
    retry() {
      alva.reset();
      gravity.reset();
      hadPose = false;
      lostAt = null;
      clear(true);
      api.say(hint);
    }
  });
  api.onPlace(() => {
    const now = performance.now(), vertical = gravity.read(tilt.sample, screen.orientation?.angle ?? window.orientation ?? 0, camera, now);
    if (lostAt !== null || now - lastPoseAt > 350) return false;
    const selected = desk2 ? deskHit(desk2, camera) : guide ? null : surface.current(vertical, now);
    if (!selected) return false;
    const current2 = desk2 ? selected : intersectTable(selected.point, selected.up, camera);
    if (!current2 || current2.point.distance(selected.point) > 0.13 * selected.depth) return false;
    const { point, up, depth } = current2;
    const rotation2 = tableRotation(desk2 ? desk2.right : camera.right, up);
    if (!rotation2) return false;
    stage.setPosition(point);
    stage.setRotation(rotation2);
    stage.rotateLocal(0, api.config().rimYawOffsetDegrees + yaw, 0);
    const heightInMap = camera.getPosition().clone().sub(point).dot(up);
    const scale = desk2 ? desk2.scale : plateScale(heightInMap, api.cameraHeightMeters);
    if (!Number.isFinite(scale) || scale <= 0) return false;
    anchorDepth = depth;
    stage.setLocalScale(scale, scale, scale);
    dish.enabled = true;
    placed = true;
    anchorUp = up.clone();
    api.slow(false);
    return true;
  });
  api.say(hint);
  function frame() {
    if (!api.live()) return;
    try {
      if (video2.readyState < 2 || video2.currentTime === previousTime) {
        next(frame);
        return;
      }
      if (Math.abs(video2.videoWidth / video2.videoHeight - w / h) > 0.03) throw Error("カメラの縦横が変わりました。使う向きに持ってもう一度開始してください。");
      previousTime = video2.currentTime;
      api.mark("camera");
      ctx.drawImage(video2, 0, 0, capture2.width, capture2.height);
      const image = ctx.getImageData(0, 0, capture2.width, capture2.height);
      const raw = alva.findCameraPose(image), now = performance.now();
      if (!finite(raw)) {
        guide?.lost();
        if (hadPose) {
          if (lostAt === null && !placed && hit) api.offer(null);
          lostAt ??= now;
          if (placed) dish.enabled = false;
          if (now - lostAt > 700) {
            gravity.reset();
            clear(true);
            hadPose = false;
          }
          api.say("机の位置を確認中です。置きたい場所を中央に映してください。");
        }
      } else {
        const previousEye = lostAt !== null ? camera.getPosition().clone() : null;
        const previousRotation = lostAt !== null ? camera.getRotation().clone() : null;
        setTrackedCamera(raw, camera);
        if (lostAt !== null) {
          const depth = placed ? anchorDepth : hit?.depth || desk2?.width || (guide ? Math.max(travel, 1e-5) : 0);
          const consistent = hadPose && now - lostAt <= 700 && depth > 0 && previousEye.distance(camera.getPosition()) < 0.18 * depth && quatAgreement(previousRotation, camera.getRotation()) > 0.975;
          if (!consistent) {
            gravity.reset();
            clear(true);
          } else if (placed) {
            dish.enabled = true;
            api.say("少し横へ移動し、皿の位置を確認してください。");
          }
          lostAt = null;
        }
        if (guide) {
          trackingOrigin ??= camera.getPosition().clone();
          travel = Math.max(travel, trackingOrigin.distance(camera.getPosition()));
        }
        lastPoseAt = now;
        hadPose = true;
        api.mark("pose");
        const vertical = gravity.read(tilt.sample, screen.orientation?.angle ?? window.orientation ?? 0, camera, now);
        guide?.frame(capture2, camera, alva.intrinsics, now, vertical);
        if (placed && !desk2 && vertical && anchorUp.dot(vertical) < 0.91) {
          mismatchAt ??= now;
          if (now - mismatchAt >= 650) {
            clear();
            api.say("傾きが変わりました。机をもう一度中央に映してください。");
          }
        } else {
          mismatchAt = null;
          if (placed && !desk2 && vertical) {
            const corrected = anchorUp.clone().lerp(anchorUp, vertical, 0.18).normalize();
            const rotation2 = tableRotation(stage.right, corrected);
            if (rotation2) {
              stage.setRotation(rotation2);
              anchorUp = corrected;
            }
          }
        }
        if (!placed && guide) {
          const candidate3 = desk2 ? deskHit(desk2, camera) : null;
          if (candidate3) api.mark("plane");
          if (candidate3 || hit) {
            hit = candidate3;
            api.offer(hit);
          }
        } else if (!placed && now - scanAt >= 85) {
          scanAt = now;
          let candidate3 = sdkTable(alva.findPlane(90), camera, vertical);
          if (!candidate3 && ref && now - refAt >= 85) candidate3 = patchTable(ref, image, camera, alva.intrinsics, vertical);
          if (!candidate3 && older) candidate3 = patchTable(older, image, camera, alva.intrinsics, vertical);
          if (!ref || now - refAt > 430) {
            older = ref;
            ref = reference(image, camera, alva.intrinsics);
            refAt = now;
          }
          if (candidate3) api.mark("plane");
          const hasNewSensor = tilt.sample && now - tilt.sample.time < 250;
          if (!hasNewSensor || vertical) surface.offer(candidate3, vertical, now);
          const nextHit = hasNewSensor && !vertical ? null : surface.current(vertical, now);
          if (nextHit || nextHit !== hit) {
            hit = nextHit;
            api.offer(hit);
          }
        }
      }
      if (!guide && !placed && !hit && now - scanStart > 6500) {
        api.slow(true);
        api.say(hadPose ? "机の縁や木目を中央に入れて、ゆっくり横へ移動してください。" : "机の角を映して、端末を少し横へ移動してください。");
      } else api.slow(false);
      if (guide) outlineDesk(desk2, camera, !!desk2 && hadPose && lostAt === null && (!placed || !document.getElementById("rating").hidden));
      if (placed) {
        scene.app.render();
        if (dish.enabled && dish.gsplat?.instance?.meshInstance?.instancingCount > 0) api.mark("shown");
      } else if (needsClear) scene.app.render();
      needsClear = placed;
      next(frame);
    } catch (error2) {
      api.fail(error2);
    }
  }
  next(frame);
}

// review:/reviews/torafugu-nabe-set/20261123-brush-alva-scale-v016/metric.mjs
var dot6 = (a, b) => a.reduce((s, n, i) => s + n * b[i], 0);
var mix = (a, b, t) => a.map((n, i) => n + (b[i] - n) * t);
function sampleAt(series, time, limit2, read) {
  const index = series.findIndex((s) => s.time >= time);
  if (index <= 0) return null;
  const a = series[index - 1], b = series[index], dt2 = b.time - a.time;
  return dt2 > 0 && dt2 <= limit2 ? read(a, b, (time - a.time) / dt2) : null;
}
function rotate3(q2, v) {
  const [x2, y2, z2, w] = q2, [a, b, c] = v, tx = 2 * (y2 * c - z2 * b), ty = 2 * (z2 * a - x2 * c), tz = 2 * (x2 * b - y2 * a);
  return [a + w * tx + y2 * tz - z2 * ty, b + w * ty + z2 * tx - x2 * tz, c + w * tz + x2 * ty - y2 * tx];
}
function regress(rows2, minVariation = 0.13) {
  const means = (key3) => [0, 1, 2].map((i) => rows2.reduce((s, row) => s + row[key3][i], 0) / rows2.length);
  const mv = means("visual"), ma = means("inertial");
  let vv = 0, aa = 0, va = 0;
  for (const row of rows2) {
    const v = row.visual.map((x2, i) => x2 - mv[i]), a = row.inertial.map((x2, i) => x2 - ma[i]);
    vv += dot6(v, v);
    aa += dot6(a, a);
    va += dot6(v, a);
  }
  if (aa < rows2.length * minVariation ** 2 || vv <= 1e-12) return null;
  return { gain: va / vv, quality: va * va / (vv * aa) };
}
function motionPortion(rows2) {
  const mean = [0, 0, 0];
  let aa = 0, vv = 0, av = 0;
  for (const { visual, inertial } of rows2) {
    aa += dot6(inertial, inertial);
    vv += dot6(visual, visual);
    av += dot6(inertial, visual);
    for (let k = 0; k < 3; k++) mean[k] += inertial[k] / rows2.length;
  }
  if (vv <= 1e-12 || Math.hypot(...mean) < 0.05) return null;
  const quality = av * av / (vv * aa);
  return quality >= 0.975 ? { mean, gain: av / vv, quality } : null;
}
function slideFit(rows2, steps) {
  let start3 = rows2.length - 1;
  while (start3 > 0 && rows2[start3].index - rows2[start3 - 1].index === 3) start3--;
  const run = rows2.slice(Math.max(0, start3, rows2.length - 32));
  const length2 = 4;
  if (run.length < 2 * length2 + Math.floor(2 * steps / 3)) return null;
  const portions = run.slice(length2 - 1).map((_, i) => motionPortion(run.slice(i, i + length2)));
  let best = null;
  for (let j = 0; j < portions.length; j++) {
    const end = portions[j];
    if (!end) continue;
    for (let i = 0; i + length2 <= j; i++) {
      const begin = portions[i];
      if (!begin || run[j].index - run[i + length2 - 1].index <= 2 * steps) continue;
      if (dot6(begin.mean, end.mean) > -0.5 * Math.hypot(...begin.mean) * Math.hypot(...end.mean)) continue;
      const gain = (begin.gain + end.gain) / 2;
      if (!gain || Math.abs(begin.gain - end.gain) > 0.06 * Math.abs(gain)) continue;
      const first = run[i], last = run[j + length2 - 1];
      const travel = Math.abs(gain) * Math.hypot(...last.p.map((x2, k) => x2 - first.p[k]));
      if (travel < 0.018) continue;
      const sequence = run.slice(i, j + length2);
      let signal = 0, error2 = 0;
      for (const row of sequence) {
        signal += dot6(row.inertial, row.inertial);
        const diff = row.inertial.map((x2, k) => x2 - gain * row.visual[k]);
        error2 += dot6(diff, diff);
      }
      const quality = 1 - error2 / signal;
      if (quality >= 0.975 && (!best || quality > best.quality)) best = { gain, quality, travel };
    }
  }
  return best;
}
function curvatureRows(grid, steps, detail) {
  const rows2 = [], halfSeconds = 0.03 * steps;
  for (let i = steps; i + steps < grid.length; i += 3) {
    const window2 = grid.slice(i - steps, i + steps + 1);
    if (window2.some((p) => !p)) {
      if (detail) detail.gapWindows++;
      continue;
    }
    if (window2.some((p) => Math.abs(dot6(p.q, grid[i].q)) < 0.997)) {
      if (detail) detail.rotationWindows++;
      continue;
    }
    const visual = grid[i].p.map((v, k) => (window2[0].p[k] + window2.at(-1).p[k] - 2 * v) / (halfSeconds * halfSeconds));
    const inertial = [0, 0, 0];
    for (let j = 1; j < 2 * steps; j++) {
      const weight = (steps - Math.abs(j - steps)) / (steps * steps);
      for (let k = 0; k < 3; k++) inertial[k] += window2[j].a[k] * weight;
    }
    rows2.push({ visual, inertial, index: i, p: grid[i].p });
  }
  return rows2;
}
function gentleScale(rows2, steps) {
  if (rows2.length < 16 || rows2.some((r, i) => i && r.index - rows2[i - 1].index !== 3)) return null;
  const middle = (rows2[0].index + rows2.at(-1).index) / 2;
  const full = regress(rows2, 0.045);
  if (!full || full.quality < 0.965) return null;
  const tolerance2 = 0.04 * Math.abs(full.gain);
  const corroborated = [middle, middle - 6, middle + 6].some((pivot) => {
    const early = rows2.filter((r) => r.index < pivot - steps), late = rows2.filter((r) => r.index > pivot + steps);
    if (Math.min(early.length, late.length) < 5) return false;
    const a = regress(early, 0.035), b = regress(late, 0.035);
    return a && b && Math.min(a.quality, b.quality) >= 0.965 && Math.abs(a.gain - full.gain) <= tolerance2 && Math.abs(b.gain - full.gain) <= tolerance2 && Math.abs(a.gain - b.gain) <= tolerance2;
  });
  if (!corroborated) return null;
  const first = rows2[0].p;
  const travel = Math.abs(full.gain) * Math.max(...rows2.map((r) => Math.hypot(...r.p.map((x2, k) => x2 - first[k]))));
  return travel >= 0.025 ? full : null;
}
var MetricScale = class {
  constructor() {
    this.diagnostics = { attempts: 0, outcomes: {}, last: [], lastAccepted: null };
    this.reset();
  }
  reset() {
    this.poses = [];
    this.motion = [];
    this.mapMeters = null;
    this.lastTry = -Infinity;
    this.previousSlide = null;
    this.previousGentle = null;
  }
  append(series, row) {
    if (series.length && row.time <= series.at(-1).time) return;
    series.push(row);
    while (series.length && row.time - series[0].time > 5600) series.shift();
  }
  pose(time, p, q2) {
    this.append(this.poses, { time, p, q: q2 });
  }
  acceleration(time, a) {
    this.append(this.motion, { time, a });
  }
  solve(now) {
    if (this.mapMeters || now - this.lastTry < 240) return this.mapMeters;
    this.lastTry = now;
    const log = this.diagnostics;
    log.last = [];
    log.attempts++;
    const count = (reason) => {
      log.outcomes[reason] = (log.outcomes[reason] || 0) + 1;
    };
    if (this.poses.length < 18 || this.motion.length < 22) {
      count("insufficient-samples");
      log.last.push({ reason: "insufficient-samples", poses: this.poses.length, motion: this.motion.length });
      return null;
    }
    let best = null, slide = null, gentle = null;
    for (const offset3 of [0, -60, 60, -120, 120]) {
      const detail = { offsetMs: offset3 };
      const fit8 = this.fit(now, offset3, detail);
      count(detail.reason);
      log.last.push(detail);
      if (fit8 && (!best || fit8.quality > best.quality)) best = { ...fit8, offset: offset3 };
      if (detail.slide && (!slide || detail.slide.quality > slide.quality)) slide = { ...detail.slide, offset: offset3 };
      if (detail.gentle && (!gentle || detail.gentle.quality > gentle.quality)) gentle = { ...detail.gentle, offset: offset3 };
    }
    const previous3 = this.previousSlide;
    if (!best && slide && previous3 && now - previous3.time <= 600 && Math.abs(slide.offset - previous3.offset) <= 60 && Math.abs(slide.gain - previous3.gain) <= 0.04 * Math.abs(slide.gain)) best = { ...slide, method: "single-slide" };
    this.previousSlide = slide ? { ...slide, time: now } : null;
    const last = this.previousGentle;
    if (!best && gentle && last && gentle.end - last.end >= 150 && now - last.time <= 600 && Math.abs(gentle.offset - last.offset) <= 60 && Math.abs(gentle.gain - last.gain) <= 0.03 * Math.abs(gentle.gain)) {
      best = { ...gentle, method: "gentle-two-baselines" };
    }
    this.previousGentle = gentle ? { ...gentle, time: now } : null;
    this.mapMeters = best ? Math.abs(best.gain) : null;
    if (best) log.lastAccepted = { method: best.method || "legacy", offsetMs: best.offset, quality: best.quality, metersPerMapUnit: this.mapMeters };
    return this.mapMeters;
  }
  fit(now, offset3, detail = {}) {
    const reject = (reason) => {
      detail.reason = reason;
      return null;
    };
    const at = (t) => sampleAt(this.poses, t, 155, (a2, b2, f) => ({
      p: mix(a2.p, b2.p, f),
      q: mix(a2.q, dot6(a2.q, b2.q) < 0 ? b2.q.map((x2) => -x2) : b2.q, f)
    }));
    const end = Math.min(this.poses.at(-1).time, this.motion.at(-1).time - offset3);
    const start3 = Math.max(end - 4800, this.poses[0].time + 1, this.motion[0].time - offset3 + 1);
    detail.overlapMs = Math.round(end - start3);
    if (now - end > 350) return reject("stale-input");
    if (end - start3 < 1500) return reject("short-overlap");
    const dt2 = 30, steps = 8, grid = [];
    for (let t = start3; t <= end; t += dt2) {
      const pose = at(t), acc = sampleAt(this.motion, t + offset3, 110, (a2, b2, f) => mix(a2.a, b2.a, f));
      if (!pose || !acc) {
        grid.push(null);
        continue;
      }
      const len = Math.hypot(...pose.q), q2 = pose.q.map((n) => n / len);
      grid.push({ p: pose.p, q: q2, a: rotate3(q2, acc) });
    }
    detail.gapWindows = 0;
    detail.rotationWindows = 0;
    const rows2 = curvatureRows(grid, steps, detail);
    detail.rows = rows2.length;
    detail.slide = slideFit(rows2, steps);
    if (end - start3 < 1950) return reject("short-overlap");
    if (rows2.length < 15) return reject("too-few-usable-windows");
    const mid = (rows2[0].index + rows2.at(-1).index) / 2;
    const left = rows2.filter((row) => row.index < mid - steps), right = rows2.filter((row) => row.index > mid + steps);
    if (Math.min(left.length, right.length) < 5) return reject("short-independent-halves");
    const a = regress(left), b = regress(right), scale = regress(rows2);
    if (!a || !b || !scale) {
      const short = gentleScale(rows2, steps);
      if (short) {
        const longSteps = 12, wideRows = curvatureRows(grid, longSteps);
        const long = wideRows.length >= 15 && wideRows.every((r, i) => !i || r.index - wideRows[i - 1].index === 3) && regress(wideRows, 0.045);
        if (long && long.quality >= 0.965 && Math.abs(long.gain - short.gain) <= 0.025 * Math.abs(short.gain)) {
          detail.gentle = { gain: (short.gain + long.gain) / 2, quality: Math.min(short.quality, long.quality), end };
        }
      }
      return reject("low-motion-variation");
    }
    detail.quality = [scale.quality, a.quality, b.quality];
    detail.gains = [scale.gain, a.gain, b.gain];
    if (scale.quality < 0.86 || Math.min(a.quality, b.quality) < 0.79) return reject("poor-motion-match");
    if (Math.sign(a.gain) !== Math.sign(scale.gain) || Math.sign(b.gain) !== Math.sign(scale.gain) || Math.abs(a.gain - b.gain) > 0.16 * Math.abs(scale.gain)) return reject("inconsistent-scale");
    detail.reason = "accepted";
    return scale;
  }
};

// review:/reviews/torafugu-nabe-set/20261128-brush-alva-speed-v043/intervals.mjs
var stepMs = 30;
var dot7 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
function interpolate(series, time, maxGap, cursor, quaternion = false) {
  while (cursor.i + 1 < series.length && series[cursor.i + 1].time < time) cursor.i++;
  const a = series[cursor.i], b = series[cursor.i + 1];
  if (!b || time < a.time || time > b.time || b.time - a.time > maxGap || b.time <= a.time) return null;
  const w = (time - a.time) / (b.time - a.time);
  const mix2 = (v, u, sign2 = 1) => v.map((x2, i) => x2 + w * (sign2 * u[i] - x2));
  if (!quaternion) return mix2(a.a, b.a);
  const sign = a.q.reduce((sum, x2, i) => sum + x2 * b.q[i], 0) < 0 ? -1 : 1;
  const q2 = mix2(a.q, b.q, sign);
  const norm5 = Math.hypot(...q2);
  return norm5 > 0.99 ? { p: mix2(a.p, b.p), q: q2.map((x2) => x2 / norm5) } : null;
}
function cross2(a, b) {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}
function samples(poses, motion, end, historyMs = 3450) {
  const start3 = Math.max(end - historyMs, poses[0].time, motion[0].time);
  const count = Math.floor((end - start3) / stepMs);
  const cp = { i: 0 }, cm = { i: 0 }, grid = [];
  for (let i = count; i >= 0; i--) {
    const t = end - i * stepMs;
    const pose = interpolate(poses, t, 110, cp, true), a = interpolate(motion, t, 80, cm);
    if (!pose || !a) {
      grid.length = 0;
      continue;
    }
    const axis3 = pose.q.slice(0, 3), u = cross2(axis3, a), v = cross2(axis3, u);
    const world3 = a.map((x2, k) => x2 + 2 * (pose.q[3] * u[k] + v[k]));
    grid.push({
      p: pose.p,
      q: pose.q,
      a: world3,
      from: Math.min(poses[cp.i].time, motion[cm.i].time),
      to: Math.max(poses[cp.i + 1].time, motion[cm.i + 1].time)
    });
  }
  const smooth = [];
  for (let i = 3; i < grid.length - 3; i++) {
    const row = { p: [0, 0, 0], a: [0, 0, 0], q: grid[i].q, from: grid[i - 3].from, to: grid[i + 3].to };
    for (let j = -3; j <= 3; j++) {
      const weight = (4 - Math.abs(j)) / 16;
      for (let k = 0; k < 3; k++) {
        row.p[k] += weight * grid[i + j].p[k];
        row.a[k] += weight * grid[i + j].a[k];
      }
    }
    smooth.push(row);
  }
  return smooth;
}
function fitArc(grid, rejected2, checkDrift = false, removeBias = true) {
  function reject(reason) {
    if (rejected2) rejected2(reason);
    return null;
  }
  const last = grid.length - 1, first = grid[0];
  const path = [[0, 0, 0]], velocity = [0, 0, 0], dt2 = stepMs / 1e3;
  for (let i = 1; i <= last; i++) {
    const row = grid[i], prior = grid[i - 1];
    if (Math.abs(row.q.reduce((s, x2, k) => s + x2 * first.q[k], 0)) < 0.997) return reject("rotation");
    const position = velocity.map((v, k) => path[i - 1][k] + dt2 * v + dt2 * dt2 * (2 * prior.a[k] + row.a[k]) / 6);
    for (let k = 0; k < 3; k++) velocity[k] += dt2 * (prior.a[k] + row.a[k]) / 2;
    path.push(position);
  }
  const optical = [], inertial = [], optBias = [0, 0, 0], imuBias = [0, 0, 0];
  let norm5 = 0;
  for (let i = 1; i < last; i++) {
    const u = i / last, basis = u * (1 - u);
    const op = grid[i].p.map((x2, k) => x2 - first.p[k] - u * (grid[last].p[k] - first.p[k]));
    const im = path[i].map((x2, k) => x2 - u * path[last][k]);
    optical.push(op);
    inertial.push(im);
    norm5 += basis * basis;
    for (let k = 0; k < 3; k++) {
      optBias[k] += basis * op[k];
      imuBias[k] += basis * im[k];
    }
  }
  let vv = 0, aa = 0, va = 0, driftNorm = 0;
  const visualDrift = [0, 0, 0], sensorDrift = [0, 0, 0];
  for (let i = 0; i < optical.length; i++) {
    const u = (i + 1) / last, w = removeBias ? u * (1 - u) / norm5 : 0;
    const op = optical[i].map((x2, k) => x2 - w * optBias[k]);
    const im = inertial[i].map((x2, k) => x2 - w * imuBias[k]);
    vv += dot7(op, op);
    aa += dot7(im, im);
    va += dot7(op, im);
    if (checkDrift) {
      const cubic = u * (1 - u) * (2 * u - 1);
      driftNorm += cubic * cubic;
      for (let k = 0; k < 3; k++) {
        visualDrift[k] += cubic * op[k];
        sensorDrift[k] += cubic * im[k];
      }
    }
  }
  if (aa / optical.length < 15e-4 ** 2 || vv < 1e-10) return reject("low-variation");
  const gain = va / vv, quality = va * va / (aa * vv);
  const travel = Math.abs(gain) * Math.max(...grid.map((r) => Math.hypot(...r.p.map((x2, k) => x2 - first.p[k]))));
  if (!(quality >= 0.97)) return reject("weak-agreement");
  if (!(travel >= 0.018)) return reject("small-travel");
  let driftGain = null;
  if (checkDrift) {
    const v = vv - dot7(visualDrift, visualDrift) / driftNorm;
    const a = aa - dot7(sensorDrift, sensorDrift) / driftNorm;
    const c = va - dot7(visualDrift, sensorDrift) / driftNorm;
    if (v > 1e-10 && a / optical.length >= 15e-4 ** 2 && c * c >= 0.98 * v * a && Math.abs(c / v - gain) <= 0.02 * Math.abs(gain)) driftGain = c / v;
  }
  return { gain, quality, driftGain };
}
function fitBrakePair(grid, poses, length2) {
  const gapSteps = 11;
  const span2 = 2 * length2 + gapSteps - 1;
  if (grid.length < span2) return null;
  const rows2 = grid.slice(-span2), first = rows2.slice(0, length2), last = rows2.slice(-length2);
  if (first.at(-1).to >= last[0].from) return null;
  const means = [first, last].map((clip) => {
    const sum = [0, 0, 0];
    for (const row of clip) for (let k = 0; k < 3; k++) sum[k] += row.a[k] / clip.length;
    return sum;
  });
  const magnitudes = means.map((a2) => Math.hypot(...a2));
  if (Math.min(...magnitudes) < 0.12 || dot7(means[0], means[1]) > -0.7 * magnitudes[0] * magnitudes[1]) return null;
  const a = fitArc(first, null, false, false), b = fitArc(last, null, false, false);
  if (!a || !b || Math.min(a.quality, b.quality) < 0.985) return null;
  const axisA = sweepAxis(first), axisB = sweepAxis(last);
  if (!axisA || !axisB || Math.abs(dot7(axisA, axisB)) < Math.cos(Math.PI / 6)) return null;
  const whole = fitArc(rows2);
  if (!whole || whole.quality < 0.985) return null;
  const gains = [a.gain, b.gain, whole.gain];
  if (Math.max(...gains) - Math.min(...gains) > 0.035 * Math.abs(whole.gain)) return null;
  const pair2 = { gain: whole.gain, first: { to: first.at(-1).to }, second: { from: last[0].from } };
  if (!continuousBridge(poses, pair2)) return null;
  return {
    gain: whole.gain,
    quality: Math.min(a.quality, b.quality, whole.quality),
    clipMs: (length2 - 1) * stepMs,
    gapMs: gapSteps * stepMs,
    axis: axisB
  };
}
var AdjacentArcScale = class extends MetricScale {
  reset() {
    super.reset();
    this.lastArc = null;
  }
  solve(now) {
    if (this.mapMeters) return this.mapMeters;
    const due = now - this.lastTry >= 240;
    const original = super.solve(now);
    if (!due || this.poses.length < 35 || this.motion.length < 40) return original;
    const end = Math.min(this.poses.at(-1).time, this.motion.at(-1).time);
    if (now - end > 150) {
      this.lastArc = null;
      return original;
    }
    const grid = samples(this.poses, this.motion, end);
    if (original) {
      const check = grid.length >= 37 ? fitArc(grid) : null;
      if (!check || Math.abs(Math.abs(check.gain) - original) <= 0.045 * original) return original;
      this.mapMeters = null;
      this.diagnostics.lastAccepted = null;
      this.diagnostics.displacementConflicts = (this.diagnostics.displacementConflicts || 0) + 1;
    }
    let best = null;
    for (const length2 of [53, 45, 37]) {
      if (grid.length < 2 * length2 + 1) continue;
      const a = fitArc(grid.slice(-2 * length2 - 1, -length2 - 1)), b = fitArc(grid.slice(-length2));
      if (!a || !b) continue;
      const gain = (a.gain + b.gain) / 2;
      if (Math.abs(a.gain - b.gain) > 0.04 * Math.abs(gain)) continue;
      const quality = Math.min(a.quality, b.quality);
      if (!best || best.quality < quality) best = { gain, quality, end, intervalMs: (length2 - 1) * stepMs };
    }
    const prev = this.lastArc;
    this.lastArc = best;
    if (!best || !prev || end - prev.end < 150 || end - prev.end > 550 || Math.abs(prev.gain - best.gain) > 0.03 * Math.abs(best.gain)) return null;
    this.mapMeters = Math.abs(best.gain);
    this.diagnostics.lastAccepted = {
      method: "two-displacement-arcs",
      metersPerMapUnit: this.mapMeters,
      quality: best.quality,
      intervalMs: best.intervalMs,
      offsetMs: 0
    };
    return this.mapMeters;
  }
};
function continuousBridge(poses, pair2) {
  const start3 = pair2.first.to, stop2 = pair2.second.from;
  if (!poses.length || poses[0].time > start3 || poses.at(-1).time < stop2) return false;
  for (let i = 1; i < poses.length; i++) {
    const a = poses[i - 1], b = poses[i];
    if (b.time < start3) continue;
    if (a.time > stop2) break;
    const dt2 = b.time - a.time;
    const distance2 = Math.hypot(b.p[0] - a.p[0], b.p[1] - a.p[1], b.p[2] - a.p[2]) * Math.abs(pair2.gain);
    const rotation2 = Math.abs(a.q.reduce((sum, v, k) => sum + v * b.q[k], 0));
    if (dt2 <= 0 || dt2 > 110 || distance2 > 0.015 + 1.5 * dt2 / 1e3 || rotation2 < 0.966) return false;
  }
  return true;
}
function sweepAxis(rows2) {
  const start3 = rows2[0].p;
  let axis3 = null, squaredLength = 0;
  for (const row of rows2) {
    const offset3 = row.p.map((v, i) => v - start3[i]);
    const squared = dot7(offset3, offset3);
    if (squared > squaredLength) {
      axis3 = offset3;
      squaredLength = squared;
    }
  }
  return axis3?.map((v) => v / Math.sqrt(squaredLength));
}
function motionLengths(grid) {
  const last = grid.length - 1;
  if (last < 30) return [];
  const speeds = [];
  let peak = 0;
  for (let i = 2; i <= last - 2; i++) {
    const v = grid[i + 2].p.map((x2, k) => x2 - grid[i - 2].p[k]);
    speeds[i] = Math.hypot(...v);
    peak = Math.max(peak, speeds[i]);
  }
  if (!peak) return [];
  const turns = [];
  let change = null;
  for (let i = Math.max(4, last - 62); i <= last - 26; i++) {
    const jerk = (k) => Math.hypot(...grid[k + 2].a.map((v, j) => v - grid[k - 2].a[j]));
    const magnitude = jerk(i);
    if (magnitude > 0.15 && magnitude >= jerk(i - 1) && magnitude > jerk(i + 1) && (!change || change.magnitude < magnitude)) change = { length: last - i + 1, magnitude };
    const ratio = speeds[i] / peak;
    if (ratio > 0.45 || speeds[i] > speeds[i - 1] || speeds[i] >= speeds[i + 1]) continue;
    if (Math.max(...speeds.slice(i + 1, i + 9)) < peak * 0.35) continue;
    turns.push({ length: last - i + 1, ratio });
  }
  const lengths = turns.sort((a, b) => a.ratio - b.ratio).slice(0, 2).map((t) => t.length);
  if (change) lengths.push(change.length);
  return lengths;
}
var MetricScale2 = class extends AdjacentArcScale {
  constructor(extended, elapsed2, useShortWindows = false) {
    super();
    this.extended = extended;
    this.elapsed = elapsed2;
    this.useShortWindows = useShortWindows;
    this.timing = { reasons: {}, windowRejects: {}, expiredWindows: 0, transitions: [], firstUsableMs: null, firstPairMs: null, lock: null };
    if (useShortWindows) this.timing.short = { tested: 0, accepted: 0, firstAcceptedMs: null };
    this.motionTiming = { boundaries: 0, accepted: 0, driftRejected: 0, firstAcceptedMs: null, firstPairMs: null, lock: null };
  }
  note(reason, detail) {
    const log = this.timing;
    const ms2 = this.elapsed();
    const row = log.reasons[reason] ??= { firstMs: ms2, lastMs: ms2, frames: 0 };
    row.lastMs = ms2;
    row.frames++;
    if (this.lastReason !== reason && log.transitions.length < 160)
      log.transitions.push({ ms: ms2, reason, ...detail });
    this.lastReason = reason;
  }
  reset() {
    super.reset();
    this.windowArcs = [];
    this.shortPhase = 0;
    this.brakeConfirmations = [];
    this.lastBrakeCheck = -Infinity;
    this.windowPairs = [];
    this.windowLock = null;
    this.motionArcs = [];
    this.motionPairs = [];
    this.adaptiveLock = null;
    this.longPairs = [];
    this.arcs = [];
    this.pairs = [];
    this.lastSampleEnd = -Infinity;
    this.diagnostics.lastAccepted = null;
  }
  interrupt(reason = "lost-pose") {
    if (this.mapMeters || !this.poses.length && !this.arcs.length) return;
    this.note(reason, { discardedWindows: this.arcs.length });
    const locked = this.adaptiveLock, windowLock = this.windowLock;
    this.reset();
    this.adaptiveLock = locked;
    this.windowLock = windowLock;
    this.diagnostics.intervalBreaks = (this.diagnostics.intervalBreaks || 0) + 1;
  }
  pose(time, p, q2) {
    if (time - this.poses.at(-1)?.time > 110) this.interrupt("pose-gap");
    super.pose(time, p, q2);
  }
  acceleration(time, a) {
    if (time - this.motion.at(-1)?.time > 80) this.interrupt("motion-gap");
    super.acceleration(time, a);
  }
  solve(now) {
    const original = super.solve(now);
    if (original) {
      this.timing.lock ??= { ms: this.elapsed(), ...this.diagnostics.lastAccepted };
      return original;
    }
    if (this.poses.length < 2 || this.motion.length < 2) return null;
    const end = Math.min(this.poses.at(-1).time, this.motion.at(-1).time);
    if (end <= this.lastSampleEnd || now - end > 150) return null;
    this.lastSampleEnd = end;
    const arcEnd = end - 90;
    const maxGap = this.extended ? 4e3 : 2e3;
    const beforePrune = this.arcs.length;
    this.arcs = this.arcs.filter((a) => arcEnd - a.end <= maxGap + 1560);
    this.timing.expiredWindows += beforePrune - this.arcs.length;
    this.longPairs = this.longPairs.filter((p) => end - p.time <= 550);
    this.pairs = this.pairs.filter((p) => end - p.time <= 550);
    const grid = samples(this.poses, this.motion, end, 2160);
    const fixedFits = /* @__PURE__ */ new Map();
    if (!this.adaptiveLock) this.findMotionScale(grid, end, arcEnd, fixedFits);
    if (!this.windowLock && !this.adaptiveLock) this.findWindowScale(grid, end, arcEnd, fixedFits);
    if (this.useShortWindows && !this.windowLock && !this.adaptiveLock && end - this.lastBrakeCheck >= 55) {
      this.lastBrakeCheck = end;
      this.brakeConfirmations = this.brakeConfirmations.filter((p) => end - p.time <= 500);
      const fit8 = fitBrakePair(grid, this.poses, 15) || fitBrakePair(grid, this.poses, 19);
      if (fit8) {
        const confirmed = this.brakeConfirmations.some((previous3) => end - previous3.time >= 150 && Math.abs(previous3.gain - fit8.gain) <= 0.02 * Math.abs(fit8.gain) && Math.abs(dot7(previous3.axis, fit8.axis)) >= Math.cos(Math.PI / 6));
        this.brakeConfirmations.push({ ...fit8, time: end });
        if (confirmed) this.windowLock = {
          ms: this.elapsed(),
          method: "corroborated-braking-clips",
          metersPerMapUnit: Math.abs(fit8.gain),
          quality: fit8.quality,
          gapMs: fit8.gapMs,
          durationsMs: [fit8.clipMs, fit8.clipMs]
        };
      }
    }
    let best = null, extendedBest = null;
    let fitted = false, disjoint = false, eligible = false, lastGap = null;
    for (const length2 of [37, 45, 53]) {
      if (grid.length < length2) continue;
      let failed;
      const cached = fixedFits.get(length2);
      const fit8 = cached ? cached.fit : fitArc(grid.slice(-length2), (reason) => {
        failed = reason;
      });
      if (!fit8) {
        const reason = cached?.failed || failed;
        const row = this.timing.windowRejects[reason] ??= { count: 0, firstMs: this.elapsed(), lastMs: null };
        row.count++;
        row.lastMs = this.elapsed();
        continue;
      }
      const arc = { ...fit8, start: arcEnd - (length2 - 1) * stepMs, end: arcEnd, from: grid.at(-length2).from, to: grid.at(-1).to };
      fitted = true;
      this.timing.firstUsableMs ??= this.elapsed();
      this.diagnostics.fittedWindows = (this.diagnostics.fittedWindows || 0) + 1;
      for (const old of this.arcs) {
        const gap = arc.start - old.end;
        if (gap < 310 || arc.from <= old.to) continue;
        disjoint = true;
        lastGap = gap;
        if (gap > maxGap) continue;
        eligible = true;
        const gain = (old.gain + arc.gain) / 2;
        if (Math.abs(old.gain - arc.gain) > 0.04 * Math.abs(gain)) continue;
        const quality = Math.min(old.quality, arc.quality);
        const pair2 = { gain, quality, time: end, first: old, second: arc };
        if (gap <= 2e3) {
          if (!best || quality > best.quality) best = pair2;
        } else if (!extendedBest || quality > extendedBest.quality) extendedBest = pair2;
      }
      this.arcs.push(arc);
    }
    if (extendedBest && !continuousBridge(this.poses, extendedBest)) {
      extendedBest = null;
      if (!best) {
        this.note("pose-jump-between-windows");
        return null;
      }
    }
    if (!best && !extendedBest) {
      const reason = !fitted ? "no-usable-window" : !disjoint ? "waiting-independent-window" : !eligible ? "interval-too-old" : "scale-disagreement";
      this.note(reason, lastGap == null ? {} : { gapMs: Math.round(lastGap) });
      return null;
    }
    this.timing.firstPairMs ??= this.elapsed();
    this.diagnostics.pairedFrames = (this.diagnostics.pairedFrames || 0) + 1;
    const confirm = (pair2, history4) => {
      if (!pair2) return false;
      const repeated = history4.some((p) => end - p.time >= 150 && Math.abs(p.gain - pair2.gain) <= 0.03 * Math.abs(pair2.gain));
      history4.push(pair2);
      return repeated;
    };
    const standardReady = confirm(best, this.pairs);
    const extendedReady = confirm(extendedBest, this.longPairs);
    if (!standardReady && !extendedReady) {
      this.note("waiting-repeat");
      return null;
    }
    if (!standardReady) best = extendedBest;
    this.mapMeters = Math.abs(best.gain);
    this.diagnostics.lastAccepted = {
      method: standardReady ? "remembered-displacement-arcs" : "extended-displacement-arcs",
      metersPerMapUnit: this.mapMeters,
      quality: best.quality,
      gapMs: Math.round(best.second.start - best.first.end),
      durationsMs: [best.first, best.second].map((a) => Math.round(a.end - a.start)),
      offsetMs: 0
    };
    this.timing.lock ??= { ms: this.elapsed(), ...this.diagnostics.lastAccepted };
    return this.mapMeters;
  }
  findWindowScale(grid, end, arcEnd, fits) {
    const maxGap = this.extended ? 4e3 : 2e3;
    this.windowArcs = this.windowArcs.filter((a) => arcEnd - a.end <= maxGap + 1560);
    this.windowPairs = this.windowPairs.filter((p) => end - p.time <= 550);
    let best = null;
    let lengths = [37, 41, 45, 49, 53];
    if (this.useShortWindows && grid.length >= 31) {
      const shortLength = [31, 33, 35][this.shortPhase];
      this.shortPhase = (this.shortPhase + 1) % 3;
      lengths = [shortLength, ...lengths];
    }
    for (const length2 of lengths) {
      if (length2 < 37 && grid.length < length2) continue;
      if (grid.length < length2) break;
      const short = length2 < 37;
      if (short) this.timing.short.tested++;
      const rows2 = grid.slice(-length2);
      let fit8;
      if (fits.has(length2)) fit8 = fits.get(length2).fit;
      else {
        let failed;
        fit8 = fitArc(rows2, (reason) => {
          failed = reason;
        });
        fits.set(length2, { fit: fit8, failed });
      }
      if (!fit8) continue;
      const axis3 = sweepAxis(rows2);
      if (!axis3) continue;
      if (short) {
        this.timing.short.accepted++;
        this.timing.short.firstAcceptedMs ??= this.elapsed();
      }
      const intermediate = short || length2 === 41 || length2 === 49;
      const arc = {
        gain: fit8.gain,
        quality: fit8.quality,
        axis: axis3,
        intermediate,
        short,
        start: arcEnd - (length2 - 1) * stepMs,
        end: arcEnd,
        from: rows2[0].from,
        to: rows2.at(-1).to
      };
      for (const first of this.windowArcs) {
        const gap = arc.start - first.end;
        if (!(first.intermediate || intermediate) || gap < 310 || gap > maxGap || first.to >= arc.from) continue;
        const alignment = Math.abs(dot7(first.axis, axis3));
        if (alignment < Math.cos(Math.PI / 6)) continue;
        const gain = (first.gain + arc.gain) / 2;
        if (Math.abs(first.gain - arc.gain) > 0.04 * Math.abs(gain)) continue;
        const quality = Math.min(first.quality, arc.quality);
        if (best && best.quality >= quality) continue;
        const pair2 = { gain, quality, time: end, first, second: arc, alignment };
        if (continuousBridge(this.poses, pair2)) best = pair2;
      }
      this.windowArcs.push(arc);
    }
    if (!best) return;
    const confirmed = this.windowPairs.some((p) => end - p.time >= 150 && Math.abs(p.gain - best.gain) <= 0.03 * Math.abs(best.gain) && Math.abs(dot7(p.second.axis, best.second.axis)) >= Math.cos(Math.PI / 6));
    this.windowPairs.push(best);
    if (confirmed) this.windowLock = {
      ms: this.elapsed(),
      method: best.first.short || best.second.short ? "consistent-axis-short-windows" : "consistent-axis-windows",
      metersPerMapUnit: Math.abs(best.gain),
      quality: best.quality,
      axisAgreement: best.alignment,
      gapMs: Math.round(best.second.start - best.first.end),
      durationsMs: [best.first, best.second].map((a) => Math.round(a.end - a.start))
    };
  }
  findMotionScale(grid, end, arcEnd, fixedFits) {
    const durations = motionLengths(grid);
    const stats = this.motionTiming;
    stats.boundaries += new Set(durations).size;
    this.motionArcs = this.motionArcs.filter((a) => arcEnd - a.end <= 5560);
    this.motionPairs = this.motionPairs.filter((p) => end - p.time <= 550);
    let best = null;
    for (const length2 of /* @__PURE__ */ new Set([...durations, 37, 45, 53])) {
      if (length2 > grid.length) continue;
      const adaptive = durations.includes(length2);
      const rows2 = grid.slice(-length2);
      let failed;
      const fit8 = fitArc(rows2, (reason) => {
        failed = reason;
      }, true);
      fixedFits.set(length2, { fit: fit8, failed });
      if (!fit8?.driftGain) {
        if (adaptive && fit8) stats.driftRejected++;
        continue;
      }
      if (adaptive) {
        stats.accepted++;
        stats.firstAcceptedMs ??= this.elapsed();
      }
      const arc = { gain: fit8.driftGain, quality: fit8.quality, adaptive, start: arcEnd - (length2 - 1) * stepMs, end: arcEnd, from: rows2[0].from, to: rows2.at(-1).to };
      const compare3 = (old) => {
        const gap = arc.start - old.end;
        if (gap < 310 || gap > 4e3 || arc.from <= old.to) return;
        const gain = (old.gain + arc.gain) / 2;
        if (Math.abs(old.gain - arc.gain) > 0.04 * Math.abs(gain)) return;
        const quality = Math.min(old.quality, arc.quality);
        if (best && quality <= best.quality) return;
        const pair2 = { gain, quality, time: end, first: old, second: arc };
        if (continuousBridge(this.poses, pair2)) best = pair2;
      };
      for (const old of this.motionArcs) if (adaptive || old.adaptive) compare3(old);
      this.motionArcs.push(arc);
    }
    if (!best) return;
    stats.firstPairMs ??= this.elapsed();
    const repeated = this.motionPairs.some((p) => end - p.time >= 150 && Math.abs(p.gain - best.gain) <= 0.03 * Math.abs(best.gain));
    this.motionPairs.push(best);
    if (repeated) this.adaptiveLock = {
      ms: this.elapsed(),
      method: "motion-boundary-arcs",
      metersPerMapUnit: Math.abs(best.gain),
      quality: best.quality,
      gapMs: Math.round(best.second.start - best.first.end),
      durationsMs: [best.first, best.second].map((a) => Math.round(a.end - a.start))
    };
    if (this.adaptiveLock) stats.lock ??= this.adaptiveLock;
  }
};

// review:/reviews/torafugu-nabe-set/20261207-nabe-startup-070-072/startup.mjs
function sameImage(a, b) {
  if (!a || !b || a.width !== b.width || a.height !== b.height) return false;
  const left = a.data, right = b.data;
  for (let i = 0; i < left.length; i += 4093) if (left[i] !== right[i]) return false;
  for (let i = 0; i < left.length; i++) if (left[i] !== right[i]) return false;
  return true;
}
function hasDecodedDetail(image) {
  const pixels = image.data, step3 = 4 * Math.max(1, Math.floor(image.width * image.height / 1024));
  let low = 255, high = 0;
  for (let i = 0; i < pixels.length; i += step3) {
    const value = (pixels[i] + 2 * pixels[i + 1] + pixels[i + 2]) / 4;
    low = Math.min(low, value);
    high = Math.max(high, value);
    if (high - low >= 3) return true;
  }
  return false;
}
function startDecodedFrames({ video: video2, capture: capture2, stats, transform, active, onInput, onCapture, warmReference, onPose, onError }) {
  const ctx = capture2.getContext("2d", { willReadFrequently: true, alpha: false });
  const queue = [];
  const hasVideoCallback = typeof video2.requestVideoFrameCallback === "function";
  let firstNativeInput = true;
  let tracker, callback, stopped = false, lastSeen = -Infinity, lastSent = null;
  let firstImage = null, submittedImage = null, firstAt = -Infinity, submittedAt = -Infinity;
  const canRead = () => !stopped && active() && video2.readyState >= 2 && video2.videoWidth > 0 && video2.videoHeight > 0;
  function readPixels() {
    ctx.drawImage(video2, 0, 0, capture2.width, capture2.height);
    return ctx.getImageData(0, 0, capture2.width, capture2.height);
  }
  function submit() {
    if (stopped || !tracker) return;
    const now = performance.now();
    while (queue.length && now - queue[0].capturedAt > 150) {
      queue.shift();
      stats.dropped++;
    }
    const next = queue.shift();
    if (!next) return;
    onInput();
    if (firstNativeInput) {
      firstNativeInput = false;
      const first = warmReference(next.capturedAt);
      if (first) tracker.findCameraPose(transform(first.image));
    }
    const pose = tracker.findCameraPose(transform(next.image));
    if (pose?.length === 16 && pose.every(Number.isFinite)) onPose(pose, next.capturedAt, tracker.intrinsics);
    lastSent = next.mediaTime;
    submittedImage = next.image;
    submittedAt = next.capturedAt;
    stats.submitted++;
    stats.firstSubmittedSource ??= next.source;
  }
  function enqueue(image, mediaTime, capturedAt, source) {
    if (queue.length === 3) {
      queue.shift();
      stats.dropped++;
    }
    onCapture(image, capturedAt);
    queue.push({ image, mediaTime, capturedAt, source });
    stats.captured++;
    submit();
  }
  function readFirst() {
    if (!canRead() || firstImage || lastSeen !== -Infinity) return;
    try {
      const mediaTime = video2.currentTime, now = performance.now();
      if (!Number.isFinite(mediaTime)) return;
      const frame = readPixels();
      if (!hasDecodedDetail(frame)) return;
      firstImage = frame;
      firstAt = now;
      lastSeen = mediaTime;
      enqueue(frame, mediaTime, now, "decoded");
    } catch (error2) {
      onError(error2);
    }
  }
  function schedule() {
    if (!stopped) callback = hasVideoCallback ? video2.requestVideoFrameCallback(read) : requestAnimationFrame(read);
  }
  function read(now, meta) {
    if (stopped || !active()) return;
    try {
      const mediaTime = meta?.mediaTime ?? video2.currentTime;
      if (canRead() && Number.isFinite(mediaTime) && mediaTime > lastSeen) {
        const capturedAt = meta?.captureTime > 0 && meta.captureTime <= now ? meta.captureTime : now;
        if (now - capturedAt <= 150) {
          const frame = readPixels();
          if (firstImage && now - firstAt <= 150 && sameImage(firstImage, frame)) {
            stats.duplicateFirst = (stats.duplicateFirst || 0) + 1;
          } else {
            firstImage = null;
            enqueue(frame, mediaTime, capturedAt, "presented");
          }
        }
        lastSeen = mediaTime;
      }
    } catch (error2) {
      onError(error2);
      return;
    }
    schedule();
  }
  function finish4() {
    stopped = true;
    video2.removeEventListener("loadeddata", readFirst);
    if (hasVideoCallback) video2.cancelVideoFrameCallback(callback);
    else cancelAnimationFrame(callback);
    queue.length = 0;
    firstImage = null;
    return lastSent;
  }
  function acceptLiveFrame(image) {
    if (!submittedImage) return true;
    if (performance.now() - submittedAt <= 150 && sameImage(submittedImage, image)) return false;
    submittedImage = null;
    return true;
  }
  video2.addEventListener("loadeddata", readFirst, { once: true });
  schedule();
  readFirst();
  return { transform, ctx, finish: finish4, submit, readFirst, acceptLiveFrame, attach(alva) {
    tracker = alva;
    submit();
  } };
}

// review:/reviews/torafugu-nabe-set/20261128-brush-alva-tail-v047/scale-fast.mjs
var zero = () => [0, 0, 0];
var dot8 = (a, b) => a.reduce((s, v, k) => s + v * b[k], 0);
var length = (a) => Math.hypot(...a);
var dist = (a, b) => Math.hypot(...a.map((x2, k) => x2 - b[k]));
function world(q2, v) {
  const [x2, y2, z2, w] = q2, [a, b, c] = v, tx = 2 * (y2 * c - z2 * b), ty = 2 * (z2 * a - x2 * c), tz = 2 * (x2 * b - y2 * a);
  return [a + w * tx + y2 * tz - z2 * ty, b + w * ty + z2 * tx - x2 * tz, c + w * tz + x2 * ty - y2 * tx];
}
function increments(poses, motion, offset3) {
  let cursor = 0;
  const rows2 = [{ ...poses[0] }];
  for (let i = 1; i < poses.length; i++) {
    const prior = poses[i - 1], pose = poses[i], start3 = prior.time + offset3, end = pose.time + offset3;
    const dt2 = end - start3, sign = dot8(prior.q, pose.q) < 0 ? -1 : 1;
    if (dt2 <= 0 || dt2 > 100 || Math.abs(dot8(prior.q, pose.q)) < 0.998) return null;
    while (cursor + 1 < motion.length && motion[cursor + 1].time <= start3) cursor++;
    if (motion[cursor].time > start3) return null;
    const first = cursor, dv = zero(), dx = zero();
    let left = start3;
    while (left < end) {
      const ma = motion[cursor], mb = motion[cursor + 1];
      if (!mb || mb.time <= ma.time || mb.time - ma.time > 65) return null;
      const right = Math.min(mb.time, end);
      const acceleration = (t) => {
        const u = (t - ma.time) / (mb.time - ma.time), w = (t - start3) / dt2;
        const q2 = prior.q.map((v, k) => v + w * (sign * pose.q[k] - v));
        const norm5 = length(q2);
        return world(q2.map((v) => v / norm5), ma.a.map((v, k) => v + u * (mb.a[k] - v)));
      };
      const a = acceleration(left), b = acceleration(right), step3 = (right - left) / 1e3;
      for (let k = 0; k < 3; k++) {
        dx[k] += dv[k] * step3 + step3 * step3 * (2 * a[k] + b[k]) / 6;
        dv[k] += step3 * (a[k] + b[k]) / 2;
      }
      left = right;
      if (left === mb.time && left < end) cursor++;
    }
    rows2.push({ ...pose, dv, dx, imuFrom: first, imuTo: cursor + 1 });
  }
  return rows2;
}
function fit6(rows2, begin, end, removeBias) {
  if (end - begin < 7) return null;
  const duration = (rows2[end].time - rows2[begin].time) / 1e3, n = end - begin + 1;
  const x2 = zero(), v = zero(), data = [], basis = [[], [], []];
  let travel = 0;
  for (let i = begin; i <= end; i++) {
    const row = rows2[i], u = (row.time - rows2[begin].time) / (1e3 * duration);
    if (i > begin) {
      const dt2 = (row.time - rows2[i - 1].time) / 1e3;
      for (let k = 0; k < 3; k++) {
        x2[k] += dt2 * v[k] + row.dx[k];
        v[k] += row.dv[k];
      }
    }
    travel = Math.max(travel, dist(row.p, rows2[begin].p));
    data.push([...row.p, ...x2]);
    basis[0].push(1);
    basis[1].push(u);
    basis[2].push(u * u);
  }
  const terms = removeBias ? 3 : 2;
  for (let j = 0; j < terms; j++) {
    const b = basis[j];
    for (let k = 0; k < j; k++) {
      const c = dot8(b, basis[k]);
      for (let i = 0; i < n; i++) b[i] -= c * basis[k][i];
    }
    const norm5 = length(b);
    if (norm5 < 1e-6) return null;
    for (let i = 0; i < n; i++) b[i] /= norm5;
    const coefficients = [0, 0, 0, 0, 0, 0];
    for (let i = 0; i < n; i++) for (let k = 0; k < 6; k++) coefficients[k] += b[i] * data[i][k];
    for (let i = 0; i < n; i++) for (let k = 0; k < 6; k++) data[i][k] -= b[i] * coefficients[k];
  }
  let pp = 0, aa = 0, pa = 0;
  for (const d of data) for (let k = 0; k < 3; k++) {
    pp += d[k] * d[k];
    aa += d[k + 3] * d[k + 3];
    pa += d[k] * d[k + 3];
  }
  if (pp <= 1e-10 || aa / n < 15e-4 ** 2) return null;
  const gain = pa / pp, quality = pa * pa / (pp * aa);
  if (!Number.isFinite(gain) || Math.abs(gain) * travel < 0.018) return null;
  return { gain, quality, mean: v.map((a) => a / duration) };
}
function pair(rows2, split) {
  const last = rows2.length - 1;
  let start3 = split + 1;
  while (start3 + 1 < last && rows2[start3 + 1].imuFrom <= rows2[split].imuTo) start3++;
  if (start3 >= last || rows2[start3 + 1].imuFrom <= rows2[split].imuTo) return null;
  const first = fit6(rows2, 0, split, false), second = fit6(rows2, start3, last, false);
  if (!first || !second || Math.min(first.quality, second.quality) < 0.985) return null;
  const excitation = dist(first.mean, second.mean);
  if (Math.min(length(first.mean), length(second.mean)) < 0.12 || excitation < 0.32 || excitation < 0.65 * Math.max(length(first.mean), length(second.mean))) return null;
  const whole = fit6(rows2, 0, last, true);
  if (!whole || whole.quality < 0.985) return null;
  const gains = [first.gain, second.gain, whole.gain];
  if (Math.max(...gains) - Math.min(...gains) > 0.035 * Math.abs(whole.gain)) return null;
  for (let i = 1; i <= last; i++) {
    if (dist(rows2[i - 1].p, rows2[i].p) * Math.abs(whole.gain) > 0.015 + 1.5 * (rows2[i].time - rows2[i - 1].time) / 1e3) return null;
  }
  return {
    gain: whole.gain,
    quality: Math.min(first.quality, second.quality, whole.quality),
    split,
    secondStart: start3,
    range: [rows2[0].time, rows2[last].time]
  };
}
function candidate(poses, motion) {
  if (poses.length < 17 || motion.length < 20) return null;
  const latest = motion.at(-1).time;
  const usable = poses.filter((p) => p.time + 35 <= latest && p.time >= latest - 1350 && p.time - 35 >= motion[0].time);
  if (usable.length < 17 || usable.at(-1).time - usable[0].time < 700 || usable.some((p) => Math.abs(dot8(p.q, usable[0].q)) < 0.997)) return null;
  const rows2 = increments(usable, motion, 0);
  if (!rows2) return null;
  const last = rows2.length - 1;
  const middle = (rows2[0].time + rows2[last].time) / 2;
  const split = rows2.findIndex((r) => r.time >= middle);
  if (split < 8) return null;
  let winner = null;
  for (const shift of [0, -0.1, 0.1, -0.18, 0.18]) {
    const pivot = split + Math.round(last * shift);
    if (pivot < 7 || pivot > last - 8) continue;
    const match7 = pair(rows2, pivot);
    if (match7 && (!winner || match7.quality > winner.quality)) winner = match7;
  }
  if (!winner) return null;
  for (const offset3 of [-35, 35]) {
    const shifted = increments(usable, motion, offset3);
    const fitShift = shifted && fit6(shifted, 0, last, true);
    if (!fitShift || fitShift.quality > winner.quality + 0.01 || Math.abs(fitShift.gain / winner.gain - 1) > 0.11) return null;
  }
  return winner;
}
function withFastScale(Parent) {
  return class FastScale extends Parent {
    reset() {
      super.reset();
      this.fastPrevious = [];
      this.fastTime = -Infinity;
    }
    solve(now) {
      const legacy = super.solve(now);
      if (legacy || this.adaptiveLock || this.windowLock) return legacy;
      const end = Math.min(this.poses.at(-1)?.time ?? -Infinity, this.motion.at(-1)?.time ?? -Infinity);
      if (now - end > 150 || end - this.fastTime < 45) return legacy;
      this.fastTime = end;
      const found = candidate(this.poses, this.motion);
      if (!found) return legacy;
      this.fastPrevious = this.fastPrevious.filter((o) => end - o.time <= 500);
      const confirmed = this.fastPrevious.some((old) => end - old.time >= 150 && found.range[1] - old.range[1] >= 150 && Math.abs(old.gain - found.gain) <= 0.02 * Math.abs(found.gain));
      this.fastPrevious.push({ ...found, time: end });
      if (!confirmed) return legacy;
      this.mapMeters = Math.abs(found.gain);
      this.diagnostics.lastAccepted = {
        method: "independent-raw-displacement",
        quality: found.quality,
        metersPerMapUnit: this.mapMeters,
        offsetMs: 0
      };
      return this.mapMeters;
    }
  };
}

// review:/reviews/torafugu-nabe-set/20261129-brush-alva-repeat-v056/early-metric.mjs
var dot9 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
var norm4 = (a) => Math.hypot(...a);
var delta3 = (a, b) => a.map((v, k) => v - b[k]);
var qdot3 = (a, b) => dot9(a, b) + a[3] * b[3];
function rotate4(q2, v) {
  const [x2, y2, z2, w] = q2, [a, b, c] = v;
  const tx = 2 * (y2 * c - z2 * b), ty = 2 * (z2 * a - x2 * c), tz = 2 * (x2 * b - y2 * a);
  return [a + w * tx + y2 * tz - z2 * ty, b + w * ty + z2 * tx - x2 * tz, c + w * tz + x2 * ty - y2 * tx];
}
function trajectory4(poses, imu, lag) {
  let j = 0;
  const v = [0, 0, 0], x2 = [0, 0, 0], rows2 = [{ ...poses[0], x: x2.slice() }];
  for (let i = 1; i < poses.length; i++) {
    const prev = poses[i - 1], p = poses[i], lo = prev.time + lag, hi = p.time + lag;
    const same = qdot3(prev.q, p.q);
    if (hi - lo > 110 || hi <= lo || Math.abs(same) < 0.999) return null;
    while (j + 1 < imu.length && imu[j + 1].time <= lo) j++;
    let t = lo;
    while (t < hi) {
      const a = imu[j], b = imu[j + 1];
      if (!b || a.time > t || b.time - a.time > 65 || b.time <= a.time) return null;
      const end = Math.min(b.time, hi);
      const sample5 = (time) => {
        const u = (time - a.time) / (b.time - a.time), w = (time - lo) / (hi - lo), sign = same < 0 ? -1 : 1;
        const q2 = prev.q.map((val, k) => val + (sign * p.q[k] - val) * w);
        const len = norm4(q2);
        return rotate4(q2.map((val) => val / len), a.a.map((val, k) => val + (b.a[k] - val) * u));
      };
      const g = sample5(t), h = sample5(end), dt2 = (end - t) / 1e3;
      for (let k = 0; k < 3; k++) {
        x2[k] += v[k] * dt2 + dt2 * dt2 * (2 * g[k] + h[k]) / 6;
        v[k] += (g[k] + h[k]) * dt2 / 2;
      }
      t = end;
      if (t === b.time && t < hi) j++;
    }
    rows2.push({ ...p, x: x2.slice() });
  }
  return rows2;
}
function fit7(rows2, from, to) {
  const n = to - from;
  if (n < 6) return null;
  const t0 = rows2[from].time, dt2 = (rows2[to - 1].time - t0) / 1e3;
  let meanU = 0;
  const mp = [0, 0, 0], mx = [0, 0, 0];
  for (let i = from; i < to; i++) {
    const r = rows2[i];
    meanU += (r.time - t0) / 1e3 / n;
    for (let k = 0; k < 3; k++) {
      mp[k] += r.p[k] / n;
      mx[k] += r.x[k] / n;
    }
  }
  let uu = 0, uq = 0, meanQ = 0;
  const vp = [0, 0, 0], vx = [0, 0, 0];
  for (let i = from; i < to; i++) {
    const r = rows2[i], u = (r.time - t0) / 1e3 - meanU, q2 = u * u * 0.5;
    uu += u * u;
    uq += u * q2;
    meanQ += q2 / n;
    for (let k = 0; k < 3; k++) {
      vp[k] += u * (r.p[k] - mp[k]);
      vx[k] += u * (r.x[k] - mx[k]);
    }
  }
  if (!uu) return null;
  let pp = 0, xx = 0, px = 0, qq = 0;
  const qp = [0, 0, 0], qx = [0, 0, 0];
  for (let i = from; i < to; i++) {
    const r = rows2[i], u = (r.time - t0) / 1e3 - meanU, q2 = 0.5 * u * u - meanQ - u * uq / uu;
    for (let k = 0; k < 3; k++) {
      const p = r.p[k] - mp[k] - u * vp[k] / uu, x2 = r.x[k] - mx[k] - u * vx[k] / uu;
      pp += p * p;
      xx += x2 * x2;
      px += p * x2;
      qp[k] += q2 * p;
      qx[k] += q2 * x2;
    }
    qq += q2 * q2;
  }
  if (!pp || !xx || !qq) return null;
  const s = px / pp;
  const variableP = pp - dot9(qp, qp) / qq, variableX = xx - dot9(qx, qx) / qq, variablePX = px - dot9(qp, qx) / qq;
  return {
    s,
    time: dt2,
    signal: Math.sqrt(xx / n),
    error: Math.sqrt(Math.max(0, xx - px * s) / n),
    strength: norm4(qx) / qq,
    a: qx.map((z2) => z2 / qq),
    quality: px * px / (pp * xx),
    free: variablePX / variableP,
    freeSignal: Math.sqrt(Math.max(0, variableX) / n),
    freeQuality: variablePX * variablePX / (variableP * variableX),
    bias: qx.map((z2, k) => (z2 - s * qp[k]) / qq)
  };
}
function observedGain(poses, imu) {
  const rows2 = trajectory4(poses, imu, 0);
  if (!rows2) return null;
  const n = rows2.length, spatial = fit7(rows2, 0, n);
  if (!spatial || spatial.quality < 0.92 || spatial.signal < 3e-3) return null;
  const motion = imu.filter((r) => r.time >= poses[0].time && r.time <= poses.at(-1).time);
  if (!motion.length) return null;
  const peak = motion.reduce((best, r) => dot9(r.a, r.a) > dot9(best.a, best.a) ? r : best);
  const direction = rotate4(poses[0].q, peak.a);
  const magnitude = norm4(direction);
  if (magnitude < 0.24) return null;
  const axis3 = direction.map((v) => v / magnitude);
  const axial = rows2.map((r) => ({ ...r, p: [dot9(r.p, axis3), 0, 0], x: [dot9(r.x, axis3), 0, 0] }));
  const full = fit7(axial, 0, n);
  if (!full || full.quality < 0.994 || full.freeQuality < 0.8 || full.freeSignal < 7e-4 || Math.abs(full.s / spatial.s - 1) > 0.035 || Math.abs(full.free / full.s - 1) > 0.2) return null;
  const cut = Math.floor(n / 3);
  const left = fit7(axial, 0, n - cut), right = fit7(axial, cut, n);
  if (!left || !right || norm4(delta3(left.a, right.a)) < 0.19 || Math.min(left.quality, right.quality) < 0.9 || Math.max(Math.abs(left.s / full.s - 1), Math.abs(right.s / full.s - 1)) > 0.16) return null;
  return { s: full.s, full, axis: axis3, rows: axial };
}
function candidate2(poses, imu) {
  const end = Math.min(poses.at(-1)?.time ?? 0, imu.at(-1)?.time - 35);
  let imuStart = imu[0]?.time;
  for (let i = imu.length - 1; i > 0 && imu[i].time > end - 1420; i--) {
    if (imu[i].time - imu[i - 1].time > 65) {
      imuStart = imu[i].time;
      break;
    }
  }
  const start3 = Math.max(end - 1350, imuStart + 35);
  const p = poses.filter((r) => r.time >= start3 && r.time <= end);
  if (p.length < 14 || p.at(-1).time - p[0].time < 540 || p.some((r) => Math.abs(qdot3(r.q, p[0].q)) < 0.997)) return null;
  const found = observedGain(p, imu);
  if (!found) return null;
  const rows2 = found.rows, n = rows2.length;
  const a = fit7(rows2, 1, n), b = fit7(rows2, 0, n - 1), s = found.s;
  if (Math.max(Math.abs(a.s / found.full.s - 1), Math.abs(b.s / found.full.s - 1)) > 0.025) return null;
  const offsets6 = [];
  for (const lag of [-35, 35]) {
    const shifted = trajectory4(p, imu, lag);
    const g = shifted && fit7(shifted.map((r) => ({ ...r, p: [dot9(r.p, found.axis), 0, 0], x: [dot9(r.x, found.axis), 0, 0] })), 0, n);
    if (!g || g.quality > found.full.quality + 4e-3 || 1 - g.quality < 0.3 * (1 - found.full.quality) && g.quality > found.full.quality + 5e-5) return null;
    offsets6.push(g);
  }
  if (offsets6.some((g) => Math.abs(g.s / s - 1) > 0.095)) {
    const [left, right] = offsets6;
    const rawSlope = right.s - left.s, biasSlope = right.free - left.free;
    if (rawSlope * biasSlope >= 0) return null;
    const w = biasSlope / (biasSlope - rawSlope);
    if (w < 0.2 || w > 0.8) return null;
    const combine2 = (g) => w * g.s + (1 - w) * g.free;
    const gain = combine2(found.full);
    const phases = [left, found.full, right];
    if (phases.some((g) => g.quality < 0.99 || g.freeQuality < 0.91 || g.freeSignal < 12e-4 || Math.abs(combine2(g) / gain - 1) > 0.016) || Math.abs(gain / s - 1) > 0.045) return null;
    return { gain, quality: found.full.quality, end: p.at(-1).time };
  }
  return { gain: s, quality: found.full.quality, end: p.at(-1).time };
}
function withEarlyMetric(Parent) {
  return class EarlyMetric extends Parent {
    reset() {
      super.reset();
      this.earlyChecks = [];
      this.earlyLast = -Infinity;
    }
    solve(now) {
      const keep = super.solve(now);
      if (keep || this.windowLock || this.adaptiveLock) return keep;
      if (this.motion.length < 16 || this.poses.length < 14) return keep;
      const t = Math.min(this.poses.at(-1).time, this.motion.at(-1).time);
      if (now - t > 150 || t - this.earlyLast < 28) return keep;
      this.earlyLast = t;
      const g = candidate2(this.poses, this.motion);
      if (!g) return keep;
      this.earlyChecks = this.earlyChecks.filter((x2) => g.end - x2.end < 350);
      const corroborated = this.earlyChecks.some((x2) => g.end - x2.end >= 100 && Math.abs(x2.gain / g.gain - 1) < 0.02);
      this.earlyChecks.push(g);
      if (!corroborated) return keep;
      this.mapMeters = Math.abs(g.gain);
      this.diagnostics.lastAccepted = { method: "split-trajectory-curvature", quality: g.quality, metersPerMapUnit: this.mapMeters, offsetMs: 0 };
      return this.mapMeters;
    }
  };
}

// review:/reviews/torafugu-nabe-set/20261130-brush-alva-motion-v061/motion-scale.mjs
var step = 20;
var dot10 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
function world2(q2, a) {
  const [x2, y2, z2, w] = q2, [u, v, s] = a;
  const i = 2 * (y2 * s - z2 * v), j = 2 * (z2 * u - x2 * s), k = 2 * (x2 * v - y2 * u);
  return [u + w * i + y2 * k - z2 * j, v + w * j + z2 * i - x2 * k, s + w * k + x2 * j - y2 * i];
}
function sampler(rows2, maxGap) {
  let j = 0;
  return (time, key3) => {
    while (j + 1 < rows2.length - 1 && rows2[j + 1].time < time) j++;
    const a = rows2[j], b = rows2[j + 1];
    if (!a || !b || a.time > time || b.time < time || b.time - a.time > maxGap || a.time >= b.time) return null;
    const f = (time - a.time) / (b.time - a.time);
    const sign = key3 === "q" && a.q.reduce((v2, e, i) => v2 + e * b.q[i], 0) < 0 ? -1 : 1;
    const v = a[key3].map((n, i) => n + (sign * b[key3][i] - n) * f);
    if (key3 !== "q") return v;
    const len = Math.hypot(...v);
    return v.map((n) => n / len);
  };
}
function moments(list) {
  if (list.length < 5) return null;
  let pp = 0, pa = 0, aa = 0;
  const mp = [0, 0, 0], ma = [0, 0, 0];
  for (const { p, a } of list) {
    pp += dot10(p, p);
    pa += dot10(p, a);
    aa += dot10(a, a);
    for (let k = 0; k < 3; k++) {
      mp[k] += p[k];
      ma[k] += a[k];
    }
  }
  const n = list.length, pr = pp - dot10(mp, mp) / n, ar = aa - dot10(ma, ma) / n, cross3 = pa - dot10(mp, ma) / n;
  if (!(pr > 0 && ar > 0 && pp > 0 && aa > 0)) return null;
  return {
    scale: cross3 / pr,
    raw: pa / pp,
    signal: Math.sqrt(ar / n),
    quality: cross3 * cross3 / (ar * pr),
    rawQuality: pa * pa / (aa * pp)
  };
}
function observe(positions, force, span2) {
  const triples = [];
  for (let i = span2 + 1; i + span2 + 1 < positions.length; i += 2) {
    const a = [0, 0, 0], p = [0, 0, 0];
    for (let j = 1 - span2; j < span2; j++) {
      const weight = (span2 - Math.abs(j)) / (span2 * span2);
      for (let k = 0; k < 3; k++) a[k] += force[i + j][k] * weight;
    }
    const h = span2 * step / 1e3;
    for (let k = 0; k < 3; k++) {
      for (const [offset3, w] of [[-1, 0.25], [0, 0.5], [1, 0.25]]) {
        const j = i + offset3;
        p[k] += w * (positions[j - span2][k] - 2 * positions[j][k] + positions[j + span2][k]) / (h * h);
      }
    }
    triples.push({ a, p });
  }
  return triples;
}
function gainAtOffset(p, q2, accelerations, start3, lag) {
  const read = sampler(accelerations, 65), forces = [];
  for (let i = 0; i < p.length; i++) {
    const sample5 = read(start3 + i * step + lag, "a");
    if (!sample5) return null;
    forces.push(world2(q2[i], sample5));
  }
  const right = world2(q2[Math.floor(q2.length / 2)], [1, 0, 0]);
  const lateral = (rows2) => rows2.map(({ a, p: p2 }) => ({ a: [dot10(a, right), 0, 0], p: [dot10(p2, right), 0, 0] }));
  const vectors = observe(p, forces, 10);
  let lateralEnergy = 0, total = 0;
  for (const { a } of vectors) {
    lateralEnergy += dot10(a, right) ** 2;
    total += dot10(a, a);
  }
  if (lateralEnergy < total * 0.68) return null;
  const short = lateral(observe(p, forces, 8)), long = lateral(observe(p, forces, 13));
  const fit8 = moments(long), independent2 = moments(short);
  if (!fit8 || !independent2 || fit8.signal < 0.075 || fit8.quality < 0.965 || fit8.rawQuality < 0.945 || independent2.quality < 0.86 || Math.abs(independent2.scale / fit8.scale - 1) > 0.035 || Math.abs(fit8.raw / fit8.scale - 1) > 0.055) return null;
  const half = Math.floor(short.length / 2);
  const first = moments(short.slice(0, half)), last = moments(short.slice(half));
  if (!first || !last || Math.min(first.signal, last.signal) < 0.035 || Math.min(first.quality, last.quality) < 0.82 || Math.max(Math.abs(first.scale / fit8.scale - 1), Math.abs(last.scale / fit8.scale - 1)) > 0.075) return null;
  return { gain: Math.abs(fit8.scale), lag, quality: fit8.quality };
}
function motionScale(poses, accelerations) {
  if (poses.length < 15 || accelerations.length < 18) return null;
  const end = Math.min(poses.at(-1).time, accelerations.at(-1).time - 60);
  const start3 = Math.max(poses[0].time, accelerations[0].time + 60, end - 1550);
  if (end - start3 < 920) return null;
  const pos = sampler(poses, 105), rot = sampler(poses, 105), p = [], q2 = [];
  for (let t = start3; t <= end; t += step) {
    const v = pos(t, "p"), orientation = rot(t, "q");
    if (!v || !orientation) return null;
    if (q2.length && Math.abs(orientation.reduce((n, x2, k) => n + x2 * q2[0][k], 0)) < 0.993) return null;
    p.push(v);
    q2.push(orientation);
  }
  const fits = [-60, -30, 0, 30, 60].map((lag) => gainAtOffset(p, q2, accelerations, start3, lag)).filter(Boolean).sort((a, b) => b.quality - a.quality);
  const best = fits[0];
  if (!best || !Number.isFinite(best.gain) || best.gain <= 0 || Math.abs(best.lag) === 60 || fits.some((f) => f.quality > best.quality - 0.012 && Math.abs(f.gain / best.gain - 1) > 0.025)) return null;
  return { ...best, end };
}
function withMotionScale(Base) {
  return class MotionScale extends Base {
    reset() {
      super.reset();
      this.motionWitness = null;
      this.lastMotionFit = -Infinity;
    }
    interrupt() {
      super.interrupt();
      this.motionWitness = null;
    }
    solve(now) {
      const prior = super.solve(now);
      if (prior || this.adaptiveLock || this.windowLock || now - this.lastMotionFit < 80) return prior;
      this.lastMotionFit = now;
      if (!this.poses.length || now - this.poses.at(-1).time > 150) return prior;
      const fit8 = motionScale(this.poses, this.motion);
      if (!fit8) return prior;
      const other = this.motionWitness;
      if (!other || fit8.end - other.end > 360 || Math.abs(other.gain / fit8.gain - 1) > 0.022 || Math.abs(other.lag - fit8.lag) > 30) {
        this.motionWitness = fit8;
        return prior;
      }
      if (fit8.end - other.end < 100) return prior;
      this.mapMeters = (other.gain + fit8.gain) / 2;
      this.diagnostics.lastAccepted = { method: "lateral-camera-imu-triples", offsetMs: fit8.lag, quality: fit8.quality, metersPerMapUnit: this.mapMeters };
      return this.mapMeters;
    }
  };
}

// review:/reviews/torafugu-nabe-set/20261130-brush-alva-placement-062-064/joint-scale.mjs
var dt = 0.025;
var step2 = dt * 1e3;
var dot11 = (a, b) => a.reduce((s, x2, k) => s + x2 * b[k], 0);
var zero2 = () => [0, 0, 0];
function bracket(series, t, cursor, maxGap) {
  while (cursor.i + 1 < series.length && series[cursor.i + 1].time < t) cursor.i++;
  const a = series[cursor.i], b = series[cursor.i + 1];
  if (!a || !b || a.time > t || b.time < t || b.time <= a.time || b.time - a.time > maxGap) return null;
  return { a, b, fraction: (t - a.time) / (b.time - a.time) };
}
function interpolate2({ a, b, fraction }, key3, sign = 1) {
  return a[key3].map((x2, k) => x2 + fraction * (sign * b[key3][k] - x2));
}
function rotate5([x2, y2, z2, w], [a, b, c]) {
  const i = 2 * (y2 * c - z2 * b), j = 2 * (z2 * a - x2 * c), k = 2 * (x2 * b - y2 * a);
  return [a + w * i + y2 * k - z2 * j, b + w * j + z2 * i - x2 * k, c + w * k + x2 * j - y2 * i];
}
function alignedSamples(poses, motion, end, lag) {
  const rows2 = [], cp = { i: 0 }, ci = { i: 0 };
  const begin = Math.max(end - 2550, poses[0].time, motion[0].time - lag);
  for (let t = end - Math.floor((end - begin) / step2) * step2; t <= end; t += step2) {
    const pose = bracket(poses, t, cp, 100), imu = bracket(motion, t + lag, ci, 65);
    if (!pose || !imu) {
      rows2.length = 0;
      continue;
    }
    const q2 = interpolate2(pose, "q", dot11(pose.a.q, pose.b.q) < 0 ? -1 : 1);
    const length2 = Math.hypot(...q2);
    if (!(length2 > 0.98)) {
      rows2.length = 0;
      continue;
    }
    const orientation = q2.map((x2) => x2 / length2);
    rows2.push({
      q: orientation,
      p: interpolate2(pose, "p"),
      a: rotate5(orientation, interpolate2(imu, "a")),
      from: Math.min(pose.a.time, imu.a.time),
      to: Math.max(pose.b.time, imu.b.time)
    });
  }
  return rows2;
}
function measureBlock(rows2) {
  const n = rows2.length, velocity = zero2(), x2 = zero2(), sx = zero2(), sp = zero2(), tx = zero2(), tp = zero2();
  const origin = rows2[0].p, trajectory5 = [];
  let tt = 0, meanQ = 0, travel = 0;
  for (let i = 0; i < n; i++) {
    const row = rows2[i], t = (i - (n - 1) / 2) * dt;
    if (Math.abs(dot11(row.q, rows2[0].q)) < 0.998) return null;
    const p = row.p.map((v, k) => v - origin[k]);
    travel = Math.max(travel, Math.hypot(...p));
    for (let k = 0; k < 3; k++) {
      if (i) {
        const a = rows2[i - 1].a[k], b = row.a[k];
        x2[k] += velocity[k] * dt + (2 * a + b) * dt * dt / 6;
        velocity[k] += (a + b) * dt / 2;
      }
      sx[k] += x2[k] / n;
      sp[k] += p[k] / n;
      tx[k] += t * x2[k];
      tp[k] += t * p[k];
    }
    tt += t * t;
    meanQ += t * t / (2 * n);
    trajectory5.push({ p, x: x2.slice(), t });
  }
  let pp = 0, xx = 0, px = 0, qq = 0;
  const pq = zero2(), xq = zero2();
  for (const row of trajectory5) {
    const q2 = row.t * row.t / 2 - meanQ;
    qq += q2 * q2;
    for (let k = 0; k < 3; k++) {
      const p = row.p[k] - sp[k] - tp[k] * row.t / tt, x3 = row.x[k] - sx[k] - tx[k] * row.t / tt;
      pp += p * p;
      xx += x3 * x3;
      px += p * x3;
      pq[k] += p * q2;
      xq[k] += x3 * q2;
    }
  }
  return { pp, xx, px, qq, pq, xq, n, travel };
}
function combine(blocks) {
  const total = { pp: 0, xx: 0, px: 0, qq: 0, n: 0, pq: zero2(), xq: zero2() };
  for (const b of blocks) {
    for (const key3 of ["pp", "xx", "px", "qq", "n"]) total[key3] += b[key3];
    for (let k = 0; k < 3; k++) {
      total.pq[k] += b.pq[k];
      total.xq[k] += b.xq[k];
    }
  }
  const { pp, xx, px, pq, xq, qq, n } = total;
  const vv = pp - dot11(pq, pq) / qq, aa = xx - dot11(xq, xq) / qq, va = px - dot11(pq, xq) / qq;
  if (!(vv > 0 && aa > 0 && qq > 0 && va * va / (vv * aa) > 0.94 && Math.sqrt(aa / n) > 55e-5)) return null;
  const gain = va / vv, bias = xq.map((v, k) => (v - gain * pq[k]) / qq);
  if (!Number.isFinite(gain) || Math.hypot(...bias) > 0.22) return null;
  return { gain, bias, quality: va * va / (vv * aa) };
}
function agrees(b, fit8, tolerance2) {
  const { gain, bias } = fit8;
  const aa = b.xx - 2 * dot11(bias, b.xq) + dot11(bias, bias) * b.qq;
  const va = b.px - dot11(bias, b.pq);
  if (!(aa > 0 && b.pp > 0 && Math.sqrt(aa / b.n) > 5e-4 && b.travel * Math.abs(gain) > 6e-3)) return false;
  const error2 = Math.max(0, aa - 2 * gain * va + gain * gain * b.pp);
  return Math.abs(va / (b.pp * gain) - 1) <= tolerance2 && error2 / aa < 0.085;
}
var ShortMoves = class {
  constructor() {
    this.blocks = [];
    this.confirmations = [];
    this.lastPoseTime = null;
  }
  update(poses, motion, arcs) {
    if (poses.length < 10 || motion.length < 14) return null;
    const end = Math.min(poses.at(-1).time, motion.at(-1).time);
    if (this.lastPoseTime !== null && end - this.lastPoseTime > 230) {
      this.blocks = [];
      this.confirmations = [];
    }
    this.lastPoseTime = end;
    const recentPos = poses.filter((p) => p.time >= end - 1150);
    const recentImu = motion.filter((a) => a.time >= end - 1150);
    if (recentPos.length < 10 || recentImu.length < 12) return null;
    const grid = alignedSamples(recentPos, recentImu, end, 0);
    this.blocks = this.blocks.filter((b) => end - b.end < 5e3);
    this.confirmations = this.confirmations.filter((c) => end - c.end < 1400);
    const fresh = [];
    for (const length2 of [15, 23, 31]) {
      if (grid.length < length2) continue;
      const slice = grid.slice(-length2), info2 = measureBlock(slice);
      if (info2 && Math.sqrt(info2.xx / info2.n) > 56e-5) {
        fresh.push({ ...info2, start: slice[0].from, end: slice.at(-1).to });
      }
    }
    const fits = [];
    const witnesses = [];
    for (const arc of arcs) {
      if (!Number.isFinite(arc.gain) || arc.quality < 0.955 || end - arc.end > 4500) continue;
      const last = witnesses.at(-1);
      if (last && Math.abs(arc.end - last.end) < 90) {
        if (arc.quality > last.quality) witnesses[witnesses.length - 1] = arc;
      } else witnesses.push(arc);
    }
    if (witnesses.length) for (const a of this.blocks) {
      for (const b of fresh) {
        if (a.end >= b.start) continue;
        const fit9 = combine([a, b]);
        if (!fit9 || !agrees(a, fit9, 0.09) || !agrees(b, fit9, 0.09)) continue;
        for (const arc of witnesses) {
          const apart = (x2) => x2.end < arc.from || x2.start > arc.to;
          if (!apart(a) || !apart(b) || Math.abs(arc.gain / fit9.gain - 1) > 0.03) continue;
          fits.push({
            ...fit9,
            gain: (arc.gain + fit9.gain) / 2,
            start: Math.min(a.start, arc.from),
            end: b.end,
            blocks: 3,
            blockMs: b.end - b.start,
            witnessMs: arc.end - arc.start
          });
          break;
        }
      }
    }
    this.blocks.push(...fresh);
    if (!fits.length) return null;
    fits.sort((a, b) => a.gain - b.gain);
    const fit8 = fits[Math.floor(fits.length / 2)];
    if (fits.some((f) => f.quality >= fit8.quality - 8e-3 && Math.abs(f.gain / fit8.gain - 1) > 0.045)) return null;
    const long = alignedSamples(poses, motion, end, 0).slice(-75);
    if (long.length < 53) return null;
    const info = measureBlock(long);
    const span2 = info && combine([info]);
    if (!span2 || Math.abs(span2.gain / fit8.gain - 1) > 0.028) return null;
    const earlier = this.confirmations.find((v) => fit8.end - v.end >= 350 && Math.abs(v.gain / fit8.gain - 1) < 0.022);
    this.confirmations.push(fit8);
    return earlier ? { ...fit8, gain: (fit8.gain + earlier.gain) / 2 } : null;
  }
};
function withJointScale(Baseline) {
  return class JointScale extends Baseline {
    reset() {
      super.reset();
      this.jointLast = -Infinity;
      this.shortMoves = new ShortMoves();
    }
    interrupt() {
      super.interrupt();
      this.jointLast = -Infinity;
      this.shortMoves = new ShortMoves();
    }
    solve(now) {
      const prior = super.solve(now);
      if (prior || this.adaptiveLock || this.windowLock || now - this.jointLast < 105) return prior;
      if (!this.poses.length || now - this.poses.at(-1).time > 150) return prior;
      this.jointLast = now;
      const fit8 = this.shortMoves.update(this.poses, this.motion, this.arcs);
      if (!fit8) return prior;
      this.mapMeters = Math.abs(fit8.gain);
      this.diagnostics.lastAccepted = {
        method: "joint-short-motion-blocks",
        metersPerMapUnit: this.mapMeters,
        blocks: fit8.blocks,
        shortBlockMs: Math.round(fit8.blockMs),
        heldOutMs: Math.round(fit8.witnessMs),
        quality: fit8.quality,
        biasWorld: fit8.bias
      };
      return this.mapMeters;
    }
  };
}
var withMotionScale2 = (Base) => withJointScale(withMotionScale(Base));

// review:/reviews/torafugu-nabe-set/20261129-brush-alva-grain-hold-v060/sweep-seed.mjs
var stride5 = 4;
var radius4 = 2;
var median8 = (values) => values.sort((a, b) => a - b)[Math.floor(values.length / 2)];
function sampleImage2(image) {
  const w = Math.floor(image.width / stride5), h = Math.floor(image.height / stride5);
  const gray = new Uint8Array(w * h), pixels = image.data;
  for (let y2 = 0; y2 < h; y2++) for (let x2 = 0; x2 < w; x2++) {
    const i = ((y2 * stride5 + 1) * image.width + x2 * stride5 + 1) * 4;
    gray[y2 * w + x2] = (pixels[i] + pixels[i + 4] + pixels[i + image.width * 4] + pixels[i + image.width * 4 + 4]) / 4;
  }
  return { gray, w, h };
}
function features2({ gray, w, h }) {
  const result = [];
  for (let by = 0; by < 4; by++) for (let bx = 0; bx < 4; bx++) {
    let best = null, score = 0;
    const cx = Math.round(w * (0.2 + 0.2 * bx)), cy = Math.round(h * (0.2 + 0.2 * by));
    const rx = Math.max(4, Math.floor(w * 0.07)), ry = Math.max(4, Math.floor(h * 0.07));
    for (let y2 = cy - ry; y2 <= cy + ry; y2 += 2) for (let x2 = cx - rx; x2 <= cx + rx; x2 += 2) {
      if (x2 < 7 || x2 > w - 8 || y2 < 7 || y2 > h - 8) continue;
      let xx = 0, xy = 0, yy = 0;
      for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) {
        const at = (y2 + j) * w + x2 + i, gx = gray[at + 1] - gray[at - 1], gy = gray[at + w] - gray[at - w];
        xx += gx * gx;
        yy += gy * gy;
        xy += gx * gy;
      }
      const corner = (xx + yy - Math.hypot(xx - yy, 2 * xy)) / 2;
      if (corner > Math.max(score, 145)) {
        best = { x: x2, y: y2, dx: 0, dy: 0, quadrant: (bx >= 2 ? 1 : 0) + (by >= 2 ? 2 : 0) };
        score = corner;
      }
    }
    if (!best) continue;
    const a = [];
    let sum = 0;
    for (let j = -radius4; j <= radius4; j++) for (let i = -radius4; i <= radius4; i++) {
      const v = gray[(best.y + j) * w + best.x + i];
      a.push(v);
      sum += v;
    }
    best.pattern = a.map((v) => v - sum / a.length);
    best.energy = best.pattern.reduce((s, v) => s + v * v, 0);
    if (best.energy >= 100) result.push(best);
  }
  return result;
}
function match6(feature, { gray, w, h }, dx, dy) {
  let best = -1, second = -1, at = null;
  const scores = [];
  for (let oy = -3; oy <= 3; oy++) for (let ox = -3; ox <= 3; ox++) {
    const x2 = feature.x + dx + ox, y2 = feature.y + dy + oy;
    if (x2 < radius4 || x2 >= w - radius4 || y2 < radius4 || y2 >= h - radius4) continue;
    let sum = 0, energy2 = 0, cross3 = 0, k = 0;
    for (let j = -radius4; j <= radius4; j++) for (let i = -radius4; i <= radius4; i++) {
      const v = gray[(y2 + j) * w + x2 + i];
      sum += v;
      energy2 += v * v;
      cross3 += v * feature.pattern[k++];
    }
    const variance = energy2 - sum * sum / k;
    const score = variance > 75 ? cross3 / Math.sqrt(variance * feature.energy) : -1;
    scores.push({ score, x: x2, y: y2 });
    if (score > best) {
      best = score;
      at = { x: x2, y: y2 };
    }
  }
  if (best < 0.78 || !at) return null;
  for (const item of scores) if (Math.hypot(item.x - at.x, item.y - at.y) > 1.5) second = Math.max(second, item.score);
  if (best - second < 0.055) return null;
  return { dx: at.x - feature.x, dy: at.y - feature.y, feature };
}
function attachSweepSeed(tracker, stats, began, clock2 = () => performance.now()) {
  const native = tracker.findCameraPose.bind(tracker);
  let finished = false, points3 = null, axis3 = null, peak = 0, photo = null, offset3 = { dx: 0, dy: 0 };
  let first = 0, peakAt = 0, last = 0;
  function clear() {
    points3 = null;
    axis3 = null;
    peak = 0;
    photo = null;
    offset3 = { dx: 0, dy: 0 };
  }
  tracker.findCameraPose = function(image) {
    const pose = native(image);
    if (finished) return pose;
    const now = clock2();
    if (pose || now - began > 8e3) {
      finished = true;
      clear();
      return pose;
    }
    if (last && now - last > 260) clear();
    last = now;
    const frame = sampleImage2(image);
    if (!points3) {
      points3 = features2(frame);
      first = now;
      if (points3.length < 6) clear();
      return pose;
    }
    const matches = points3.map((p) => match6(p, frame, p.dx || offset3.dx, p.dy || offset3.dy)).filter(Boolean);
    if (matches.length < 6) {
      clear();
      return pose;
    }
    const dx = median8(matches.map((m) => m.dx)), dy = median8(matches.map((m) => m.dy));
    const good = matches.filter((m) => Math.hypot(m.dx - dx, m.dy - dy) <= 2.5);
    if (good.length < 6 || new Set(good.map((m) => m.feature.quadrant)).size < 3) {
      clear();
      return pose;
    }
    for (const m of good) {
      m.feature.dx = m.dx;
      m.feature.dy = m.dy;
    }
    offset3 = { dx, dy };
    stats.firstWoodMs ??= Math.round(now - began);
    stats.maxTrackedCorners = Math.max(good.length, stats.maxTrackedCorners);
    const length2 = Math.hypot(dx, dy);
    if (!axis3 && length2 >= 3.5) axis3 = [dx / length2, dy / length2];
    if (!axis3) return pose;
    const along = dx * axis3[0] + dy * axis3[1], across = Math.abs(-dx * axis3[1] + dy * axis3[0]);
    if (along > peak + 0.45) {
      peak = along;
      peakAt = now;
      if (!photo) photo = new Uint8ClampedArray(image.data.length);
      photo.set(image.data);
    }
    if (photo && now - first >= 140 && now - peakAt <= 380 && peak >= 4 && peak - along >= 1.35 && across <= Math.max(2.5, peak * 0.5)) {
      finished = true;
      stats.seedTurnMs = Math.round(now - began);
      stats.seedParallaxPx = Math.round(peak * stride5);
      tracker.reset();
      native({ data: photo });
      const present = native(image);
      clear();
      return present;
    }
    if (now - first > 1350) clear();
    return pose;
  };
}

// review:/reviews/torafugu-nabe-set/20261129-brush-alva-repeat-v056/table-texture.mjs
function distribution(data, w, h, channels) {
  const ranges = [], noise = [];
  const value = (x2, y2) => {
    const i = (y2 * w + x2) * channels;
    return channels === 1 ? data[i] : (data[i] + 2 * data[i + 1] + data[i + 2]) * 0.25;
  };
  const dx = Math.max(8, Math.floor(w / 16)), dy = Math.max(8, Math.floor(h / 14));
  for (let y2 = 5; y2 < h - 5; y2 += dy) for (let x2 = 5; x2 < w - 5; x2 += dx) {
    const c = value(x2, y2);
    const area = [c, value(x2 - 4, y2 - 4), value(x2 + 4, y2 - 4), value(x2 - 4, y2 + 4), value(x2 + 4, y2 + 4)];
    ranges.push(Math.max(...area) - Math.min(...area));
    noise.push(Math.abs(4 * c - value(x2 - 1, y2) - value(x2 + 1, y2) - value(x2, y2 - 1) - value(x2, y2 + 1)));
  }
  ranges.sort((a, b) => a - b);
  noise.sort((a, b) => a - b);
  return { contrast: ranges[Math.floor(0.8 * ranges.length)] || 0, noise: (noise[Math.floor(0.5 * noise.length)] || 0) * 0.33 };
}
function createTableFrame(width, height, createGrainFrame2) {
  const standard = createGrainFrame2(width, height), enhanced = new ImageData(width, height);
  const cell2 = 24, cols2 = Math.ceil(width / cell2) + 1, rows2 = Math.ceil(height / cell2) + 1;
  const means = new Float32Array(cols2 * rows2);
  return (image) => {
    const src = image.data, out = enhanced.data, stats = distribution(src, width, height, 4);
    if (stats.contrast >= 13 || stats.noise > Math.max(2.5, stats.contrast * 0.55)) return standard(image);
    const gain = Math.min(6, 28 / Math.max(5, stats.contrast));
    for (let cy = 0; cy < rows2; cy++) for (let cx = 0; cx < cols2; cx++) {
      let n = 0, sum = 0;
      for (let v = -12; v <= 12; v += 6) for (let u = -12; u <= 12; u += 6) {
        const x2 = Math.min(width - 1, Math.max(0, cx * cell2 + u)), y2 = Math.min(height - 1, Math.max(0, cy * cell2 + v));
        const i = (y2 * width + x2) * 4;
        sum += (src[i] + 2 * src[i + 1] + src[i + 2]) * 0.25;
        n++;
      }
      means[cy * cols2 + cx] = sum / n;
    }
    for (let y2 = 0; y2 < height; y2++) {
      const cy = Math.floor(y2 / cell2), ty = y2 / cell2 - cy;
      for (let x2 = 0; x2 < width; x2++) {
        const cx = Math.floor(x2 / cell2), tx = x2 / cell2 - cx, j = cy * cols2 + cx;
        const mean = (1 - ty) * (means[j] * (1 - tx) + means[j + 1] * tx) + ty * (means[j + cols2] * (1 - tx) + means[j + cols2 + 1] * tx);
        const i = (y2 * width + x2) * 4, luma = (src[i] + 2 * src[i + 1] + src[i + 2]) * 0.25;
        out[i] = out[i + 1] = out[i + 2] = 128 + (luma - mean) * gain + (mean - 128) * 0.4;
        out[i + 3] = 255;
      }
    }
    return standard(enhanced);
  };
}
var offsets5 = [[-4, -4], [0, -4], [4, -4], [-4, 0], [0, 0], [4, 0], [-4, 4], [0, 4], [4, 4]];
function centeredPatch(gray, w, x2, y2) {
  const a = offsets5.map(([dx, dy]) => gray[(y2 + dy) * w + x2 + dx]);
  const mean = a.reduce((v, i) => v + i, 0) / a.length;
  return a.map((v) => v - mean);
}
function energy(a) {
  return a.reduce((v, i) => v + i * i, 0);
}
function correlation4(a, b) {
  const ab = a.reduce((v, i, k) => v + i * b[k], 0);
  return ab / Math.sqrt(energy(a) * energy(b)) || 0;
}
function wideTableReference(image, k, camera) {
  const { width: w, height: h, gray } = image;
  const { noise } = distribution(gray, w, h, 1);
  const groups = [], floor = 9 * Math.max(3.5, noise * 2.6) ** 2;
  for (let y2 = -2; y2 <= 2; y2++) for (let x2 = -2; x2 <= 2; x2++) {
    const cx = Math.round(w * (0.5 + x2 * 0.135)), cy = Math.round(h * (0.5 + y2 * 0.135));
    const peaks3 = [];
    for (let oy = -9; oy <= 9; oy += 3) for (let ox = -9; ox <= 9; ox += 3) {
      const u = cx + ox, v = cy + oy;
      if (u < 23 || v < 23 || u >= w - 23 || v >= h - 23) continue;
      const a = centeredPatch(gray, w, u, v), e = energy(a);
      if (e < floor) continue;
      let xx = 0, yy = 0, xy = 0;
      for (const [i, j] of offsets5) {
        const at = (v + j) * w + u + i, gx = gray[at + 1] - gray[at - 1], gy = gray[at + w] - gray[at - w];
        xx += gx * gx;
        yy += gy * gy;
        xy += gx * gy;
      }
      const corner = 0.5 * (xx + yy - Math.hypot(xx - yy, 2 * xy));
      if (corner < floor * 0.05) continue;
      peaks3.push({ u, v, a, e, rank: Math.min(e, 6 * corner) });
    }
    peaks3.sort((a, b) => b.rank - a.rank);
    for (const p of peaks3.slice(0, 4)) {
      let alias = -1;
      for (const d of [6, 10, 14, 18]) {
        for (const [dx, dy] of [[d, 0], [-d, 0], [0, d], [0, -d], [d, d], [-d, d]]) {
          alias = Math.max(alias, correlation4(p.a, centeredPatch(gray, w, p.u + dx, p.v + dy)));
        }
      }
      if (alias > 0.965) continue;
      const taps2 = offsets5.map(([dx, dy], i) => [(p.u + dx - k.cx) / k.fx, (k.cy - p.v - dy) / k.fy, p.a[i]]);
      groups.push({ x: x2, y: y2, e: p.e, taps: taps2 });
      break;
    }
  }
  return { world: camera.getWorldTransform().clone(), groups, originalCount: groups.length };
}

// review:/reviews/torafugu-nabe-set/20261129-brush-alva-repeat-v056/early-plane.mjs
function eligibleViews(refs, now, view, k, depth) {
  const views = [];
  for (const ref of refs) {
    if (!ref.raw || ref.raw.groups.length < 8 || now - ref.time < 60 || now - ref.time > 1100) continue;
    const m = view.clone().mul(ref.raw.world).data;
    const x2 = k.fx * m[12] / depth, y2 = k.fy * m[13] / depth;
    const parallax = Math.hypot(x2, y2);
    if (parallax < 15 || parallax > 120) continue;
    views.push({ raw: ref.raw, m, x: x2, y: y2, parallax });
  }
  views.sort((a, b) => b.parallax - a.parallax);
  const first = views[0];
  if (!first) return null;
  const second = views.find((v) => Math.hypot(v.x - first.x, v.y - first.y) >= 8);
  return second ? [first, second] : null;
}
function makeScorer({ raw, m }, image, k, n) {
  const [tx, ty, tz] = m.subarray(12, 15);
  const planeOffset = n.x * tx + n.y * ty + n.z * tz;
  const groups = raw.groups.map((group) => ({
    x: group.x,
    y: group.y,
    energy: group.e,
    taps: group.taps.map(([x2, y2, weight]) => {
      const rx = m[0] * x2 + m[4] * y2 - m[8], ry = m[1] * x2 + m[5] * y2 - m[9], rz = m[2] * x2 + m[6] * y2 - m[10];
      return [rx, ry, rz, n.x * rx + n.y * ry + n.z * rz, weight];
    })
  }));
  const { width, height, gray } = image;
  return (depth) => {
    const plane = -depth * n.z - planeOffset;
    let sum = 0, good = 0, coverage3 = 0;
    for (const group of groups) {
      let intensity3 = 0, energy2 = 0, cross3 = 0;
      for (const [rx, ry, rz, normal, weight] of group.taps) {
        const distance2 = plane / normal, z2 = -(tz + distance2 * rz);
        if (!(distance2 > 0 && z2 > 0)) {
          energy2 = NaN;
          break;
        }
        const u = k.cx + k.fx * (tx + distance2 * rx) / z2, v = k.cy - k.fy * (ty + distance2 * ry) / z2;
        if (!(u >= 0 && v >= 0 && u < width - 1 && v < height - 1)) {
          energy2 = NaN;
          break;
        }
        const col = Math.floor(u), row = Math.floor(v), p = row * width + col, dx = u - col, dy = v - row;
        const value = (1 - dy) * ((1 - dx) * gray[p] + dx * gray[p + 1]) + dy * ((1 - dx) * gray[p + width] + dx * gray[p + width + 1]);
        intensity3 += value;
        energy2 += value * value;
        cross3 += value * weight;
      }
      const variance = energy2 - intensity3 * intensity3 / group.taps.length;
      if (!(variance > 75)) continue;
      const correlation6 = cross3 / Math.sqrt(variance * group.energy);
      if (correlation6 > 0.72) {
        good++;
        sum += correlation6;
        if (group.x < 0) coverage3 |= 1;
        if (group.x > 0) coverage3 |= 2;
        if (group.y < 0) coverage3 |= 4;
        if (group.y > 0) coverage3 |= 8;
      }
    }
    return coverage3 === 15 && good >= Math.max(7, groups.length * 0.5) ? sum / groups.length : 0;
  };
}
function depthCorrection({ raw, m }, image, k, n, depth) {
  const { width, height, gray } = image, tx = m[12], ty = m[13], tz = m[14], samples2 = [];
  const offset3 = n.x * tx + n.y * ty + n.z * tz;
  function pixel3(x2, y2, d) {
    const rx = m[0] * x2 + m[4] * y2 - m[8], ry = m[1] * x2 + m[5] * y2 - m[9], rz = m[2] * x2 + m[6] * y2 - m[10];
    const length2 = (-d * n.z - offset3) / (n.x * rx + n.y * ry + n.z * rz), z2 = -(tz + length2 * rz);
    return [k.cx + k.fx * (tx + length2 * rx) / z2, k.cy - k.fy * (ty + length2 * ry) / z2];
  }
  for (const g of raw.groups) {
    let similarity = function(dx2, dy2) {
      let sum = 0, sq = 0, cross3 = 0;
      for (const [j, fx, fy, w] of coords) {
        const i = j + dx2 + dy2 * width;
        const c = (1 - fy) * ((1 - fx) * gray[i] + fx * gray[i + 1]) + fy * ((1 - fx) * gray[i + width] + fx * gray[i + width + 1]);
        sum += c;
        sq += c * c;
        cross3 += c * w;
      }
      const e = sq - sum * sum / coords.length;
      return e > 40 ? cross3 / Math.sqrt(e * g.e) : -1;
    };
    const taps2 = g.taps.map(([x3, y3, w]) => [...pixel3(x3, y3, depth), w]);
    if (!taps2.every(([u2, v2]) => u2 >= 5 && v2 >= 5 && u2 < width - 6 && v2 < height - 6)) continue;
    const coords = taps2.map(([u2, v2, w]) => {
      const x3 = Math.floor(u2), y3 = Math.floor(v2);
      return [y3 * width + x3, u2 - x3, v2 - y3, w];
    });
    let peak = -1, dx = 0, dy = 0;
    for (let y3 = -3; y3 <= 3; y3++) for (let x3 = -3; x3 <= 3; x3++) {
      const q2 = similarity(x3, y3);
      if (q2 > peak) {
        dx = x3;
        dy = y3;
        peak = q2;
      }
    }
    if (Math.abs(dx) === 3 || Math.abs(dy) === 3 || peak < 0.84) continue;
    const left = similarity(dx - 1, dy), right = similarity(dx + 1, dy), top = similarity(dx, dy - 1), bottom = similarity(dx, dy + 1);
    const curvX = 2 * peak - left - right, curvY = 2 * peak - top - bottom;
    if (Math.min(curvX, curvY) < 0.045) continue;
    const [u, v] = taps2[4], [x2, y2] = g.taps[4], [nextU, nextV] = pixel3(x2, y2, depth * 1.01);
    samples2.push({
      a: (nextU - u) * 100,
      b: (nextV - v) * 100,
      u: (u - k.cx) / k.fx,
      v: (v - k.cy) / k.fy,
      x: dx + 0.5 * (right - left) / curvX,
      y: dy + 0.5 * (bottom - top) / curvY,
      cell: g.y
    });
  }
  if (samples2.length < 10 || !samples2.some((s) => s.cell === 2) || !samples2.some((s) => s.cell === -2)) return null;
  const means = { a: 0, b: 0, u: 0, v: 0, x: 0, y: 0 };
  for (const s of samples2) for (const key3 of Object.keys(means)) means[key3] += s[key3] / samples2.length;
  let aa = 0, ab = 0, bb = 0, ay = 0, by = 0, ss = 0;
  for (const s of samples2) {
    const a = s.a - means.a, b = s.b - means.b, ru = -(s.v - means.v) * k.fx, rv = (s.u - means.u) * k.fy;
    const dx = s.x - means.x, dy = s.y - means.y;
    aa += a * a + b * b;
    ab += a * ru + b * rv;
    bb += ru * ru + rv * rv;
    ay += a * dx + b * dy;
    by += ru * dx + rv * dy;
    ss += dx * dx + dy * dy;
  }
  if (bb <= 0) return null;
  const information = aa - ab * ab / bb;
  if (information < samples2.length * 9) return null;
  const change = (ay - ab * by / bb) / information, roll = (by - change * ab) / bb;
  const error2 = Math.sqrt(Math.max(0, ss - change * ay - roll * by) / Math.max(1, 2 * samples2.length - 4));
  if (error2 > 0.85 || Math.abs(roll) > 0.013 || Math.abs(change) > 0.12 || Math.hypot(means.x - change * means.a, means.y - change * means.b) > 4.5) return null;
  return { change, error: Math.max(0.18, error2) / Math.sqrt(information) };
}
function refineTableDepth(refs, gray, k, camera, vertical, priorHit, now) {
  if (!vertical || !priorHit || !Number.isFinite(priorHit.depth) || priorHit.depth <= 0 || priorHit.up.dot(vertical) < 0.985) return null;
  const view = camera.getWorldTransform().clone().invert(), normal = view.transformVector(vertical);
  if (normal.z < 0.18) return null;
  const views = eligibleViews(refs, now, view, k, priorHit.depth);
  if (!views) return null;
  const score = views.map((v) => makeScorer(v, gray, k, normal));
  const samples2 = [];
  function evaluate(ratio) {
    const depth2 = priorHit.depth * ratio;
    const a = score[0](depth2), b = score[1](depth2);
    const value = Math.min(a, b) * 0.6 + (a + b) * 0.2;
    const sample5 = { ratio, a, b, value };
    samples2.push(sample5);
    return sample5;
  }
  let best = evaluate(1);
  for (const offset3 of [-0.3, -0.2, -0.15, -0.12, -0.09, -0.06, -0.03, 0.03, 0.06, 0.09, 0.12, 0.15, 0.2, 0.3]) {
    const sample5 = evaluate(1 + offset3);
    if (sample5.value > best.value) best = sample5;
  }
  if (Math.abs(best.ratio - 1) > 0.205 || best.value < 0.48) return null;
  const coarse = best.ratio;
  for (const offset3 of [-0.02, -0.01, 0.01, 0.02]) {
    const sample5 = evaluate(coarse + offset3);
    if (sample5.value > best.value) best = sample5;
  }
  const aBest = samples2.reduce((a, b) => a.a > b.a ? a : b), bBest = samples2.reduce((a, b) => a.b > b.b ? a : b);
  if (Math.min(best.a, best.b) < 0.48 || Math.abs(aBest.ratio - bBest.ratio) > 0.035 || samples2.some((s) => Math.abs(s.ratio - best.ratio) > 0.055 && s.value > best.value - 0.045)) return null;
  let depth = priorHit.depth * best.ratio;
  const corrections = views.map((v) => depthCorrection(v, gray, k, normal, depth));
  if (corrections.every(Boolean)) {
    const [a, b] = corrections;
    if (Math.abs(a.change - b.change) > Math.max(0.045, 3 * Math.hypot(a.error, b.error))) return null;
    if (Math.max(a.error, b.error) < 0.025) {
      const wa = 1 / (a.error * a.error), wb = 1 / (b.error * b.error);
      depth *= 1 + (wa * a.change + wb * b.change) / (wa + wb);
    }
  }
  return {
    point: camera.getPosition().clone().add(camera.forward.clone().mulScalar(depth)),
    up: vertical.clone(),
    depth,
    visual: true,
    multiview: true,
    referenceCount: 2,
    parallaxPx: views.map((v) => v.parallax / best.ratio),
    score: best.value
  };
}
function projectObservedPlane(plane, camera, now, intersect) {
  if (!plane || now - plane.matched > 240 || now - plane.observed > 2e3 || camera.forward.dot(plane.forward) < 0.976) return null;
  const hit = intersect(plane.point, plane.up, camera);
  if (!hit || camera.getPosition().distance(plane.eye) > 0.19 * hit.depth || hit.point.distance(plane.point) > 0.2 * hit.depth) return null;
  return hit;
}

// review:/reviews/torafugu-nabe-set/20261129-brush-alva-grain-hold-v060/grain-plane.mjs
function photographedCamera(ref) {
  const world3 = ref.raw.world;
  const eye = world3.getTranslation(new pc.Vec3());
  const forward = world3.transformVector(new pc.Vec3(0, 0, -1)).normalize();
  return { getWorldTransform: () => world3, getPosition: () => eye, forward };
}
function needsReference(refs, camera, k, depth, now) {
  const last = refs.at(-1);
  if (!last || now - last.time > 140) return true;
  if (now - last.time < 85 || !last.raw || !(depth > 0)) return false;
  const m = camera.getWorldTransform().clone().invert().mul(last.raw.world).data;
  return Math.hypot(k.fx * m[12], k.fy * m[13]) / depth >= 8;
}
var PhotographedPlane = class {
  constructor(stats) {
    this.stats = stats;
    this.clear();
  }
  clear() {
    this.views = [];
    this.lastMatch = -Infinity;
    this.visible = false;
  }
  set(root, hit, refs, gray, k, camera, now) {
    this.clear();
    this.views = [root];
    this.lastMatch = now;
    this.visible = true;
    let best = null, bestDistance = 0;
    for (const ref of refs) {
      if (!ref.raw || ref.raw.groups.length < 8 || now - ref.time > 1100) continue;
      const other = photographedCamera(ref);
      const d = other.getPosition().distance(root.eye) / hit.depth;
      if (d < 0.012 || d > 0.17 || d <= bestDistance || other.forward.dot(root.forward) < 0.98) continue;
      const projected = intersectTable(hit.point, hit.up, other);
      if (!projected || projected.point.distance(hit.point) > 0.16 * hit.depth) continue;
      const saved2 = rememberPlane(projected, other, root.meters, ref.raw, now);
      if (saved2 && sameTexture(saved2, gray, k, camera)) {
        best = saved2;
        bestDistance = d;
      }
    }
    if (best) {
      this.views.push(best);
      this.stats.secondaryViews++;
    }
  }
  match(gray, k, camera, now) {
    if (!this.views.length) return null;
    const gap = now - this.lastMatch;
    if (gap < 0 || gap > 450) {
      this.clear();
      return null;
    }
    for (let i = 0; i < this.views.length; i++) {
      const view = this.views[i];
      const current2 = { ...view, observed: now, matched: now };
      if (!projectObservedPlane(current2, camera, now, intersectTable) || !sameTexture(view, gray, k, camera)) continue;
      if (i) this.stats.secondaryMatches++;
      if (!this.visible) this.stats.reacquisitions++;
      this.lastMatch = now;
      this.visible = true;
      return current2;
    }
    this.visible = false;
    return null;
  }
};

// review:/reviews/torafugu-nabe-set/20261130-brush-alva-motion-v061/table-witness.mjs
var TableWitness = class extends PhotographedPlane {
  clear() {
    super.clear();
    this.pair = null;
  }
  set(root, hit, refs, gray, k, camera, now) {
    super.set(root, hit, refs, gray, k, camera, now);
    const other = this.views[1];
    if (other && hit.referenceCount >= 2 && Math.min(...hit.parallaxPx) >= 15 && root.eye.distance(other.eye) * k.fx / hit.depth >= 15) {
      this.pair = { root, other, time: now };
    }
  }
  beforeReady(current2, gray, k, camera, vertical, now) {
    if (current2 && now - this.views[0]?.observed <= 2e3 && projectObservedPlane(current2, camera, now, intersectTable) && sameTexture(current2, gray, k, camera)) {
      current2.matched = this.lastMatch = now;
      return current2;
    }
    const pair2 = this.pair;
    if (!pair2 || now - pair2.time > 9e3 || !vertical || pair2.root.up.dot(vertical) < 0.99) return null;
    for (const view of [pair2.root, pair2.other]) {
      const fresh = { ...view, observed: now, matched: now };
      if (!projectObservedPlane(fresh, camera, now, intersectTable) || !sameTexture(view, gray, k, camera)) return null;
    }
    this.lastMatch = now;
    this.visible = true;
    this.stats.preReadyPairMatches++;
    return { ...pair2.root, observed: now, matched: now };
  }
};

// review:/reviews/torafugu-nabe-set/20261130-brush-alva-motion-v061/multiview-depth.mjs
function radialBaseline(m, k, raw) {
  let sum = 0;
  for (const group of raw.groups) {
    const [x2, y2] = group.taps[4];
    sum += (k.fx * x2) ** 2 + (k.fy * y2) ** 2;
  }
  return m[14] * Math.sqrt(sum / raw.groups.length);
}
function eligibleViews2(refs, now, view, k, depth) {
  const views = [];
  for (const ref of refs) {
    if (!ref.raw || ref.raw.groups.length < 8 || now - ref.time < 60 || now - ref.time > 1100) continue;
    const m = view.clone().mul(ref.raw.world).data;
    const x2 = k.fx * m[12] / depth, y2 = k.fy * m[13] / depth;
    const radial = radialBaseline(m, k, ref.raw) / depth;
    const parallax = Math.hypot(x2, y2, radial);
    if (parallax < 15 || parallax > 120) continue;
    views.push({ raw: ref.raw, m, x: x2, y: y2, radial, parallax });
  }
  views.sort((a, b) => b.parallax - a.parallax);
  const first = views[0];
  if (!first) return null;
  const second = views.find((v) => Math.hypot(v.x - first.x, v.y - first.y, v.radial - first.radial) >= 8);
  return second ? [first, second] : null;
}
function makeScorer2({ raw, m }, image, k, n) {
  const [tx, ty, tz] = m.subarray(12, 15);
  const planeOffset = n.x * tx + n.y * ty + n.z * tz;
  const groups = raw.groups.map((group) => ({
    x: group.x,
    y: group.y,
    energy: group.e,
    taps: group.taps.map(([x2, y2, weight]) => {
      const rx = m[0] * x2 + m[4] * y2 - m[8], ry = m[1] * x2 + m[5] * y2 - m[9], rz = m[2] * x2 + m[6] * y2 - m[10];
      return [rx, ry, rz, n.x * rx + n.y * ry + n.z * rz, weight];
    })
  }));
  const { width, height, gray } = image;
  return (depth) => {
    const plane = -depth * n.z - planeOffset;
    let sum = 0, good = 0, coverage3 = 0;
    for (const group of groups) {
      let intensity3 = 0, energy2 = 0, cross3 = 0;
      for (const [rx, ry, rz, normal, weight] of group.taps) {
        const distance2 = plane / normal, z2 = -(tz + distance2 * rz);
        if (!(distance2 > 0 && z2 > 0)) {
          energy2 = NaN;
          break;
        }
        const u = k.cx + k.fx * (tx + distance2 * rx) / z2, v = k.cy - k.fy * (ty + distance2 * ry) / z2;
        if (!(u >= 0 && v >= 0 && u < width - 1 && v < height - 1)) {
          energy2 = NaN;
          break;
        }
        const col = Math.floor(u), row = Math.floor(v), p = row * width + col, dx = u - col, dy = v - row;
        const value = (1 - dy) * ((1 - dx) * gray[p] + dx * gray[p + 1]) + dy * ((1 - dx) * gray[p + width] + dx * gray[p + width + 1]);
        intensity3 += value;
        energy2 += value * value;
        cross3 += value * weight;
      }
      const variance = energy2 - intensity3 * intensity3 / group.taps.length;
      if (!(variance > 75)) continue;
      const correlation6 = cross3 / Math.sqrt(variance * group.energy);
      if (correlation6 > 0.72) {
        good++;
        sum += correlation6;
        if (group.x < 0) coverage3 |= 1;
        if (group.x > 0) coverage3 |= 2;
        if (group.y < 0) coverage3 |= 4;
        if (group.y > 0) coverage3 |= 8;
      }
    }
    return coverage3 === 15 && good >= Math.max(7, groups.length * 0.5) ? sum / groups.length : 0;
  };
}
function depthCorrection2({ raw, m }, image, k, n, depth) {
  const { width, height, gray } = image, tx = m[12], ty = m[13], tz = m[14], samples2 = [];
  const offset3 = n.x * tx + n.y * ty + n.z * tz;
  function pixel3(x2, y2, d) {
    const rx = m[0] * x2 + m[4] * y2 - m[8], ry = m[1] * x2 + m[5] * y2 - m[9], rz = m[2] * x2 + m[6] * y2 - m[10];
    const length2 = (-d * n.z - offset3) / (n.x * rx + n.y * ry + n.z * rz), z2 = -(tz + length2 * rz);
    return [k.cx + k.fx * (tx + length2 * rx) / z2, k.cy - k.fy * (ty + length2 * ry) / z2];
  }
  for (const g of raw.groups) {
    let similarity = function(dx2, dy2) {
      let sum = 0, sq = 0, cross3 = 0;
      for (const [j, fx, fy, w] of coords) {
        const i = j + dx2 + dy2 * width;
        const c = (1 - fy) * ((1 - fx) * gray[i] + fx * gray[i + 1]) + fy * ((1 - fx) * gray[i + width] + fx * gray[i + width + 1]);
        sum += c;
        sq += c * c;
        cross3 += c * w;
      }
      const e = sq - sum * sum / coords.length;
      return e > 40 ? cross3 / Math.sqrt(e * g.e) : -1;
    };
    const taps2 = g.taps.map(([x3, y3, w]) => [...pixel3(x3, y3, depth), w]);
    if (!taps2.every(([u2, v2]) => u2 >= 5 && v2 >= 5 && u2 < width - 6 && v2 < height - 6)) continue;
    const coords = taps2.map(([u2, v2, w]) => {
      const x3 = Math.floor(u2), y3 = Math.floor(v2);
      return [y3 * width + x3, u2 - x3, v2 - y3, w];
    });
    let peak = -1, dx = 0, dy = 0;
    for (let y3 = -3; y3 <= 3; y3++) for (let x3 = -3; x3 <= 3; x3++) {
      const q2 = similarity(x3, y3);
      if (q2 > peak) {
        dx = x3;
        dy = y3;
        peak = q2;
      }
    }
    if (Math.abs(dx) === 3 || Math.abs(dy) === 3 || peak < 0.84) continue;
    const left = similarity(dx - 1, dy), right = similarity(dx + 1, dy), top = similarity(dx, dy - 1), bottom = similarity(dx, dy + 1);
    const curvX = 2 * peak - left - right, curvY = 2 * peak - top - bottom;
    if (Math.min(curvX, curvY) < 0.045) continue;
    const [u, v] = taps2[4], [x2, y2] = g.taps[4], [nextU, nextV] = pixel3(x2, y2, depth * 1.01);
    samples2.push({
      a: (nextU - u) * 100,
      b: (nextV - v) * 100,
      u: (u - k.cx) / k.fx,
      v: (v - k.cy) / k.fy,
      x: dx + 0.5 * (right - left) / curvX,
      y: dy + 0.5 * (bottom - top) / curvY,
      cell: g.y
    });
  }
  if (samples2.length < 10 || !samples2.some((s) => s.cell === 2) || !samples2.some((s) => s.cell === -2)) return null;
  const means = { a: 0, b: 0, u: 0, v: 0, x: 0, y: 0 };
  for (const s of samples2) for (const key3 of Object.keys(means)) means[key3] += s[key3] / samples2.length;
  let aa = 0, ab = 0, bb = 0, ay = 0, by = 0, ss = 0;
  for (const s of samples2) {
    const a = s.a - means.a, b = s.b - means.b, ru = -(s.v - means.v) * k.fx, rv = (s.u - means.u) * k.fy;
    const dx = s.x - means.x, dy = s.y - means.y;
    aa += a * a + b * b;
    ab += a * ru + b * rv;
    bb += ru * ru + rv * rv;
    ay += a * dx + b * dy;
    by += ru * dx + rv * dy;
    ss += dx * dx + dy * dy;
  }
  if (bb <= 0) return null;
  const information = aa - ab * ab / bb;
  if (information < samples2.length * 9) return null;
  const change = (ay - ab * by / bb) / information, roll = (by - change * ab) / bb;
  const error2 = Math.sqrt(Math.max(0, ss - change * ay - roll * by) / Math.max(1, 2 * samples2.length - 4));
  if (error2 > 0.85 || Math.abs(roll) > 0.013 || Math.abs(change) > 0.12 || Math.hypot(means.x - change * means.a, means.y - change * means.b) > 4.5) return null;
  return { change, error: Math.max(0.18, error2) / Math.sqrt(information) };
}
function axialSeed(refs, gray, k, camera, vertical, now) {
  const view = camera.getWorldTransform().clone().invert(), normal = view.transformVector(vertical);
  if (normal.z < 0.18) return null;
  let bestView = null;
  for (const ref of refs) {
    if (!ref.raw || ref.raw.groups.length < 10 || now - ref.time < 100 || now - ref.time > 1e3) continue;
    const m = view.clone().mul(ref.raw.world).data;
    const radial = Math.abs(radialBaseline(m, k, ref.raw));
    const lateral = Math.hypot(k.fx * m[12], k.fy * m[13]);
    if (radial < 1e-5 || radial < lateral || bestView && bestView.radial >= radial) continue;
    bestView = { raw: ref.raw, m, radial };
  }
  if (!bestView) return null;
  const score = makeScorer2(bestView, gray, k, normal), samples2 = [];
  for (let px = 5; px <= 85; px += 2) samples2.push({ px, score: score(bestView.radial / px) });
  const peak = samples2.reduce((a, b) => a.score >= b.score ? a : b);
  if (peak.px === 5 || peak.px === 85 || peak.score < 0.54 || samples2.some((s) => Math.abs(s.px - peak.px) > 4 && s.score > peak.score - 0.09)) return null;
  const depth = bestView.radial / peak.px;
  return { depth, up: vertical.clone(), point: camera.getPosition().clone().add(camera.forward.clone().mulScalar(depth)) };
}
function refineTableDepth2(refs, gray, k, camera, vertical, priorHit, now) {
  if (!vertical || !priorHit || !Number.isFinite(priorHit.depth) || priorHit.depth <= 0 || priorHit.up.dot(vertical) < 0.985) return null;
  const view = camera.getWorldTransform().clone().invert(), normal = view.transformVector(vertical);
  if (normal.z < 0.18) return null;
  const views = eligibleViews2(refs, now, view, k, priorHit.depth);
  if (!views) return null;
  const score = views.map((v) => makeScorer2(v, gray, k, normal));
  const samples2 = [];
  function evaluate(ratio) {
    const depth2 = priorHit.depth * ratio;
    const a = score[0](depth2), b = score[1](depth2);
    const value = Math.min(a, b) * 0.6 + (a + b) * 0.2;
    const sample5 = { ratio, a, b, value };
    samples2.push(sample5);
    return sample5;
  }
  let best = evaluate(1);
  for (const offset3 of [-0.3, -0.2, -0.15, -0.12, -0.09, -0.06, -0.03, 0.03, 0.06, 0.09, 0.12, 0.15, 0.2, 0.3]) {
    const sample5 = evaluate(1 + offset3);
    if (sample5.value > best.value) best = sample5;
  }
  if (Math.abs(best.ratio - 1) > 0.205 || best.value < 0.48) return null;
  const coarse = best.ratio;
  for (const offset3 of [-0.02, -0.01, 0.01, 0.02]) {
    const sample5 = evaluate(coarse + offset3);
    if (sample5.value > best.value) best = sample5;
  }
  const aBest = samples2.reduce((a, b) => a.a > b.a ? a : b), bBest = samples2.reduce((a, b) => a.b > b.b ? a : b);
  if (Math.min(best.a, best.b) < 0.48 || Math.abs(aBest.ratio - bBest.ratio) > 0.035 || samples2.some((s) => Math.abs(s.ratio - best.ratio) > 0.055 && s.value > best.value - 0.045)) return null;
  let depth = priorHit.depth * best.ratio;
  const corrections = views.map((v) => depthCorrection2(v, gray, k, normal, depth));
  if (corrections.every(Boolean)) {
    const [a, b] = corrections;
    if (Math.abs(a.change - b.change) > Math.max(0.045, 3 * Math.hypot(a.error, b.error))) return null;
    if (Math.max(a.error, b.error) < 0.025) {
      const wa = 1 / (a.error * a.error), wb = 1 / (b.error * b.error);
      depth *= 1 + (wa * a.change + wb * b.change) / (wa + wb);
    }
  }
  return {
    point: camera.getPosition().clone().add(camera.forward.clone().mulScalar(depth)),
    up: vertical.clone(),
    depth,
    visual: true,
    multiview: true,
    referenceCount: 2,
    parallaxPx: views.map((v) => v.parallax / best.ratio),
    score: best.value
  };
}

// review:/reviews/torafugu-nabe-set/20261130-brush-alva-placement-062-064/early-table.mjs
var pictures = /* @__PURE__ */ new WeakMap(), checked = /* @__PURE__ */ new WeakMap();
function wideTableReference2(image, k, camera) {
  const ref = wideTableReference(image, k, camera);
  if (ref.groups.length >= 10) pictures.set(ref, image);
  return ref;
}
function needsReference2(refs, camera, k, depth, now) {
  if (needsReference(refs, camera, k, depth, now)) return true;
  const last = refs.at(-1);
  if (!last?.raw || refs.length >= 5 || now - last.time < 80) return false;
  const m = camera.getWorldTransform().clone().invert().mul(last.raw.world).data;
  return Math.hypot(m[12], m[13], m[14]) > 1e-7;
}
function selectViews(refs, camera, now, k) {
  const eligible = refs.filter((ref) => pictures.has(ref.raw) && now - ref.time >= 60 && now - ref.time <= 950);
  if (eligible.length < 2) return null;
  const world3 = camera.getWorldTransform();
  let best = null;
  for (let i = 0; i < eligible.length - 1; i++) {
    const anchor = eligible[i], inv3 = anchor.raw.world.clone().invert();
    const current2 = inv3.clone().mul(world3).data;
    if (current2[10] < 0.975) continue;
    const distance2 = (m) => Math.hypot(k.fx * m[12], k.fy * m[13], 0.26 * k.fx * m[14]);
    const length2 = distance2(current2);
    if (length2 < 1e-6) continue;
    for (const middle of eligible.slice(i + 1)) {
      if (middle.time - anchor.time < 65) continue;
      const mid = inv3.clone().mul(middle.raw.world).data;
      if (mid[10] < 0.975) continue;
      const separation = Math.hypot(k.fx * (current2[12] - mid[12]), k.fy * (current2[13] - mid[13]), 0.26 * k.fx * (current2[14] - mid[14]));
      const shorter = Math.min(length2, distance2(mid), separation);
      if (shorter < length2 * 0.24) continue;
      const rank = shorter * Math.min(16, anchor.raw.groups.length);
      if (!best || rank > best.rank) best = { anchor, middle, inv: inv3, rank, length: length2 };
    }
  }
  return best;
}
function rankedPatches(ref) {
  const sectors = /* @__PURE__ */ new Map();
  for (const g of ref.groups) {
    const inner = Math.max(Math.abs(g.x), Math.abs(g.y)) <= 1;
    const key3 = (inner ? "i" : "o") + (g.x >= 0 ? 1 : 0) + (g.y >= 0 ? 1 : 0);
    const group = sectors.get(key3) || [];
    group.push(g);
    sectors.set(key3, group);
  }
  const groups = [];
  for (const sector of sectors.values()) groups.push(...sector.sort((a, b) => b.e - a.e).slice(0, 2));
  return groups;
}
function projection(anchor, world3, groups, k, normal) {
  const transform = world3.clone().invert().mul(anchor.world).data;
  const [tx, ty, tz] = transform.subarray(12, 15);
  return groups.map((group) => ({
    group,
    taps: group.taps.map(([x2, y2, weight]) => {
      const nx = normal.x * x2 + normal.y * y2 - normal.z;
      if (nx >= -0.04) return null;
      const factor = -normal.z / nx;
      const ax = factor * (transform[0] * x2 + transform[4] * y2 - transform[8]);
      const ay = factor * (transform[1] * x2 + transform[5] * y2 - transform[9]);
      const az = factor * (transform[2] * x2 + transform[6] * y2 - transform[10]);
      return { ax, ay, az, tx, ty, tz, weight };
    })
  }));
}
function correlation5(patch2, image, k, inverseDepth) {
  const { gray, width, height } = image;
  let sum = 0, sq = 0, cross3 = 0;
  for (const ray3 of patch2.taps) {
    if (!ray3) return -1;
    const z2 = -(ray3.az + ray3.tz * inverseDepth);
    if (z2 <= 0) return -1;
    const u = k.cx + k.fx * (ray3.ax + ray3.tx * inverseDepth) / z2, v = k.cy - k.fy * (ray3.ay + ray3.ty * inverseDepth) / z2;
    if (!(u >= 0 && v >= 0 && u < width - 1 && v < height - 1)) return -1;
    const col = Math.floor(u), row = Math.floor(v), dx = u - col, dy = v - row, p = row * width + col;
    const value = (1 - dy) * ((1 - dx) * gray[p] + dx * gray[p + 1]) + dy * ((1 - dx) * gray[p + width] + dx * gray[p + width + 1]);
    sum += value;
    sq += value * value;
    cross3 += value * ray3.weight;
  }
  const variance = sq - sum * sum / patch2.taps.length;
  return variance > 65 ? cross3 / Math.sqrt(variance * patch2.group.e) : -1;
}
function matchPair(refPair, img, k, camera, up) {
  const { anchor, middle, inv: inv3, length: length2 } = refPair;
  const normal = inv3.transformVector(up);
  if (normal.z < 0.22) return null;
  const groups = rankedPatches(anchor.raw);
  const middleImage = pictures.get(middle.raw);
  const mid = projection(anchor.raw, middle.raw.world, groups, k, normal);
  const cur = projection(anchor.raw, camera.getWorldTransform(), groups, k, normal);
  function evaluate(disparity) {
    const invDepth = disparity / length2;
    let matches = 0, leftScore = 0, rightScore = 0, sides = 0, interior = 0, outer = 0;
    for (let i = 0; i < groups.length; i++) {
      const a = correlation5(mid[i], middleImage, k, invDepth);
      const b = correlation5(cur[i], img, k, invDepth);
      leftScore += Math.max(0, a - 0.5);
      rightScore += Math.max(0, b - 0.5);
      if (Math.min(a, b) < 0.81) continue;
      const { x: x2, y: y2 } = groups[i];
      matches++;
      if (x2 < 0) sides |= 1;
      if (x2 > 0) sides |= 2;
      if (y2 < 0) sides |= 4;
      if (y2 > 0) sides |= 8;
      if (Math.max(Math.abs(x2), Math.abs(y2)) <= 1) interior++;
      else outer++;
    }
    return {
      disparity,
      matches,
      left: leftScore / groups.length,
      right: rightScore / groups.length,
      supported: sides === 15 && interior >= 2 && outer >= 3 && matches >= Math.max(7, Math.ceil(groups.length * 0.6)),
      score: Math.min(leftScore, rightScore) / groups.length
    };
  }
  const samples2 = [];
  for (let d = 5; d <= 53; d += 2) samples2.push(evaluate(d));
  const top = samples2.reduce((a, b) => a.score >= b.score ? a : b);
  if (top.score < 0.25 || top.disparity < 9 || top.disparity > 49) return null;
  for (let d = -1.5; d <= 1.5; d += 0.25) if (d !== 0) samples2.push(evaluate(top.disparity + d));
  const best = samples2.reduce((a, b) => a.score >= b.score ? a : b);
  if (!best.supported || samples2.some((s) => Math.abs(s.disparity - best.disparity) > 3 && s.score > best.score - 0.05)) return null;
  const left = samples2.reduce((a, b) => a.left >= b.left ? a : b), right = samples2.reduce((a, b) => a.right >= b.right ? a : b);
  if (Math.abs(left.disparity / right.disparity - 1) > 0.035) return null;
  const depth = length2 / best.disparity;
  const anchorPoint = anchor.raw.world.getTranslation().sub(anchor.raw.world.getZ().mulScalar(depth));
  const forward = camera.forward, denom = forward.dot(up);
  if (denom >= -0.18) return null;
  const currentDepth = anchorPoint.sub(camera.getPosition()).dot(up) / denom;
  if (!(currentDepth > 0 && Number.isFinite(currentDepth))) return null;
  const midTranslation = inv3.clone().mul(middle.raw.world).data;
  const midParallax = Math.hypot(k.fx * midTranslation[12], k.fy * midTranslation[13], 0.26 * k.fx * midTranslation[14]) / depth;
  if (midParallax < 5) return null;
  return {
    point: camera.getPosition().clone().add(forward.clone().mulScalar(currentDepth)),
    up: up.clone(),
    depth: currentDepth,
    visual: true,
    multiview: true,
    referenceCount: 2,
    parallaxPx: [best.disparity, midParallax],
    score: best.score,
    threeFrameGrain: true,
    commonPatches: best.matches
  };
}
function sameGrainPlane(refs, gray, k, camera, vertical, now) {
  if (checked.has(gray)) return checked.get(gray);
  const pair2 = vertical && selectViews(refs, camera, now, k);
  const result = pair2 ? matchPair(pair2, gray, k, camera, vertical) : null;
  checked.set(gray, result);
  return result;
}
function axialSeed2(refs, gray, k, camera, vertical, now) {
  return sameGrainPlane(refs, gray, k, camera, vertical, now) || axialSeed(refs, gray, k, camera, vertical, now);
}
function refineTableDepth3(refs, gray, k, camera, vertical, prior, now) {
  if (prior?.threeFrameGrain) return prior;
  const confirmed = refineTableDepth2(refs, gray, k, camera, vertical, prior, now);
  return confirmed || sameGrainPlane(refs, gray, k, camera, vertical, now);
}
var TableWitness2 = class extends TableWitness {
  set(root, hit, refs, gray, k, camera, now) {
    super.set(root, hit, refs, gray, k, camera, now);
    if (hit.threeFrameGrain) {
      this.stats.threeFrameGrainFits = (this.stats.threeFrameGrainFits || 0) + 1;
      this.stats.lastCommonPatches = hit.commonPatches;
    }
  }
};

// review:/reviews/torafugu-nabe-set/20261125-brush-alva-keep-placement-v036/anchor.mjs
var PlacedAnchor = class {
  constructor(meters, seed3) {
    this.meters = meters;
    this.references = seed3 ? [seed3] : [];
    this.lastSample = -Infinity;
    this.loss = null;
  }
  remember(image, k, camera, stage, now) {
    if (this.loss || now - this.lastSample < 450) return;
    this.lastSample = now;
    const hit = { point: stage.getPosition(), up: stage.up };
    const eye = camera.getPosition(), last = this.references.at(-1);
    if (last && last.eye.distance(eye) * this.meters < 0.035 && last.forward.dot(camera.forward) > 0.99) return;
    const normalDot = hit.up.dot(camera.forward);
    if (normalDot >= -0.12) return;
    const depth = hit.point.clone().sub(eye).dot(hit.up) / normalDot;
    if (depth <= 0 || camera.forward.clone().mulScalar(depth).add(eye).distance(hit.point) * this.meters > 0.16) return;
    const gray = grayscale(image);
    const ref = rememberPlane(hit, camera, this.meters, tabletopReference(gray, k, camera), now);
    if (!ref) return;
    if (this.references.length === 5) this.references.splice(1, 1);
    this.references.push(ref);
  }
  interrupt(now, reason) {
    if (this.loss) {
      if (reason !== "missing-pose") this.loss.verify = true;
      return false;
    }
    this.loss = { since: now, verify: reason !== "missing-pose", lastCheck: -Infinity, firstMatch: null, reference: null };
    return true;
  }
  missing() {
    if (this.loss) {
      this.loss.firstMatch = null;
      this.loss.reference = null;
    }
  }
  recover(image, k, camera, lastGood, now) {
    const loss = this.loss;
    if (!loss) return "tracking";
    const q2 = camera.getRotation(), old = lastGood?.q;
    const close = old && camera.getPosition().distance(lastGood.p) * this.meters < 0.035 && Math.abs(q2.x * old.x + q2.y * old.y + q2.z * old.z + q2.w * old.w) > 0.998;
    if (!loss.verify && close && now - lastGood.time <= 180) {
      this.loss = null;
      return "brief";
    }
    loss.verify = true;
    if (now - loss.lastCheck < 80) return null;
    if (now - loss.lastCheck > 300) {
      loss.reference = null;
      loss.firstMatch = null;
    }
    loss.lastCheck = now;
    const gray = grayscale(image);
    const match7 = this.references.find((ref) => sameTexture(ref, gray, k, camera));
    if (!match7 || match7 !== loss.reference) {
      loss.reference = match7;
      loss.firstMatch = match7 ? now : null;
      return null;
    }
    if (now - loss.firstMatch < 100) return null;
    this.loss = null;
    return "wood-match";
  }
};

// review:/reviews/torafugu-nabe-set/20261123-brush-alva-guide-v015/guide.mjs
var slideMs = 1500;
var restMs = 850;
var cues = {
  aim: ["机を斜め上から映します", "置きたい場所を中央に。レンズからその場所まで約40cmが目安です。"],
  lower: ["カメラをもう少し下へ", "机の面と奥の縁が見える向きに。水平から約45°下が目安です。"],
  lift: ["カメラを少し起こします", "机の奥の縁が入るよう、真上から斜め向きにします。"],
  find: ["机の木目や縁を映します", "向きを保ち、iPhoneを横へ1台分、1〜2秒でゆっくりずらします。"],
  right: ["右へゆっくりずらします", "カメラの向きはそのまま。約1.5秒でスマホ1台分だけ横へ。"],
  left: ["左へゆっくり戻します", "同じ向きのまま、約1.5秒でスマホ1台分だけ戻します。"],
  pause: ["そこで一度止めます", "そのまま同じ場所を映してください。"],
  reacquire: ["置きたい場所をもう一度中央に", "机の木目や縁も入れて、iPhoneを少し横へずらしてください。"],
  loading: ["そのままお待ちください", "表示データを読み込んでいます。"],
  check: ["そのまま机を映してください", "置く位置をもう一度確認しています。"],
  help: ["机の別の場所でも試せます", "木目や縁のある明るい場所を中央に映してください。下の「再試行」「3Dで見る」も選べます。"],
  ready: ["止めて「ここに置く」をタップ", ""]
};
function createGuide() {
  let slideStart = null, lastTable = -Infinity, lastPose = -Infinity, lastReady = -Infinity, tiltSince = 0, tiltCue = "";
  return (now, { pose, table: table2, scale, asset, available, tilt }) => {
    if (pose) lastPose = now;
    if (table2) lastTable = now;
    let correction2 = "";
    if (tilt && now - tilt.time < 600) {
      const rad2 = Math.PI / 180;
      const down = Math.asin(Math.cos(tilt.beta * rad2) * Math.cos(tilt.gamma * rad2)) / rad2;
      if (down < 18) correction2 = "lower";
      if (down > 75) correction2 = "lift";
    }
    if (correction2 !== tiltCue) {
      tiltCue = correction2;
      tiltSince = now;
    }
    let stage;
    if (available) {
      lastReady = now;
      stage = "ready";
    } else if (now - lastReady < 650) stage = "check";
    else if (tiltCue && now - tiltSince >= 450) stage = tiltCue;
    else if (scale) stage = table2 && !asset ? "loading" : "reacquire";
    else if (now - lastTable > 1e3 || now - lastPose > 650) stage = lastTable === -Infinity ? "find" : "reacquire";
    else {
      slideStart ??= now;
      const elapsed2 = now - slideStart;
      if (elapsed2 < slideMs) stage = "right";
      else if (elapsed2 < slideMs + restMs) stage = "pause";
      else if (elapsed2 < 2 * slideMs + restMs) stage = "left";
      else if (elapsed2 < 2 * (slideMs + restMs)) stage = "pause";
      else stage = "help";
    }
    if (!["right", "left", "pause", "help"].includes(stage)) slideStart = null;
    return stage;
  };
}
function showGuide(stage) {
  const [heading, detail] = cues[stage];
  const box = document.getElementById("instruction");
  if (box.dataset.stage === stage) return;
  box.dataset.stage = stage;
  box.hidden = false;
  document.getElementById("instruction-title").textContent = heading;
  document.getElementById("instruction-detail").textContent = detail;
}

// review:/reviews/torafugu-nabe-set/20261124-brush-alva-grain-v024/grain.mjs
function createGrainFrame(width, height) {
  const stride6 = width + 1;
  const sums = new Uint32Array(stride6 * (height + 1));
  const result = new ImageData(width, height);
  const smallRadius = 1, largeRadius = 7;
  return function trackingFrame(image) {
    const input = image.data, output = result.data;
    output.set(input);
    for (let y2 = 0; y2 < height; y2++) {
      let row = 0;
      const above = y2 * stride6, current2 = above + stride6;
      for (let x2 = 0, pixel3 = 4 * y2 * width; x2 < width; x2++, pixel3 += 4) {
        row += input[pixel3] + 2 * input[pixel3 + 1] + input[pixel3 + 2] >> 2;
        sums[current2 + x2 + 1] = sums[above + x2 + 1] + row;
      }
    }
    for (let y2 = largeRadius; y2 < height - largeRadius; y2++) {
      const s0 = (y2 - smallRadius) * stride6, s1 = (y2 + smallRadius + 1) * stride6;
      const l0 = (y2 - largeRadius) * stride6, l1 = (y2 + largeRadius + 1) * stride6;
      for (let x2 = largeRadius; x2 < width - largeRadius; x2++) {
        const near = (sums[s1 + x2 + 2] - sums[s0 + x2 + 2] - sums[s1 + x2 - 1] + sums[s0 + x2 - 1]) / 9;
        const far = (sums[l1 + x2 + 8] - sums[l0 + x2 + 8] - sums[l1 + x2 - 7] + sums[l0 + x2 - 7]) / 225;
        const detail = near - far, amount = Math.abs(detail);
        if (amount <= 2 || amount >= 36) continue;
        const boost = Math.sign(detail) * Math.min((amount - 2) * 3, 24, (36 - amount) * 2);
        const i = 4 * (y2 * width + x2);
        output[i] += boost;
        output[i + 1] += boost;
        output[i + 2] += boost;
      }
    }
    return result;
  };
}

// review:/reviews/torafugu-nabe-set/20261124-brush-alva-feedback-v028/feedback.mjs
var prompts = {
  deskGrain: ["木目は見えています。机面を探しています", "置きたい木目を枠に入れたまま、スマホを少し横へずらしてください。"],
  move: ["机面を捉えました。大きさを確認中", "画面の向きを保ち、スマホ全体を横にずらしてください。"],
  turn: ["机面を捉えました。向きを保ってください", "手首の向きを保ち、スマホ全体を横へ動かしてください。"],
  match: ["動きを一度捉えました", "同じ木目を映したまま、もう少し横へ動かしてください。"]
};
function recentTurn(poses) {
  const last = poses.at(-1);
  if (!last) return false;
  for (let i = poses.length - 2; i >= 0 && last.time - poses[i].time <= 800; i--) {
    const q2 = poses[i].q;
    if (Math.abs(q2.reduce((sum, x2, k) => sum + x2 * last.q[k], 0)) < 0.997) return true;
  }
  return false;
}
function placementCue({ available, waiting, tiltCue, side, grain, arc, turn }) {
  if (available) return "ready";
  if (["startup", "frames", "tracking", "sensor", "loading"].includes(waiting)) return waiting;
  if (tiltCue === "lift" || tiltCue === "lower") return tiltCue;
  if (waiting === "surface") {
    if (side && side !== "noDetail") return side;
    return grain ? "deskGrain" : side || "surface";
  }
  if (waiting === "scale") return arc ? "match" : turn ? "turn" : "move";
  return "contact";
}

// review:/reviews/torafugu-nabe-set/20261124-brush-alva-return-v030/return-guide.mjs
function createReturnGuide() {
  let motion = null;
  return function guide(base, poses, arcs, now, cameraRight) {
    if (!["surface", "deskGrain", "aimLeft", "aimRight", "aimNear", "move", "match"].includes(base)) return base;
    const last = poses.at(-1), first = poses[0];
    if (!last || now - last.time > 180 || !first) return base;
    if (motion && (first.time > motion.end || now - motion.end > 3500)) motion = null;
    if (!motion) {
      const arc = arcs.find((a) => last.time - a.end < 220 && last.time >= a.end);
      if (arc) {
        const start3 = poses.find((p) => p.time >= arc.start);
        const end = poses.find((p) => p.time >= arc.end);
        if (start3 && end) {
          const d = end.p.map((v, i) => v - start3.p[i]);
          const length2 = d.reduce((v, x2) => v + x2 * x2, 0);
          const lateral = d[0] * cameraRight.x + d[1] * cameraRight.y + d[2] * cameraRight.z;
          if (length2 > 0 && lateral * lateral >= 0.55 * length2)
            motion = { start: start3.p, d, length2, end: end.time, peak: 1, returning: false };
        }
      }
    }
    if (!motion) return base === "deskGrain" ? "startSweep" : base;
    const fraction = last.p.reduce((s, x2, i) => s + (x2 - motion.start[i]) * motion.d[i], 0) / motion.length2;
    motion.peak = Math.max(motion.peak, fraction);
    if (motion.peak - fraction > 0.22) motion.returning = true;
    if (motion.returning && fraction < 0.32) motion.done = true;
    if (motion.done) return base === "match" ? "anotherSweep" : base;
    if (["aimLeft", "aimRight", "aimNear"].includes(base)) return base;
    return motion.returning ? "returning" : "returnSweep";
  };
}
var sweepPrompts = {
  aim: ["置きたい木目を中央に映します", "高さと向きを保ち、スマホを横へゆっくりひと往復。"],
  startSweep: ["木目が見えました。横へひと往復", "向きと高さを保ち、スマホ1台幅ほど横にずらして戻します。"],
  move: ["机面を捉えました。横へひと往復", "置きたい場所を映したまま、スマホ1台幅ほど横にずらして戻します。"],
  returnSweep: ["横への動きを捉えました", "近づけずに、来た方向へゆっくり戻してください。"],
  returning: ["そのまま、元の位置へ", "机との距離を保って戻してください。"],
  anotherSweep: ["大きさを照合しています", "同じ木目を映し、もう一度ゆっくり横へ往復してください。"]
};

// review:/reviews/torafugu-nabe-set/20261124-brush-alva-nearby-v032/nearby-plane.mjs
function nearbyReference(image, k, camera, crop) {
  if (!crop) return null;
  const { gray, width, height } = image;
  const groups = [];
  for (const y2 of [-3, -1, 1, 3]) for (const x2 of [-5, -3, -1, 1, 3, 5]) {
    const cx = crop.x + crop.w * (0.5 + x2 * 0.065), cy = crop.y + crop.h * (0.5 + y2 * 0.065);
    const x0 = Math.max(4, Math.ceil(cx - 0.054 * crop.w)), x1 = Math.min(width - 5, cx + 0.054 * crop.w);
    const y0 = Math.max(4, Math.ceil(cy - 0.046 * crop.h)), y1 = Math.min(height - 5, cy + 0.046 * crop.h);
    let peak = 0, bestU, bestV;
    for (let v = y0; v <= y1; v += 4) for (let u = x0; u <= x1; u += 4) {
      let xx = 0, xy = 0, yy = 0;
      for (let dy = -2; dy <= 2; dy += 2) for (let dx = -2; dx <= 2; dx += 2) {
        const i = (v + dy) * width + u + dx;
        const gx = gray[i + 1] - gray[i - 1], gy = gray[i + width] - gray[i - width];
        xx += gx * gx;
        xy += gx * gy;
        yy += gy * gy;
      }
      const trace = xx + yy, det = xx * yy - xy * xy;
      if (!trace || det < 0.045 * trace * trace) continue;
      const score = det / trace;
      if (score > peak) {
        peak = score;
        bestU = u;
        bestV = v;
      }
    }
    if (!peak) continue;
    const taps2 = [];
    let sum = 0;
    for (const dy of [-3, 0, 3]) for (const dx of [-3, 0, 3]) {
      const u = bestU + dx, v = bestV + dy, value = gray[v * width + u];
      taps2.push([(u - k.cx) / k.fx, (k.cy - v) / k.fy, value]);
      sum += value;
    }
    let e = 0;
    for (const tap of taps2) {
      tap[2] -= sum / 9;
      e += tap[2] * tap[2];
    }
    if (e > 900) groups.push({ x: x2, y: y2, e, taps: taps2, inner: Math.abs(x2) === 1 && Math.abs(y2) === 1 });
  }
  if (!distributed(groups)) return null;
  return { world: camera.getWorldTransform().clone(), groups, crop };
}
function distributed(groups) {
  const inner = groups.filter((g) => g.inner);
  const outer = groups.filter((g) => !g.inner);
  const quadrants = new Set(outer.map((g) => (g.x > 0 ? 1 : 0) + (g.y > 0 ? 2 : 0)));
  return inner.length >= 2 && outer.length >= 6 && quadrants.size >= 3;
}
function locateNearby(ref, image, k, camera, up, meters) {
  const hit = locateSurface(ref, image, k, camera, up, meters);
  if (!hit) return null;
  const eye = ref.world.getTranslation();
  const height = up.dot(hit.point.clone().sub(eye));
  const view = camera.getWorldTransform().clone().invert(), ray3 = new pc.Vec3();
  const { gray, width } = image, crop = ref.crop;
  const matched = ref.groups.filter((group) => {
    let sum = 0, squared = 0, dot12 = 0;
    for (const [x2, y2, intensity3] of group.taps) {
      ref.world.transformVector(ray3.set(x2, y2, -1), ray3);
      const distance2 = height / up.dot(ray3);
      if (!(distance2 > 0 && Number.isFinite(distance2))) return false;
      view.transformPoint(ray3.mulScalar(distance2).add(eye), ray3);
      if (ray3.z >= 0) return false;
      const u = k.cx - k.fx * ray3.x / ray3.z, v = k.cy + k.fy * ray3.y / ray3.z;
      if (u < crop.x || v < crop.y || u >= crop.x + crop.w - 1 || v >= crop.y + crop.h - 1) return false;
      const ix = Math.floor(u), iy = Math.floor(v), a = u - ix, b = v - iy, i = iy * width + ix;
      const value = (1 - b) * ((1 - a) * gray[i] + a * gray[i + 1]) + b * ((1 - a) * gray[i + width] + a * gray[i + width + 1]);
      sum += value;
      squared += value * value;
      dot12 += value * intensity3;
    }
    const variance = squared - sum * sum / group.taps.length;
    return variance > 100 && dot12 > 0.72 * Math.sqrt(variance * group.e);
  });
  if (!distributed(matched) || matched.filter((g) => g.inner).length < 0.6 * ref.groups.filter((g) => g.inner).length) return null;
  return hit;
}

// review:/reviews/torafugu-nabe-set/20261125-brush-alva-startup-trace-v037/trace.mjs
function createTrace(start3) {
  const rows2 = [];
  const data = { format: 1, rows: rows2, endReason: null };
  let origin;
  function append(now, kind, sampleTime, values = []) {
    if (data.endReason) return;
    if (now - start3 >= 6e4 || rows2.length >= 12e3) {
      finish4("limit", now);
      return;
    }
    rows2.push([kind, now - start3, sampleTime - start3, ...values]);
  }
  function finish4(reason, now) {
    if (data.endReason) return;
    data.endReason = reason;
    data.endMs = now - start3;
  }
  return {
    data,
    finish: finish4,
    acceleration(now, time, a) {
      append(now, "a", time, a);
    },
    pose(now, time, p, q2) {
      if (data.endReason) return;
      origin ??= p.slice();
      append(now, "p", time, [...p.map((v, i) => v - origin[i]), ...q2]);
    },
    interrupt(now) {
      append(now, "interrupt", now);
    },
    reset(now) {
      append(now, "reset", now);
      origin = null;
    }
  };
}

// review:/reviews/torafugu-nabe-set/20261218-nabe-desk-b-122-124/app.mjs
var $ = (id) => document.getElementById(id), viewport = $("viewport");
var video = $("camera-feed");
var sdk = "https://cdn.jsdelivr.net/gh/alanross/AlvaAR@7796af500ee92001ac2a9888363ff64d7a3bee75/dist/alva_ar.js";
var version = document.body.dataset.algorithm;
var mode = variant10(version);
var DeskPhotos3 = mode.grainReturn ? ReturnDesk : MultiViewDesk;
var ContactReview2 = mode.heightStable ? StableContact : mode.lowContact ? LowContact : mode.viewContact ? ViewContact : mode.contact ? SideContact : GroundedContact;
var StartupSlide = PairedSlide;
var stabilityTrial = true;
var speedTrial = version === "v083" || version === "v084";
var targetRim = 0.25, sourceRim = 0.250592466102044;
$("trace-info").hidden = new URLSearchParams(location.search).get("review") !== "1";
var session2, lastAttempt;
var retryParents = [];
var MetricScale3 = withMotionScale2(withEarlyMetric(withFastScale(MetricScale2)));
function showTrialResults() {
  showConditionResults($("joint-results"), history3(), version, deskPicker.value, lastAttempt);
}
var deskPicker = initializeDeskPicker($("desk-kind"), showTrialResults);
for (const id of ["case-table", "case-light", "case-load"]) $(id).addEventListener("change", showTrialResults);
showTrialResults();
function resultText(t) {
  const seconds = (ms2) => ms2 == null ? "観測中に未到達" : (ms2 / 1e3).toFixed(3) + "秒";
  const m = t.log.presentation.milestones;
  return [
    "AR開始から　ボタン表示 " + seconds(m.buttonVisible.sinceStartActionMs),
    "カメラ取得完了から　ボタン表示 " + seconds(m.buttonVisible.sinceStreamMs),
    "操作可能 " + seconds(m.buttonEnabled.sinceStreamMs),
    "木目の追跡率 " + (t.log.grain.retentionPercent == null ? "未測定" : t.log.grain.retentionPercent + "%") + "（" + t.log.grain.matched + "/" + t.log.grain.tested + "）",
    "机面を見失った合計 " + (t.log.grain.lostMs == null ? "初検出なし" : seconds(t.log.grain.lostMs)),
    "鍋・円盤の初描画 " + seconds(m.firstDish.sinceStreamMs)
  ].join(" ／ ");
}
function clockTime(t, kind, stamp, now) {
  const stats = t.log.clocks[kind];
  if (!Number.isFinite(stamp) || Math.abs(now - stamp) >= 300) {
    stats.fallback++;
    return now;
  }
  const lag = now - stamp;
  stats.samples++;
  stats.meanArrivalLagMs += (lag - stats.meanArrivalLagMs) / stats.samples;
  stats.minArrivalLagMs = Math.min(stats.minArrivalLagMs ?? lag, lag);
  stats.maxArrivalLagMs = Math.max(stats.maxArrivalLagMs ?? lag, lag);
  return stamp;
}
function projection2(t) {
  const { capture: capture2, intrinsics: k } = t.optics;
  const box = viewport.getBoundingClientRect(), canvas = $("application-canvas").getBoundingClientRect();
  const zoom = Math.max(box.width / capture2.width, box.height / capture2.height);
  const left = box.left + (box.width - capture2.width * zoom) / 2, top = box.top + (box.height - capture2.height * zoom) / 2;
  const matrix = t.scene.camera.camera.projectionMatrix.data;
  const checks = [[0.5, 0.5], [0.2, 0.5], [0.8, 0.5], [0.5, 0.2], [0.5, 0.8]].map(([u, v]) => {
    const x2 = box.left + u * box.width, y2 = box.top + v * box.height;
    const rayX = ((x2 - left) / zoom - k.cx) / k.fx, rayY = (k.cy - (y2 - top) / zoom) / k.fy;
    const renderX = canvas.left + (1 + matrix[0] * rayX - matrix[8]) * canvas.width / 2;
    const renderY = canvas.top + (1 - matrix[5] * rayY + matrix[9]) * canvas.height / 2;
    return Math.round(100 * Math.hypot(x2 - renderX, y2 - renderY)) / 100;
  });
  return {
    frame: [video.videoWidth, video.videoHeight],
    tracking: [capture2.width, capture2.height],
    viewport: [box.width, box.height],
    cropPerSideCssPx: [box.left - left, box.top - top],
    intrinsics: { fx: k.fx, fy: k.fy, cx: k.cx, cy: k.cy },
    fxCss: k.fx * zoom,
    renderFovY: t.scene.camera.camera.fov,
    projectionErrorCssPx: checks
  };
}
var overlay = $("desk-overlay"), dots = [...overlay.querySelectorAll(".grain-point")];
function positionMark(mark2, point) {
  if (!point) {
    if (!mark2.hidden) mark2.hidden = true;
    return;
  }
  if (mark2.hidden) mark2.hidden = false;
  if (mark2.style.left !== point.u * 100 + "%") mark2.style.left = point.u * 100 + "%";
  if (mark2.style.top !== point.v * 100 + "%") mark2.style.top = point.v * 100 + "%";
}
function drawEvidence(t, stage, now) {
  const visible = !t.placed && !t.calibrating && !["ready", "frames", "startup", "loading", "sensor"].includes(stage);
  overlay.hidden = !visible;
  if (!visible) return;
  const fresh = t.centralSample && now - t.centralSample.time <= 380 && now - t.lastPose <= 220;
  const central = fresh ? t.centralSample.points : [];
  dots.forEach((mark2, i) => positionMark(mark2, central[i]));
  const log = t.log.surfaceSamples;
  if (central.length) log.firstVisibleCentralMs ??= Math.round(now - t.began);
}
function say(msg) {
  overlay.hidden = true;
  $("instruction").hidden = true;
  delete $("instruction").dataset.stage;
  $("status").hidden = false;
  if ($("status").textContent !== msg) $("status").textContent = msg;
}
var deskPrompts = {
  surface: ["中央の丸を置きたい場所に", "周囲の木目を使って机面を確認しています。"],
  aim: ["置きたい場所を中央に映します", "同じ木目に向けたまま、スマホを少し動かして戻します。"],
  tracking: ["映像は更新中です。机の模様を探しています", "置きたい場所に向けたまま、木目が見える辺りでスマホを少し横にずらしてください。"],
  startSweep: ["木目が見えました", "スマホを少し前後か左右に動かして戻します。"],
  move: ["机面を捉えました", "同じ木目を映したまま、スマホを少し動かして戻します。"],
  match: ["動きを一度捉えました", "同じ場所に向けたまま、ゆっくり戻してください。"],
  turn: ["スマホの向きを保ってください", "置きたい場所を映したままスマホ全体を動かします。"],
  deskGrain: ["机面を探しています", "枠に木目を入れたまま、スマホを少し動かしてください。"],
  returnSweep: ["動きを捉えました", "来た方向へゆっくり戻してください。"],
  returning: ["そのまま元の位置へ", "同じ場所に向けたまま戻してください。"],
  anotherSweep: ["大きさを照合しています", "同じ場所を映したまま、もう一度ゆっくり動かして戻します。"]
};
function cue(t, stage, now) {
  drawEvidence(t, stage, now);
  $("status").hidden = true;
  if ($("instruction").dataset.stage !== stage) {
    const counts = t.log.guidance;
    counts[stage] ??= { shown: 0, firstMs: Math.round(now - t.began) };
    counts[stage].shown++;
    const prompt = deskPrompts[stage] || sweepPrompts[stage] || prompts[stage] || heightCues[stage] || frameCues[stage] || help[stage];
    if (prompt) {
      const box = $("instruction");
      box.hidden = false;
      box.dataset.stage = stage;
      $("instruction-title").textContent = prompt[0];
      $("instruction-detail").textContent = prompt[1];
    } else showGuide(stage);
  }
}
function guideFrame(t, now, pose, available = false) {
  if (!t.placed && t.frameMonitor && now - t.frameTime > 650) {
    if ($("instruction").dataset.stage !== "waiting-video") {
      say("新しいカメラ映像を待っています。");
      $("instruction").dataset.stage = "waiting-video";
    }
    return;
  }
  const stage = t.guide(now, {
    pose,
    table: pose && !!t.hit?.visual,
    scale: t.metric.mapMeters > 0,
    asset: t.ready,
    available,
    tilt: t.tilt
  });
  const waiting = waitStage(t, now);
  const cueName = placementCue({
    available,
    waiting,
    tiltCue: stage,
    side: null,
    grain: pose && t.centralSample?.points?.length > 0 && now - t.centralSample.time <= 380,
    arc: t.metric.arcs.length > 0,
    turn: waiting === "scale" && recentTurn(t.metric.poses)
  });
  const canGuide = pose && !t.metric.mapMeters && t.motionCount > 0 && now - t.lastMotionAt <= 350;
  const instruction = canGuide ? t.returnGuide(cueName, t.metric.poses, t.metric.arcs, now, t.scene.camera.right) : cueName;
  cue(t, instruction, now);
}
function waitingState(t) {
  const now = performance.now();
  function windowStats(rows2) {
    const recent = rows2.filter((r) => now - r.time <= 5600);
    let gap = 0;
    for (let i = 1; i < recent.length; i++) gap = Math.max(gap, recent[i].time - recent[i - 1].time);
    return { samples: recent.length, spanMs: recent.length ? Math.round(recent.at(-1).time - recent[0].time) : 0, maxGapMs: Math.round(gap) };
  }
  return {
    waitingFor: waitStage(t, now),
    surfaceSamples: { ...t.log.surfaceSamples },
    modelLoaded: !!t.ready,
    currentTable: !!t.hit?.visual,
    scaleEstimated: t.metric.mapMeters > 0,
    usableAccelerations: t.motionCount,
    visual: windowStats(t.metric.poses),
    motion: windowStats(t.metric.motion)
  };
}
function captureStartMotion(t) {
  if (!t.recordStartMotion || t.log.firstFiveSeconds) return;
  const end = t.began + 5e3;
  const poses = t.metric.poses.filter((r) => r.time >= t.began && r.time <= end);
  const motion = t.metric.motion.filter((r) => r.time >= t.began && r.time <= end);
  const origin = poses[0]?.p;
  const relativeMs = (r) => Math.round((r.time - t.began) * 10) / 10;
  const rounded5 = (x2) => Number(x2.toFixed(6));
  t.log.firstFiveSeconds = {
    intervalMs: [0, Math.min(5e3, Math.round(performance.now() - t.began))],
    resets: t.log.trackingResets,
    pose: poses.map((r) => [relativeMs(r), ...r.p.map((x2, k) => rounded5(x2 - origin[k])), ...r.q.map(rounded5)]),
    acceleration: motion.map((r) => [relativeMs(r), ...r.a.map(rounded5)])
  };
  mark(t, "startMotionCapturedMs");
}
function captureWindow(t, key3, reason) {
  if (!t.recordStartMotion || t.log[key3]) return;
  const positions = t.metric.poses, accelerations = t.metric.motion, origin = positions[0]?.p;
  if (!origin || !accelerations.length) return;
  const row = (time, values) => [Math.round((time - t.began) * 10) / 10, ...values.map((x2) => Number(x2.toFixed(6)))];
  t.log[key3] = {
    reason,
    resets: t.log.trackingResets,
    intervalBreaks: t.metric.diagnostics.intervalBreaks || 0,
    pose: positions.map((r) => row(r.time, [...r.p.map((x2, k) => x2 - origin[k]), ...r.q])),
    acceleration: accelerations.map((r) => row(r.time, r.a))
  };
}
function stop(msg = "") {
  const t = session2;
  if (!t) return;
  $("view-if-stuck").hidden = true;
  endObservation(t, msg);
  t.deskPhotos?.close();
  if (!t.calibrating) {
    finishGrain(t.log.grain, Math.round(performance.now() - t.began));
    captureStartMotion(t);
    captureWindow(t, "outcomeMotion", "end");
    if (!t.placed) t.log.waitAtEnd = waitingState(t);
    if (t.optics && t.scene) t.log.finalProjection = projection2(t);
    finish3(t, msg);
  }
  if (new URLSearchParams(location.search).get("review") === "1") {
    t.trace?.finish("end", performance.now());
    lastAttempt = t.trace ? { ...t.log, startupMotion: t.trace.data } : t.log;
    $("feedback-row").hidden = false;
    $("measurements").hidden = t.log.events.placedMs == null;
    const placed = t.contactReview.current, reading2 = (row) => row?.status === "estimated" ? (row.displayedBottomAboveWoodMm > 0 ? "+" : "") + (row.displayedBottomAboveWoodMm ?? row.centralSilhouetteAboveWoodMm) + " mm" : "未計測";
    $("contact-result").textContent = "木目から推定した皿底の高さ（＋は机より上）　置いた直後 " + reading2(placed?.initial) + " ／ 横から " + reading2(placed?.side);
    $("comparison-result").textContent = resultText(t);
    $("retry-of-row").hidden = false;
    $("comparison-result").hidden = false;
    $("save-attempt").hidden = false;
  }
  showTrialResults();
  hidePlacement(t);
  session2 = null;
  t.controller.abort();
  for (const fn of t.cleanup.reverse()) {
    try {
      fn();
    } catch (error2) {
      console.warn("AR resource cleanup", error2);
    }
  }
  video.pause();
  video.srcObject = null;
  const oldVideo = video;
  video = oldVideo.cloneNode(false);
  oldVideo.replaceWith(video);
  viewport.removeAttribute("data-preview-frame");
  $("paired-feed").width = $("paired-feed").height = 1;
  if (t.scene) {
    const canvas = $("application-canvas");
    canvas.replaceWith(canvas.cloneNode(false));
  }
  $("ar").hidden = true;
  $("menu").hidden = false;
  $("notice").textContent = msg;
  $("start").disabled = false;
  $("start").textContent = msg ? "もう一度ARを開始" : "ARを開始";
  document.body.classList.remove("active", "alva-active");
  $("optics-check").hidden = true;
  $("optics-open").hidden = true;
  $("tools").hidden = false;
  $("bottom").hidden = false;
}
function listen(t, name, fn) {
  window.addEventListener(name, fn);
  t.cleanup.push(() => window.removeEventListener(name, fn));
}
var angle2 = () => Number(screen.orientation?.angle ?? window.orientation ?? 0);
function sensors(t) {
  listen(t, "deviceorientation", (e) => {
    t.early?.orient(performance.now(), e, angle2());
    if (t.placed) t.deskAttitude?.orient(performance.now(), e, angle2());
    if (Number.isFinite(e.beta) && Number.isFinite(e.gamma)) t.tilt = { time: performance.now(), beta: e.beta, gamma: e.gamma };
  });
  listen(t, "devicemotion", (e) => {
    if (t.calibrating || t.suspended) return;
    const a = e.acceleration;
    if (!a || ![a.x, a.y, a.z].every(Number.isFinite)) return;
    t.motionCount++;
    const s = angle2() * Math.PI / 180;
    const now = performance.now(), stamp = e.timeStamp;
    t.lastMotionAt = now;
    const time = clockTime(t, "motion", stamp, now);
    const acceleration = [a.x * Math.cos(s) - a.y * Math.sin(s), a.x * Math.sin(s) + a.y * Math.cos(s), a.z];
    t.trace?.acceleration(now, time, acceleration);
    t.fixed.acceleration(time, acceleration);
    t.early?.sensor(time, acceleration, e.rotationRate, angle2());
    if (!t.chosen?.windows) t.short?.acceleration(time, acceleration);
    if (t.placed) t.deskAttitude?.motion(time, e.rotationRate, angle2());
  });
}
function hidePlacement(t, trackingLoss = false) {
  t.continuity?.reset();
  $("contact-step").hidden = true;
  for (const el of rangeButtons) el.hidden = true;
  $("mark-shake").hidden = !t.placed;
  $("mark-shift").hidden = $("mark-tilt").hidden = $("mark-size").hidden = !t.placed;
  $("mark-float").hidden = !t.placed;
  $("mark-sink").hidden = !t.placed;
  if (trackingLoss && t.placed && t.wasDrawn) {
    const intervals = t.log.trackingVisibilityGaps ??= [];
    const hiddenMs = Math.round(performance.now() - t.began);
    if (intervals.length < 140) intervals.push({
      hiddenMs,
      framesBeforeLoss: intervals.length < 12 ? lossWindow(t, hiddenMs) : void 0,
      reason: t.anchor?.loss?.reason ?? null,
      previousDraw: t.lastDrawInfo,
      lastFrameCheck: t.lastFrameCheck ?? null,
      placement: t.log.contactReview?.placements?.length ?? null
    });
  }
  $("viewport").removeAttribute("data-placement-frame");
  $("paired-feed").hidden = true;
  if (t.scene) {
    t.scene.dish.enabled = false;
    if (t.wasDrawn) t.scene.app.render();
  }
  t.wasDrawn = false;
}
function clearDesk(t) {
  resetRange();
  t.contactReview?.reset();
  t.short?.reset();
  $("mark-shake").hidden = true;
  $("mark-shift").hidden = $("mark-tilt").hidden = $("mark-size").hidden = true;
  $("mark-float").hidden = true;
  $("mark-sink").hidden = true;
  t.deskStartViews = [];
  t.deskPhotos?.close();
  t.deskPhotos = null;
  t.pendingTap = null;
  t.grain?.clear();
  t.observedTable = null;
  t.planePhotos.clear();
  t.preScalePlane = null;
  t.lastPlaneScale = null;
  t.anchor = null;
  $("resume-camera").hidden = true;
  t.savedPlane = null;
  t.centralSample = null;
  overlay.hidden = true;
  t.guide = createGuide();
  t.returnGuide = createReturnGuide();
  t.lastTableSeen = -Infinity;
  t.samples = [];
  t.refs = [];
  t.hit = null;
  t.placed = false;
  t.anchorDepth = 0;
  t.lastPose = -Infinity;
  t.steady.reset();
  hidePlacement(t);
  $("recovery").hidden = false;
  $("size-state").hidden = true;
  $("adjust").hidden = true;
  $("target").hidden = false;
  $("place").hidden = false;
  setCanPlace(false);
}
function setCanPlace(ready) {
  const t = session2;
  if (t?.log.grainHold && t.log.events.placedMs == null) {
    if (t.wasPlaceable && !ready) t.log.grainHold.dropsBeforeFirstTap++;
    t.wasPlaceable = ready;
  }
  if (t?.recordStartMotion && ready !== !!t.buttonReady) {
    t.buttonReady = ready;
    const changes = t.log.buttonChanges ??= [];
    if (changes.length < 120) changes.push({ ms: Math.round(performance.now() - t.began), enabled: ready });
  }
  $("place").disabled = !ready;
  $("target").disabled = !ready;
  if (ready) $("view-if-stuck").hidden = true;
  $("target").classList.toggle("search", !ready);
}
function usableContact(t, now) {
  t.contactFailure = null;
  if (!t.ready) t.contactFailure = "not-ready";
  else if (!(t.metric.mapMeters > 0)) t.contactFailure = "no-scale";
  else if (now - t.lastPose > 220) t.contactFailure = "pose-too-old";
  else if (now - t.lastScan > 220) t.contactFailure = "scan-too-old";
  if (t.contactFailure) return null;
  const camera = t.scene.camera;
  const hit = projectObservedPlane(t.observedTable, camera, now, intersectTable);
  if (!hit) {
    t.contactFailure = "no-plane-hit";
    return null;
  }
  const x2 = camera.right.clone().sub(hit.up.clone().mulScalar(camera.right.dot(hit.up)));
  if (x2.lengthSq() < 0.04) {
    t.contactFailure = "degenerate-axis";
    return null;
  }
  if (!checkFraming(t, hit, now, targetRim, mode.framing)) {
    t.contactFailure = "too-close";
    return null;
  }
  return { hit, x: x2.normalize() };
}
function rejected(t, now, reason) {
  const age = (time) => Number.isFinite(time) ? Math.round(now - time) : null;
  traceTap(t, "rejected-" + reason, now);
  const history4 = t.log.rejectedPlacements ??= [];
  t.log.rejectedTapMs = t.log.lastPlaceTapMs;
  if (history4.length < 40) history4.push({
    tapMs: t.log.lastPlaceTapMs,
    ms: Math.round(now - t.began),
    reason,
    poseAgeMs: age(t.lastPose),
    scanAgeMs: age(t.lastScan),
    scale: t.metric.mapMeters ?? null
  });
}
function metricView(t, mode2) {
  return Object.create(t.fixed, { mapMeters: { get: () => t.chosen[mode2]?.metersPerMapUnit ?? null } });
}
function solveScale(t, now) {
  if (t.chosen.windows) return;
  t.fixed.solve(now);
  const early = t.early?.estimate(now);
  const previous3 = early || t.short?.estimate(now) || t.fixed.mapMeters && t.fixed.diagnostics.lastAccepted || t.fixed.adaptiveLock || t.fixed.windowLock || t.quickScale?.choose(t.fixed.poses, t.fixed.motion, now);
  const lock = t.agreement ? t.agreement.choose(t.fixed.poses, t.fixed.motion, now, previous3) : previous3;
  if (!lock) return;
  if (t.log.firstSlide) t.log.firstSlide.selected = { ms: Math.round(now - t.began), method: lock.method };
  t.chosen.windows = lock;
  const row = t.log.comparison.windows;
  row.scaleMs = Math.round(performance.now() - t.began);
  row.method = lock.method;
  row.metersPerMapUnit = lock.metersPerMapUnit;
  if (lock.durationsMs) row.durationsMs = lock.durationsMs;
  if (lock.axisAgreement != null) row.axisAgreement = lock.axisAgreement;
}
function noteReady(t, mode2, ms2, plane = t) {
  const row = t.log.comparison[mode2];
  if (row.readyMs === null) {
    row.readyMs = ms2;
    row.readySource = plane.hit?.visual ? "live" : plane.savedPlane?.source || "retained";
    row.tableCheck = structuredClone(plane.log.contactCheck);
    row.readyMeters = t.chosen[mode2].metersPerMapUnit;
    row.readyMethod = t.chosen[mode2].method;
  }
}
function recordAvailability(t, now, contact) {
  const reading2 = contact ? { ...t, hit: { ...contact.hit, visual: true } } : t;
  return sample4(reading2, now, !!contact);
}
var roots = /* @__PURE__ */ new WeakMap();
function traceTap(t, event, now, contact) {
  const log = t.log.tapReference ??= [];
  if (log.length >= 100) return;
  const obj = t.planePhotos?.views?.[0];
  let reference2 = null;
  if (obj && typeof obj === "object") {
    if (!roots.has(obj)) roots.set(obj, t.refSerial = (t.refSerial ?? 0) + 1);
    reference2 = roots.get(obj);
  }
  const hit = contact?.hit, eye = t.scene?.camera?.getPosition();
  const xyz = (v) => v ? [v.x, v.y, v.z] : null;
  log.push({
    event,
    ms: Math.round(now - t.began),
    reference: reference2,
    depth: hit?.depth ?? null,
    normal: xyz(hit?.up),
    centerMap: xyz(hit?.point),
    cameraMap: xyz(eye),
    heightM: hit && eye && t.metric?.mapMeters > 0 ? eye.clone().sub(hit.point).dot(hit.up) * t.metric.mapMeters : null,
    meters: t.metric?.mapMeters ?? null,
    reason: t.contactFailure ?? null,
    enabled: !$("place").disabled
  });
}
$("place").addEventListener("pointerdown", () => {
  if (session2 && !session2.placed) traceTap(session2, "pointerdown", performance.now());
}, true);
function requestPlace(t) {
  if (t.placed || t.pendingTap) return;
  const now = performance.now();
  t.log.lastPlaceTapMs = Math.round(now - t.began);
  const point = usableContact(t, now);
  traceTap(t, "click", now, point);
  if (!point) {
    rejected(t, now, t.contactFailure);
    setCanPlace(false);
    return;
  }
  t.pendingTap = { time: now, root: t.planePhotos.views[0] };
}
function place(t, contact) {
  const { hit, x: x2 } = contact, { stage, dish } = t.scene;
  t.log.placementContact = "matched-multiview-plane";
  if (t.recordStartMotion) {
    const cameraToPlane = t.scene.camera.getPosition().clone().sub(hit.point);
    t.log.placedPlane = {
      depthMeters: hit.depth * t.metric.mapMeters,
      cameraHeightAbovePlaneMeters: Math.abs(cameraToPlane.dot(hit.up)) * t.metric.mapMeters,
      metersPerMapUnit: t.metric.mapMeters
    };
  }
  const z2 = new pc.Vec3().cross(x2, hit.up).normalize(), m = new pc.Mat4(), u = hit.up;
  m.data.set([x2.x, x2.y, x2.z, 0, u.x, u.y, u.z, 0, z2.x, z2.y, z2.z, 0, 0, 0, 0, 1]);
  stage.setPosition(hit.point);
  stage.setRotation(new pc.Quat().setFromMat4(m));
  stage.rotateLocal(0, t.config.rimYawOffsetDegrees, 0);
  const scale = targetRim / sourceRim / t.metric.mapMeters;
  stage.setLocalScale(scale, scale, scale);
  t.placed = true;
  t.anchorDepth = hit.depth;
  const stats = t.log.deskPhotos = { captured: 0, maxPatches: 0, attempts: 0, matched: 0, gaps: 0, unmatched: 0, shownFrames: 0 };
  t.deskPhotos?.close();
  t.deskPhotos = new DeskPhotos3(stats, t.began, t.log.deskRecovery = {}, mode);
  t.deskAttitude = new ExposureAttitude();
  t.photoDrawing = false;
  t.recoveredRim = mode.restLight ? new RestRim2(t.log.returnRim ??= {}) : mode.rest ? new RestRim(t.log.returnRim ??= {}) : mode.settle ? new SettledRim(t.log.returnRim ??= {}) : mode.steadyReturn ? new RecoveryRim(t.log.returnRim ??= {}) : null;
  t.nativeReturn = mode.nativeReturn ? new NativeReturn(t.log.nativeReturn ??= {}) : null;
  t.continuity = mode.orbitWood ? new SwingContinuity(t.log.continuity ??= {}) : mode.swing ? new SwingContinuity2(t.log.continuity ??= {}) : mode.angle ? new AngleContinuity(t.log.continuity ??= {}) : mode.continuity ? new WoodContinuity(t.log.continuity ??= {}) : null;
  t.depth = mode.depthStable ? new StableDepth(t.log.depthStability = {}) : null;
  t.contactReview.placed(t.deskStartViews ?? [], t.scene.camera, stage, performance.now());
  $("mark-float").textContent = "浮いた";
  $("mark-sink").textContent = "沈んだ";
  t.deskPhotos.prime(t.deskStartViews, t.optics.intrinsics, stage, t.metric.mapMeters, performance.now());
  t.deskStartViews = [];
  t.anchor = new PlacedAnchor(
    t.metric.mapMeters,
    t.observedTable ? { ...t.observedTable, meters: t.metric.mapMeters } : null
  );
  anchorEvent(t, "placed");
  $("size-state").hidden = false;
  $("size-state").dataset.metric = "true";
  $("size-state").textContent = "皿径25cmを目標に推定";
  $("recovery").hidden = true;
  mark(t, "placedMs");
  dish.enabled = true;
  $("place").hidden = true;
  $("target").hidden = true;
  $("adjust").hidden = false;
  say("机の上で周りからご覧ください。");
}
function observePlane(t, image, camera, k, vertical, now, alva, visualOnly = false) {
  const meters = t.metric.mapMeters;
  const scaleArrived = meters > 0 && meters !== t.lastPlaneScale;
  if (scaleArrived) t.metricRechecks = 2;
  const retry = meters > 0 && t.metricRechecks > 0 && !t.hit?.visual && !t.savedPlane;
  const startupScan = t.early?.active && t.early.grain && vertical && !t.observedTable && now - t.lastScan >= 40 && (t.early.hasPlaneEvidence ? t.early.hasPlaneEvidence() : t.early.evidence()?.cal);
  if (!t.pendingTap && !scaleArrived && !startupScan && now - t.lastScan < (retry ? 30 : 95)) return;
  if (retry && !scaleArrived) t.metricRechecks--;
  t.lastPlaneScale = meters;
  const review = t.log.contactCheck;
  if (scaleArrived) {
    review.firstScaleCheckMs ??= Math.round(now - t.began);
    review.seedAtFirstScale ??= !!t.preScalePlane && t.preScalePlane.segment === t.metric.poses && now - t.preScalePlane.saved.observed <= 1400;
  }
  t.lastScan = now;
  t.refs = t.refs.filter((ref) => now - ref.time < 1150);
  t.samples = t.samples.filter((hit) => now - hit.time < 850);
  let candidate3 = !t.observedTable && vertical ? t.early?.plane(camera, vertical, now) : null;
  const gray = grayscale(image);
  if (vertical && !candidate3) {
    for (const ref of t.refs) {
      if (now - ref.time < 140) continue;
      const found = locateSurface(ref.data.groups.length >= 8 ? ref.data : ref.raw, gray, k, camera, vertical, t.metric.mapMeters);
      if (found) {
        candidate3 = { ...found, visual: true };
        if (ref.data.groups.length > ref.data.originalCount) t.log.surfaceSamples.extendedMatches++;
        break;
      }
    }
    if (!candidate3) {
      let best = null;
      for (const ref of t.refs) {
        const age = now - ref.time;
        if (ref.nearby && age >= 140 && age <= 850 && (!best || Math.abs(age - 420) < Math.abs(now - best.time - 420))) best = ref;
      }
      if (best) {
        const stats = t.log.surfaceSamples;
        stats.nearbyFits++;
        const found = locateNearby(best.nearby, gray, k, camera, vertical, t.metric.mapMeters);
        if (found) {
          candidate3 = { ...found, visual: true, nearby: true };
          stats.nearbyMatches++;
        }
      }
    }
  }
  if (!candidate3 && !visualOnly && alva.findPlane) {
    const raw = alva.findPlane(100);
    const fitted = sdkTable(raw, camera, null);
    if (fitted && (!vertical || fitted.up.dot(vertical) > 0.94)) candidate3 = intersectTable(fitted.point, vertical || fitted.up, camera);
    if (!candidate3 && vertical && raw?.length === 16 && raw.every(Number.isFinite)) {
      const center = new pc.Vec3(raw[12], -raw[13], -raw[14]);
      const contact = intersectTable(center, vertical, camera);
      if (contact && contact.point.distance(center) < 0.2 * contact.depth) {
        const points3 = alva.getFramePoints?.() || [], quadrants = /* @__PURE__ */ new Set();
        for (const { x: x2, y: y2 } of points3) {
          const dx = (x2 - k.cx) / k.fx, dy = (y2 - k.cy) / k.fy;
          if (Math.abs(dx) < 0.28 && Math.abs(dy) < 0.28) quadrants.add((dx > 0 ? 1 : 0) + (dy > 0 ? 2 : 0));
        }
        if (quadrants.size >= 3) candidate3 = contact;
      }
    }
  }
  if (!candidate3 && !vertical) {
    for (const r of t.refs) {
      if (!r.photo || now - r.time < 140) continue;
      const fitted = patchTable(r.photo, image, camera, k, null);
      if (fitted?.wellSupported) {
        candidate3 = { ...fitted, visual: true };
        break;
      }
    }
  }
  const wasConfirmed = !!t.observedTable;
  if (t.log.events.placeButtonEnabledMs != null) {
    t.observedTable = t.planePhotos.match(gray, k, camera, now);
  } else {
    t.observedTable = t.planePhotos.beforeReady(t.observedTable, gray, k, camera, vertical, now);
  }
  if (wasConfirmed && !t.observedTable)
    t.log.surfaceSamples.multiviewLosses = (t.log.surfaceSamples.multiviewLosses || 0) + 1;
  if (vertical && !t.placed && !t.observedTable) {
    const seed3 = t.preScalePlane;
    const usableSeed = seed3 && seed3.segment === t.metric.poses && now - seed3.saved.observed <= 850;
    const prior = candidate3 || (usableSeed ? intersectTable(seed3.saved.point, seed3.saved.up, camera) : null) || axialSeed2(t.refs, gray, k, camera, vertical, now);
    if (prior) {
      const refined = refineTableDepth3(t.refs, gray, k, camera, vertical, prior, now);
      if (refined) {
        const ref = wideTableReference2(gray, k, camera);
        const observed = rememberPlane(refined, camera, meters || null, ref, now);
        if (observed) {
          t.planePhotos.set(observed, refined, t.refs, gray, k, camera, now);
          if (refined.startupGrain) t.log.firstSlide.firstRetainedStartupPlaneMs ??= Math.round(performance.now() - t.began);
          t.observedTable = observed;
          candidate3 = refined;
          const stats = t.log.surfaceSamples;
          stats.multiViewFits = (stats.multiViewFits || 0) + 1;
          stats.firstMultiViewMs ??= Math.round(performance.now() - t.began);
          stats.lastMultiView = { parallaxPx: refined.parallaxPx, score: refined.score };
        }
      }
    }
  }
  let currentRef = null, freshRef = null;
  const lastReference = t.refs.at(-1);
  const extraShortView = !t.observedTable && lastReference && needsReference2(t.refs, camera, k, candidate3?.depth ?? t.preScalePlane?.saved?.point.distance(camera.getPosition()), now);
  if (!lastReference || now - lastReference.time > 140 || extraShortView) {
    freshRef = tabletopReference(gray, k, camera);
    const data = t.grain?.update(freshRef, gray, k, camera, vertical, now) ?? freshRef, stats = t.log.surfaceSamples;
    currentRef = data;
    t.centralSample = t.crop ? { time: now, points: centralFeatures(data.groups, k, t.crop) } : null;
    stats.references++;
    stats.lastOriginal = freshRef.originalCount;
    stats.lastUsable = data.groups.length;
    if (freshRef.groups.length > freshRef.originalCount) stats.extendedReferences++;
    const nearby = vertical && (!candidate3?.visual || candidate3.nearby);
    const surrounding = nearby ? nearbyReference(gray, k, camera, t.crop) : null;
    if (surrounding) stats.nearbyReferences++;
    const raw = wideTableReference2(gray, k, camera);
    stats.lastDistinctWidePatches = raw.groups.length;
    stats.maxDistinctWidePatches = Math.max(stats.maxDistinctWidePatches || 0, raw.groups.length);
    t.refs.push({ time: now, data, raw, nearby: surrounding, photo: vertical ? null : reference(image, camera, k) });
  }
  t.hit = null;
  if (t.savedPlane) {
    const saved2 = t.savedPlane;
    if (!retainedContact(saved2, camera, meters, now) || !sameTexture(saved2, gray, k, camera)) {
      t.savedPlane = null;
    } else saved2.matched = now;
  }
  if (t.preScalePlane && (t.preScalePlane.segment !== t.metric.poses || now - t.preScalePlane.saved.observed > 1400)) {
    const reason = t.preScalePlane.segment !== t.metric.poses ? "track-changed" : "expired";
    review.reasons[reason] = (review.reasons[reason] || 0) + 1;
    t.preScalePlane = null;
  }
  if (meters && t.preScalePlane && !t.savedPlane) {
    const check = verifySurfaceHistory(t.preScalePlane, candidate3, gray, k, camera, vertical, meters, now);
    if (check.usedEarlier) review.earlierConfirmed = (review.earlierConfirmed || 0) + 1;
    review.reasons[check.reason] = (review.reasons[check.reason] || 0) + 1;
    if (check.plane) {
      t.savedPlane = check.plane;
      review.firstConfirmationMs ??= Math.round(now - t.began);
    }
    if (check.discard || check.plane) t.preScalePlane = null;
  }
  if (!candidate3) return;
  const eye = camera.getPosition();
  const support = t.samples.filter((h) => eye.distance(h.eye) > 9e-3 * candidate3.depth && candidate3.up.dot(h.up) > 0.985 && Math.abs(h.point.clone().sub(candidate3.point).dot(candidate3.up)) < 0.035 * candidate3.depth);
  if (candidate3.multiview || support.length && now - support[0].time >= 120) {
    const checked2 = candidate3.multiview || candidate3.visual && support.some((h) => h.visual && now - h.time >= 120);
    t.hit = { ...candidate3, visual: !!checked2 };
    if (checked2) {
      noteSurface(t.log.grain, Math.round(now - t.began));
      if (freshRef) t.grain?.seed(candidate3, camera, freshRef, now);
      if (candidate3.nearby) t.log.surfaceSamples.firstVerifiedNearbyMs ??= Math.round(now - t.began);
      t.lastTableSeen = now;
      if (!meters && (!t.preScalePlane || now - t.preScalePlane.saved.observed >= 150)) {
        const seed3 = storeUnscaled(candidate3, camera, currentRef || tabletopReference(gray, k, camera), now);
        if (seed3) {
          seed3.segment = t.metric.poses;
          t.preScalePlane = rememberSurfaceSeed(seed3, t.preScalePlane);
          review.captured++;
        }
      }
      const old = t.savedPlane;
      if (old && (old.up.dot(candidate3.up) < 0.985 || Math.abs(candidate3.point.clone().sub(old.point).dot(old.up)) * meters > 0.015)) t.savedPlane = null;
      if (usableContact(t, now)) {
        const next = rememberPlane(candidate3, camera, meters, currentRef || tabletopReference(gray, k, camera), now);
        if (next) t.savedPlane = next;
      }
    }
  }
  t.samples.push({ ...candidate3, time: now, eye: eye.clone() });
}
function createPreview(t) {
  const frame = $("live-feed"), ctx = frame.getContext("2d", { alpha: false });
  let request, lastPaint = -Infinity;
  function paint() {
    if (video.readyState < 2 || !video.videoWidth || !video.videoHeight) return;
    if (frame.width !== video.videoWidth) frame.width = video.videoWidth;
    if (frame.height !== video.videoHeight) frame.height = video.videoHeight;
    ctx.drawImage(video, 0, 0, frame.width, frame.height);
    if (!viewport.hasAttribute("data-preview-frame")) viewport.setAttribute("data-preview-frame", "");
  }
  function display(now) {
    if (session2 !== t) return;
    if (!document.hidden && !t.suspended && $("paired-feed").hidden && now - lastPaint >= 30) {
      paint();
      lastPaint = now;
    }
    request = requestAnimationFrame(display);
  }
  t.cleanup.push(() => {
    cancelAnimationFrame(request);
    frame.width = 1;
    frame.height = 1;
  });
  display(performance.now());
  return { frame, paint };
}
function anchorEvent(t, event, detail) {
  const log = t.log.anchorEvents;
  if (log.length < 150) log.push({ ms: Math.round(performance.now() - t.began), event, ...detail });
}
function pauseAnchor(t, now, reason, deferHide = false) {
  if (t.anchor.interrupt(now, reason)) {
    t.contactReview.gap();
    t.depth?.gap();
    t.recoveredRim?.reset();
    t.layoutDrawn = false;
    t.anchor.loss.reason = reason;
    anchorEvent(t, "lost", { reason });
    t.nativeReturn?.reset();
    t.steady.reset();
    say("位置を確認中です。鍋を置いた机の木目をもう一度映してください。");
  }
  if (!deferHide && t.wasDrawn && (reason !== "missing-pose" || now - t.anchor.loss.since > 120)) hidePlacement(t, true);
}
function frameLoop(t, alva, capture2, ctx, preview, trackingFrame, acceptLiveFrame) {
  const { camera, dish, app } = t.scene;
  const gravity = new WorldVertical();
  const paired = $("paired-feed"), background = paired.getContext("2d", { alpha: false });
  const snapshot2 = preview.frame;
  paired.width = video.videoWidth;
  paired.height = video.videoHeight;
  let lastGood = null, lostSince = null;
  t.frameMonitor = createFrameMonitor(performance.now());
  const frames = watchCameraFrames(
    video,
    frame,
    () => session2 === t && !t.suspended && !document.hidden,
    t.log.cameraDelivery
  );
  t.cleanup.push(frames.stop);
  t.rearmFrames = frames.rearm;
  t.resumeFrames = () => {
    t.continuity?.reset();
    t.deskPhotos?.interrupt();
    frames.reset();
    t.frameMonitor.received(performance.now());
  };
  const recentChecks = [];
  function expireDrawing(t2, now) {
    if (!t2.wasDrawn) return;
    const age = now - (t2.lastDrawnExposure ?? -Infinity);
    if (age > 120) {
      hidePlacement(t2, true);
      return;
    }
    const log = t2.log.deskRecovery;
    if (log) {
      log.heldFrames = (log.heldFrames ?? 0) + 1;
      log.maxHoldMs = Math.max(log.maxHoldMs ?? 0, Math.round(age));
    }
  }
  function drawDish() {
    t.lastDrawnExposure = t.currentExposure;
    const offset3 = camera.getPosition().clone().sub(t.scene.stage.getPosition());
    const sin = offset3.normalize().dot(t.scene.stage.up);
    t.lastDrawInfo = {
      exposureMs: Math.round(t.currentExposure - t.began),
      source: t.photoDrawing ? t.photoSource : "native",
      estimatedElevationDeg: Math.asin(Math.min(1, Math.abs(sin))) * 180 / Math.PI
    };
    if (t.log.events.placedMs !== t.diagPlacementMs) {
      t.diagPlacementMs = t.log.events.placedMs;
      recentChecks.length = 0;
    }
    const world3 = camera.getPosition().clone().sub(t.scene.stage.getPosition()).mulScalar(t.anchor.meters * 1e3);
    recentChecks.push({
      ms: t.lastDrawInfo.exposureMs,
      source: t.lastDrawInfo.source,
      positionMm: [world3.x, world3.y, world3.z].map(Math.round),
      matched: t.lastFrameCheck?.matched ?? null
    });
    if (recentChecks.length > 12) recentChecks.shift();
    const gap = t.log.trackingVisibilityGaps?.at(-1);
    if (gap && gap.restoredMs == null) {
      gap.restoredMs = Math.round(performance.now() - t.began);
      gap.nextDraw = t.lastDrawInfo;
    }
    t.contactReview.renderDish(t.scene.camera, t.scene.stage, t.scene.dish, t.anchor.meters, t.currentExposure);
    const phase = t.contactReview.pose?.phase;
    const prompt = phase === "initial" ? "置いた直後の皿底を確認" : phase === "side" ? "横から見た皿底を確認" : "同じ場所を映して横へ30 cm";
    const step3 = $("contact-step");
    step3.hidden = false;
    if (step3.textContent !== prompt) step3.textContent = prompt;
    const renderStart=performance.now();
    app.render();
    if(t.log.sogStart.frames.length<12)t.log.sogStart.frames.push({at:renderStart-t.began,ms:performance.now()-renderStart,batches:t.scene.dish.gsplat.instance.meshInstance.instancingCount});
    t.missActive = false;
    samplePlacement(t, sourceRim, t.currentExposure);
    if (!t.log.placedProjection) t.log.placedProjection = projection2(t);
    background.drawImage(snapshot2, 0, 0);
    paired.hidden = false;
    if (!t.wasDrawn) {
      $("viewport").setAttribute("data-placement-frame", "");
      for (const el of rangeButtons) el.hidden = false;
    }
    $("mark-shake").hidden = false;
    $("mark-shift").hidden = $("mark-tilt").hidden = $("mark-size").hidden = false;
    $("mark-float").hidden = false;
    $("mark-sink").hidden = false;
    t.wasDrawn = true;
    if (t.log.events.firstDishFrameMs == null) {
      t.log.presentation.firstDrawMs = performance.now() - t.began;
      t.log.events.firstDishFrameMs = Math.round(t.log.presentation.firstDrawMs);
      if (t.log.historyStorage.mode === "buffered") requestAnimationFrame(() => {
        if (session2 === t && !t.calibrating) savePlacement2(t);
      });
    }
  }
  function drawFromDesk(t2, image, now, exposure, pose = t2.deskPhotos?.estimate(image, alva.intrinsics, now, t2.deskAttitude?.at(exposure), exposure)) {
    if (!pose) {
      const elapsed2 = exposure - t2.continuity?.origin;
      const interval = exposure - t2.continuity?.last;
      const before = { ...t2.log.continuity?.reasons };
      const confirmedNow = t2.wasDrawn && t2.continuity?.bridge(image, alva.intrinsics, camera, t2.anchor.meters, exposure);
      const reasons = t2.log.continuity?.reasons ?? {};
      t2.lastFrameCheck = {
        exposureMs: Math.round(exposure - t2.began),
        shownBefore: t2.wasDrawn,
        lastReferenceAgeMs: Number.isFinite(elapsed2) ? Math.round(elapsed2) : null,
        timeSinceMatchMs: Number.isFinite(interval) ? Math.round(interval) : null,
        latestPoseAgeMs: Number.isFinite(t2.lastPose) ? Math.round(now - t2.lastPose) : null,
        confirmedDrawAgeMs: Number.isFinite(t2.lastDrawnExposure) ? Math.round(now - t2.lastDrawnExposure) : null,
        matched: !!confirmedNow,
        reason: confirmedNow ? null : Object.keys(reasons).find((k) => reasons[k] > (before[k] ?? 0)) ?? "no-confirmation"
      };
      if (t2.wasDrawn) {
        const list = t2.log.woodChecks ??= [];
        if (list.length < 120) list.push({
          ...t2.lastFrameCheck,
          placement: t2.log.contactReview?.placements?.length,
          before: !confirmedNow && !t2.missActive ? recentChecks.slice() : void 0
        });
        t2.missActive = !confirmedNow;
      }
      if (confirmedNow) {
        const confirmed = t2.lastDrawnExposure;
        t2.photoDrawing = true;
        t2.photoSource = "desk-continuity";
        dish.enabled = true;
        drawDish();
        t2.lastDrawnExposure = confirmed;
        return true;
      }
      if (t2.photoDrawing) {
        t2.photoDrawing = false;
        anchorEvent(t2, "desk-photo-interrupted");
      }
      return false;
    }
    if (!t2.photoDrawing) {
      anchorEvent(t2, "desk-photo-drawing");
      say("机の木目で鍋の位置を確認しています。");
    }
    t2.photoDrawing = true;
    t2.photoSource = pose.source ?? "desk-photo";
    t2.log.deskPhotos.shownFrames++;
    camera.setPosition(pose.p);
    camera.setRotation(pose.q);
    dish.enabled = true;
    captureRawPose(t2, exposure);
    t2.recoveredRim?.apply(image, alva.intrinsics, camera, t2.scene.stage, t2.anchor.meters, exposure, t2.photoSource);
    t2.continuity?.remember(image, alva.intrinsics, camera, t2.scene.stage, exposure);
    t2.contactReview.observe(image, alva.intrinsics, camera, t2.scene.stage, t2.anchor.meters, now, exposure, pose.source ?? "desk-photo");
    drawDish();
    if (pose.source === "desk-layout" || pose.source === "desk-wide" || pose.angleConfirmed) {
      t2.log.deskRecovery.firstRedrawMs ??= Math.round(performance.now() - t2.began);
      if (pose.source !== "desk-layout" || !t2.layoutDrawn) anchorEvent(t2, pose.source === "desk-layout" ? "desk-layout-restored" : pose.angleConfirmed ? "desk-angle-restored" : "desk-wide-restored");
      t2.layoutDrawn = pose.source === "desk-layout";
    }
    return true;
  }
  function forget() {
    t.log.trackingResets++;
    t.early?.reset();
    t.trace?.reset(performance.now());
    t.fixed.reset();
    t.quickScale?.reset();
    t.agreement?.reset();
    t.chosen = {};
    gravity.reset();
    clearDesk(t);
    lastGood = null;
  }
  t.restartAfterLoss = () => {
    t.early?.reset();
    t.trace?.reset(performance.now());
    t.fixed.reset();
    t.quickScale?.reset();
    t.agreement?.reset();
    t.chosen = {};
    gravity.reset();
    lastGood = null;
    lostSince = null;
  };
  function frame(_, meta) {
    if (session2 !== t) return;
    try {
      const now = performance.now();
      t.frameMonitor.received(now);
      if (t.placed && now - (t.lastReviewSample ?? 0) > 150) {
        t.lastReviewSample = now;
        const target = camera.camera.worldToScreen(t.scene.stage.getPosition()), canvas = t.scene.app.graphicsDevice.canvas;
        const w = canvas.clientWidth, h = canvas.clientHeight;
        if (t.log.afterPlacement.length < 400) t.log.afterPlacement.push({ ms: Math.round(now - t.began), drawn: t.wasDrawn, trackingLost: !!t.anchor.loss, source: t.wasDrawn ? t.photoDrawing ? t.photoSource : t.deskPhotos?.corrected ? "native-wood" : "native" : "hidden", center: w && h ? [target.x / w, target.y / h] : null });
      }
      if (t.calibrating) return;
      if (t.log.events.readyMs == null) {
        const stats = t.log.trackingFramesBeforeReady;
        if (stats.frames > 0) {
          const gap = now - t.frameTime;
          if (gap > 110) stats.gapsOver110ms++;
          stats.longestGapMs = Math.max(stats.longestGapMs, Math.round(gap));
        }
        stats.frames++;
      }
      t.frameTime = now;
      t.firstFrameAt ??= now;
      if (Math.abs(video.videoWidth / video.videoHeight - capture2.width / capture2.height) > 0.035) {
        if (!t.placed) throw Error("持つ向きが変わりました。カメラを開き直してください。");
        pauseAnchor(t, now, "orientation");
        say("鍋の位置を保存しています。配置したときの画面の向きに戻してください。");
        return;
      }
      const pairThisFrame = t.placed || !!t.pendingTap;
      if (pairThisFrame) preview.paint();
      ctx.drawImage(pairThisFrame ? snapshot2 : video, 0, 0, capture2.width, capture2.height);
      const cameraImage = ctx.getImageData(0, 0, capture2.width, capture2.height);
      if (!acceptLiveFrame(cameraImage)) return;
      const exposure = Number.isFinite(meta?.captureTime) && Math.abs(now - meta.captureTime) < 300 ? meta.captureTime : now;
      t.currentExposure = exposure;
      t.lastFrameCheck = null;
      if (!t.placed) t.early?.capture(cameraImage, exposure);
      const image = trackingFrame(cameraImage);
      if (t.log.events.firstTrackerInputMs === void 0) mark(t, "firstTrackerInputMs");
      const raw = alva.findCameraPose(image, exposure);
      if (raw?.length !== 16 || !raw.every(Number.isFinite)) {
        if (!t.placed) {
          t.deskStartViews = [];
          t.short?.reset();
        }
        if (t.early?.poseFrame) {
          if (t.early.missingPose) t.early.missingPose();
          else t.early.reset();
        }
        if (t.placed) {
          t.trace?.interrupt(now);
          t.fixed.interrupt();
          t.quickScale?.reset();
          t.agreement?.reset();
          pauseAnchor(t, now, "missing-pose", true);
          t.anchor.missing();
          t.deskPhotos.agreeExposure = null;
          if (!drawFromDesk(t, cameraImage, now, exposure)) expireDrawing(t, now);
          return;
        }
        t.trace?.interrupt(now);
        t.fixed.interrupt();
        t.quickScale?.reset();
        t.agreement?.reset();
        t.returnGuide = createReturnGuide();
        if (t.pendingTap) {
          rejected(t, now, "missing-pose");
          t.pendingTap = null;
        }
        t.centralSample = null;
        t.grain?.clear();
        t.hit = null;
        t.savedPlane = null;
        t.observedTable = null;
        t.planePhotos.clear();
        t.preScalePlane = null;
        t.refs = [];
        t.samples = [];
        setCanPlace(false);
        lostSince ??= now;
        dish.enabled = false;
        if (now - lostSince > 550 && lastGood) {
          forget();
        }
        $("target").classList.add("search");
        guideFrame(t, now, false);
      } else {
        if (t.log.events.firstTrackedPoseMs === void 0) mark(t, "firstTrackedPoseMs");
        setTrackedCamera(raw, camera);
        const p = camera.getPosition(), q2 = camera.getRotation();
        if (t.placed) {
          if (lastGood && !t.anchor.loss) {
            const q0 = lastGood.q, agreement = Math.abs(q2.x * q0.x + q2.y * q0.y + q2.z * q0.z + q2.w * q0.w);
            if (now - lastGood.time > 550 || p.distance(lastGood.p) * t.anchor.meters > 0.12 || agreement < 0.98)
              pauseAnchor(t, now, "pose-jump-or-gap", true);
          }
          if (t.anchor.loss) {
            let how;
            if (mode.grainReturn && now - t.anchor.loss.since > 120 && t.deskPhotos.hasMap()) {
              const found = t.deskPhotos.estimate(cameraImage, alva.intrinsics, now, t.deskAttitude?.at(exposure), exposure);
              if (!t.deskPhotos.nativeAgrees(found, camera, t.anchor.meters, exposure)) {
                if (!drawFromDesk(t, cameraImage, now, exposure, found ?? null)) expireDrawing(t, now);
                return;
              }
              t.anchor.loss = null;
              how = "wood-pose-agreement";
            } else how = t.anchor.recover(image, alva.intrinsics, camera, lastGood, now);
            if (!how) {
              if (!drawFromDesk(t, cameraImage, now, exposure)) expireDrawing(t, now);
              return;
            }
            t.continuity?.reset();
            t.photoDrawing = false;
            anchorEvent(t, "restored", { method: how });
            say("元の位置に戻りました。周りから鍋をご覧ください。");
          }
          t.anchor.remember(image, alva.intrinsics, camera, t.scene.stage, now);
        } else if (lostSince !== null && lastGood) {
          const limit2 = t.metric.mapMeters;
          const delta4 = p.distance(lastGood.p);
          const old = lastGood.q, agreement = Math.abs(q2.x * old.x + q2.y * old.y + q2.z * old.z + q2.w * old.w);
          const refDepth = t.anchorDepth || lastGood.depth;
          const nearby = limit2 ? delta4 * limit2 < 0.12 : refDepth > 0 && delta4 < 0.12 * refDepth;
          if (now - lostSince > 550 || !nearby || agreement < 0.98) forget();
        }
        lastGood = { time: now, p: p.clone(), q: q2.clone(), depth: t.hit?.depth || t.samples.at(-1)?.depth || 0 };
        lostSince = null;
        const stamp = meta?.captureTime;
        const time = clockTime(t, "camera", stamp, now), position = [p.x, p.y, p.z], rotation2 = [q2.x, q2.y, q2.z, q2.w];
        t.trace?.pose(now, time, position, rotation2);
        t.fixed.pose(time, position, rotation2);
        t.early?.pose(time, position, rotation2, alva.intrinsics, exposure);
        if (t.early?.active) t.early.poseFrame = true;
        if (!t.chosen.windows) t.short?.frame(cameraImage, alva.intrinsics, exposure, position, rotation2);
        const up = gravity.read(t.tilt, angle2(), camera, now);
        solveScale(t, now);
        t.lastPose = now;
        if (t.metric.mapMeters) captureWindow(t, "outcomeMotion", "scale");
        if (t.placed) {
          dish.enabled = true;
        } else {
          rememberView(t, cameraImage, camera, now);
          observePlane(t, image, camera, alva.intrinsics, up, now, alva);
          const contact = usableContact(t, now);
          if (contact && t.hit?.visual && !t.savedPlane && t.log.events.readyMs === void 0) {
            const data = tabletopReference(grayscale(image), alva.intrinsics, camera);
            t.savedPlane = rememberPlane(contact.hit, camera, t.metric.mapMeters, data, now);
          }
          const available = recordAvailability(t, now, contact);
          setCanPlace(available);
          if (available) {
            t.log.events.placeButtonEnabledMs ??= Math.round(performance.now() - t.began);
            if (t.early?.active) t.early.end();
            finishGrain(t.log.grain, t.log.events.placeButtonEnabledMs);
            noteReady(t, "windows", t.log.events.readyMs);
          }
          if (available && !t.hit?.visual) t.log.recheckedFrames = (t.log.recheckedFrames || 0) + 1;
          if (t.pendingTap) {
            const tap = t.pendingTap;
            t.pendingTap = null;
            traceTap(t, "confirm", now, contact);
            if (available && tap.root === t.planePhotos.views[0] && now - tap.time <= 220) {
              t.log.grainHold.tapConfirmedMs = Math.round(now - tap.time);
              place(t, contact);
            } else rejected(t, now, !available ? t.contactFailure ?? "unavailable" : tap.root !== t.planePhotos.views[0] ? "reference-changed" : "tap-too-old");
          }
          if (!t.placed) guideFrame(t, now, true, available);
        }
        if (t.log.comparison.windows.readyMs != null)
          t.trace?.finish("ready", performance.now());
        if (t.placed) {
          t.deskPhotos.stabilizeNativeHeight(cameraImage, alva.intrinsics, camera, t.scene.stage, t.anchor.meters, now, exposure, t.deskAttitude?.at(exposure));
          t.deskPhotos.observe(cameraImage, alva.intrinsics, camera, t.scene.stage, t.anchor.meters, now, t.deskAttitude?.at(exposure));
          t.depth?.apply(cameraImage, alva.intrinsics, camera, t.scene.stage, t.anchor.meters, exposure);
          t.contactReview.observe(cameraImage, alva.intrinsics, camera, t.scene.stage, t.anchor.meters, now, exposure);
          t.recoveredRim?.reset();
          captureRawPose(t, exposure);
          t.steady.apply(cameraImage, alva.intrinsics, camera, t.scene.stage, now, { log: t.log.rimAlignment, exposure, meters: t.anchor.meters });
          t.returnAppliedAt = null;
          if (dish.enabled && t.nativeReturn?.apply(cameraImage, alva.intrinsics, camera, t.scene.stage, t.anchor.meters, exposure)) t.returnAppliedAt = exposure;
          if (mode.angle && dish.enabled) t.continuity.remember(cameraImage, alva.intrinsics, camera, t.scene.stage, exposure, "native");
        }
      }
      if (t.placed && dish.enabled) {
        drawDish();
      } else if (t.wasDrawn) hidePlacement(t);
    } catch (e) {
      stop(e.message);
    }
  }
}
function captureStartup(t, capture2, stats) {
  return startDecodedFrames({
    video,
    capture: capture2,
    stats,
    transform: createTableFrame(capture2.width, capture2.height, createGrainFrame),
    active: () => session2 === t,
    onCapture: (image, time) => t.early?.capture(image, time),
    warmReference: (time) => t.early?.warmReference(time),
    onPose: (raw, time, k) => {
      if (!t.early?.active) return;
      const matrix = new pc.Mat4();
      matrix.data.set(raw);
      const q2 = new pc.Quat().setFromMat4(matrix);
      t.early.pose(time, [raw[12], -raw[13], -raw[14]], [-q2.x, q2.y, q2.z, q2.w], k);
    },
    onInput: () => mark(t, "firstTrackerInputMs"),
    onError: (e) => {
      if (session2 === t) stop(e.message);
    }
  });
}
function waitForCameraState(t, ready, events) {
  if (ready()) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const signal = t.controller.signal;
    const cancel = () => done(new DOMException("Camera attempt cancelled", "AbortError"));
    function check() {
      if (ready()) done();
    }
    function done(error2) {
      for (const [target, name] of events) target.removeEventListener(name, check);
      signal.removeEventListener("abort", cancel);
      clearInterval(poll);
      if (error2) reject(error2);
      else resolve();
    }
    for (const [target, name] of events) target.addEventListener(name, check);
    const poll = setInterval(check, 250);
    if (signal.aborted) {
      cancel();
      return;
    }
    signal.addEventListener("abort", cancel, { once: true });
    check();
  });
}
var visiblePage = (t) => waitForCameraState(t, () => !document.hidden, [[document, "visibilitychange"]]);
var cameraConstraints = { audio: false, video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 }, height: { ideal: 720 } } };
function cameraFailure(error2) {
  if (error2?.name === "NotAllowedError" || error2?.name === "SecurityError")
    return "カメラの使用を許可できませんでした。SafariのこのWebサイトのカメラ設定を確認し、もう一度ARを開始してください。";
  if (error2?.name === "NotReadableError" || error2?.name === "AbortError")
    return "カメラが中断されました。カメラを使う別のタブやアプリを閉じ、もう一度ARを開始してください。";
  if (error2?.name === "NotFoundError") return "使用できるカメラが見つかりません。カメラを使えるSafariで開いてください。";
  return error2?.message || "カメラ映像を開始できませんでした。もう一度ARを開始してください。";
}
async function start2(event) {
  const tick = performance.now();
  const tap = event?.type === "click" && Number.isFinite(event.timeStamp) && event.timeStamp <= tick && tick - event.timeStamp < 3e4;
  if (session2) return;
  rememberManual();
  const t = { steady: mode.rimJitter ? new SteadyRim() : stabilityTrial ? new TangentSteady() : new SteadyView(), cleanup: [], controller: new AbortController(), lastScan: -Infinity, motionCount: 0 };
  session2 = t;
  beginTrial2(t, "buffered");
  t.log.retryOf = $("retry-of").checked ? lastAttempt?.id ?? null : null;
  if (t.log.retryOf) {
    if (!retryParents.some((row) => row.id === lastAttempt.id)) retryParents.push(lastAttempt);
  } else retryParents = [];
  $("retry-of").checked = false;
  $("retry-of-row").hidden = true;
  $("trial-feedback").value = "";
  $("feedback-row").hidden = true;
  t.startActionAt = tap ? event.timeStamp : tick;
  t.startAction = tap ? "AR start click" : "retry or programmatic start";
  observeTrial(t);
  recordPlacementInput(t, $("place"));
  t.contactReview = new ContactReview2(t.log.contactReview = { method: "three-view-independent-wood", silhouetteOffsetMm: -5.6, placements: [] }, t.began);
  if (speedTrial) t.short = new ShortSweep(t.log.shortSweep = { supportedIntervals: 0, numeric: 0, candidates: [], reasons: {} }, t.began);
  if (document.body.dataset.algorithm !== "v064") t.early = new StartupSlide("v072", t.began, t.log.firstSlide = {});
  t.log.desk = deskPicker.value;
  t.log.improvement = "spread";
  t.log.grain = newGrainStats("persistent");
  Object.assign(t.log.grain, { spreadAccepted: 0, spreadFallback: 0 });
  t.grain = new SpreadTracks("persistent", t.log.grain);
  t.log.rimAlignment = { unit: "tracking pixels", frames: 0, paired: 0, samples: [] };
  t.log.anchorEvents = [];
  t.log.afterPlacement = [];
  t.log.cameraDelivery = { nativeFrames: 0, fallbackFrames: 0, longestGapMs: 0, autoReconnects: 0 };
  t.lastAutoReconnect = -Infinity;
  t.log.variant = "windows";
  t.log.configuration = "current-frame-plane-pair-and-motion";
  t.log.grainHold = {
    maxTrackedCorners: 0,
    preReadyPairMatches: 0,
    secondaryViews: 0,
    secondaryMatches: 0,
    reacquisitions: 0,
    dropsBeforeFirstTap: 0
  };
  t.planePhotos = new TableWitness2(t.log.grainHold);
  t.log.contactCheck = { captured: 0, reasons: {}, firstScaleCheckMs: null, seedAtFirstScale: null, firstConfirmationMs: null };
  if (!referenceMode && new URLSearchParams(location.search).get("review") === "1") t.trace = createTrace(t.began);
  if (mode.scale) t.agreement = new ScaleAgreement(t.log.scaleAgreement = {});
  if (mode.fastScale) t.quickScale = new (mode.reversalScale ? EarlyScale2 : EarlyScale)(t.log.quickScale = { candidates: 0 });
  t.fixed = new MetricScale3(true, () => Math.round(performance.now() - t.began), false);
  t.chosen = {};
  t.metric = metricView(t, "windows");
  const result = () => ({ scaleMs: null, method: null, readyMs: null, readyMeters: null });
  t.log.comparison = { windows: result() };
  t.log.intervalSearch = t.metric.timing;
  t.log.motionSearch = t.fixed.motionTiming;
  $("comparison-result").hidden = true;
  $("measurements").hidden = true;
  $("dish-width").value = "";
  $("dish-width-return").value = "";
  $("mark-shake").hidden = true;
  $("mark-shift").hidden = $("mark-tilt").hidden = $("mark-size").hidden = true;
  $("dish-drift").value = "";
  resetRange();
  t.searchBegan = t.began;
  t.log.surfaceSamples = {
    references: 0,
    extendedReferences: 0,
    extendedMatches: 0,
    nearbyReferences: 0,
    nearbyFits: 0,
    nearbyMatches: 0
  };
  $("save-attempt").hidden = true;
  t.recordStartMotion = referenceMode && new URLSearchParams(location.search).get("review") === "1";
  const clockStats = () => ({ samples: 0, fallback: 0, meanArrivalLagMs: 0 });
  t.log.clocks = { camera: clockStats(), motion: clockStats() };
  t.log.trackingResets = 0;
  t.log.scaleDiagnostics = t.metric.diagnostics;
  t.log.guidance = {};
  $("start").disabled = true;
  $("notice").textContent = "";
  try {
    let closeTracker = function() {
      if (!tracker) return;
      const old = tracker;
      tracker = null;
      old.startup.finish();
      if (old.alva) releaseTracker(old.alva);
    }, prepareTracker = function() {
      const width = video.videoWidth, height = video.videoHeight;
      if (session2 !== t || !width || !height) return;
      const ratio = Math.min(1, 640 / Math.max(width, height));
      const w = Math.round(width * ratio), h = Math.round(height * ratio);
      if (tracker?.w === w && tracker.h === h) return;
      const capture3 = document.createElement("canvas");
      capture3.width = w;
      capture3.height = h;
      closeTracker();
      const job = { w, h, startup: captureStartup(t, capture3, t.log.startupFrames) };
      tracker = job;
      job.pending = runtime.then(async (sdkModule) => {
        if (session2 !== t || tracker !== job) return {};
        mark(t, "trackerInitBeganMs");
        const module = await trackingRuntime(sdkModule.default);
        if (session2 !== t || tracker !== job) return {};
        const alva2 = acquireTracker(sdkModule.AlvaAR, module, w, h);
        attachSweepSeed(alva2, t.log.grainHold, t.began);
        job.alva = alva2;
        mark(t, "trackerPreparedMs");
        job.startup.attach(alva2);
        return { capture: capture3, alva: alva2 };
      });
      job.pending.catch(() => {
      });
    }, offerPlayback = function() {
      if (session2 !== t || document.hidden || !t.playInitial) return;
      $("resume-camera").hidden = false;
      say("カメラ映像を待っています。「カメラを再開」を押してください。");
    }, playInitialStream = function() {
      if (document.hidden) return;
      const source = video.srcObject;
      tapToPlay = false;
      video.play().catch((error2) => {
        if (session2 !== t || !t.playInitial || video.srcObject !== source) return;
        if (error2.name === "NotAllowedError" || error2.name === "AbortError") {
          tapToPlay = error2.name === "NotAllowedError";
          offerPlayback();
        } else stop(error2.message || "カメラ映像を再生できませんでした。もう一度ARを開始してください。");
      });
    };
    if (!navigator.mediaDevices?.getUserMedia) throw Error("HTTPSのSafariで開いてください。");
    if (mode.scale && !referenceMode) beginDelivery2(t.controller.signal, t.began);
    const runtime = import(sdk).then((module) => {
      mark(t, "trackerModuleReadyMs");
      return module;
    });
    runtime.catch(() => {
    });
    $("menu").hidden = true;
    $("ar").hidden = false;
    document.body.classList.add("active", "alva-active");
    clearDesk(t);
    $("place").hidden = true;
    say("カメラを準備しています。");
    const motionHelp = "動きの利用を許可できませんでした。Safariでこのページを開き直し、動きの利用を許可してください。";
    let permissions;
    try {
      permissions = await Promise.all([window.DeviceMotionEvent, window.DeviceOrientationEvent].map((E) => typeof E?.requestPermission === "function" ? E.requestPermission() : "granted"));
    } catch {
      throw Error(motionHelp);
    }
    permission(t, "motionPermissionCallEndMs");
    if (!permissions.every((p) => p === "granted")) throw Error(motionHelp);
    if (session2 !== t) return;
    await visiblePage(t);
    if (session2 !== t) return;
    sensors(t);
    let s;
    t.log.presentation.cameraRequestMs = performance.now() - t.began;
    try {
      s = await navigator.mediaDevices.getUserMedia(cameraConstraints);
    } catch (error2) {
      throw Error(cameraFailure(error2));
    }
    if (session2 !== t) {
      s.getTracks().forEach((track) => track.stop());
      return;
    }
    t.cleanup.push(() => s.getTracks().forEach((track) => track.stop()));
    permission(t, "cameraStreamMs");
    t.log.presentation.streamResolvedMs = performance.now() - t.began;
    if (mode.earlyButton) revealPlacement(t);
    if (mode.startupSpeed && !referenceMode) beginDelivery2(t.controller.signal, t.began);
    await visiblePage(t);
    if (session2 !== t) return;
    let tracker;
    t.log.startupFrames = { captured: 0, submitted: 0, dropped: 0 };
    video.addEventListener("loadedmetadata", prepareTracker, { once: true });
    t.cleanup.push(closeTracker);
    t.cleanup.push(() => video.removeEventListener("loadedmetadata", prepareTracker));
    video.srcObject = s;
    watchTrack(t, s);
    if (session2 !== t) return;
    let tapToPlay = false, reopening = false;
    t.playInitial = async (tapped) => {
      if (!tapped || tapToPlay) {
        playInitialStream();
        return;
      }
      if (reopening) return;
      reopening = true;
      try {
        const previous3 = video.srcObject;
        const replacement = await navigator.mediaDevices.getUserMedia(cameraConstraints);
        if (session2 !== t || !t.playInitial || document.hidden) {
          replacement.getTracks().forEach((tr) => tr.stop());
          return;
        }
        t.cleanup.push(() => replacement.getTracks().forEach((tr) => tr.stop()));
        video.srcObject = replacement;
        watchTrack(t, replacement);
        if (previous3 !== replacement) previous3?.getTracks().forEach((tr) => tr.stop());
        if (session2 === t) playInitialStream();
      } catch (error2) {
        if (session2 === t) stop(cameraFailure(error2));
      } finally {
        reopening = false;
      }
    };
    const playbackReminder = setTimeout(offerPlayback, 4e3);
    t.cleanup.push(() => clearTimeout(playbackReminder));
    t.playInitial();
    const decodedFrame = () => {
      const track = video.srcObject?.getVideoTracks()[0];
      return !document.hidden && track?.readyState === "live" && !track.muted && !video.paused && video.readyState >= 2 && video.videoWidth > 0 && video.videoHeight > 0;
    };
    const frameEvents = [[video, "loadeddata"], [video, "resize"], [video, "playing"], [document, "visibilitychange"]];
    await waitForCameraState(t, decodedFrame, frameEvents);
    if (session2 !== t) return;
    $("resume-camera").hidden = true;
    clearTimeout(playbackReminder);
    tracker?.startup.readFirst();
    const preview = createPreview(t);
    prepareTracker();
    if (!tracker) throw Error("カメラ映像の大きさを取得できませんでした。もう一度開始してください。");
    const cameraStarted = performance.now();
    const watchdog = setInterval(() => {
      if (session2 !== t || document.hidden || t.calibrating || t.suspended) return;
      const now = performance.now();
      const frameAction = t.frameMonitor?.poll(now);
      if (frameAction === "rearm") {
        anchorEvent(t, "video-callback-rearmed");
        t.rearmFrames();
      }
      if (frameAction === "reconnect") {
        suspendCamera(t, "no-new-camera-frame");
        t.retryStream = true;
        if (t.log.cameraDelivery.autoReconnects === 0 || t.log.cameraDelivery.autoReconnects < 2 && t.log.cameraDelivery.framesSinceReset >= 12 && now - t.lastAutoReconnect >= 4500) {
          t.log.cameraDelivery.autoReconnects++;
          t.lastAutoReconnect = now;
          anchorEvent(t, "camera-reconnecting");
          say("カメラ映像が止まりました。接続し直しています。");
          resumeCamera(t, false, true);
        } else say("カメラ映像が止まりました。「カメラを再開」を押してください。");
        return;
      }
      if (now - t.began >= 5e3) captureStartMotion(t);
      if (now - t.began >= 8e3) captureWindow(t, "sweepMotion", "eight-seconds");
      if (t.placed) {
        if (!t.suspended && now - t.frameTime > 550) pauseAnchor(t, now, "camera-frame-gap");
        return;
      }
      if (now - t.lastPose > 220) {
        t.savedPlane = null;
        t.observedTable = null;
        t.planePhotos.clear();
        t.preScalePlane = null;
        setCanPlace(false);
        if ($("instruction").dataset.stage === "ready" || now - t.searchBegan >= 5e3) guideFrame(t, now, false);
        else if (now - t.frameTime > 550) {
          for (const mark2 of dots) positionMark(mark2, null);
        }
      }
      $("view-if-stuck").hidden = t.placed || now - cameraStarted < 5e3 || !$("place").disabled;
      if (now - t.began >= 5e3 && !t.log.waitAt5s && t.log.events.readyMs === void 0) {
        t.log.waitAt5s = waitingState(t);
        mark(t, "waitingSnapshotMs");
      }
      if (now - cameraStarted >= 15e3 && t.log.events.readyMs === void 0 && !t.log.waitAt15s) {
        t.log.waitAt15s = waitingState(t);
        mark(t, "continuedSearchMs");
      }
    }, 200);
    t.cleanup.push(() => clearInterval(watchdog));
    mark(t, "cameraPlayingMs");
    revealPlacement(t);
    cue(t, "aim", performance.now());
    const { capture: capture2, alva } = await tracker.pending;
    if (session2 !== t) return;
    mark(t, "trackerInitDoneMs");
    t.optics = { capture: capture2, intrinsics: alva.intrinsics };
    await new Promise((resolve) => setTimeout(resolve, 0));
    await visiblePage(t);
    if (session2 !== t) return;
    if (!decodedFrame()) {
      t.playInitial();
      offerPlayback();
      await waitForCameraState(t, decodedFrame, frameEvents);
      if (session2 !== t) return;
    }
    t.playInitial = null;
    $("resume-camera").hidden = true;
    tracker.startup.submit();
    const scene = createScene4($("application-canvas"));
    t.scene = scene;
    const contextRelease = scene.app.graphicsDevice.gl?.getExtension("WEBGL_lose_context");
    t.cleanup.push(() => {
      try {
        scene.dispose();
      } finally {
        contextRelease?.loseContext();
      }
    });
    scene.app.autoRender = false;
     scene.load().then(async (config) => {
      if(session2 !== t) return;
      t.config=config;
      mark(t,"assetReadyMs");
      if(prepMode!=="s0") await prepare(pc,scene,prepMode,()=>session2===t,t.log.sogStart);
      if(session2!==t)return;
      t.ready=true;
      t.log.sogStart.ready=performance.now()-t.began;
    }).catch((e) => {
      if (session2 === t) stop(e.message);
    });
    const resize = () => {
      const rect = viewport.getBoundingClientRect(), zoom = Math.max(rect.width / capture2.width, rect.height / capture2.height);
      t.grain.clear();
      t.crop = rect.width > 0 && rect.height > 0 ? visibleCrop(capture2.width, capture2.height, rect.width, rect.height) : null;
      t.preScalePlane = null;
      t.savedPlane = null;
      t.observedTable = null;
      t.planePhotos.clear();
      t.centralSample = null;
      if (t.crop) {
        const frame = $("desk-frame");
        frame.style.width = Math.min(96, 38 * capture2.width / t.crop.w) + "%";
        frame.style.height = Math.min(90, 33 * capture2.height / t.crop.h) + "%";
      }
      scene.camera.camera.fov = 2 * Math.atan(rect.height / (2 * alva.intrinsics.fy * zoom)) * 180 / Math.PI;
    };
    const observer2 = new ResizeObserver(resize);
    observer2.observe(viewport);
    t.cleanup.push(() => observer2.disconnect());
    resize();
    $("optics-open").hidden = !referenceMode;
    tracker.startup.finish();
    frameLoop(t, alva, capture2, tracker.startup.ctx, preview, tracker.startup.transform, tracker.startup.acceptLiveFrame);
  } catch (e) {
    if (session2 === t) stop(e.message);
  }
}
var rangeButtons = [$("range-40"), $("range-60")];
function resetRange() {
  for (const el of rangeButtons) {
    el.hidden = true;
    el.setAttribute("aria-pressed", "false");
  }
}
for (const el of rangeButtons) el.onclick = () => {
  const t = session2;
  if (!t?.placed || !t.wasDrawn) return;
  const rangeCm = el === rangeButtons[0] ? [40, 45] : [60, 65];
  const nominalCm = (rangeCm[0] + rangeCm[1]) / 2;
  const list = t.log.rangeMarks ??= [];
  if (list.length >= 100) {
    say("距離の記録上限です。終了して測定票を保存してください。");
    return;
  }
  list.push({
    ms: Math.round(performance.now() - t.began),
    nominalCm,
    rangeCm,
    rangeSource: "participant-band",
    placement: t.log.contactReview.placements.length,
    lastExposureMs: t.lastDrawInfo?.exposureMs ?? null,
    source: t.lastDrawInfo?.source ?? null
  });
  for (const button2 of rangeButtons) button2.setAttribute("aria-pressed", String(button2 === el));
  say(rangeCm.join("〜") + " cmからの試験開始を記録しました。");
};
for (const [id, kind] of [["mark-shake", "shake"], ["mark-float", "floating"], ["mark-sink", "sinking"], ["mark-shift", "shift"], ["mark-tilt", "tilt"], ["mark-size", "size-change"], ["mark-gone", "gone"]]) {
  $(id).onclick = () => {
    if (!session2?.placed) return;
    markVisual(session2, kind);
    markPlacement(session2, kind);
    say($(id).textContent + "時刻を記録しました。");
  };
}
$("start").onclick = start2;
$("end").onclick = () => stop();
function rememberManual() {
  if (!lastAttempt || $("feedback-row").hidden) return;
  const text = $("trial-feedback").value;
  const manual = { feedbackText: text.trim() ? text : null };
  if (!$("measurements").hidden) {
    const number = (id) => {
      const input = $(id);
      return input.validity.valid && Number.isFinite(input.valueAsNumber) ? input.valueAsNumber : null;
    };
    manual.widthCm = number("dish-width");
    manual.returnWidthCm = number("dish-width-return");
    manual.driftAt30Cm = number("dish-drift");
  }
  lastAttempt.manual = manual;
  updateRecord2(lastAttempt.id, { manual });
}
$("save-attempt").onclick = () => {
  if (!lastAttempt) return;
  if (!$("measurements").hidden && (!$("dish-width").reportValidity() || !$("dish-width-return").reportValidity() || !$("dish-drift").reportValidity())) return;
  rememberManual();
  showTrialResults();
  const url = URL.createObjectURL(new Blob([JSON.stringify([lastAttempt, ...retryParents], null, 2)], { type: "application/json" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = "fukahiro-nabe-" + lastAttempt.version + "-" + lastAttempt.improvement + "-notes-" + lastAttempt.id.replace(/[:.]/g, "-") + ".json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 8e3);
};
$("instruction").style.setProperty("--slide-time", slideMs + "ms");
$("optics-open").onclick = () => {
  const t = session2;
  if (!t?.optics || t.calibrating) return;
  if (!t.placed) t.log.waitAtEnd = waitingState(t);
  t.log.finalProjection = projection2(t);
  captureStartMotion(t);
  captureWindow(t, "outcomeMotion", "optics");
  finishGrain(t.log.grain, Math.round(performance.now() - t.began));
  finish3(t, "画角の測定へ");
  t.calibrating = true;
  overlay.hidden = true;
  $("bottom").hidden = true;
  $("tools").hidden = true;
  $("target").hidden = true;
  hidePlacement(t);
  $("freeze").hidden = false;
  $("optics-form").hidden = true;
  $("optics-form").reset();
  $("optics-help").textContent = "机に定規を横向きに置き、背面レンズを真下に向け、iPhoneを机と平行にします。定規の目盛りが左右の白線に重なる高さで映像を固定してください。";
  $("optics-check").hidden = false;
};
$("freeze").onclick = () => {
  const t = session2;
  if (!t?.calibrating || video.readyState < 2) return;
  const p = projection2(t);
  if (Math.abs(video.videoWidth / video.videoHeight - p.tracking[0] / p.tracking[1]) > 0.035) {
    $("optics-help").textContent = "AR開始時と同じ縦向きに戻してから固定してください。";
    return;
  }
  const still = $("paired-feed");
  still.width = video.videoWidth;
  still.height = video.videoHeight;
  still.getContext("2d").drawImage(video, 0, 0);
  still.hidden = false;
  t.rulerProjection = p;
  const box = viewport.getBoundingClientRect();
  Object.assign(still.style, { width: box.width + "px", height: box.height + "px" });
  $("optics-check").style.setProperty("--guide-y", box.height / 2 + "px");
  $("optics-check").style.setProperty("--guide-left", box.width * 0.2 + "px");
  $("optics-check").style.setProperty("--guide-right", box.width * 0.8 + "px");
  t.cleanup.push(() => {
    still.style.width = "100%";
    still.style.height = "100%";
    for (const prop of ["--guide-y", "--guide-left", "--guide-right"]) $("optics-check").style.removeProperty(prop);
  });
  $("freeze").hidden = true;
  $("optics-form").hidden = false;
  $("optics-help").textContent = "固定した瞬間のレンズの高さと、白線が指す2つの目盛りの差を入力してください。";
};
$("optics-form").onsubmit = (e) => {
  e.preventDefault();
  const t = session2;
  if (!t?.rulerProjection) return;
  const lensHeightCm = $("lens-height").valueAsNumber, measuredSpanCm = $("ruler-span").valueAsNumber;
  if (!(lensHeightCm > 0 && measuredSpanCm > 0)) return;
  const p = t.rulerProjection, guideFraction = 0.6;
  const predictedSpanCm = lensHeightCm * guideFraction * p.viewport[0] / p.fxCss;
  const rulerCheck = {
    lensHeightCm,
    measuredSpanCm,
    guideFraction,
    predictedSpanCm,
    projection: p,
    measuredVisibleHorizontalFov: 2 * Math.atan(measuredSpanCm / (2 * lensHeightCm * guideFraction)) * 180 / Math.PI
  };
  updateRecord2(t.log.id, { rulerCheck });
  t.log.rulerCheck = rulerCheck;
  stop("画角の測定を保存しました。");
};
$("optics-close").onclick = () => stop("円盤の記録を保存しました。");
if (referenceMode) $("subject").textContent = "25cmの基準円盤を机に置く";
$("start").disabled = false;
$("place").onclick = () => {
  if (session2?.scene) requestPlace(session2);
};
$("target").onclick = () => $("place").click();
$("replace").onclick = () => {
  if (!session2?.placed || session2.suspended) return;
  anchorEvent(session2, "manual-replace");
  if (session2.anchor.loss) {
    session2.restartAfterLoss();
  }
  session2.searchBegan = performance.now();
  clearDesk(session2);
  cue(session2, "aim", performance.now());
};
$("retry").onclick = () => {
  if (!session2) return;
  stop("再試行");
  $("retry-of").checked = true;
  start2();
};
$("turn-left").onclick = () => session2?.scene?.stage.rotateLocal(0, -15, 0);
$("turn-right").onclick = () => session2?.scene?.stage.rotateLocal(0, 15, 0);
function suspendCamera(t, reason) {
  if (!t.scene) return;
  if (!t.suspended) {
    t.deskPhotos?.interrupt();
    t.suspended = true;
    if (t.placed) {
      savePlacement2(t);
      pauseAnchor(t, performance.now(), reason);
    } else if (!t.calibrating) {
      t.restartAfterLoss?.();
      clearDesk(t);
    }
    anchorEvent(t, "camera-paused", { reason, placed: t.placed });
    const track = video.srcObject?.getVideoTracks()[0];
    if (track) track.enabled = false;
    video.pause();
    viewport.removeAttribute("data-preview-frame");
  }
  $("resume-camera").hidden = false;
  say(t.placed ? "配置を保持しています。カメラを再開すると元の机を確認します。" : "カメラが一時停止しています。「カメラを再開」で机を映せます。");
}
function watchTrack(t, stream) {
  const track = stream.getVideoTracks()[0];
  let muteTimer;
  const current2 = () => session2 === t && video.srcObject === stream;
  const ended = () => {
    if (!current2()) return;
    if (t.scene) suspendCamera(t, "track-ended");
    else stop("カメラ映像が中断されました。もう一度ARを開始してください。");
  };
  const unmute = () => clearTimeout(muteTimer);
  const mute = () => {
    unmute();
    muteTimer = setTimeout(() => {
      if (current2() && t.scene && track.muted && !document.hidden) suspendCamera(t, "track-muted");
    }, 1500);
  };
  track?.addEventListener("ended", ended);
  track?.addEventListener("mute", mute);
  track?.addEventListener("unmute", unmute);
  t.cleanup.push(() => {
    unmute();
    track?.removeEventListener("ended", ended);
    track?.removeEventListener("mute", mute);
    track?.removeEventListener("unmute", unmute);
  });
  if (!track || track.readyState === "ended") ended();
}
function resumePlayback(t, stream) {
  return new Promise((resolve, reject) => {
    const signal = t.controller.signal;
    let settled = false;
    function finish4(fresh, error2) {
      if (settled) return;
      settled = true;
      frames.stop();
      clearTimeout(limit2);
      signal.removeEventListener("abort", abort);
      if (error2) reject(error2);
      else resolve(fresh);
    }
    function accept() {
      if (session2 !== t || video.srcObject !== stream || document.hidden) {
        finish4(false);
        return;
      }
      const track = stream.getVideoTracks()[0];
      if (track?.readyState === "live" && !track.muted) finish4(true);
    }
    const abort = () => finish4(false);
    const frames = watchCameraFrames(video, accept, () => session2 === t && video.srcObject === stream && !document.hidden);
    const limit2 = setTimeout(() => finish4(false), 3e3);
    signal.addEventListener("abort", abort, { once: true });
    video.play().catch((error2) => finish4(false, error2));
  });
}
async function resumeCamera(t, tapped, replaceStalled = false) {
  if (!t?.suspended || document.hidden) return;
  if (t.resuming && (!tapped || t.resuming.tapped)) return;
  const track = video.srcObject?.getVideoTracks()[0];
  if (track?.readyState !== "live" && !tapped && !replaceStalled) return;
  const replace = replaceStalled || track?.readyState !== "live" || tapped && (track.muted || t.retryStream || t.resuming);
  const job = { tapped };
  t.resuming = job;
  const current2 = () => session2 === t && t.resuming === job;
  try {
    if (!replace) track.enabled = true;
    else {
      const previous3 = video.srcObject;
      const stream = await navigator.mediaDevices.getUserMedia(cameraConstraints);
      if (!current2() || document.hidden) {
        stream.getTracks().forEach((tr) => tr.stop());
        return;
      }
      t.cleanup.push(() => stream.getTracks().forEach((tr) => tr.stop()));
      video.srcObject = stream;
      watchTrack(t, stream);
      if (previous3 !== stream) previous3?.getTracks().forEach((tr) => tr.stop());
    }
    const fresh = await resumePlayback(t, video.srcObject);
    if (!current2()) return;
    if (document.hidden) {
      const active = video.srcObject?.getVideoTracks()[0];
      if (active) active.enabled = false;
      video.pause();
      return;
    }
    if (!fresh) {
      t.retryStream = true;
      $("resume-camera").hidden = false;
      say("カメラ映像が戻っていません。「カメラを再開」で再接続してください。");
      return;
    }
    t.retryStream = false;
    t.suspended = false;
    t.frameTime = performance.now();
    $("resume-camera").hidden = true;
    t.resumeFrames?.();
    anchorEvent(t, "camera-resumed", { placed: t.placed });
    if (t.placed) say("鍋を置いた机の木目を映してください。元の位置を確認します。");
    else if (!t.calibrating) {
      t.searchBegan = t.frameTime;
      cue(t, "aim", t.frameTime);
    }
  } catch (error2) {
    if (current2()) {
      $("resume-camera").hidden = false;
      say(tapped ? cameraFailure(error2) : "カメラが一時停止しています。「カメラを再開」を押してください。");
    }
  } finally {
    if (current2()) t.resuming = null;
  }
}
$("resume-camera").onclick = () => {
  if (session2?.playInitial) session2.playInitial(true);
  else resumeCamera(session2, true);
};
window.addEventListener("pagehide", (e) => {
  if (!e.persisted) {
    stop();
    return;
  }
  if (session2) suspendCamera(session2, "page-cached");
});
window.addEventListener("pageshow", () => resumeCamera(session2, false));
document.addEventListener("visibilitychange", () => {
  const t = session2;
  if (!t) return;
  if (document.hidden) {
    suspendCamera(t, "page-hidden");
  } else if (t.suspended) resumeCamera(t, false);
  else if (t.playInitial && video.paused) t.playInitial();
});
