// 43 · Defender una decisión: eliges qué hacer y después el mejor argumento para defenderlo (en inglés).
// { "type":"defend", "situation":"…", "choices":["…","…"], "answer":0, "reasons":["…","…","…"], "reason":1, "explain":"…" }
import { str, strArr, idx } from './_shared.js';
import { renderStages } from './_stages.js';
export default {
  type: 'defend', title: 'Defiende tu decisión', category: 'avanzado',
  description: 'Decisión + el argumento que la defiende; ambas cuentan.',
  validate: ex => [...(str(ex.situation) ? [] : ['falta situation']), ...(strArr(ex.choices, 2) && ex.choices.length <= 3 && idx(ex.answer, ex.choices) ? [] : ['choices (2–3) y answer']), ...(strArr(ex.reasons, 2) && ex.reasons.length <= 4 && idx(ex.reason, ex.reasons) ? [] : ['reasons (2–4) y reason'])],
  check: (ex, p) => ({ correct: Array.isArray(p) && p[0] === ex.answer && p[1] === ex.reason, expected: ex.choices[ex.answer] + '\n«' + ex.reasons[ex.reason] + '»' }),
  render: (ex, ctx) => renderStages(ex, ctx, { intro: ctx.el('p', '⚖️ ' + ex.situation, 'kl-situation'), next: p => p.length === 0 ? { label: 'Decide', prompt: '¿Qué haces?', options: ex.choices } : p.length === 1 ? { label: 'Defiéndelo', prompt: 'Te preguntan «Why?». ¿Qué dices?', short: 'Why?', options: ex.reasons } : null }),
};
