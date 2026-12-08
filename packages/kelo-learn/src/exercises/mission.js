// 30 · Misión de role-play con objetivos: un briefing y una cadena de objetivos; cada respuesta mejor cumple el
// objetivo (✓ en la lista). Aprueba si se cumplen todos. Usa el núcleo de conversación de _sim.js.
// { "type":"mission", "briefing":"…", "contact":{…}, "turns":[{ "objective":"…", "them":"…", "replies":[…] }], "explain":"…" }
import { str } from './_shared.js';
import { validateSim, checkSim, renderConversation } from './_sim.js';
export default {
  type: 'mission', title: 'Misión con objetivos', category: 'simulacion',
  description: 'Role-play con briefing y lista de objetivos que se van cumpliendo turno a turno.',
  validate: ex => [...(str(ex.briefing) ? [] : ['falta briefing']), ...validateSim(ex), ...((ex.turns || []).every(t => str(t.objective)) ? [] : ['cada turno necesita objective'])],
  check: checkSim,
  render(ex, ctx) {
    const view = renderConversation({ ...ex, prompt: undefined }, { ...ctx, sound: id => { ctx.sound(id); setTimeout(paint, 0); } }, 'mission');
    const brief = ctx.el('div', undefined, 'kl-scene'); brief.append(ctx.el('p', '🎯 ' + ex.briefing, 'kl-situation'));
    const list = ctx.el('ol', undefined, 'kl-objectives');
    const rows = ex.turns.map(t => { const li = ctx.el('li', t.objective); list.append(li); return li; });
    function paint() { const picks = view.answer(); rows.forEach((li, i) => { const p = picks[i]; li.classList.toggle('done', p !== undefined && ex.turns[i].replies[p]?.quality === 'best'); li.classList.toggle('miss', p !== undefined && ex.turns[i].replies[p]?.quality !== 'best'); li.classList.toggle('now', i === picks.length); }); }
    view.node.prepend(brief, list); paint();
    return view;
  },
};
