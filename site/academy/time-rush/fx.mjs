// KELO Time Rush · Impact Engine. One <canvas>, a fixed pool of particles (no allocations per frame), rAF only while
// something is alive, devicePixelRatio capped at 2, nothing at all with prefers-reduced-motion or «Efectos» off.
const MAX = 160;
const P = Array.from({ length: MAX }, () => ({ on: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, max: 1, size: 3, color: '#fff', ring: false, tx: 0, ty: 0, home: false }));
let cv, cx, w = 0, h = 0, dpr = 1, raf = 0, enabled = true, shakeEl = null;
let guardEls = []; // Guardián de la Cara: elementos de Kelffren que ninguna partícula puede invadir
/** Registra los retratos de Kelffren (portada/compañero/final): zona de exclusión real del confeti. */
export function setFaceGuard(els) { guardEls = (els || []).filter(Boolean); }
/** Zonas prohibidas en coords del canvas: retrato visible completo + margen (la cara nunca se tapa). */
export function faceZones(rects, pad = 6) {
  return (rects || []).filter(r => r && r.width > 0 && r.height > 0)
    .map(r => ({ x0: r.left - pad, y0: r.top - pad, x1: r.left + r.width + pad, y1: r.top + r.height + pad }));
}
export const dentroDeZona = (x, y, zonas) => (zonas || []).some(z => x > z.x0 && x < z.x1 && y > z.y0 && y < z.y1);
/** X de nacimiento fuera de las zonas: elige en los tramos libres del ancho. */
export function xLibre(rnd, width, zonas) {
  const tramos = []; let desde = 0;
  for (const z of [...(zonas || [])].sort((a, b) => a.x0 - b.x0)) {
    if (z.x0 > desde) tramos.push([desde, Math.min(z.x0, width)]);
    desde = Math.max(desde, z.x1);
  }
  if (desde < width) tramos.push([desde, width]);
  const libres = tramos.filter(([a, b]) => b - a > 4);
  if (!libres.length) return rnd() * width;
  const total = libres.reduce((a, [x0, x1]) => a + x1 - x0, 0);
  let r = rnd() * total;
  for (const [x0, x1] of libres) { if (r < x1 - x0) return x0 + r; r -= x1 - x0; }
  return libres[libres.length - 1][1] - 1;
}
const zonasVivas = () => cv ? faceZones(guardEls.map(el => { const r = el.getBoundingClientRect(), b = cv.getBoundingClientRect();
  return { left: r.left - b.left, top: r.top - b.top, width: r.width, height: r.height }; })) : [];
const reduce = () => !enabled || matchMedia('(prefers-reduced-motion: reduce)').matches;

export function mountFx(canvas, stage) {
  cv = canvas; cx = cv.getContext('2d', { alpha: true }); shakeEl = stage;
  const size = () => { dpr = Math.min(2, devicePixelRatio || 1); const r = cv.getBoundingClientRect(); w = r.width; h = r.height; cv.width = w * dpr; cv.height = h * dpr; cx.setTransform(dpr, 0, 0, dpr, 0, 0); };
  size(); addEventListener('resize', size, { passive: true });
}
export const setFx = on => { enabled = on; if (!on) P.forEach(p => p.on = false); };
const free = () => P.find(p => !p.on);
function spawn(o) { const p = free(); if (!p) return; Object.assign(p, { on: true, ring: false, home: false, size: 3, ...o, max: o.life }); }
function loop() {
  raf = 0; cx.clearRect(0, 0, w, h); let alive = 0;
  const zonas = zonasVivas(); // rects vivos: si la pantalla scrollea, la exclusión sigue a Kelffren
  for (const p of P) {
    if (!p.on) continue;
    p.life -= 1 / 60; if (p.life <= 0) { p.on = false; continue; } alive++;
    const k = p.life / p.max;
    if (p.ring) { cx.globalAlpha = k * 0.7; cx.strokeStyle = p.color; cx.lineWidth = 1.6 * k + 0.4; cx.beginPath(); cx.arc(p.x, p.y, p.size + (1 - k) * 120, 0, 6.283); cx.stroke(); continue; }
    if (p.home) { p.vx += (p.tx - p.x) * 0.012; p.vy += (p.ty - p.y) * 0.012; p.vx *= 0.9; p.vy *= 0.9; } else { p.vy += 0.18; p.vx *= 0.985; }
    p.x += p.vx; p.y += p.vy;
    // Guardián de la Cara: si una partícula entra en el retrato, sale por el borde
    // horizontal más cercano con velocidad hacia fuera; jamás se dibuja sobre la cara.
    for (const z of zonas) if (p.x > z.x0 && p.x < z.x1 && p.y > z.y0 && p.y < z.y1) {
      if (p.x - z.x0 < z.x1 - p.x) { p.x = z.x0 - 1; p.vx = -Math.abs(p.vx) - 0.6; }
      else { p.x = z.x1 + 1; p.vx = Math.abs(p.vx) + 0.6; }
    }
    cx.globalAlpha = Math.min(1, k * 1.5); cx.fillStyle = p.color; cx.beginPath(); cx.arc(p.x, p.y, p.size * (0.4 + k * 0.6), 0, 6.283); cx.fill();
  }
  cx.globalAlpha = 1; if (alive) raf = requestAnimationFrame(loop);
}
const kick = () => { if (!raf) raf = requestAnimationFrame(loop); };
const local = el => { const a = el.getBoundingClientRect(), b = cv.getBoundingClientRect(); return [a.left - b.left + a.width / 2, a.top - b.top + a.height / 2]; };

