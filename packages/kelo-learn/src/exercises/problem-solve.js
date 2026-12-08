// 25 · Resolver un problema cotidiano: una situación real y 2–4 decisiones encadenadas (una por toque).
// { "type":"problem-solve", "situation":"…", "stages":[{ "prompt":"…", "options":["…","…"], "answer":0 }], "explain":"…" }
import { str } from './_shared.js';
import { renderStages, allRight, validStage } from './_stages.js';
export default {
  type: 'problem-solve', title: 'Resuelve el problema', category: 'simulacion',
  description: 'Situación cotidiana resuelta en 2–4 decisiones encadenadas de un toque.',
  validate: ex => [...(str(ex.situation) ? [] : ['falta situation']), ...(Array.isArray(ex.stages) && ex.stages.length >= 2 && ex.stages.length <= 4 && ex.stages.every(validStage) ? [] : ['stages: 2–4 con prompt, options (2–4) y answer'])],
  check: (ex, p) => ({ correct: allRight(ex.stages, p), expected: ex.stages.map(s => '• ' + s.options[s.answer]).join('\n') }),
  render: (ex, ctx) => renderStages(ex, ctx, { intro: ctx.el('p', '🧩 ' + ex.situation, 'kl-situation'), next: p => p.length < ex.stages.length ? { ...ex.stages[p.length], label: 'Paso ' + (p.length + 1) + ' de ' + ex.stages.length } : null }),
};
