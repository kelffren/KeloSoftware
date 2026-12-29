// kelo-celebrate — celebraciones con identidad de academia para «Inglés para Ganar Más».
// Dorado + azul marino, títulos de logro en serif (token --font-display). Solo CSS, SVG y Web Animations.
// Capas que no bloquean (pointer-events: none), se cierran solas o con un toque, aria-live="polite".
// prefers-reduced-motion: sin movimiento; se muestra el logro quieto un momento y se retira.
import { haptic } from './kelo-haptics.mjs';

const reduced = () => { try { return !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches; } catch { return false; } };

const SEAL_SVG = '<svg viewBox="0 0 120 120" aria-hidden="true"><defs><radialGradient id="kcGold" cx="35%" cy="30%" r="75%"><stop offset="0" stop-color="#fff3c4"/><stop offset=".45" stop-color="#f2c14e"/><stop offset="1" stop-color="#b8860b"/></radialGradient></defs><circle cx="60" cy="60" r="56" fill="url(#kcGold)" stroke="#8a6410" stroke-width="3"/><circle cx="60" cy="60" r="46" fill="none" stroke="#fff6d6" stroke-width="2" stroke-dasharray="3 4"/><circle cx="60" cy="60" r="40" fill="#102a4a"/><path d="M42 61l12 12 24-26" fill="none" stroke="#f2c14e" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const CAP_SVG = '<svg viewBox="0 0 160 110" aria-hidden="true"><path d="M80 12L8 42l72 30 72-30z" fill="#102a4a" stroke="#0a1c33" stroke-width="2"/><path d="M40 56v22c0 10 18 18 40 18s40-8 40-18V56L80 72z" fill="#173a63"/><path d="M80 42v40" stroke="#f2c14e" stroke-width="3"/><circle cx="80" cy="42" r="4" fill="#f2c14e"/><path d="M80 84c0 8-2 14-2 20" stroke="#f2c14e" stroke-width="3" fill="none"/><circle cx="78" cy="105" r="4" fill="#d4a017"/></svg>';
const FLAME_SVG = '<svg viewBox="0 0 64 80" aria-hidden="true"><path d="M34 2c2 14-10 20-14 30-4 9-2 18 4 24-1-8 3-12 7-16 0 8 5 10 5 18 8-5 14-13 14-24 0-14-10-20-16-32z" fill="#f97316"/><path d="M33 34c1 7-5 10-5 17 0 6 4 10 8 10s8-4 8-10c0-6-6-9-11-17z" fill="#fcd34d"/></svg>';


let layer = null;
let hideTimer = 0;
let queue = [];
let showing = false;

function ensureLayer() {
  const doc = document;
  if (layer && layer.isConnected) return layer;
  layer = doc.createElement('div');
  layer.className = 'kc-layer';
  layer.setAttribute('aria-live', 'polite');
  layer.setAttribute('aria-atomic', 'true');
  doc.body.append(layer);
  doc.addEventListener('pointerdown', (e) => {
    if (showing && !e.target?.closest?.('.kh-toggle')) dismiss();
  }, true);
  return layer;
}

function dismiss() {
  clearTimeout(hideTimer);
  if (!layer) return;
  const l = layer;
  const done = () => { l.replaceChildren(); l.classList.remove('is-on'); showing = false; next(); };
  if (!reduced() && l.firstElementChild?.animate) {
    const a = l.firstElementChild.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220, easing: 'ease-in' });
    a.onfinish = done;
  } else done();
}

function next() {
  if (showing) return;
  const job = queue.shift();
  if (job) run(job);
}

function confetti(host, colors, count = 36) {
  if (reduced()) return;
  for (let i = 0; i < count; i++) {
    const p = document.createElement('i');
    p.className = 'kc-confetti';
    p.style.left = (Math.random() * 100) + '%';
    p.style.background = colors[i % colors.length];
    if (i % 3 === 0) p.style.borderRadius = '50%';
    host.append(p);
    const dx = (Math.random() - .5) * 160;
    const rot = (Math.random() * 720 - 360);
    p.animate(
      [{ transform: 'translate(0,-20px) rotate(0)', opacity: 1 }, { transform: 'translate(' + dx + 'px, ' + Math.round(innerHeight * .9) + 'px) rotate(' + rot + 'deg)', opacity: .9 }],
      { duration: 2200 + Math.random() * 1200, delay: Math.random() * 400, easing: 'cubic-bezier(.2,.6,.4,1)', fill: 'both' }
    );
  }
}

