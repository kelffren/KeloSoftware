// 17 · Organizar un proceso con tarjetas: eliges la tarjeta de cada paso, en orden, entre las que quedan
// (puede haber tarjetas que no pertenecen al proceso). { "type":"process-cards", "prompt":"…", "steps":["…"], "extra":["…"], "explain":"…" }
import { str, strArr } from './_shared.js';
import { seededShuffle } from '../text.js';
import { renderStages } from './_stages.js';
export const deck = ex => seededShuffle([...ex.steps, ...(ex.extra || [])], ex.id);
export const remaining = (ex, picks) => { const left = deck(ex).slice(); const out = []; for (const p of picks || []) { if (!left[p]) return null; out.push(left.splice(p, 1)[0]); } return { left, out }; };
export default {
  type: 'process-cards', title: 'Organiza el proceso', category: 'visual',
  description: 'Tarjetas de un proceso (3–6 pasos + distractores) elegidas paso a paso, en orden.',
  validate: ex => [...(str(ex.prompt) ? [] : ['falta prompt']), ...(strArr(ex.steps, 3) && ex.steps.length <= 6 ? [] : ['steps: 3–6 en orden correcto']), ...(ex.extra === undefined || (strArr(ex.extra) && ex.extra.length <= 2) ? [] : ['extra: 0–2 tarjetas sobrantes']), ...(new Set([...(ex.steps || []), ...(ex.extra || [])]).size === (ex.steps || []).length + (ex.extra || []).length ? [] : ['tarjetas repetidas'])],
  check(ex, picks) { const r = remaining(ex, picks); return { correct: !!r && r.out.length === ex.steps.length && r.out.every((c, i) => c === ex.steps[i]), expected: ex.steps.map((s, i) => (i + 1) + '. ' + s).join('\n') }; },
  render: (ex, ctx) => renderStages(ex, ctx, { cls: 'kl-cards', intro: ctx.el('p', ex.prompt, 'kl-prompt'), next: p => { if (p.length >= ex.steps.length) return null; const r = remaining(ex, p); return { label: 'Paso ' + (p.length + 1) + ' de ' + ex.steps.length, prompt: p.length ? '¿Y después?' : '¿Qué va primero?', short: 'Paso ' + (p.length + 1), options: r.left }; } }),
};
