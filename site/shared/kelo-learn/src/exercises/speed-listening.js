// 38 · Escucha rápida: la frase suena a velocidad natural o más rápida (`rate`, 1–1.6) y se elige el significado.
// Entrena el oído para el inglés real, que no se habla despacio.
// { "type":"speed-listening", "say":"Do you wanna grab a coffee?", "rate":1.3, "options":["…","…"], "answer":0, "explain":"…" }
import { str, strArr, idx, optionList } from './_shared.js';
export default {
  type: 'speed-listening', title: 'Escucha rápida', category: 'auditivo',
  description: 'Audio acelerado (hasta 1,6×) para entrenar el oído al habla real.',
  validate: ex => [...(str(ex.say) ? [] : ['falta say']), ...(Number.isFinite(ex.rate) && ex.rate >= 1 && ex.rate <= 1.6 ? [] : ['rate entre 1 y 1.6']), ...(strArr(ex.options, 2) ? [] : ['options: 2+']), ...(idx(ex.answer, ex.options) ? [] : ['answer: índice'])],
  check: (ex, a) => ({ correct: a === ex.answer, expected: ex.options[ex.answer], heard: ex.say }),
  render(ex, ctx) {
    const node = ctx.el('div', undefined, 'kl-ex');
    node.append(ctx.el('p', ex.prompt || 'Escucha a velocidad real. ¿Qué significa?', 'kl-prompt'));
    const b = ctx.button(undefined, () => ctx.speak(ex.say, ex.lang, { rate: ex.rate }), 'kl-speak big'); b.append(ctx.el('span', '▶ Escuchar a ' + String(ex.rate).replace('.', ',') + '×')); b.setAttribute('aria-label', 'Escuchar rápido');
    node.append(b);
    const opts = optionList(ctx, ex.options, { name: 'Significado' }); node.append(opts.node);
    setTimeout(() => ctx.speak(ex.say, ex.lang, { rate: ex.rate }), ctx.reduced ? 0 : 400);
    return { node, ready: () => opts.selected() >= 0, answer: () => opts.selected(), reveal() { opts.mark(ex.answer); node.append(ctx.el('p', '«' + ex.say + '»', 'kl-transcript')); } };
  },
  instant: true,
};
