import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  readHabit,
  setRoutineAnchor,
  getRoutineAnchor,
  recordSpokenPhrase,
  phraseStrength,
} from '../site/academy/ganar-mas-habito.mjs';

function memStorage() {
  const m = {};
  return {
    getItem: k => (Object.prototype.hasOwnProperty.call(m, k) ? m[k] : null),
    setItem: (k, v) => { m[k] = String(v); },
  };
}

test('ancla de rutina diaria se guarda y se lee limpiamente', () => {
  const st = memStorage();
  assert.equal(getRoutineAnchor(st), null);
  setRoutineAnchor(st, 'bus');
  assert.equal(getRoutineAnchor(st)?.id, 'bus');
  setRoutineAnchor(st, 'invalido');
  assert.equal(getRoutineAnchor(st), null);
});

test('contador real de frases habladas y memoria por frase', () => {
  const st = memStorage();
  const t0 = 1_700_000_000_000;
  recordSpokenPhrase(st, 'How can I help you today?', t0);
  recordSpokenPhrase(st, 'How can I help you today?', t0 + 1000);
  const h = readHabit(st);
  assert.equal(h.spokenCount, 2);
  assert.equal(h.phraseMemory['How can I help you today?'].reps, 2);
});

test('medidor de fuerza de memoria decae de forma honesta según días transcurridos', () => {
  const now = 1_700_000_000_000;
  assert.equal(phraseStrength(null, now).tone, 'due');
  assert.equal(phraseStrength({ reps: 1, lastAt: now - 3600_000 }, now).pct, 100);
  assert.equal(phraseStrength({ reps: 1, lastAt: now - 3 * 86400_000 }, now).pct, 70);
  assert.equal(phraseStrength({ reps: 1, lastAt: now - 7 * 86400_000 }, now).pct, 40);
});

test('regresión cierre de lección: .gmr-close y .gmh-anchor permanecen visibles fuera del desplegable recap', () => {
  const player = readFileSync('site/academy/ganar-mas-player.mjs', 'utf8');
  assert.ok(player.includes('.gmr-close,.gmh-anchor,.gmh-close-spoken'));
});

test('sonido de cofre y shadowing presentes en ganar-mas-audio.mjs y cache-bust habito-1 aplicado', () => {
  const audio = readFileSync('site/academy/ganar-mas-audio.mjs', 'utf8');
  const html = readFileSync('site/academy/index.html', 'utf8');
  const app = readFileSync('site/academy/app.mjs', 'utf8');
  assert.ok(audio.includes("name === 'chest'"));
  assert.ok(audio.includes("name === 'shadow'"));
  assert.ok(html.includes('ganar-mas-pro.css?v=habito-1'));
  assert.ok(html.includes('app.mjs?v=habito-1'));
  assert.ok(app.includes('ganar-mas-ui.mjs?v=habito-1'));
  assert.ok(app.includes('ganar-mas-player.mjs?v=habito-1'));
});
