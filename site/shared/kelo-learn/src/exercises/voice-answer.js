// 37 · Responder con la voz: escuchas una pregunta y contestas hablando (Web Speech) o escribiendo.
// Vale si contiene las palabras clave de una opción `accept` o se parece ≥ 75 % al modelo.
// { "type":"voice-answer", "say":"What's your name?", "task":"Di tu nombre", "accept":[["my name"],["i'm"]], "model":"My name is Ana.", "explain":"…" }
import { str, strArr } from './_shared.js';
import { normalize } from '../text.js';
import { matchTurn } from './call-sim.js';
export default {
  type: 'voice-answer', title: 'Responde con tu voz', category: 'auditivo',
  description: 'Pregunta en audio; respuesta hablada o escrita, corregida por palabras clave.',
  validate: ex => [...(str(ex.say) && str(ex.task) && str(ex.model) ? [] : ['say, task y model']), ...(Array.isArray(ex.accept) && ex.accept.length && ex.accept.every(k => strArr(k)) ? (ex.accept.some(k => k.every(w => normalize(ex.model).includes(normalize(w)))) ? [] : ['el modelo no cumple sus palabras clave']) : ['accept: listas de palabras clave'])],
  check: (ex, said) => ({ correct: matchTurn(ex, said), expected: ex.model, feedback: said ? 'Dijiste: «' + said + '»' : undefined }),
  render(ex, ctx) {
    const node = ctx.el('div', undefined, 'kl-ex');
    node.append(ctx.el('p', '🎧 ' + ex.task, 'kl-prompt'), ctx.speakButton(ex.say, ex.lang, 'Escuchar', 'big'));
    const input = ctx.el('input', undefined, 'kl-input'); input.setAttribute('aria-label', 'Tu respuesta'); input.autocomplete = 'off'; input.placeholder = 'Habla o escribe en inglés…';
    input.oninput = () => ctx.change(); input.onkeydown = e => { if (e.key === 'Enter') ctx.trySubmit(); };
    const Rec = globalThis.window?.SpeechRecognition || globalThis.window?.webkitSpeechRecognition;
    if (Rec) { const mic = ctx.button('🎙 Responder hablando', () => { try { const rec = new Rec(); rec.lang = ex.lang || 'en-US'; mic.classList.add('on'); rec.onresult = e => { input.value = e.results[0][0].transcript; ctx.change(); ctx.trySubmit(); }; rec.onend = rec.onerror = () => mic.classList.remove('on'); rec.start(); } catch {} }, 'kl-btn'); node.append(mic); }
    node.append(input); ctx.autoplay(ex.say, ex.lang);
    return { node, ready: () => input.value.trim().length > 0, answer: () => input.value, reveal: r => { input.readOnly = true; input.classList.add(r.correct ? 'right' : 'wrong'); } };
  },
};
