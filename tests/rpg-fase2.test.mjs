// Tests KELO RPG fase 2 · node --test tests/rpg-fase2.test.mjs
// Tablero de destino + atributos permanentes, jefes de capítulo y QTE.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  createProfile, coliseoMods, masteryAttributes, boardView, boardNodes,
  wordAttribute, RpgError,
} from '../src/rpg/engine.mjs';
import {
  bossCatalog, startBoss, bossPublic, bossNextExercise, answerBoss,
  bossTelegraph, answerTelegraph, answerQte, standaloneQte, resolveStandaloneQte,
} from '../src/rpg/boss.mjs';
import { RPG_CONFIG as C } from '../src/rpg/config.mjs';
import { CURRICULUM } from '../site/lingo/content.mjs';
import WORDS from '../src/rpg/words.json' with { type: 'json' };

function seeded(seed = 11) {
  let s = seed;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; };
}
const profile = () => createProfile({ id: 'rpg_test2', name: 'Ana', rng: seeded() });
const NOW = Date.UTC(2026, 11, 11, 18, 0, 0);

function giveMastery(p, rank, points) {
  p.mastery[String(rank)] = {
    points, step: 2, streak: 0, contexts: { 'Calle:reconocer': 3 },
    today: { day: '', contexts: {} }, correct: 10, attempts: 12,
  };
}

test('tablero: 721 nodos entre zonas y bandas, sin crear progreso fantasma', () => {
  const p = profile();
  const board = boardView(WORDS, p);
  assert.equal(board.totals.words, 721);
  assert.equal(board.zones.reduce((s, z) => s + z.total, 0), 721);
  assert.equal(board.bands.reduce((s, b) => s + b.total, 0), 721);
  assert.equal(board.totals.wordsStarted, 0);
  const nodes = boardNodes(WORDS, p, { band: 0 });
  assert.equal(nodes.length, 100);
  assert.equal(Object.keys(p.mastery).length, 0, 'mirar el tablero no crea maestría');
  const zoneNodes = boardNodes(WORDS, p, { zone: WORDS[0].zone });
  assert.ok(zoneNodes.every((n) => n.zone === WORDS[0].zone));
});

test('atributos permanentes: desbloqueos por palabra, dificultad escala el valor', () => {
  const p = profile();
  giveMastery(p, 1, 70);   // nivel 4, banda fácil
  giveMastery(p, 721, 70); // nivel 4, banda difícil: paga más
  const attrs = masteryAttributes(p);
  assert.equal(attrs.unlocks, 8);
  assert.ok(attrs.total > 0);
  const easy = attrs.byAttribute[wordAttribute(1)];
  const hard = attrs.byAttribute[wordAttribute(721)];
  if (wordAttribute(1) !== wordAttribute(721)) {
    assert.ok(hard.value > easy.value, 'la palabra difícil desbloquea más atributo');
  }
  const board = boardView(WORDS, p);
  assert.equal(board.totals.wordsMastered, 2);
  assert.equal(board.totals.unlocks, 8);
});

test('atributos de maestría cuentan en Coliseo dentro del techo +40%', () => {
  const p = profile();
  for (let rank = 1; rank <= 721; rank++) giveMastery(p, rank, 500);
  const mods = coliseoMods(p);
  assert.ok(mods.attributeBonus > 0);
  assert.ok(mods.advantage <= C.coliseo.maxAdvantage + 1e-9,
    `ventaja ${mods.advantage} no pasa el techo`);
});

test('catálogo de jefes: uno por unidad de KeloLingo', () => {
  const bosses = bossCatalog();
  assert.equal(bosses.length, CURRICULUM.length);
  for (const b of bosses) {
    assert.ok(b.name && b.icon && b.hp > 0);
    const unit = CURRICULUM.find(u => u.id === b.unitId);
    const player = profile();
    startBoss(player, b.unitId, CURRICULUM, { rng: seeded(), now: NOW });
    bossNextExercise(player, CURRICULUM, { rng: seeded(), now: NOW });
    const { exercise } = bossPublic(player);
    assert.ok(exercise.prompt);
    assert.equal(exercise.answer, undefined);
    assert.ok(JSON.stringify(unit.lessons).includes(player.boss.pending.reteach.en), b.unitId);
  }
});

