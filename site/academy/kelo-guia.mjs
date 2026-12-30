// kelo-guia — guía visual de la primera vez. Un toque fuera del objetivo la salta.
// Pasos: camino → EMPEZAR → escuchar → elegir → Comprobar → Practicar → Yo.
import { setGuideOpen } from './kelo-breath.mjs?v=mascota-5';

export const GUIDE_KEY = 'kelo-guia-ganar-mas-v1';
const STEPS = [
  { id: 'camino', text: 'Este es tu camino', find: () => document.querySelector('.gmj-board, .gmj-node.is-current') },
  { id: 'empezar', text: 'Toca EMPEZAR para seguir', find: () => document.querySelector('.gmj-start-btn') },
  { id: 'escuchar', text: 'Escucha la frase primero', find: () => [...document.querySelectorAll('.gm30-player button')].find(b => /Escuchar|Reproducir/i.test(b.textContent || '')) },
  { id: 'elegir', text: 'Elige la respuesta correcta', find: () => document.querySelector('.gm30-player .gm-turn-choices button, .gm30-player button.gm30-opt, .gm30-player [class*="choice"] button, .gm30-player [class*="opt"]') },
  { id: 'comprobar', text: 'Comprueba y continúa', find: () => [...document.querySelectorAll('.gm30-player button')].find(b => /Comprobar|Continuar/i.test((b.textContent || '').trim())) },
  { id: 'practicar', text: 'Aquí practicas lo aprendido', find: () => [...document.querySelectorAll('.gme-tab')].find(b => /Practicar/.test(b.textContent || '')) },
  { id: 'yo', text: 'Aquí ves tu progreso', find: () => [...document.querySelectorAll('.gme-tab')].find(b => /^Yo$/.test((b.textContent || '').trim())) },
];

let idx = 0;
let layer = null;
let active = false;
let prevFocus = null;
let timer = 0;

const done = (storage = localStorage) => { try { return storage.getItem(GUIDE_KEY) === 'done'; } catch { return false; } };
const markDone = (storage = localStorage) => { try { storage.setItem(GUIDE_KEY, 'done'); } catch {} };

function visible(n) {
  if (!n || !n.isConnected) return false;
  const r = n.getBoundingClientRect();
  return r.width > 2 && r.height > 2 && !n.closest('[hidden]');
}

function close(save = true) {
  active = false;
  clearTimeout(timer);
  if (save) markDone();
  layer?.remove();
  layer = null;
  setGuideOpen(false);
  document.removeEventListener('keydown', onKey, true);
  document.removeEventListener('pointerdown', onDocPointer, true);
  if (prevFocus && prevFocus.isConnected) { try { prevFocus.focus({ preventScroll: true }); } catch {} }
}

function onKey(e) {
  if (!active) return;
  if (e.key === 'Escape') { e.preventDefault(); close(true); }
}

