// Phase 6, batch 4: advanced mastery engines (spec 41–44, 46–50), each graded right/wrong and used in the real
// lesson en-examen-u1 (KELO English, unit 1 mastery exam). With this batch every one of the 50 types of the order is live.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { getExercise, validateLesson, ENGINES_6, exerciseTemplate, blankLesson, listExercises } from '../packages/kelo-learn/src/index.js';
import { path } from '../packages/kelo-learn/src/exercises/adaptive-exam.js';
import { words } from '../packages/kelo-learn/src/text.js';

const TYPES = ['fact-check', 'incomplete-case', 'defend', 'teach-bot', 'transfer', 'cumulative', 'adaptive-exam', 'mastery-mission', 'pro-sim'];
const lesson = JSON.parse(readFileSync(new URL('../site/academy/learn/lessons/en-examen-u1.json', import.meta.url), 'utf8'));
const best = ex => ex.turns.map(t => t.replies.findIndex(r => r.quality === 'best'));
const worst = ex => ex.turns.map(t => Math.max(0, t.replies.findIndex(r => r.quality === 'bad')));
const examRight = ex => { const p = []; for (let k = 0; k < ex.length; k++) { const { asked } = path(ex, p); p.push(ex.pool[asked[k]].answer); } return p; };
const teachRight = ex => ex.lines.flatMap(l => l.ok ? [0] : [1, l.fix.answer]);
const RIGHT = {
  'fact-check': ex => ex.claims.map(c => c.ok ? 0 : 1), 'incomplete-case': ex => [ex.ask.answer, ex.decide.answer], defend: ex => [ex.answer, ex.reason], 'teach-bot': teachRight,
  transfer: ex => words(ex.answer), cumulative: ex => ex.items.map(i => i.answer), 'adaptive-exam': examRight, 'mastery-mission': best, 'pro-sim': best,
};
const WRONG = {
  'fact-check': ex => ex.claims.map(() => 0), 'incomplete-case': ex => [(ex.ask.answer + 1) % ex.ask.options.length, ex.decide.answer], defend: ex => [ex.answer, (ex.reason + 1) % ex.reasons.length],
  'teach-bot': ex => ex.lines.map(() => 0), transfer: ex => words(ex.learned.text), cumulative: ex => ex.items.map(i => (i.answer + 1) % i.options.length),
  'adaptive-exam': ex => Array(ex.length).fill(-1), 'mastery-mission': worst, 'pro-sim': worst,
};

test('9 engines registered, documented and with valid templates; all 50 types of the order live', () => {
  assert.deepEqual(ENGINES_6.map(d => d.type), TYPES);
  for (const t of TYPES) {
    const d = getExercise(t); assert.ok(d.title && d.category && d.description, t);
    assert.deepEqual(validateLesson({ ...blankLesson('t'), exercises: [exerciseTemplate(t)] }), [], t);
  }
  assert.ok(listExercises().length >= 50, 'at least 50 exercise types registered');
});

test('right answers pass and wrong ones fail (templates + mastery exam)', () => {
  const all = [...TYPES.map(t => exerciseTemplate(t)), ...lesson.exercises.filter(e => TYPES.includes(e.type))];
  for (const ex of all) {
    const d = getExercise(ex.type);
    assert.equal(d.check(ex, RIGHT[ex.type](ex)).correct, true, ex.type + ' ' + ex.id);
    assert.equal(d.check(ex, WRONG[ex.type](ex)).correct, false, ex.type + ' ' + ex.id + ' wrong');
    assert.ok(d.check(ex, WRONG[ex.type](ex)).expected, 'expected text ' + ex.id);
  }
});

test('adaptive exam: right answers climb, wrong ones drop, pass needs level 3', () => {
  const ex = lesson.exercises.find(e => e.type === 'adaptive-exam');
  const first = ex.pool[path(ex, []).asked[0]]; assert.equal(first.level, 2, 'starts at level 2');
  const up = path(ex, [first.answer]); assert.equal(ex.pool[up.asked[1]].level, 3, 'right → harder');
  const down = path(ex, [-1]); assert.equal(ex.pool[down.asked[1]].level, 1, 'wrong → easier');
  assert.equal(new Set(path(ex, examRight(ex)).asked).size, ex.length, 'never repeats a question');
  assert.match(getExercise('adaptive-exam').check(ex, examRight(ex)).feedback, /nivel máximo 3/);
});

test('engine details: cumulative pass ratio, teach-bot fix, sims need every meter', () => {
  const c = lesson.exercises.find(e => e.type === 'cumulative'); const p = c.items.map(i => i.answer); p[0] = (p[0] + 1) % c.items[0].options.length;
  assert.equal(getExercise('cumulative').check(c, p).correct, true, '4/5 = 0.8 passes');
  const t = lesson.exercises.find(e => e.type === 'teach-bot'); const bad = teachRight(t); bad[2] = (bad[2] + 1) % 3;
  assert.equal(getExercise('teach-bot').check(t, bad).correct, false, 'right judgement, wrong fix');
  const pro = lesson.exercises.find(e => e.type === 'pro-sim'); assert.ok(pro.meters.length >= 2);
  const half = best(pro); half[1] = pro.turns[1].replies.findIndex(r => r.quality === 'bad');
  assert.equal(getExercise('pro-sim').check(pro, half).correct, false, 'cash register below target');
});

test('validation catches authoring mistakes', () => {
  const b = { id: 'x', explain: 'e' };
  assert.ok(getExercise('fact-check').validate({ ...b, source: 's', claims: [{ text: 'a', ok: true }, { text: 'b', ok: true }] }).length, 'needs a false claim');
  assert.ok(getExercise('incomplete-case').validate({ ...b, case: 'c', info: 'i', ask: { prompt: 'p', options: ['a'], answer: 0 }, decide: { prompt: 'p', options: ['a', 'b'], answer: 0 } }).length);
  assert.ok(getExercise('defend').validate({ ...b, situation: 's', choices: ['a', 'b'], answer: 0, reasons: ['r'], reason: 0 }).length);
  assert.ok(getExercise('teach-bot').validate({ ...b, topic: 't', lines: [{ says: 'a', ok: true }, { says: 'b', ok: false }] }).length, 'wrong line without fix');
  assert.ok(getExercise('transfer').validate({ ...b, learned: { text: 'Can I get a coffee?' }, situation: 's', answer: 'Can I get a coffee?' }).length, 'must be a new situation');
  assert.ok(getExercise('cumulative').validate({ ...b, items: [{ prompt: 'p', options: ['a', 'b'], answer: 0 }] }).length);
  assert.ok(getExercise('adaptive-exam').validate({ ...b, length: 3, pool: [1, 1, 1, 1].map(l => ({ level: l, prompt: 'p', options: ['a', 'b'], answer: 0 })) }).length, 'needs every level');
  assert.ok(getExercise('mastery-mission').validate({ ...exerciseTemplate('mastery-mission'), skills: ['one'] }).length);
  assert.ok(getExercise('pro-sim').validate({ ...exerciseTemplate('pro-sim'), meters: exerciseTemplate('pro-sim').meters.slice(0, 1) }).length);
});

test('the mastery exam is valid, uses all 9 engines and closes unit 1', () => {
  assert.deepEqual(validateLesson(lesson), []);
  for (const t of TYPES) assert.ok(lesson.exercises.some(e => e.type === t), t);
  const index = JSON.parse(readFileSync(new URL('../site/academy/learn/lessons/index.json', import.meta.url), 'utf8')).lessons;
  assert.equal(index.indexOf('en-examen-u1'), index.indexOf('en-repaso-u1-habla') + 1);
});
