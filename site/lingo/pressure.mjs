// KeloLingo · pressure.mjs — cuenta atrás con presión + contador promedio.
// Orden fundador 2026-12-17 02:17-02:22 ET (muestra aprobada muestra-presion):
// enseñar sin presión; al practicar, decisión tocando cada ~3 s de ritmo,
// reloj adaptativo que empieza despacito con margen y se aprieta al avanzar
// o si te quedas sin tocar; dorado→naranja→rojo latiendo; al acabarse,
// -1 corazón (fuera de Unidad 1 y de la primera pasada), suena la correcta
// y sigues. Contador promedio por lección: tu tiempo contra el objetivo;
// cofre entero dentro del objetivo, a la mitad si te pasas, enseñando lo
// que te hubiera tocado.
// NOTA HONESTA: aún no hay base real de tiempos de alumnos. El objetivo es
// SEMILLA derivada del nº de ejercicios; en pantalla se dice «tiempo
// objetivo», nunca «el 90% de los alumnos». Los tiempos de finalización se
// guardan en el progreso local (state.lessonTimes) para alimentar el
// percentil real cuando haya datos de la base de usuarios.

export const CHEST_GEMS = 10; // cofre de lección entero; a la mitad = 5

/** Segundos por decisión: margen generoso al principio, apretón al avanzar.
 *  index/total = posición en la lección; combo aprieta un poco; bonus suma. */
export function decisionSeconds(exercise, index = 0, total = 11, { combo = 0, bonus = 0 } = {}) {
  const frac = total > 1 ? Math.min(1, Math.max(0, index / (total - 1))) : 0;
  // Base por tipo: tocar una opción es rápido; emparejar/escribir/hablar pide más.
  const [slow, fast] = exercise?.writeCheck ? [150, 90]
    : exercise?.type === 'MATCH' ? [28, 14]
    : exercise?.type === 'ORDER' ? [20, 10]
    : exercise?.type === 'SPEAK_LONG' ? [75, 60]
    : exercise?.type === 'SPEAK' ? [22, 12]
    : exercise?.type === 'READ_LONG' ? [45, 28]
    : (exercise?.type === 'LISTEN_WRITE' || exercise?.type === 'TRANSLATE_WRITE' || exercise?.type === 'OPEN_CLOZE' || exercise?.type === 'WORD_FORM' || exercise?.type === 'TRANSFORM') ? [22, 11]
    : [12, 5]; // SELECT/ASSIST/FILL/LISTEN_SELECT/TRUE_FALSE: 12s «con calma» → 5s «¡rápido!»
  const squeeze = Math.min(2, Math.floor(combo / 3)); // racha aprieta hasta 2 s
  return Math.max(fast, Math.round(slow + (fast - slow) * frac) - squeeze) + Math.max(0, bonus);
}

export const paceLabel = secs => secs >= 10 ? '🐢 Con calma' : secs >= 7 ? '⏳ Se aprieta…' : '🔥 ¡Rápido!';

/** Velocidad del reloj según idle: tras el 35% sin tocar, acelera hasta x2. */
export function idleSpeed(idleMs, totalMs) {
  if (!totalMs) return 1;
  const f = idleMs / totalMs;
  return f < 0.35 ? 1 : Math.min(2, 1 + (f - 0.35) * 2.2);
}

/** Clase de color por fracción restante: dorado → naranja → rojo. */
export const pressureClass = frac => frac > 0.45 ? '' : frac > 0.22 ? 'is-warn' : 'is-danger';

/** Objetivo semilla de la lección (segundos) según nº de ejercicios.
 *  11 ejercicios ≈ 180 s (3:00), como el ejemplo del fundador. */
export function seedTargetSeconds(exerciseCount = 11) {
  return Math.round((35 + 13 * Math.max(1, exerciseCount)) / 5) * 5;
}

/** Percentil p (0-100) de una lista de tiempos; null si no hay datos. */
export function percentile(times, p = 90) {
  const xs = (times || []).filter(Number.isFinite).sort((a, b) => a - b);
  if (!xs.length) return null;
  const i = Math.min(xs.length - 1, Math.max(0, Math.ceil(p / 100 * xs.length) - 1));
  return xs[i];
}

/** Objetivo vigente: percentil 90 real si hay ≥5 tiempos guardados; si no, semilla. */
export function targetSeconds(lesson, savedTimes) {
  const real = (savedTimes || []).length >= 5 ? percentile(savedTimes, 90) : null;
  return real ? { secs: Math.round(real), source: 'real' } : { secs: seedTargetSeconds(lesson?.exercises?.length), source: 'semilla' };
}

/** Cofre final: dentro del objetivo entero; pasarse, la mitad enseñando el entero. */
export function chestResult(elapsedSecs, targetSecs, base = CHEST_GEMS) {
  const within = elapsedSecs <= targetSecs;
  return { within, base, earned: within ? base : Math.floor(base / 2), elapsed: Math.round(elapsedSecs), target: targetSecs };
}

/** ¿Pierde corazón? Nunca en Unidad 1 ni en la primera pasada (cero absoluto). */
export function heartAtStake({ unitId, firstPass }) {
  return unitId !== 'u1' && !firstPass;
}

export const fmtClock = s => `${Math.floor(Math.max(0, s) / 60)}:${String(Math.floor(Math.max(0, s) % 60)).padStart(2, '0')}`;
