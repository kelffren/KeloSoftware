// Tests del paquete «BATALLA A MUERTE» — muerte súbita del PvP Engine.
// Ejecutar desde la raíz del repo:
//   node --test tests/pvp-war.test.mjs
// La parte visual/sonora vive en el cliente (pvp.mjs) y no se prueba aquí;
// lo que SÍ se prueba es la única pieza de servidor del paquete: la muerte
// súbita (estado 'suddendeath'), su activación condicionada a una partida
// «viva» y sus tres salidas (acierto, bloqueo, precisión).
// Todo con reloj falso inyectado, como las demás suites del PvP.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createPvpEngine, PvpError } from '../src/pvp/engine.mjs';

// Corpus de juguete: 60 pares únicos palabra/oración (igual que las suites).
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
  return { engine, advance: (ms) => { t += ms; }, now: () => t };
}

function correctIndex(question) {
  const item = corpus.find((i) => i.en === question.prompt || i.es === question.prompt);
  const expected = question.mode === 1 ? item.en : item.es;
  return question.options.indexOf(expected);
}
const wrongIndex = (q) => (correctIndex(q) + 1) % q.options.length;

function ready(engine, mode = 'battle') {
  const host = engine.createRoom('Ana', { mode });
  const guest = engine.joinRoom(host.inviteToken, 'Luis');
  engine.setReady(host.roomId, host.playerToken);
  const view = engine.setReady(host.roomId, guest.playerToken);
  return { host, guest, roomId: host.roomId, endsAt: view.endsAt };
}

function answerCurrent(engine, roomId, token, correctly = true) {
  const q = engine.stateFor(roomId, token).question;
  return engine.answer(roomId, token, q.qIndex, correctly ? correctIndex(q) : wrongIndex(q));
}

const throwsCode = (fn, code, status) =>
  assert.throws(fn, (e) => e instanceof PvpError && e.code === code && e.status === status);

/**
 * Avanza el reloj manteniendo a ambos conectados: el cliente real hace
 * poll cada 600 ms, así que un salto seco de >45 s marcaría abandono
 * (correctamente). Aquí se avanza en pasos de 5 s con poll de ambos.
 */
function advanceAlive(engine, advance, roomId, host, guest, totalMs) {
  let left = totalMs;
  while (left > 0) {
    const step = Math.min(5000, left);
    advance(step);
    engine.stateFor(roomId, host.playerToken);
    engine.stateFor(roomId, guest.playerToken);
    left -= step;
  }
}

/**
 * Deja la sala empatada CON la partida viva: ambos aciertan una vez al
 * principio y otra vez a 5 s del final (dentro de la ventana de 10 s).
 * Batalla: 125 + 100 (sin bonus de rapidez tras 55 s) = 225 por cabeza.
 */
function liveTie(engine, advance, roomId, host, guest) {
  answerCurrent(engine, roomId, host.playerToken);
  answerCurrent(engine, roomId, guest.playerToken);
  advanceAlive(engine, advance, roomId, host, guest, 55000); // quedan 5 s
  answerCurrent(engine, roomId, host.playerToken);
  answerCurrent(engine, roomId, guest.playerToken);
}

test('muerte súbita: empate vivo al expirar → estado suddendeath, misma pregunta y 15 s', () => {
  const { engine, advance } = setup();
  const { host, guest, roomId, endsAt } = ready(engine);
  advance(3500); // empieza
  liveTie(engine, advance, roomId, host, guest);
  advance(5001); // expira el tiempo reglamentario

  const view = engine.stateFor(roomId, host.playerToken);
  assert.equal(view.state, 'suddendeath');
  assert.ok(view.suddenDeath, 'el estado expone la info de muerte súbita');
  assert.equal(view.suddenDeath.endsAt - view.serverNow <= 15000, true);
  assert.equal(view.endsAt, view.suddenDeath.endsAt, 'el reloj pasa a los 15 s del desempate');

  const qHost = view.question;
  const qGuest = engine.stateFor(roomId, guest.playerToken).question;
  assert.deepEqual(qHost, qGuest, 'la MISMA pregunta del desempate para los dos');
  assert.equal(qHost.qIndex, view.suddenDeath.qIndex);
  assert.equal(endsAt < view.endsAt, true, 'hay tiempo extra real');
});

