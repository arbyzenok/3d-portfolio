'use strict';

// Data and paths are relative to index.html, so project Pages URLs work unchanged.
const MODELS = Object.freeze({
  fit: { title: 'Goggles / Fit', number: '01', triangles: '61 200', file: './goggles-fit.glb', poster: './goggles-fit.png' },
  redline: { title: 'Goggles / Redline', number: '02', triangles: '90 237', file: './goggles-redline.glb', poster: './goggles-redline.jpg' },
  controller: { title: 'FPV Controller', number: '03', triangles: '39 259', file: './controller.glb', poster: './controller.png' }
});
const ENGINE = 'https://cdn.jsdelivr.net/npm/@google/model-viewer@4.4.0/dist/model-viewer.min.js';
const orbit = '30deg 72deg 102%';
const dialog = document.querySelector('#inspection');
const slot = document.querySelector('#model-slot');
const poster = document.querySelector('#stage-poster');
const statusText = document.querySelector('#status');
const retry = document.querySelector('#retry');
const reset = document.querySelector('#reset');
let enginePromise = null;
let current = null;
let scene = null;
let trigger = null;
let sequence = 0;
let slow = 0;

function loadEngine() {
  if (customElements.get('model-viewer')) return Promise.resolve();
  if (!enginePromise) {
    enginePromise = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.type = 'module';
      script.crossOrigin = 'anonymous';
      script.src = ENGINE;
      function fail() {
        clearTimeout(timeout);
        script.remove();
        reject(new Error('Viewer did not load'));
      }
      const timeout = setTimeout(fail, 35000);
      script.onerror = fail;
      script.onload = () => {
        clearTimeout(timeout);
        if (customElements.get('model-viewer')) resolve();
        else fail();
      };
      document.head.append(script);
    }).catch(error => { enginePromise = null; throw error; });
  }
  return enginePromise;
}
function releaseScene() {
  clearTimeout(slow);
  slot.replaceChildren();
  scene = null;
  poster.hidden = false;
  retry.hidden = true;
  reset.disabled = true;
}
function viewerError(message) {
  releaseScene();
  statusText.textContent = message;
  retry.hidden = false;
}
async function loadCurrent() {
  if (!current) return;
  const entry = current;
  const run = ++sequence;
  releaseScene();
  statusText.textContent = 'Загрузка просмотрщика…';
  try { await loadEngine(); }
  catch { if (sequence === run) viewerError('Не удалось загрузить просмотрщик. Проверьте подключение.'); return; }
  if (sequence !== run || !dialog.open) return;
  statusText.textContent = 'Загрузка модели…';
  const el = document.createElement('model-viewer');
  scene = el;
  const attrs = {
    alt: entry.title + ', интерактивная 3D-модель',
    poster: entry.poster, 'camera-controls': '', 'camera-orbit': orbit,
    'camera-target': 'auto auto auto', 'field-of-view': 'auto',
    'interaction-prompt': 'none', 'touch-action': 'none', loading: 'eager',
    'shadow-intensity': '0.55', 'shadow-softness': '1', 'environment-image': 'neutral',
    'min-camera-orbit': 'auto auto 18%', 'max-camera-orbit': 'auto auto 240%'
  };
  for (const [k,v] of Object.entries(attrs)) el.setAttribute(k,v);
  el.addEventListener('load', () => {
    if (sequence !== run || scene !== el) return;
    clearTimeout(slow);
    poster.hidden = true;
    reset.disabled = false;
    statusText.textContent = '';
  }, { once: true });
  el.addEventListener('error', () => {
    if (sequence === run && scene === el) viewerError('Модель не открылась. Рендер остаётся доступен.');
  }, { once: true });
  el.addEventListener('progress', event => {
    if (sequence !== run || scene !== el || !reset.disabled) return;
    const percentage = Math.round((event.detail?.totalProgress || 0) * 100);
    if (percentage > 0 && percentage < 100) statusText.textContent = 'Загрузка модели: ' + percentage + '%';
  });
  slow = setTimeout(() => { if (sequence === run && reset.disabled) statusText.textContent = 'Модель ещё загружается…'; }, 30000);
  el.setAttribute('src', entry.file);
  slot.append(el);
}
function openModel(key, button) {
  if (!Object.hasOwn(MODELS,key)) return;
  current = MODELS[key];
  trigger = button;
  document.querySelector('#viewer-name').textContent = current.title;
  document.querySelector('#viewer-label').textContent = 'Объект ' + current.number + ' / ' + String(Object.keys(MODELS).length).padStart(2, '0') + (current.triangles ? ' · ' + current.triangles + ' треугольников' : '');
  poster.src = current.poster;
  dialog.showModal();
  document.body.classList.add('viewer-open');
  loadCurrent();
}
for (const button of document.querySelectorAll('button[data-model]')) {
  button.addEventListener('click', () => openModel(button.dataset.model, button));
}
document.querySelector('#close').addEventListener('click', () => dialog.close());
// Dragging from inside the model onto the backdrop must not dismiss the viewer.
let outsideDown = false;
function outside(event) {
  if (event.target !== dialog) return false;
  const r = dialog.getBoundingClientRect();
  return event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom;
}
dialog.addEventListener('pointerdown', event => { outsideDown = outside(event); });
dialog.addEventListener('pointerup', event => { if (outsideDown && outside(event)) dialog.close(); outsideDown = false; });
dialog.addEventListener('close', () => {
  ++sequence;
  current = null;
  releaseScene();
  statusText.textContent = '';
  document.body.classList.remove('viewer-open');
  trigger?.focus({ preventScroll: true });
  trigger = null;
});
retry.addEventListener('click', loadCurrent);
reset.addEventListener('click', () => {
  if (!scene || reset.disabled) return;
  scene.cameraTarget = 'auto auto auto';
  scene.cameraOrbit = orbit;
  scene.fieldOfView = 'auto';
  scene.jumpCameraToGoal?.();
});
