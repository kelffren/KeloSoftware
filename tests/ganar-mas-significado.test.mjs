import test from 'node:test';
import assert from 'node:assert/strict';
import {
  GOALS,
  readMeta,
  writeMeta,
  formatTargetDate,
  computeGoalProgress,
  TODAY_LEARNED,
  buildWeeklySimulator,
  readSimScores,
  writeSimScore,
} from '../site/academy/ganar-mas-significado.mjs';
import { OFICIOS, readOficio } from '../site/academy/ganar-mas-oficios.mjs';

function memStorage() {
  const m = new Map();
  return {
    getItem: k => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, String(v)),
    removeItem: k => m.delete(k),
  };
}

test('writeMeta y readMeta guardan meta, oficio sincronizado y fecha a 30 días', () => {
  const st = memStorage();
  assert.equal(readMeta(st), null);
  const saved = writeMeta(st, { goalId: 'entrevista', oficioId: 'construccion', targetDateIso: '2027-01-28' });
  assert.equal(saved.goalId, 'entrevista');
  assert.equal(saved.oficioId, 'construccion');
  assert.equal(readOficio(st), 'construccion');
  const back = readMeta(st);
  assert.deepEqual(back.goalId, 'entrevista');
  assert.equal(formatTargetDate(back.targetDateIso), '28 ene 2027');
});

test('computeGoalProgress calcula porcentaje acotado entre 0 y 100', () => {
  assert.equal(computeGoalProgress(0, 30), 0);
  assert.equal(computeGoalProgress(15, 30), 50);
  assert.equal(computeGoalProgress(30, 30), 100);
  assert.equal(computeGoalProgress(99, 30), 100);
});

test('TODAY_LEARNED cubre los 30 días con aprendizajes concretos', () => {
  assert.equal(GOALS.length, 5);
  for (let d = 1; d <= 30; d++) {
    assert.equal(typeof TODAY_LEARNED[d], 'string');
    assert.ok(TODAY_LEARNED[d].length > 15, 'Día ' + d + ' demasiado corto');
  }
});

test('buildWeeklySimulator genera 3 turnos válidos para las 4 semanas y los 7 oficios', () => {
  for (const o of OFICIOS) {
    for (let wk = 1; wk <= 4; wk++) {
      const sim = buildWeeklySimulator(wk, o.id);
      assert.equal(sim.week, wk);
      assert.equal(sim.turns.length, 3);
      for (const t of sim.turns) {
        assert.ok(t.prompt && t.promptEs && t.model);
        assert.equal(t.options.length, 3);
      }
    }
  }
});

test('writeSimScore guarda mejor nota y detecta primera vez', () => {
  const st = memStorage();
  const r1 = writeSimScore(st, 1, 67);
  assert.equal(r1.firstTime, true);
  assert.equal(r1.best, 67);
  const r2 = writeSimScore(st, 1, 100);
  assert.equal(r2.firstTime, false);
  assert.equal(r2.best, 100);
  const r3 = writeSimScore(st, 1, 50);
  assert.equal(r3.best, 100);
  assert.equal(readSimScores(st)[1].best, 100);
});
