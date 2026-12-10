// KELO Time Rush · Combat Interaction Engine — pruebas (fase 1)
// Motor puro (solubilidad como propiedad), servidor autoritativo e
// idempotencia, misma semilla = misma secuencia, KO/tiempo/revancha y
// paridad byte a byte entre la copia del servidor y la de Pages (Lab).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  createCombatBattle, applyCombatAction, combatViewFor, combatSummary,
  combatBotAction, comboMultiplier, buildBlockSequence, prepareCombatCorpus,
} from '../src/pvp/combat-engine.mjs';
import { createPvpEngine } from '../src/pvp/engine.mjs';

// Corpus sintético suficiente y sin ambigüedades (palabras + oraciones).
const corpus = [
  ...Array.from({ length: 40 }, (_, i) => ({
    id: `w${i}`, en: `word${i}`, es: `palabra${i}`, kind: 'word', level: 1,
  })),
  ...Array.from({ length: 30 }, (_, i) => ({
    id: `s${i}`, en: `Sentence number ${i} here.`, es: `Oración número ${i} aquí.`, kind: 'sentence', level: 2,
  })),
];

let clock = 1_000_000;
const act = (battle, role, action) => applyCombatAction(battle, role, action, clock += 500);
const pairCards = (battle, role) => {
  const cards = battle.players[role].board.cards;
  const first = cards[0];
  const mate = cards.find((c) => c.pairId === first.pairId && c.uid !== first.uid);
  return [first.uid, mate.uid];
};

test('combo: tabla del prompt maestro', () => {
  assert.equal(comboMultiplier(1), 1);
  assert.equal(comboMultiplier(2), 1);
  assert.equal(comboMultiplier(3), 1.15);
  assert.equal(comboMultiplier(5), 1.3);
  assert.equal(comboMultiplier(8), 1.5);
  assert.equal(comboMultiplier(11), 1.75);
  assert.equal(comboMultiplier(99), 1.75);
});

test('director: empieza en parejas y rota sin repetir seguidas', () => {
  for (const seed of [1, 7, 42, 123456]) {
    const seq = buildBlockSequence(seed);
    assert.equal(seq[0], 'ContinuousMatchCombat');
    for (let i = 1; i < seq.length; i++) assert.notEqual(seq[i], seq[i - 1]);
    assert.deepEqual(seq, buildBlockSequence(seed)); // determinista
  }
});

test('tablero continuo: propiedad — siempre resoluble e inequívoco (200 semillas)', () => {
  for (let seed = 1; seed <= 200; seed++) {
    const battle = createCombatBattle(corpus, { seed });
    for (let step = 0; step < 30; step++) {
      const me = battle.players.host;
      if (me.mechanic !== 'ContinuousMatchCombat') break;
      const cards = me.board.cards;
      assert.equal(cards.length, 12, `seed ${seed}: 12 tarjetas`);
      const texts = cards.map((c) => c.text.toLowerCase());
      assert.equal(new Set(texts).size, 12, `seed ${seed}: textos únicos (inequívoco)`);
      const byPair = new Map();
      for (const c of cards) byPair.set(c.pairId, (byPair.get(c.pairId) ?? 0) + 1);
      assert.equal(byPair.size, 6, `seed ${seed}: 6 parejas`);
      for (const n of byPair.values()) assert.equal(n, 2, `seed ${seed}: cada pareja completa`);
      const before = cards.map((c) => c.uid);
      const [u1, u2] = pairCards(battle, 'host');
      const hpBefore = battle.players.guest.hp;
      const r = act(battle, 'host', { actionId: `a${seed}-${step}`, cards: [u1, u2] });
      assert.equal(r.correct, true);
      assert.ok(r.damage > 0, 'cada acierto golpea al instante');
      assert.ok(battle.players.guest.hp < hpBefore, 'la vida rival baja');
      if (battle.players.host.mechanic === 'ContinuousMatchCombat' && !battle.finished) {
        const after = battle.players.host.board.cards.map((c) => c.uid);
        const changed = before.filter((uid, i) => uid !== after[i]);
        assert.equal(changed.length, 2, 'solo se renuevan las 2 posiciones acertadas');
      }
      if (battle.finished) break;
    }
  }
});

