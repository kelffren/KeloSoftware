// 27 · Simulador de entrevista de trabajo: el entrevistador pregunta y cada respuesta mueve tu «Impresión».
// Pasa si la impresión llega a la meta. { "type":"interview-sim", "role":"Cajero", "contact":{…}, "meters":[…], "turns":[…], "explain":"…" }
import { str } from './_shared.js';
import { validateSim, checkSim, renderConversation } from './_sim.js';
export default {
  type: 'interview-sim', title: 'Entrevista de trabajo', category: 'simulacion',
  description: 'Entrevista real para un puesto (role); cada respuesta mueve la impresión del entrevistador.',
  validate: ex => [...(str(ex.role) ? [] : ['falta role (puesto)']), ...validateSim(ex, { needMeters: true })],
  check: checkSim,
  render(ex, ctx) { const v = renderConversation({ ...ex, contact: { ...ex.contact, status: (ex.contact?.status ? ex.contact.status + ' · ' : '') + 'Puesto: ' + ex.role } }, ctx, 'interview'); return v; },
};
