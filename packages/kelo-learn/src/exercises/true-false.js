// 2 · Verdadero o falso con justificación: first decide, then pick WHY. Both must be right.
// { "type":"true-false", "statement":"…", "answer":true, "reasons":["…","…","…"], "reason":0, "explain":"…" }
import { str, strArr, idx, optionList } from './_shared.js';
export default {
  type: 'true-false', instant: true, title: 'Verdadero o falso con justificación', category: 'comprension',
  description: 'Una afirmación: el estudiante elige verdadero/falso y la razón correcta.',
  validate: ex => [
    ...(str(ex.statement) ? [] : ['falta statement']),
    ...(typeof ex.answer === 'boolean' ? [] : ['answer debe ser true o false']),
    ...(strArr(ex.reasons, 2) ? [] : ['reasons: al menos 2 justificaciones']),
    ...(idx(ex.reason, ex.reasons) ? [] : ['reason debe ser el índice de la justificación correcta']),
  ],
  check: (ex, a) => ({ correct: !!a && a.value === ex.answer && a.reason === ex.reason, expected: (ex.answer ? 'Verdadero' : 'Falso') + ' · ' + ex.reasons[ex.reason] }),
  render(ex, ctx) {
    const node = ctx.el('div', undefined, 'kl-ex');
    node.append(ctx.el('p', 'Lee la afirmación:', 'kl-prompt'), ctx.el('blockquote', ex.statement, 'kl-statement'));
    if (ex.say) node.append(ctx.speakButton(ex.say, ex.lang, 'Escuchar'));
    let value = null;
    const seg = ctx.el('div', undefined, 'kl-segment'); seg.setAttribute('role', 'radiogroup'); seg.setAttribute('aria-label', 'Verdadero o falso');
    const tf = [true, false].map(v => {
      const b = ctx.button(v ? 'Verdadero' : 'Falso', () => { if (seg.dataset.locked) return; value = v; tf.forEach((x, i) => { x.classList.toggle('on', [true, false][i] === v); x.setAttribute('aria-checked', String([true, false][i] === v)); }); ctx.sound('kelo.sfx.tap'); why.hidden = false; ctx.change(); }, 'kl-seg');
      b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', 'false'); seg.append(b); return b;
    });
    const why = ctx.el('div', undefined, 'kl-why'); why.hidden = true;
    const reasons = optionList(ctx, ex.reasons, { name: '¿Por qué?' });
    why.append(ctx.el('p', '¿Por qué?', 'kl-sub'), reasons.node);
    node.append(seg, why);
    return {
      node, ready: () => value !== null && reasons.selected() >= 0, answer: () => ({ value, reason: reasons.selected() }),
      reveal() { seg.dataset.locked = '1'; tf.forEach((b, i) => { b.disabled = true; b.classList.toggle('right', [true, false][i] === ex.answer); b.classList.toggle('wrong', [true, false][i] === value && value !== ex.answer); }); reasons.mark(ex.reason); },
    };
  },
};
