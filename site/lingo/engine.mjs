// KeloLingo engine: pure rules, no DOM. Port of sanidhyy/duolingo-clone (MIT) server actions and queries
// (actions/challenge-progress.ts, actions/user-progress.ts, db/queries.ts, constants.ts) to local, per-browser state.
export const MAX_HEARTS = 5;
export const POINTS_TO_REFILL = 10;
export const POINTS_PER_CHALLENGE = 10;
export const QUESTS = [20, 50, 100, 250, 500, 1000].map(value => ({ title: `Gana ${value} XP`, value }));
export const STORAGE_KEY = 'kelo-lingo-v2';
const LEGACY_KEY = 'kelo-lingo-v1';
const TYPES = new Set(['SELECT', 'ASSIST']);

/** Validate a course list; throws with a readable message. Returns the list. */
export function validateCourses(courses) {
  if (!Array.isArray(courses) || !courses.length) throw new Error('No hay cursos');
  const ids = new Set();
  const need = (ok, msg) => { if (!ok) throw new Error(msg); };
  for (const c of courses) {
    need(c && typeof c.id === 'string' && c.title && Array.isArray(c.units) && c.units.length, 'Curso inválido: ' + (c?.title || c?.id));
    for (const u of c.units) {
      need(u.id && u.title && Array.isArray(u.lessons) && u.lessons.length, `Unidad inválida en ${c.title}`);
      for (const l of u.lessons) {
        need(l.id && l.title && Array.isArray(l.challenges) && l.challenges.length, `Lección inválida en ${u.title}`);
        for (const ch of l.challenges) {
          need(ch.id && TYPES.has(ch.type) && ch.question && Array.isArray(ch.options) && ch.options.length >= 2, `Reto inválido en ${l.title}`);
          need(ch.options.filter(o => o.correct).length === 1, `El reto «${ch.question}» necesita exactamente una respuesta correcta`);
          need(!ids.has(ch.id), 'Id de reto repetido: ' + ch.id); ids.add(ch.id);
        }
      }
    }
  }
  return courses;
}

export function freshState() {
  return { v: 2, activeCourse: null, hearts: MAX_HEARTS, points: 0, completed: {}, pro: false, streak: 0, lastDay: null, custom: [] };
}
/** Load state; migrates the first KeloLingo version (kelo-lingo-v1: done[], xp, hearts, streak). */
export function loadState(storage, legacyChallengeIds = []) {
  const s = freshState();
  try {
    const raw = JSON.parse(storage.getItem(STORAGE_KEY) || 'null');
    if (raw && raw.v === 2) return sanitize({ ...s, ...raw });
  } catch {}
  try {
    const old = JSON.parse(storage.getItem(LEGACY_KEY) || 'null');
    if (old && Array.isArray(old.done)) {
      for (const i of old.done) if (legacyChallengeIds[i]) s.completed[legacyChallengeIds[i]] = true;
      s.points = Number.isFinite(old.xp) ? Math.max(0, old.xp) : 0;
      if (Number.isInteger(old.hearts)) s.hearts = old.hearts;
      if (Number.isInteger(old.streak)) s.streak = old.streak;
      if (typeof old.lastDay === 'string') s.lastDay = old.lastDay;
      if (old.done.length) s.activeCourse = 'phonetics';
    }
  } catch {}
  return sanitize(s);
}
function sanitize(s) {
  s.hearts = Number.isInteger(s.hearts) ? Math.max(0, Math.min(MAX_HEARTS, s.hearts)) : MAX_HEARTS;
  s.points = Number.isFinite(s.points) ? Math.max(0, Math.floor(s.points)) : 0;
  s.completed = s.completed && typeof s.completed === 'object' ? s.completed : {};
  s.custom = Array.isArray(s.custom) ? s.custom : [];
  s.pro = s.pro === true;
  return s;
}
export function saveState(storage, state) { try { storage.setItem(STORAGE_KEY, JSON.stringify(state)); return true; } catch { return false; } }

export const lessonsOf = course => course.units.flatMap(u => u.lessons);
export const lessonDone = (lesson, state) => lesson.challenges.every(ch => state.completed[ch.id]);
export const lessonPercent = (lesson, state) => Math.round(100 * lesson.challenges.filter(ch => state.completed[ch.id]).length / lesson.challenges.length);

/** Path for a course: each unit's lessons with state 'done' | 'current' | 'locked' (db/queries getCourseProgress + unit.tsx). */
export function coursePath(course, state) {
  const active = lessonsOf(course).find(l => !lessonDone(l, state)) || null;
  let passedActive = false;
  const units = course.units.map(u => ({ ...u, lessons: u.lessons.map(l => {
    if (active && l.id === active.id) { passedActive = true; return { lesson: l, state: 'current', percent: lessonPercent(l, state) }; }
    return { lesson: l, state: passedActive ? 'locked' : 'done', percent: passedActive ? 0 : 100 };
  }) }));
  return { units, active, finished: !active };
}
export function findLesson(course, id) { return lessonsOf(course).find(l => l.id === id) || null; }

/** Can the learner start this lesson? Practice (already finished) is always allowed. */
export function canStart(lesson, state) {
  return lessonDone(lesson, state) || state.pro || state.hearts > 0;
}
/** Correct answer (upsertChallengeProgress). Returns { ok, practice } or { error: 'hearts' }. Mutates state. */
export function answerCorrect(state, challenge, today) {
  const practice = !!state.completed[challenge.id];
  if (!practice && state.hearts === 0 && !state.pro) return { error: 'hearts' };
  if (practice) state.hearts = Math.min(state.hearts + 1, MAX_HEARTS);
  state.completed[challenge.id] = true;
  state.points += POINTS_PER_CHALLENGE;
  markDay(state, today);
  return { ok: true, practice };
}
/** Wrong answer (reduceHearts). Practice and Pro never lose hearts. */
export function answerWrong(state, challenge) {
  if (state.completed[challenge.id]) return { error: 'practice' };
  if (state.pro) return { error: 'pro' };
  if (state.hearts === 0) return { error: 'hearts' };
  state.hearts -= 1;
  return { ok: true };
}
/** Shop: refill hearts with points (refillHearts). */
export function refillHearts(state) {
  if (state.hearts === MAX_HEARTS) return { error: 'full' };
  if (state.points < POINTS_TO_REFILL) return { error: 'points' };
  state.hearts = MAX_HEARTS; state.points -= POINTS_TO_REFILL;
  return { ok: true };
}
/** Daily streak (KeloLingo addition, kept from v1). */
export function markDay(state, today = new Date()) {
  const key = d => [d.getFullYear(), d.getMonth() + 1, d.getDate()].join('-');
  const t = key(today); if (state.lastDay === t) return;
  const y = new Date(today); y.setDate(y.getDate() - 1);
  state.streak = state.lastDay === key(y) ? state.streak + 1 : 1; state.lastDay = t;
}
export const questProgress = state => QUESTS.map(q => ({ ...q, current: state.points, done: state.points >= q.value }));
/** Leaderboard: only real entries. Locally that is just this browser's learner. */
export function leaderboard(state, { name = 'Tú', others = [] } = {}) {
  return [{ name, xp: state.points, me: true }, ...others.filter(o => o && o.name && Number.isFinite(o.xp))]
    .sort((a, b) => b.xp - a.xp).slice(0, 10).map((r, i) => ({ ...r, rank: i + 1 }));
}
/** Shuffle-free option order with keyboard shortcuts 1..n. */
export const shortcutFor = i => String(i + 1);
