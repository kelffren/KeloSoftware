// 7 · Tarjeta de memoria inteligente: try to recall, flip, then rate yourself honestly. Self-rated, so a
// «Otra vez» never costs a heart; it sends the card to the end of the lesson and (phase 3) to spaced review.
// { "type":"flashcard", "front":"It makes a strange noise.", "back":"Hace un ruido extraño.", "say":"It makes a strange noise.", "explain":"…" }
import { str } from './_shared.js';
export default {
  type: 'flashcard', title: 'Tarjeta de memoria', category: 'comprension', graded: false, autoSubmit: true,
  description: 'Recuerda, gira la tarjeta y autoevalúate («Otra vez» / «Lo sé»). No resta vidas.',
  validate: ex => [...(str(ex.front) ? [] : ['falta front']), ...(str(ex.back) ? [] : ['falta back'])],
  check: (ex, answer) => ({ correct: answer === 'good', expected: ex.back }),
  render(ex, ctx) {
    const node = ctx.el('div', undefined, 'kl-ex');
    node.append(ctx.el('p', ex.prompt || 'Intenta recordar el significado antes de girar la tarjeta.', 'kl-prompt'));
    const card = ctx.button(undefined, flip, 'kl-flash'); card.setAttribute('aria-label', 'Tarjeta: ' + ex.front + '. Toca para girar');
    const front = ctx.el('span', ex.front, 'kl-face front'), back = ctx.el('span', ex.back, 'kl-face back');
    card.append(front, back); node.append(card);
    if (ex.say) node.append(ctx.speakButton(ex.say, ex.lang, 'Escuchar'));
    const rate = ctx.el('div', undefined, 'kl-rate'); rate.hidden = true;
    rate.append(ctx.button('Otra vez', () => ctx.submit('again'), 'kl-btn ghost'), ctx.button('Lo sé', () => ctx.submit('good'), 'kl-btn'));
    node.append(rate);
    function flip() { if (card.classList.contains('flipped')) return; card.classList.add('flipped'); card.setAttribute('aria-label', 'Respuesta: ' + ex.back); rate.hidden = false; ctx.sound('kelo.sfx.tap'); rate.querySelector('button')?.focus?.(); }
    return { node, ready: () => false, answer: () => null, reveal() { rate.hidden = true; card.disabled = true; } };
  },
};
