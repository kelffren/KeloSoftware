// 49 · Misión final de dominio: role-play largo que exige varias habilidades a la vez (skills) y metas medibles
// (meters). Aprueba si todos los indicadores llegan a su meta. { "type":"mastery-mission", "briefing":"…", "skills":["saludar","precios"], "contact":{…}, "meters":[…], "turns":[{ "objective":"…", "them":"…", "replies":[…] }], "explain":"…" }
import { str, strArr } from './_shared.js';
import { validateSim, checkSim } from './_sim.js';
import mission from './mission.js';
export default {
  type: 'mastery-mission', title: 'Misión de dominio', category: 'avanzado',
  description: 'Misión final con objetivos, habilidades combinadas (skills) e indicadores con meta.',
  validate: ex => [...(str(ex.briefing) ? [] : ['falta briefing']), ...(strArr(ex.skills, 2) ? [] : ['skills: al menos 2 habilidades']), ...validateSim(ex, { needMeters: true }), ...((ex.turns || []).length >= 4 && (ex.turns || []).every(t => str(t.objective)) ? [] : ['al menos 4 turnos, cada uno con objective'])],
  check: checkSim,
  render(ex, ctx) {
    const view = mission.render(ex, ctx);
    const tags = ctx.el('div', undefined, 'kl-skill-tags'); for (const s of ex.skills) tags.append(ctx.el('span', s, 'kl-skill'));
    view.node.prepend(tags); return view;
  },
};
