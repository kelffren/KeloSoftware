// 33 · Escuchar y responder: oyes una pregunta o frase y eliges qué CONTESTARÍAS (no qué significa).
// Es el paso entre entender y conversar. Las opciones pueden sonar (`speak`).
// { "type":"listen-answer", "say":"For here or to go?", "options":["To go, please.","I'm from Mexico."], "answer":0, "speak":true, "explain":"…" }
import { str, strArr, idx, optionList } from './_shared.js';
export default {
  type: 'listen-answer', title: 'Escucha y responde', category: 'auditivo', instant: true,
  description: 'Suena una pregunta; el estudiante elige la respuesta adecuada (2–4).',
  validate: ex => [...(str(ex.say) ? [] : ['falta say']), ...(strArr(ex.options, 2) && ex.options.length <= 4 ? [] : ['options: 2–4']), ...(idx(ex.answer, ex.options) ? [] : ['answer: índice'])],
  check: (ex, a) => ({ correct: a === ex.answer, expected: ex.options[ex.answer], heard: ex.say }),
  render(ex, ctx) {
    const node = ctx.el('div', undefined, 'kl-ex');
    node.append(ctx.el('p', ex.prompt || 'Escucha. ¿Qué contestas?', 'kl-prompt'), ctx.speakButton(ex.say, ex.lang, 'Escuchar', 'big'));
    const opts = optionList(ctx, ex.options, { name: 'Tu respuesta', speak: ex.speak, lang: ex.lang });
    node.append(opts.node);
    ctx.autoplay(ex.say, ex.lang);
    return { node, ready: () => opts.selected() >= 0, answer: () => opts.selected(), reveal() { opts.mark(ex.answer); node.append(ctx.el('p', '«' + ex.say + '»', 'kl-transcript')); } };
  },
};