/** Burst at the tapped answer; `count` scales with the real achievement (combo tier). Particles fly to the score. */
export function burst(fromEl, toEl, { count = 14, colors = ['#7CFFB2', '#FFE27A', '#6FD3FF'] } = {}) {
  if (reduce() || !cv) return;
  const [x, y] = local(fromEl), [tx, ty] = toEl ? local(toEl) : [x, y];
  for (let i = 0; i < count; i++) { const a = Math.random() * 6.283, s = 2 + Math.random() * 5; spawn({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 2, life: 0.6 + Math.random() * 0.5, size: 1.1 + Math.random() * 2.1, color: colors[i % colors.length], home: i % 3 === 0, tx, ty }); }
  spawn({ x, y, ring: true, life: 0.45, size: 10, color: colors[0] });
  kick();
}
export function shockwave(el, color = '#FFE27A') { if (reduce() || !cv) return; const [x, y] = local(el); for (let i = 0; i < 3; i++) spawn({ x, y, ring: true, life: 0.5 + i * 0.15, size: 6 + i * 18, color }); kick(); }
/** Confetti rain for big real milestones (Supernova, boss defeated, mastery). */
export function rain(count = 60) {
  if (reduce() || !cv) return;
  const c = ['#FF5DA2', '#FFE27A', '#7CFFB2', '#6FD3FF', '#B78CFF'];
  const zonas = zonasVivas();
  for (let i = 0; i < count; i++) spawn({ x: xLibre(Math.random, w, zonas), y: -10 - Math.random() * 60, vx: Math.random() * 2 - 1, vy: 2 + Math.random() * 3, life: 1.2 + Math.random() * 0.8, size: 1.8 + Math.random() * 2.2, color: c[i % c.length] });
  kick();
}
/** Screen shake proportional to the achievement (CSS transform on the stage, ≤ 6 px, 220 ms). */
export function shake(power = 1) {
  if (reduce() || !shakeEl) return;
  const p = Math.min(6, 2 + power * 1.5);
  shakeEl.animate([{ transform: 'translate(0,0)' }, { transform: `translate(${-p}px,${p / 2}px)` }, { transform: `translate(${p}px,${-p / 2}px)` }, { transform: 'translate(0,0)' }], { duration: 220, easing: 'ease-out' });
}
/** Fire Combo palettes, one per EXISTING tier (session.mjs TIERS / game.mjs g.fire 0..5).
 *  Level 1 = clean white, 2 = gold sparks, 3 = orange fire, 4 = red fire, 5 = blue electricity.
 *  Particles only: the word/prompt text is never tinted, so reading contrast is untouched at level 5. */
export const FIRE_PALETTES = [
  ['#FFFFFF', '#EAF6FF', '#FFFFFF'],
  ['#FFFFFF', '#FFF3C4', '#EAF6FF'],
  ['#FFD46A', '#FFE9A8', '#FFB52E'],
  ['#FF9B36', '#FF6A1F', '#FFC46B'],
  ['#FF5B25', '#FF3859', '#FF8A5B'],
  ['#8CCFFF', '#4DA3FF', '#D8F2FF'],
];
/** Tier-up burst in the palette of the NEW fire level; count grows with the level. */
export function fireFx(fromEl, fire = 1, toEl = null) {
  if (reduce() || !cv) return;
  const f = Math.max(0, Math.min(5, fire)), colors = FIRE_PALETTES[f];
  const [x, y] = local(fromEl), [tx, ty] = toEl ? local(toEl) : [x, y];
  const n = 12 + f * 7;
  for (let i = 0; i < n; i++) {
    const a = Math.random() * 6.283, s = 2 + Math.random() * (3 + f);
    spawn({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - (f >= 3 ? 3.2 : 2), life: 0.5 + Math.random() * 0.5, size: 1.1 + Math.random() * (f >= 4 ? 2.6 : 2), color: colors[i % colors.length], home: i % 4 === 0, tx, ty });
  }
  spawn({ x, y, ring: true, life: 0.5, size: 12, color: colors[0] });
  if (f >= 4) spawn({ x, y, ring: true, life: 0.7, size: 26, color: colors[1] });
  kick();
}
/** Floating «+points» text at an element. */
export function floatText(el, text, color = '#FFE27A') {
  if (!el) return; const t = document.createElement('span'); t.className = 'tr-float'; t.textContent = text; t.style.color = color;
  const r = el.getBoundingClientRect(); t.style.left = r.left + r.width / 2 + 'px'; t.style.top = r.top + 'px'; document.body.append(t);
  setTimeout(() => t.remove(), reduce() ? 600 : 900);
}