test('jefe: ejercicios solo del contenido de su unidad y sin respuesta pública', () => {
  const p = profile();
  startBoss(p, 'u1', CURRICULUM, { rng: seeded(3), now: NOW });
  bossNextExercise(p, CURRICULUM, { rng: seeded(4), now: NOW });
  const state = bossPublic(p);
  assert.equal(state.active, true);
  assert.ok(state.exercise?.prompt);
  assert.equal(state.exercise.answer, undefined, 'la respuesta nunca viaja al cliente');
  const unitText = JSON.stringify(CURRICULUM[0].lessons);
  for (const opt of state.exercise.options || []) {
    assert.ok(unitText.includes(opt), `opción «${opt}» sale de la unidad 1`);
  }
});

test('jefe: acierto daña al jefe, error daña al jugador y re-enseña', () => {
  const p = profile();
  const rng = seeded(5);
  startBoss(p, 'u2', CURRICULUM, { rng, now: NOW });
  bossNextExercise(p, CURRICULUM, { rng, now: NOW });
  const hpBefore = p.boss.bossHp;
  const ok = answerBoss(p, CURRICULUM, p.boss.pending?.answer ?? '__', { rng, now: NOW });
  // Si el acierto disparó QTE, el daño ya se aplicó igual.
  assert.equal(ok.correct, true);
  assert.ok(ok.damageToBoss > 0 && p.boss.bossHp < hpBefore);
  if (p.boss.qte) answerQte(p, CURRICULUM, p.boss.qte.answer, { rng, now: NOW });
  const playerBefore = p.boss.playerHp;
  const bad = answerBoss(p, CURRICULUM, 'respuesta imposible xyz', { rng, now: NOW });
  assert.equal(bad.correct, false);
  assert.ok(bad.damageToPlayer > 0 && p.boss.playerHp < playerBefore);
  assert.ok(bad.reteach, 'teach-first: al fallar se re-enseña');
});

test('jefe: ataque espontáneo con aviso; esquivar respondiendo evita el daño', () => {
  const p = profile();
  const rng = seeded(6);
  startBoss(p, 'u1', CURRICULUM, { rng, now: NOW });
  bossNextExercise(p, CURRICULUM, { rng, now: NOW });
  const early = bossTelegraph(p, CURRICULUM, { rng, now: NOW + 1000 });
  assert.equal(early.telegraph, null, 'antes de tiempo no ataca');
  const warned = bossTelegraph(p, CURRICULUM, { rng, now: NOW + 60_000 });
  assert.ok(warned.telegraph, 'el jefe anuncia su ataque');
  assert.equal(warned.telegraph.exercise.answer, undefined);
  const hp = p.boss.playerHp;
  const dodged = answerTelegraph(p, CURRICULUM, p.boss.telegraph.exercise.answer, { rng, now: NOW + 61_000 });
  assert.equal(dodged.correct, true);
  assert.equal(p.boss.playerHp, hp, 'esquivar evita todo el daño');
});

test('jefe: victoria paga recompensas en servidor y marca la unidad', () => {
  const p = profile();
  const rng = seeded(7);
  startBoss(p, 'u1', CURRICULUM, { rng, now: NOW });
  p.boss.bossHp = 10; // a un golpe
  bossNextExercise(p, CURRICULUM, { rng, now: NOW });
  const goldBefore = p.gold;
  const r = answerBoss(p, CURRICULUM, p.boss.pending.answer, { rng, now: NOW });
  // Puede disparar QTE ejecutar en vez de morir directo: se resuelve.
  if (p.boss.qte) answerQte(p, CURRICULUM, p.boss.qte.answer, { rng, now: NOW });
  assert.equal(p.boss.finished, 'victoria');
  assert.equal(p.bossWins.u1, true);
  assert.ok(p.gold > goldBefore, 'oro de recompensa');
  assert.ok(r.state.rewards || p.boss.rewards, 'recompensas declaradas');
});

test('QTE suelto: acierto da efecto, la respuesta no se expone en el pendiente público', () => {
  const p = profile();
  const pending = standaloneQte(WORDS, p, { rng: seeded(8), now: NOW });
  assert.ok(pending.prompt && pending.expiresAt > NOW);
  const r = resolveStandaloneQte(p, pending, pending._answer, { now: NOW + 1000 });
  assert.equal(r.correct, true);
  assert.ok(r.effect?.kind);
  const pending2 = standaloneQte(WORDS, p, { rng: seeded(9), now: NOW });
  const r2 = resolveStandaloneQte(p, pending2, 'no es esto', { now: NOW + 1000 });
  assert.equal(r2.correct, false);
});

test('jefe inválido o sin batalla: error claro, nunca silencio', () => {
  const p = profile();
  assert.throws(() => startBoss(p, 'u99', CURRICULUM, { rng: seeded(), now: NOW }), RpgError);
  assert.throws(() => answerBoss(p, CURRICULUM, 'x', { rng: seeded(), now: NOW }), RpgError);
});
