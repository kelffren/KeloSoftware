// 46 · Transferencia a una situación nueva: ves el patrón aprendido en su contexto y lo construyes (con fichas)
// en otro distinto. { "type":"transfer", "learned":{ "text":"Can I get a coffee?", "es":"…" }, "situation":"…", "answer":"Can I get a ticket?", "extra":["want"], "explain":"…" }
import { str, tileBuilder } from './_shared.js';
import { normalize, words, seededShuffle } from '../text.js';
export default {
  type: 'transfer', title: 'Úsalo en otro sitio', category: 'avanzado',
  description: 'Patrón aprendido (learned) aplicado a una situación nueva, armando la frase con fichas.',
  validate: ex => [...(ex.learned && str(ex.learned.text) ? [] : ['learned.text']), ...(str(ex.situation) ? [] : ['falta situation']), ...(str(ex.answer) && words(ex.answer).length >= 2 && words(ex.answer).length <= 10 ? [] : ['answer: 2–10 palabras']), ...(normalize(ex.answer || '') !== normalize(ex.learned?.text || '') ? [] : ['la respuesta debe ser una situación nueva'])],
  check: (ex, a) => { const got = normalize((a || []).join(' ')); return { correct: [ex.answer, ...(ex.alternatives || [])].some(x => normalize(x) === got), expected: ex.answer }; },
  render(ex, ctx) {
    const node = ctx.el('div', undefined, 'kl-ex');
    const card = ctx.el('div', undefined, 'kl-transfer'); card.append(ctx.el('p', 'Ya sabes: «' + ex.learned.text + '»' + (ex.learned.es ? ' (' + ex.learned.es + ')' : ''), 'kl-sim-status'), ctx.el('p', '🔁 ' + ex.situation, 'kl-situation'));
    node.append(card);
    const tiles = seededShuffle([...words(ex.answer), ...(ex.extra || [])], ex.id).map(label => ({ label }));
    const b = tileBuilder(ctx, tiles, { label: 'Tu frase' });
    node.append(b.node);
    return { node, ready: () => b.picked().length > 0, answer: () => b.picked().map(i => tiles[i].label), reveal(r) { b.lock(r.correct); ctx.speak(ex.answer, ex.lang); } };
  },
};
