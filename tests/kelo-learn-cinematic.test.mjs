// KELO Learn × Cinematic English: the `cinematic-scene` type (episode scenes played as a lesson) and the ONE XP
// counter shared by Academy and the interactive trainer (no saved progress is lost or double counted).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { getExercise, validateLesson, ENGINES_7, exerciseTemplate, blankLesson, listExercises, createRunner } from '../packages/kelo-learn/src/index.js';
import { learningStats, learnXp, academyXp, createStore, emptyProgress, lessonKey } from '../site/academy/engine.mjs';
import { recordLesson } from '../site/academy/learn/progress.mjs';
import { original } from '../site/academy/original.mjs';

const read = f => JSON.parse(readFileSync(new URL(f, import.meta.url), 'utf8'));
const lesson = read('../site/academy/learn/lessons/en-cine-ep01.json'), episode = read('../site/academy/cinematic-english/episodio-01.json');
const def = getExercise('cinematic-scene');

test('cinematic-scene is registered, single-tap and has a valid template', () => {
  assert.deepEqual(ENGINES_7.map(d => d.type), ['cinematic-scene']);
  assert.equal(def.instant, true); assert.ok(listExercises().length >= 55);
  assert.deepEqual(validateLesson({ ...blankLesson('t'), exercises: [exerciseTemplate('cinematic-scene')] }), []);
});

test('the lesson is generated from the real episode: every scene, option, consequence and phrase', () => {
  assert.deepEqual(validateLesson(lesson), []);
  assert.equal(lesson.exercises.length, episode.escenas.length); assert.equal(lesson.hearts, episode.mecanica.corazones);
  episode.escenas.forEach((s, i) => {
    const ex = lesson.exercises[i], opts = s.decision.opciones;
    assert.deepEqual(ex.options, opts.map(o => o.texto_en)); assert.deepEqual(ex.consequences, opts.map(o => o.consecuencia_es));
    assert.equal(ex.answer, opts.findIndex(o => o.correcta)); assert.equal(ex.phrase?.en, s.frase_ganada?.en);
    assert.equal(ex.dialogue?.en, s.dialogo?.texto_en);
  });
});

test('grading: right answer passes with the earned phrase, wrong shows the story consequence, timeout fails', () => {
  const ex = lesson.exercises[0];
  const ok = def.check(ex, ex.answer); assert.equal(ok.correct, true); assert.match(ok.feedback, /Frase ganada: Good morning/);
  const bad = def.check(ex, (ex.answer + 1) % ex.options.length); assert.equal(bad.correct, false); assert.ok(bad.feedback.includes(ex.consequences[(ex.answer + 1) % ex.options.length]));
  assert.match(def.check(ex, -1).feedback, /tiempo/); assert.equal(def.check(ex, -1).correct, false);
  const r = createRunner(lesson); while (r.state().exercise) { r.submit(r.state().exercise.answer); r.next(); }
  assert.equal(r.summary().passed, true);
});

test('validation catches authoring mistakes', () => {
  const t = exerciseTemplate('cinematic-scene');
  for (const bad of [{ narration: '', dialogue: undefined }, { options: ['a'] }, { answer: 9 }, { consequences: ['one'] }, { seconds: 1 }, { phrase: { en: 'x' } }, { dialogue: { who: 'A' } }]) assert.ok(def.validate({ ...t, ...bad }).length, JSON.stringify(bad));
});

test('one XP counter: Academy + episodes + trainer, nothing lost, nothing double counted', () => {
  const course = original[0], l0 = course.lessons[0];
  const old = { ...emptyProgress(), lessons: { [lessonKey(course, l0)]: { mastered: true } }, episodes: { t1e01: { passed: true, xpAwarded: 10 } } };
  assert.equal(learningStats(old, original).xp, 20, 'a state saved before the trainer existed keeps its XP');
  let s = recordLesson(old, { lessonId: 'en-cap-01', passed: true, mastery: 1, xp: 120, items: [] }, 1000);
  s = recordLesson(s, { lessonId: 'en-cine-ep01', passed: true, mastery: 0.9, xp: 100, items: [] }, 2000);
  s = recordLesson(s, { lessonId: 'en-cap-01', passed: true, mastery: 1, xp: 90, items: [] }, 3000); // replay with less XP: best run stays
  const st = learningStats(s, original);
  assert.deepEqual([st.academyXp, st.learnXp, st.xp], [20, 220, 240]); assert.equal(st.level, 1 + Math.floor(240 / 50));
  assert.equal(learnXp(s), 220); assert.equal(academyXp(s, original), 20);
  const rev = recordLesson(s, { lessonId: '__review__', passed: true, mastery: 1, xp: 30, items: [] }, 4000);
  assert.ok([learnXp(rev)].every(v => v === 220 || v === 250), 'review XP is counted once');
  assert.equal(learnXp({}), 0); assert.equal(learnXp({ learn: 'broken' }), 0);
});

test('Academy saves keep the trainer progress and the counter survives a reload', () => {
  const mem = new Map(), storage = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v) };
  const a = createStore(storage); a.save(recordLesson(a.get(), { lessonId: 'en-cap-01', passed: true, mastery: 1, xp: 77, items: [] }, 1));
  const b = createStore(storage); assert.equal(learningStats(b.get(), original).xp, 77);
  const course = original[0]; b.save({ ...b.get(), lessons: { ...b.get().lessons, [lessonKey(course, course.lessons[0])]: { mastered: true } } });
  assert.equal(learningStats(createStore(storage).get(), original).xp, 87);
});
