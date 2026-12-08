// Phase 6, batch 3: practice simulators and voice engines (spec 17, 25, 27, 28, 29, 33, 37, 39, 40), each graded
// right/wrong and used in the real lesson en-repaso-u1-habla (KELO English, unit 1 practice review).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { getExercise, validateLesson, ENGINES_5, exerciseTemplate, blankLesson, listExercises } from '../packages/kelo-learn/src/index.js';
import { deck } from '../packages/kelo-learn/src/exercises/process-cards.js';
import { sentence } from '../packages/kelo-learn/src/exercises/lab-sim.js';

const TYPES = ['process-cards', 'problem-solve', 'interview-sim', 'budget-sim', 'lab-sim', 'pronounce', 'voice-answer', 'intonation', 'free-chat'];
const lesson = JSON.parse(readFileSync(new URL('../site/academy/learn/lessons/en-repaso-u1-habla.json', import.meta.url), 'utf8'));
const best = ex => ex.turns.map(t => t.replies.findIndex(r => r.quality === 'best'));
const cardPicks = ex => { const left = deck(ex).slice(); return ex.steps.map(s => { const i = left.indexOf(s); left.splice(i, 1); return i; }); };
const needs = ex => ex.items.map((it, i) => it.need ? i : -1).filter(i => i >= 0);
const RIGHT = {
  'process-cards': cardPicks, 'problem-solve': ex => ex.stages.map(s => s.answer), 'interview-sim': best, 'budget-sim': needs, 'lab-sim': ex => ex.answer,
  pronounce: ex => ex.answer, 'voice-answer': ex => ex.model, intonation: ex => ex.items.map(i => i.tone === 'up' ? 0 : 1), 'free-chat': ex => ex.turns.map(t => t.model),
};
const WRONG = {
  'process-cards': ex => cardPicks(ex).map(() => 0).reverse().map((v, i, a) => i === 0 ? deck(ex).length - 1 : v), 'problem-solve': ex => ex.stages.map(s => (s.answer + 1) % s.options.length),
  'interview-sim': ex => ex.turns.map(t => t.replies.findIndex(r => r.quality === 'bad')).map(i => Math.max(0, i)), 'budget-sim': ex => ex.items.map((_, i) => i), 'lab-sim': ex => ex.answer.map((v, i) => (v + 1) % ex.slots[i].options.length),
  pronounce: ex => (ex.answer + 1) % ex.options.length, 'voice-answer': () => 'I like pizza', intonation: ex => ex.items.map(i => i.tone === 'up' ? 1 : 0), 'free-chat': ex => ex.turns.map(() => 'banana'),
};

test('9 engines registered, documented and with valid templates', () => {
  assert.deepEqual(ENGINES_5.map(d => d.type), TYPES);
  for (const t of TYPES) {
    const d = getExercise(t); assert.ok(d.title && d.category && d.description, t);
    assert.deepEqual(validateLesson({ ...blankLesson('t'), exercises: [exerciseTemplate(t)] }), [], t);
  }
  assert.ok(listExercises().length >= 45, '36 + 9 types live');
});

test('right answers pass and wrong ones fail (templates + practice lesson)', () => {
  const all = [...TYPES.map(t => exerciseTemplate(t)), ...lesson.exercises.filter(e => TYPES.includes(e.type))];
  for (const ex of all) {
    const d = getExercise(ex.type);
    assert.equal(d.check(ex, RIGHT[ex.type](ex)).correct, true, ex.type + ' ' + ex.id);
    assert.equal(d.check(ex, WRONG[ex.type](ex)).correct, false, ex.type + ' ' + ex.id + ' wrong');
    assert.ok(d.check(ex, WRONG[ex.type](ex)).expected, 'expected text ' + ex.id);
  }
});

test('engine details: budget limit, microphone path, keyword rubric, lab sentence', () => {
  const b = lesson.exercises.find(e => e.type === 'budget-sim');
  assert.equal(getExercise('budget-sim').check(b, [0]).correct, false, 'missing a need');
  assert.match(getExercise('budget-sim').check(b, [0, 1]).feedback, /9\.50/);
  const p = lesson.exercises.find(e => e.type === 'pronounce');
  assert.equal(getExercise('pronounce').check(p, { said: 'thirty' }).correct, true);
  assert.equal(getExercise('pronounce').check(p, { said: 'dirty' }).correct, false);
  const v = lesson.exercises.find(e => e.type === 'voice-answer');
  assert.equal(getExercise('voice-answer').check(v, 'seven one eight five five five').correct, true, 'spoken digits');
  const f = lesson.exercises.find(e => e.type === 'free-chat');
  assert.equal(getExercise('free-chat').check(f, ["I'm at home", 'banana', 'banana']).correct, false, 'needs min 2');
  assert.equal(getExercise('free-chat').check(f, ["I'm at home", 'At ten', 'banana']).correct, true);
  const l = lesson.exercises.find(e => e.type === 'lab-sim');
  assert.equal(sentence(l, l.answer), 'What time do you open?');
});

test('validation catches authoring mistakes', () => {
  const b = { id: 'x', explain: 'e' };
  assert.ok(getExercise('process-cards').validate({ ...b, prompt: 'p', steps: ['a', 'b'] }).length);
  assert.ok(getExercise('problem-solve').validate({ ...b, situation: 's', stages: [{ prompt: 'p', options: ['a', 'b'], answer: 5 }, { prompt: 'p', options: ['a', 'b'], answer: 0 }] }).length);
  assert.ok(getExercise('interview-sim').validate({ ...exerciseTemplate('interview-sim'), role: '' }).length);
  assert.ok(getExercise('budget-sim').validate({ ...b, prompt: 'p', budget: 5, items: [{ label: 'a', price: 9, need: true }, { label: 'b', price: 1 }, { label: 'c', price: 1 }] }).length, 'need over budget');
  assert.ok(getExercise('lab-sim').validate({ ...b, goal: 'g', slots: [{ label: 'a', options: ['x', 'y'] }, { label: 'b', options: ['x', 'y'] }], answer: [0] }).length);
  assert.ok(getExercise('pronounce').validate({ ...b, say: 's', options: ['a'], answer: 0 }).length);
  assert.ok(getExercise('voice-answer').validate({ ...b, say: 's', task: 't', model: 'Hello there', accept: [['goodbye']] }).length);
  assert.ok(getExercise('intonation').validate({ ...b, items: [{ text: 'a', tone: 'side' }, { text: 'b', tone: 'up' }] }).length);
  assert.ok(getExercise('free-chat').validate({ ...exerciseTemplate('free-chat'), min: 5 }).length);
});

test('the practice lesson is valid, uses all 9 engines and follows the visual review', () => {
  assert.deepEqual(validateLesson(lesson), []);
  for (const t of TYPES) assert.ok(lesson.exercises.some(e => e.type === t), t);
  const index = JSON.parse(readFileSync(new URL('../site/academy/learn/lessons/index.json', import.meta.url), 'utf8')).lessons;
  assert.equal(index.indexOf('en-repaso-u1-habla'), index.indexOf('en-repaso-u1-visual') + 1);
});
