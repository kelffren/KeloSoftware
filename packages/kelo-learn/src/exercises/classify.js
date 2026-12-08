// 12 · Clasificar en categorías: toca un elemento y luego su categoría (o al revés, ve cambiando).
// { "type":"classify", "prompt":"…", "categories":["Formal","Informal"], "items":[{"text":"Good morning, sir.","category":0}], "explain":"…" }
import { str, strArr } from './_shared.js';
import { seededShuffle } from '../text.js';
export default {
  type: 'classify', title: 'Clasificar', category: 'visual',
  description: 'Elementos que se reparten en 2–4 categorías.',
  validate: ex => [...(str(ex.prompt) ? [] : ['falta prompt']), ...(strArr(ex.categories, 2) && ex.categories.length <= 4 ? [] : ['categories: 2–4']), ...(Array.isArray(ex.items) && ex.items.length >= 3 && ex.items.length <= 10 && ex.items.every(i => str(i.text) && Number.isInteger(i.category) && i.category >= 0 && i.category < (ex.categories?.length || 0)) ? [] : ['items: 3–10 con text y category (índice)'])],
  check: (ex, answer) => ({ correct: Array.isArray(answer) && ex.items.every((it, i) => answer[i] === it.category), expected: ex.categories.map((c, k) => c + ': ' + ex.items.filter(i => i.category === k).map(i => i.text).join(' · ')).join('\n') }),
  render(ex, ctx) {
    const node = ctx.el('div', undefined, 'kl-ex');
    node.append(ctx.el('p', ex.prompt, 'kl-prompt'));
    const placed = ex.items.map(() => -1); let active = -1;
    const pool = ctx.el('div', undefined, 'kl-bank');
    const order = seededShuffle(ex.items.map((_, i) => i), ex.id);
    const itemBtns = new Map(order.map(i => { const b = ctx.button(ex.items[i].text, () => { if (node.dataset.locked) return; active = active === i ? -1 : i; paint(); }, 'kl-tile'); b.setAttribute('aria-pressed', 'false'); return [i, b]; }));
    const bins = ex.categories.map((c, k) => { const bin = ctx.el('div', undefined, 'kl-bin'); const head = ctx.button(c, () => drop(k), 'kl-bin-head'); head.setAttribute('aria-label', 'Poner en ' + c); const list = ctx.el('div', undefined, 'kl-bin-list'); bin.append(head, list); return { bin, list }; });
    function drop(k) { if (node.dataset.locked || active < 0) return; placed[active] = k; active = -1; ctx.sound('kelo.sfx.tap'); paint(); ctx.change(); }
    function paint() {
      pool.replaceChildren(); bins.forEach(b => b.list.replaceChildren());
      for (const [i, b] of itemBtns) { b.classList.toggle('on', active === i); b.setAttribute('aria-pressed', String(active === i)); (placed[i] < 0 ? pool : bins[placed[i]].list).append(b); }
    }
    const binsRow = ctx.el('div', undefined, 'kl-bins'); bins.forEach(b => binsRow.append(b.bin));
    node.append(pool, binsRow); paint();
    return { node, ready: () => placed.every(v => v >= 0), answer: () => placed.slice(), reveal() { node.dataset.locked = '1'; for (const [i, b] of itemBtns) { b.disabled = true; b.classList.add(placed[i] === ex.items[i].category ? 'right' : 'wrong'); } } };
  },
};
