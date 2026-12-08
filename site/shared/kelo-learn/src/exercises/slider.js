// 16 · Manipular un objeto: ajustas un control deslizante al valor correcto (cambio, hora, cantidad…).
// { "type":"slider", "prompt":"Pagas con 20. Son 15,50. ¿Cuánto cambio?", "min":0, "max":10, "step":0.5, "answer":4.5, "tolerance":0, "unit":" $", "explain":"…" }
import { fmt } from './_shared.js';
import { str } from './_shared.js';
const num = v => Number.isFinite(v);
export default {
  type: 'slider', title: 'Ajusta el valor', category: 'visual',
  description: 'Control deslizante con mín., máx. y paso; acierta si queda dentro de la tolerancia.',
  validate: ex => [...(str(ex.prompt) ? [] : ['falta prompt']), ...(num(ex.min) && num(ex.max) && ex.max > ex.min && num(ex.step) && ex.step > 0 ? [] : ['min < max y step > 0']), ...(num(ex.answer) && ex.answer >= ex.min && ex.answer <= ex.max ? [] : ['answer dentro de min–max']), ...(ex.tolerance === undefined || (num(ex.tolerance) && ex.tolerance >= 0) ? [] : ['tolerance ≥ 0'])],
  check: (ex, v) => ({ correct: num(v) && Math.abs(v - ex.answer) <= (ex.tolerance || 0) + 1e-9, expected: fmt(ex.answer, ex) + (ex.unit || '') }),
  render(ex, ctx) {
    const node = ctx.el('div', undefined, 'kl-ex');
    node.append(ctx.el('p', ex.prompt, 'kl-prompt'));
    if (ex.say) node.append(ctx.speakButton(ex.say, ex.lang, 'Escuchar'));
    const out = ctx.el('output', undefined, 'kl-slider-value'); const r = ctx.el('input', undefined, 'kl-slider');
    Object.assign(r, { type: 'range', min: ex.min, max: ex.max, step: ex.step }); r.value = String(ex.start ?? ex.min); r.setAttribute('aria-label', 'Valor');
    let moved = false; const show = () => { out.textContent = fmt(Number(r.value), ex) + (ex.unit || ''); };
    r.oninput = () => { moved = true; show(); ctx.change(); }; show();
    node.append(out, r);
    return { node, ready: () => moved, answer: () => Number(r.value), reveal: res => { r.disabled = true; out.classList.add(res.correct ? 'right' : 'wrong'); } };
  },
};
