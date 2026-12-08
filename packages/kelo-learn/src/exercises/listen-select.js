// 31 · Escuchar y seleccionar: the prompt is ONLY audio (pre-generated MP3, browser voice as fallback).
// { "type":"listen-select", "say":"The battery is dead.", "lang":"en-US", "options":["…","…"], "answer":0, "explain":"…" }
import { str, strArr, idx, optionList } from './_shared.js';
export default {
  type: 'listen-select', instant: true, title: 'Escuchar y seleccionar', category: 'auditivo',
  description: 'Se reproduce una frase; el estudiante elige lo que significa o lo que oyó.',
  validate: ex => [
    ...(str(ex.say) ? [] : ['falta say (la frase que se escucha)']),
    ...(strArr(ex.options, 2) && ex.options.length <= 5 ? [] : ['options: entre 2 y 5']),
    ...(idx(ex.answer, ex.options) ? [] : ['answer debe ser un índice de options']),
  ],
  check: (ex, answer) => ({ correct: answer === ex.answer, expected: ex.options[ex.answer], heard: ex.say }),
  render(ex, ctx) {
    const node = ctx.el('div', undefined, 'kl-ex');
    node.append(ctx.el('p', ex.prompt || '¿Qué escuchaste?', 'kl-prompt'));
    const play = ctx.speakButton(ex.say, ex.lang, 'Reproducir audio', 'big');
    node.append(play);
    const opts = optionList(ctx, ex.options, { name: ex.prompt || '¿Qué escuchaste?' });
    node.append(opts.node);
    ctx.autoplay(ex.say, ex.lang);
    return { node, ready: () => opts.selected() >= 0, answer: () => opts.selected(), reveal: () => { opts.mark(ex.answer); node.append(ctx.el('p', '«' + ex.say + '»', 'kl-transcript')); } };
  },
};
