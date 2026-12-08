// KELO Adaptive Learning Engine (phase 3). Pure, local-first: everything is derived from the learner's REAL
// answers recorded by runner.summary() and kept in the device (Academy guest store, field learn.memory).
//
// What it does
//  1. Memory per exercise (SM-2 «lite», the free algorithm behind Anki/SuperMemo 2): each answer becomes a
//     quality 1–5 from real signals (right on first try, hint used, retry, wrong). Quality moves the ease
//     factor and the next review date (1 day → 3 days → interval × ease, max 60 days). Errors reset it.
//  2. Session plan: replaying a lesson skips exercises already answered perfectly and not yet due, so the
//     learner trains what is weak (never fewer than MIN_SESSION exercises; original scene order kept).
//     Weak items (2+ lapses or last answer wrong) start with their hint open (guided training).
//  3. Smart review: a synthetic lesson with today's due exercises from every lesson (oldest first).
//  4. Weak spots: exercise types with the highest error rate (e.g. «Dictado») for the learner's dashboard.
import { getExercise } from './registry.js';
import { LESSON_SCHEMA } from './schema.js';

export const DAY = 86400000;
export const MIN_SESSION = 5;
export const MAX_INTERVAL_DAYS = 60;
export const REVIEW_ID = 'repaso-inteligente';

/** Quality 1–5 of one played exercise (runner summary item). */
export function quality(item) {
  if (!item.correct) return 1;
  if (!item.firstTry) return 3;
  if (item.hints > 0) return 4;
  return 5;
}

/** SM-2 update of one memory record. Returns a NEW record. */
export function updateItem(old, item, now = Date.now()) {
  const q = quality(item);
  let ease = old?.ease ?? 2.5, reps = old?.reps ?? 0, interval = old?.interval ?? 0, lapses = old?.lapses ?? 0;
  if (q < 3) { reps = 0; interval = 1; lapses++; }
  else {
    reps++;
    interval = reps === 1 ? 1 : reps === 2 ? 3 : Math.round(interval * ease);
    ease = Math.max(1.3, ease + 0.1 - (5 - q) * (0.08 + (5 - q) * 0.02));
  }
  interval = Math.min(MAX_INTERVAL_DAYS, Math.max(1, interval));
  const seen = (old?.seen || 0) + 1;
  return {
    type: item.type, ease: Math.round(ease * 100) / 100, reps, interval, lapses, seen,
    errors: (old?.errors || 0) + (item.firstTry ? 0 : 1),
    avgMs: Math.round(old?.avgMs ? old.avgMs * 0.7 + item.ms * 0.3 : item.ms),
    lastQ: q, lastAt: now, due: now + interval * DAY,
  };
}

/** Memory key: "lessonId/exerciseId". Review exercises carry `from` with the original key. */
const keyOf = (lesson, ex) => ex.from || lesson.id + '/' + ex.id;

/** Applies a whole lesson result to the memory map. Returns a NEW map. */
export function updateMemory(memory = {}, lesson, summary, now = Date.now()) {
  const next = { ...memory };
  const byId = new Map(lesson.exercises.map(ex => [ex.id, ex]));
  for (const item of summary.items) {
    const ex = byId.get(item.id);
    if (!ex || item.attempts === 0) continue; // not reached (e.g. ran out of hearts): nothing to learn from
    const k = keyOf(lesson, ex);
    next[k] = updateItem(memory[k], item, now);
  }
  return next;
}

/** Learner level for one lesson from the memory: nuevo / aprendiendo / seguro. */
export function skillOf(memory = {}, lesson) {
  const recs = lesson.exercises.map(ex => memory[lesson.id + '/' + ex.id]).filter(Boolean);
  if (!recs.length) return { level: 'nuevo', accuracy: 0, seen: 0 };
  const accuracy = recs.filter(r => r.lastQ >= 4).length / lesson.exercises.length;
  return { level: accuracy >= 0.8 ? 'seguro' : 'aprendiendo', accuracy, seen: recs.length };
}

