// 47 · Desafío acumulativo: 3–6 preguntas rápidas que mezclan capítulos anteriores (cada una dice de cuál).
// Aprueba con `pass` (0,8 por defecto) de aciertos. { "type":"cumulative", "items":[{ "from":"Cap. 3", "prompt":"…", "options":[…], "answer":0, "say":"…" }], "explain":"…" }
import { renderStages, validStage } from './_stages.js';
export const score = (ex, p) => ex.items.filter((it, i) => Array.isArray(p) && p[i] === it.answer).length;
export default {
  type: 'cumulative', title: 'Desafío acumulativo', category: 'avanzado',
  description: '3–6 preguntas de capítulos anteriores seguidas; aprueba con el porcentaje pass.',
  validate: ex => [...(Array.isArray(ex.items) && ex.items.length >= 3 && ex.items.length <= 6 && ex.items.every(validStage) ? [] : ['items: 3–6 con prompt, options y answer']), ...(ex.pass === undefined || (ex.pass > 0 && ex.pass <= 1) ? [] : ['pass entre 0 y 1'])],
  check(ex, p) { const n = score(ex, p); return { correct: Array.isArray(p) && p.length === ex.items.length && n / ex.items.length >= (ex.pass ?? 0.8) - 1e-9, expected: ex.items.map(it => (it.from ? it.from + ': ' : '') + it.options[it.answer]).join('\n'), feedback: 'Aciertos: ' + n + ' de ' + ex.items.length + '.' }; },
  render: (ex, ctx) => renderStages(ex, ctx, { intro: ctx.el('p', ex.prompt || 'Todo lo de la unidad, seguido. ¡Sin pensar demasiado!', 'kl-prompt'), next: p => p.length < ex.items.length ? { ...ex.items[p.length], label: (ex.items[p.length].from || 'Repaso') + ' · ' + (p.length + 1) + '/' + ex.items.length } : null }),
};
