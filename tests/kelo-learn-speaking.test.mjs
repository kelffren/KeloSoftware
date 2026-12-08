// Phase 6, batch 1: speaking and retention engines (timed-answer, translate, build-dialogue, listen-answer,
// picture-word, sentence-transform), each graded right/wrong and used in KELO English chapter 6.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { getExercise, validateLesson, ENGINES_3, exerciseTemplate, blankLesson } from '../packages/kelo-learn/src/index.js';
import { words } from '../packages/kelo-learn/src/text.js';

const TYPES = ['timed-answer', 'translate', 'build-dialogue', 'listen-answer', 'picture-word', 'sentence-transform'];
const ch6 = JSON.parse(readFileSync(new URL('../site/academy/learn/lessons/en-cap-06.json', import.meta.url), 'utf8'));
const RIGHT = { 'timed-answer': ex => ex.answer, 'listen-answer': ex => ex.answer, 'picture-word': ex => ex.answer, translate: ex => words(ex.answer), 'sentence-transform': ex => words(ex.answer), 'build-dialogue': ex => ex.lines.map((_, i) => i) };
const WRONG = { 'timed-answer': () => -1, 'listen-answer': ex => (ex.answer + 1) % ex.options.length, 'picture-word': ex => (ex.answer + 1) % ex.pictures.length, translate: ex => words(ex.answer).reverse(), 'sentence-transform': ex => words(ex.base), 'build-dialogue': ex => ex.lines.map((_, i) => i).reverse() };

test('6 engines registered, documented and with valid templates', () => {
  assert.deepEqual(ENGINES_3.map(d => d.type), TYPES);
  for (const t of TYPES) {
    const d = getExercise(t); assert.ok(d.title && d.category && d.description, t);
    assert.deepEqual(validateLesson({ ...blankLesson('t'), exercises: [exerciseTemplate(t)] }), [], t);
  }
  for (const t of ['timed-answer', 'listen-answer', 'picture-word']) assert.equal(getExercise(t).instant, true, t + ' is single-tap');
});

test('right answers pass and wrong ones fail (templates + chapter 6)', () => {
  const all = [...TYPES.map(t => exerciseTemplate(t)), ...ch6.exercises.filter(e => TYPES.includes(e.type))];
  for (const ex of all) {
    const d = getExercise(ex.type);
    assert.equal(d.check(ex, RIGHT[ex.type](ex)).correct, true, ex.type + ' ' + ex.id);
    assert.equal(d.check(ex, WRONG[ex.type](ex)).correct, false, ex.type + ' ' + ex.id + ' wrong');
  }
});

test('engine details: timeout, alternatives, accents/punctuation', () => {
  const timed = exerciseTemplate('timed-answer');
  assert.match(getExercise('timed-answer').check(timed, -1).feedback, /tiempo/);
  const tr = ch6.exercises.find(e => e.type === 'translate');
  assert.equal(getExercise('translate').check(tr, ['Can', 'I', 'have', 'a', 'coffee']).correct, true, 'alternative');
  const st = ch6.exercises.find(e => e.type === 'sentence-transform');
  assert.equal(getExercise('sentence-transform').check(st, words('Can I get a water?')).correct, true);
});

test('validation catches authoring mistakes', () => {
  const b = { id: 'x', explain: 'e' };
  assert.ok(getExercise('timed-answer').validate({ ...b, prompt: 'p', seconds: 1, options: ['a', 'b'], answer: 0 }).length);
  assert.ok(getExercise('translate').validate({ ...b, source: 's', answer: 'one' }).length);
  assert.ok(getExercise('build-dialogue').validate({ ...b, prompt: 'p', lines: [{ who: 'A', text: 'x' }, { who: 'B', text: 'x' }, { who: 'A', text: 'y' }] }).length);
  assert.ok(getExercise('listen-answer').validate({ ...b, say: 's', options: ['a'], answer: 0 }).length);
  assert.ok(getExercise('picture-word').validate({ ...b, word: 'w', pictures: [{ label: 'a' }, { label: 'b', emoji: '☕' }], answer: 0 }).length);
  assert.ok(getExercise('sentence-transform').validate({ ...b, base: 'I go.', instruction: 'i', answer: 'I go.' }).length);
});

test('chapter 6 uses all 6 engines', () => {
  for (const t of TYPES) assert.ok(ch6.exercises.some(e => e.type === t), t);
});
