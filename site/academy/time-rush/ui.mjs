// KELO Time Rush · UI helpers (t83u): rolling counters, iOS-style. Pure presentation, no game logic.
const reduce = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
/** Rolls el's number from its last value to `to` with an ease-out curve (transform-free, text only). */
export function roll(el, to, { ms = 420, fmt = n => String(n) } = {}) {
  if (!el) return;
  const from = el.dataset.v === undefined ? to : Number(el.dataset.v); el.dataset.v = to;
  cancelAnimationFrame(el._roll);
  if (from === to || reduce() || document.hidden) { el.textContent = fmt(to); return; }
  let t0 = null;
  const step = now => { if (t0 === null) t0 = now; const k = Math.min(1, (now - t0) / ms), e = 1 - Math.pow(1 - k, 3);
    el.textContent = fmt(Math.round(from + (to - from) * e)); if (k < 1) el._roll = requestAnimationFrame(step); };
  el._roll = requestAnimationFrame(step);
}
