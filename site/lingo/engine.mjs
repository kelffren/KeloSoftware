// KeloLingo · engine.mjs
// Motor de juego COMPLETO de KeloLingo v3 (ruta destino en el repo: site/lingo/engine.mjs).
// Puro, sin DOM: XP, gemas KELO, corazones con regeneración, racha, misiones diarias,
// liga semanal, cofres por unidad y repaso con repetición espaciada de errores.
//
// Compatibilidad: migra el progreso de 'kelo-lingo-v2' (la versión anterior de
// site/lingo) y de 'kelo-lingo-v1' sin borrar XP, corazones ni racha del alumno.
// Los ids de retos antiguos no existen en el currículo nuevo, así que se conserva
// su conteo como legado y el XP/racha íntegros; nadie pierde lo ganado.

export const STORAGE_KEY = 'kelolingo-v3';
const KEY_V2 = 'kelo-lingo-v2';
const KEY_V1 = 'kelo-lingo-v1';

export const MAX_HEARTS = 5;
export const HEART_REGEN_MINUTES = 30;      // 1 corazón cada 30 minutos
export const XP_PER_EXERCISE = 10;          // primera vez
export const XP_REPEAT = 2;                 // repetición de algo ya dominado
export const GEMS_PER_LESSON = 5;
export const GEMS_PER_CHEST = 15;
export const GEMS_TO_REFILL = 10;
export const REVIEW_INTERVALS_DAYS = [1, 3, 7, 16, 35]; // escalera de repaso espaciado

