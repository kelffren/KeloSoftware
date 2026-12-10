// Pruebas del paquete «80 MEJORAS A LA EXPERIENCIA» — lógica pura de exp.mjs.
// Se prueba con un storage falso en memoria: nada de DOM, nada de red.
// Ejecutar: node --test tests/pvp-exp.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  HISTORY_KEY, SERIES_KEY,
  loadHistory, loadSeries, seriesFor, recordMatch, clearHistory,
  frequentRivals, personalRecords, weekSummary, dayStreak,
  milestonesStatus, validateNickname, nextBackoffMs, pollIntervalFor,
  pushErrorLog, pushFeed, outcomeOf,
  shareInviteText, shareResultText, resultCardText, titleForState,
} from '../site/academy/time-rush/exp.mjs';

/** localStorage mínimo en memoria (misma forma: getItem/setItem). */
function fakeStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => { map.set(k, String(v)); },
    _map: map,
  };
}
const match = (over = {}) => ({
  at: 1_700_000_000_000, mode: 'battle', rival: 'María',
  myScore: 500, rivalScore: 300, outcome: 'win', bestCombo: 4,
  suddenDeath: false, mistakes: [], ...over,
});

test('recordMatch guarda la partida y la serie crece con cada resultado', () => {
  const st = fakeStorage();
  recordMatch(st, match());
  recordMatch(st, match({ outcome: 'lose', myScore: 200, rivalScore: 700 }));
  recordMatch(st, match({ outcome: 'draw', myScore: 400, rivalScore: 400 }));
  assert.equal(loadHistory(st).length, 3);
  assert.deepEqual(seriesFor(st, 'María'), { w: 1, l: 1, d: 1, lastAt: 1_700_000_000_000 });
  assert.deepEqual(seriesFor(st, 'Nadie'), { w: 0, l: 0, d: 0 });
});

test('el historial se queda en las últimas 20 partidas', () => {
  const st = fakeStorage();
  for (let i = 0; i < 25; i++) recordMatch(st, match({ at: 1000 + i, myScore: i }));
  const h = loadHistory(st);
  assert.equal(h.length, 20);
  assert.equal(h[0].myScore, 24); // la más reciente primero
  assert.equal(h[19].myScore, 5);
});

test('los hitos se celebran una sola vez y reflejan hechos reales', () => {
  const st = fakeStorage();
  const r1 = recordMatch(st, match());
  assert.deepEqual(r1.newMilestones.map((m) => m.id), ['first-win']);
  const r2 = recordMatch(st, match());
  assert.deepEqual(r2.newMilestones, []); // ya celebrado: no se repite
  const st2 = fakeStorage();
  for (let i = 0; i < 10; i++) recordMatch(st2, match({ outcome: i < 5 ? 'win' : 'lose' }));
  const status = Object.fromEntries(milestonesStatus(loadHistory(st2)).map((m) => [m.id, m.done]));
  assert.deepEqual(status, { 'first-win': true, 'ten-games': true, 'five-wins': true, 'sd-win': false });
  recordMatch(st2, match({ suddenDeath: true }));
  assert.equal(milestonesStatus(loadHistory(st2)).find((m) => m.id === 'sd-win').done, true);
});

test('récords personales: totales, mejor puntaje/combo y por modalidad', () => {
  const st = fakeStorage();
  recordMatch(st, match({ mode: 'battle', myScore: 900, bestCombo: 7 }));
  recordMatch(st, match({ mode: 'race', outcome: 'lose', myScore: 1200, bestCombo: 3 }));
  const rec = personalRecords(loadHistory(st));
  assert.equal(rec.games, 2); assert.equal(rec.wins, 1); assert.equal(rec.losses, 1);
  assert.equal(rec.bestScore, 1200); assert.equal(rec.bestCombo, 7);
  assert.equal(rec.byMode.battle.bestScore, 900);
  assert.equal(rec.byMode.race.games, 1);
});

test('rivales frecuentes ordenados y resumen semanal con reloj falso', () => {
  const st = fakeStorage();
  const now = 1_700_000_000_000;
  recordMatch(st, match({ rival: 'Ana', at: now - 1000 }));
  recordMatch(st, match({ rival: 'Ana', at: now - 2000, outcome: 'lose' }));
  recordMatch(st, match({ rival: 'Luis', at: now - 3000 }));
  recordMatch(st, match({ rival: 'Luis', at: now - 40 * 24 * 3600 * 1000 })); // hace 40 días: fuera de la semana
  const fr = frequentRivals(st);
  assert.equal(fr[0].name, 'Ana'); assert.equal(fr[0].games, 2);
  assert.deepEqual(weekSummary(loadHistory(st), now), { games: 3, wins: 2 });
});

