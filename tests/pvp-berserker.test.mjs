// KELO Time Rush · MODO BERSERKER — tests del motor por asaltos.
// Ejecutar: node --test tests/pvp-berserker.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BERSERKER_ROUNDS, createBerserkerMatch, currentRound, tickBerserker,
  completeCombination, useAbility, readyAbilities, berserkerHit,
  simulateBerserker, WRITE_TIME_MS, checkWriting, recordWriting,
  STRIKE_CARDS, STRIKE_TIME_MS, LOGIC, setStance, ahoraActive, berserkerMiss,
} from '../site/academy/time-rush/berserker-engine.mjs';

test('6 asaltos que suman 90 s y rotan solos por reloj', () => {
  // Rotación del fundador (09:44 + 10:58 ET): habilidades → preguntando
  // → escuchando → ✍️ escríbelo → combo → final.
  assert.deepEqual(BERSERKER_ROUNDS.map((r) => [r.id, r.seconds]), [
    ['pairs', 20], ['question', 15], ['listening', 15],
    ['writing', 15], ['strike', 15], ['berserker', 10],
  ]);
  assert.equal(BERSERKER_ROUNDS.reduce((a, r) => a + r.seconds, 0), 90);
  const m = createBerserkerMatch({ seed: 7, now: 0 });
  m.battle.nextRivalAt = 1e12;
  assert.equal(currentRound(m).id, 'pairs');
  tickBerserker(m, 20001);
  assert.equal(currentRound(m).id, 'question');
  tickBerserker(m, 35001);
  assert.equal(currentRound(m).id, 'listening');
  tickBerserker(m, 50001);
  assert.equal(currentRound(m).id, 'writing');
  tickBerserker(m, 65001);
  assert.equal(currentRound(m).id, 'strike');
  tickBerserker(m, 80001);
  assert.equal(currentRound(m).id, 'berserker');
  assert.equal(m.battle.config.damageMult, 1.0); // 0.5 ×2
  assert.equal(m.battle.config.rivalDamageMult, 3.24); // 1.45 ×2
});

