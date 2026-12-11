// KELO Time Rush · MODO BERSERKER — tests del motor por asaltos.
// Ejecutar: node --test tests/pvp-berserker.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BERSERKER_ROUNDS, createBerserkerMatch, currentRound, tickBerserker,
  completeCombination, useAbility, readyAbilities, berserkerHit,
  simulateBerserker,
} from '../site/academy/time-rush/berserker-engine.mjs';

test('4 asaltos que suman 90 s y rotan solos por reloj', () => {
  assert.equal(BERSERKER_ROUNDS.reduce((a, r) => a + r.seconds, 0), 90);
  const m = createBerserkerMatch({ seed: 7, now: 0 });
  assert.equal(currentRound(m).id, 'pairs');
  tickBerserker(m, 30001);
  assert.equal(currentRound(m).id, 'combo');
  tickBerserker(m, 55001);
  assert.equal(currentRound(m).id, 'translation');
  tickBerserker(m, 75001);
  assert.equal(currentRound(m).id, 'berserker');
  assert.equal(m.battle.config.damageMult, 1.0); // 0.5 ×2
  assert.equal(m.battle.config.rivalDamageMult, 3.8); // 1.9 ×2
});

test('vida y cooldowns se arrastran entre asaltos', () => {
  const m = createBerserkerMatch({ seed: 3, now: 0 });
  m.battle.player.hp = 640; m.battle.nextRivalAt = 1e12;
  useAbility(m, 'berserker'); // cooldown 3
  tickBerserker(m, 30001);
  assert.equal(m.battle.player.hp, 640);
  assert.equal(m.cooldowns.berserker, 3);
  completeCombination(m); completeCombination(m);
  assert.equal(m.cooldowns.berserker, 1);
  assert.deepEqual(completeCombination(m), ['berserker']);
  assert.ok(readyAbilities(m).includes('berserker'));
});

test('cooldowns del fundador: berserker 3, curar 2', () => {
  const m = createBerserkerMatch({ seed: 1, now: 0 });
  useAbility(m, 'heal'); useAbility(m, 'berserker');
  completeCombination(m);
  assert.deepEqual(completeCombination(m), ['heal']);
  assert.equal(m.cooldowns.berserker, 1);
});

test('fin por tiempo: gana quien tenga más vida; empate = muerte súbita', () => {
  const m = createBerserkerMatch({ seed: 5, now: 0 });
  m.roundIndex = 3; m.roundEndsAt = 1000;
  m.battle.player.hp = 500; m.battle.rival.hp = 400;
  m.battle.nextRivalAt = 1e12;
  tickBerserker(m, 1001);
  assert.equal(m.finished, true); assert.equal(m.winner, 'player');
  assert.equal(m.finishReason, 'time');

  const tie = createBerserkerMatch({ seed: 5, now: 0 });
  tie.roundIndex = 3; tie.roundEndsAt = 1000;
  tie.battle.player.hp = 400; tie.battle.rival.hp = 400;
  tie.battle.nextRivalAt = 1e12;
  tickBerserker(tie, 1001);
  assert.equal(tie.suddenDeath, true); assert.equal(tie.finished, false);
  berserkerHit(tie, { base: 30, type: 'normal', now: 1100 });
  assert.equal(tie.finished, true); assert.equal(tie.winner, 'player');
  assert.equal(tie.finishReason, 'sudden-death');
});

test('K.O. en cualquier asalto termina la pelea', () => {
  const m = createBerserkerMatch({ seed: 9, now: 0 });
  m.battle.rival.hp = 10;
  berserkerHit(m, { base: 30, type: 'heavy', now: 100 });
  assert.equal(m.finished, true); assert.equal(m.finishReason, 'ko');
});

test('balance: llega viva al asalto final y nadie domina siempre', () => {
  const sim = simulateBerserker({ matches: 200, skill: 1 });
  assert.ok(sim.balanced.reachedFinalPct >= 80,
    `final ${sim.balanced.reachedFinalPct}%`);
  assert.ok(sim.balanced.winPct >= 40 && sim.balanced.winPct <= 95,
    `win ${sim.balanced.winPct}%`);
  assert.ok(sim.fast.winPct < sim.balanced.winPct,
    'solo básicos no debe ganar a usar habilidades');
  for (const d of sim.balanced.avgDamageByRound) assert.ok(d > 40);
});
