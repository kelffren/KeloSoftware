// Unit tests for @kelo/learn: registry, schema, runner (hearts, XP, mastery, retry queue), every engine's
// validate()/check(), the two real lessons and the Academy progress adapter.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRunner, validateLesson, listExercises, getExercise, registerExercise, normalize, levenshtein, seededShuffle, XP_FIRST_TRY, XP_RETRY } from '../packages/kelo-learn/src/index.js';
import { recordLesson, learnStats } from '../site/academy/learn/progress.mjs';
import { collectSpeech } from '../scripts/visual/collect-speech.mjs';
import { getSpeechClip } from '../packages/kelo-visual/src/speech.js';

const lesson = id => JSON.parse(readFileSync(new URL('../site/academy/learn/lessons/' + id + '.json', import.meta.url), 'utf8'));
const LESSONS = JSON.parse(readFileSync(new URL('../site/academy/learn/lessons/index.json', import.meta.url), 'utf8')).lessons.map(lesson);
/** The right answer for any phase-1 exercise, derived from its data (used to play lessons perfectly). */
function right(ex) {
  switch (ex.type) {
    case 'choice': case 'listen-select': return ex.answer;
    case 'true-false': return { value: ex.answer, reason: ex.reason };
    case 'fill-blanks': return ex.blanks.map(b => b[0]);
    case 'reconstruct': return ex.answer.split(' ');
    case 'order': return ex.items.map((_, i) => i);
    case 'match': return ex.pairs.map((_, i) => i);
    case 'flashcard': return 'good';
    case 'dictation': return ex.say;
    case 'decision': return ex.choices.findIndex(c => c.quality === 'best');
    case 'chat-sim': case 'service-sim': case 'negotiation-sim': return ex.turns.map(t => t.replies.findIndex(r => r.quality === 'best'));
    case 'call-sim': return ex.turns.map(t => t.model);
  }
}
const WRONG = { choice: -1, 'listen-select': -1, 'true-false': { value: null }, 'fill-blanks': ['zzz'], reconstruct: ['no'], order: [], match: [], flashcard: 'again', dictation: 'nothing like it', decision: -1, 'chat-sim': [], 'service-sim': [], 'negotiation-sim': [], 'call-sim': ['no', 'no', 'no'] };

test('10 essential engines + 4 simulators are registered across families', () => {
  const types = listExercises().map(t => t.type);
  for (const t of ['choice', 'true-false', 'fill-blanks', 'reconstruct', 'order', 'match', 'flashcard', 'listen-select', 'dictation', 'decision', 'chat-sim', 'call-sim', 'service-sim', 'negotiation-sim']) assert.ok(types.includes(t), t);
  assert.ok(listExercises().every(t => t.title && t.description));
  assert.equal(getExercise('flashcard').graded, false);
});

test('registry rejects incomplete engines', () => {
  assert.throws(() => registerExercise({ type: 'X', title: 'x', category: 'comprension' }));
  assert.throws(() => registerExercise({ type: 'no-render', title: 'x', category: 'comprension', validate: () => [], check: () => ({}) }), /render/);
  assert.throws(() => registerExercise({ type: 'bad-cat', title: 'x', category: 'otra', validate() {}, check() {}, render() {} }));
});

test('real lessons validate and use all 10 engines each', () => {
  assert.ok(LESSONS.length >= 2);
  for (const l of LESSONS) {
    assert.deepEqual(validateLesson(l), [], l.id);
    if (['taller-mecanico', 'ventas-objecion-precio'].includes(l.id)) assert.equal(new Set(l.exercises.map(e => e.type)).size, 10, l.id);
  }
  const taller = LESSONS.find(l => l.id === 'taller-mecanico');
  assert.equal(taller.course, 'KELO English'); assert.equal(taller.section, 'Situaciones reales');
  assert.deepEqual(taller.exercises[0].options, ['My car doesn’t want.', 'My car won’t start.', 'My car is not walking.']);
  assert.ok(LESSONS.some(l => l.course === 'Ventas prácticas'));
});

