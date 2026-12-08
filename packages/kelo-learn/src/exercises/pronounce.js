// 33 · Reconocimiento de pronunciación: escuchas la palabra y la dices; con micrófono (Web Speech) se mide
// el parecido (≥ 75 %). Sin micrófono: eliges cómo se pronuncia (respelling). { "type":"pronounce", "say":"receipt", "options":["ri-SIT","re-SEIPT"], "answer":0, "tip":"…", "explain":"…" }
import { str, strArr, idx, optionList } from './_shared.js';
import { similarity } from './shadowing.js';
export default {
  type: 'pronounce', title: 'Pronúnciala', category: 'auditivo', instant: true,
  description: 'Di la palabra (micrófono, ≥ 75 % de parecido) o elige su pronunciación correcta.',
  validate: ex => [...(str(ex.say) ? [] : ['falta say']), ...(strArr(ex.options, 2) && ex.options.length <= 3 ? [] : ['options: 2–3 pronunciaciones']), ...(idx(ex.answer, ex.options) ? [] : ['answer: índice'])],
  check(ex, a) {
    if (a && typeof a === 'object' && typeof a.said === 'string') { const s = similarity(ex.say, a.said); return { correct: s >= 0.75, expected: ex.say + ' · ' + ex.options[ex.answer], feedback: 'Parecido: ' + Math.round(s * 100) + ' % · Dijiste: «' + a.said + '»' }; }
    return { correct: a === ex.answer, expected: ex.options[ex.answer] };
  },
  render(ex, ctx) {
    const node = ctx.el('div', undefined, 'kl-ex');
    node.append(ctx.el('p', ex.prompt || 'Escúchala y dila en voz alta.', 'kl-prompt'), ctx.el('p', '«' + ex.say + '»', 'kl-headline'), ctx.speakButton(ex.say, ex.lang, 'Escuchar', 'big'));
    if (ex.tip) node.append(ctx.el('p', ex.tip, 'kl-sim-status'));
    const Rec = globalThis.window?.SpeechRecognition || globalThis.window?.webkitSpeechRecognition;
    if (Rec) { const mic = ctx.button('🎙 Decirla', () => { try { const rec = new Rec(); rec.lang = ex.lang || 'en-US'; rec.maxAlternatives = 3; mic.classList.add('on'); rec.onresult = e => { const alts = [...e.results[0]].map(x => x.transcript); ctx.submit({ said: alts.sort((p, q) => similarity(ex.say, q) - similarity(ex.say, p))[0] }); }; rec.onend = rec.onerror = () => mic.classList.remove('on'); rec.start(); } catch {} }, 'kl-btn'); node.append(mic); }
    node.append(ctx.el('p', Rec ? 'O elige cómo suena:' : '¿Cómo suena?', 'kl-stage-label'));
    const opts = optionList(ctx, ex.options, { name: 'Pronunciación' }); node.append(opts.node);
    ctx.autoplay(ex.say, ex.lang);
    return { node, ready: () => opts.selected() >= 0, answer: () => opts.selected(), reveal: () => opts.mark(ex.answer) };
  },
};
