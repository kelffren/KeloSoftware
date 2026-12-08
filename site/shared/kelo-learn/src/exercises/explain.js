// 10 · Explicar un concepto con tus palabras. Corrección con rúbrica de conceptos (sin IA): cada grupo de
// `concepts` es una idea y vale si aparece cualquiera de sus palabras. Aprueba con `min` ideas; se muestra un
// ejemplo de buena respuesta. Honesto: comprueba ideas clave, no la redacción.
// { "type":"explain", "prompt":"Explica…", "concepts":[["valor","beneficio"],["pregunt"]], "min":2, "model":"…", "explain":"…" }
import { str, strArr } from './_shared.js';
import { normalize } from '../text.js';
export const conceptsFound = (ex, text) => { const t = normalize(text); return ex.concepts.map(g => g.some(k => t.includes(normalize(k)))); };
export default {
  type: 'explain', title: 'Explica con tus palabras', category: 'comprension',
  description: 'Respuesta libre corregida por ideas clave (rúbrica de palabras); muestra un modelo.',
  validate: ex => [...(str(ex.prompt) ? [] : ['falta prompt']), ...(Array.isArray(ex.concepts) && ex.concepts.length >= 1 && ex.concepts.every(g => strArr(g)) ? [] : ['concepts: lista de grupos de palabras']), ...(Number.isInteger(ex.min) && ex.min >= 1 && ex.min <= (ex.concepts?.length || 0) ? [] : ['min: ideas necesarias (1..n)']), ...(str(ex.model) ? [] : ['falta model (ejemplo de respuesta)'])],
  check(ex, answer) {
    const found = conceptsFound(ex, answer), n = found.filter(Boolean).length;
    return { correct: String(answer || '').trim().split(/\s+/).length >= 4 && n >= ex.min, expected: ex.model, feedback: 'Ideas clave encontradas: ' + n + ' de ' + ex.concepts.length + ' (necesitas ' + ex.min + ').' };
  },
  render(ex, ctx) {
    const node = ctx.el('div', undefined, 'kl-ex');
    node.append(ctx.el('p', ex.prompt, 'kl-prompt'));
    const area = ctx.el('textarea', undefined, 'kl-input'); area.rows = 4; area.setAttribute('aria-label', 'Tu explicación'); area.placeholder = 'Escribe con tus palabras (mínimo una frase)…';
    area.oninput = () => ctx.change(); node.append(area);
    return { node, ready: () => area.value.trim().split(/\s+/).length >= 4, answer: () => area.value, reveal: r => { area.readOnly = true; area.classList.add(r.correct ? 'right' : 'wrong'); } };
  },
};
