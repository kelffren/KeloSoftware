// KELO Time Rush · Bucle de propósito (puro, sin DOM): qué gano hoy, qué
// sigue y qué desbloqueo. Estado NUEVO en su propia clave; jamás toca el
// progreso existente (kelo.timerush.v1 / memoria / Árbol).
export const BUCLE_KEY = 'kelo.timerush.bucle.v1';
/** Ciclo 13 · una sola cifra en todo KELO: encendidas OFICIALES de 721.
 * El bus cuenta «descubiertas» incluyendo la raíz de saludos (fuera del
 * conteo oficial del Árbol): 19 descubiertas podían ser 17/721 encendidas.
 * Oficiales = descubiertas del bus − raíz presente en el estado del Árbol
 * (lectura, jamás escritura). Misma etiqueta que la cabecera del Árbol. */
export const RAIZ_ARBOL = ['hello', 'hi', 'are', 'my', 'thanks', 'is'];
export const TOTAL_OFICIALES = 721;
export function encendidasOficiales(busEstado = {}, arbolRaw = null) {
  // Bus ciclo 12+: «encendidas» ya son solo las 721 oficiales (raíz aparte).
  if (typeof busEstado.encendidas === 'number')
    return Math.min(TOTAL_OFICIALES, Math.max(0, busEstado.encendidas));
  const desc = Math.max(0, busEstado.descubiertas || 0);
  let raiz = 0;
  try {
    const d = typeof arbolRaw === 'string' ? JSON.parse(arbolRaw || '{}') : (arbolRaw || {});
    raiz = RAIZ_ARBOL.filter(w => d.m?.[w]?.t).length;
  } catch {}
  return Math.min(TOTAL_OFICIALES, Math.max(0, desc - raiz));
}
export const etiquetaEncendidas = n => `${n}/${TOTAL_OFICIALES} encendidas`;

/** Propósito en 5 s según estado real del jugador. */
export function proposito({ best = 0, mastered = 0, total = 139, rondas = 0, encendidas = 0 } = {}) {
  // Progreso cruzado: si ya encendió palabras en otro juego KELO (Word Rush…),
  // la portada lo reconoce; jamás «primera ronda · 0» con el Árbol encendido.
  if (!rondas && !best && encendidas > 0) return {
    titulo: `Tu Árbol ya tiene ${etiquetaEncendidas(encendidas)} 🌳`,
    detalle: 'Las encendiste jugando en KELO. Tu primera ronda aquí las pone contra reloj y suma para dominarlas.' };
  if (!rondas && !best) return { titulo: 'Tu primera ronda enciende tu Árbol 🌳', detalle: '45 segundos: cada acierto enciende palabras de verdad y suma para dominarlas.' };
  if (mastered >= total) return { titulo: '¡Corpus dominado! A por el récord', detalle: `Tu récord es ${best} · 🌳 ${etiquetaEncendidas(encendidas)}. Cada ronda defiende tu corona.` };
  return { titulo: `Dominadas ${mastered} de ${total} · récord ${best}`,
    detalle: (encendidas > 0 ? `🌳 ${etiquetaEncendidas(encendidas)} en tu Árbol. ` : '') + 'Cada ronda enciende palabras y te acerca a la siguiente dominada.' };
}
/**
 * Lo cruzado de hoy según el bus del Árbol (solo su API: estado()).
 * Guardamos en el bucle la foto del bus al empezar el día (base) y la última
 * vista: el delta cuenta lo encendido/sumado hoy en CUALQUIER juego KELO,
 * también si jugó Word antes de abrir Time. Primera vez que lo vemos no se
 * inventa pasado: base = ahora y el delta nace en 0.
 */
export function cruzadoHoy(estado, busEstado = {}, hoy = fechaClave(), arbolRaw = null) {
  const s = leerBucle(JSON.stringify(estado || {}));
  const enc = encendidasOficiales(busEstado, arbolRaw), pts = Math.max(0, busEstado.puntosTotales || 0);
  const b = s.bus && typeof s.bus === 'object' ? s.bus : null;
  if (!b) s.bus = { fechaBase: hoy, baseEnc: enc, basePts: pts, ultEnc: enc, ultPts: pts, ultFecha: hoy };
  else {
    if (b.fechaBase !== hoy) { b.fechaBase = hoy; b.baseEnc = b.ultEnc ?? enc; b.basePts = b.ultPts ?? pts; }
    if (enc < b.baseEnc) b.baseEnc = enc; // Árbol reiniciado: la base no miente
    if (pts < b.basePts) b.basePts = pts;
    b.ultEnc = enc; b.ultPts = pts; b.ultFecha = hoy;
  }
  return { estado: s, encendidas: enc, encendidasHoy: Math.max(0, enc - s.bus.baseEnc),
    puntosHoy: Math.max(0, pts - s.bus.basePts) };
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
  { id: 'rondas', meta: 2, texto: m => `Suma ${m} rondas o sesiones KELO hoy`, valor: d => d.rondas || 0 },
  { id: 'puntos', meta: 2500, texto: m => `Suma ${m} puntos hoy`, valor: d => d.puntos || 0 },
];
export function misionDelDia(estado, hoy = fechaClave(), cross = {}) {
  const n = [...hoy].reduce((a, c) => a + c.charCodeAt(0), 0);
  const m = MISIONES[n % MISIONES.length], dia = estado.dias[hoy] || {};
  // Lo de hoy en otros juegos KELO también paga la misión (delta del bus).
  const extra = m.id === 'aciertos' ? (cross.encendidasHoy || 0)
    : m.id === 'puntos' ? (cross.puntosHoy || 0)
    : (cross.encendidasHoy > 0 ? 1 : 0); // una sesión cruzada que encendió algo suma 1
  const progreso = Math.min(m.meta, m.valor(dia) + extra);
  const cruz = cross.encendidasHoy > 0 ? ` · 🌳+${cross.encendidasHoy} encendidas hoy en KELO` : '';
  return { id: m.id, meta: m.meta, progreso, completa: progreso >= m.meta,
    texto: `🎯 Misión de hoy: ${m.texto(m.meta)} · ${progreso}/${m.meta}${cruz}${progreso >= m.meta ? ' ✅ ¡Cumplida!' : ''}` };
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
