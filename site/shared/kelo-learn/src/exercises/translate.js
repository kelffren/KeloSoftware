// 14 · Traducir la frase: ves la frase en español y la armas en inglés tocando palabras (rápido en el móvil).
// { "type":"translate", "source":"¿Me pones un café?", "answer":"Can I get a coffee?", "alternatives":["…"], "extra":["have"], "explain":"…" }
import { str, strArr, tileBuilder } from './_shared.js';
import { normalize, words, seededShuffle } from '../text.js';
const same = (a, b) => normalize(a) === normalize(b);
export default {
  type: 'translate', title: 'Traduce la frase', category: 'comprension',
  description: 'Frase en español → la armas en inglés con fichas (admite traducciones alternativas).',
  validate: ex => [...(str(ex.source) ? [] : ['falta source (frase en español)']), ...(str(ex.answer) && words(ex.answer).length >= 2 && words(ex.answer).length <= 10 ? [] : ['answer: 2–10 palabras']), ...(ex.alternatives === undefined || strArr(ex.alternatives) ? [] : ['alternatives: lista de textos']), ...(ex.extra === undefined || strArr(ex.extra) ? [] : ['extra: palabras distractoras'])],
  check(ex, picked) {
    const said = (Array.isArray(picked) ? picked : []).join(' ');
    return { correct: [ex.answer, ...(ex.alternatives || [])].some(a => same(a, said)), expected: ex.answer };
  },
  render(ex, ctx) {
    const node = ctx.el('div', undefined, 'kl-ex');
    node.append(ctx.el('p', ex.prompt || 'Dilo en inglés:', 'kl-prompt'), ctx.el('p', '«' + ex.source + '»', 'kl-headline kl-source'));
    const tiles = seededShuffle([...words(ex.answer), ...(ex.extra || [])], ex.id).map(label => ({ label }));
    const b = tileBuilder(ctx, tiles, { label: 'Tu traducción' });
    node.append(b.node);
    return { node, ready: () => b.picked().length > 0, answer: () => b.picked().map(i => tiles[i].label), reveal(r) { b.lock(r.correct); ctx.speak(ex.answer, ex.lang); } };
  },
};
