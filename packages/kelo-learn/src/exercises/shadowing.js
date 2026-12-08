// 34 · Repetir después de mí (shadowing): escucha la frase y repítela en voz alta. Con reconocimiento de voz
// (Web Speech API) se mide el parecido; sin él, el estudiante se autoevalúa. Nunca resta vidas.
// { "type":"shadowing", "say":"Nice to meet you.", "lang":"en-US", "tip":"Une «meet you» → «mí-chu».", "explain":"…" }
import { str } from './_shared.js';
import { normalize, levenshtein } from '../text.js';
export const similarity = (a, b) => { const x = normalize(a), y = normalize(b); if (!x || !y) return 0; return 1 - levenshtein(x, y) / Math.max(x.length, y.length); };
export default {
  type: 'shadowing', title: 'Repite después de mí', category: 'auditivo', graded: false,
  description: 'Escucha y repite en voz alta; con micrófono mide el parecido (≥ 70 %), sin él autoevaluación.',
  validate: ex => [...(str(ex.say) ? [] : ['falta say'])],
  check(ex, a) {
    if (a && typeof a.said === 'string') { const s = similarity(ex.say, a.said); return { correct: s >= 0.7, expected: ex.say, feedback: 'Parecido: ' + Math.round(s * 100) + ' % · Dijiste: «' + a.said + '»' }; }
    return { correct: a?.self === 'good', expected: ex.say };
  },
  render(ex, ctx) {
    const node = ctx.el('div', undefined, 'kl-ex');
    node.append(ctx.el('p', ex.prompt || 'Escucha y repite en voz alta, al mismo ritmo.', 'kl-prompt'), ctx.el('p', '«' + ex.say + '»', 'kl-headline kl-shadow-text'));
    if (ex.tip) node.append(ctx.el('p', ex.tip, 'kl-sim-status'));
    node.append(ctx.speakButton(ex.say, ex.lang, 'Escuchar', 'big'));
    const Rec = globalThis.window?.SpeechRecognition || globalThis.window?.webkitSpeechRecognition;
    const row = ctx.el('div', undefined, 'kl-rate');
    if (Rec) {
      const mic = ctx.button('🎙 Repetir ahora', () => {
        try { const rec = new Rec(); rec.lang = ex.lang || 'en-US'; rec.maxAlternatives = 3; mic.classList.add('on');
          rec.onresult = e => { const alts = [...e.results[0]].map(x => x.transcript); const best = alts.sort((p, q) => similarity(ex.say, q) - similarity(ex.say, p))[0]; ctx.submit({ said: best }); };
          rec.onend = () => mic.classList.remove('on'); rec.onerror = () => { mic.classList.remove('on'); }; rec.start(); } catch {}
      }, 'kl-btn'); row.append(mic);
    }
    row.append(ctx.button('Lo dije bien', () => ctx.submit({ self: 'good' }), Rec ? 'kl-btn ghost' : 'kl-btn'), ctx.button('Otra vez', () => ctx.submit({ self: 'again' }), 'kl-btn ghost'));
    node.append(row);
    ctx.autoplay(ex.say, ex.lang);
    return { node, ready: () => false, answer: () => null, reveal() { row.hidden = true; } };
  },
  autoSubmit: true,
};
