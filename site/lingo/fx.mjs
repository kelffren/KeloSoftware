// KeloLingo · fx.mjs (v6) — efectos de "jugo": confeti con física, números flotantes, cofre que se abre,
// sonido de pulsar botones y secuencia de estrellas. Todo con Web Animations API (sin librerías, sin imágenes).
// Con prefers-reduced-motion no se anima nada: el resultado final aparece de golpe.
import { characterHTML, setMood } from './cast.mjs';

const prefersReduced = win => { try { return !!win.matchMedia?.('(prefers-reduced-motion: reduce)').matches; } catch { return false; } };
const COLORS = ['#f2b01e', '#ffd76a', '#0b7f7b', '#9c5a18', '#fff7e6', '#1f1a14'];
const rand = (a, b) => a + Math.random() * (b - a);

function layer(doc) {
  const el = doc.createElement('div'); el.className = 'kl-fx-layer'; el.setAttribute('aria-hidden', 'true');
  doc.body.appendChild(el); return el;
}

/** Confeti con gravedad: lluvia de piezas que salen de (x%, y%) de la pantalla. Devuelve nº de piezas (0 si reduced-motion). */
export function confettiBurst(win, { count = 56, x = 50, y = 32, spread = 1 } = {}) {
  const doc = win.document; if (!doc?.body || prefersReduced(win) || !doc.body.animate) return 0;
  const host = layer(doc), W = win.innerWidth, H = win.innerHeight; let left = count;
  for (let i = 0; i < count; i++) {
    const p = doc.createElement('i'); p.className = 'kl-fx-piece kl-fx-piece-' + (i % 3);
    p.style.background = COLORS[i % COLORS.length];
    host.appendChild(p);
    const ang = rand(-Math.PI * 0.95, -Math.PI * 0.05), v = rand(260, 760) * spread, vx = Math.cos(ang) * v, vy = Math.sin(ang) * v, g = rand(1500, 2100), spin = rand(-900, 900), dur = rand(1300, 2300);
    const frames = [];
    for (let k = 0; k <= 12; k++) { const t = k / 12, s = t * dur / 1000; frames.push({ transform: `translate(${vx * s}px, ${vy * s + 0.5 * g * s * s}px) rotate(${spin * s}deg) scale(${1 - t * 0.25})`, opacity: t > 0.8 ? (1 - t) * 5 : 1 }); }
    const a = p.animate(frames, { duration: dur, easing: 'linear', fill: 'forwards' });
    p.style.left = (W * x / 100) + 'px'; p.style.top = (H * y / 100) + 'px';
    a.onfinish = () => { p.remove(); if (--left === 0) host.remove(); };
  }
  setTimeout(() => host.remove(), 2800);
  return count;
}

/** "+10 XP" que sube y se desvanece sobre un elemento. */
export function floatText(win, anchor, text, { cls = '' } = {}) {
  const doc = win.document; if (!anchor || prefersReduced(win) || !doc.body.animate) return null;
  const r = anchor.getBoundingClientRect(); const el = doc.createElement('span');
  el.className = 'kl-fx-float ' + cls; el.textContent = text; el.setAttribute('aria-hidden', 'true');
  el.style.left = (r.left + r.width / 2) + 'px'; el.style.top = (r.top + 4) + 'px';
  doc.body.appendChild(el);
  const a = el.animate([{ transform: 'translate(-50%,0) scale(.5)', opacity: 0 }, { transform: 'translate(-50%,-18px) scale(1.25)', opacity: 1, offset: .25 }, { transform: 'translate(-50%,-64px) scale(1)', opacity: 0 }], { duration: 1000, easing: 'cubic-bezier(.2,.8,.3,1)' });
  a.onfinish = () => el.remove(); return el;
}

/** Cofre: se sacude, abre la tapa, lanza gemas y confeti. onDone se llama una sola vez (clic o a los 2.6 s). */
export function chestOpen(win, { gems = 0, sounds, onOpen, onDone } = {}) {
  const doc = win.document; const reduce = prefersReduced(win);
  const ov = doc.createElement('div'); ov.className = 'kl-chest-stage'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-label', 'Cofre abierto');
  ov.innerHTML = `<div class="kl-chest-box">${characterHTML('cofre', { mood: 'ready', size: 190 })}<p class="kl-chest-gems" aria-live="polite"></p><button class="kl-btn kl-btn-gold" type="button">Genial</button></div>`;
  doc.body.appendChild(ov);
  const chest = ov.querySelector('.kc'), label = ov.querySelector('.kl-chest-gems'), btn = ov.querySelector('button');
  let done = false; const finish = () => { if (done) return; done = true; ov.remove(); try { sounds?.modalClose?.(); } catch {} onDone?.(); };
  btn.addEventListener('click', finish); ov.addEventListener('click', e => { if (e.target === ov) finish(); });
  const open = () => { if (done) return; setMood(chest, 'open'); (onOpen || sounds?.chest)?.call(sounds); label.textContent = '+' + gems + ' gemas KELO'; label.classList.add('is-on'); confettiBurst(win, { count: 48, x: 50, y: 42, spread: 0.9 }); setTimeout(() => { if (!done) sounds?.gem?.(); }, 650); };
  if (reduce) { open(); setTimeout(() => btn.focus?.(), 0); } else { chest.classList.add('is-shaking'); if (sounds?.chestShake) sounds.chestShake(); else sounds?.pop?.(); setTimeout(() => { chest.classList.remove('is-shaking'); open(); }, 700); }
  setTimeout(() => btn.focus?.(), 800);
  return { close: finish, el: ov };
}

/** Sonido al pulsar y soltar botones/nodos (tacto de botón 3D). Un solo par de listeners en la raíz. */
export function installPressSounds(root, sounds) {
  // Un botón con respuesta propia no necesita dos sonidos adicionales.
  const hit = e => e.target?.closest?.('.kl-btn:not(:disabled):not([data-action]):not([data-offer]), .kl-node:not(:disabled), .kl-chest:not(.is-open)');
  root.addEventListener('pointerdown', e => { if (hit(e)) sounds.press(); else if (e.target?.closest?.('.kl-node-row')?.querySelector('.kl-node.is-locked')) sounds.locked(); });
  root.addEventListener('pointerup', e => { if (hit(e)) sounds.release(); });
}

/** Estrellas del resultado: una campana por estrella, sincronizada con el pop CSS (.15 s + .18 s por estrella). */
export function starSounds(root, sounds, schedule = setTimeout) {
  const on = [...root.querySelectorAll('.kl-star.is-on')];
  on.forEach((_, i) => schedule(() => sounds.star(i), Math.round(150 + i * 180 + 120)));
  return on.length;
}

/** Tictac de XP mientras el contador sube: n marimbas cada ~110 ms con tono creciente. */
export function xpTicks(sounds, n = 5, schedule = setTimeout) { for (let i = 0; i < n; i++) schedule(() => sounds.xpTick(i), 80 + i * 110); return n; }
