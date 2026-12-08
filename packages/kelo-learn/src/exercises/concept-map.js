// 18 · Completar un mapa conceptual: un concepto central y 2–5 ramas vacías; toca una pieza y luego su rama.
// { "type":"concept-map", "prompt":"…", "center":"Pagar", "branches":[{"label":"¿Cómo?","answer":"cash / card"}], "chips":["cash / card","receipt","…"], "explain":"…" }
import { str, strArr } from './_shared.js';
import { seededShuffle } from '../text.js';
export default {
  type: 'concept-map', title: 'Completa el mapa', category: 'visual',
  description: 'Concepto central con 2–5 ramas que se completan con piezas (admite distractores).',
  validate: ex => [...(str(ex.prompt) && str(ex.center) ? [] : ['prompt y center']), ...(Array.isArray(ex.branches) && ex.branches.length >= 2 && ex.branches.length <= 5 && ex.branches.every(b => str(b.label) && str(b.answer)) ? [] : ['branches: 2–5 con label y answer']), ...(strArr(ex.chips, 2) && (ex.branches || []).every(b => ex.chips.includes(b.answer)) ? [] : ['chips debe incluir cada answer'])],
  check: (ex, a) => ({ correct: Array.isArray(a) && ex.branches.every((b, i) => a[i] === b.answer), expected: ex.branches.map(b => b.label + ' → ' + b.answer).join('\n') }),
  render(ex, ctx) {
    const node = ctx.el('div', undefined, 'kl-ex');
    node.append(ctx.el('p', ex.prompt, 'kl-prompt'));
    const map = ctx.el('div', undefined, 'kl-cmap'); map.append(ctx.el('div', ex.center, 'kl-cmap-center'));
    const vals = ex.branches.map(() => null); let held = null;
    const slots = ex.branches.map((b, i) => { const s = ctx.button(undefined, () => put(i), 'kl-cmap-branch'); s.append(ctx.el('span', b.label, 'kl-drop-label'), ctx.el('strong', '—', 'kl-drop-value')); map.append(s); return s; });
    const bank = ctx.el('div', undefined, 'kl-bank');
    const chips = seededShuffle(ex.chips, ex.id).map(c => { const b = ctx.button(c, () => { if (node.dataset.locked) return; held = held === c ? null : c; paint(); }, 'kl-tile'); b.dataset.chip = c; bank.append(b); return b; });
    function put(i) { if (node.dataset.locked) return; if (held) { const p = vals.indexOf(held); if (p >= 0) vals[p] = null; vals[i] = held; held = null; } else vals[i] = null; ctx.sound('kelo.sfx.tap'); paint(); ctx.change(); }
    function paint() { slots.forEach((s, i) => { s.querySelector('.kl-drop-value').textContent = vals[i] || '—'; s.classList.toggle('filled', !!vals[i]); s.setAttribute('aria-label', ex.branches[i].label + ': ' + (vals[i] || 'vacío')); }); chips.forEach(b => { b.classList.toggle('on', held === b.dataset.chip); b.classList.toggle('used', vals.includes(b.dataset.chip)); }); }
    node.append(map, bank); paint();
    return { node, ready: () => vals.every(Boolean), answer: () => vals.slice(), reveal() { node.dataset.locked = '1'; slots.forEach((s, i) => { s.disabled = true; s.classList.add(vals[i] === ex.branches[i].answer ? 'right' : 'wrong'); }); chips.forEach(c => c.disabled = true); } };
  },
};
