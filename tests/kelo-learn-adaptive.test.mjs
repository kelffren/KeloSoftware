// Phase 3: SM-2 memory per exercise, adaptive session plan, smart review and weak spots (all pure).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { quality, updateItem, updateMemory, skillOf, planLesson, dueItems, reviewLesson, weakSpots, validateLesson, createRunner, getExercise, DAY, MIN_SESSION, REVIEW_ID } from '../packages/kelo-learn/src/index.js';
import { recordLesson, learnStats } from '../site/academy/learn/progress.mjs';

const read = id => JSON.parse(readFileSync(new URL('../site/academy/learn/lessons/' + id + '.json', import.meta.url), 'utf8'));
const taller = read('taller-mecanico'), ventas = read('ventas-objecion-precio');
const T0 = Date.UTC(2026, 11, 8, 12);
const item = (id, o = {}) => ({ id, type: 'choice', attempts: 1, correct: true, firstTry: true, hints: 0, ms: 4000, ...o });
const perfect = lesson => ({ lessonId: lesson.id, items: lesson.exercises.map(ex => item(ex.id, { type: ex.type })) });

test('quality comes from real signals', () => {
  assert.equal(quality(item('a')), 5);
  assert.equal(quality(item('a', { hints: 1 })), 4);
  assert.equal(quality(item('a', { firstTry: false })), 3);
  assert.equal(quality(item('a', { correct: false, firstTry: false })), 1);
});

test('SM-2: intervals grow 1 → 3 → ×ease, a lapse resets to 1 day', () => {
  let r = updateItem(null, item('a'), T0);
  assert.deepEqual([r.reps, r.interval, r.due], [1, 1, T0 + DAY]);
  r = updateItem(r, item('a'), T0 + DAY); assert.equal(r.interval, 3);
  r = updateItem(r, item('a'), T0 + 4 * DAY); assert.ok(r.interval >= 7 && r.interval <= 9, r.interval);
  assert.ok(r.ease > 2.5);
  const lapse = updateItem(r, item('a', { correct: false, firstTry: false }), T0 + 12 * DAY);
  assert.deepEqual([lapse.reps, lapse.interval, lapse.lapses, lapse.errors], [0, 1, 1, 1]);
  let cap = r; for (let i = 0; i < 20; i++) cap = updateItem(cap, item('a'), T0);
  assert.equal(cap.interval, 60);
});

test('updateMemory ignores exercises never reached', () => {
  const m = updateMemory({}, taller, { items: [item('no-arranca'), item('bateria', { attempts: 0, correct: false, firstTry: false })] }, T0);
  assert.deepEqual(Object.keys(m), ['taller-mecanico/no-arranca']);
});

test('planLesson: full lesson first time, then only weak or due, min 5, author order', () => {
  assert.equal(planLesson(taller, {}, T0).exercises.length, 10);
  const mem = updateMemory({}, taller, perfect(taller), T0);
  assert.equal(skillOf(mem, taller).level, 'seguro');
  const p = planLesson(taller, mem, T0 + 60000);
  assert.equal(p.exercises.length, MIN_SESSION); assert.equal(p.adaptive.skipped, 5);
  const idx = p.exercises.map(e => taller.exercises.findIndex(x => x.id === e.id));
  assert.deepEqual(idx, [...idx].sort((a, b) => a - b), 'scene order kept');
  assert.deepEqual(validateLesson(p), []);
  // a weak item (wrong twice) is kept and starts with its hint open
  let weak = mem;
  for (let i = 0; i < 2; i++) weak = updateMemory(weak, taller, { items: [item('listo', { type: 'dictation', correct: false, firstTry: false })] }, T0);
  const p2 = planLesson(taller, weak, T0 + 60000);
  const listo = p2.exercises.find(e => e.id === 'listo');
  assert.ok(listo && listo.assist === true);
  assert.equal(skillOf(weak, taller).level, 'seguro', '9/10 still ≥ 0.8');
  // tomorrow everything is due again → full lesson
  assert.equal(planLesson(taller, mem, T0 + DAY).exercises.length, 10);
});

test('smart review: due items from every lesson, playable by the runner, mapped back to memory', () => {
  let mem = updateMemory({}, taller, perfect(taller), T0);
  mem = updateMemory(mem, ventas, perfect(ventas), T0);
  assert.equal(reviewLesson([taller, ventas], mem, T0 + 1000), null, 'nothing due yet');
  const rev = reviewLesson([taller, ventas], mem, T0 + DAY);
  assert.equal(rev.id, REVIEW_ID); assert.equal(rev.exercises.length, 8);
  assert.deepEqual(validateLesson(rev), []);
  assert.ok(rev.exercises.every(e => e.from && e.lang));
  assert.equal(dueItems(mem, T0 + DAY).length, 20);
  const run = createRunner(rev);
  const summary = { lessonId: rev.id, items: rev.exercises.map(e => item(e.id, { type: e.type })) };
  const after = updateMemory(mem, rev, summary, T0 + DAY);
  assert.equal(after[rev.exercises[0].from].reps, 2, 'review updates the ORIGINAL exercise memory');
  assert.equal(dueItems(after, T0 + DAY).length, 12);
  assert.ok(run.state().exercise);
});

test('weak spots rank exercise types by error rate', () => {
  let mem = updateMemory({}, taller, perfect(taller), T0);
  mem = updateMemory(mem, taller, { items: [item('listo', { type: 'dictation', correct: false, firstTry: false })] }, T0);
  const w = weakSpots(mem);
  assert.equal(w[0].type, 'dictation'); assert.equal(w[0].title, getExercise('dictation').title); assert.equal(w[0].rate, 0.5);
});

test('Academy progress keeps memory and review XP', () => {
  const base = { version: 1, lessons: {}, notes: {}, bookmarks: {}, last: null, activityDays: [] };
  const sum = { ...perfect(taller), passed: true, mastery: 1, xp: 100 };
  const s1 = recordLesson(base, sum, T0, taller);
  assert.equal(Object.keys(s1.learn.memory).length, 10);
  const rev = reviewLesson([taller], s1.learn.memory, T0 + DAY);
  const s2 = recordLesson(s1, { lessonId: REVIEW_ID, items: rev.exercises.map(e => item(e.id, { type: e.type })), passed: true, mastery: 1, xp: 80 }, T0 + DAY, rev);
  assert.equal(s2.learn.reviewXp, 80); assert.equal(s2.learn.lessons[REVIEW_ID], undefined);
  assert.equal(learnStats(s2, ['taller-mecanico'], T0 + DAY).xp, 180);
});

test('in-lesson scaffolding: misses counter resets on a right answer', () => {
  const r = createRunner(taller);
  r.submit(-1); r.next(); r.submit(-1);
  assert.equal(r.state().misses, 2); r.next();
  assert.equal(r.state().exercise.type, 'match');
  assert.equal(r.submit([0, 1, 2, 3]).correct, true); r.next();
  assert.equal(r.state().misses, 0);
});
