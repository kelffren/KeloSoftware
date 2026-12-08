// 42 · Resolver un caso con información incompleta: primero eliges qué dato te falta (la pregunta que harías);
// al preguntarlo aparece la respuesta y decides. { "type":"incomplete-case", "case":"…", "ask":{ "prompt":"…", "options":[…], "answer":0 }, "info":"…", "decide":{ "prompt":"…", "options":[…], "answer":1 }, "explain":"…" }
import { str } from './_shared.js';
import { renderStages, validStage } from './_stages.js';
export default {
  type: 'incomplete-case', title: 'Caso incompleto', category: 'avanzado',
  description: 'Falta un dato: eliges la pregunta correcta, recibes la respuesta (info) y decides.',
  validate: ex => [...(str(ex.case) && str(ex.info) ? [] : ['case e info']), ...(validStage(ex.ask) && validStage(ex.decide) ? [] : ['ask y decide: prompt, options (2–4), answer'])],
  check: (ex, p) => ({ correct: Array.isArray(p) && p[0] === ex.ask.answer && p[1] === ex.decide.answer, expected: ex.ask.options[ex.ask.answer] + '\n→ ' + ex.decide.options[ex.decide.answer] }),
  render: (ex, ctx) => renderStages(ex, ctx, { intro: ctx.el('p', '🗂 ' + ex.case, 'kl-situation'), next: p => p.length === 0 ? { ...ex.ask, label: 'Te falta un dato' } : p.length === 1 ? { ...ex.decide, label: 'Respuesta: ' + ex.info } : null }),
};