test('schema reports readable errors', () => {
  const bad = { schema: 'kelo-learn/lesson@1', id: 'Bad Id', course: 'c', section: 's', title: 't', goal: 'g', minutes: 1, exercises: [
    { id: 'a', type: 'choice', prompt: 'p', options: ['x'], answer: 3, explain: 'e' },
    { id: 'a', type: 'nope', explain: 'e' },
    { id: 'b', type: 'fill-blanks', text: 'no blanks', blanks: [['x']], explain: '' },
    { id: 'c', type: 'decision', situation: 's', choices: [{ text: 'a', quality: 'ok', consequence: 'c' }, { text: 'b', quality: 'bad', consequence: 'c' }], explain: 'e' },
  ] };
  const errors = validateLesson(bad).join('\n');
  for (const m of ['id inválido', 'options', 'answer', 'id repetido', 'tipo desconocido', '___', 'explain', 'best']) assert.match(errors, new RegExp(m));
});

test('every engine grades right and wrong answers', () => {
  // Phase 5 engines have their own right/wrong table in kelo-learn-engines.test.mjs.
  const PHASE5 = new Set(['error-spot', 'explain', 'drag-drop', 'classify', 'hotspot', 'shadowing', 'minimal-pairs', 'speed-listening', 'mission', 'timed-answer', 'translate', 'build-dialogue', 'listen-answer', 'picture-word', 'sentence-transform', 'recall', 'spot-difference', 'label-diagram', 'slider', 'concept-map', 'chart-read', 'word-puzzle', 'process-cards', 'problem-solve', 'interview-sim', 'budget-sim', 'lab-sim', 'pronounce', 'voice-answer', 'intonation', 'free-chat', 'fact-check', 'incomplete-case', 'defend', 'teach-bot', 'transfer', 'cumulative', 'adaptive-exam', 'mastery-mission', 'pro-sim', 'cinematic-scene']);
  for (const l of LESSONS) for (const ex of l.exercises.filter(e => !PHASE5.has(e.type))) {
    const def = getExercise(ex.type);
    assert.equal(def.check(ex, right(ex)).correct, true, l.id + '/' + ex.id + ' right');
    assert.equal(def.check(ex, WRONG[ex.type]).correct, false, l.id + '/' + ex.id + ' wrong');
    assert.ok(def.check(ex, right(ex)).expected, 'expected text for feedback');
  }
});

test('engine details: accents, alternatives, tolerance, consequences', () => {
  const fill = { id: 'f', type: 'fill-blanks', text: '___ que sí', blanks: [['Entiendo', 'Comprendo']] };
  assert.equal(getExercise('fill-blanks').check(fill, ['comprendó']).correct, true);
  const rec = { id: 'r', answer: 'My car won’t start', alternatives: ['My car will not start'] };
  assert.equal(getExercise('reconstruct').check(rec, ['my', 'car', "won't", 'start']).correct, true);
  assert.equal(getExercise('reconstruct').check(rec, 'My car will not start'.split(' ')).correct, true);
  const dict = { say: 'When will it be ready?' };
  const near = getExercise('dictation').check(dict, 'when will it be redy');
  assert.equal(near.correct, true); assert.equal(near.near, true); assert.match(near.feedback, /Casi/);
  assert.equal(getExercise('dictation').check(dict, '').correct, false);
  assert.equal(getExercise('dictation').check(dict, 'when is it ready').correct, false);
  const taller = LESSONS.find(l => l.id === 'taller-mecanico'), hoy = taller.exercises.find(e => e.id === 'hoy');
  const ok = getExercise('decision').check(hoy, 1);
  assert.equal(ok.correct, false); assert.equal(ok.quality, 'ok'); assert.match(ok.consequence, /mañana/);
  assert.equal(getExercise('true-false').check({ answer: true, reason: 0, reasons: ['a', 'b'] }, { value: true, reason: 1 }).correct, false, 'right value, wrong reason');
});

test('text helpers', () => {
  assert.equal(normalize('  My car WON’T start!  '), "my car won't start");
  assert.equal(normalize('¿Caro comparado con qué?'), 'caro comparado con que');
  assert.equal(levenshtein('ready', 'redy'), 1);
  const s = seededShuffle([1, 2, 3, 4], 'x');
  assert.deepEqual(s, seededShuffle([1, 2, 3, 4], 'x'));
  assert.notDeepEqual(s, [1, 2, 3, 4]); assert.deepEqual([...s].sort(), [1, 2, 3, 4]);
});

