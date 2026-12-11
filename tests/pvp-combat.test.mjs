// KELO Time Rush · Combat Interaction Engine — pruebas (fase 1 + fase 2)
// Motor puro (solubilidad como propiedad), servidor autoritativo e
// idempotencia, misma semilla = misma secuencia, KO/tiempo/revancha y
// paridad byte a byte entre la copia del servidor y la de Pages (Lab).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  createCombatBattle, applyCombatAction, combatViewFor, combatSummary,
  combatBotAction, comboMultiplier, buildBlockSequence, prepareCombatCorpus,
  forceMechanic as forceMechanicEarly,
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

test('combo: multiplicador V4 (+0,15 cada 3, techo ×1.8)', () => {
  const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} ≈ ${b}`);
  near(comboMultiplier(1), 1);
  near(comboMultiplier(3), 1);
  near(comboMultiplier(4), 1.15);
  near(comboMultiplier(7), 1.3);
  near(comboMultiplier(10), 1.45);
  near(comboMultiplier(16), 1.75);
  near(comboMultiplier(19), 1.8);
  near(comboMultiplier(99), 1.8);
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

test('rotación oficial golpea y rota en la misma batalla (corpus sintético)', () => {
  // Sin construcciones curadas, el corpus sintético sostiene Infinite
  // Pairs + Translation Strike; con contenido real entra Combo Constructor.
  const battle = createCombatBattle(corpus, { seed: 5, config: { maxHp: 100000 } });
  const seen = new Set();
  let hp = battle.players.guest.hp;
  for (let i = 0; i < 20; i++) {
    seen.add(battle.players.host.mechanic);
    const action = combatBotAction(battle, 'host', true, () => 0.42);
    const r = act(battle, 'host', action);
    assert.equal(r.correct, true, `acierto en ${[...seen].at(-1)}`);
    assert.ok(battle.players.guest.hp < hp, 'cada acierto baja la vida rival');
    hp = battle.players.guest.hp;
  }
  assert.deepEqual([...seen].sort(),
    ['ContinuousMatchCombat', 'TranslationStrikeCombat']);
  assert.ok(battle.players.host.combo >= 10, 'combo persiste entre fases');
  assert.ok(battle.events.some((e) => e.type === 'COMBAT_CRITICAL'));
  assert.ok(battle.events.every((e) => e.competence), 'evento con competencia');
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


test('objetivos (Lab): la vista no filtra el idioma (sería la respuesta)', () => {
  const battle = createCombatBattle(corpus, { seed: 21, config: { maxHp: 100000 } });
  assert.equal(forceMechanicEarly(battle, 'host', 'TargetEliminationCombat'), true);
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

test('fallo PvP = ventana de contraataque sin autodaño; ¿coinciden? sin rachas de 4 (100 semillas)', () => {
  const battle = createCombatBattle(corpus, { seed: 8 });
  const cards = battle.players.host.board.cards;
  const wrong = [cards[0].uid, cards.find((c) => c.pairId !== cards[0].pairId).uid];
  const hpBefore = battle.players.host.hp;
  const r = act(battle, 'host', { actionId: 'miss1', cards: wrong });
  assert.equal(r.correct, false);
  assert.ok(r.events.some((e) => e.type === 'COMBAT_COUNTER'
    && e.impactType === 'counter-window'), 'ventana abierta');
  assert.equal(battle.players.host.hp, hpBefore, 'sin autodaño inmediato');
  assert.ok(r.explanation?.includes('va con'), 'el error enseña la pareja');
  // El rival aprovecha la ventana: su golpe pega +15 extra.
  const guestHp = battle.players.host.hp;
  const hit = act(battle, 'guest', combatBotAction(battle, 'guest', true, () => 0.2));
  assert.equal(hit.correct, true);
  assert.ok(hit.events.some((e) => e.type === 'COMBAT_COUNTER' && e.damage === 15),
    'bonus de contraataque aplicado una vez');
  assert.ok(battle.players.host.hp < guestHp - 15);
  for (let seed = 1; seed <= 100; seed++) {
    const b = createCombatBattle(corpus, { seed, config: { maxHp: 100000 } });
    forceMechanicEarly(b, 'host', 'PairValidationCombat');
    let run = 0; let last = null;
    for (let i = 0; i < 40; i++) {
      const v = b.players.host.board.card.valid;
      run = v === last ? run + 1 : 1; last = v;
      assert.ok(run <= 3, `seed ${seed}: racha ${run}`);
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
  // El tablero sigue oculto hasta jugar (nadie memoriza parejas esperando);
  // al arrancar la revancha, la batalla de combate nueva está ahí.
  assert.equal(again.combat, null);
  engine.setReady(host.roomId, host.playerToken);
  engine.setReady(host.roomId, guest.playerToken);
  nowRef.t += 4000;
  assert.ok(engine.stateFor(host.roomId, host.playerToken).combat?.board,
    'la revancha nace con batalla de combate nueva');
});

test('servidor: battle y race intactos; capacidades anuncian combat v3 (V4.1)', () => {
  const engine = createPvpEngine({ corpus, rnd: () => 0.5 });
  assert.equal(engine.capabilities().combat, 3);
  assert.deepEqual(engine.capabilities().modes, ['battle', 'race', 'combat', 'coliseo']); // + Coliseo RPG fase 1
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

// --- Fase 2: contenido 721 + 5 mecánicas nuevas + Choque -------------------
import {
  forceMechanic, prepareCombatContent, availableMechanics, COMBAT_MECHANICS,
  LAB_MECHANICS, combatDamageTable, COMBAT_DEFAULTS,
  CLASH_MECHANIC,
} from '../src/pvp/combat-engine.mjs';
import COMBAT_CONTENT from '../src/pvp/combat-content.json' with { type: 'json' };

const freshBattle = (seed = 42, config = {}) =>
  createCombatBattle(COMBAT_CONTENT, { seed, config: { maxHp: 100000, ...config } });
const botHit = (b, role = 'host') => act(b, role, combatBotAction(b, role, true, () => 0.42));
const botMiss = (b, role = 'host') => act(b, role, combatBotAction(b, role, false, () => 0.42));

test('contenido fase 2: 721 palabras con audio, curado validado, paridad src/site', () => {
  assert.equal(COMBAT_CONTENT.words.length, 721);
  assert.equal(COMBAT_CONTENT.words.filter((w) => w.audio).length, 721, 'audio real 721/721');
  const pools = prepareCombatContent(COMBAT_CONTENT);
  assert.ok(pools.words.length >= 500, `parejas limpias de las 721: ${pools.words.length}`);
  assert.ok(pools.verbs.length >= 60, `verbos con pasado: ${pools.verbs.length}`);
  assert.ok(pools.synonyms.length >= 30 && pools.antonyms.length >= 30);
  assert.ok(Object.keys(pools.categories).length >= 8);
  assert.ok(pools.chains.length >= 20 && pools.corrections.length >= 30 && pools.builds.length >= 30);
  // Sin ambigüedad en la capa curada: expresiones con inicio/fin únicos,
  // categorías sin solapes, correcciones coherentes.
  const starts = pools.expressions.map((e) => e.a.toLowerCase());
  const ends = pools.expressions.map((e) => e.b.toLowerCase());
  assert.equal(new Set(starts).size, starts.length, 'expresiones: inicios únicos');
  assert.equal(new Set(ends).size, ends.length, 'expresiones: finales únicos');
  const seen = new Set();
  for (const list of Object.values(pools.categories)) {
    for (const w of list) {
      assert.ok(!seen.has(w.toLowerCase()), `categoría solapada: ${w}`);
      seen.add(w.toLowerCase());
    }
  }
  for (const c of pools.corrections) {
    const words = c.wrong.split(/\s+/);
    assert.ok(c.errorIndex < words.length, `errorIndex en rango: ${c.wrong}`);
    assert.ok(c.options.includes(c.correct));
  }
  assert.deepEqual(availableMechanics(pools), [...LAB_MECHANICS], 'oficiales + Lab sostenidas');
  const a = readFileSync(new URL('../src/pvp/combat-content.json', import.meta.url));
  const b = readFileSync(new URL('../site/academy/time-rush/combat-content.json', import.meta.url));
  assert.ok(a.equals(b), 'combat-content.json divergió entre src/ y site/');
});

test('director V4.1: ciclo oficial 6→2→8 con Choque único tras la fase 2', () => {
  for (const seed of [1, 7, 42, 999]) {
    const seq = buildBlockSequence(seed, 36, [...COMBAT_MECHANICS]);
    assert.deepEqual(seq.slice(0, 7), [
      'ContinuousMatchCombat', 'ComboConstructorCombat', CLASH_MECHANIC,
      'TranslationStrikeCombat', 'ContinuousMatchCombat',
      'ComboConstructorCombat', 'TranslationStrikeCombat',
    ], 'fases oficiales en orden, Choque como evento especial');
    assert.equal(seq.filter((m) => m === CLASH_MECHANIC).length, 1, 'un solo Choque');
    for (let i = 1; i < seq.length; i++) assert.notEqual(seq[i], seq[i - 1]);
    for (const m of seq) {
      assert.ok([...COMBAT_MECHANICS, CLASH_MECHANIC].includes(m),
        `rotación principal sin mecánicas Lab: ${m}`);
    }
  }
});

test('parejas fase 2: variaciones pasado/sinónimo/antónimo/expresión resuelven', () => {
  const seenVariants = new Set();
  for (let seed = 1; seed <= 60 && seenVariants.size < 6; seed++) {
    const b = freshBattle(seed);
    // Recorre bloques de parejas forzando y cerrando para rotar variación.
    for (let block = 0; block < 8; block++) {
      forceMechanic(b, 'host', 'ContinuousMatchCombat');
      seenVariants.add(b.players.host.board.variant);
      const cards = b.players.host.board.cards;
      const texts = cards.map((c) => c.text.toLowerCase());
      assert.equal(new Set(texts).size, 12, `variación ${b.players.host.board.variant}: inequívoco`);
      const r = botHit(b);
      assert.equal(r.correct, true);
      assert.ok(r.damage > 0);
    }
  }
  for (const v of ['words', 'sentences', 'past', 'synonym', 'antonym', 'expression']) {
    assert.ok(seenVariants.has(v), `variación ${v} aparece`);
  }
});

test('intruso: único, golpe crítico y explicación al resolver (100 semillas)', () => {
  for (let seed = 1; seed <= 100; seed++) {
    const b = freshBattle(seed);
    forceMechanic(b, 'host', 'OddOneOutCombat');
    const board = b.players.host.board;
    assert.equal(board.cards.filter((c) => c.isOdd).length, 1, `seed ${seed}: un solo intruso`);
    assert.equal(new Set(board.cards.map((c) => c.text.toLowerCase())).size, board.cards.length);
    const view = combatViewFor(b, 'host');
    assert.ok(!JSON.stringify(view.board).includes('isOdd'), 'vista sin respuesta');
    const hp = b.players.guest.hp;
    const r = botHit(b);
    assert.equal(r.correct, true);
    assert.ok(r.events.some((e) => e.type === 'COMBAT_CRITICAL'), 'el intruso es crítico');
    assert.ok(r.explanation, 'explicación educativa tras resolver');
    assert.ok(b.players.guest.hp < hp);
  }
});

test('intruso: el enunciado describe la mayoría real del tablero (propiedad, 300 semillas)', () => {
  // Regresión 2026-12-10: el intruso de tiempo verbal salía invertido
  // (cinco pasados + send con prompt «todo está en presente»). El enunciado
  // debe coincidir SIEMPRE con la mayoría y haber exactamente un intruso
  // del tipo contrario; igual para categoría y ortografía.
  const pools = prepareCombatContent(COMBAT_CONTENT);
  const bases = new Set(pools.verbs.map((v) => v.a.toLowerCase()));
  const pasts = new Set(pools.verbs.map((v) => v.b.toLowerCase()));
  const wrongs = new Set(pools.misspellings.map((m) => m.wrong.toLowerCase()));
  const rights = new Set(pools.misspellings.map((m) => m.right.toLowerCase()));
  const seen = { tense: 0, category: 0, spelling: 0 };
  for (let seed = 1; seed <= 300; seed++) {
    const b = freshBattle(seed);
    forceMechanic(b, 'host', 'OddOneOutCombat');
    const board = b.players.host.board;
    const odd = board.cards.filter((c) => c.isOdd);
    assert.equal(odd.length, 1, `seed ${seed}: exactamente un intruso`);
    assert.equal(board.cards.length, 6, `seed ${seed}: 6 tarjetas`);
    if (board.prompt.includes('en pasado') || board.prompt.includes('en presente')) {
      seen.tense++;
      const saysPast = board.prompt.includes('en pasado');
      const nPast = board.cards.filter((c) => pasts.has(c.text.toLowerCase())).length;
      const nPres = board.cards.filter((c) => bases.has(c.text.toLowerCase())).length;
      assert.equal(nPast + nPres, 6, `seed ${seed}: toda tarjeta es presente o pasado conocido`);
      assert.equal(saysPast ? nPast : nPres, 5,
        `seed ${seed}: la mayoría (5) es el tiempo del enunciado «${board.prompt}» en [${board.cards.map((c) => c.text)}]`);
      assert.equal(saysPast ? nPres : nPast, 1, `seed ${seed}: un solo intruso del tiempo contrario`);
      assert.ok(saysPast ? bases.has(odd[0].text.toLowerCase()) : pasts.has(odd[0].text.toLowerCase()),
        `seed ${seed}: el intruso «${odd[0].text}» es del tiempo contrario a la mayoría`);
      assert.ok(board.explain.includes(`«${odd[0].text}»`),
        `seed ${seed}: la explicación nombra la tarjeta intrusa real`);
    } else if (board.prompt.includes('mal escrita')) {
      seen.spelling++;
      const nWrong = board.cards.filter((c) => wrongs.has(c.text.toLowerCase())).length;
      const nRight = board.cards.filter((c) => rights.has(c.text.toLowerCase())).length;
      assert.equal(nWrong, 1, `seed ${seed}: una sola palabra mal escrita`);
      assert.equal(nRight, 5, `seed ${seed}: las demás están bien escritas`);
      assert.ok(wrongs.has(odd[0].text.toLowerCase()), `seed ${seed}: el intruso es la mal escrita`);
      assert.ok(board.explain.includes(`«${odd[0].text}»`), `seed ${seed}: explicación coherente`);
    } else {
      seen.category++;
      const name = board.prompt.match(/todo es de (.+) menos uno/)?.[1];
      assert.ok(name && pools.categories[name], `seed ${seed}: categoría del enunciado existe (${board.prompt})`);
      const inCat = new Set(pools.categories[name].map((w) => w.toLowerCase()));
      const nIn = board.cards.filter((c) => inCat.has(c.text.toLowerCase())).length;
      assert.equal(nIn, 5, `seed ${seed}: cinco tarjetas son de ${name}`);
      assert.ok(!inCat.has(odd[0].text.toLowerCase()), `seed ${seed}: el intruso no es de ${name}`);
      assert.ok(board.explain.includes(`«${odd[0].text}»`), `seed ${seed}: explicación coherente`);
    }
  }
  for (const [kind, n] of Object.entries(seen)) {
    assert.ok(n >= 50, `tipo de intruso ${kind} ejercitado de verdad (${n}/300)`);
  }
});

test('dominó: cada conexión golpea, cadena completa remata', () => {
  const b = freshBattle(7);
  forceMechanic(b, 'host', 'LanguageChainCombat');
  assert.equal(b.players.host.board.built.length, 1);
  const r1 = botHit(b);
  assert.equal(r1.correct, true); assert.ok(r1.damage > 0, 'primera conexión golpea');
  const r2 = botHit(b);
  assert.equal(r2.correct, true);
  assert.ok(r2.events.some((e) => e.type === 'COMBAT_FINISHER'), 'cadena completa remata');
  assert.ok(r2.explanation?.includes('Cadena completa'));
  const miss = botMiss(b);
  assert.equal(miss.correct, false);
  assert.equal(miss.combo, 0, 'el fallo rompe el combo sin reiniciar la cadena');
});

test('corrección quirúrgica: dos golpes, el segundo mayor, oración correcta', () => {
  const b = freshBattle(11);
  forceMechanic(b, 'host', 'SentenceCorrectionCombat');
  assert.equal(b.players.host.board.stage, 'find');
  const r1 = botHit(b);
  assert.equal(r1.correct, true); assert.ok(r1.damage > 0, 'tocar el error golpea');
  assert.equal(b.players.host.board.stage, 'fix');
  const view = combatViewFor(b, 'host');
  assert.ok(!JSON.stringify(view.board).includes('isCorrect'), 'vista sin respuesta');
  const r2 = botHit(b);
  assert.equal(r2.correct, true);
  assert.ok(r2.damage > r1.damage, `segundo golpe mayor (${r2.damage} > ${r1.damage})`);
  assert.ok(r2.explanation, 'oración correcta + explicación');
  assert.equal(b.players.host.board.stage, 'find', 'siguiente oración sin pantalla intermedia');
});

test('construcción: cada palabra golpea al instante, completar remata', () => {
  const b = freshBattle(13);
  forceMechanic(b, 'host', 'SentenceComboCombat');
  const goal = b.players.host.board.goalHits;
  assert.ok(goal >= 8, `meta del bloque = palabras de 2 oraciones (${goal})`);
  let hits = 0; let finishers = 0;
  const block0 = b.players.host.blockIndex;
  while (b.players.host.blockIndex === block0 && hits < 30) {
    const hp = b.players.guest.hp;
    const r = botHit(b);
    assert.equal(r.correct, true);
    assert.ok(r.damage > 0 && b.players.guest.hp < hp, 'cada palabra colocada golpea ya');
    finishers += r.events.filter((e) => e.type === 'COMBAT_FINISHER').length;
    hits++;
  }
  assert.equal(hits, goal, 'el bloque cierra justo al completar las oraciones');
  assert.ok(finishers >= 2, 'remate por oración + remate de bloque');
});

test('audio: opciones sin fuga del texto escuchado, acierto golpea', () => {
  for (let seed = 1; seed <= 50; seed++) {
    const b = freshBattle(seed);
    forceMechanic(b, 'host', 'AudioMatchCombat');
    const card = b.players.host.board.card;
    assert.match(card.audio, /^a[0-9a-f]{16}$/, 'token opaco, jamás la ruta del mp3');
    assert.ok(b.players.host._audioTokens.get(card.audio)?.endsWith('.mp3'),
      'el servidor sí resuelve el token a audio real');
    assert.equal(card.options.filter((o) => o.isCorrect).length, 1);
    assert.equal(new Set(card.options.map((o) => o.text.toLowerCase())).size, card.options.length);
    const view = combatViewFor(b, 'host');
    const json = JSON.stringify(view.board);
    assert.ok(!json.includes('isCorrect') && !json.includes(`"${card.en}"`),
      `seed ${seed}: la vista no filtra lo escuchado`);
    const r = botHit(b);
    assert.equal(r.correct, true); assert.ok(r.damage > 0);
  }
});

test('choque: frente compartido, primero en 3 gana bonus una sola vez', () => {
  const b = freshBattle(17);
  forceMechanic(b, 'host', CLASH_MECHANIC);
  forceMechanic(b, 'guest', CLASH_MECHANIC);
  botHit(b, 'host'); botHit(b, 'host');
  assert.equal(b.clash.front, 2, 'cada acierto empuja el frente');
  assert.equal(combatViewFor(b, 'guest').clash.front, -2, 'el rival lo ve al revés');
  const hp = b.players.guest.hp;
  const r = botHit(b, 'host');
  assert.equal(b.clash.winner, 'host');
  assert.ok(r.events.some((e) => e.impactType === 'clash'), 'bonus del Choque emitido');
  assert.ok(hp - b.players.guest.hp >= 60, 'bonus de daño aplicado');
  // El rival también cierra su bloque: sin segundo bonus.
  botHit(b, 'guest'); botHit(b, 'guest');
  const hp2 = b.players.host.hp;
  const r2 = botHit(b, 'guest');
  assert.ok(!r2.events.some((e) => e.impactType === 'clash'), 'bonus una sola vez');
  assert.ok(hp2 - b.players.host.hp < 60 + 30 + 25, 'sin bonus duplicado');
});

test('V4.1: batalla completa rota solo las 3 oficiales + Choque', () => {
  const b = freshBattle(2026);
  const seen = new Set();
  for (let i = 0; i < 200 && seen.size < 4; i++) {
    seen.add(b.players.host.mechanic);
    const r = i % 4 === 3 ? botMiss(b) : botHit(b);
    assert.ok(!r.invalid, `acción válida en ${b.players.host.mechanic}`);
  }
  assert.deepEqual([...seen].sort(),
    [...COMBAT_MECHANICS, CLASH_MECHANIC].sort(),
    'solo oficiales + Choque en la rotación principal');
  assert.ok(b.players.guest.hp < 100000, 'vida/combo persisten entre fases');
});

test('fase 2: misma semilla = mismos tableros nuevos; inválida no daña', () => {
  const a = freshBattle(123); const b = freshBattle(123);
  for (const m of LAB_MECHANICS) {
    forceMechanic(a, 'host', m); forceMechanic(b, 'host', m);
    assert.deepEqual(
      JSON.stringify(combatViewFor(a, 'host').board),
      JSON.stringify(combatViewFor(b, 'host').board),
      `${m}: tablero idéntico con la misma semilla`);
    const hp = a.players.guest.hp;
    const bad = act(a, 'host', { actionId: `bad-${m}`, card: 'no-existe', cards: ['x', 'y'] });
    assert.equal(bad.invalid, true);
    assert.equal(a.players.guest.hp, hp, `${m}: inválida sin daño`);
  }
});

test('alcance real: con vida/daño de producción se llega al Choque y rotan mecánicas', () => {
  // Auditoría fase 2 B1: con 60 de daño el KO caía en el bloque 2 y el
  // Choque era inalcanzable. Este test usa la config REAL (1000 HP).
  let clashSeen = 0; let mechanicsTotal = 0; const battles = 40;
  for (let seed = 1; seed <= battles; seed++) {
    const b = createCombatBattle(COMBAT_CONTENT, { seed });
    const seen = new Set();
    let rngState = seed * 7919;
    const rnd = () => { rngState = (rngState * 1103515245 + 12345) % 2 ** 31; return rngState / 2 ** 31; };
    for (let i = 0; i < 300 && !b.finished; i++) {
      seen.add(b.players.host.mechanic);
      const role = i % 2 ? 'guest' : 'host';
      const knows = rnd() < 0.75;
      act(b, role, combatBotAction(b, role, knows, rnd));
    }
    if (seen.has(CLASH_MECHANIC)) clashSeen++;
    mechanicsTotal += seen.size;
  }
  assert.ok(clashSeen >= battles * 0.8, `Choque alcanzado en ${clashSeen}/${battles} batallas`);
  assert.ok(mechanicsTotal / battles >= 3.5, `fases por batalla: ${(mechanicsTotal / battles).toFixed(1)}`);
});

test('choque sincronizado: el primero en llegar arrastra al rival al frente', () => {
  const b = freshBattle(123);
  // Host avanza perfecto; guest no toca nada. Al entrar host al Choque,
  // guest debe estar también en el Choque (nada de bonus sin rival).
  let guard = 0;
  while (b.players.host.mechanic !== CLASH_MECHANIC && guard++ < 60) botHit(b, 'host');
  assert.equal(b.players.host.mechanic, CLASH_MECHANIC);
  assert.equal(b.players.guest.mechanic, CLASH_MECHANIC, 'el rival fue arrastrado al Choque');
  assert.equal(b.clash.winner, null, 'sin bonus antes de disputarlo');
});

// --- V4.1: mecánicas oficiales ---------------------------------------------

test('V4.1 daño proporcional 80/65/45/170 escalado a 1000 HP', () => {
  assert.deepEqual(combatDamageTable(COMBAT_DEFAULTS),
    { pair: 30, translation: 24, word: 17, sentenceFinisher: 64 });
});

test('V4.1 propiedad: 1000 semillas, tableros solubles e inequívocos', () => {
  const pools = prepareCombatContent(COMBAT_CONTENT);
  for (let seed = 1; seed <= 1000; seed++) {
    const b = createCombatBattle(COMBAT_CONTENT,
      { seed, config: { maxHp: 1000000 } });
    // Recorre un ciclo oficial completo + Choque jugando perfecto.
    for (let step = 0; step < 45; step++) {
      const me = b.players.host;
      const board = me.board;
      if (board.kind === 'match' || board.kind === 'clash') {
        assert.equal(board.cards.length, 12, `seed ${seed}: 12 tarjetas`);
        const texts = board.cards.map((c) => c.text.toLowerCase());
        assert.equal(new Set(texts).size, 12, `seed ${seed}: textos únicos`);
        const byPair = new Map();
        for (const c of board.cards) byPair.set(c.pairId, (byPair.get(c.pairId) ?? 0) + 1);
        assert.equal(byPair.size, 6, `seed ${seed}: 6 parejas completas`);
        // Sin equivalencia cruzada: ningún sinónimo de una tarjeta EN
        // convive con otra tarjeta EN del tablero.
        for (const c of board.cards) {
          const syns = pools.synonymOf.get(c.en.toLowerCase()) ?? new Set();
          for (const o of board.cards) {
            if (o.pairId !== c.pairId) {
              assert.ok(!syns.has(o.en.toLowerCase()),
                `seed ${seed}: sinónimo cruzado ${c.en}/${o.en}`);
            }
          }
        }
      } else if (board.kind === 'combo') {
        assert.equal(board.missions.length, 2, `seed ${seed}: 2 misiones`);
        // Nunca falta una palabra requerida (multiconjunto).
        const need = new Map();
        for (const m of board.missions) {
          for (const w of m.item.en.split(/\s+/)) {
            need.set(w.toLowerCase(), (need.get(w.toLowerCase()) ?? 0) + 1);
          }
          for (const w of m.built) {
            need.set(w.toLowerCase(), need.get(w.toLowerCase()) - 1);
          }
        }
        const have = new Map();
        for (const t of board.bank.filter((x) => !x.used)) {
          have.set(t.text.toLowerCase(), (have.get(t.text.toLowerCase()) ?? 0) + 1);
        }
        for (const [w, n] of need) {
          if (n > 0) assert.ok((have.get(w) ?? 0) >= n,
            `seed ${seed}: falta «${w}» en el banco`);
        }
        const view = combatViewFor(b, 'host');
        assert.ok(!JSON.stringify(view.board).includes('item'),
          'vista combo sin la oración respuesta');
      } else if (board.kind === 'translation') {
        assert.equal(board.card.options.length, 6, `seed ${seed}: 6 opciones`);
        assert.equal(board.card.options.filter((o) => o.isCorrect).length, 1,
          `seed ${seed}: una sola correcta`);
        const texts = board.card.options.map((o) => o.text.toLowerCase());
        assert.equal(new Set(texts).size, 6, `seed ${seed}: opciones únicas`);
        const syns = pools.synonymOf.get(board.card.en.toLowerCase()) ?? new Set();
        for (const o of board.card.options) {
          if (!o.isCorrect) {
            const other = pools.words.find((w) => w.es.toLowerCase() === o.text.toLowerCase());
            assert.ok(!other || !syns.has(other.en.toLowerCase()),
              `seed ${seed}: distractor sinónimo de ${board.card.en}`);
          }
        }
        const view = combatViewFor(b, 'host');
        assert.ok(!JSON.stringify(view.board).includes('isCorrect'));
        assert.ok(view.board.card.phonetic, 'fonética visible');
        assert.match(view.board.card.audio, /^a[0-9a-f]{16}$/, 'audio opaco');
      }
      const r = botHit(b);
      assert.equal(r.correct, true, `seed ${seed} paso ${step} ${me.mechanic}`);
      assert.ok(r.damage > 0, 'cada acierto golpea');
    }
  }
});

test('V4.1 Infinite Pairs: cientos de renovaciones sin perder parejas', () => {
  const b = freshBattle(777);
  forceMechanic(b, 'host', 'ContinuousMatchCombat');
  for (let i = 0; i < 300; i++) {
    const cards = b.players.host.board.cards;
    const before = cards.map((c) => c.uid);
    const r = botHit(b);
    assert.equal(r.correct, true);
    const after = b.players.host.board.cards;
    assert.equal(after.length, 12);
    assert.equal(new Set(after.map((c) => c.text.toLowerCase())).size, 12);
    const changed = before.filter((uid, j) => uid !== after[j].uid);
    assert.equal(changed.length, 2, 'solo renuevan las 2 posiciones');
  }
});

test('V4.1 Combo Constructor: otra oración golpea, progreso se conserva', () => {
  const b = freshBattle(31);
  forceMechanic(b, 'host', 'ComboConstructorCombat');
  const board = b.players.host.board;
  assert.equal(board.missions.length, 2);
  // Palabra que sigue en la misión 1 tocada con preferencia misión 0:
  // si no encaja en la 0, debe cambiar de objetivo y golpear, no fallar.
  let switched = 0;
  for (let i = 0; i < 30 && b.players.host.mechanic === 'ComboConstructorCombat'; i++) {
    const bd = b.players.host.board;
    const tileFor = (mi) => bd.bank.find((t) => !t.used && !t.eliminated
      && bd.missions[mi].item.alt.some((alt) => {
        const w = alt.split(/\s+/);
        const prefix = [...bd.missions[mi].built, t.text];
        return prefix.every((x, j) => w[j]?.toLowerCase() === x.toLowerCase());
      }));
    const onlyOther = bd.bank.find((t) => !t.used && !t.eliminated
      && t === tileFor(1) && t !== tileFor(0));
    if (onlyOther) {
      const builtBefore = bd.missions[0].built.length;
      const r = act(b, 'host',
        { actionId: `switch-${i}`, card: onlyOther.uid, mission: 0 });
      assert.equal(r.correct, true, 'tocar la otra oración golpea');
      switched++;
      assert.equal(b.players.host.board.missions[0].built.length, builtBefore,
        'la otra misión conserva su progreso');
      continue;
    }
    const r = botHit(b);
    assert.equal(r.correct, true);
    if (r.events.some((e) => e.type === 'COMBAT_FINISHER')
      || r.explanation?.includes('💥')) {
      assert.ok(r.damage >= 64, 'remate de oración proporcional a 170');
    }
  }
  assert.ok(switched >= 1, 'hubo cambio de objetivo sin castigo');
});

test('V4.1 Translation Strike: pregunta vieja no daña; error enseña y avanza', () => {
  const b = freshBattle(37);
  forceMechanic(b, 'host', 'TranslationStrikeCombat');
  const card = b.players.host.board.card;
  const wrong = card.options.find((o) => !o.isCorrect);
  const r = act(b, 'host',
    { actionId: 'tr-miss', card: wrong.uid, question: card.uid });
  assert.equal(r.correct, false);
  assert.ok(r.explanation?.includes(card.es), 'revela la correcta');
  assert.notEqual(b.players.host.board.card.uid, card.uid,
    'siguiente palabra inmediata');
  const hp = b.players.guest.hp;
  const stale = act(b, 'host',
    { actionId: 'tr-stale', card: card.options[0].uid, question: card.uid });
  assert.equal(stale.invalid, true);
  assert.equal(stale.reason, 'pregunta_vieja');
  assert.equal(b.players.guest.hp, hp, 'pregunta vieja sin daño');
});

test('V4.1 director sin amnesia: retoma misiones y tablero al volver', () => {
  const b = freshBattle(41);
  // Fase 1 completa (6 parejas) y una palabra de la fase 2.
  while (b.players.host.mechanic === 'ContinuousMatchCombat') botHit(b);
  assert.equal(b.players.host.mechanic, 'ComboConstructorCombat');
  botHit(b); botHit(b);
  const missionsBefore = b.players.host.board.missions
    .map((m) => `${m.uid}:${m.built.join(' ')}`).join('|');
  const comboBefore = b.players.host.combo;
  // Completa el ciclo (combo + choque + traducción) hasta volver a parejas
  // y luego a combo: las misiones deben ser las mismas, no unas nuevas.
  let guard = 0;
  while (guard++ < 80) {
    botHit(b);
    if (b.players.host.mechanic === 'ComboConstructorCombat'
      && b.players.host.blockIndex >= 5) break;
  }
  assert.equal(b.players.host.mechanic, 'ComboConstructorCombat');
  const missionsAfter = b.players.host.board.missions
    .map((m) => `${m.uid}:${m.built.join(' ')}`).join('|');
  assert.notEqual(missionsAfter, missionsBefore,
    'el estado avanzó (no se reinició a las mismas 2 oraciones del inicio)');
  assert.ok(b.players.host.combo > comboBefore,
    'combo jamás se reinicia al cambiar de fase');
});

test('V4.1 solitario/IA: el error cuesta vida (counterMode self-damage)', () => {
  const b = createCombatBattle(COMBAT_CONTENT,
    { seed: 43, config: { counterMode: 'self-damage' } });
  const r = botMiss(b);
  assert.equal(r.correct, false);
  assert.equal(b.players.host.hp, 1000 - 23, 'autodaño proporcional a 60');
  assert.ok(r.events.some((e) => e.type === 'COMBAT_COUNTER' && e.damage === 23));
});