test('racha de días: hoy cuenta, ayer mantiene, hueco rompe', () => {
  const day = 24 * 3600 * 1000;
  const today = 100 * day + 5000;
  const h = [
    { at: today }, { at: today - day }, { at: today - 2 * day }, // 3 seguidos
    { at: today - 4 * day }, // hueco en -3
  ];
  assert.equal(dayStreak(h, today), 3);
  assert.equal(dayStreak([{ at: today - day }], today), 1); // hoy sin jugar: vive la de ayer
  assert.equal(dayStreak([], today), 0);
});

test('clearHistory lo borra todo (historial, series e hitos vistos)', () => {
  const st = fakeStorage();
  recordMatch(st, match());
  clearHistory(st);
  assert.deepEqual(loadHistory(st), []);
  assert.deepEqual(loadSeries(st), {});
  const r = recordMatch(st, match());
  assert.deepEqual(r.newMilestones.map((m) => m.id), ['first-win']); // se puede volver a celebrar
});

test('el apodo se valida sin bloquear: vacío avisa, largo se recorta', () => {
  assert.equal(validateNickname('  Ana  María ').name, 'Ana María');
  assert.equal(validateNickname('  Ana  María ').warning, null);
  assert.match(validateNickname('').warning, /Invitado/);
  const long = validateNickname('x'.repeat(40));
  assert.equal(long.name.length, 24);
  assert.match(long.warning, /recortado/);
});

test('backoff 1s/2s/4s con tope y poll adaptativo por estado', () => {
  assert.equal(nextBackoffMs(0), 0);
  assert.equal(nextBackoffMs(1), 1000);
  assert.equal(nextBackoffMs(2), 2000);
  assert.equal(nextBackoffMs(3), 4000);
  assert.equal(nextBackoffMs(9), 4000);
  assert.equal(pollIntervalFor('playing'), 600);
  assert.equal(pollIntervalFor('countdown'), 400);
  assert.equal(pollIntervalFor('waiting'), 1200);
  assert.equal(pollIntervalFor('finished'), 2500);
  assert.equal(pollIntervalFor('playing', 2), 2600); // 600 + backoff 2000
  assert.ok(pollIntervalFor('waiting', 9) <= 8000);
});

test('errores y feed son anillos acotados (5 y 4)', () => {
  let log = [];
  for (let i = 0; i < 8; i++) log = pushErrorLog(log, { msg: `e${i}`, at: i });
  assert.equal(log.length, 5);
  assert.equal(log[0].msg, 'e3'); assert.equal(log[4].msg, 'e7');
  let feed = [];
  for (let i = 0; i < 6; i++) feed = pushFeed(feed, { icon: '🔔', text: `ev${i}`, at: i });
  assert.equal(feed.length, 4);
  assert.equal(feed[0].text, 'ev2');
});

test('textos de compartir: por modo, con serie y tarjeta copiable', () => {
  assert.match(shareInviteText('race', 'https://x'), /CARRERA TIME RUSH/);
  assert.match(shareInviteText('battle', 'https://x'), /DUELO RELÁMPAGO/);
  const t = shareResultText({ mode: 'battle', outcome: 'win', myScore: 850, rivalScore: 720, rivalName: 'María', series: { w: 2, l: 1, d: 0 }, url: 'https://x' });
  assert.match(t, /850–720/); assert.match(t, /serie va 2–1/i);
  const card = resultCardText({ mode: 'race', outcome: 'win', myName: 'Ana', rivalName: 'Luis', myScore: 900, rivalScore: 100, accuracyPct: 80, series: { w: 1, l: 0, d: 0 }, suddenDeath: true });
  assert.match(card, /VICTORIA/); assert.match(card, /MUERTE SÚBITA/); assert.match(card, /Ana 900 — 100 Luis/);
  assert.equal(outcomeOf('host', 'host'), 'win');
  assert.equal(outcomeOf('draw', 'guest'), 'draw');
  assert.match(titleForState('waiting'), /⏳/);
  assert.match(titleForState('finished'), /🏆/);
});

test('storage corrupto o ausente nunca rompe: cae a valores por defecto', () => {
  const st = fakeStorage();
  st._map.set(HISTORY_KEY, '{esto no es json');
  st._map.set(SERIES_KEY, '42');
  assert.deepEqual(loadHistory(st), []);
  assert.deepEqual(loadSeries(st), {});
  assert.deepEqual(loadHistory(null), []);
});