test('error en parejas: rompe combo, no reinicia el tablero', () => {
  const battle = createCombatBattle(corpus, { seed: 9 });
  act(battle, 'host', { actionId: 'ok1', cards: pairCards(battle, 'host') });
  const cards = battle.players.host.board.cards;
  const wrong = [cards[0].uid, cards.find((c) => c.pairId !== cards[0].pairId).uid];
  const uidsBefore = cards.map((c) => c.uid).join(',');
  const r = act(battle, 'host', { actionId: 'bad1', cards: wrong });
  assert.equal(r.correct, false);
  assert.equal(r.combo, 0);
  assert.ok(r.events.some((e) => e.type === 'COMBAT_MISS'));
  assert.equal(battle.players.host.board.cards.map((c) => c.uid).join(','), uidsBefore);
});

test('acción inválida no daña ni rompe combo; doble envío no duplica', () => {
  const battle = createCombatBattle(corpus, { seed: 3 });
  const hp = battle.players.guest.hp;
  const bad = act(battle, 'host', { actionId: 'x1', cards: ['no-existe', 'tampoco'] });
  assert.equal(bad.invalid, true);
  assert.equal(battle.players.guest.hp, hp);
  const action = { actionId: 'dup', cards: pairCards(battle, 'host') };
  const r1 = act(battle, 'host', action);
  const hpAfter = battle.players.guest.hp;
  const r2 = act(battle, 'host', action);
  assert.equal(r2.deduplicated, true);
  assert.equal(r2.damage, r1.damage);
  assert.equal(battle.players.guest.hp, hpAfter, 'sin doble impacto');
});

test('misma semilla = misma secuencia para ambos; vista sin respuestas', () => {
  const battle = createCombatBattle(corpus, { seed: 77 });
  const hostView = combatViewFor(battle, 'host');
  const guestView = combatViewFor(battle, 'guest');
  assert.deepEqual(hostView.board, guestView.board);
  const raw = JSON.stringify(hostView);
  for (const leak of ['pairId', 'isTarget', 'answer', '"valid"']) {
    assert.ok(!raw.includes(leak), `la vista no filtra ${leak}`);
  }
});

test('las 4 mecánicas golpean y el director rota en la misma batalla', () => {
  const battle = createCombatBattle(corpus, { seed: 5, config: { maxHp: 100000 } });
  const seen = new Set();
  let hp = battle.players.guest.hp;
  for (let i = 0; i < 80 && seen.size < 4; i++) {
    seen.add(battle.players.host.mechanic);
    const action = combatBotAction(battle, 'host', true, () => 0.42);
    const r = act(battle, 'host', action);
    assert.equal(r.correct, true, `acierto en ${[...seen].at(-1)}`);
    assert.ok(battle.players.guest.hp < hp, 'cada acierto baja la vida rival');
    hp = battle.players.guest.hp;
  }
  assert.equal(seen.size, 4, 'rotó por las 4 mecánicas sin perder vida/combo');
  assert.ok(battle.players.host.combo >= 10);
  assert.ok(battle.events.some((e) => e.type === 'COMBAT_FINISHER'));
  assert.ok(battle.events.some((e) => e.type === 'COMBAT_CRITICAL'));
});

test('KO cierra la batalla y no acepta más daño', () => {
  const battle = createCombatBattle(corpus, { seed: 11, config: { maxHp: 100 } });
  let r;
  for (let i = 0; i < 10 && !battle.finished; i++) {
    r = act(battle, 'host', combatBotAction(battle, 'host', true, () => 0.1));
  }
  assert.equal(battle.finished, true);
  assert.equal(battle.winner, 'host');
  assert.ok(r.events.some((e) => e.type === 'COMBAT_KO'));
  const after = act(battle, 'guest', combatBotAction(battle, 'guest', true, () => 0.1));
  assert.equal(after.invalid, true);
  const summary = combatSummary(battle);
  assert.equal(summary.guest.hp, 0);
  assert.ok(summary.host.damageDealt >= 100);
});