test('runner: perfect run masters the lesson with real XP', () => {
  const l = LESSONS.find(x => x.id === 'taller-mecanico'), r = createRunner(l);
  assert.equal(l.id, 'taller-mecanico');
  while (!r.state().finished) { const res = r.submit(right(r.state().exercise)); assert.equal(res.correct, true); r.next(); }
  const s = r.summary();
  assert.equal(s.passed, true); assert.equal(s.mastery, 1); assert.equal(s.hearts, 5);
  assert.equal(s.xp, l.exercises.length * XP_FIRST_TRY); assert.deepEqual(s.weak, []);
  assert.equal(s.bestStreak, l.exercises.length);
  assert.ok(s.items.every(i => !('answers' in i)), 'typed answers are not part of the stored summary');
});

test('runner: wrong answer costs a heart, requeues once, retry earns less XP', () => {
  const l = LESSONS.find(x => x.id === 'taller-mecanico'), r = createRunner(l), first = r.state().exercise;
  const bad = r.submit(WRONG[first.type]);
  assert.equal(bad.correct, false); assert.equal(bad.heartLost, true); assert.equal(bad.hearts, 4); assert.equal(bad.requeued, true);
  assert.throws(() => r.submit(right(first)), /continuar/);
  r.next();
  assert.equal(r.state().total, l.exercises.length + 1);
  while (!r.state().finished) { const ex = r.state().exercise; const res = r.submit(right(ex)); if (ex.id === first.id) assert.equal(res.xpGained, XP_RETRY); r.next(); }
  const s = r.summary();
  assert.equal(s.weak.length, 1); assert.equal(s.firstTry, l.exercises.filter(e => getExercise(e.type).graded).length - 1, 'flashcards are not graded');
  assert.equal(s.xp, (l.exercises.length - 1) * XP_FIRST_TRY + XP_RETRY);
  assert.equal(s.passed, true, '8/9 ≥ 0.8');
});

test('runner: flashcard «Otra vez» never costs a heart; 0 hearts ends the lesson', () => {
  const l = LESSONS.find(x => x.id === 'taller-mecanico');
  const r = createRunner({ ...l, exercises: [l.exercises.find(e => e.type === 'flashcard')] });
  const res = r.submit('again'); assert.equal(res.heartLost, false); assert.equal(res.hearts, 5); assert.equal(res.requeued, true);
  const r2 = createRunner(l, { hearts: 2 });
  r2.submit(WRONG[r2.state().exercise.type]); r2.next();
  const last = r2.submit(WRONG[r2.state().exercise.type]);
  assert.equal(last.failed, true); r2.next();
  assert.equal(r2.state().finished, true); assert.equal(r2.summary().failed, true); assert.equal(r2.summary().passed, false);
});

test('progress: stored in the Academy guest state, best XP only, spaced review', () => {
  const now = Date.UTC(2026, 11, 8, 12);
  const base = { version: 1, lessons: {}, notes: {}, bookmarks: {}, last: null, activityDays: [] };
  const s1 = recordLesson(base, { lessonId: 'taller-mecanico', passed: true, mastery: 1, xp: 100 }, now);
  assert.equal(s1.learn.lessons['taller-mecanico'].mastered, true);
  assert.equal(s1.learn.lessons['taller-mecanico'].due, now + 86400000);
  assert.equal(s1.activityDays.length, 1);
  const s2 = recordLesson(s1, { lessonId: 'taller-mecanico', passed: true, mastery: 0.9, xp: 95 }, now + 1);
  assert.equal(s2.learn.lessons['taller-mecanico'].bestXp, 100); assert.equal(s2.learn.lessons['taller-mecanico'].best, 100);
  assert.equal(s2.learn.lessons['taller-mecanico'].due, now + 1 + 2 * 86400000);
  const s3 = recordLesson(s2, { lessonId: 'ventas-objecion-precio', passed: false, mastery: 0.5, xp: 40 }, now);
  const st = learnStats(s3, ['taller-mecanico', 'ventas-objecion-precio'], now + 86400000);
  assert.deepEqual([st.xp, st.mastered, st.due], [140, 1, ['ventas-objecion-precio']]);
  assert.deepEqual(s3.lessons, {}, 'Academy course progress untouched');
});

test('every lesson audio line has a generated clip', () => {
  const learn = collectSpeech().filter(i => i.why.startsWith('learn-'));
  assert.ok(learn.length >= 15);
  for (const i of learn) assert.ok(getSpeechClip(i.text, i.lang), 'clip for ' + i.text);
});
