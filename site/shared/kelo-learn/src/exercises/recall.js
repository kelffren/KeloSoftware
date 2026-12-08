// 8 · Recuperación sin pistas: escribes la respuesta de memoria, sin opciones (recuperación activa pura).
// Tolera tildes, mayúsculas y 1 error por cada 8 letras. { "type":"recall", "prompt":"¿Cómo se dice «cambio» (dinero)?", "answers":["change"], "explain":"…" }
import { str, strArr } from './_shared.js';
import { normalize, levenshtein } from '../text.js';
export const recallMatch = (answers, said) => { const got = normalize(said); return !!got && answers.some(a => { const w = normalize(a); return levenshtein(w, got) <= Math.floor(w.length / 8); }); };
export default {
  type: 'recall', title: 'Recuerda sin pistas', category: 'comprension',
  description: 'Pregunta sin opciones: se escribe de memoria (tolera tildes y un error cada 8 letras).',
  validate: ex => [...(str(ex.prompt) ? [] : ['falta prompt']), ...(strArr(ex.answers) ? [] : ['answers: respuestas válidas'])],
  check: (ex, a) => ({ correct: recallMatch(ex.answers, a), expected: ex.answers[0], near: recallMatch(ex.answers, a) && !ex.answers.some(x => normalize(x) === normalize(a)) }),
  render(ex, ctx) {
    const node = ctx.el('div', undefined, 'kl-ex');
    node.append(ctx.el('p', ex.prompt, 'kl-prompt'));
    if (ex.say) node.append(ctx.speakButton(ex.say, ex.lang, 'Escuchar'));
    const input = ctx.el('input', undefined, 'kl-input'); input.setAttribute('aria-label', 'Tu respuesta'); input.autocomplete = 'off'; input.autocapitalize = 'off'; input.spellcheck = false; input.placeholder = 'De memoria…';
    input.oninput = () => ctx.change(); input.onkeydown = e => { if (e.key === 'Enter') ctx.trySubmit(); };
    node.append(input);
    return { node, ready: () => input.value.trim().length > 0, answer: () => input.value, reveal: r => { input.readOnly = true; input.classList.add(r.correct ? 'right' : 'wrong'); } };
  },
};
