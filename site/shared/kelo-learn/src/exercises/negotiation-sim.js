// 23 · Simulador de negociación: precio (o condiciones) y relación con la otra parte. Hay que cerrar dentro del
// límite SIN romper la relación: dos indicadores a la vez, como en una negociación real.
// { "type":"negotiation-sim", "contact":{…}, "meters":[{"id":"price","label":"Precio","start":120,"target":100,"better":"down","unit":" €","max":150},{"id":"rel","label":"Relación",…}], "turns":[…], "explain":"…" }
import { validateSim, checkSim, renderConversation } from './_sim.js';
export default {
  type: 'negotiation-sim', title: 'Negociación', category: 'simulacion',
  description: 'Negocia precio o condiciones cuidando la relación; dos metas a la vez.',
  validate: ex => validateSim(ex, { needMeters: true }),
  check: checkSim,
  render: (ex, ctx) => renderConversation(ex, ctx, 'negotiation'),
};
