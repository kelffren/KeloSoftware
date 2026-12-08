// 29 · Laboratorio virtual de frases: combinas piezas (sujeto, verbo, complemento…) y ves la frase que
// resulta; aprueba si construyes la que dice el objetivo. { "type":"lab-sim", "goal":"…", "slots":[{ "label":"Quién", "options":["I","She"] }], "answer":[0,1], "explain":"…" }
import { str, strArr } from './_shared.js';
export const sentence = (ex, a) => ex.slots.map((s, i) => s.options[a[i]] ?? '…').join(' ').replace(/\s+([?.!,])/g, '$1');
export default {
  type: 'lab-sim', title: 'Laboratorio de frases', category: 'simulacion',
  description: 'Experimenta combinando 2–4 piezas; la frase se ve al momento. Meta: la del objetivo.',
  validate: ex => [...(str(ex.goal) ? [] : ['falta goal']), ...(Array.isArray(ex.slots) && ex.slots.length >= 2 && ex.slots.length <= 4 && ex.slots.every(s => str(s.label) && strArr(s.options, 2) && s.options.length <= 4) ? [] : ['slots: 2–4 con label y 2–4 options']), ...(Array.isArray(ex.answer) && ex.answer.length === (ex.slots || []).length && ex.answer.every((v, i) => Number.isInteger(v) && v >= 0 && v < ex.slots[i].options.length) ? [] : ['answer: índice por pieza'])],
  check: (ex, a) => ({ correct: Array.isArray(a) && ex.answer.every((v, i) => a[i] === v), expected: sentence(ex, ex.answer) }),
  render(ex, ctx) {
    const node = ctx.el('div', undefined, 'kl-ex'); node.append(ctx.el('p', '🧪 Objetivo: ' + ex.goal, 'kl-prompt'));
    const out = ctx.el('p', undefined, 'kl-headline kl-lab-out'); out.setAttribute('aria-live', 'polite');
    const a = ex.slots.map(() => undefined); node.append(out);
    const groups = ex.slots.map((s, i) => { const g = ctx.el('div', undefined, 'kl-segment kl-lab-slot'); g.setAttribute('role', 'group'); g.setAttribute('aria-label', s.label); g.append(ctx.el('span', s.label, 'kl-drop-label')); const bs = s.options.map((o, j) => { const b = ctx.button(o, () => { if (node.dataset.locked) return; a[i] = j; paint(); ctx.sound('kelo.sfx.tap'); ctx.change(); }, 'kl-seg'); g.append(b); return b; }); node.append(g); return bs; });
    function paint() { out.textContent = sentence(ex, a); groups.forEach((bs, i) => bs.forEach((b, j) => { b.classList.toggle('on', a[i] === j); b.setAttribute('aria-pressed', String(a[i] === j)); })); }
    paint();
    return { node, ready: () => a.every(v => v !== undefined), answer: () => a.slice(), reveal(r) { node.dataset.locked = '1'; out.classList.add(r.correct ? 'right' : 'wrong'); if (r.correct) ctx.speak(sentence(ex, ex.answer), ex.lang); } };
  },
};
