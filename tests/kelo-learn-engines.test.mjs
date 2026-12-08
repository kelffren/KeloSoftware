// Phase 5: nine new engines (toward the 50 of the spec) + rapid pace (t64u: a decision every ~3 s).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { getExercise, validateLesson, createRunner, ENGINES_2, exerciseTemplate, blankLesson } from '../packages/kelo-learn/src/index.js';
import { RAPID_MS } from '../packages/kelo-learn/src/ui.js';
import { conceptsFound } from '../packages/kelo-learn/src/exercises/explain.js';
import { similarity } from '../packages/kelo-learn/src/exercises/shadowing.js';
import { collectSpeech } from '../scripts/visual/collect-speech.mjs';
import { getSpeechClip } from '../packages/kelo-visual/src/speech.js';

const read = id => JSON.parse(readFileSync(new URL('../site/academy/learn/lessons/' + id + '.json', import.meta.url), 'utf8'));
const en = read('pronunciacion-errores-comunes'), ventas = read('ventas-mision-primera-visita');
const TYPES = ['error-spot', 'explain', 'drag-drop', 'classify', 'hotspot', 'shadowing', 'minimal-pairs', 'speed-listening', 'mission'];

/** The right answer for any exercise of the 9 new types. */
export function rightAnswer(ex) {
  switch (ex.type) {
    case 'error-spot': return ex.errors.slice();
    case 'explain': return ex.model;
    case 'drag-drop': return ex.targets.map(t => t.answer);
    case 'classify': return ex.items.map(i => i.category);
    case 'hotspot': return ex.answer;
    case 'shadowing': return { said: ex.say };
    case 'minimal-pairs': return ex.rounds.map(r => r.play);
    case 'speed-listening': return ex.answer;
    case 'mission': return ex.turns.map(t => t.replies.findIndex(r => r.quality === 'best'));
  }
}
const WRONG = {
  'error-spot': ex => [ex.errors[0] === 0 ? 1 : 0], explain: () => 'no sé', 'drag-drop': ex => ex.targets.map(() => ex.chips.find(c => !ex.targets.some(t => t.answer === c))),
  classify: ex => ex.items.map(i => (i.category + 1) % ex.categories.length), hotspot: ex => ex.zones.find(z => z.id !== ex.answer).id, shadowing: () => ({ said: 'banana split' }),
  'minimal-pairs': ex => ex.rounds.map(r => (r.play === 'a' ? 'b' : 'a')), 'speed-listening': ex => (ex.answer + 1) % ex.options.length,
  mission: ex => ex.turns.map(t => t.replies.findIndex(r => r.quality !== 'best')),
};
const wrongAnswer = ex => WRONG[ex.type](ex);

test('the 9 engines are registered with category, title and a valid template', () => {
  assert.deepEqual(ENGINES_2.map(d => d.type), TYPES);
  for (const t of TYPES) {
    const d = getExercise(t); assert.ok(d && d.title && d.category && d.description, t);
    assert.deepEqual(validateLesson({ ...blankLesson('t'), exercises: [exerciseTemplate(t)] }), [], t);
  }
});

test('each engine grades its right answer correct and a wrong one incorrect (templates + lessons)', () => {
  const all = [...TYPES.map(t => exerciseTemplate(t)), ...en.exercises, ...ventas.exercises].filter(e => TYPES.includes(e.type));
  for (const ex of all) {
    const d = getExercise(ex.type);
    assert.equal(d.check(ex, rightAnswer(ex)).correct, true, ex.type + ' ' + ex.id + ' right');
    assert.equal(d.check(ex, wrongAnswer(ex)).correct, false, ex.type + ' ' + ex.id + ' wrong');
  }
});

