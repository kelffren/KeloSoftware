// KELO Time Rush · MODO BERSERKER — tests del motor por asaltos.
// Ejecutar: node --test tests/pvp-berserker.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BERSERKER_ROUNDS, createBerserkerMatch, currentRound, tickBerserker,
  completeCombination, useAbility, readyAbilities, berserkerHit,
  simulateBerserker,
} from '../site/academy/time-rush/berserker-engine.mjs';

test('5 asaltos que suman 90 s y rotan solos por reloj', () => {
  // Rotación del fundador (09:44 ET): habilidades → preguntando →
  // escuchando → combo → final, con los ejercicios anteriores dentro.
  assert.deepEqual(BERSERKER_ROUNDS.map((r) => [r.id, r.seconds]), [
    ['pairs', 25], ['question', 20], ['listening', 15],
    ['combo', 20], ['berserker', 10],
  ]);
  assert.equal(BERSERKER_ROUNDS.reduce((a, r) => a + r.seconds, 0), 90);
  const m = createBerserkerMatch({ seed: 7, now: 0 });
  m.battle.nextRivalAt = 1e12;
  assert.equal(currentRound(m).id, 'pairs');
  tickBerserker(m, 25001);
  assert.equal(currentRound(m).id, 'question');
  tickBerserker(m, 45001);
  assert.equal(currentRound(m).id, 'listening');
  tickBerserker(m, 60001);
  assert.equal(currentRound(m).id, 'combo');
  tickBerserker(m, 80001);
  assert.equal(currentRound(m).id, 'berserker');
  assert.equal(m.battle.config.damageMult, 1.0); // 0.5 ×2
  assert.equal(m.battle.config.rivalDamageMult, 2.9); // 1.45 ×2
});

