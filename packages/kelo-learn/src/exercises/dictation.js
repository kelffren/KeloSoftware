// 32 · Dictado interactivo: listen and type. Accents, case and punctuation are ignored; one small typo per
// ~12 letters is accepted as correct but the expected text is shown so the learner sees the slip.
// { "type":"dictation", "say":"When will it be ready?", "lang":"en-US", "answer":"optional, defaults to say", "explain":"…" }
import { str } from './_shared.js';
import { normalize, levenshtein } from '../text.js';
export default {
  type: 'dictation', title: 'Dictado', category: 'auditivo',
  description: 'Escucha y escribe la frase. Tolera tildes, mayúsculas y un error pequeño.',
  validate: ex => [...(str(ex.say) ? [] : ['falta say']), ...(ex.answer === undefined || str(ex.answer) ? [] : ['answer debe ser texto'])],
  check(ex, answer) {
    const want = normalize(ex.answer || ex.say), got = normalize(answer);
    const d = levenshtein(want, got), allowed = Math.max(1, Math.floor(want.length / 12));
    return { correct: got.length > 0 && d <= allowed, near: d > 0 && d <= allowed, expected: ex.answer || ex.say, feedback: d > 0 && d <= allowed ? 'Casi perfecto: revisa la escritura.' : undefined };
  },
  render(ex, ctx) {
    const node = ctx.el('div', undefined, 'kl-ex');
    node.append(ctx.el('p', ex.prompt || 'Escucha y escribe lo que oyes.', 'kl-prompt'));
    node.append(ctx.speakButton(ex.say, ex.lang, 'Reproducir audio', 'big'));
    const area = ctx.el('textarea', undefined, 'kl-input'); area.rows = 2; area.setAttribute('aria-label', 'Escribe lo que oyes'); area.autocapitalize = 'off'; area.spellcheck = false; area.placeholder = 'Escribe aquí…';
    area.oninput = () => ctx.change();
    area.onkeydown = e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); ctx.trySubmit(); } };
    node.append(area);
    ctx.autoplay(ex.say, ex.lang);
    return { node, ready: () => area.value.trim().length > 0, answer: () => area.value, reveal: r => { area.readOnly = true; area.classList.add(r.correct ? 'right' : 'wrong'); } };
  },
};
