import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  isRelaxedMode,
  setRelaxedMode,
  computeQuestionSeconds,
  comboMultiplier,
  triggerFailImpact,
  createMissedQueue,
  readLightningRecord,
  saveLightningRecord,
  mountQuestionTimer,
} from '../site/academy/ganar-mas-presion.mjs';

function memStorage() {
  const m = {};
  return {
    getItem: k => (Object.prototype.hasOwnProperty.call(m, k) ? m[k] : null),
    setItem: (k, v) => { m[k] = String(v); },
  };
}

test('modo relajado apagado por defecto y persistido en localStorage', () => {
  const st = memStorage();
  assert.equal(isRelaxedMode(st), false);
  setRelaxedMode(true, st);
  assert.equal(isRelaxedMode(st), true);
  setRelaxedMode(false, st);
  assert.equal(isRelaxedMode(st), false);
});

test('tiempo adaptativo: generoso en días 1-3 y audio, ajustado por precisión reciente', () => {
  const day1Text = computeQuestionSeconds({ dayN: 1, isAudio: false, recentAccuracy: 0.75 });
  const day1Audio = computeQuestionSeconds({ dayN: 1, isAudio: true, recentAccuracy: 0.75 });
  const day5Text = computeQuestionSeconds({ dayN: 5, isAudio: false, recentAccuracy: 0.75 });
  const day5Fast = computeQuestionSeconds({ dayN: 5, isAudio: false, recentAccuracy: 0.95 });
  const day5Help = computeQuestionSeconds({ dayN: 5, isAudio: false, recentAccuracy: 0.4 });
  assert.ok(day1Text > day5Text);
  assert.equal(day1Audio - day1Text, 4);
  assert.ok(day5Fast < day5Text);
  assert.ok(day5Help > day5Text);
  assert.ok(day5Fast >= 8 && day1Audio <= 24);
});

test('multiplicador de combo: x2, x3 y x5 visibles', () => {
  assert.equal(comboMultiplier(0), 1);
  assert.equal(comboMultiplier(1), 1);
  assert.equal(comboMultiplier(2), 2);
  assert.equal(comboMultiplier(3), 3);
  assert.equal(comboMultiplier(4), 3);
  assert.equal(comboMultiplier(5), 5);
  assert.equal(comboMultiplier(8), 5);
});

test('fallo con impacto respeta error suave en Día 1 y modo relajado', () => {
  const st = memStorage();
  const d1 = triggerFailImpact({ root: null, host: null, dayN: 1, hadCombo: true, storage: st });
  assert.equal(d1.mode, 'soft-day1');
  assert.equal(d1.glass, false);
  assert.equal(d1.shook, false);

  const d2 = triggerFailImpact({ root: null, host: null, dayN: 2, hadCombo: true, storage: st });
  assert.equal(d2.mode, 'impact');
  assert.equal(d2.glass, true);

  setRelaxedMode(true, st);
  const rel = triggerFailImpact({ root: null, host: null, dayN: 2, hadCombo: true, storage: st });
  assert.equal(rel.mode, 'relaxed');
  assert.equal(rel.glass, false);
  assert.equal(rel.shook, false);
});

test('modo relajado desactiva la barra de tiempo por pregunta', () => {
  const st = memStorage();
  setRelaxedMode(true, st);
  const handle = mountQuestionTimer({ host: {}, totalSeconds: 12, storage: st });
  assert.equal(handle.active, false);
});

test('cola Salva tu puntuación deduplica preguntas y asigna XP recuperable', () => {
  const q = createMissedQueue();
  assert.equal(q.add({ prompt: 'P1', options: ['a', 'b'], correct: 0 }), true);
  assert.equal(q.add({ prompt: 'P1', options: ['a', 'b'], correct: 0 }), false);
  assert.equal(q.add({ prompt: 'P2', options: ['a', 'b'], correct: 1 }), true);
  assert.equal(q.size, 2);
  assert.equal(q.list()[0].xpRecover, 5);
});

test('ronda relámpago guarda récord personal y detecta cuando se bate', () => {
  const st = memStorage();
  assert.equal(readLightningRecord(st).best, 0);
  const r1 = saveLightningRecord(4, st);
  assert.equal(r1.beaten, true);
  assert.equal(r1.best, 4);
  const r2 = saveLightningRecord(3, st);
  assert.equal(r2.beaten, false);
  assert.equal(r2.best, 4);
  const r3 = saveLightningRecord(7, st);
  assert.equal(r3.beaten, true);
  assert.equal(r3.prevBest, 4);
  assert.equal(r3.best, 7);
});

test('integración cache-bust presion-1, reduced-motion y Yo sin tocar UI Pro', () => {
  const html = readFileSync('site/academy/index.html', 'utf8');
  const app = readFileSync('site/academy/app.mjs', 'utf8');
  const css = readFileSync('site/academy/ganar-mas-pro.css', 'utf8');
  const juego = readFileSync('site/academy/ganar-mas-juego.mjs', 'utf8');
  const player = readFileSync('site/academy/ganar-mas-player.mjs', 'utf8');
  assert.ok(html.includes('ganar-mas-pro.css?v=presion-1'));
  assert.ok(html.includes('app.mjs?v=presion-1'));
  assert.ok(app.includes('ganar-mas-ui.mjs?v=presion-1'));
  assert.ok(app.includes('ganar-mas-player.mjs?v=presion-1'));
  assert.ok(juego.includes('renderRelaxedToggle'));
  assert.ok(player.includes('.gmp-lightning'));
  assert.ok(css.includes('prefers-reduced-motion: reduce'));
});
