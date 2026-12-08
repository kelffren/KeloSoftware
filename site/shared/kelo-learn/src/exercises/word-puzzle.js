// 20 · Rompecabezas de letras: ordena las letras para formar la palabra (pista en español y audio).
// { "type":"word-puzzle", "clue":"recibo", "answer":"receipt", "explain":"…" }
import { str } from './_shared.js';
import { seededShuffle } from '../text.js';
export default {
  type: 'word-puzzle', title: 'Rompecabezas de letras', category: 'comprension',
  description: 'Letras desordenadas (3–10) que forman una palabra; pista en español.',
  validate: ex => [...(str(ex.clue) ? [] : ['falta clue (pista)']), ...(str(ex.answer) && /^[a-zA-Z']{3,10}$/.test(ex.answer) ? [] : ['answer: una palabra de 3–10 letras'])],
  check: (ex, a) => ({ correct: String(a || '').toLowerCase() === ex.answer.toLowerCase(), expected: ex.answer }),
  render(ex, ctx) {
    const node = ctx.el('div', undefined, 'kl-ex');
    node.append(ctx.el('p', ex.prompt || 'Forma la palabra en inglés:', 'kl-prompt'), ctx.el('p', '«' + ex.clue + '»', 'kl-headline'));
    const letters = ex.answer.toLowerCase().split('');
    let order = seededShuffle(letters.map((_, i) => i), ex.id); if (order.every((v, i) => v === i)) order = order.reverse();
    const line = ctx.el('div', undefined, 'kl-puzzle-line'); const bank = ctx.el('div', undefined, 'kl-bank kl-puzzle'); const picked = [];
    const tiles = order.map(i => { const b = ctx.button(letters[i], () => tog(b), 'kl-tile kl-letter'); bank.append(b); return b; });
    function tog(b) { if (node.dataset.locked) return; const at = picked.indexOf(b); if (at >= 0) picked.splice(at, 1); else picked.push(b); line.replaceChildren(...picked.map(x => { const s = ctx.button(x.textContent, () => tog(x), 'kl-letter-slot'); s.setAttribute('aria-label', 'Quitar ' + x.textContent); return s; })); tiles.forEach(t => t.classList.toggle('used', picked.includes(t))); ctx.sound('kelo.sfx.tap'); ctx.change(); if (picked.length === letters.length && ctx.rapid) ctx.trySubmit(); }
    line.setAttribute('aria-live', 'polite');
    node.append(line, bank);
    return { node, ready: () => picked.length === letters.length, answer: () => picked.map(b => b.textContent).join(''), reveal: r => { node.dataset.locked = '1'; line.classList.add(r.correct ? 'right' : 'wrong'); if (r.correct) ctx.speak(ex.answer, ex.lang); } };
  },
};