/**
 * Adaptive session for a lesson. First time: the full lesson in authoring order. Later: drops exercises
 * answered perfectly (quality 5) that are not due and are not harder than the learner's level; marks weak
 * ones with assist=true. Returns a lesson copy plus `adaptive: {skipped, assisted, level}`.
 */
export function planLesson(lesson, memory = {}, now = Date.now()) {
  const skill = skillOf(memory, lesson);
  if (skill.level === 'nuevo') return { ...lesson, adaptive: { skipped: 0, assisted: 0, level: skill.level } };
  const strongTo = skill.level === 'seguro' ? 3 : 2; // difficulty (1–3, default 2) a level can skip
  const rec = ex => memory[lesson.id + '/' + ex.id];
  const keep = lesson.exercises.filter(ex => { const r = rec(ex); return !r || r.due <= now || r.lastQ < 5 || (ex.difficulty ?? 2) > strongTo; });
  if (keep.length < MIN_SESSION) {
    const extra = lesson.exercises.filter(ex => !keep.includes(ex)).sort((a, b) => (rec(a)?.due ?? 0) - (rec(b)?.due ?? 0));
    keep.push(...extra.slice(0, MIN_SESSION - keep.length));
  }
  const ordered = lesson.exercises.filter(ex => keep.includes(ex)); // keep the scene order of the author
  let assisted = 0;
  const exercises = ordered.map(ex => { const r = rec(ex); if (r && (r.lapses >= 2 || r.lastQ <= 1) && ex.hint) { assisted++; return { ...ex, assist: true }; } return ex; });
  return { ...lesson, exercises, adaptive: { skipped: lesson.exercises.length - exercises.length, assisted, level: skill.level } };
}

/** Memory records due now, oldest first; most-forgotten first on ties. */
export function dueItems(memory = {}, now = Date.now()) {
  return Object.entries(memory).filter(([, r]) => r.due <= now).sort((a, b) => a[1].due - b[1].due || b[1].lapses - a[1].lapses).map(([key, r]) => ({ key, ...r }));
}

/**
 * Builds today's review as a normal lesson (so the same runner and player play it). Exercises keep their
 * own language and get `from` = original memory key. Returns null when nothing is due.
 */
export function reviewLesson(lessons, memory = {}, now = Date.now(), limit = 8) {
  const byKey = new Map(lessons.flatMap(l => l.exercises.map(ex => [l.id + '/' + ex.id, { l, ex }])));
  const picked = dueItems(memory, now).map(d => byKey.get(d.key)).filter(Boolean).slice(0, limit);
  if (!picked.length) return null;
  return {
    schema: LESSON_SCHEMA, id: REVIEW_ID, course: 'KELO Academy', section: 'Repaso inteligente', title: 'Repaso de hoy',
    goal: 'Recuperar de memoria lo que estaba a punto de olvidarse, justo a tiempo.', lang: picked[0].l.lang, minutes: Math.max(1, Math.round(picked.length * 0.6)), hearts: 5,
    exercises: picked.map(({ l, ex }) => ({ ...ex, id: (l.id + '--' + ex.id).slice(0, 80), from: l.id + '/' + ex.id, lang: ex.lang || l.lang, title: l.title })),
  };
}

/** Exercise types with the highest share of mistakes (needs 2+ answers of that type). */
export function weakSpots(memory = {}, top = 3) {
  const by = new Map();
  for (const r of Object.values(memory)) { const t = by.get(r.type) || { type: r.type, seen: 0, errors: 0 }; t.seen += r.seen; t.errors += r.errors; by.set(r.type, t); }
  return [...by.values()].filter(t => t.seen >= 2 && t.errors > 0).map(t => ({ ...t, rate: t.errors / t.seen, title: getExercise(t.type)?.title || t.type })).sort((a, b) => b.rate - a.rate).slice(0, top);
}
