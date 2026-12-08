// 48 · Examen adaptativo: banco de preguntas con nivel 1–3. Empieza en `start` (2); acertar sube de nivel y
// fallar baja. Tras `length` preguntas aprueba si aciertas ≥ pass (0,6) y llegaste a `target` (3).
// { "type":"adaptive-exam", "length":4, "pool":[{ "level":1, "prompt":"…", "options":[…], "answer":0 }], "explain":"…" }
import { validStage } from './_stages.js';
import { renderStages } from './_stages.js';
/** Replays the path: which pool item is asked at each step, given the answers so far. Pure. */
export function path(ex, picks = []) {
  let level = ex.start ?? 2, peak = level; const used = new Set(), asked = [];
  for (let k = 0; k < ex.length; k++) {
    const near = [0, -1, 1, -2, 2].map(d => level + d).find(l => ex.pool.some((q, i) => q.level === l && !used.has(i)));
    const i = ex.pool.findIndex((q, j) => q.level === near && !used.has(j)); if (i < 0) break;
    used.add(i); asked.push(i);
    if (k >= picks.length) break;
    level = Math.max(1, Math.min(3, level + (picks[k] === ex.pool[i].answer ? 1 : -1))); peak = Math.max(peak, level);
  }
  return { asked, level, peak };
}
export default {
  type: 'adaptive-exam', title: 'Examen adaptativo', category: 'avanzado',
  description: 'Banco con niveles 1–3: la siguiente pregunta depende de tu acierto. Aprueba por aciertos y nivel alcanzado.',
  validate: ex => [...(Array.isArray(ex.pool) && ex.pool.length >= 4 && ex.pool.every(q => validStage(q) && [1, 2, 3].includes(q.level)) ? [] : ['pool: ≥ 4 preguntas con level 1–3']), ...(Number.isInteger(ex.length) && ex.length >= 3 && ex.length <= 6 && ex.length <= (ex.pool || []).length ? [] : ['length: 3–6 (≤ pool)']), ...([1, 2, 3].every(l => (ex.pool || []).some(q => q.level === l)) ? [] : ['al menos una pregunta de cada nivel'])],
  check(ex, p) {
    const { asked, peak } = path(ex, p || []); const right = asked.filter((i, k) => Array.isArray(p) && p[k] === ex.pool[i].answer).length;
    const ok = Array.isArray(p) && p.length === ex.length && right / ex.length >= (ex.pass ?? 0.6) - 1e-9 && peak >= (ex.target ?? 3);
    return { correct: ok, expected: asked.map(i => 'N' + ex.pool[i].level + ': ' + ex.pool[i].options[ex.pool[i].answer]).join('\n'), feedback: 'Aciertos: ' + right + ' de ' + ex.length + ' · nivel máximo ' + peak + ' (meta ' + (ex.target ?? 3) + ').' };
  },
  render: (ex, ctx) => renderStages(ex, ctx, { cls: 'kl-exam', intro: ctx.el('p', ex.prompt || 'Las preguntas se adaptan a ti: si aciertas, suben de nivel.', 'kl-prompt'), next: p => { if (p.length >= ex.length) return null; const { asked } = path(ex, p); const q = ex.pool[asked[p.length]]; return { ...q, label: 'Nivel ' + q.level + ' · ' + (p.length + 1) + '/' + ex.length }; } }),
};
