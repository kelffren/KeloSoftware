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
export const MEDALLAS = [
  { id: 'bronce', nombre: '🥉 Medalla de Bronce', rondas: 1 },
  { id: 'plata', nombre: '🥈 Medalla de Plata', rondas: 5 },
  { id: 'oro', nombre: '🥇 Medalla de Oro', rondas: 15 },
  { id: 'laurel', nombre: '🏆 Laurel del Coliseo', rondas: 30 },
  { id: 'leyenda', nombre: '👑 Leyenda Time Rush', rondas: 60 },
];
/** Casi-logro honesto: lo más cercano entre récord, medalla y dominadas. */
export function casiLogro({ score = 0, best = 0, rondas = 0, mastered = 0 } = {}) {
  const med = MEDALLAS.find(m => rondas < m.rondas);
  const opciones = [];
  if (best > 0 && score < best) opciones.push({ peso: (best - score) / best, texto: `🎯 Te faltaron ${best - score} puntos para tu récord (${best}). Una ronda más y cae.` });
  if (med) opciones.push({ peso: (med.rondas - rondas) / med.rondas, texto: `🔓 Te faltan ${med.rondas - rondas} ronda${med.rondas - rondas === 1 ? '' : 's'} para desbloquear ${med.nombre}.` });
  const hito = [1, 5, 10, 25, 50, 100, 139].find(h => mastered < h);
  if (hito) opciones.push({ peso: (hito - mastered) / hito, texto: `🌳 Te faltan ${hito - mastered} para llegar a ${hito} palabras dominadas.` });
  opciones.sort((a, b) => a.peso - b.peso);
  return opciones[0]?.texto || '👑 Todo desbloqueado: defiende tu récord.';
}
export function proximoDesbloqueo(rondas = 0) {
  const med = MEDALLAS.find(m => rondas < m.rondas);
  return med ? { ...med, faltan: med.rondas - rondas } : null;
}
const MISIONES = [
  { id: 'aciertos', meta: 15, texto: m => `Acierta ${m} hoy`, valor: d => d.aciertos || 0 },
  { id: 'rondas', meta: 2, texto: m => `Juega ${m} rondas hoy`, valor: d => d.rondas || 0 },
  { id: 'puntos', meta: 2500, texto: m => `Suma ${m} puntos hoy`, valor: d => d.puntos || 0 },
];
export function misionDelDia(estado, hoy = fechaClave()) {
  const n = [...hoy].reduce((a, c) => a + c.charCodeAt(0), 0);
  const m = MISIONES[n % MISIONES.length], dia = estado.dias[hoy] || {};
  const progreso = Math.min(m.meta, m.valor(dia));
  return { id: m.id, meta: m.meta, progreso, completa: progreso >= m.meta,
    texto: `🎯 Misión de hoy: ${m.texto(m.meta)} · ${progreso}/${m.meta}${progreso >= m.meta ? ' ✅ ¡Cumplida!' : ''}` };
}
/** Registra una ronda terminada: día, racha de días seguidos y totales. */
export function registrarRonda(estado, { hits = 0, score = 0 } = {}, hoy = fechaClave()) {
  const s = leerBucle(JSON.stringify(estado));
  const dia = s.dias[hoy] || (s.dias[hoy] = { rondas: 0, aciertos: 0, puntos: 0 });
  dia.rondas++; dia.aciertos += hits; dia.puntos += score;
  s.rondas++; s.aciertos += hits;
  if (s.ultimoDia !== hoy) {
    const ayer = fechaClave(new Date(new Date(hoy + 'T12:00:00').getTime() - 86400000));
    s.racha = s.ultimoDia === ayer ? (s.racha || 0) + 1 : 1;
    s.ultimoDia = hoy;
  }
  return s;
}
export function rachaTexto(estado, hoy = fechaClave()) {
  if (!estado.racha) return '🔥 Juega hoy y empieza tu racha';
  const ayer = fechaClave(new Date(new Date(hoy + 'T12:00:00').getTime() - 86400000));
  if (estado.ultimoDia === hoy) return `🔥 Racha de ${estado.racha} día${estado.racha === 1 ? '' : 's'} · vuelve mañana y sigue`;
  if (estado.ultimoDia === ayer) return `🔥 Racha de ${estado.racha} días en juego: juega hoy y no se corta`;
  return '🔥 Juega hoy y empieza tu racha';
}
