// 6 · Emparejar conceptos: tap a left card, then its partner on the right. Pairs are written matched.
// { "type":"match", "prompt":"Une cada pieza con su nombre", "pairs":[["battery","batería"],["tire","llanta"]], "explain":"…" }
import { str } from './_shared.js';
import { seededShuffle } from '../text.js';
export default {
  type: 'match', title: 'Emparejar', category: 'comprension',
  description: 'Dos columnas (3–6 parejas); se toca un elemento de cada lado para unirlos.',
  validate: ex => [
    ...(str(ex.prompt) ? [] : ['falta prompt']),
    ...(Array.isArray(ex.pairs) && ex.pairs.length >= 3 && ex.pairs.length <= 6 && ex.pairs.every(p => Array.isArray(p) && p.length === 2 && str(p[0]) && str(p[1])) ? [] : ['pairs: entre 3 y 6 parejas [izquierda, derecha]']),
  ],
  // answer: array where answer[leftIndex] = rightIndex (indexes into the ORIGINAL pairs)
  check: (ex, answer) => ({ correct: Array.isArray(answer) && ex.pairs.every((_, i) => answer[i] === i), expected: ex.pairs.map(p => p[0] + ' = ' + p[1]).join('\n') }),
  render(ex, ctx) {
    const node = ctx.el('div', undefined, 'kl-ex');
    node.append(ctx.el('p', ex.prompt, 'kl-prompt'));
    const grid = ctx.el('div', undefined, 'kl-match');
    const leftCol = ctx.el('div', undefined, 'kl-col'), rightCol = ctx.el('div', undefined, 'kl-col');
    const links = new Array(ex.pairs.length).fill(-1);
    let active = -1;
    const left = ex.pairs.map((p, i) => { const b = ctx.button(p[0], () => pickLeft(i), 'kl-card'); b.setAttribute('aria-pressed', 'false'); leftCol.append(b); return b; });
    const rightOrder = seededShuffle(ex.pairs.map((_, i) => i), ex.id);
    const right = new Map(rightOrder.map(i => { const b = ctx.button(ex.pairs[i][1], () => pickRight(i), 'kl-card'); rightCol.append(b); return [i, b]; }));
    function pickLeft(i) { if (grid.dataset.locked) return; active = active === i ? -1 : i; if (links[i] >= 0) links[i] = -1; ctx.sound('kelo.sfx.tap'); paint(); ctx.change(); }
    function pickRight(r) {
      if (grid.dataset.locked) return;
      const owner = links.indexOf(r);
      if (active < 0) { if (owner >= 0) { links[owner] = -1; paint(); ctx.change(); } return; }
      if (owner >= 0) links[owner] = -1;
      links[active] = r; active = -1; ctx.sound('kelo.sfx.tap'); paint(); ctx.change();
    }
    function paint() {
      left.forEach((b, i) => { b.classList.toggle('on', active === i); b.setAttribute('aria-pressed', String(active === i)); b.dataset.pair = links[i] >= 0 ? String(i % 6) : ''; b.setAttribute('aria-label', ex.pairs[i][0] + (links[i] >= 0 ? ' unido con ' + ex.pairs[links[i]][1] : '')); });
      right.forEach((b, r) => { const owner = links.indexOf(r); b.dataset.pair = owner >= 0 ? String(owner % 6) : ''; b.setAttribute('aria-label', ex.pairs[r][1] + (owner >= 0 ? ' unido con ' + ex.pairs[owner][0] : '')); });
    }
    grid.append(leftCol, rightCol); node.append(grid);
    return {
      node, ready: () => links.every(v => v >= 0), answer: () => links.slice(),
      reveal() { grid.dataset.locked = '1'; left.forEach((b, i) => { b.disabled = true; b.classList.add(links[i] === i ? 'right' : 'wrong'); }); right.forEach(b => b.disabled = true); },
    };
  },
};
