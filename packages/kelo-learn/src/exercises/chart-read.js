// 19 · Interpretar un gráfico: barras dibujadas con datos reales del ejercicio y una pregunta con opciones.
// { "type":"chart-read", "prompt":"¿Qué cuesta más?", "unit":" $", "data":[{"label":"coffee","value":2.5}], "options":["coffee","sandwich"], "answer":1, "explain":"…" }
import { fmt } from './_shared.js';
import { str, strArr, idx, optionList } from './_shared.js';
export default {
  type: 'chart-read', title: 'Lee el gráfico', category: 'visual', instant: true,
  description: 'Gráfico de barras (2–6 datos) + pregunta de opción única.',
  validate: ex => [...(str(ex.prompt) ? [] : ['falta prompt']), ...(Array.isArray(ex.data) && ex.data.length >= 2 && ex.data.length <= 6 && ex.data.every(d => str(d.label) && Number.isFinite(d.value) && d.value >= 0) ? [] : ['data: 2–6 con label y value ≥ 0']), ...(strArr(ex.options, 2) && ex.options.length <= 4 ? [] : ['options: 2–4']), ...(idx(ex.answer, ex.options) ? [] : ['answer: índice'])],
  check: (ex, a) => ({ correct: a === ex.answer, expected: ex.options[ex.answer] }),
  render(ex, ctx) {
    const node = ctx.el('div', undefined, 'kl-ex');
    node.append(ctx.el('p', ex.prompt, 'kl-prompt'));
    const max = Math.max(...ex.data.map(d => d.value)) || 1;
    const chart = ctx.el('div', undefined, 'kl-chart'); chart.setAttribute('role', 'img'); chart.setAttribute('aria-label', ex.data.map(d => d.label + ' ' + fmt(d.value, ex) + (ex.unit || '')).join(', '));
    for (const d of ex.data) { const row = ctx.el('div', undefined, 'kl-chart-row'); const bar = ctx.el('span', undefined, 'kl-chart-bar'); bar.style.width = Math.max(4, d.value / max * 100) + '%'; row.append(ctx.el('span', d.label, 'kl-chart-label'), bar, ctx.el('span', fmt(d.value, ex) + (ex.unit || ''), 'kl-chart-value')); chart.append(row); }
    const opts = optionList(ctx, ex.options, { name: ex.prompt, speak: ex.speak, lang: ex.lang });
    node.append(chart, opts.node);
    return { node, ready: () => opts.selected() >= 0, answer: () => opts.selected(), reveal: () => opts.mark(ex.answer) };
  },
};
