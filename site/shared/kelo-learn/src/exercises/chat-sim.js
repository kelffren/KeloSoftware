// 21 · Conversación simulada por WhatsApp: burbujas, «escribiendo…», doble check. Ver _sim.js para el formato.
// { "type":"chat-sim", "contact":{"name":"Sarah","status":"en línea"}, "context":[{"from":"them","text":"…"}], "turns":[…], "meters"?:[…], "explain":"…" }
import { validateSim, checkSim, renderConversation } from './_sim.js';
export default {
  type: 'chat-sim', title: 'Chat de WhatsApp', category: 'simulacion',
  description: 'Conversación por mensajes turno a turno; cada respuesta provoca una reacción real del contacto.',
  validate: ex => validateSim(ex),
  check: checkSim,
  render: (ex, ctx) => renderConversation(ex, ctx, 'chat'),
};