function place() {
  if (!active || !layer) return;
  const step = STEPS[idx];
  const target = step.find();
  if (!visible(target)) {
    // Si el objetivo no está (p. ej. el nodo abrió la lección), pasa al siguiente que sí se vea.
    for (let j = idx + 1; j < STEPS.length; j++) {
      if (visible(STEPS[j].find())) { idx = j; place(); return; }
    }
    timer = setTimeout(place, 500);
    return;
  }
  const r = target.getBoundingClientRect();
  const pad = 8;
  const hole = layer.querySelector('.kg-hole');
  const shades = layer.querySelectorAll('.kg-shade');
  const top = Math.max(0, r.top - pad), left = Math.max(0, r.left - pad);
  const w = r.width + pad * 2, h = r.height + pad * 2;
  hole.style.cssText = 'top:' + top + 'px;left:' + left + 'px;width:' + w + 'px;height:' + h + 'px';
  // cuatro paneles alrededor del foco
  const W = innerWidth, H = innerHeight;
  const boxes = [
    [0, 0, W, top],
    [0, top + h, W, Math.max(0, H - top - h)],
    [0, top, left, h],
    [left + w, top, Math.max(0, W - left - w), h],
  ];
  shades.forEach((s, i) => {
    const b = boxes[i];
    s.style.cssText = 'top:' + b[1] + 'px;left:' + b[0] + 'px;width:' + b[2] + 'px;height:' + b[3] + 'px';
  });
  const coach = layer.querySelector('.kg-coach');
  const below = top + h + 12;
  const putBelow = below + 90 < H - 70;
  coach.style.top = (putBelow ? below : Math.max(8, top - 92)) + 'px';
  coach.style.left = Math.min(Math.max(8, left), W - 300) + 'px';
  const arrow = layer.querySelector('.kg-arrow');
  arrow.style.left = Math.min(W - 36, left + w / 2 - 14) + 'px';
  arrow.style.top = (putBelow ? top + h - 2 : top - 40) + 'px';
  arrow.classList.toggle('is-down', !putBelow);
  layer.querySelector('.kg-bubble').textContent = step.text;
  try { target.focus({ preventScroll: true }); } catch {}
}

function advance() {
  idx += 1;
  if (idx >= STEPS.length) { close(true); return; }
  place();
}

function onDocPointer(e) {
  if (!active) return;
  if (e.target?.closest?.('.kg-shade')) return; // lo maneja el panel
  const step = STEPS[idx];
  const target = step.find();
  if (target && (e.target === target || target.contains(e.target))) setTimeout(advance, 400);
}

function onPointer(e) {
  if (!active) return;
  const step = STEPS[idx];
  const target = step.find();
  if (target && (e.target === target || target.contains(e.target))) {
    setTimeout(advance, 350);
    return;
  }
  // Un toque fuera salta la guía.
  close(true);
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
    s.addEventListener('pointerdown', onPointer);
    layer.append(s);
  }
  const hole = document.createElement('div');
  hole.className = 'kg-hole';
  layer.append(hole);
  const coach = document.createElement('div');
  coach.className = 'kg-coach';
  const img = document.createElement('img');
  img.className = 'kg-face';
  img.src = './assets/ganar-mas-espacio/cine-w1/mrs-johnson-avatar.webp';
  img.alt = '';
  const bubble = document.createElement('p');
  bubble.className = 'kg-bubble';
  bubble.setAttribute('aria-live', 'polite');
  coach.append(img, bubble);
  layer.append(coach);
  const arrow = document.createElement('div');
  arrow.className = 'kg-arrow';
  arrow.setAttribute('aria-hidden', 'true');
  layer.append(arrow);
  const skip = document.createElement('div');
  skip.className = 'kg-skip';
  skip.textContent = 'Toca fuera para saltar';
  layer.append(skip);
  document.body.append(layer);
}

export function startGuide(force = false) {
  if (!force && done()) return;
  if (active) return;
  active = true;
  idx = 0;
  prevFocus = document.activeElement;
  setGuideOpen(true);
  build();
  document.addEventListener('pointerdown', onDocPointer, true);
  document.addEventListener('keydown', onKey, true);
  place();
  addEventListener('resize', place);
}

export function renderGuideRepeat() {
  const wrap = document.createElement('div');
  wrap.className = 'kg-repeat';
  const b = document.createElement('button');
  b.type = 'button';
  b.textContent = 'Repetir guía';
  b.addEventListener('click', () => {
    try { localStorage.removeItem(GUIDE_KEY); } catch {}
    const camino = [...document.querySelectorAll('.gme-tab')].find(x => /Camino/.test(x.textContent || ''));
    camino?.click();
    setTimeout(() => startGuide(true), 400);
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
    if (!done()) {
      const wait = () => {
        if (document.querySelector('.gms-onboard')) { setTimeout(wait, 400); return; }
        startGuide(false);
      };
      setTimeout(wait, 700);
    }
  } catch {}
}