function countTo(node, from, to, ms = 1100) {
  if (reduced() || to <= from) { node.textContent = String(to); return; }
  const t0 = performance.now();
  const step = (t) => {
    const k = Math.min(1, (t - t0) / ms);
    node.textContent = String(Math.round(from + (to - from) * (1 - Math.pow(1 - k, 3))));
    if (k < 1 && node.isConnected) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

function build(job) {
  const wrap = document.createElement('div');
  wrap.className = 'kc-stage kc-' + job.kind;
  const fx = document.createElement('div'); fx.className = 'kc-fx'; fx.setAttribute('aria-hidden', 'true');
  const emblem = document.createElement('div'); emblem.className = 'kc-emblem'; emblem.setAttribute('aria-hidden', 'true');
  const title = document.createElement('p'); title.className = 'kc-title';
  const sub = document.createElement('p'); sub.className = 'kc-sub';
  const GOLD = ['#f2c14e', '#d4a017', '#fff1bf'];
  const NAVY = ['#102a4a', '#1d4e89', '#3b6fb6'];

  if (job.kind === 'leccion') {
    emblem.innerHTML = SEAL_SVG;
    const band = document.createElement('span'); band.className = 'kc-seal-word'; band.textContent = 'Aprobado';
    emblem.append(band);
    title.textContent = job.day ? 'Lección ' + job.day + ' aprobada' : 'Lección aprobada';
    wrap.append(fx, emblem, title);
    if (job.xp != null) {
      const xp = document.createElement('p'); xp.className = 'kc-xp';
      const n = document.createElement('b'); n.textContent = '0';
      xp.append(document.createTextNode('+'), n, document.createTextNode(' XP'));
      wrap.append(xp);
      countTo(n, 0, Number(job.xp) || 0);
    }
    confetti(fx, [...GOLD, ...NAVY], 40);
  } else if (job.kind === 'racha') {
    emblem.innerHTML = FLAME_SVG;
    const s = job.streak || 1;
    title.textContent = s + (s === 1 ? ' día de racha' : ' días de racha');
    sub.textContent = 'Constancia de academia';
    wrap.append(fx, emblem, title, sub);
    confetti(fx, [...GOLD, '#f97316'], 18);
  } else if (job.kind === 'semana') {
    emblem.innerHTML = CAP_SVG;
    title.textContent = 'Semana ' + (job.week || 1) + ' aprobada';
    sub.textContent = 'KELO Academy';
    wrap.append(fx, emblem, title, sub);
    confetti(fx, [...GOLD, ...NAVY], 44);
  } else if (job.kind === 'certificado') {
    const dip = document.createElement('div'); dip.className = 'kc-diploma';
    const k = document.createElement('span'); k.className = 'kc-dip-kicker'; k.textContent = 'KELO Academy';
    const dt = document.createElement('strong'); dt.className = 'kc-dip-title'; dt.textContent = 'Certificado';
    const dn = document.createElement('span'); dn.className = 'kc-dip-name'; dn.textContent = job.name || 'Inglés Laboral KELO';
    const ds = document.createElement('span'); ds.className = 'kc-dip-seal'; ds.innerHTML = SEAL_SVG;
    dip.append(k, dt, dn, ds);
    title.textContent = 'Diploma emitido';
    wrap.append(fx, dip, title);
    confetti(fx, [...GOLD, ...NAVY], 36);
  } else if (job.kind === 'combo') {
    wrap.classList.add('kc-banner');
    title.textContent = (job.combo >= 5 ? 'Sobresaliente' : 'Excelente') + ' · ×' + job.combo;
    wrap.append(title);
  }
  return wrap;
}

const HAPTIC_FOR = { leccion: 'dia', racha: 'acierto', semana: 'semana', certificado: 'certificado' };

function run(job) {
  try {
    const l = ensureLayer();
    showing = true;
    l.replaceChildren(build(job));
    l.classList.add('is-on');
    if (job.haptic !== false) {
      if (job.kind === 'combo') haptic('combo', { n: job.combo });
      else haptic(HAPTIC_FOR[job.kind] || 'tap');
    }
    if (job.sound) { try { job.sound(); } catch {} }
    const ms = job.kind === 'combo' ? 1600 : (reduced() ? 2600 : 3400);
    hideTimer = setTimeout(dismiss, ms + (job.kind === 'semana' || job.kind === 'certificado' ? 600 : 0));
  } catch { showing = false; }
}

/** Encola una celebración. kind: leccion | racha | semana | certificado | combo */
export function celebrateAcademy(kind, opts = {}) {
  try {
    if (typeof document === 'undefined') return;
    queue.push({ kind, ...opts });
    if (queue.length > 4) queue = queue.slice(-4);
    next();
  } catch {}
}

/** Hook de depuración inocuo: ?kelo-celebra=leccion|racha|semana|certificado|combo|combo5
 *  Solo actúa con ese parámetro; invisible para usuarios normales. */
export function installCelebrationDebug(sfx) {
  try {
    const q = new URLSearchParams(location.search).get('kelo-celebra');
    if (!q) return;
    const snd = (id) => () => { try { sfx?.(id); } catch {} };
    const map = {
      leccion: () => celebrateAcademy('leccion', { day: 1, xp: 40, sound: snd('finish') }),
      racha: () => celebrateAcademy('racha', { streak: 3, sound: snd('streak') }),
      semana: () => celebrateAcademy('semana', { week: 1, sound: snd('levelUp') }),
      certificado: () => celebrateAcademy('certificado', { name: 'Inglés Laboral KELO', sound: snd('levelUp') }),
      combo: () => celebrateAcademy('combo', { combo: 3 }),
      combo3: () => celebrateAcademy('combo', { combo: 3 }),
      combo5: () => celebrateAcademy('combo', { combo: 5 }),
    };
    const fn = map[q];
    if (!fn) return;
    setTimeout(fn, 900);
    globalThis.__keloCelebra = (k) => map[k]?.();
  } catch {}
}