test('corpus ambiguo: los textos repetidos salen de las mecánicas', () => {
  const dirty = [
    ...corpus,
    { id: 'dup1', en: 'morning', es: 'mañana', kind: 'word' },
    { id: 'dup2', en: 'tomorrow', es: 'mañana', kind: 'word' },
  ];
  const pools = prepareCombatCorpus(dirty);
  assert.ok(!pools.all.some((i) => i.id === 'dup1' || i.id === 'dup2'));
});


test('objetivos: la vista no filtra el idioma (sería la respuesta)', () => {
  const battle = createCombatBattle(corpus, { seed: 21, config: { maxHp: 100000 } });
  for (let i = 0; i < 40 && battle.players.host.mechanic !== 'TargetEliminationCombat'; i++) {
    act(battle, 'host', combatBotAction(battle, 'host', true, () => 0.3));
  }
  assert.equal(battle.players.host.mechanic, 'TargetEliminationCombat');
  const view = combatViewFor(battle, 'host');
  assert.ok(view.board.cards.every((c) => !('lang' in c) && !('isTarget' in c)));
});

test('ritmo máximo: spam de acciones se rechaza sin dañar', () => {
  const battle = createCombatBattle(corpus, { seed: 4 });
  const a1 = { actionId: 'spam1', cards: pairCards(battle, 'host') };
  const r1 = applyCombatAction(battle, 'host', a1, 5000);
  assert.equal(r1.correct, true);
  const hp = battle.players.guest.hp;
  const r2 = applyCombatAction(battle, 'host',
    { actionId: 'spam2', cards: pairCards(battle, 'host') }, 5100);
  assert.equal(r2.invalid, true);
  assert.equal(r2.reason, 'accion_rapida');
  assert.equal(battle.players.guest.hp, hp);
});

test('fallo = contraataque; ¿coinciden? sin rachas de 4 (100 semillas)', () => {
  const battle = createCombatBattle(corpus, { seed: 8 });
  const cards = battle.players.host.board.cards;
  const wrong = [cards[0].uid, cards.find((c) => c.pairId !== cards[0].pairId).uid];
  const hpBefore = battle.players.host.hp;
  const r = act(battle, 'host', { actionId: 'miss1', cards: wrong });
  assert.ok(r.events.some((e) => e.type === 'COMBAT_COUNTER'));
  assert.ok(battle.players.host.hp < hpBefore);
  for (let seed = 1; seed <= 100; seed++) {
    const b = createCombatBattle(corpus, { seed, config: { maxHp: 100000 } });
    let run = 0; let last = null;
    for (let i = 0; i < 60; i++) {
      if (b.players.host.mechanic !== 'PairValidationCombat') { run = 0; last = null; }
      if (b.players.host.mechanic === 'PairValidationCombat') {
        const v = b.players.host.board.card.valid;
        run = v === last ? run + 1 : 1; last = v;
        assert.ok(run <= 3, `seed ${seed}: racha ${run}`);
      }
      act(b, 'host', combatBotAction(b, 'host', true, () => 0.61));
    }
  }
});

// --- Servidor autoritativo (engine.mjs) ------------------------------------

function combatRoom(nowRef) {
  const engine = createPvpEngine({ corpus, now: () => nowRef.t, rnd: () => 0.37 });
  const host = engine.createRoom('Ana', { mode: 'combat' });
  // Antes de jugar el tablero NO se expone: nadie memoriza parejas esperando.
  assert.equal(engine.stateFor(host.roomId, host.playerToken).combat, null);
  const guest = engine.joinRoom(host.inviteToken, 'Luis');
  assert.equal(engine.stateFor(host.roomId, guest.playerToken).combat, null);
  engine.setReady(host.roomId, host.playerToken);
  engine.setReady(host.roomId, guest.playerToken);
  nowRef.t += 4000; // pasa la cuenta atrás
  return { engine, host, guest };
}

