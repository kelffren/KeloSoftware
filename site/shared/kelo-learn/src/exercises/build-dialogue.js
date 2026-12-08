// 27 · Construir un diálogo: toca las líneas en el orden en que sucede la conversación; cada línea suena al
// ponerla (escuchas el diálogo completo mientras lo armas).
// { "type":"build-dialogue", "prompt":"…", "lines":[{"who":"Danny","text":"Hi!"},{"who":"Tú","text":"Hey!"}], "explain":"…" }
import { str } from './_shared.js';
import { seededShuffle } from '../text.js';
export default {
  type: 'build-dialogue', title: 'Construye el diálogo', category: 'simulacion',
  description: 'Líneas desordenadas de una conversación (3–6) que se ponen en orden; cada una suena al colocarla.',
  validate: ex => [...(str(ex.prompt) ? [] : ['falta prompt']), ...(Array.isArray(ex.lines) && ex.lines.length >= 3 && ex.lines.length <= 6 && ex.lines.every(l => str(l.who) && str(l.text)) ? [] : ['lines: 3–6 con who y text, en el orden correcto']), ...(new Set((ex.lines || []).map(l => l.text)).size === (ex.lines || []).length ? [] : ['las líneas no pueden repetirse'])],
  check: (ex, order) => ({ correct: Array.isArray(order) && order.length === ex.lines.length && order.every((v, i) => v === i), expected: ex.lines.map(l => l.who + ': ' + l.text).join('\n') }),
  render(ex, ctx) {
    const node = ctx.el('div', undefined, 'kl-ex kl-sim kl-sim-chat');
    node.append(ctx.el('p', ex.prompt, 'kl-prompt'));
    const thread = ctx.el('div', undefined, 'kl-thread'); thread.setAttribute('role', 'list'); thread.setAttribute('aria-label', 'Tu diálogo');
    const pool = ctx.el('div', undefined, 'kl-replies');
    const me = ex.lines[1]?.who; const picked = [];
    const btns = seededShuffle(ex.lines.map((_, i) => i), ex.id).map(i => { const b = ctx.button(ex.lines[i].who + ': ' + ex.lines[i].text, () => put(i), 'kl-reply'); b.dataset.i = i; return b; });
    pool.append(...btns);
    function put(i) {
      if (node.dataset.locked) return;
      const at = picked.indexOf(i); if (at >= 0) picked.splice(at, 1); else { picked.push(i); ctx.speak(ex.lines[i].text, ex.lang); }
      ctx.sound('kelo.sfx.tap'); paint(); ctx.change();
    }
    function paint() {
      thread.replaceChildren(...picked.map(i => { const l = ex.lines[i]; const b = ctx.button(undefined, () => put(i), 'kl-bubble ' + (l.who === me ? 'me' : 'them')); b.setAttribute('role', 'listitem'); b.append(ctx.el('strong', l.who + ' '), ctx.el('span', l.text)); return b; }));
      btns.forEach(b => b.hidden = picked.includes(Number(b.dataset.i)));
    }
    node.append(thread, pool);
    return { node, ready: () => picked.length === ex.lines.length, answer: () => picked.slice(), reveal(r) { node.dataset.locked = '1'; node.classList.add(r.correct ? 'right' : 'wrong'); } };
  },
};
