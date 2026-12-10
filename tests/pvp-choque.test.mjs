// Tests del CHOQUE DE PODERES + barra épica de empuje (fundador,
// 2026-12-10): «que sea una batalla que se empuje hacia un lado según
// quien vaya ganando» y «céntrate en hacer que esa barra sea épica, eso
// representa la batalla».
// Servidor: secuencia de tres ejercicios en el primer hueco de eventos,
// frente autoritativo (acierto empuja, fallo deja avanzar al enemigo),
// ganador = primero en completar 3 aciertos o frente más lejos al cerrar,
// premio simétrico +150, sin solape con JEFE FINAL ni muerte súbita, y el
// bot de práctica lo juega con las mismas reglas (pasa por el motor).
// Cliente: contrato de la barra épica (haz azul/rojo + núcleo) y del
// empuje de luchadores sin romper el viewport limpio del PR #227.
// Ejecutar: node --test tests/pvp-choque.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createPvpEngine, buildEventCalendar, eventAtIndex } from '../src/pvp/engine.mjs';

const corpus = Array.from({ length: 60 }, (_, i) => ({
  id: `t-${i}`,
  en: i % 2 ? `Sentence number ${i}.` : `word${i}`,
  es: i % 2 ? `Oración número ${i}.` : `palabra${i}`,
  kind: i % 2 ? 'sentence' : 'word',
}));

function seeded(seed = 42) {
  let s = seed;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; };
}
function setup(config) {
  let t = 1_000_000;
  const engine = createPvpEngine({ corpus, now: () => t, rnd: seeded(), config });
  return { engine, advance: (ms) => { t += ms; } };
}
function correctIndex(question) {
  const item = corpus.find((i) => i.en === question.prompt || i.es === question.prompt);
  const expected = question.mode === 1 ? item.en : item.es;
  return question.options.indexOf(expected);
}
const wrongIndex = (q) => (correctIndex(q) + 1) % q.options.length;
function ready(engine, advance, mode = 'battle') {
  const host = engine.createRoom('Ana', { mode });
  const guest = engine.joinRoom(host.inviteToken, 'Luis');
  engine.setReady(host.roomId, host.playerToken);
  engine.setReady(host.roomId, guest.playerToken);
  advance(3500); // cuenta atrás: la batalla arranca
  return { host, guest, roomId: host.roomId };
}
function answerCurrent(engine, roomId, token, correctly = true) {
  const q = engine.stateFor(roomId, token).question;
  return engine.answer(roomId, token, q.qIndex, correctly ? correctIndex(q) : wrongIndex(q));
}
/** Lleva a un jugador hasta el índice dado acertando (sin tocar el choque). */
function walkTo(engine, roomId, token, idx) {
  let guard = 0;
  while (engine.stateFor(roomId, token).question.qIndex < idx && guard++ < 60) {
    answerCurrent(engine, roomId, token, true);
  }
}

test('calendario: el primer hueco es siempre el CHOQUE (span 3), una vez por partida', () => {
  const cal = buildEventCalendar(123, [9, 19, 29], 40);
  assert.equal(cal[9].type, 'choque');
  assert.equal(cal[9].span, 3);
  assert.equal(Object.values(cal).filter((e) => e.type === 'choque').length, 1);
  assert.equal(eventAtIndex(cal, 11).type, 'choque'); // la secuencia dura 3
  assert.equal(eventAtIndex(cal, 12)?.type === 'choque', false);
  const race = buildEventCalendar(7, [19, 29, 39], 40);
  assert.equal(race[19].type, 'choque'); // Carrera: desde su primer hueco de eventos
});

test('choque: acierto empuja el frente, fallo deja avanzar al enemigo (autoritativo)', () => {
  const { engine, advance } = setup({ fun: { battleEventsAt: [2, 20, 30] } });
  const { host, guest, roomId } = ready(engine, advance);
  walkTo(engine, roomId, host.playerToken, 2);
  walkTo(engine, roomId, guest.playerToken, 2);
  const r1 = answerCurrent(engine, roomId, host.playerToken, true);
  assert.equal(r1.clash.front, 1); // Ana empuja hacia Luis
  assert.equal(r1.clash.myHits, 1);
  const r2 = answerCurrent(engine, roomId, guest.playerToken, false);
  assert.equal(r2.clash.front, -2); // desde Luis: Ana le está empujando el frente
  assert.equal(r2.clash.rivalHits, 1);
  // El estado que ve cada uno lleva el frente con SU signo.
  assert.equal(engine.stateFor(roomId, host.playerToken).clash.front, 2);
  assert.equal(engine.stateFor(roomId, guest.playerToken).clash.front, -2);
});

test('choque: completar primero los 3 aciertos gana al instante y paga +150', () => {
  const { engine, advance } = setup({ fun: { battleEventsAt: [2, 20, 30] } });
  const { host, guest, roomId } = ready(engine, advance);
  walkTo(engine, roomId, host.playerToken, 2);
  walkTo(engine, roomId, guest.playerToken, 2);
  answerCurrent(engine, roomId, host.playerToken, true);
  answerCurrent(engine, roomId, host.playerToken, true);
  const before = engine.stateFor(roomId, host.playerToken).you.score;
  const r = answerCurrent(engine, roomId, host.playerToken, true); // 3.º acierto
  assert.equal(r.clash.winner, 'me');
  assert.equal(r.clash.active, false);
  assert.equal(r.clashJustWon, true);
  assert.ok(r.score >= before + 150, `premio aplicado (${before} -> ${r.score})`);
  // Luis aún puede responder su secuencia, pero el choque ya está cerrado:
  const g = answerCurrent(engine, roomId, guest.playerToken, true);
  assert.equal(g.clash.winner, 'rival');
  assert.equal(g.clash.myHits, 0); // no suma tras el cierre
});

