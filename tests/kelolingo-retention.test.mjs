// Regresiones de continuidad. Ejecutar con node --test tests/kelolingo-retention.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../site/lingo/engine.mjs';
import { COURSE } from '../site/lingo/content.mjs';
import { dailyRingHTML } from '../site/lingo/render.mjs';

const lesson = COURSE.units[0].lessons[0];
const first = lesson.exercises[0];
const now = new Date(2026, 2, 7, 23, 45);
const tomorrow = new Date(2026, 2, 8, 9);

test('la corrección inmediata no consume el repaso del día siguiente, incluso al cambiar la hora', () => {
  const s = E.freshState(now);
  E.recordAnswer(s, first, false, { now });
  E.recordAnswer(s, first, true, { now });
  assert.equal(s.errors[first.id].level, 0);
  assert.deepEqual(E.dueReviews(s, tomorrow), [first.id]);
  E.recordAnswer(s, first, true, { now: tomorrow, practice: true });
  assert.equal(s.errors[first.id].due, '2026-03-11');
});

test('al abrir mañana se reinician aciertos y XP diarios sin regalar racha', () => {
  const s = E.freshState(now);
  s.goalCount = 5;
  for (const ex of lesson.exercises.slice(0, 5)) E.recordAnswer(s, ex, true, { now });
  assert.match(dailyRingHTML(s), /Meta cumplida/);
  const loaded = E.loadState({ getItem: () => JSON.stringify(s) }, tomorrow);
  assert.equal(loaded.xp, 50);
  assert.equal(loaded.streak, 1);
  assert.equal(loaded.xpToday, 0);
  assert.match(dailyRingHTML(loaded), /0 de 5 aciertos/);
  E.recordAnswer(loaded, first, true, { now: tomorrow, practice: true });
  assert.equal(loaded.correctToday, 1);
  assert.equal(loaded.streak, 2);
});

test('el punto de retorno conserva fallos, cola, combo y premios tras serializar', () => {
  const s = E.freshState(now);
  const queue = [...lesson.exercises.map(e => e.id), first.id];
  E.checkpoint(s, { lessonId: lesson.id, queue, index: 1, xp: 10, combo: 1,
    correctFirst: 1, missionGems: 5, failedIds: new Set([first.id]) });
  const saved = JSON.parse(JSON.stringify(s));
  const result = E.resumeLesson(saved, lesson);
  assert.equal(result.index, 2);
  assert.deepEqual(result.queue, queue);
  assert.equal(result.missionGems, 5);
  assert.ok(result.failedIds.has(first.id));
  assert.equal(result.errors[0], first);
  assert.equal(E.resumeLesson(saved, COURSE.units[0].lessons[1]), null);
  saved.resume.queue[0] = 'desconocido';
  assert.equal(E.resumeLesson(saved, lesson), null);
});

test('el abono automático no vuelve a pagar al navegar o recargar', () => {
  const s = E.freshState(now);
  const m = E.dailyMissions(s, now)[0];
  m.done = true;
  const before = s.gems;
  assert.equal(E.collectRewards(s, now), m.reward);
  assert.equal(E.collectRewards(s, now), 0);
  assert.equal(s.gems, before + m.reward);
});

test('la liga no admite XP negativos al importar una semana anterior', () => {
  const s = E.freshState(now);
  s.xpByWeek[E.leagueTable(s, now).week] = -15;
  assert.ok(E.leagueTable(s, now).rows.every(r => r.xp >= 0));
});
