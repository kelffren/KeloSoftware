// Pruebas del contrato v3 de KeloLingo (motor + currículo + migración). Reemplaza la suite del port antiguo
// (COURSES / LEGACY_CHALLENGES ya no existen). Ejecutar: node --test tests/lingo.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as E from '../site/lingo/engine.mjs';
import { COURSE, ALL_LESSONS, ALL_EXERCISES, MEMORY_ROUNDS, validateCourse, checkAnswer } from '../site/lingo/content.mjs';

const mem = (init = {}) => { const m = new Map(Object.entries(init)); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), m }; };

test('currículo v3: 34 unidades, 136 lecciones, 1534 ejercicios resolubles y sin problemas de validación', () => {
  assert.deepEqual(validateCourse(COURSE), []);
  assert.equal(COURSE.units.length, 34);
  assert.equal(ALL_LESSONS.length, 136);
  assert.equal(ALL_EXERCISES.length, 1534);
  assert.equal(MEMORY_ROUNDS.length, 89);
  assert.equal(new Set(ALL_EXERCISES.map(e => e.id)).size, ALL_EXERCISES.length, 'ids únicos');
});

test('la primera lección está activa y las demás bloqueadas; terminarla desbloquea la siguiente', () => {
  const s = E.freshState();
  let st = E.lessonStates(COURSE, s);
  assert.equal(st[0].state, 'current');
  assert.equal(st[1].state, 'locked');
  const lesson = ALL_LESSONS[0];
  E.completeLesson(s, lesson, { perfect: true, practice: false, now: new Date() });
  st = E.lessonStates(COURSE, s);
  assert.equal(st[0].state, 'done');
  assert.equal(st[1].state, 'current');
});

test('fallar quita un corazón fuera de práctica y manda el ejercicio a repaso', () => {
  const s = E.freshState();
  const ex = ALL_EXERCISES[0];
  const r = E.recordAnswer(s, ex, false, { practice: false, now: new Date() });
  assert.ok(r.heartLost);
  assert.equal(s.hearts, E.MAX_HEARTS - 1);
  assert.ok(s.errors[ex.id]);
  const p = E.recordAnswer(s, ex, false, { practice: true, now: new Date() });
  assert.ok(!p.heartLost, 'en práctica no se pierden corazones');
});

test('XP: +10 la primera vez y +2 al repetir', () => {
  const s = E.freshState(); const ex = ALL_EXERCISES[1];
  assert.equal(E.recordAnswer(s, ex, true, { now: new Date() }).xpGained, E.XP_PER_EXERCISE);
  assert.equal(E.recordAnswer(s, ex, true, { now: new Date() }).xpGained, E.XP_REPEAT);
});

test('persistencia y migración: guarda, recarga y rescata XP/corazones de kelo-lingo-v2 sin lanzar con basura', () => {
  const store = mem();
  const s = E.freshState(); s.xp = 40; s.gems = 33;
  assert.ok(E.saveState(store, s));
  const back = E.loadState(store);
  assert.equal(back.xp, 40); assert.equal(back.gems, 33);
  const old = E.loadState(mem({ 'kelo-lingo-v2': JSON.stringify({ v: 2, points: 20, hearts: 3, streak: 4 }) }));
  assert.equal(old.hearts, 3);
  const junk = E.loadState(mem({ 'kelolingo-v3': '{no json' }));
  assert.equal(junk.hearts, E.MAX_HEARTS);
  const bad = E.loadState(mem({ 'kelolingo-v3': JSON.stringify({ v: 3, hearts: 99, xp: -4 }) }));
  assert.equal(bad.hearts, E.MAX_HEARTS); assert.equal(bad.xp, 0);
});

test('checkAnswer valida todos los tipos con su respuesta correcta', () => {
  for (const ex of ALL_EXERCISES) {
    if (ex.options) assert.ok(checkAnswer(ex, ex.options.findIndex(o => o.correct)), ex.id);
    else if (ex.type === 'TRUE_FALSE') assert.ok(checkAnswer(ex, ex.answer), ex.id);
    else if (ex.type === 'LISTEN_WRITE' || ex.type === 'TRANSLATE_WRITE') assert.ok(checkAnswer(ex, ex.answer), ex.id);
    else if (ex.type === 'MATCH') assert.ok(checkAnswer(ex, ex.pairs.map(p => p.es)), ex.id);
  }
});

test('atribución MIT conservada y sin pagos en KeloLingo', () => {
  assert.match(readFileSync(new URL('../site/lingo/LICENSE-DUOLINGO-CLONE-MIT.txt', import.meta.url), 'utf8'), /MIT License/);
  const src = ['main.mjs', 'render.mjs', 'engine.mjs'].map(f => readFileSync(new URL('../site/lingo/' + f, import.meta.url), 'utf8')).join('\n');
  assert.doesNotMatch(src, /stripe|paypal|checkout\.session/i);
});