test('muerte súbita: quien iba detrás salta al índice mayor (misma pregunta final)', () => {
  const { engine, advance } = setup();
  const { host, guest, roomId } = ready(engine);
  advance(3500);
  advanceAlive(engine, advance, roomId, host, guest, 50000); // quedan 10 s; lo siguiente es partida viva
  // Ana: acierto + 2 fallos → qIndex 3, 100 pts (sin rapidez). Luis: 1 acierto → qIndex 1, 100 pts.
  answerCurrent(engine, roomId, host.playerToken);
  answerCurrent(engine, roomId, host.playerToken, false);
  answerCurrent(engine, roomId, host.playerToken, false);
  answerCurrent(engine, roomId, guest.playerToken);
  advance(10001);

  const view = engine.stateFor(roomId, guest.playerToken);
  assert.equal(view.state, 'suddendeath');
  assert.equal(view.suddenDeath.qIndex, 3, 'el índice común es el mayor');
  assert.equal(view.you.qIndex, 3, 'Luis saltó del 1 al 3');
  assert.deepEqual(view.question, engine.stateFor(roomId, host.playerToken).question);
});

test('muerte súbita: el primer acierto gana al instante y marca winnerReason', () => {
  const { engine, advance } = setup();
  const { host, guest, roomId } = ready(engine);
  advance(3500);
  liveTie(engine, advance, roomId, host, guest);
  advance(5001);
  assert.equal(engine.stateFor(roomId, host.playerToken).state, 'suddendeath');

  const r = answerCurrent(engine, roomId, guest.playerToken);
  assert.equal(r.ok, true);
  assert.equal(r.state, 'finished', 'la batalla termina en esa misma respuesta');

  const { results } = engine.stateFor(roomId, host.playerToken);
  assert.equal(results.winner, 'guest');
  assert.equal(results.reason, 'suddendeath');
  assert.equal(results.winnerReason, 'suddendeath');
  assert.equal(results.guest.practiced.length, 3, 'la respuesta del desempate cuenta como practicada');
});

test('muerte súbita: fallar bloquea 3 s a quien falla (y solo a él); el rival puede ganar', () => {
  const { engine, advance } = setup();
  const { host, guest, roomId } = ready(engine);
  advance(3500);
  liveTie(engine, advance, roomId, host, guest);
  advance(5001);

  const q = engine.stateFor(roomId, host.playerToken).question;
  const wrong = engine.answer(roomId, host.playerToken, q.qIndex, wrongIndex(q));
  assert.equal(wrong.ok, false);
  assert.equal(wrong.suddenDeath.lockedMs, 3000, 'bloqueo de 3 s devuelto al cliente');
  assert.equal(wrong.nextQuestion.qIndex, q.qIndex, 'la misma pregunta le espera tras el bloqueo');

  // Reintentar durante el bloqueo: rechazado en el servidor.
  throwsCode(() => engine.answer(roomId, host.playerToken, q.qIndex, correctIndex(q)),
    'bloqueado_muerte_subita', 409);

  // El rival NO está bloqueado: acierta y gana en ese instante.
  const win = answerCurrent(engine, roomId, guest.playerToken);
  assert.equal(win.state, 'finished');
  assert.equal(engine.stateFor(roomId, host.playerToken).results.winner, 'guest');
});

test('muerte súbita: tras el bloqueo de 3 s se puede volver a intentar', () => {
  const { engine, advance } = setup();
  const { host, guest, roomId } = ready(engine);
  advance(3500);
  liveTie(engine, advance, roomId, host, guest);
  advance(5001);

  const q = engine.stateFor(roomId, host.playerToken).question;
  engine.answer(roomId, host.playerToken, q.qIndex, wrongIndex(q));
  advance(3000); // se acaba el bloqueo (siguen quedando 12 s de desempate)
  const r = engine.answer(roomId, host.playerToken, q.qIndex, correctIndex(q));
  assert.equal(r.ok, true);
  assert.equal(r.state, 'finished');
  assert.equal(engine.stateFor(roomId, guest.playerToken).results.winner, 'host');
});

