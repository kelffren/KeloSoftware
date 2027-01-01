// kelo-guia — guía visual de la primera vez, solo en Camino y sobre EMPEZAR.
// Un toque fuera del objetivo la salta.
import { setGuideOpen } from './kelo-breath.mjs?v=gamif-fix-1';
import { caminoStart, watchHintContext } from './kelo-hints.mjs?v=gamif-fix-1';

export const GUIDE_KEY = 'kelo-guia-ganar-mas-v1';

let layer = null;
let active = false;
let pending = false;
let installed = false;
let timer = 0;
let watch = 0;

const done = () => { try { return localStorage.getItem(GUIDE_KEY) === 'done'; } catch { return false; } };
const markDone = () => { try { localStorage.setItem(GUIDE_KEY, 'done'); } catch {} };

function clearTimers() {
  clearTimeout(timer);
  clearInterval(watch);
  timer = 0;
  watch = 0;
}

export function cancelGuide(save = false) {
  clearTimers();
  active = false;
  layer?.remove();
  layer = null;
  if (save) { pending = false; markDone(); }
  document.removeEventListener('keydown', onKey, true);
  document.removeEventListener('pointerdown', onDocPointer, true);
  setGuideOpen(false);
}

function onKey(e) {
  if (!active) return;
  if (e.key === 'Escape') { e.preventDefault(); cancelGuide(true); }
}

function onDocPointer(e) {
  if (!active) return;
  if (e.target?.closest?.('.kg-shade')) return;
  const target = caminoStart();
  if (!target) { cancelGuide(false); return; }
  if (e.target === target || target.contains(e.target)) cancelGuide(true);
}

function place(focus = false) {
  if (!active || !layer) return;
  const target = caminoStart();
  if (!target) { cancelGuide(false); return; }
  const r = target.getBoundingClientRect();
  const W = innerWidth, H = innerHeight;
  const pad = 8;
  const top = Math.max(0, r.top - pad), left = Math.max(0, r.left - pad);
  const w = Math.min(W, r.right + pad) - left, h = Math.min(H, r.bottom + pad) - top;
  layer.querySelector('.kg-hole').style.cssText = 'top:' + top + 'px;left:' + left + 'px;width:' + w + 'px;height:' + h + 'px';
  const boxes = [
    [0, 0, W, top],
    [0, top + h, W, Math.max(0, H - top - h)],
    [0, top, left, h],
    [left + w, top, Math.max(0, W - left - w), h],
  ];
  layer.querySelectorAll('.kg-shade').forEach((s, i) => {
    const b = boxes[i];
    s.style.cssText = 'top:' + b[1] + 'px;left:' + b[0] + 'px;width:' + b[2] + 'px;height:' + b[3] + 'px';
  });
  const coach = layer.querySelector('.kg-coach');
  const cr = coach.getBoundingClientRect();
  const ch = cr.height || 64, cw = cr.width || 300;
  const below = top + h + 12;
  const putBelow = below + ch + 12 < H - 70;
  coach.style.top = (putBelow ? below : Math.max(8, top - ch - 48)) + 'px';
  coach.style.left = Math.max(8, Math.min(left, W - cw - 8)) + 'px';
  const arrow = layer.querySelector('.kg-arrow');
  arrow.style.left = Math.max(8, Math.min(W - 44, left + w / 2 - 18)) + 'px';
  arrow.style.top = (putBelow ? top + h - 2 : top - 40) + 'px';
  arrow.classList.toggle('is-down', !putBelow);
  if (focus) { try { target.focus({ preventScroll: true }); } catch {} }
}

function build() {
  layer = document.createElement('div');
  layer.className = 'kg-layer';
  layer.setAttribute('role', 'dialog');
  layer.setAttribute('aria-modal', 'false');
  layer.setAttribute('aria-label', 'Guía visual');
  for (let i = 0; i < 4; i++) {
    const s = document.createElement('div');
    s.className = 'kg-shade';
    s.addEventListener('pointerdown', () => { if (active) cancelGuide(true); });
    layer.append(s);
  }
  layer.insertAdjacentHTML('beforeend',
    '<div class="kg-hole"></div>' +
    '<div class="kg-coach"><img class="kg-face" src="./assets/ganar-mas-espacio/cine-w1/mrs-johnson-avatar.webp" alt=""><p class="kg-bubble" aria-live="polite">Toca EMPEZAR para seguir</p></div>' +
    '<div class="kg-arrow" aria-hidden="true"></div>' +
    '<div class="kg-skip">Toca fuera para saltar</div>');
  document.body.append(layer);
}

function schedule() {
  clearTimeout(timer);
  timer = 0;
  if (!pending || active) return;
  if (!caminoStart()) return;
  timer = setTimeout(() => {
    timer = 0;
    startGuide(false);
  }, 700);
}

function contextChanged(reason) {
  if (reason === 'layout') {
    if (active) place(false);
    else if (pending && !timer) schedule();
    return;
  }
  // Al cambiar de pestaña o abrir un modal: fuera temporizadores y guía visible.
  cancelGuide(false);
  schedule();
}

function installWatcher() {
  if (installed) return;
  installed = true;
  watchHintContext(contextChanged);
}

export function startGuide(force = false) {
  installWatcher();
  if (!force && done()) return;
  if (active) return;
  pending = true;
  if (document.querySelector('.gms-onboard') || !caminoStart()) return;
  clearTimers();
  active = true;
  setGuideOpen(true);
  build();
  document.addEventListener('pointerdown', onDocPointer, true);
  document.addEventListener('keydown', onKey, true);
  place(true);
  if (active) watch = setInterval(() => { if (active && !caminoStart()) cancelGuide(false); }, 200);
}

export function renderGuideRepeat() {
  const wrap = document.createElement('div');
  wrap.className = 'kg-repeat';
  const b = document.createElement('button');
  b.type = 'button';
  b.textContent = 'Repetir guía';
  b.addEventListener('click', () => {
    try { localStorage.removeItem(GUIDE_KEY); } catch {}
    pending = true;
    const camino = [...document.querySelectorAll('.gme-tab')].find(x => /Camino/.test(x.textContent || ''));
    camino?.click();
    installWatcher();
    schedule();
  });
  wrap.append(b);
  return wrap;
}

export function installGuide(yoPanel) {
  try {
    const yo = yoPanel || document.querySelector('.gmj-panel--yo');
    if (yo && !yo.querySelector('.kg-repeat')) {
      const method = yo.querySelector('.gm-method');
      const rep = renderGuideRepeat();
      if (method) method.before(rep); else yo.append(rep);
    }
    installWatcher();
    if (!done()) {
      pending = true;
      if (!active) schedule();
    }
  } catch {}
}
