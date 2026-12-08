// 5 · Ordenar acontecimientos / pasos. Items are written in the CORRECT order; the engine shuffles them.
// { "type":"order", "prompt":"Ordena la conversación", "items":["…","…","…"], "explain":"…" }
import { str, strArr } from './_shared.js';
import { seededShuffle } from '../text.js';
import { tileBuilder } from './_shared.js';
export default {
  type: 'order', title: 'Ordenar pasos', category: 'comprension',
  description: 'Tarjetas desordenadas que el estudiante coloca en secuencia (procesos, diálogos, eventos).',
  validate: ex => [
    ...(str(ex.prompt) ? [] : ['falta prompt']),
    ...(strArr(ex.items, 3) && ex.items.length <= 8 && new Set(ex.items).size === ex.items.length ? [] : ['items: entre 3 y 8 textos distintos, en el orden correcto']),
  ],
  check: (ex, answer) => ({ correct: Array.isArray(answer) && answer.length === ex.items.length && answer.every((v, i) => v === i), expected: ex.items.map((t, i) => (i + 1) + '. ' + t).join('\n') }),
  render(ex, ctx) {
    const node = ctx.el('div', undefined, 'kl-ex');
    node.append(ctx.el('p', ex.prompt, 'kl-prompt'));
    const order = seededShuffle(ex.items.map((_, i) => i), ex.id);
    const tiles = order.map(i => ({ label: ex.items[i], index: i }));
    const b = tileBuilder(ctx, tiles, { label: 'Tu orden', vertical: true });
    node.append(b.node);
    return { node, ready: () => b.picked().length === tiles.length, answer: () => b.picked().map(p => tiles[p].index), reveal: r => b.lock(r.correct) };
  },
};
