// Saves kelo-learn results inside the SAME guest store as Academy (localStorage «kelo-academy-guest-v1»), in
// its own `learn` field, so nothing else in Academy changes shape. Pure functions + one tiny adapter.
//
// state.learn = {
//   lessons: { [lessonId]: { mastered, best, bestXp, attempts, streak, due, lastAt } },
//   memory:  { ["lessonId/exerciseId"]: SM-2 record from kelo-learn adaptive.js (ease, interval, due, lapses…) },
//   reviewXp: XP earned in «Repaso inteligente» sessions (each one only contains exercises that were due),
// }
// XP shown to the learner = sum of each lesson's BEST run (bestXp), so replaying a lesson to farm points
// never inflates the number: it is always backed by real answers.
import { recordDay } from '../learning-tools.mjs';
import { createStore } from '../engine.mjs';
import { updateMemory, REVIEW_ID } from '../../shared/kelo-learn/src/adaptive.js';

const DAY = 86400000;
export const emptyLearn = () => ({ lessons: {} });

/**
 * Returns a NEW state with the lesson result applied (lesson review: 1, 2, 4, 8… up to 30 days). With the
 * played `lesson` (the adaptive plan or the review), each exercise also updates its own SM-2 memory.
 */
export function recordLesson(state, summary, now = Date.now(), lesson = null) {
  const base = state.learn && typeof state.learn === 'object' && state.learn.lessons ? state.learn : emptyLearn();
  const learn = lesson ? { ...base, memory: updateMemory(base.memory || {}, lesson, summary, now) } : base;
  if (summary.lessonId === REVIEW_ID) return { ...state, activityDays: recordDay(state, now), learn: { ...learn, reviewXp: (learn.reviewXp || 0) + summary.xp } };
  const old = learn.lessons[summary.lessonId] || null;
  const passed = !!summary.passed;
  const streak = passed ? Math.min(8, (old?.streak || 0) + 1) : 0;
  const entry = {
    mastered: !!old?.mastered || passed,
    best: Math.max(old?.best || 0, Math.round(summary.mastery * 100)),
    bestXp: Math.max(old?.bestXp || 0, summary.xp),
    attempts: (old?.attempts || 0) + 1,
    streak,
    due: now + (passed ? Math.min(30, 2 ** (streak - 1)) : 1) * DAY,
    lastAt: now,
  };
  // Certificates (boss lessons): earned once, on a real pass; the date is when it was earned.
  const certificates = { ...(learn.certificates || {}) };
  if (passed && !summary.failed && lesson?.certificate && !certificates[lesson.certificate.id]) certificates[lesson.certificate.id] = { title: lesson.certificate.title, lessonId: summary.lessonId, at: now };
  return { ...state, activityDays: recordDay(state, now), learn: { ...learn, certificates, lessons: { ...learn.lessons, [summary.lessonId]: entry } } };
}

/** Totals for the lesson list header. */
export function learnStats(state, lessonIds, now = Date.now()) {
  const l = state.learn?.lessons || {};
  const rows = lessonIds.map(id => l[id]).filter(Boolean);
  return { xp: rows.reduce((n, r) => n + (r.bestXp || 0), 0) + (state.learn?.reviewXp || 0), mastered: rows.filter(r => r.mastered).length, due: lessonIds.filter(id => l[id] && l[id].due <= now) };
}

export const openStore = (storage = globalThis.localStorage) => createStore(storage);