const dayKey = (d = new Date()) => [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-');
/** Normaliza una clave de día vieja sin ceros ('2026-12-9') al formato v3 ('2026-12-09'). */
function normalizeDayKey(key) {
  const m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(String(key || ''));
  return m ? `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}` : null;
}
/** Clave de semana ISO simple: año + número de semana. */
export function weekKey(d = new Date()) {
  const date = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const dayNum = (date.getUTCDay() + 6) % 7;
  date.setUTCDate(date.getUTCDate() - dayNum + 3);
  const firstThursday = new Date(Date.UTC(date.getUTCFullYear(), 0, 4));
  const week = 1 + Math.round(((date - firstThursday) / 86400000 - 3 + ((firstThursday.getUTCDay() + 6) % 7)) / 7);
  return `${date.getUTCFullYear()}-W${String(week).padStart(2, '0')}`;
}

export function freshState(now = new Date()) {
  return {
    v: 3, xp: 0, gems: 20, hearts: MAX_HEARTS, heartsAt: now.getTime(),
    streak: 0, lastDay: null, xpToday: 0, xpDay: null, profile: null,
    xpByWeek: {}, lessonsDone: {}, exerciseDone: {}, perfectLessons: 0,
    errors: {}, chests: {}, missions: null, legacyCompleted: 0, muted: false,
    lessonTimes: {}, lessonChestDay: {}, // presión 2026-12-17: tiempos por lección (promedio futuro) y cofre diario
  };
}

function sanitize(s, now) {
  const base = freshState(now);
  const out = { ...base, ...(s && typeof s === 'object' ? s : {}) };
  out.xp = Number.isFinite(out.xp) ? Math.max(0, Math.floor(out.xp)) : 0;
  out.gems = Number.isFinite(out.gems) ? Math.max(0, Math.floor(out.gems)) : 20;
  out.hearts = Number.isInteger(out.hearts) ? Math.max(0, Math.min(MAX_HEARTS, out.hearts)) : MAX_HEARTS;
  out.heartsAt = Number.isFinite(out.heartsAt) ? out.heartsAt : now.getTime();
  out.lessonsDone = out.lessonsDone && typeof out.lessonsDone === 'object' ? out.lessonsDone : {};
  out.exerciseDone = out.exerciseDone && typeof out.exerciseDone === 'object' ? out.exerciseDone : {};
  out.errors = out.errors && typeof out.errors === 'object' ? out.errors : {};
  out.xpByWeek = out.xpByWeek && typeof out.xpByWeek === 'object' ? out.xpByWeek : {};
  out.chests = out.chests && typeof out.chests === 'object' ? out.chests : {};
  out.lessonTimes = out.lessonTimes && typeof out.lessonTimes === 'object' ? out.lessonTimes : {};
  out.lessonChestDay = out.lessonChestDay && typeof out.lessonChestDay === 'object' ? out.lessonChestDay : {};
  if (![5, 10, 20, 30].includes(out.goalCount)) delete out.goalCount;
  if (!Number.isSafeInteger(out.correctToday) || out.correctToday < 0) out.correctToday = 0;
  refreshDay(out, now);
  const p = out.profile;
  out.profile = p && typeof p === 'object' && p.done === true && GOAL_OPTIONS.some(g => g.xp === p.goalXp)
    ? { done: true, goalMin: p.goalMin, goalXp: p.goalXp, placedUnits: Number.isInteger(p.placedUnits) ? Math.max(0, Math.min(MAX_PLACEMENT_SKIP, p.placedUnits)) : 0, at: typeof p.at === 'string' ? p.at : null }
    : null;
  return out;
}

/** Carga el estado: v3 → migra v2 → migra v1 → estado nuevo. Nunca lanza. */
export function loadState(storage, now = new Date()) {
  try {
    const raw = JSON.parse(storage.getItem(STORAGE_KEY) || 'null');
    if (raw && raw.v === 3) return regenHearts(sanitize(raw, now), now);
  } catch {}
  try {
    const old = JSON.parse(storage.getItem(KEY_V2) || 'null');
    if (old && old.v === 2) {
      const s = freshState(now);
      s.xp = Number.isFinite(old.points) ? Math.max(0, old.points) : 0;
      if (Number.isInteger(old.hearts)) s.hearts = Math.max(0, Math.min(MAX_HEARTS, old.hearts));
      if (Number.isInteger(old.streak)) s.streak = old.streak;
      if (typeof old.lastDay === 'string') s.lastDay = normalizeDayKey(old.lastDay);
      s.legacyCompleted = old.completed && typeof old.completed === 'object' ? Object.keys(old.completed).length : 0;
      s.muted = old.muted === true;
      return regenHearts(sanitize(s, now), now);
    }
  } catch {}
  try {
    const old = JSON.parse(storage.getItem(KEY_V1) || 'null');
    if (old && Array.isArray(old.done)) {
      const s = freshState(now);
      s.xp = Number.isFinite(old.xp) ? Math.max(0, old.xp) : 0;
      if (Number.isInteger(old.hearts)) s.hearts = Math.max(0, Math.min(MAX_HEARTS, old.hearts));
      if (Number.isInteger(old.streak)) s.streak = old.streak;
      if (typeof old.lastDay === 'string') s.lastDay = normalizeDayKey(old.lastDay);
      s.legacyCompleted = old.done.length;
      return regenHearts(sanitize(s, now), now);
    }
  } catch {}
  return freshState(now);
}

export function saveState(storage, state) {
  try { storage.setItem(STORAGE_KEY, JSON.stringify(state)); return true; } catch { return false; }
}

/** Regeneración de corazones: +1 cada 30 min, hasta el máximo. Devuelve el estado. */
export function regenHearts(state, now = new Date()) {
  if (state.hearts >= MAX_HEARTS) { state.heartsAt = now.getTime(); return state; }
  const elapsed = now.getTime() - (state.heartsAt || now.getTime());
  const gained = Math.floor(elapsed / (HEART_REGEN_MINUTES * 60000));
  if (gained > 0) {
    state.hearts = Math.min(MAX_HEARTS, state.hearts + gained);
    state.heartsAt = state.hearts >= MAX_HEARTS ? now.getTime() : (state.heartsAt || now.getTime()) + gained * HEART_REGEN_MINUTES * 60000;
  }
  return state;
}

/** Minutos para el próximo corazón (0 si están llenos). */
export function minutesToNextHeart(state, now = new Date()) {
  if (state.hearts >= MAX_HEARTS) return 0;
  const cycle = HEART_REGEN_MINUTES * 60000;
  const elapsed = now.getTime() - (state.heartsAt || now.getTime());
  return Math.ceil((cycle - (elapsed % cycle)) / 60000);
}

/** Fechas locales de calendario, incluso en noches de cambio de hora. */
function reviewDate(now, level) {
  const date = new Date(now);
  date.setDate(date.getDate() + REVIEW_INTERVALS_DAYS[level]);
  return dayKey(date);
}

/** Abrir la app reinicia los contadores, pero nunca concede racha. */
export function refreshDay(state, now = new Date()) {
  if (state.xpDay === dayKey(now)) return;
  state.xpDay = dayKey(now);
  state.xpToday = 0;
  state.correctToday = 0;
}

function markDay(state, now) {
  const t = dayKey(now);
  refreshDay(state, now);
  if (state.lastDay === t) return;
  const y = new Date(now); y.setDate(y.getDate() - 1);
  state.streak = state.lastDay === dayKey(y) ? state.streak + 1 : 1;
  state.lastDay = t;
}

function addXp(state, amount, now) {
  markDay(state, now);
  state.correctToday = (state.correctToday || 0) + 1;
  state.xp += amount; state.xpToday += amount;
  const wk = weekKey(now);
  state.xpByWeek[wk] = (state.xpByWeek[wk] || 0) + amount;
  bumpMission(state, 'xp', amount, now);
}

/**
 * Registra la respuesta a un ejercicio. Devuelve { ok, xpGained, gemsGained, heartLost, review }.
 * - Acierto nuevo: +10 XP. Acierto repetido: +2 XP.
 * - Fallo (fuera de práctica): −1 corazón y el ejercicio entra en repaso espaciado.
 * - Acierto en repaso: el error sube de nivel en la escalera 1→3→7→16→35 días;
 *   al superar el último nivel, sale del repaso (dominado).
 */
export function recordAnswer(state, exercise, correct, { practice = false, heartLoss = null, now = new Date() } = {}) {
  regenHearts(state, now);
  const out = { ok: correct, xpGained: 0, gemsGained: 0, heartLost: false, review: false };
  const err = state.errors[exercise.id];
  if (correct) {
    const first = !state.exerciseDone[exercise.id];
    const gain = practice ? XP_REPEAT : (first ? XP_PER_EXERCISE : XP_REPEAT);
    addXp(state, gain, now); out.xpGained = gain;
    state.exerciseDone[exercise.id] = true;
    bumpMission(state, 'correct', 1, now);
    if (err && err.due <= dayKey(now)) {
      out.review = true;
      bumpMission(state, 'review', 1, now);
      const level = (err.level || 0) + 1;
      if (level >= REVIEW_INTERVALS_DAYS.length) delete state.errors[exercise.id];
      else state.errors[exercise.id] = { ...err, level, due: reviewDate(now, level) };
    }
  } else {
    if ((heartLoss ?? !practice) && state.hearts > 0) { state.hearts -= 1; state.heartsAt = now.getTime(); out.heartLost = true; }
    state.errors[exercise.id] = { fails: (err?.fails || 0) + 1, level: 0, due: reviewDate(now, 0), lessonId: exercise.lessonId || err?.lessonId || null };
  }
  return out;
}

/** Al terminar una lección: gemas, misión, práctica restaura 1 corazón, cofre si la unidad queda completa. */
export function completeLesson(state, lesson, { perfect = false, practice = false, unitComplete = false, chest = null, elapsedSecs = null, now = new Date() } = {}) {
  const first = !state.lessonsDone[lesson.id];
  if (first) state.lessonsDone[lesson.id] = { at: now.toISOString(), perfect };
  // Cofre de lección (presión 2026-12-17): entero dentro del objetivo, mitad
  // si te pasas. Una vez al día por lección; sin cofre, las gemas de siempre.
  let gemsGained = 0, chestClaimed = false;
  state.lessonTimes = state.lessonTimes && typeof state.lessonTimes === 'object' ? state.lessonTimes : {};
  state.lessonChestDay = state.lessonChestDay && typeof state.lessonChestDay === 'object' ? state.lessonChestDay : {};
  if (Number.isFinite(elapsedSecs) && elapsedSecs > 0) {
    const arr = Array.isArray(state.lessonTimes[lesson.id]) ? state.lessonTimes[lesson.id] : [];
    arr.push(Math.round(elapsedSecs));
    state.lessonTimes[lesson.id] = arr.slice(-20); // alimenta el promedio futuro
  }
  if (chest && state.lessonChestDay[lesson.id] !== dayKey(now)) {
    state.lessonChestDay[lesson.id] = dayKey(now);
    gemsGained = chest.earned; chestClaimed = true;
  } else if (first && !chest) gemsGained = GEMS_PER_LESSON;
  state.gems += gemsGained;
  if (perfect && !practice) state.perfectLessons += 1;
  if (practice && state.hearts < MAX_HEARTS) { state.hearts += 1; state.heartsAt = now.getTime(); }
  bumpMission(state, 'lesson', 1, now);
  if (perfect) bumpMission(state, 'perfect', 1, now);
  return { firstTime: first, gemsGained, unitComplete, chestClaimed };
}

/** Reclama el cofre de una unidad completada: +15 gemas, una sola vez por unidad. */
export function claimChest(state, unitId) {
  if (state.chests[unitId]) return { error: 'claimed' };
  state.chests[unitId] = true; state.gems += GEMS_PER_CHEST;
  return { ok: true, gemsGained: GEMS_PER_CHEST };
}

/** Recarga de corazones con gemas KELO (sin dinero real, sin pagos). */
export function refillHearts(state, now = new Date()) {
  if (state.hearts >= MAX_HEARTS) return { error: 'full' };
  if (state.gems < GEMS_TO_REFILL) return { error: 'gems' };
  state.gems -= GEMS_TO_REFILL; state.hearts = MAX_HEARTS; state.heartsAt = now.getTime();
  return { ok: true };
}

// ---------------------------------------------------------------------------
// Misiones diarias (generadas, originales KELO; rotan por fecha, deterministas)
// ---------------------------------------------------------------------------

const MISSION_POOL = [
  { kind: 'xp', target: 30, title: 'Gana 30 XP hoy', reward: 5 },
  { kind: 'xp', target: 60, title: 'Gana 60 XP hoy', reward: 10 },
  { kind: 'lesson', target: 1, title: 'Completa 1 lección', reward: 5 },
  { kind: 'lesson', target: 2, title: 'Completa 2 lecciones', reward: 10 },
  { kind: 'correct', target: 10, title: 'Acierta 10 ejercicios', reward: 5 },
  { kind: 'correct', target: 20, title: 'Acierta 20 ejercicios', reward: 10 },
  { kind: 'perfect', target: 1, title: 'Termina una lección sin fallos', reward: 10 },
  { kind: 'review', target: 5, title: 'Repasa 5 errores en Repaso', reward: 10 },
];

function seedFrom(text) { let h = 0; for (let i = 0; i < text.length; i++) h = (Math.imul(h, 31) + text.charCodeAt(i)) >>> 0; return h; }

/** Misiones del día: 3, elegidas por la fecha. Se crean una vez y se guardan. */
export function dailyMissions(state, now = new Date()) {
  const today = dayKey(now);
  if (state.missions && state.missions.date === today) return state.missions.items;
  const seed = seedFrom(today);
  const picks = [];
  for (let i = 0; i < 3; i++) picks.push(MISSION_POOL[(seed + i * 3) % MISSION_POOL.length]);
  const items = [...new Map(picks.map(m => [m.kind + m.target, m])).values()].slice(0, 3)
    .map((m, i) => ({ id: `${today}-m${i}`, ...m, progress: 0, done: false, claimed: false }));
  state.missions = { date: today, items };
  return items;
}

function bumpMission(state, kind, amount, now) {
  const items = dailyMissions(state, now);
  for (const m of items) if (m.kind === kind && !m.done) { m.progress = Math.min(m.target, m.progress + amount); if (m.progress >= m.target) m.done = true; }
}

/** Reclama la recompensa de una misión cumplida. */
export function claimMission(state, missionId, now = new Date()) {
  const m = dailyMissions(state, now).find(x => x.id === missionId);
  if (!m) return { error: 'missing' };
  if (!m.done) return { error: 'pending' };
  if (m.claimed) return { error: 'claimed' };
  m.claimed = true; state.gems += m.reward;
  return { ok: true, gemsGained: m.reward };
}

// ---------------------------------------------------------------------------
// Liga semanal (local): compañeros KELO generados, con XP determinista por semana
// ---------------------------------------------------------------------------

export const LEAGUES = ['Liga Bronx', 'Liga Harlem', 'Liga Queens', 'Liga Brooklyn', 'Liga Manhattan'];
export const LEAGUE_RIVALS = ['Ashley de Harlem', 'Bryan del Bronx', 'Carmen de Queens', 'Derek de Brooklyn', 'Elena de Washington Heights', 'Frank de Yonkers', 'Gisela del Bronx', 'Héctor de Brooklyn', 'Iris de Queens', 'José de Manhattan'];

/** Tabla de una semana concreta: tú + 9 compañeros generados (declarado en pantalla). */
export function leagueTableFor(state, wk, dayIdx = 6) {
  const seed = seedFrom(wk);
  const rivals = LEAGUE_RIVALS.slice(0, 9).map((name, i) => {
    const base = 40 + (((seed >>> (i % 16)) + i * 37) % 160);
    return { name, xp: Math.max(0, Math.round(base * (0.35 + dayIdx * 0.13))), me: false, practice: true, streak: 1 + ((seed >>> (i % 12)) + i * 3) % 21 };
  });
  const mine = { name: 'Tú', xp: Math.max(0, Number(state.xpByWeek[wk]) || 0), me: true, streak: state.streak || 0 };
  const rows = [...rivals, mine].sort((a, b) => b.xp - a.xp).map((r, i) => ({ ...r, rank: i + 1 }));
  const myRank = rows.find(r => r.me).rank;
  const level = Number.isInteger(state.leagueLevel) ? Math.max(0, Math.min(LEAGUES.length - 1, state.leagueLevel))
    : Math.min(LEAGUES.length - 1, Math.floor((state.xp || 0) / 500));
  return { league: LEAGUES[level], level, week: wk, rows, myRank, promotion: myRank <= 3, relegation: myRank >= 9 };
}

/** Tabla semanal en curso: el XP de los compañeros crece con el día de la semana. */
export function leagueTable(state, now = new Date()) {
  return leagueTableFor(state, weekKey(now), (now.getDay() + 6) % 7);
}

/** Cierre de semana REAL: al cambiar de semana, el puesto final de la anterior
 *  asciende (top 3, +20 gemas), desciende (2 últimos) o mantiene la liga, y queda
 *  guardado para celebrarlo. Sin XP esa semana no hay descenso (no castiga ausencias). */
export function settleLeague(state, now = new Date()) {
  const wk = weekKey(now);
  if (!state.leagueWeek) { state.leagueWeek = wk; return null; }
  if (state.leagueWeek === wk) return null;
  const prev = leagueTableFor(state, state.leagueWeek, 6);
  const played = (state.xpByWeek[state.leagueWeek] || 0) > 0;
  let outcome = 'stay';
  if (played && prev.promotion && prev.level < LEAGUES.length - 1) outcome = 'promoted';
  else if (played && prev.relegation && prev.level > 0) outcome = 'relegated';
  state.leagueLevel = prev.level + (outcome === 'promoted' ? 1 : outcome === 'relegated' ? -1 : 0);
  if (outcome === 'promoted') state.gems += 20;
  state.leagueResult = { week: state.leagueWeek, rank: prev.myRank, outcome,
                         league: LEAGUES[state.leagueLevel], gems: outcome === 'promoted' ? 20 : 0, seen: false };
  state.leagueWeek = wk;
  return state.leagueResult;
}

// ---------------------------------------------------------------------------
// Repaso espaciado y camino
// ---------------------------------------------------------------------------

/** Ejercicios vencidos hoy para repasar (ids), ordenados por más fallados. */
export function dueReviews(state, now = new Date()) {
  const today = dayKey(now);
  return Object.entries(state.errors)
    .filter(([, e]) => e.due <= today)
    .sort((a, b) => (b[1].fails || 0) - (a[1].fails || 0))
    .map(([id]) => id);
}

/** Estado de una lección en el camino: done | current | locked. */
export function lessonStates(course, state) {
  const flat = course.units.flatMap(u => u.lessons.map(l => ({ lesson: l, unit: u })));
  const firstOpen = flat.findIndex(({ lesson }) => !state.lessonsDone[lesson.id]);
  return flat.map(({ lesson, unit }, i) => ({
    lesson, unit,
    state: state.lessonsDone[lesson.id] ? 'done' : (i === firstOpen || firstOpen === -1 ? 'current' : (i < firstOpen ? 'done' : 'locked')),
    isCurrent: i === firstOpen,
  }));
}

export function unitComplete(course, unit, state) {
  return unit.lessons.every(l => state.lessonsDone[l.id]);
}

export const canStartLesson = state => state.hearts > 0;

/** ¿Curso entero terminado? (todas las lecciones de todas las unidades). */
export function courseComplete(course, state) {
  return course.units.every(u => unitComplete(course, u, state));
}
/** Resumen total para la ceremonia de fin de curso. */
export function courseSummary(course, state) {
  const total = course.units.reduce((n, u) => n + u.lessons.length, 0);
  const done = course.units.reduce((n, u) => n + u.lessons.filter(l => state.lessonsDone[l.id]).length, 0);
  return { total, done, xp: state.xp, gems: state.gems, streak: state.streak,
           perfect: state.perfectLessons || 0, complete: done >= total };
}

/** Resultado de cerrar una sesión: una lección solo cuenta como completada si se terminó la cola.
 *  Si la sesión se cortó por quedarse sin corazones, NO se completa (ni racha, ni gemas, ni desbloqueo). */
export function sessionOutcome({ outOfHearts = false, errors = 0 } = {}) {
  return { complete: !outOfHearts, perfect: !outOfHearts && errors === 0 };
}
// ---------------------------------------------------------------------------
// Onboarding / meta diaria / exportar-importar progreso
// ---------------------------------------------------------------------------
export const GOAL_OPTIONS = [
  { min: 5, count: 5, xp: 20, label: 'Tranquilo' },
  { min: 10, count: 10, xp: 50, label: 'Constante' },
  { min: 15, count: 20, xp: 80, label: 'En serio' },
  { min: 20, count: 30, xp: 120, label: 'Intenso' },
];
export const DEFAULT_GOAL_XP = 50;
export const MAX_PLACEMENT_SKIP = 3;

/** Meta diaria de XP del alumno (la elegida en la bienvenida o 50 por defecto). */
export const dailyGoalXp = state => state?.profile?.goalXp || DEFAULT_GOAL_XP;

/** La bienvenida solo sale en la primera visita: sin perfil guardado, sin XP y sin lecciones. */
export const needsOnboarding = state => !state.profile?.done && !state.xp && !Object.keys(state.lessonsDone || {}).length;

/** Guarda la meta y, si hubo prueba de nivel, marca como hechas las primeras unidades (sin gemas ni cofres regalados). */
export function completeOnboarding(state, { goalMin = 10, skipUnits = 0, course = null, now = new Date() } = {}) {
  const goal = GOAL_OPTIONS.find(g => g.min === Number(goalMin)) || GOAL_OPTIONS[1];
  let skipped = 0;
  if (course && skipUnits > 0) {
    for (const unit of course.units.slice(0, Math.min(skipUnits, MAX_PLACEMENT_SKIP))) {
      for (const l of unit.lessons) if (!state.lessonsDone[l.id]) state.lessonsDone[l.id] = { at: now.toISOString(), perfect: false, placed: true };
      state.chests[unit.id] = true; // cofre ya "reclamado": saltar unidades no regala gemas
      skipped++;
    }
  }
  state.profile = { done: true, goalMin: goal.min, goalXp: goal.xp, placedUnits: skipped, at: now.toISOString() };
  return state.profile;
}

export const IMPORT_MAX_BYTES = 1024 * 1024;

/** Texto JSON descargable con todo el progreso. */
export function exportProgress(state, now = new Date()) {
  return JSON.stringify({ app: 'kelolingo', format: 1, exportedAt: now.toISOString(), state }, null, 1);
}

/** Valida un archivo importado. Devuelve { ok, state } o { error: 'size'|'json'|'format' }. Nunca lanza. */
export function parseImport(text, now = new Date()) {
  if (typeof text !== 'string' || text.length > IMPORT_MAX_BYTES) return { error: 'size' };
  let data; try { data = JSON.parse(text); } catch { return { error: 'json' }; }
  const raw = data && data.app === 'kelolingo' ? data.state : data;
  if (!raw || typeof raw !== 'object' || raw.v !== 3) return { error: 'format' };
  return { ok: true, state: regenHearts(sanitize(raw, now), now) };
}

/** Hitos de respaldo: cada unidad (4 lecciones) toca recordar descargar el progreso.
 *  La sincronización con cuenta/login queda fuera del bucle (decisión del fundador). */
export const BACKUP_MILESTONES = [4, 8, 12, 16, 20, 24];
export function backupDue(state) {
  const done = Object.keys(state.lessonsDone || {}).length;
  const hit = [...BACKUP_MILESTONES].reverse().find(m => done >= m) || 0;
  if (!hit) return null;
  if ((state.backupMilestone || 0) >= hit || (state.backupSnoozed || 0) >= hit) return null;
  return { milestone: hit, done, lastBackupAt: state.lastBackupAt || null };
}
export function markBackup(state, now = new Date()) {
  state.backupMilestone = Object.keys(state.lessonsDone || {}).length;
  state.lastBackupAt = now.toISOString();
  return state;
}
export function snoozeBackup(state) {
  state.backupSnoozed = Object.keys(state.lessonsDone || {}).length;
  return state;
}

/** Estado de la racha hoy: hecha, en riesgo (ayer sí, hoy no) o rota. Hora local del teléfono. */
export function streakStatus(state, now = new Date()) {
  const today = dayKey(now);
  const y = new Date(now); y.setDate(y.getDate() - 1);
  const yesterday = dayKey(y);
  const doneToday = state.lastDay === today;
  return { streak: state.streak || 0, doneToday,
           atRisk: !doneToday && state.lastDay === yesterday && (state.streak || 0) > 0,
           broken: !doneToday && !!state.lastDay && state.lastDay !== yesterday };
}

export { dayKey };

/** Los perfiles anteriores conservan su meta XP hasta que elijan una por aciertos. */
export function goalProgress(state) {
  return state.goalCount
    ? { value: state.correctToday || 0, target: state.goalCount, unit: 'aciertos' }
    : { value: state.xpToday || 0, target: dailyGoalXp(state), unit: 'XP' };
}

/** Abono idempotente, compartido entre respuestas y cierre de lección. */
export function collectRewards(state, now = new Date()) {
  return dailyMissions(state, now).filter(m => m.done && !m.claimed)
    .reduce((sum, m) => sum + (claimMission(state, m.id, now).gemsGained || 0), 0);
}

/** Guarda solo referencias al contenido, sin texto introducido por el alumno.
 * El progreso y los premios se escriben juntos en el mismo estado local. */
export function checkpoint(state, session) {
  if (!session.lessonId || session.practice) return;
  const { lessonId, queue, index, xp, combo, correctFirst, missionGems = 0 } = session;
  state.resume = { lessonId, queue: [...queue], index: index + 1, xp, combo, correctFirst,
    missionGems, failed: [...(session.failedIds || [])] };
}

/** Descarta puntos de retorno incompatibles con la versión del curso. */
export function resumeLesson(state, lesson) {
  const r = state.resume;
  if (!r || r.lessonId !== lesson.id || state.lessonsDone[lesson.id]) return null;
  const ids = new Map(lesson.exercises.map(e => [e.id, e]));
  if (!Array.isArray(r.queue) || !Array.isArray(r.failed) ||
      ![r.index, r.xp, r.combo, r.correctFirst, r.missionGems].every(n => Number.isSafeInteger(n) && n >= 0) ||
      r.index > r.queue.length || r.index < 1 || r.queue.length > ids.size + r.index ||
      lesson.exercises.some((e, i) => r.queue[i] !== e.id) ||
      ![...r.queue, ...r.failed].every(id => ids.has(id))) return null;
  return { queue: [...r.queue], index: r.index, attempts: r.index, xp: r.xp, combo: r.combo,
    correctFirst: r.correctFirst, missionGems: r.missionGems, failedIds: new Set(r.failed),
    errors: r.failed.map(id => ids.get(id)) };
}

/** Bloques de cinco tarjetas sin saltar el último bloque incompleto. */
export function memoryBlock(state, length) {
  const start = state.memoryOffset;
  const offset = Number.isInteger(start) && start >= 0 && start < length && start % 5 === 0 ? start : 0;
  return { offset, count: Math.min(5, length - offset) };
}
