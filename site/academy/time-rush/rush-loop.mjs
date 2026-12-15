// KELO Time Rush · Bucle de propósito (puro, sin DOM): qué gano hoy, qué
// sigue y qué desbloqueo. Estado NUEVO en su propia clave; jamás toca el
// progreso existente (kelo.timerush.v1 / memoria / Árbol).
export const BUCLE_KEY = 'kelo.timerush.bucle.v1';

/** Propósito en 5 s según estado real del jugador. */
export function proposito({ best = 0, mastered = 0, total = 139, rondas = 0 } = {}) {
  if (!rondas && !best) return { titulo: 'Tu primera ronda enciende tu Árbol 🌳', detalle: '45 segundos: cada acierto enciende palabras de verdad y suma para dominarlas.' };
  if (mastered >= total) return { titulo: '¡Corpus dominado! A por el récord', detalle: `Tu récord es ${best}. Cada ronda defiende tu corona.` };
  return { titulo: `Dominadas ${mastered} de ${total} · récord ${best}`, detalle: 'Cada ronda enciende palabras en tu Árbol y te acerca a la siguiente dominada.' };
}
export function fechaClave(d = new Date()) {
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}
export function estadoVacio() { return { dias: {}, racha: 0, ultimoDia: '', rondas: 0, aciertos: 0 }; }
export function leerBucle(raw) {
  try { const s = typeof raw === 'string' ? JSON.parse(raw || '{}') : (raw || {});
    return { ...estadoVacio(), ...s, dias: s.dias || {} }; } catch { return estadoVacio(); }
}
/** Meta del combo: cuánto falta para el siguiente multiplicador. */
export function comboMeta(fire, streak, NEED, MULT) {
  if (fire >= MULT.length - 1) return '🔥 Multiplicador máximo ×' + MULT[fire];
  const faltan = Math.max(1, NEED[fire] - streak);
  return `🔥 ${faltan} acierto${faltan === 1 ? '' : 's'} más y subes a ×${MULT[fire + 1]}`;
}
