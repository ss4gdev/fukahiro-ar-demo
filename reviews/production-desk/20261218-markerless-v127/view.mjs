const byId = id => document.getElementById(id);
const canvas = byId('view');
const loading = byId('loading');
const clamp = (x, min, max) => Math.max(min, Math.min(max, x));

function controls(scene, item) {
  const {camera, stage} = scene;
  // The AR model is centred on the tabletop in metres. Frame the long axis
  // against the smaller viewport dimension so portrait and landscape both fit.
  const width = item.widthCm / 100;
  const height = item.heightCm > 0 ? item.heightCm / 100 : width * .2;
  const pivot = height * .45;
  stage.rotateLocal(0, item.rimYawOffsetDegrees || 0, 0);
  camera.camera.nearClip = width * .01;
  camera.camera.farClip = width * 40;
  camera.camera.fov = 40;
  let yaw, pitch, zoom;
  function update() {
    const aspect = canvas.clientWidth / Math.max(1, canvas.clientHeight);
    const tangent = Math.tan(Math.PI / 9) * Math.min(1, Math.max(.1, aspect));
    const distance = Math.hypot(width, height) * .6 / Math.sin(Math.atan(tangent)) / zoom;
    const horizontal = distance * Math.cos(pitch);
    camera.setPosition(horizontal * Math.sin(yaw), pivot + distance * Math.sin(pitch), horizontal * Math.cos(yaw));
    camera.lookAt(0, pivot, 0);
    byId('out').disabled = zoom <= .6;
    byId('in').disabled = zoom >= 4;
  }
  function reset() {
    yaw = 0;
    pitch = .65;
    zoom = 1;
    update();
  }
  function changeZoom(factor) {
    zoom = clamp(zoom * factor, .6, 4);
    update();
  }
  function rotate(dx, dy) {
    yaw -= dx;
    pitch = clamp(pitch + dy, .02, Math.PI/2 - .01);
    update();
  }

  const fingers = new Map();
  function gap() {
    const [a, b] = fingers.values();
    return b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
  }
  canvas.addEventListener('pointerdown', e => {
    if (fingers.size >= 2 || e.button !== 0) return;
    canvas.setPointerCapture(e.pointerId);
    fingers.set(e.pointerId, {x:e.clientX, y:e.clientY});
  });
  for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    canvas.addEventListener(event, e => fingers.delete(e.pointerId));
  }
  canvas.addEventListener('pointermove', e => {
    const previous = fingers.get(e.pointerId);
    if (!previous) return;
    const before = gap();
    fingers.set(e.pointerId, {x:e.clientX, y:e.clientY});
    if (fingers.size === 1) rotate((e.clientX-previous.x)*.009, (e.clientY-previous.y)*.006);
    else if (before && gap()) changeZoom(gap() / before);
  });
  canvas.addEventListener('wheel', e => {
    e.preventDefault();
    changeZoom(Math.exp(-e.deltaY * .0014));
  }, {passive:false});
  canvas.addEventListener('keydown', e => {
    const keys = {
      ArrowLeft:()=>rotate(-.15, 0), ArrowRight:()=>rotate(.15, 0),
      ArrowDown:()=>rotate(0, .12), ArrowUp:()=>rotate(0, -.12),
      '+':()=>changeZoom(1.2), '-':()=>changeZoom(1/1.2), Home:reset
    };
    if (!Object.hasOwn(keys, e.key)) return;
    e.preventDefault();
    keys[e.key]();
  });
  byId('in').onclick = () => changeZoom(1.2);
  byId('out').onclick = () => changeZoom(1/1.2);
  byId('reset').onclick = reset;
  reset();
  const observer = new ResizeObserver(update);
  observer.observe(canvas);
  window.addEventListener('pagehide', event => {
    if (!event.persisted) {
      observer.disconnect();
      scene.dispose();
    }
  });
}

try {
  const {item} = await import('./item.mjs');
  const {id} = item;
  document.title = '深廣｜' + item.title + '｜3D';
  byId('subject').textContent = item.title;
  byId('back').href = './#' + encodeURIComponent(id);
  byId('size').textContent = 'ARでの表示幅 ' + item.widthCm + ' cm（仮）';
  byId('ar').href = './ar.html?item=' + encodeURIComponent(id);
  byId('ar').hidden = false;
  loading.textContent = '3Dを読み込んでいます… ' + (item.bytes / 1e6).toFixed(1) + ' MB';
  const {createScene} = await import('./ar-model.mjs');
  const scene = createScene(canvas);
  const config = await scene.load();
  if (config?.modelDelivery?.verifiedSha256 !== item.sourceSHA256) {
    scene.dispose();
    throw Error('選んだ商品の3Dデータを確認できませんでした。');
  }
  controls(scene, item);
  scene.dish.enabled = true;
  await new Promise(resolve => scene.app.once('frameend', resolve));
  canvas.dataset.modelHash = item.sourceSHA256;
  canvas.dataset.ready = 'true';
  loading.hidden = true;
  byId('controls').hidden = false;
} catch (error) {
  byId('hint').hidden = true;
  loading.textContent = '3Dを表示できませんでした。' + error.message;
  const retry = document.createElement('button');
  retry.textContent = '再読み込み';
  retry.onclick = () => location.reload();
  loading.append(retry);
}
