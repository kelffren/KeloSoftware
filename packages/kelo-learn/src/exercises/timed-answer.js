// 39 · Respuesta contrarreloj: elige antes de que se acabe el tiempo (`seconds`, 3–10). Entrena la respuesta
// automática que pide una conversación real. Si el tiempo se agota cuenta como fallo (respuesta -1).
// { "type":"timed-answer", "prompt":"Rápido: «Thank you!» → ¿qué respondes?", "seconds":4, "options":["You're welcome!","Me too!"], "answer":0, "explain":"…" }
import { str, strArr, idx, optionList } from './_shared.js';
export default {
  type: 'timed-answer', title: 'Contrarreloj', category: 'avanzado', instant: true,
  description: 'Pregunta con cuenta atrás (3–10 s); si se acaba el tiempo, cuenta como fallo.',
  validate: ex => [...(str(ex.prompt) ? [] : ['falta prompt']), ...(Number.isFinite(ex.seconds) && ex.seconds >= 3 && ex.seconds <= 10 ? [] : ['seconds entre 3 y 10']), ...(strArr(ex.options, 2) && ex.options.length <= 4 ? [] : ['options: 2–4']), ...(idx(ex.answer, ex.options) ? [] : ['answer: índice'])],
  check: (ex, a) => ({ correct: a === ex.answer, expected: ex.options[ex.answer], feedback: a === -1 ? 'Se acabó el tiempo: la próxima vez, la primera que te salga.' : undefined }),
  render(ex, ctx) {
    const node = ctx.el('div', undefined, 'kl-ex');
    node.append(ctx.el('p', ex.prompt, 'kl-prompt'));
    if (ex.say) node.append(ctx.speakButton(ex.say, ex.lang, 'Escuchar'));
    const bar = ctx.el('div', undefined, 'kl-timer'); bar.setAttribute('role', 'timer'); const fill = ctx.el('span'); bar.append(fill);
    const left = ctx.el('span', ex.seconds + ' s', 'kl-timer-label'); left.setAttribute('aria-live', 'off');
    node.append(bar, left);
    const opts = optionList(ctx, ex.options, { name: ex.prompt, speak: ex.speak, lang: ex.lang });
    node.append(opts.node);
    if (ex.say) ctx.autoplay(ex.say, ex.lang);
    const start = Date.now(), total = ex.seconds * 1000; let done = false;
    const tick = setInterval(() => {
      if (done || !node.isConnected && Date.now() - start > 500) { clearInterval(tick); return; }
      const rest = Math.max(0, total - (Date.now() - start));
      fill.style.width = (rest / total * 100) + '%'; left.textContent = Math.ceil(rest / 1000) + ' s';
      bar.classList.toggle('low', rest < total * 0.34);
      if (rest === 0) { done = true; clearInterval(tick); ctx.submit(-1); }
    }, 100);
    return { node, ready: () => opts.selected() >= 0, answer: () => opts.selected(), reveal() { done = true; clearInterval(tick); opts.mark(ex.answer); } };
  },
};
