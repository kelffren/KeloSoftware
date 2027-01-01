// kelo-breath — controlador central de respiración. Solo UN elemento respira a la vez.
// Siguiente paso: en «Yo», «Activar avisos» si aún no están activos; en la lección,
// Comprobar/Continuar o la opción por escuchar; en el camino, EMPEZAR (o el nodo actual).
// Se detiene al interactuar y vuelve tras ~4 s sin actividad. reduced-motion: solo contorno/color.

import { caminoStart, lessonVisible, openModals, onScreen, watchHintContext } from './kelo-hints.mjs?v=gamif-fix-1';

const IDLE_MS = 4000;
let current = null;
let paused = false;
let idleTimer = 0;
let started = false;
let guideOpen = false;

const reduced = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; } };
const visible = (n) => {
  if (!n || !n.isConnected || n.disabled || n.hidden) return false;
  if (n.closest('[hidden]')) return false;
  const r = n.getBoundingClientRect();
  if (r.width < 2 || r.height < 2) return false;
  const cs = getComputedStyle(n);
  return cs.visibility !== 'hidden' && cs.display !== 'none';
};

function clear() {
  if (current) { current.classList.remove('kelo-breathing', 'kelo-breath-still'); current = null; }
  document.querySelectorAll('.kelo-breathing').forEach(n => n.classList.remove('kelo-breathing', 'kelo-breath-still'));
}

function yoOpen() {
  const yo = document.querySelector('.gmj-panel--yo');
  return !!(yo && !yo.hidden);
}

function avisosBtn() {
  const root = document.querySelector('.gmp-root.is-compact');
  if (!root) return null;
  const b = [...root.querySelectorAll('button')].find(x => /Activar avisos/i.test(x.textContent || ''));
  return visible(b) ? b : null;
}

function lessonTarget() {
  const player = document.querySelector('.gm30-player');
  if (!visible(player)) return null;
  if (player.classList.contains('gml-results')) {
    const primary = player.querySelector('.gm-pro-bar:not([hidden]) > .gm-pro-cta');
    return visible(primary) && /^Seguir ahora/i.test((primary.textContent || '').trim()) ? primary : null;
  }
  const buttons = [...player.querySelectorAll('button')].filter(visible);
  const check = buttons.find(b => /^(Comprobar|Continuar)/i.test((b.textContent || '').trim()) && !b.disabled);
  if (check) return check;
  const listenOpt = player.querySelector('.gm-turn-choices button:not([disabled]), [data-listen-option]');
  if (visible(listenOpt)) return listenOpt;
  const listen = buttons.find(b => /Escuchar/i.test(b.textContent || '') || b.classList.contains('gm30-listen'));
  return listen || null;
}

function pathTarget() {
  const start = document.querySelector('.gmj-start-btn');
  if (visible(start)) return start;
  const node = document.querySelector('.gmj-node.is-current');
  return visible(node) ? node : null;
}

export function pickBreathTarget() {
  if (openModals().length) return null;
  if (lessonVisible()) {
    const lesson = lessonTarget();
    return onScreen(lesson) ? lesson : null;
  }
  return caminoStart();
}

export function refreshBreath() {
  try {
    if (paused || guideOpen) { clear(); return; }
    const next = pickBreathTarget();
    if (next === current && next?.classList.contains('kelo-breathing')) return;
    clear();
    if (!next) return;
    current = next;
    next.classList.add('kelo-breathing');
    if (reduced()) next.classList.add('kelo-breath-still');
  } catch {}
}

function onActivity() {
  paused = true;
  clear();
  clearTimeout(idleTimer);
  idleTimer = setTimeout(() => { paused = false; refreshBreath(); }, IDLE_MS);
}

export function setGuideOpen(on) { guideOpen = !!on; refreshBreath(); }

export function installBreath() {
  if (started) return;
  started = true;
  const stopOld = () => {
    // Sustituye el respiro anterior del nodo para que no haya dos respiraciones.
    document.documentElement.classList.add('kelo-breath-on');
  };
  stopOld();
  for (const ev of ['pointerdown', 'keydown', 'touchstart']) {
    document.addEventListener(ev, onActivity, { capture: true, passive: true });
  }
  watchHintContext((reason) => {
    if (reason === 'layout') {
      if (!paused && !guideOpen) refreshBreath();
      else if (current && !pickBreathTarget()) clear();
      return;
    }
    clearTimeout(idleTimer);
    idleTimer = 0;
    clear();
    if (pickBreathTarget()) {
      paused = true;
      idleTimer = setTimeout(() => { idleTimer = 0; paused = false; refreshBreath(); }, IDLE_MS);
    } else {
      paused = true;
    }
  });
  const mo = new MutationObserver(() => { if (!paused && !guideOpen) refreshBreath(); });
  mo.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden', 'class', 'disabled'] });
  setInterval(() => { if (!paused && !guideOpen) refreshBreath(); }, 1200);
  refreshBreath();
}
