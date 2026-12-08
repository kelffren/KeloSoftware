// 14 · Identificar diferencias visuales: dos escenas (cuadrículas de emoji o palabras); toca en la de la derecha
// lo que cambió. { "type":"spot-difference", "prompt":"…", "left":["☕","🥪","💧","🧾"], "right":["☕","🍩","💧","🧾"], "explain":"…" }
import { str, strArr } from './_shared.js';
export const differences = ex => ex.left.map((v, i) => (v !== ex.right[i] ? i : -1)).filter(i => i >= 0);
export default {
  type: 'spot-difference', title: 'Encuentra las diferencias', category: 'visual',
  description: 'Dos escenas iguales salvo 1–3 elementos; se tocan las diferencias.',
  validate(ex) {
    const e = [...(str(ex.prompt) ? [] : ['falta prompt'])];
    if (!strArr(ex.left, 4) || !strArr(ex.right, 4) || ex.left.length !== ex.right.length || ex.left.length > 12) e.push('left y right: 4–12 elementos, mismo largo');
    else { const n = differences(ex).length; if (n < 1 || n > 3) e.push('debe haber 1–3 diferencias'); }
    return e;
  },
  check(ex, picked) { const d = differences(ex); return { correct: Array.isArray(picked) && picked.length === d.length && d.every(i => picked.includes(i)), expected: d.map(i => ex.left[i] + ' → ' + ex.right[i]).join(' · ') }; },
  render(ex, ctx) {
    const node = ctx.el('div', undefined, 'kl-ex');
    node.append(ctx.el('p', ex.prompt, 'kl-prompt'));
    const n = differences(ex).length; const count = ctx.el('p', 'Diferencias: 0 de ' + n, 'kl-count');
    const wrap = ctx.el('div', undefined, 'kl-spot-pair'); const picked = new Set();
    const grid = (list, active) => { const g = ctx.el('div', undefined, 'kl-spot-grid' + (active ? ' active' : '')); g.setAttribute('aria-label', active ? 'Escena 2: toca lo que cambió' : 'Escena 1'); return [g, list.map((v, i) => { const c = active ? ctx.button(v, () => tap(i), 'kl-spot-cell') : ctx.el('span', v, 'kl-spot-cell'); if (active) c.setAttribute('aria-pressed', 'false'); g.append(c); return c; })]; };
    const [g1] = grid(ex.left, false), [g2, cells] = grid(ex.right, true);
    function tap(i) { if (node.dataset.locked) return; picked.has(i) ? picked.delete(i) : picked.size < n && picked.add(i); cells.forEach((c, j) => { c.classList.toggle('on', picked.has(j)); c.setAttribute('aria-pressed', String(picked.has(j))); }); count.textContent = 'Diferencias: ' + picked.size + ' de ' + n; ctx.sound('kelo.sfx.tap'); ctx.change(); }
    wrap.append(g1, g2); node.append(count, wrap);
    return { node, ready: () => picked.size === n, answer: () => [...picked], reveal() { node.dataset.locked = '1'; const d = differences(ex); cells.forEach((c, i) => { c.disabled = true; c.classList.toggle('right', d.includes(i)); c.classList.toggle('wrong', picked.has(i) && !d.includes(i)); }); } };
  },
  instant: true,
};