test('validation catches typical authoring mistakes', () => {
  const bad = { id: 'x', explain: 'x' };
  assert.ok(getExercise('error-spot').validate({ ...bad, text: 'I have 25 years', errors: [9], fix: 'x' }).length);
  assert.ok(getExercise('explain').validate({ ...bad, prompt: 'p', concepts: [['a']], min: 2, model: 'm' }).length);
  assert.ok(getExercise('drag-drop').validate({ ...bad, prompt: 'p', targets: [{ label: 'a', answer: 'z' }, { label: 'b', answer: 'y' }], chips: ['y', 'q'] }).length);
  assert.ok(getExercise('classify').validate({ ...bad, prompt: 'p', categories: ['A', 'B'], items: [{ text: 'a', category: 0 }, { text: 'b', category: 5 }, { text: 'c', category: 1 }] }).length);
  assert.ok(getExercise('hotspot').validate({ ...bad, prompt: 'p', image: 'i.webp', alt: 'a', zones: [{ id: 'a', label: 'a', x: 0, y: 0, w: 10, h: 10 }, { id: 'b', label: 'b', x: 0, y: 0, w: 10, h: 10 }], answer: 'c' }).length);
  assert.ok(getExercise('minimal-pairs').validate({ ...bad, rounds: [{ a: 'ship', b: 'ship', play: 'a' }] }).length);
  assert.ok(getExercise('speed-listening').validate({ ...bad, say: 's', rate: 2.5, options: ['a', 'b'], answer: 0 }).length);
  assert.ok(getExercise('mission').validate({ ...bad, briefing: 'b', turns: [{ them: 't', replies: [] }] }).length);
});

test('explain: keyword rubric, honest about what it checks', () => {
  const ex = en.exercises.find(e => e.type === 'explain');
  assert.deepEqual(conceptsFound(ex, 'La edad va con to be, no con have'), [true, true, true]);
  const r = getExercise('explain').check(ex, 'Se dice I am 25 years old');
  assert.equal(r.correct, true); assert.match(r.feedback, /Ideas clave encontradas: \d de 3/);
  assert.equal(getExercise('explain').check(ex, 'to be').correct, false, 'too short');
});

test('shadowing: similarity threshold 70 % and self-rating; never graded', () => {
  assert.equal(similarity('Nice to meet you.', 'nice to meet you'), 1);
  assert.ok(similarity('Nice to meet you', 'nice to meat you') >= 0.7);
  const d = getExercise('shadowing'); assert.equal(d.graded, false);
  assert.equal(d.check({ say: 'Nice to meet you.' }, { self: 'good' }).correct, true);
});

test('mission: all objectives = win, one weak reply = lose', () => {
  const ex = ventas.exercises.find(e => e.type === 'mission');
  assert.equal(ex.turns.length, 4);
  const best = rightAnswer(ex);
  assert.equal(getExercise('mission').check(ex, best).correct, true);
  best[2] = ex.turns[2].replies.findIndex(r => r.quality === 'ok');
  assert.equal(getExercise('mission').check(ex, best).correct, false);
});

test('rapid pace: schema, < 0.5 s feedback and instant single-tap engines', () => {
  assert.ok(RAPID_MS < 500);
  assert.deepEqual(validateLesson({ ...en, pace: 'turbo' }).filter(e => /pace/.test(e)).length, 1);
  for (const t of ['choice', 'true-false', 'listen-select', 'decision', 'error-spot', 'hotspot', 'minimal-pairs', 'speed-listening']) assert.equal(getExercise(t).instant, true, t);
  for (const t of ['explain', 'drag-drop', 'classify', 'fill-blanks']) assert.ok(!getExercise(t).instant, t);
});

test('both new lessons: valid, rapid, micro-steps, use the 9 engines, play to mastery', () => {
  for (const l of [en, ventas]) {
    assert.deepEqual(validateLesson(l), [], l.id); assert.equal(l.pace, 'rapid');
    const r = createRunner(l);
    while (r.state().exercise) { const ex = r.state().exercise; assert.equal(r.submit(rightAnswer(ex) ?? defaultRight(ex)).correct, true, ex.id); r.next(); }
    assert.equal(r.summary().passed, true, l.id);
  }
  const used = new Set([...en.exercises, ...ventas.exercises].map(e => e.type));
  for (const t of TYPES) assert.ok(used.has(t), 'lesson uses ' + t);
  // t64u: every step ends in one action; no step asks for more than 5 rounds/items to decide.
  for (const ex of en.exercises) assert.ok((ex.rounds?.length || 0) <= 5 && (ex.items?.length || 0) <= 5, ex.id);
});
const defaultRight = ex => ex.type === 'choice' ? ex.answer : undefined;

test('every audio line of the new lessons has a pre-generated clip', () => {
  const need = collectSpeech().filter(i => [en.id, ventas.id].includes(i.course));
  assert.ok(need.length >= 15);
  for (const i of need) assert.ok(getSpeechClip(i.text, i.lang), 'clip for ' + i.text);
});