test('muerte súbita: si nadie acierta en 15 s, gana la mayor precisión', () => {
  const { engine, advance } = setup();
  const { host, guest, roomId } = ready(engine);
  advance(3500);
  advanceAlive(engine, advance, roomId, host, guest, 50000); // quedan 10 s: partida viva
  // Mismo instante para todos: el primer acierto de cada uno vale 100 (lento,
  // sin bonus) y los siguientes 125 (instantáneos tras responder).
  // Ana: acierto(100) + fallo + acierto(125) = 225, precisión 2/3.
  // Luis: acierto(100) + acierto(125) = 225, precisión 2/2. Empate a puntos.
  answerCurrent(engine, roomId, host.playerToken);
  answerCurrent(engine, roomId, host.playerToken, false);
  answerCurrent(engine, roomId, host.playerToken);
  answerCurrent(engine, roomId, guest.playerToken);
  answerCurrent(engine, roomId, guest.playerToken);
  advance(10001);
  assert.equal(engine.stateFor(roomId, host.playerToken).state, 'suddendeath');

  advance(15000); // nadie acierta el desempate
  const { results, state } = engine.stateFor(roomId, host.playerToken);
  assert.equal(state, 'finished');
  assert.equal(results.winner, 'guest', 'Luis gana por precisión (2/2 frente a 2/3)');
  assert.equal(results.winnerReason, 'suddendeath');
});

test('muerte súbita: precisión también empatada → empate final honesto', () => {
  const { engine, advance } = setup();
  const { host, guest, roomId } = ready(engine);
  advance(3500);
  liveTie(engine, advance, roomId, host, guest);
  advance(5001);
  assert.equal(engine.stateFor(roomId, host.playerToken).state, 'suddendeath');
  advance(15000);
  const { results } = engine.stateFor(roomId, host.playerToken);
  assert.equal(results.winner, 'draw');
  assert.equal(results.winnerReason, 'suddendeath');
});

test('sin muerte súbita: empate con la partida dormida cierra como empate de siempre', () => {
  const { engine, advance } = setup();
  const { host, guest, roomId } = ready(engine);
  advance(3500);
  // Ambos aciertan UNA vez al principio y nunca más: empate, pero dormido.
  answerCurrent(engine, roomId, host.playerToken);
  answerCurrent(engine, roomId, guest.playerToken);
  advance(60000);
  const { results, state } = engine.stateFor(roomId, host.playerToken);
  assert.equal(state, 'finished', 'nada de resucitar partidas muertas');
  assert.equal(results.winner, 'draw');
  assert.equal(results.winnerReason, 'score');
});

test('sin muerte súbita si no hay empate exacto, aunque la partida esté viva', () => {
  const { engine, advance } = setup();
  const { host, guest, roomId } = ready(engine);
  advance(3500);
  advanceAlive(engine, advance, roomId, host, guest, 55000); // quedan 5 s
  answerCurrent(engine, roomId, host.playerToken); // solo Ana puntúa, al final
  advance(5001);
  const { results, state } = engine.stateFor(roomId, host.playerToken);
  assert.equal(state, 'finished');
  assert.equal(results.winner, 'host');
  assert.equal(results.winnerReason, 'score');
});

test('muerte súbita también en Carrera Time Rush (45 s)', () => {
  const { engine, advance } = setup();
  const { host, guest, roomId } = ready(engine, 'race');
  advance(3500);
  // Carrera: acierto instantáneo = 100 + 25 perfecto = 125 para cada uno.
  answerCurrent(engine, roomId, host.playerToken);
  answerCurrent(engine, roomId, guest.playerToken);
  advance(35000); // quedan 10 s
  advance(5000);  // quedan 5 s: respuestas vivas (ya sin perfecto: +100)
  answerCurrent(engine, roomId, host.playerToken);
  answerCurrent(engine, roomId, guest.playerToken);
  advance(5001);
  const view = engine.stateFor(roomId, host.playerToken);
  assert.equal(view.state, 'suddendeath');
  assert.equal(view.mode, 'race');

  const r = answerCurrent(engine, roomId, host.playerToken);
  assert.equal(r.state, 'finished');
  const { results } = engine.stateFor(roomId, guest.playerToken);
  assert.equal(results.winner, 'host');
  assert.equal(results.winnerReason, 'suddendeath');
  assert.equal(results.mode, 'race');
});

test('muerte súbita: abandonar durante el desempate da la victoria al rival', () => {
  const { engine, advance } = setup();
  const { host, guest, roomId } = ready(engine);
  advance(3500);
  liveTie(engine, advance, roomId, host, guest);
  advance(5001);
  assert.equal(engine.stateFor(roomId, host.playerToken).state, 'suddendeath');
  engine.leave(roomId, guest.playerToken);
  const { results, state } = engine.stateFor(roomId, host.playerToken);
  assert.equal(state, 'abandoned');
  assert.equal(results.winner, 'host');
});
