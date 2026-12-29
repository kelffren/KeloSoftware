// Indicio suave tras ~6 s sin tocar dentro de la lección.
const IDLE = 6000;
let timer = 0;
let arrow = null;
let hintEl = null;
let voicePlaying = false;
let lastAudio = 0;
const media = new Set();

// Mientras suena la lección o se resaltan palabras, el indicio no se muestra.
function audioActive() {
  try {
    if (voicePlaying) return true;
    if (globalThis.speechSynthesis?.speaking || globalThis.speechSynthesis?.pending) return true;
    for (const m of [...media, ...document.querySelectorAll('audio, video')]) {
      if (!m.paused && !m.ended && !m.muted) return true;
    }
    if (document.querySelector('.gm30-player .gm-karaoke-word.is-on, .gm30-player .is-speaking, .gm30-player .gm-seg.speaking')) return true;
  } catch {}
  return false;
}

function overlaps(a, b) {
  return a.left < b.right + 4 && a.right > b.left - 4 && a.top < b.bottom + 4 && a.bottom > b.top - 4;
}

function placeArrow(t) {
  if (!arrow) return;
  const r = t.getBoundingClientRect();
  const w = 28, h = 24;
  const cx = r.left + r.width / 2 - w / 2;
  const cy = r.top + r.height / 2 - 12;
  const candidates = [
    { left: cx, top: r.top - h - 4, dir: 'down' },
    { left: cx, top: r.bottom + 4, dir: 'up' },
    { left: r.left - w - 4, top: cy, dir: 'right' },
    { left: r.right + 4, top: cy, dir: 'left' },
  ];
  const blocks = [];
  const sel = '.gm-stage-subs, .gm-stage, .gm30-head, .gm-pro-caption, button, h1, h2, h3, p, strong, summary, figcaption';
  for (const n of document.querySelectorAll('.gm30-player :is(' + sel + '), .gm-stage-subs')) {
    if (n === t || n.contains(t) || t.contains(n)) continue;
    const b = n.getBoundingClientRect();
    if (b.width < 2 || b.height < 2 || b.bottom <= 0 || b.top >= innerHeight) continue;
    blocks.push(b);
  }
  for (const c of candidates) {
    const left = Math.min(Math.max(8, c.left), innerWidth - w - 8);
    const box = { left, right: left + w, top: c.top - 4, bottom: c.top + h + 6 };
    if (box.top < 4 || box.bottom > innerHeight - 4) continue;
    if (blocks.some(b => overlaps(box, b))) continue;
    arrow.style.left = left + 'px';
    arrow.style.top = c.top + 'px';
    arrow.dataset.dir = c.dir;
    arrow.hidden = false;
    return;
  }
  // Si no hay sitio libre, queda solo el pulso del propio botón.
  arrow.hidden = true;
}

function clearHint() {
  document.querySelectorAll('.kelo-idle-hint').forEach(n => n.classList.remove('kelo-idle-hint'));
  arrow?.remove();
  arrow = null;
  hintEl = null;
}

function inView(b) {
  const r = b.getBoundingClientRect();
  return r.width > 2 && r.height > 2 && r.bottom > 8 && r.top < innerHeight - 8;
}

function target() {
  const player = document.querySelector('.gm30-player');
  if (!player) return null;
  const opt = [...player.querySelectorAll('.gm-turn-choices button, button[class*="opt"], button[class*="choice"]')].find(b => !b.disabled && inView(b));
  if (opt) return opt;
  const buttons = [...player.querySelectorAll('button')].filter(b => !b.disabled && inView(b));
  return buttons.find(b => /Escuchar|Oír|Destapar|Reproducir/i.test(b.textContent || '') || b.classList.contains('gm30-listen'))
    || buttons.find(b => /^(Comprobar|Continuar)/i.test((b.textContent || '').trim()))
    || null;
}

function show() {
  timer = 0;
  if (audioActive()) { clearHint(); timer = setTimeout(show, IDLE); return; }
  lastAudio = 0;
  const t = target();
  if (!t) return;
  clearHint();
  hintEl = t;
  t.classList.add('kelo-idle-hint');
  arrow = document.createElement('div');
  arrow.className = 'kelo-idle-arrow';
  arrow.setAttribute('aria-hidden', 'true');
  arrow.textContent = '↓';
  arrow.style.position = 'fixed';
  document.body.append(arrow);
  placeArrow(t);
}

function arm() {
  clearTimeout(timer);
  timer = 0;
  clearHint();
  if (!document.querySelector('.gm30-player')) return;
  timer = setTimeout(show, IDLE);
}

export function installIdleHint() {
  if (document.documentElement.dataset.keloIdle) return;
  document.documentElement.dataset.keloIdle = '1';
  for (const ev of ['pointerdown', 'keydown', 'touchstart']) document.addEventListener(ev, arm, { capture: true, passive: true });
  const sync = () => {
    try {
      if (!document.querySelector('.gm30-player')) return;
      if (audioActive()) {
        lastAudio = Date.now();
        if (hintEl || arrow) { clearHint(); clearTimeout(timer); timer = 0; }
        return;
      }
      if (lastAudio && !hintEl && !timer) timer = setTimeout(show, IDLE);
      else if (lastAudio && !hintEl && Date.now() - lastAudio >= IDLE) { lastAudio = 0; }
      if (hintEl) {
        if (!hintEl.isConnected || !inView(hintEl)) { clearHint(); if (!timer) timer = setTimeout(show, IDLE); }
        else placeArrow(hintEl);
      }
    } catch {}
  };
  window.addEventListener('kelo:voice-state', (e) => {
    voicePlaying = !!e.detail?.playing;
    sync();
  });
  for (const ev of ['play', 'playing']) document.addEventListener(ev, (e) => {
    if (e.target instanceof HTMLMediaElement) { media.add(e.target); sync(); }
  }, true);
  for (const ev of ['pause', 'ended', 'emptied']) document.addEventListener(ev, (e) => {
    if (e.target instanceof HTMLMediaElement) { media.delete(e.target); sync(); }
  }, true);

  let seen = false;
  setInterval(() => {
    const player = document.querySelector('.gm30-player');
    if (!player) { seen = false; clearHint(); return; }
    if (!seen) { seen = true; arm(); }
  }, 800);
  setInterval(sync, 120);
}
