// 22 · Llamada telefónica simulada. La otra persona habla (clip pregenerado o voz del navegador) y el
// estudiante responde HABLANDO (Web Speech API, si el navegador la tiene) o escribiendo (siempre disponible).
// Se acepta la respuesta si contiene todas las palabras clave de una de las opciones `accept` o se parece
// mucho (≥ 75 %) a una frase modelo.
// { "type":"call-sim", "contact":{"name":"Front desk","status":"Hotel Riverside"}, "lang":"en-US",
//   "turns":[{ "say":"Good morning, Hotel Riverside. How can I help you?", "task":"Pide una habitación para dos noches",
//              "accept":[["room","two nights"],["book","two nights"]], "model":"I'd like to book a room for two nights." }], "explain":"…" }
import { str, strArr } from './_shared.js';
import { normalize, levenshtein } from '../text.js';

export function matchTurn(turn, said) {
  const got = normalize(said);
  if (!got) return false;
  if ((turn.accept || []).some(keys => keys.every(k => got.includes(normalize(k))))) return true;
  const want = normalize(turn.model);
  return 1 - levenshtein(want, got) / Math.max(want.length, got.length) >= 0.75;
}

export default {
  type: 'call-sim', title: 'Llamada telefónica', category: 'simulacion',
  description: 'Escucha a la otra persona y responde por voz (o escribiendo). Comprueba palabras clave.',
  validate(ex) {
    const e = [];
    if (!Array.isArray(ex.turns) || ex.turns.length < 2 || ex.turns.length > 6) e.push('turns: entre 2 y 6');
    else ex.turns.forEach((t, i) => {
      if (!str(t.say) || !str(t.task) || !str(t.model)) e.push('turno ' + (i + 1) + ': say, task y model obligatorios');
      if (!Array.isArray(t.accept) || !t.accept.length || !t.accept.every(k => strArr(k))) e.push('turno ' + (i + 1) + ': accept = listas de palabras clave');
      else if (!t.accept.some(keys => keys.every(k => normalize(t.model).includes(normalize(k))))) e.push('turno ' + (i + 1) + ': la frase modelo no cumple sus propias palabras clave');
    });
    return e;
  },
  check(ex, answers) {
    const ok = Array.isArray(answers) && ex.turns.every((t, i) => matchTurn(t, answers[i]));
    const misses = ex.turns.map((t, i) => (Array.isArray(answers) && matchTurn(t, answers[i]) ? null : '«' + t.task + '»')).filter(Boolean);
    return { correct: ok, expected: ex.turns.map(t => '• ' + t.model).join('\n'), feedback: ok ? 'Llamada resuelta.' : 'Revisa: ' + misses.join(', ') + '.' };
  },
  render(ex, ctx) {
    const node = ctx.el('div', undefined, 'kl-ex kl-sim kl-call');
    if (ex.prompt) node.append(ctx.el('p', ex.prompt, 'kl-prompt'));
    const screen = ctx.el('div', undefined, 'kl-call-screen');
    const av = ctx.el('span', (ex.contact?.name || '?').slice(0, 1).toUpperCase(), 'kl-avatar big');
    const timer = ctx.el('span', '00:00', 'kl-call-timer');
    screen.append(av, ctx.el('strong', ex.contact?.name || 'Llamada'), ctx.el('span', ex.contact?.status || '', 'kl-sim-status'), timer);
    node.append(screen);
    const log = ctx.el('div', undefined, 'kl-thread'); log.setAttribute('role', 'log'); log.setAttribute('aria-label', 'Transcripción de la llamada');
    const task = ctx.el('p', undefined, 'kl-call-task');
    const input = ctx.el('input', undefined, 'kl-input'); input.type = 'text'; input.autocomplete = 'off'; input.setAttribute('aria-label', 'Tu respuesta'); input.placeholder = 'Habla o escribe tu respuesta…';
    const row = ctx.el('div', undefined, 'kl-call-row');
    const Rec = globalThis.window?.SpeechRecognition || globalThis.window?.webkitSpeechRecognition;
    const mic = ctx.button(undefined, listen, 'kl-mic'); mic.setAttribute('aria-label', 'Hablar'); mic.textContent = '🎙';
    if (!Rec) mic.hidden = true;
    const send = ctx.button('Responder', () => answer(input.value), 'kl-btn');
    input.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); answer(input.value); } };
    const again = ctx.button('Repetir', () => ctx.speak?.(ex.turns[turn]?.say, ex.lang), 'kl-btn ghost');
    row.append(mic, input, send);
    node.append(log, task, row, again);
    if (!Rec) node.append(ctx.el('p', 'Tu navegador no reconoce voz: responde escribiendo.', 'kl-sim-status'));
    const answers = []; let turn = 0, started = Date.now();
    const tick = setInterval(() => { if (!node.isConnected) return clearInterval(tick); const s = Math.floor((Date.now() - started) / 1000); timer.textContent = String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); }, 1000);
    function line(side, text) { const b = ctx.el('div', undefined, 'kl-bubble ' + side); b.append(ctx.el('span', text)); log.append(b); b.scrollIntoView?.({ block: 'nearest' }); }
    function showTurn() { const t = ex.turns[turn]; line('them', t.say); task.textContent = 'Tu objetivo: ' + t.task; ctx.speak?.(t.say, ex.lang); input.value = ''; }
    function answer(text) {
      if (node.dataset.locked || turn >= ex.turns.length || !String(text).trim()) return;
      answers.push(String(text)); line('me', text); turn++;
      if (turn < ex.turns.length) showTurn(); else { task.textContent = 'Llamada terminada. Pulsa Comprobar.'; row.hidden = true; again.hidden = true; ctx.change(); }
    }
    function listen() {
      try {
        const rec = new Rec(); rec.lang = ex.lang || 'en-US'; rec.interimResults = false; rec.maxAlternatives = 3;
        mic.classList.add('on'); mic.setAttribute('aria-label', 'Escuchando…');
        rec.onresult = e => { const alts = [...e.results[0]].map(a => a.transcript); const best = alts.find(a => matchTurn(ex.turns[turn], a)) || alts[0]; input.value = best; };
        rec.onend = () => { mic.classList.remove('on'); mic.setAttribute('aria-label', 'Hablar'); };
        rec.onerror = () => { mic.classList.remove('on'); input.focus(); };
        rec.start();
      } catch { mic.hidden = true; input.focus(); }
    }
    showTurn();
    return { node, ready: () => answers.length === ex.turns.length, answer: () => answers.slice(), reveal(r) { node.dataset.locked = '1'; clearInterval(tick); node.classList.add(r.correct ? 'right' : 'wrong'); } };
  },
};
