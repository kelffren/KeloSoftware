// 4 · Reconstrucción de oraciones: tap the word tiles in order. "extra" adds distractor words.
// { "type":"reconstruct", "prompt":"Traduce: ¿Puede revisar los frenos?", "answer":"Can you check the brakes?", "alternatives":[], "extra":["do"], "explain":"…" }
import { str, strArr } from './_shared.js';
import { normalize, seededShuffle, words } from '../text.js';
import { tileBuilder } from './_shared.js';
export default {
  type: 'reconstruct', title: 'Reconstruir la oración', category: 'comprension',
  description: 'Piezas de palabras desordenadas (más distractores) que el estudiante ordena.',
  validate: ex => [
    ...(str(ex.prompt) ? [] : ['falta prompt']),
    ...(str(ex.answer) && words(ex.answer).length >= 2 ? [] : ['answer: una oración de 2+ palabras']),
    ...(ex.extra === undefined || strArr(ex.extra) ? [] : ['extra: lista de palabras distractoras']),
    ...(ex.alternatives === undefined || strArr(ex.alternatives) ? [] : ['alternatives: lista de oraciones']),
  ],
  tiles: ex => seededShuffle([...words(ex.answer), ...(ex.extra || [])], ex.id),
  check(ex, answer) {
    const built = normalize(Array.isArray(answer) ? answer.join(' ') : answer);
    return { correct: [ex.answer, ...(ex.alternatives || [])].some(s => normalize(s) === built), expected: ex.answer };
  },
  render(ex, ctx) {
    const node = ctx.el('div', undefined, 'kl-ex');
    node.append(ctx.el('p', ex.prompt, 'kl-prompt'));
    const tiles = this.tiles(ex).map(label => ({ label }));
    const b = tileBuilder(ctx, tiles, { label: 'Tu oración' });
    node.append(b.node);
    return { node, ready: () => b.picked().length > 0, answer: () => b.picked().map(i => tiles[i].label), reveal: r => { b.lock(r.correct); if (ex.speak) node.append(ctx.speakButton(ex.answer, ex.lang, 'Oír la frase correcta')); } };
  },
};
