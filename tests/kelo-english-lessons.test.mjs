// KELO English capítulos 1–10 jugables (scripts/build-kelo-english-lessons.py → site/academy/learn/lessons/en-cap-NN.json).
// Comprueba: generador en sincronía, lecciones válidas en ritmo rápido, frases núcleo del mapa presentes, turnos
// de habla, audio pregenerado y que se pueden dominar respondiendo bien.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { validateLesson, createRunner, getExercise } from '../packages/kelo-learn/src/index.js';
import { getSpeechClip } from '../packages/kelo-visual/src/speech.js';
import { collectSpeech } from '../scripts/visual/collect-speech.mjs';
import { words } from '../packages/kelo-learn/src/text.js';

const root = new URL('../', import.meta.url);
const read = p => JSON.parse(readFileSync(new URL(p, root), 'utf8'));
const cur = read('content/kelo-english/curriculum.json');
const lessons = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(n => read('site/academy/learn/lessons/en-cap-' + String(n).padStart(2, '0') + '.json'));

const right = ex => ({
  'listen-select': () => ex.answer, choice: () => ex.answer, 'speed-listening': () => ex.answer,
  shadowing: () => ({ self: 'good' }), match: () => ex.pairs.map((_, i) => i),
  'fill-blanks': () => ex.blanks.map(b => b[0]), reconstruct: () => words(ex.answer),
  'error-spot': () => ex.errors, 'minimal-pairs': () => ex.rounds.map(r => r.play),
  'chat-sim': () => ex.turns.map(t => t.replies.findIndex(r => r.quality === 'best')), mission: () => ex.turns.map(t => t.replies.findIndex(r => r.quality === 'best')),
  'call-sim': () => ex.turns.map(t => t.model), 'service-sim': () => ex.turns.map(t => t.replies.findIndex(r => r.quality === 'best')),
  classify: () => ex.items.map(i => i.category), 'picture-word': () => ex.answer, 'listen-answer': () => ex.answer, 'timed-answer': () => ex.answer,
  translate: () => words(ex.answer), 'sentence-transform': () => words(ex.answer), 'build-dialogue': () => ex.lines.map((_, i) => i),
}[ex.type])();

test('generator output is in sync with the course map', () => {
  const out = execFileSync('python3', ['scripts/build-kelo-english-lessons.py', '--check'], { cwd: root, encoding: 'utf8' });
  assert.match(out, /OK 10 lecciones/);
  const idx = read('site/academy/learn/lessons/index.json').lessons;
  assert.deepEqual(idx.slice(0, 10), lessons.map(l => l.id));
});

test('chapters 1–10: valid, rapid, one action per step, speak aloud, core phrases of the map', () => {
  for (const l of lessons) {
    const ch = cur.chapters.find(c => c.n === l.chapter.n);
    assert.deepEqual(validateLesson(l), [], l.id);
    assert.equal(l.pace, 'rapid'); assert.equal(l.goal, ch.canDo); assert.equal(l.chapter.next, ch.cliffhanger);
    assert.ok(l.exercises.length >= 12 && l.exercises.length <= 20, l.id + ' micro-steps');
    assert.ok(l.exercises.filter(e => e.type === 'shadowing').length >= 3, l.id + ' talk aloud');
    assert.ok(l.exercises.some(e => ['chat-sim', 'call-sim', 'service-sim', 'mission'].includes(e.type)), l.id + ' simulation');
    // t64u: no step needs more than 4 taps to decide (except the simulation, one tap per turn).
    for (const e of l.exercises) assert.ok((e.options?.length || 0) <= 3 && (e.rounds?.length || 0) <= 4 && (e.pairs?.length || 0) <= 4, l.id + '/' + e.id);
    if (![5, 10].includes(l.chapter.n)) {
      const text = JSON.stringify(l.exercises).replace(/seven one eight, five five five, zero one four two/g, '718-555-0142');
      for (const p of ch.corePhrases) assert.ok(text.includes(JSON.stringify(p).slice(1, -1)) || text.includes(p.replace("'", '\\u0027')), l.id + ' uses «' + p + '»');
    }
  }
});

test('every chapter can be mastered by answering right', () => {
  for (const l of lessons) {
    const r = createRunner(l);
    while (r.state().exercise) { const ex = r.state().exercise; assert.equal(r.submit(right(ex)).correct, true, l.id + '/' + ex.id); r.next(); }
    const s = r.summary(); assert.equal(s.passed, true, l.id); assert.ok(s.xp > 0);
  }
});

test('all audio of chapters 1–10 is pre-generated (gTTS)', () => {
  const need = collectSpeech().filter(i => /^en-cap-/.test(i.course));
  assert.ok(need.length >= 50, 'phrases ' + need.length);
  for (const i of need) assert.ok(getSpeechClip(i.text, i.lang), 'clip: ' + i.text);
  for (const l of lessons) for (const ex of l.exercises) if (ex.type === 'call-sim') assert.ok(getExercise('call-sim').validate(ex).length === 0);
});

test('chapter 10 is the unit-1 boss: 3 hearts, certificate only on a real pass', async () => {
  const { recordLesson } = await import('../site/academy/learn/progress.mjs');
  const boss = lessons[9];
  assert.equal(boss.hearts, 3); assert.equal(boss.certificate.id, 'kelo-english-unidad-1');
  assert.ok(boss.exercises.find(e => e.type === 'mission').turns.length >= 6, 'two-minute conversation');
  const fail = recordLesson({}, { lessonId: boss.id, passed: false, mastery: 0.5, xp: 40, items: [] }, 1000, boss);
  assert.deepEqual(fail.learn.certificates, {});
  const win = recordLesson(fail, { lessonId: boss.id, passed: true, mastery: 0.9, xp: 150, items: [] }, 2000, boss);
  assert.equal(win.learn.certificates['kelo-english-unidad-1'].at, 2000);
  const again = recordLesson(win, { lessonId: boss.id, passed: true, mastery: 1, xp: 160, items: [] }, 3000, boss);
  assert.equal(again.learn.certificates['kelo-english-unidad-1'].at, 2000, 'earned once');
});