test('vida y cooldowns se arrastran entre asaltos', () => {
  const m = createBerserkerMatch({ seed: 3, now: 0 });
  m.battle.player.hp = 640; m.battle.nextRivalAt = 1e12;
  useAbility(m, 'berserker'); // cooldown 3
  tickBerserker(m, 20001);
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
  m.roundIndex = 5; m.roundEndsAt = 1000;
  m.battle.player.hp = 500; m.battle.rival.hp = 400;
  m.battle.nextRivalAt = 1e12;
  tickBerserker(m, 1001);
  assert.equal(m.finished, true); assert.equal(m.winner, 'player');
  assert.equal(m.finishReason, 'time');

  const tie = createBerserkerMatch({ seed: 5, now: 0 });
  tie.roundIndex = 5; tie.roundEndsAt = 1000;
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
  assert.ok(sim.balanced.reachedFinalPct >= 70,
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
  fin.roundIndex = 5;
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

test('✍️ Escríbelo: escritura válida, variantes y habilidad libre en cooldown', () => {
  assert.equal(WRITE_TIME_MS, 10000);
  assert.ok(checkWriting('house', 'house'));
  assert.ok(checkWriting('house', '  HOUSE ')); // mayúsculas/espacios
  assert.ok(checkWriting('house', 'home', ['house', 'home'])); // casa: ambas
  assert.ok(checkWriting('color', 'colour')); // variante UK
  assert.ok(!checkWriting('house', 'hous'));
  assert.ok(!checkWriting('house', ''));
  // Habilidad en cooldown se puede elegir igual en este asalto y al
  // acertar entra en su cooldown normal (la recompensa del asalto).
  const m = createBerserkerMatch({ seed: 21, now: 0 });
  m.battle.nextRivalAt = 1e12;
  useAbility(m, 'heavy');
  assert.equal(m.cooldowns.heavy, 3);
  assert.ok(!readyAbilities(m).includes('heavy'));
  const ev = recordWriting(m, { word: 'house', ability: 'heavy',
    text: ' House ', correct: true, now: 100 });
  assert.equal(ev.type, 'WRITE_ATTEMPT');
  assert.equal(ev.text, 'house');
  completeCombination(m); useAbility(m, 'heavy');
  assert.equal(m.cooldowns.heavy, 3);
  const hitEv = berserkerHit(m, { base: 56, type: 'heavy', now: 200 });
  assert.ok(hitEv.damage > 0);
});

test('✍️ la IA también escribe: elige habilidad y acierta o falla visible', () => {
  const m = createBerserkerMatch({ seed: 23, now: 0 });
  m.battle.nextRivalAt = 1e12;
  tickBerserker(m, 20001); tickBerserker(m, 35001);
  tickBerserker(m, 50001); // entra a writing (20+15+15)
  assert.equal(currentRound(m).id, 'writing');
  m.battle.rival.hp = 300; // tocada: debe elegir curar
  const events = tickBerserker(m, 50001 + 5500);
  const w = events.find((e) => e.kind === 'rival-write');
  assert.ok(w, 'la IA intentó escribir');
  assert.equal(w.ability, 'heal');
  if (w.success) assert.ok(m.battle.rival.hp > 300);
});

test('⚔️ Elige tu golpe: tarjetas mapeadas, dificultad = precio, IA elige', () => {
  assert.equal(STRIKE_TIME_MS, 9000);
  assert.deepEqual(STRIKE_CARDS.map((c) => [c.ability, c.difficulty, c.words]), [
    ['fast', 'fácil', 3], ['berserker', 'media', 4],
    ['breaker', 'fácil', 3], ['heal', 'media', 4],
  ]);
  const m = createBerserkerMatch({ seed: 29, now: 0, startRound: 'strike' });
  m.battle.nextRivalAt = 1e12;
  assert.equal(currentRound(m).id, 'strike');
  m.battle.rival.hp = 300; // tocada: la IA elige curación
  const w = tickBerserker(m, 5001).find((e) => e.kind === 'rival-strike');
  assert.ok(w, 'la IA eligió tarjeta y construyó');
  assert.equal(w.ability, 'heal');
  if (w.success) assert.ok(m.battle.rival.hp > 300);
});

// ⚡ COMBATE LÓGICO (fundador 22:05 ET): cada acierto decide.
test('⚡ CARGAR pega flojo y suma Impulso; COBRAR lo gasta en daño', () => {
  const m = createBerserkerMatch({ seed: 11, now: 0 });
  m.battle.nextRivalAt = 1e12; m.battle.rival.guard = 0;
  setStance(m, 'charge');
  const jab = berserkerHit(m, { base: 30, type: 'normal', now: 1000 });
  assert.equal(m.impulso, 1);
  assert.ok(jab.damage < 30, `jab flojo ${jab.damage}`);
  berserkerHit(m, { base: 30, type: 'normal', now: 2000 });
  assert.equal(m.impulso, 2);
  setStance(m, 'cash');
  const cash = berserkerHit(m, { base: 30, type: 'normal', now: 3000 });
  assert.equal(cash.impulsoSpent, 2);
  assert.equal(m.impulso, 0);
  assert.ok(cash.damage > jab.damage, 'cobrar pega más que cargar');
});

test('⚡ fallar pierde todo el Impulso acumulado (guardar es arriesgar)', () => {
  const m = createBerserkerMatch({ seed: 12, now: 0 });
  m.battle.nextRivalAt = 1e12; m.impulso = 4;
  const ev = berserkerMiss(m, { now: 1000 });
  assert.equal(ev.impulsoLost, 4);
  assert.equal(m.impulso, 0);
});

test('⚡ ¡AHORA! contraataque: acertar en la ventana pega más y da Impulso', () => {
  const a = createBerserkerMatch({ seed: 13, now: 0 });
  const b = createBerserkerMatch({ seed: 13, now: 0 });
  for (const m of [a, b]) { m.battle.nextRivalAt = 1e12; m.battle.rival.guard = 0; }
  b.ahoraUntil = 5000; b.ahoraReason = 'rival-exposed';
  assert.ok(ahoraActive(b, 1000));
  const normal = berserkerHit(a, { base: 30, type: 'normal', now: 1000 });
  const contra = berserkerHit(b, { base: 30, type: 'normal', now: 1000 });
  assert.ok(contra.ahora);
  assert.ok(contra.damage > normal.damage,
    `contra ${contra.damage} > normal ${normal.damage}`);
  assert.equal(b.impulso, LOGIC.ahoraImpulso);
  assert.ok(!ahoraActive(b, 1000), 'la ventana se consume al contraatacar');
});

test('⚡ contras: 💥 atraviesa guardia y te expone; ❤️ curar regala tempo', () => {
  const m = createBerserkerMatch({ seed: 14, now: 0 });
  m.battle.nextRivalAt = 1e12;
  assert.ok(m.battle.rival.guard > 0);
  const ev = berserkerHit(m, { base: 30, type: 'heavy', now: 1000 });
  assert.equal(ev.counter, 'heavy-pierces-guard');
  assert.ok(m.playerExposedUntil > 1000);
  const m2 = createBerserkerMatch({ seed: 14, now: 0 });
  m2.battle.rivalState = 'charging';
  m2.battle.chargeStartedAt = 0; m2.battle.chargeEndsAt = 3600;
  m2.battle.player.hp = 500;
  const heal = berserkerHit(m2, { base: 30, type: 'heal', now: 1000 });
  assert.equal(heal.counter, 'heal-gives-tempo');
  assert.equal(m2.battle.chargeEndsAt, 3000);
});

test('⚡ balance: ninguna política pura domina (400 peleas, skill 1)', () => {
  const sim = simulateBerserker({ matches: 400, skill: 1 });
  for (const p of ['spend', 'save', 'berserker-spam']) {
    assert.ok(sim[p].winPct <= sim.balanced.winPct + 8,
      `${p} ${sim[p].winPct}% vs balanced ${sim.balanced.winPct}%`);
  }
  assert.ok(sim.reactive.winPct >= sim.save.winPct,
    'reaccionar gana a guardar a ciegas');
  assert.ok(sim.balanced.reachedFinalPct >= 60,
    `llega al final ${sim.balanced.reachedFinalPct}%`);
});

test('♾️ Time Rush parejas: un solo round puro de 60 s, mismo motor', () => {
  // Fundador 22:38 ET: dos modos claros. Parejas infinitas con
  // habilidades (60 s o K.O.) y Berserker por rounds (90 s).
  const m = createBerserkerMatch({ seed: 5, now: 0, mode: 'pairs' });
  assert.equal(m.mode, 'pairs');
  assert.equal(m.rounds.length, 1);
  assert.equal(currentRound(m).id, 'pairs');
  assert.equal(m.roundEndsAt, 60000);
  m.battle.nextRivalAt = 1e12;
  tickBerserker(m, 30000);
  assert.equal(currentRound(m).id, 'pairs'); // no rota a otro ejercicio
  assert.equal(m.finished, false);
  m.battle.player.hp = 800; m.battle.rival.hp = 500; // gana por tiempo
  tickBerserker(m, 60001);
  assert.equal(m.finished, true);
  assert.equal(m.winner, 'player');
  assert.equal(m.finishReason, 'time');
  // El modo rounds sigue intacto: 6 rounds / 90 s.
  const r = createBerserkerMatch({ seed: 5, now: 0 });
  assert.equal(r.mode, 'rounds');
  assert.equal(r.rounds.length, 6);
});