test('vida y cooldowns se arrastran entre asaltos', () => {
  const m = createBerserkerMatch({ seed: 3, now: 0 });
  m.battle.player.hp = 640; m.battle.nextRivalAt = 1e12;
  useAbility(m, 'berserker'); // cooldown 3
  tickBerserker(m, 25001);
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
  m.roundIndex = 4; m.roundEndsAt = 1000;
  m.battle.player.hp = 500; m.battle.rival.hp = 400;
  m.battle.nextRivalAt = 1e12;
  tickBerserker(m, 1001);
  assert.equal(m.finished, true); assert.equal(m.winner, 'player');
  assert.equal(m.finishReason, 'time');

  const tie = createBerserkerMatch({ seed: 5, now: 0 });
  tie.roundIndex = 4; tie.roundEndsAt = 1000;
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

import { activateBerserkerMode } from '../site/academy/time-rush/berserker-engine.mjs';
import { createPvpEngine } from '../src/pvp/engine.mjs';

test('botón Modo Berserker: 6 s ×2/×2, cooldown 20 s, escudo bloquea entero', () => {
  const m = createBerserkerMatch({ seed: 11, now: 0 });
  m.battle.nextRivalAt = 1e12;
  const base = berserkerHit(m, { base: 30, type: 'normal', now: 100 }).damage;
  const ev = activateBerserkerMode(m, 1000);
  assert.equal(ev.type, 'BERSERKER_STATE');
  assert.equal(ev.endsAt - ev.startedAt, 6000);
  assert.equal(activateBerserkerMode(m, 2000), null); // no reactivar activo
  const boosted = berserkerHit(m, { base: 30, type: 'normal', now: 2100 });
  assert.equal(boosted.berserkMult, 2);
  assert.ok(boosted.damage >= base * 2 - 2, `${boosted.damage} vs ${base}`);
  // Recibes ×2: golpe rival básico dentro del estado vs fuera.
  m.battle.nextRivalAt = 3000;
  const hpBefore = m.battle.player.hp;
  tickBerserker(m, 3000);
  const received = hpBefore - m.battle.player.hp;
  assert.ok(received >= 55, `recibido ${received} (básico ~30-57 con ×2)`);
  // Expira a los 6 s y entra cooldown de 20 s.
  const events = tickBerserker(m, 7001);
  assert.ok(events.some((e) => e.kind === 'berserker-state-end' && e.who === 'player'));
  assert.equal(activateBerserkerMode(m, 8000), null);
  assert.ok(activateBerserkerMode(m, 27001)); // 1000+6000+20000
});

test('escudo invulnerable bloquea entero dentro del estado; habilidad 🩸 con techo', () => {
  const m = createBerserkerMatch({ seed: 13, now: 0 });
  activateBerserkerMode(m, 0);
  berserkerHit(m, { base: 30, type: 'breaker', now: 100 }); // escudo arriba
  const hp = m.battle.player.hp;
  let blockedEv = null;
  for (let t = 500; t <= 5500 && !blockedEv; t += 500) {
    m.battle.nextRivalAt = t;
    m.battle.rivalCooldowns = { breaker: 9, heal: 9, heavy: 9, berserker: 9 };
    blockedEv = tickBerserker(m, t).find((e) => e.blocked && e.damage === 0);
  }
  assert.equal(m.battle.player.hp, hp);
  assert.ok(blockedEv, 'el escudo bloqueó entero dentro del estado');
  const brutal = berserkerHit(m, { base: 30, type: 'berserker', now: 900 });
  assert.ok(brutal.damage <= 260, `techo 260, fue ${brutal.damage}`);
  assert.ok(brutal.selfDamage > 0);
});

test('la IA entra en Modo Berserker y el botón se desactiva en el asalto final', () => {
  const m = createBerserkerMatch({ seed: 17, now: 0 });
  m.battle.player.hp = 400; // favorable para la IA
  m.battle.nextRivalAt = 1e12;
  let aiEv = null;
  for (let t = 5000; t <= 60000 && !aiEv; t += 4000) {
    aiEv = tickBerserker(m, t).find((e) => e.kind === 'berserker-state' && e.who === 'rival');
    m.battle.nextRivalAt = 1e12;
  }
  assert.ok(aiEv, 'la IA activó el estado');
  assert.equal(aiEv.endsAt - aiEv.startedAt, 6000);
  const fin = createBerserkerMatch({ seed: 19, now: 0 });
  fin.roundIndex = 4;
  assert.equal(activateBerserkerMode(fin, 100), null);
});

test('práctica servidor: botón Modo Berserker 6 s ×2/×2 con cooldown; PvP intacto', () => {
  let t = 0;
  const corpus = Array.from({ length: 40 }, (_, i) => (
    { id: `w${i}`, en: `word${i}`, es: `palabra${i}`, kind: 'word' }));
  const engine = createPvpEngine({ corpus, now: () => t, rnd: () => 0.42 });
  const room = engine.createPracticeRoom('Test', { mode: 'battle' });
  engine.setReady(room.roomId, room.playerToken, true);
  t += 10000; // cuenta atrás
  const st = engine.stateFor(room.roomId, room.playerToken);
  assert.equal(st.state, 'playing');
  const act = engine.gamble(room.roomId, room.playerToken, st.question.qIndex);
  assert.equal(act.berserker.endsAt - act.berserker.startedAt, 6000);
  assert.throws(() => engine.gamble(room.roomId, room.playerToken, 0),
    /Ya estás en Modo Berserker/);
  // Acierto dentro del estado: puntos ×2 (base 100+bonus → >200).
  const q = engine.stateFor(room.roomId, room.playerToken).question;
  const correctText = q.mode === 1 ? q.prompt : null;
  void correctText;
  // Responder probando opciones hasta acertar no sirve (avanza): usamos
  // el mazo vía respuesta conocida por el prompt en modo 0/2 (es) o 1 (en).
  const item = corpus.find((c) => c.en === q.prompt || c.es === q.prompt);
  const opt = q.options.indexOf(q.mode === 1 ? item.en : item.es);
  const r = engine.answer(room.roomId, room.playerToken, q.qIndex, opt);
  assert.equal(r.ok, true);
  assert.equal(r.berserkMult, 2);
  assert.ok(r.points >= 200, `puntos ${r.points}`);
  // Cooldown tras expirar.
  t = act.berserker.endsAt + 1000;
  assert.throws(() => engine.gamble(room.roomId, room.playerToken, 1),
    /cooldown/);
  t = act.berserker.readyAt + 1;
  assert.ok(engine.gamble(room.roomId, room.playerToken, 1).berserker);
});