test('servidor: sala combat, acción autoritativa y vista del rival', () => {
  const nowRef = { t: 1_000_000 };
  const { engine, host, guest } = combatRoom(nowRef);
  const view = engine.stateFor(host.roomId, host.playerToken);
  assert.equal(view.mode, 'combat');
  assert.equal(view.state, 'playing');
  assert.ok(view.combat?.board, 'tablero de combate en el estado');
  assert.equal(view.question, null, 'sin pregunta clásica en combate');
  // El cliente no puede inventar daño: campos extra se ignoran.
  const cards = view.combat.board.cards;
  const r = engine.combatAction(host.roomId, host.playerToken, {
    actionId: 'srv-1', cards: [cards[0].uid, cards[1].uid], damage: 99999, hp: 1,
  });
  assert.ok(r.damage < 1000, 'el daño lo calcula el servidor');
  const guestView = engine.stateFor(host.roomId, guest.playerToken);
  assert.equal(guestView.combat.you.hp, 1000 - r.damage,
    'la vida del rival baja exactamente el daño calculado');
  assert.ok(guestView.combat.events.length >= 1, 'el rival ve el evento del golpe');
  // Doble envío por red: mismo actionId, sin doble daño.
  const hpBefore = guestView.combat.you.hp;
  const dup = engine.combatAction(host.roomId, host.playerToken, {
    actionId: 'srv-1', cards: [cards[0].uid, cards[1].uid],
  });
  assert.equal(dup.deduplicated, true);
  assert.equal(engine.stateFor(host.roomId, guest.playerToken).combat.you.hp, hpBefore);
});

test('servidor: tiempo agotado decide por vida; revancha conserva combate', () => {
  const nowRef = { t: 2_000_000 };
  const { engine, host, guest } = combatRoom(nowRef);
  // Ana acierta una pareja real usando el bot del servidor (conoce el tablero).
  const r = engine.combatBotAction(host.roomId, host.playerToken, true);
  assert.equal(r.correct, true);
  nowRef.t += 76_000; // más allá de los 75 s de combate
  const view = engine.stateFor(host.roomId, host.playerToken);
  assert.equal(view.state, 'finished');
  assert.equal(view.results.mode, 'combat');
  assert.equal(view.results.winner, 'host', 'gana quien dejó menos vida al rival');
  assert.ok(view.results.combat, 'resumen de combate en resultados');
  engine.voteRematch(host.roomId, host.playerToken);
  const again = engine.voteRematch(host.roomId, guest.playerToken);
  assert.equal(again.mode, 'combat');
  assert.equal(again.state, 'ready');
  assert.ok(again.combat, 'la revancha nace con batalla de combate nueva');
});

test('servidor: battle y race intactos; capacidades anuncian combat v1', () => {
  const engine = createPvpEngine({ corpus, rnd: () => 0.5 });
  assert.equal(engine.capabilities().combat, 1);
  assert.deepEqual(engine.capabilities().modes, ['battle', 'race', 'combat']);
  const classic = engine.createRoom('Ana', { mode: 'battle' });
  assert.equal(classic.mode, 'battle');
  assert.throws(() => engine.createRoom('Ana', { mode: 'inventado' }), /Modalidad no válida/);
  const practice = engine.createPracticeRoom('Ana', { mode: 'combat', botLevel: 'tito' });
  assert.equal(practice.mode, 'combat');
});

test('paridad: la copia de Pages (Lab) es byte a byte la del servidor', () => {
  const server = readFileSync(new URL('../src/pvp/combat-engine.mjs', import.meta.url));
  const client = readFileSync(new URL('../site/academy/time-rush/combat-engine.mjs', import.meta.url));
  assert.ok(server.equals(client), 'combat-engine.mjs divergió entre src/ y site/');
});
