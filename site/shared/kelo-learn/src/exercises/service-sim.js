// 24 · Simulador de atención al cliente: un cliente con un problema y un indicador de satisfacción que sube o
// baja con cada respuesta. Gana si la satisfacción llega a la meta.
// { "type":"service-sim", "contact":{"name":"Mr. Lee","status":"Cliente · pedido #4821"}, "meters":[{"id":"sat","label":"Satisfacción","start":30,"target":70,"better":"up","unit":"%"}], "turns":[…], "explain":"…" }
import { validateSim, checkSim, renderConversation } from './_sim.js';
export default {
  type: 'service-sim', title: 'Atención al cliente', category: 'simulacion',
  description: 'Cliente con un problema real; cada respuesta mueve su satisfacción. Meta medible.',
  validate: ex => validateSim(ex, { needMeters: true }),
  check: checkSim,
  render: (ex, ctx) => renderConversation(ex, ctx, 'service'),
};
