// Lesson runner: the pure state machine behind every lesson. No DOM, so it is unit-tested in Node and reused
// by the UI, the future editor preview and the adaptive engine.
//
// Rules (Duolingo-like, documented in README):
//  * Each graded exercise answered wrong costs 1 heart and goes back to the END of the queue once, so the
//    learner retries it after a pause (active recall) instead of immediately.
//  * XP is earned only for real correct answers: 10 on the first try, 5 on a retry. Nothing is invented.
//  * Mastery = graded exercises right on the first try / graded exercises. A lesson is «dominada» when
//    mastery ≥ passMastery (default 0.8) and the learner still has hearts.
//  * 0 hearts ends the lesson (failed = true); progress so far is still reported honestly.
import { getExercise } from './registry.js';
import { assertLesson } from './schema.js';

export const XP_FIRST_TRY = 10;
export const XP_RETRY = 5;

/**
 * @param {object} lesson  lesson JSON (validated here)
 * @param {{now?:()=>number, hearts?:number}} [options]
 */
export function createRunner(lesson, { now = () => Date.now(), hearts } = {}) {
  assertLesson(lesson);
  const maxHearts = hearts ?? lesson.hearts ?? 5;
  const byId = new Map(lesson.exercises.map(ex => [ex.id, ex]));
  const queue = lesson.exercises.map(ex => ex.id);           // ids still to play, in order
  const items = new Map(lesson.exercises.map(ex => [ex.id, { id: ex.id, type: ex.type, attempts: 0, correct: false, firstTry: false, ms: 0, hints: 0, answers: [] }]));
  const retried = new Set();
  let pos = 0, left = maxHearts, xp = 0, streak = 0, misses = 0, bestStreak = 0, shownAt = now(), locked = false, failed = false;

  const current = () => (pos < queue.length && !failed ? byId.get(queue[pos]) : null);
  const finished = () => !current();

  function state() {
    const ex = current();
    return { exercise: ex, step: Math.min(pos + 1, queue.length), total: queue.length, done: pos, hearts: left, maxHearts, xp, streak, misses, finished: finished(), failed, awaitingNext: locked, isRetry: !!ex && retried.has(ex.id) && items.get(ex.id).attempts > 0 };
  }

  /**
   * Grades the answer for the current exercise. Call next() afterwards to move on (the UI shows feedback in
   * between). Returns the engine's verdict plus what changed.
   */
  function submit(answer, { hints = 0 } = {}) {
    const ex = current();
    if (!ex) throw Error('La lección ya terminó');
    if (locked) throw Error('Pulsa continuar antes de responder otra vez');
    const def = getExercise(ex.type);
    const verdict = def.check(ex, answer);
    const item = items.get(ex.id);
    const first = item.attempts === 0;
    item.attempts++; item.hints += hints; item.ms += Math.max(0, now() - shownAt); item.answers.push(answer);
    let gained = 0, heartLost = false, requeued = false;
    if (verdict.correct) {
      item.correct = true; item.firstTry = item.firstTry || first;
      gained = first ? XP_FIRST_TRY : XP_RETRY; xp += gained;
      streak++; misses = 0; bestStreak = Math.max(bestStreak, streak);
    } else {
      streak = 0; misses++;
      if (def.graded) { left--; heartLost = true; }
      if (!retried.has(ex.id)) { retried.add(ex.id); queue.push(ex.id); requeued = true; }
      if (left <= 0) failed = true;
    }
    locked = true;
    return { ...verdict, correct: !!verdict.correct, xpGained: gained, heartLost, hearts: left, requeued, failed, explain: ex.explain };
  }

  /** Moves to the next exercise in the queue. */
  function next() {
    if (!locked) throw Error('Responde antes de continuar');
    locked = false; pos++; shownAt = now();
    return state();
  }

  /** Final report used by the finish screen and stored as progress. */
  function summary() {
    const list = [...items.values()];
    const graded = list.filter(i => getExercise(i.type).graded);
    const firstTry = graded.filter(i => i.firstTry).length;
    const mastery = graded.length ? firstTry / graded.length : 0;
    const passMastery = lesson.passMastery ?? 0.8;
    return {
      lessonId: lesson.id, finished: finished(), failed, xp, hearts: left, maxHearts, bestStreak,
      total: list.length, correct: list.filter(i => i.correct).length, firstTry, mastery,
      passed: finished() && !failed && mastery >= passMastery,
      weak: list.filter(i => !i.firstTry).map(i => i.id),
      items: list.map(({ answers, ...rest }) => rest), // answers stay in memory only (privacy: nothing typed is stored)
    };
  }

  return { lesson, state, submit, next, summary };
}
