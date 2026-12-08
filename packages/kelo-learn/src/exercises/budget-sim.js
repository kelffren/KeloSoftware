// 28 · Simulador de administración financiera: con un presupuesto real eliges qué comprar. Aprueba si
// cubres todo lo imprescindible (need) sin pasarte. { "type":"budget-sim", "prompt":"…", "budget":20, "unit":" $", "items":[{ "label":"…", "price":3.5, "need":true }], "explain":"…" }
import { str, fmt } from './_shared.js';
const total = (ex, picks) => (picks || []).reduce((s, i) => s + (ex.items[i]?.price || 0), 0);
export default {
  type: 'budget-sim', title: 'Administra tu dinero', category: 'simulacion',
  description: 'Presupuesto + 3–8 artículos con precio; cubre lo imprescindible sin pasarte.',
  validate: ex => [...(str(ex.prompt) ? [] : ['falta prompt']), ...(Number.isFinite(ex.budget) && ex.budget > 0 ? [] : ['budget > 0']), ...(Array.isArray(ex.items) && ex.items.length >= 3 && ex.items.length <= 8 && ex.items.every(i => str(i.label) && Number.isFinite(i.price) && i.price >= 0) ? [] : ['items: 3–8 con label y price']), ...((ex.items || []).some(i => i.need) && total(ex, (ex.items || []).map((i, k) => i.need ? k : -1).filter(k => k >= 0)) <= ex.budget ? [] : ['lo imprescindible (need) debe caber en el presupuesto'])],
  check(ex, picks) {
    const t = Math.round(total(ex, picks) * 100) / 100, needs = ex.items.map((i, k) => i.need ? k : -1).filter(k => k >= 0);
    const ok = Array.isArray(picks) && needs.every(k => picks.includes(k)) && t <= ex.budget + 1e-9;
    return { correct: ok, expected: 'Imprescindible: ' + needs.map(k => ex.items[k].label).join(', '), feedback: 'Total: ' + fmt(t, { decimals: 2 }) + (ex.unit || '') + ' de ' + fmt(ex.budget, { decimals: 2 }) + (ex.unit || '') + '.' };
  },
  render(ex, ctx) {
    const node = ctx.el('div', undefined, 'kl-ex'); node.append(ctx.el('p', ex.prompt, 'kl-prompt'));
    const head = ctx.el('div', undefined, 'kl-budget'); const tot = ctx.el('strong', undefined, 'kl-budget-total'); const bar = ctx.el('div', undefined, 'kl-meter-bar'); const fill = ctx.el('span'); bar.append(fill); head.append(tot, bar);
    const picks = new Set(); const list = ctx.el('div', undefined, 'kl-budget-items');
    const rows = ex.items.map((it, i) => { const b = ctx.button(undefined, () => { if (node.dataset.locked) return; picks.has(i) ? picks.delete(i) : picks.add(i); paint(); ctx.sound('kelo.sfx.tap'); ctx.change(); }, 'kl-budget-item'); b.setAttribute('aria-pressed', 'false'); b.append(ctx.el('span', it.label), ctx.el('strong', fmt(it.price, { decimals: 2 }) + (ex.unit || ''))); list.append(b); return b; });
    function paint() { const t = total(ex, [...picks]); tot.textContent = 'Gastas ' + fmt(t, { decimals: 2 }) + (ex.unit || '') + ' de ' + fmt(ex.budget, { decimals: 2 }) + (ex.unit || ''); fill.style.width = Math.min(100, t / ex.budget * 100) + '%'; head.classList.toggle('over', t > ex.budget + 1e-9); rows.forEach((b, i) => { b.classList.toggle('on', picks.has(i)); b.setAttribute('aria-pressed', String(picks.has(i))); }); }
    paint(); node.append(head, list);
    return { node, ready: () => picks.size > 0, answer: () => [...picks].sort((a, b) => a - b), reveal() { node.dataset.locked = '1'; rows.forEach((b, i) => { b.disabled = true; if (ex.items[i].need) b.classList.add(picks.has(i) ? 'right' : 'wrong'); }); } };
  },
};
