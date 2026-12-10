/**
 * Configuración ICE para el piloto gratuito (Fase 2).
 * Por qué estos servidores: son los mismos ya usados en KELO Meet (PR #164, según memoria operativa):
 * STUN públicos de Google/Cloudflare para descubrir la ruta directa, y TURN gratuito compartido
 * de Open Relay (Metered) como relay de respaldo cuando la red bloquea el directo.
 * HONESTIDAD: el TURN gratuito es compartido y best-effort, SIN garantía de disponibilidad ni
 * ancho de banda. Si directo y relay fallan, el transporte debe mostrar el error real
 * (ver room-transport.mjs, código NO_RELAY_OR_UNREACHABLE), nunca fingir conexión.
 * Coste: $0. El primer gasto futuro, cuando haya alumnos de pago, será un TURN propio.
 */
export const ICE_SERVERS = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
  { urls: 'stun:stun.cloudflare.com:3478' },
  {
    // Open Relay (proyecto comunitario gratuito de Metered) — credenciales públicas del proyecto,
    // las mismas ya presentes en el código de KELO Meet; no son un secreto del fundador.
    urls: [
      'turn:openrelay.metered.ca:80',
      'turn:openrelay.metered.ca:443',
      'turn:openrelay.metered.ca:443?transport=tcp', // puerto 443/TCP para redes restrictivas
      'turns:openrelay.metered.ca:443?transport=tcp',
    ],
    username: 'openrelayproject',
    credential: 'openrelayproject',
  },
];
export const ICE_CONFIG_NOTE =
  'STUN Google/Cloudflare + TURN Open Relay gratuito compartido (best-effort, sin garantía). ' +
  'Sin relay propio hasta que haya alumnos de pago (decisión del fundador, 2026-12-09).';
