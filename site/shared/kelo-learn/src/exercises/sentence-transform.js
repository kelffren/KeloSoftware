// 16 · Transformar la frase: una frase base + una orden (negativa, pregunta, plural, pasado…). Se arma la
// nueva frase con fichas. Entrena producir, no solo reconocer.
// { "type":"sentence-transform", "base":"I want a coffee.", "instruction":"Pídelo con educación: Can I…?", "answer":"Can I get a coffee?", "extra":["want"], "explain":"…" }
import { str, strArr, tileBuilder } from './_shared.js';
import { normalize, words, seededShuffle } from '../text.js';
export default {
  type: 'sentence-transform', title: 'Transforma la frase', category: 'avanzado',
  description: 'Frase base + instrucción (negativa, pregunta, cortesía…); se arma la nueva con fichas.',
  validate: ex => [...(str(ex.base) ? [] : ['falta base']), ...(str(ex.instruction) ? [] : ['falta instruction']), ...(str(ex.answer) && words(ex.answer).length >= 2 && words(ex.answer).length <= 10 ? [] : ['answer: 2–10 palabras']), ...(normalize(ex.base || '') !== normalize(ex.answer || '') ? [] : ['answer debe ser distinta de base']), ...(ex.extra === undefined || strArr(ex.extra) ? [] : ['extra: lista'])],
  check(ex, picked) {
    const said = normalize((Array.isArray(picked) ? picked : []).join(' '));
    return { correct: [ex.answer, ...(ex.alternatives || [])].some(a => normalize(a) === said), expected: ex.answer };
  },
  render(ex, ctx) {
    const node = ctx.el('div', undefined, 'kl-ex');
    node.append(ctx.el('p', ex.instruction, 'kl-prompt'), ctx.el('p', ex.base, 'kl-headline kl-source'));
    const tiles = seededShuffle([...words(ex.answer), ...(ex.extra || [])], ex.id).map(label => ({ label }));
    const b = tileBuilder(ctx, tiles, { label: 'Frase nueva' });
    node.append(b.node);
    return { node, ready: () => b.picked().length > 0, answer: () => b.picked().map(i => tiles[i].label), reveal(r) { b.lock(r.correct); ctx.speak(ex.answer, ex.lang); } };
  },
};
