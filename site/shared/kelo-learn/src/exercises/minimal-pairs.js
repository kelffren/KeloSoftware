// 35 · Pares mínimos para hispanohablantes (ship/sheep, live/leave, very/berry…): suena UNA de las dos
// palabras y el estudiante elige cuál oyó. Varias rondas rápidas en un ejercicio.
// { "type":"minimal-pairs", "rounds":[{"a":"ship","b":"sheep","play":"b"}], "lang":"en-US", "tip":"…", "explain":"…" }
import { str } from './_shared.js';
export default {
  type: 'minimal-pairs', instant: true, title: 'Pares mínimos', category: 'auditivo',
  description: 'Distinguir sonidos que en español no existen: rondas de dos palabras casi iguales.',
  validate: ex => [...(Array.isArray(ex.rounds) && ex.rounds.length >= 2 && ex.rounds.length <= 8 && ex.rounds.every(r => str(r.a) && str(r.b) && r.a !== r.b && ['a', 'b'].includes(r.play)) ? [] : ['rounds: 2–8 con a, b y play ("a" o "b")'])],
  check: (ex, answer) => ({ correct: Array.isArray(answer) && ex.rounds.every((r, i) => answer[i] === r.play), expected: ex.rounds.map(r => r[r.play]).join(' · '), feedback: Array.isArray(answer) ? 'Aciertos: ' + ex.rounds.filter((r, i) => answer[i] === r.play).length + ' de ' + ex.rounds.length : undefined }),
  render(ex, ctx) {
    const node = ctx.el('div', undefined, 'kl-ex');
    node.append(ctx.el('p', ex.prompt || '¿Qué palabra oíste?', 'kl-prompt'));
    if (ex.tip) node.append(ctx.el('p', ex.tip, 'kl-sim-status'));
    const count = ctx.el('p', undefined, 'kl-count'); const play = ctx.el('div'); const opts = ctx.el('div', undefined, 'kl-segment');
    node.append(count, play, opts);
    const picks = []; let i = 0;
    function round() {
      const r = ex.rounds[i]; count.textContent = 'Ronda ' + (i + 1) + ' de ' + ex.rounds.length;
      play.replaceChildren(ctx.speakButton(r[r.play], ex.lang, 'Escuchar', 'big'));
      ctx.speak(r[r.play], ex.lang);
      opts.replaceChildren(...['a', 'b'].map(k => ctx.button(r[k], () => { if (node.dataset.locked) return; picks.push(k); ctx.sound('kelo.sfx.tap'); i++; if (i < ex.rounds.length) round(); else { opts.replaceChildren(ctx.el('p', ctx.rapid ? 'Listo.' : 'Listo. Pulsa Comprobar.', 'kl-sim-end')); play.replaceChildren(); ctx.change(); } }, 'kl-seg')));
    }
    round();
    return { node, ready: () => picks.length === ex.rounds.length, answer: () => picks.slice(), reveal(r) { node.dataset.locked = '1'; node.append(ctx.el('p', ex.rounds.map((x, k) => (picks[k] === x.play ? '✓ ' : '✗ ') + x[x.play]).join('   '), 'kl-transcript')); } };
  },
};
