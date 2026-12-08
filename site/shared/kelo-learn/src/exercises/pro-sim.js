// 50 · Simulación profesional integral: un caso de trabajo completo por fases (phase en cada turno) con al
// menos 2 indicadores (p. ej. cliente y dinero). { "type":"pro-sim", "role":"…", "contact":{…}, "meters":[…2+], "turns":[{ "phase":"Recibir", "them":"…", "replies":[…] }], "explain":"…" }
import { str } from './_shared.js';
import { validateSim, checkSim, renderConversation } from './_sim.js';
export default {
  type: 'pro-sim', title: 'Simulación profesional', category: 'avanzado',
  description: 'Caso de trabajo completo por fases con 2+ indicadores; aprueba si todos llegan a su meta.',
  validate: ex => [...(str(ex.role) ? [] : ['falta role']), ...validateSim(ex, { needMeters: true }), ...((ex.meters || []).length >= 2 ? [] : ['al menos 2 indicadores']), ...((ex.turns || []).every(t => str(t.phase)) ? [] : ['cada turno necesita phase'])],
  check: checkSim,
  render(ex, ctx) {
    const phases = [...new Set(ex.turns.map(t => t.phase))];
    const bar = ctx.el('ol', undefined, 'kl-phases'); const items = phases.map(p => { const li = ctx.el('li', p); bar.append(li); return li; });
    const paint = () => { const n = view.answer().length; const cur = ex.turns[Math.min(n, ex.turns.length - 1)].phase; items.forEach((li, i) => { li.classList.toggle('now', phases[i] === cur && n < ex.turns.length); li.classList.toggle('done', phases.indexOf(cur) > i || n >= ex.turns.length); }); };
    const view = renderConversation({ ...ex, contact: { ...ex.contact, status: (ex.contact?.status ? ex.contact.status + ' · ' : '') + ex.role } }, { ...ctx, sound: id => { ctx.sound(id); setTimeout(paint, 0); }, change: () => { paint(); ctx.change(); } }, 'service');
    view.node.prepend(bar); paint(); return view;
  },
};
