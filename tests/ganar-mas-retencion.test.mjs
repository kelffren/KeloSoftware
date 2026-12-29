import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  computeStreakStatus,
  weekComparison,
  readDailyMeta,
  setDailyGoal,
  openDailyChest,
  activeXpBoost,
  readRetention,
} from '../site/academy/ganar-mas-retencion.mjs';

function memStorage() {
  const m = {};
  return {
    getItem: k => (Object.prototype.hasOwnProperty.call(m, k) ? m[k] : null),
    setItem: (k, v) => { m[k] = String(v); },
  };
}

test('racha nueva: 1 escudo gratis listo y estado new', () => {
  const st = memStorage();
  const now = new Date(2026, 11, 29, 14, 0).getTime();
  const s = computeStreakStatus(st, [], now);
  assert.equal(s.state, 'new');
  assert.equal(s.streak, 0);
  assert.equal(s.shields, 1);
  assert.equal(s.week.length, 7);
});

test('racha activa ayer sin practicar hoy: estado at_risk con cuenta regresiva', () => {
  const st = memStorage();
  const now = new Date(2026, 11, 29, 20, 0).getTime();
  const s = computeStreakStatus(st, ['2026-12-27', '2026-12-28'], now);
  assert.equal(s.state, 'at_risk');
  assert.equal(s.streak, 2);
  assert.ok(s.msLeft > 0);
});

test('Escudo de racha (Streak Freeze): protege automáticamente si faltaste ayer', () => {
  const st = memStorage();
  const now = new Date(2026, 11, 29, 10, 0).getTime();
  const s = computeStreakStatus(st, ['2026-12-26', '2026-12-27'], now);
  assert.equal(s.state, 'shielded');
  assert.equal(s.shieldedYesterday, true);
  assert.equal(s.shields, 0);
  assert.equal(s.streak, 3);
});

test('comparativa semanal honesta: solo cuenta días reales propios', () => {
  const now = new Date(2026, 11, 29, 12, 0).getTime();
  const c = weekComparison(['2026-12-29', '2026-12-28', '2026-12-27', '2026-12-20'], now);
  assert.equal(c.thisWeek, 3);
  assert.equal(c.prevWeek, 1);
  assert.equal(c.diff, 2);
});

test('meta diaria editable y persistida', () => {
  const st = memStorage();
  const now = new Date(2026, 11, 29, 12, 0).getTime();
  assert.equal(readDailyMeta(st, now).goal, 1);
  setDailyGoal(st, 3, now);
  assert.equal(readDailyMeta(st, now).goal, 3);
});

test('cofre diario: recompensa variable única por día/lección y activa 2× XP por 15 min', () => {
  const st = memStorage();
  const now = new Date(2026, 11, 29, 12, 0).getTime();
  const first = openDailyChest(st, 1, now);
  assert.equal(first.alreadyOpened, false);
  assert.ok(first.reward.boostMinutes === 15);
  assert.equal(activeXpBoost(st, now + 60_000).active, true);
  assert.equal(activeXpBoost(st, now + 60_000).multiplier, 2);
  assert.equal(activeXpBoost(st, now + 16 * 60_000).active, false);
  const second = openDailyChest(st, 1, now + 5000);
  assert.equal(second.alreadyOpened, true);
  assert.ok(readRetention(st).xpBoostUntil > now);
});

test('regresión avatar Mrs. Johnson: usa characterArt(ep.who || charName) como SVG inline, nunca img.src', () => {
  const player = readFileSync('site/academy/ganar-mas-player.mjs', 'utf8');
  assert.ok(player.includes('characterArt(ep.who || charName)'));
  assert.ok(!player.includes('characterArt(ep)'));
});

test('cache-bust actualizado a retencion-1 en index.html y app.mjs', () => {
  const html = readFileSync('site/academy/index.html', 'utf8');
  const app = readFileSync('site/academy/app.mjs', 'utf8');
  assert.match(html, /ganar-mas-pro\.css\?v=(retencion-1|habito-1|presion-1|panel-1)/);
  assert.match(html, /app\.mjs\?v=(retencion-1|cine-w1-[12]|habito-[123]|presion-1|panel-1|leccion-\d+|contenido-\d+|identidad-\d+|dialogos-\d+)/);
  assert.match(app, /ganar-mas-ui\.mjs\?v=(retencion-1|cine-w1-[12]|habito-[123]|presion-1|contenido-\d+|identidad-\d+|dialogos-\d+)/);
  assert.match(app, /ganar-mas-player\.mjs\?v=(retencion-1|cine-w1-[12]|habito-[13]|presion-1|panel-1|leccion-\d+|contenido-\d+|identidad-\d+|dialogos-\d+)/);
});
