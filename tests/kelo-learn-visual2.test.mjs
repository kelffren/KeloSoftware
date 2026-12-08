// Phase 6, batch 2: visual and recall engines (spec 8, 14, 15, 16, 18, 19, 20), each graded right/wrong
// and used in the real lesson en-repaso-u1-visual (KELO English, unit 1 review).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { getExercise, validateLesson, ENGINES_4, exerciseTemplate, blankLesson, listExercises } from '../packages/kelo-learn/src/index.js';
import { recallMatch } from '../packages/kelo-learn/src/exercises/recall.js';
import { differences } from '../packages/kelo-learn/src/exercises/spot-difference.js';

const TYPES = ['recall', 'spot-difference', 'label-diagram', 'slider', 'concept-map', 'chart-read', 'word-puzzle'];
const lesson = JSON.parse(readFileSync(new URL('../site/academy/learn/lessons/en-repaso-u1-visual.json', import.meta.url), 'utf8'));
const RIGHT = {
  recall: ex => ex.answers[0], 'spot-difference': ex => differences(ex), 'label-diagram': ex => Object.fromEntries(ex.zones.map(z => [z.id, z.label])),
  slider: ex => ex.answer, 'concept-map': ex => ex.branches.map(b => b.answer), 'chart-read': ex => ex.answer, 'word-puzzle': ex => ex.answer,
};
const WRONG = {
  recall: () => 'goodbye', 'spot-difference': ex => [differences(ex)[0] === 0 ? 1 : 0], 'label-diagram': ex => Object.fromEntries(ex.zones.map((z, i) => [z.id, ex.zones[(i + 1) % ex.zones.length].label])),
  slider: ex => ex.answer === ex.min ? ex.max : ex.min, 'concept-map': ex => ex.branches.map(b => b.answer).reverse(), 'chart-read': ex => (ex.answer + 1) % ex.options.length, 'word-puzzle': ex => ex.answer.split('').reverse().join(''),
};

test('7 engines registered, documented and with valid templates', () => {
  assert.deepEqual(ENGINES_4.map(d => d.type), TYPES);
  for (const t of TYPES) {
    const d = getExercise(t); assert.ok(d.title && d.category && d.description, t);
    assert.deepEqual(validateLesson({ ...blankLesson('t'), exercises: [exerciseTemplate(t)] }), [], t);
  }
  for (const t of ['spot-difference', 'chart-read']) assert.equal(getExercise(t).instant, true, t + ' is single-tap');
  assert.equal(listExercises().length, 36, "29 + 7 types live");
});

test('right answers pass and wrong ones fail (templates + review lesson)', () => {
  const all = [...TYPES.map(t => exerciseTemplate(t)), ...lesson.exercises.filter(e => TYPES.includes(e.type))];
  for (const ex of all) {
    const d = getExercise(ex.type);
    assert.equal(d.check(ex, RIGHT[ex.type](ex)).correct, true, ex.type + ' ' + ex.id);
    assert.equal(d.check(ex, WRONG[ex.type](ex)).correct, false, ex.type + ' ' + ex.id + ' wrong');
    assert.ok(d.check(ex, WRONG[ex.type](ex)).expected, 'expected text for feedback ' + ex.id);
  }
});

test('engine details: recall tolerance, slider tolerance, puzzle case', () => {
  assert.equal(recallMatch(['receipt'], 'Receipt'), true);
  assert.equal(recallMatch(['how much is it?'], 'how much is it'), true, 'punctuation');
  assert.equal(recallMatch(['restaurant'], 'restaurnt'), true, '1 typo per 8 letters');
  assert.equal(recallMatch(['left'], 'lift'), false, 'short words must be exact');
  assert.equal(recallMatch(['left'], ''), false);
  const s = { min: 0, max: 10, step: 0.5, answer: 4.5, tolerance: 0.5 };
  assert.equal(getExercise('slider').check(s, 5).correct, true); assert.equal(getExercise('slider').check(s, 5.5).correct, false);
  assert.equal(getExercise('word-puzzle').check({ answer: 'Receipt' }, 'receipt').correct, true);
  assert.equal(getExercise('spot-difference').check({ left: ['a', 'b', 'c', 'd'], right: ['a', 'x', 'c', 'y'] }, [3, 1]).correct, true, 'order-free');
});

test('validation catches authoring mistakes', () => {
  const b = { id: 'x', explain: 'e' };
  assert.ok(getExercise('recall').validate({ ...b, prompt: 'p', answers: [] }).length);
  assert.ok(getExercise('spot-difference').validate({ ...b, prompt: 'p', left: ['a', 'b', 'c', 'd'], right: ['a', 'b', 'c', 'd'] }).length, 'no differences');
  assert.ok(getExercise('spot-difference').validate({ ...b, prompt: 'p', left: ['a', 'b', 'c', 'd'], right: ['w', 'x', 'y', 'z'] }).length, 'too many');
  assert.ok(getExercise('label-diagram').validate({ ...b, prompt: 'p', image: 'i', alt: 'a', zones: [{ id: 'a', label: 'a', x: 0, y: 0, w: 120, h: 5 }] }).length);
  assert.ok(getExercise('slider').validate({ ...b, prompt: 'p', min: 0, max: 10, step: 1, answer: 11 }).length);
  assert.ok(getExercise('concept-map').validate({ ...b, prompt: 'p', center: 'c', branches: [{ label: 'a', answer: 'x' }, { label: 'b', answer: 'y' }], chips: ['x', 'z'] }).length, 'chip missing');
  assert.ok(getExercise('chart-read').validate({ ...b, prompt: 'p', data: [{ label: 'a', value: 1 }], options: ['a', 'b'], answer: 0 }).length);
  assert.ok(getExercise('word-puzzle').validate({ ...b, clue: 'c', answer: 'two words' }).length);
});

test('the review lesson is valid and uses all 7 engines', () => {
  assert.deepEqual(validateLesson(lesson), []);
  for (const t of TYPES) assert.ok(lesson.exercises.some(e => e.type === t), t);
  const index = JSON.parse(readFileSync(new URL('../site/academy/learn/lessons/index.json', import.meta.url), 'utf8')).lessons;
  assert.equal(index.indexOf('en-repaso-u1-visual'), index.indexOf('en-cap-10') + 1, 'right after the unit 1 boss');
});