test('choque: si nadie completa, gana el frente más lejos al terminar la secuencia', () => {
  const { engine, advance } = setup({ fun: { battleEventsAt: [2, 20, 30] } });
  const { host, guest, roomId } = ready(engine, advance);
  walkTo(engine, roomId, host.playerToken, 2);
  walkTo(engine, roomId, guest.playerToken, 2);
  // Ana: acierta, falla, acierta (frente +1). Luis: falla, acierta, falla (+1 más para Ana).
  answerCurrent(engine, roomId, host.playerToken, true);
  answerCurrent(engine, roomId, host.playerToken, false);
  answerCurrent(engine, roomId, host.playerToken, true);
  answerCurrent(engine, roomId, guest.playerToken, false);
  answerCurrent(engine, roomId, guest.playerToken, true);
  const last = answerCurrent(engine, roomId, guest.playerToken, false);
  assert.equal(last.clash.active, false);
  assert.equal(last.clash.winner, 'rival'); // desde los ojos de Luis, ganó Ana
  assert.equal(last.clash.front, -2);
  assert.equal(engine.stateFor(roomId, host.playerToken).clash.bonusTo, 'me');
});

test('choque: empate de frente con secuencia jugada paga a ambos, nadie castigado', () => {
  const { engine, advance } = setup({ fun: { battleEventsAt: [2, 20, 30] } });
  const { host, guest, roomId } = ready(engine, advance);
  walkTo(engine, roomId, host.playerToken, 2);
  walkTo(engine, roomId, guest.playerToken, 2);
  for (const ok of [true, false, false]) answerCurrent(engine, roomId, host.playerToken, ok);
  let last;
  for (const ok of [true, false, false]) last = answerCurrent(engine, roomId, guest.playerToken, ok);
  assert.equal(last.clash.winner, 'draw');
  assert.equal(last.clash.bonusTo, 'both');
});

test('choque: el JEFE FINAL lo cierra por el frente (jamás se solapan)', () => {
  const { engine, advance } = setup({ fun: { battleEventsAt: [2, 20, 30] } });
  const { host, guest, roomId } = ready(engine, advance);
  walkTo(engine, roomId, host.playerToken, 2);
  answerCurrent(engine, roomId, host.playerToken, true); // frente +1, choque abierto
  // Reloj hasta la ventana del jefe (últimos 15 s de 60) con polls vivos.
  for (let i = 0; i < 9; i++) {
    advance(5000);
    engine.stateFor(roomId, host.playerToken);
    engine.stateFor(roomId, guest.playerToken);
  }
  const view = engine.stateFor(roomId, host.playerToken);
  assert.ok(view.boss, 'el jefe entró');
  assert.equal(view.clash.active, false);
  assert.equal(view.clash.winner, 'me');
});

test('choque: el bot de práctica lo juega con las mismas reglas del motor', () => {
  const { engine, advance } = setup({ fun: { battleEventsAt: [2, 20, 30] } });
  const room = engine.createPracticeRoom('Ana', { mode: 'battle', botLevel: 'vecina' });
  engine.setReady(room.roomId, room.playerToken);
  advance(3500);
  walkTo(engine, room.roomId, room.playerToken, 2);
  walkTo(engine, room.roomId, room.botToken, 2);
  const botAnswer = answerCurrent(engine, room.roomId, room.botToken, true);
  assert.equal(botAnswer.clash.myHits, 1); // el bot empuja como cualquiera
  assert.equal(botAnswer.clash.front, 1); // desde los ojos del bot
  assert.equal(engine.stateFor(room.roomId, room.playerToken).clash.front, -1);
});

// --- Contrato de cliente: barra épica + empuje, viewport limpio intacto ---
const pvpMjs = readFileSync(new URL('../site/academy/time-rush/pvp.mjs', import.meta.url), 'utf8');
const pvpCss = readFileSync(new URL('../site/academy/time-rush/pvp.css', import.meta.url), 'utf8');
const stageMjs = readFileSync(new URL('../site/academy/time-rush/pvp-kelffren.mjs', import.meta.url), 'utf8');

test('cliente: la barra épica sustituye al HP plano (haz azul/rojo + núcleo)', () => {
  assert.match(pvpMjs, /pvp-beam/);
  assert.match(pvpMjs, /data-beam-core/);
  assert.match(pvpCss, /\.pvp-beam/);
  assert.match(pvpCss, /pvp-beam-flow/); // la energía fluye, nunca barra muerta
  assert.match(pvpCss, /pvp-core-pulse/); // el núcleo late
});

test('cliente: empuje continuo — el frente mueve luchadores y núcleo con resorte', () => {
  assert.match(stageMjs, /setFront/);
  assert.match(pvpMjs, /setFront\(/);
  assert.match(pvpCss, /--push-me/);
});

test('cliente: evento CHOQUE anunciado limpio, puntos de secuencia en las placas', () => {
  assert.match(pvpMjs, /CHOQUE DE PODERES/);
  assert.match(stageMjs, /data-clash-dots/);
  assert.match(pvpCss, /prefers-reduced-motion/);
});
