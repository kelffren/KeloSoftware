// 1 · Selección múltiple interactiva. Optional audio on each option ("speak": true) for language lessons.
// { "type":"choice", "prompt":"Tu carro no arranca…", "say":"optional audio", "options":["…","…"], "answer":1, "speak":true, "explain":"…" }
import { str, strArr, idx, optionList } from './_shared.js';
export default {
  type: 'choice', instant: true, title: 'Selección múltiple', category: 'comprension',
  description: 'Una pregunta y 2–5 opciones; una es correcta. Opcional: audio por opción.',
  validate: ex => [
    ...(str(ex.prompt) ? [] : ['falta prompt']),
    ...(strArr(ex.options, 2) && ex.options.length <= 5 ? [] : ['options: entre 2 y 5 textos']),
    ...(idx(ex.answer, ex.options) ? [] : ['answer debe ser el índice de la opción correcta']),
  ],
  check: (ex, answer) => ({ correct: answer === ex.answer, expected: ex.options[ex.answer] }),
  render(ex, ctx) {
    const node = ctx.el('div', undefined, 'kl-ex');
    node.append(ctx.el('p', ex.prompt, 'kl-prompt'));
    if (ex.say) node.append(ctx.speakButton(ex.say, ex.lang, 'Escuchar'));
    const opts = optionList(ctx, ex.options, { name: ex.prompt, speak: ex.speak, lang: ex.lang });
    node.append(opts.node);
    return { node, ready: () => opts.selected() >= 0, answer: () => opts.selected(), reveal: () => opts.mark(ex.answer) };
  },
};
