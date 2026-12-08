// 9 · Identificación de errores: toca la(s) palabra(s) incorrecta(s) de la frase.
// { "type":"error-spot", "prompt":"Toca el error.", "text":"She don't like coffee.", "errors":[1], "fix":"She doesn't like coffee.", "explain":"…" }
import { str } from './_shared.js';
import { words } from '../text.js';
export default {
  type: 'error-spot', instant: true, title: 'Encuentra el error', category: 'comprension',
  description: 'Una frase con 1–2 palabras incorrectas; el estudiante las toca.',
  validate(ex) {
    const n = str(ex.text) ? words(ex.text).length : 0;
    return [...(n >= 2 ? [] : ['text: frase de 2+ palabras']), ...(Array.isArray(ex.errors) && ex.errors.length >= 1 && ex.errors.length <= 2 && ex.errors.every(i => Number.isInteger(i) && i >= 0 && i < n) ? [] : ['errors: 1–2 índices de palabra (0 = primera)']), ...(str(ex.fix) ? [] : ['falta fix (frase corregida)'])];
  },
  check: (ex, answer) => ({ correct: Array.isArray(answer) && answer.length === ex.errors.length && ex.errors.every(i => answer.includes(i)), expected: ex.fix }),
  render(ex, ctx) {
    const node = ctx.el('div', undefined, 'kl-ex');
    node.append(ctx.el('p', ex.prompt || 'Toca la palabra incorrecta.', 'kl-prompt'));
    const line = ctx.el('div', undefined, 'kl-bank kl-spot'); const picked = new Set();
    const tiles = words(ex.text).map((w, i) => { const b = ctx.button(w, () => { if (node.dataset.locked) return; picked.has(i) ? picked.delete(i) : (picked.size < ex.errors.length ? picked.add(i) : (picked.clear(), picked.add(i))); tiles.forEach((t, j) => { t.classList.toggle('on', picked.has(j)); t.setAttribute('aria-pressed', String(picked.has(j))); }); ctx.sound('kelo.sfx.tap'); ctx.change(); }, 'kl-tile'); b.setAttribute('aria-pressed', 'false'); line.append(b); return b; });
    node.append(line);
    return { node, ready: () => picked.size === ex.errors.length, answer: () => [...picked], reveal() { node.dataset.locked = '1'; tiles.forEach((t, i) => { t.disabled = true; if (ex.errors.includes(i)) t.classList.add('right'); else if (picked.has(i)) t.classList.add('wrong'); }); } };
  },
};
