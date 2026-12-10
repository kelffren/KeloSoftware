// Tests del paquete «80 MEJORAS DE DIVERSIÓN» — PvP Engine + capa HTTP.
// Ejecutar desde la raíz del repo:
//   node --test tests/pvp-fun.test.mjs
// Lo que se prueba aquí es la parte de SERVIDOR (la diversión que afecta a
// puntos la valida el motor): poderes ganados sabiendo, eventos sorpresa
// simétricos, JEFE FINAL compartido, doble o nada y reacciones rápidas.
// La presentación (banners, sonidos, temas) vive en el cliente y no se
// prueba aquí. Todo con reloj falso inyectado, como las demás suites.
//
// Truco de las pruebas: la config `fun` permite fijar el calendario de
// eventos (índices y tipos) y agrandar el banco de poderes, para probar
// cada mecánica aislada sin depender de la semilla.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  createPvpEngine, PvpError,
  buildEventCalendar, eventAtIndex,
} from '../src/pvp/engine.mjs';
import { mountPvp } from '../src/pvp/http.mjs';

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

/** Banco de poderes sin tope: aísla la mecánica del poder del límite de 2. */
const BIG_BANK = { fun: { powerBankMax: 99 } };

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

/** Avanza el reloj con polls de ambos (como el cliente real: nada de abandono). */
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

const throwsCode = (fn, code, status) =>
  assert.throws(fn, (e) => e instanceof PvpError && e.code === code && e.status === status);

// --- Calendario de eventos: determinismo y duraciones -----------------------

test('eventos: el calendario es determinista por semilla y respeta duraciones', () => {
  const a = buildEventCalendar(123, [9, 19, 29], 40);
  const b = buildEventCalendar(123, [9, 19, 29], 40);
  assert.deepEqual(a, b, 'misma semilla → mismo calendario');
  assert.deepEqual(Object.keys(a).map(Number), [9, 19, 29]);

  const rel = buildEventCalendar(7, [9], 40, ['relampago']);
  assert.equal(eventAtIndex(rel, 9).type, 'relampago');
  assert.equal(eventAtIndex(rel, 11).type, 'relampago', 'la ronda relámpago dura 3 preguntas');
  assert.equal(eventAtIndex(rel, 12), null, 'y a la cuarta ya no');
  const cad = buildEventCalendar(7, [9], 40, ['cadena']);
  assert.equal(eventAtIndex(cad, 13).type, 'cadena', 'la cadena dura 5 preguntas');
  assert.equal(eventAtIndex(cad, 14), null);
});

test('eventos: dos salas con la misma semilla viven el mismo evento en el índice 9', () => {
  const play = () => {
    const { engine, advance } = setup();
    const { host, roomId } = ready(engine);
    advance(3500);
    for (let i = 0; i < 9; i++) answerCurrent(engine, roomId, host.playerToken);
    return engine.stateFor(roomId, host.playerToken).question;
  };
  const q1 = play();
  const q2 = play();
  assert.ok(q1.event, 'en la pregunta 10 de batalla hay evento');
  assert.equal(q1.event.type, q2.event.type, 'determinista entre salas');
  assert.equal(q1.event.start, 9);
});

// --- Eventos sorpresa: efectos sobre los puntos ------------------------------

test('evento ORO: el acierto vale ×3 y la pregunta lo anuncia', () => {
  const { engine, advance } = setup({ fun: { battleEventsAt: [0], eventTypes: ['oro'] } });
  const { host, roomId } = ready(engine);
  advance(3500);
  const q = engine.stateFor(roomId, host.playerToken).question;
  assert.equal(q.event.type, 'oro');
  const r = answerCurrent(engine, roomId, host.playerToken);
  assert.equal(r.event, 'oro');
  assert.equal(r.points, 375, '125 × 3');
});

test('evento ESPEJO: acertar es EVITAR la correcta; fallar no deja error', () => {
  const { engine, advance } = setup({ fun: { battleEventsAt: [0], eventTypes: ['espejo'] } });
  const { host, roomId } = ready(engine);
  advance(3500);
  const q = engine.stateFor(roomId, host.playerToken).question;
  assert.equal(q.mirror, true, 'la pregunta se marca espejo');
  // Elegir la correcta de verdad = fallar el espejo.
  const miss = engine.answer(roomId, host.playerToken, q.qIndex, correctIndex(q));
  assert.equal(miss.ok, false);
  assert.equal(miss.points, 0);
  advance(60000);
  const { results } = engine.stateFor(roomId, host.playerToken);
  assert.equal(results.host.mistakes.length, 0, 'sabías la respuesta: no hay error que repasar');

  // Y al revés: elegir una incorrecta = acierto espejo con puntos normales.
  const s2 = setup({ fun: { battleEventsAt: [0], eventTypes: ['espejo'] } });
  const b2 = ready(s2.engine);
  s2.advance(3500);
  const hit = answerCurrent(s2.engine, b2.roomId, b2.host.playerToken, false); // «falsa» = incorrecta = acierto espejo
  assert.equal(hit.ok, true);
  assert.equal(hit.points, 125);
});

test('evento RELÁMPAGO: ×2 si respondes en <2 s durante sus 3 preguntas', () => {
  const { engine, advance } = setup({ fun: { battleEventsAt: [0], eventTypes: ['relampago'] } });
  const { host, roomId } = ready(engine);
  advance(3500);
  assert.equal(answerCurrent(engine, roomId, host.playerToken).points, 250, '125 × 2 instantáneo');
  const q2 = engine.stateFor(roomId, host.playerToken).question;
  assert.equal(q2.event.type, 'relampago', 'la segunda pregunta sigue en ronda relámpago');
  advance(2500); // piensa 2,5 s: ya no hay ×2 (y la rapidez decae a 17)
  assert.equal(answerCurrent(engine, roomId, host.playerToken).points, 117, '100 + 17, sin duplicar');
});

test('evento CADENA: +10, +20, +30… mientras no falles; el fallo la rompe', () => {
  const { engine, advance } = setup({ fun: { battleEventsAt: [0], eventTypes: ['cadena'] } });
  const { host, roomId } = ready(engine);
  advance(3500);
  assert.equal(answerCurrent(engine, roomId, host.playerToken).points, 135, '125 + 10 de cadena');
  assert.equal(answerCurrent(engine, roomId, host.playerToken).points, 145, '125 + 20');
  const third = answerCurrent(engine, roomId, host.playerToken);
  assert.equal(third.points, 155, '125 + 30');
  assert.equal(third.chainCount, 3);
  answerCurrent(engine, roomId, host.playerToken, false); // rompe la cadena
  const after = answerCurrent(engine, roomId, host.playerToken);
  assert.equal(after.points, 135, 'la cadena vuelve a empezar en +10');
  assert.equal(after.chainCount, 1);
});

test('eventos GIGANTE (+100) y NIEBLA (×2, pregunta sin texto)', () => {
  const g = setup({ fun: { battleEventsAt: [0], eventTypes: ['gigante'] } });
  const bg = ready(g.engine);
  g.advance(3500);
  assert.equal(answerCurrent(g.engine, bg.roomId, bg.host.playerToken).points, 225, '125 + 100');

  const n = setup({ fun: { battleEventsAt: [0], eventTypes: ['niebla'] } });
  const bn = ready(n.engine);
  n.advance(3500);
  const q = n.engine.stateFor(bn.roomId, bn.host.playerToken).question;
  assert.equal(q.fog, true, 'la niebla marca la pregunta como solo-audio');
  assert.equal(answerCurrent(n.engine, bn.roomId, bn.host.playerToken).points, 250, '125 × 2');
});

test('eventos en Carrera: el calendario de carrera también dispara (oro ×3)', () => {
  const { engine, advance } = setup({ fun: { raceEventsAt: [0], eventTypes: ['oro'] } });
  const { host, roomId } = ready(engine, 'race');
  advance(3500);
  const r = answerCurrent(engine, roomId, host.playerToken);
  assert.equal(r.event, 'oro');
  assert.equal(r.points, 375, 'el espejo de carrera (125) también se triplica');
});

// --- Poderes: ganarlos sabiendo ----------------------------------------------

test('ESCUDO: se gana a racha 3, se ARMA con botón y salva racha y precisión', () => {
  const { engine, advance } = setup();
  const { host, roomId } = ready(engine);
  advance(3500);
  answerCurrent(engine, roomId, host.playerToken);
  answerCurrent(engine, roomId, host.playerToken);
  const third = answerCurrent(engine, roomId, host.playerToken);
  assert.ok(third.powersGained.includes('escudo'), 'racha 3 → escudo');
  assert.ok(third.powers.includes('escudo'));

  const armed = engine.usePower(roomId, host.playerToken, 'escudo');
  assert.equal(armed.ok, true);
  assert.equal(engine.stateFor(roomId, host.playerToken).you.shieldArmed, true);

  const saved = answerCurrent(engine, roomId, host.playerToken, false);
  assert.equal(saved.ok, false);
  assert.equal(saved.shieldSaved, true, 'el escudo te salvó');
  assert.equal(saved.combo, 3, 'la racha NO se rompe');
  assert.equal(saved.points, 0);

  const realMiss = answerCurrent(engine, roomId, host.playerToken, false);
  assert.equal(realMiss.shieldSaved, false, 'el escudo era de un solo uso');
  assert.equal(realMiss.combo, 0, 'este fallo sí rompe la racha');

  advance(60000);
  const { results } = engine.stateFor(roomId, host.playerToken);
  assert.equal(results.host.mistakes.length, 1, 'solo el segundo fallo deja error');
  assert.equal(results.host.powersUsed.escudo, 1);
});

test('banco de poderes: máximo 2 guardados; lo que no cabe, se pierde', () => {
  const { engine, advance } = setup();
  const { host, roomId } = ready(engine);
  advance(3500);
  let last;
  for (let i = 0; i < 5; i++) last = answerCurrent(engine, roomId, host.playerToken);
  // Índice 2 (racha 3 + escucha): escudo y comodín llenan el banco.
  // Índices 3 y 4 (lupa a racha 4, doble a racha 5) ya no caben.
  assert.deepEqual(last.powers, ['escudo', 'comodin']);
  assert.ok(!last.powersGained.includes('doble'), 'con el banco lleno no se otorga');
});

test('×2 SIGUIENTE: se gana a racha 5 y duplica el próximo acierto, solo ese', () => {
  const { engine, advance } = setup(BIG_BANK);
  const { host, roomId } = ready(engine);
  advance(3500);
  let fifth;
  for (let i = 0; i < 5; i++) fifth = answerCurrent(engine, roomId, host.playerToken);
  assert.ok(fifth.powers.includes('doble'), 'racha 5 → ×2 siguiente');

  engine.usePower(roomId, host.playerToken, 'doble');
  assert.equal(engine.stateFor(roomId, host.playerToken).you.doubleArmed, true);
  const doubled = answerCurrent(engine, roomId, host.playerToken);
  assert.equal(doubled.doubled, true);
  assert.equal(doubled.points, 250, '125 × 2');
  const normal = answerCurrent(engine, roomId, host.playerToken);
  assert.equal(normal.points, 125, 'el siguiente ya vale lo normal');
  assert.equal(normal.doubled, false);
});

test('LUPA: revela la primera letra de la respuesta correcta', () => {
  const { engine, advance } = setup(BIG_BANK);
  const { host, roomId } = ready(engine);
  advance(3500);
  for (let i = 0; i < 4; i++) answerCurrent(engine, roomId, host.playerToken); // racha 4 → lupa
  const q = engine.stateFor(roomId, host.playerToken).question;
  const r = engine.usePower(roomId, host.playerToken, 'lupa');
  const correctText = q.options[correctIndex(q)];
  assert.equal(r.hint, correctText.trim().charAt(0).toUpperCase());
});

test('50/50: tres perfectos lo ganan; elimina 2 opciones falsas de TU pregunta', () => {
  const { engine, advance } = setup(BIG_BANK);
  const { host, guest, roomId } = ready(engine);
  advance(3500);
  // Perfectos en los índices 0, 1 y 3 (el 2 es escucha: no cuenta).
  let r;
  for (let i = 0; i < 4; i++) r = answerCurrent(engine, roomId, host.playerToken);
  assert.ok(r.powersGained.includes('cincuenta'), 'tercer perfecto → 50/50');

  const q = engine.stateFor(roomId, host.playerToken).question;
  const used = engine.usePower(roomId, host.playerToken, 'cincuenta');
  assert.equal(used.eliminated.length, 2);
  assert.ok(!used.eliminated.includes(correctIndex(q)), 'nunca elimina la correcta');
  const mine = engine.stateFor(roomId, host.playerToken).question;
  assert.deepEqual(mine.eliminated, used.eliminated, 'mi pregunta trae las eliminadas');
  const theirs = engine.stateFor(roomId, guest.playerToken).question;
  assert.equal(theirs.eliminated, undefined, 'el rival no ve mis eliminadas: son mi poder');
  assert.equal(answerCurrent(engine, roomId, host.playerToken).ok, true, 'y se sigue pudiendo acertar');
});

test('SEGUNDA OPORTUNIDAD: vuelves a la pregunta fallada y vale 50 planos', () => {
  const { engine, advance } = setup(BIG_BANK);
  const { host, roomId } = ready(engine);
  advance(3500);
  for (let i = 0; i < 7; i++) answerCurrent(engine, roomId, host.playerToken); // racha 7 → segunda
  const miss = answerCurrent(engine, roomId, host.playerToken, false);          // fallas la nº 8 (índice 7)
  assert.equal(miss.ok, false);

  const used = engine.usePower(roomId, host.playerToken, 'segunda');
  assert.equal(used.question.qIndex, 7, 'la misma pregunta te espera');
  const retry = answerCurrent(engine, roomId, host.playerToken);
  assert.equal(retry.ok, true);
  assert.equal(retry.points, 50, 'sin rapidez ni combo: 50 planos');
  // Consumida: no hay tercera oportunidad.
  throwsCode(() => engine.usePower(roomId, host.playerToken, 'segunda'), 'poder_no_disponible', 409);
});

test('SEGUNDA OPORTUNIDAD: caduca si sigues jugando; el reintento fallado no duplica el error', () => {
  const { engine, advance } = setup(BIG_BANK);
  const { host, roomId } = ready(engine);
  advance(3500);
  for (let i = 0; i < 7; i++) answerCurrent(engine, roomId, host.playerToken);
  answerCurrent(engine, roomId, host.playerToken, false); // fallas la nº 8
  answerCurrent(engine, roomId, host.playerToken);        // aciertas la nº 9: la oportunidad pasó
  throwsCode(() => engine.usePower(roomId, host.playerToken, 'segunda'), 'poder_no_aplica', 409);

  const s2 = setup(BIG_BANK);
  const b2 = ready(s2.engine);
  s2.advance(3500);
  for (let i = 0; i < 7; i++) answerCurrent(s2.engine, b2.roomId, b2.host.playerToken);
  answerCurrent(s2.engine, b2.roomId, b2.host.playerToken, false);
  s2.engine.usePower(b2.roomId, b2.host.playerToken, 'segunda');
  const retryMiss = answerCurrent(s2.engine, b2.roomId, b2.host.playerToken, false);
  assert.equal(retryMiss.points, 0);
  s2.advance(60000);
  const { results } = s2.engine.stateFor(b2.roomId, b2.host.playerToken);
  assert.equal(results.host.mistakes.length, 1, 'un solo error registrado: el original');
});

test('COMODÍN DE FRASE: se gana escuchando y revela el texto solo en escucha', () => {
  const { engine, advance } = setup(BIG_BANK);
  const { host, roomId } = ready(engine);
  advance(3500);
  answerCurrent(engine, roomId, host.playerToken);
  answerCurrent(engine, roomId, host.playerToken);
  const listenHit = answerCurrent(engine, roomId, host.playerToken); // índice 2 = escucha
  assert.ok(listenHit.powers.includes('comodin'), 'acertar escuchando → comodín');

  // En pregunta normal no aplica (y no se gasta).
  throwsCode(() => engine.usePower(roomId, host.playerToken, 'comodin'), 'poder_no_aplica', 409);
  answerCurrent(engine, roomId, host.playerToken);
  answerCurrent(engine, roomId, host.playerToken);
  const q = engine.stateFor(roomId, host.playerToken).question; // índice 5 = escucha
  assert.equal(q.listen, true);
  const used = engine.usePower(roomId, host.playerToken, 'comodin');
  assert.equal(used.reveal, q.prompt, 'revela exactamente la frase que solo se oía');
});

test('poderes: validaciones (fuera de partida, inexistente, no ganado, ya activo)', () => {
  const { engine, advance } = setup(BIG_BANK);
  const { host, roomId } = ready(engine);
  throwsCode(() => engine.usePower(roomId, host.playerToken, 'escudo'), 'no_jugando', 409);
  advance(3500);
  throwsCode(() => engine.usePower(roomId, host.playerToken, 'truco'), 'poder_invalido', 400);
  throwsCode(() => engine.usePower(roomId, host.playerToken, 'doble'), 'poder_no_disponible', 409);
  for (let i = 0; i < 5; i++) answerCurrent(engine, roomId, host.playerToken); // gana doble
  engine.usePower(roomId, host.playerToken, 'doble');
  // Sin otro doble en el banco, un segundo intento es «no disponible»…
  throwsCode(() => engine.usePower(roomId, host.playerToken, 'doble'), 'poder_no_disponible', 409);
});

test('poderes en Carrera: la racha (no el combo) es la que gana poderes', () => {
  const { engine, advance } = setup(BIG_BANK);
  const { host, roomId } = ready(engine, 'race');
  advance(3500);
  let r;
  for (let i = 0; i < 4; i++) r = answerCurrent(engine, roomId, host.playerToken);
  // En carrera el combo se reinició al subir el fuego (tras la nº 3)…
  assert.equal(r.fire, 1);
  // …pero la racha siguió: 4 aciertos seguidos → lupa ganada.
  assert.ok(r.powers.includes('lupa'), 'racha 4 en carrera → lupa');
});

// --- Doble o nada --------------------------------------------------------------

test('DOBLE O NADA: una vez por partida; acierto ×2, fallo −50 con suelo en 0', () => {
  const { engine, advance } = setup();
  const { host, roomId } = ready(engine);
  advance(3500);
  const q = engine.stateFor(roomId, host.playerToken).question;
  throwsCode(() => engine.gamble(roomId, host.playerToken, q.qIndex + 1), 'pregunta_invalida', 409);
  assert.equal(engine.gamble(roomId, host.playerToken, q.qIndex).ok, true);
  const won = answerCurrent(engine, roomId, host.playerToken);
  assert.equal(won.gambled, true);
  assert.equal(won.gambleWon, true);
  assert.equal(won.points, 250, '125 × 2');
  const q2 = engine.stateFor(roomId, host.playerToken).question;
  throwsCode(() => engine.gamble(roomId, host.playerToken, q2.qIndex), 'doble_usado', 409);

  // Perderlo: −50 reales sobre el marcador.
  const s2 = setup();
  const b2 = ready(s2.engine);
  s2.advance(3500);
  answerCurrent(s2.engine, b2.roomId, b2.host.playerToken); // 125
  const qx = s2.engine.stateFor(b2.roomId, b2.host.playerToken).question;
  s2.engine.gamble(b2.roomId, b2.host.playerToken, qx.qIndex);
  const lost = answerCurrent(s2.engine, b2.roomId, b2.host.playerToken, false);
  assert.equal(lost.gambleWon, false);
  assert.equal(lost.points, -50);
  assert.equal(lost.score, 75, '125 − 50');
});

// --- JEFE FINAL compartido ------------------------------------------------------

test('JEFE FINAL: entra a los últimos 15 s, el daño es tus puntos y el bonus es al cierre', () => {
  const { engine, advance } = setup();
  const { host, guest, roomId } = ready(engine);
  advance(3500);
  advanceAlive(engine, advance, roomId, host, guest, 31000); // quedan 29 s
  assert.equal(engine.stateFor(roomId, host.playerToken).boss, null, 'aún no entra');
  advanceAlive(engine, advance, roomId, host, guest, 16000); // quedan 13 s
  const withBoss = engine.stateFor(roomId, host.playerToken);
  assert.equal(withBoss.boss.hp, 600);
  assert.equal(withBoss.boss.myDamage, 0);

  // Cada acierto le baja exactamente tus puntos.
  const hit = answerCurrent(engine, roomId, host.playerToken);
  const after = engine.stateFor(roomId, host.playerToken);
  assert.equal(after.boss.hp, 600 - hit.points, 'daño = puntos del acierto');
  assert.equal(after.boss.myDamage, hit.points);
  assert.equal(engine.stateFor(roomId, guest.playerToken).boss.rivalDamage, hit.points, 'el rival ve tu daño');

  // Entre los dos lo tumban.
  let view = after;
  let guard = 0;
  while (!view.boss.defeated && guard++ < 20) {
    answerCurrent(engine, roomId, host.playerToken);
    answerCurrent(engine, roomId, guest.playerToken);
    view = engine.stateFor(roomId, host.playerToken);
  }
  assert.equal(view.boss.defeated, true, 'el jefe cayó entre los dos');
  const preHost = view.you.score;
  const preGuest = view.rival.score;
  const topDamager = view.boss.myDamage >= view.boss.rivalDamage ? 'host' : 'guest';

  advance(14000); // se acaba el reloj
  const { results, state } = engine.stateFor(roomId, host.playerToken);
  assert.equal(state, 'finished');
  assert.equal(results.boss.defeated, true);
  assert.equal(results.boss.bonusTo, topDamager);
  assert.equal(results.host.score, preHost + (topDamager === 'host' ? 150 : 0), '+150 solo al que más daño hizo');
  assert.equal(results.guest.score, preGuest + (topDamager === 'guest' ? 150 : 0));
  assert.equal(results.host.bossDamage, results.boss.damage.host, 'el daño va en el resumen');
});

test('JEFE FINAL: si escapa no hay bonus ni castigo; los resultados lo cuentan', () => {
  const { engine, advance } = setup();
  const { host, guest, roomId } = ready(engine);
  advance(3500);
  advanceAlive(engine, advance, roomId, host, guest, 47000); // quedan 13 s: el jefe entra
  assert.ok(engine.stateFor(roomId, host.playerToken).boss, 'el jefe entró');
  advance(14000);
  const { results } = engine.stateFor(roomId, host.playerToken);
  assert.equal(results.boss.defeated, false);
  assert.equal(results.boss.bonusTo, null);
  assert.equal(results.host.score, 0, 'sin daño no hay puntos… ni castigo');
  assert.equal(results.winner, 'draw');
});

// --- Reacciones rápidas -----------------------------------------------------------

test('reacciones: el rival la ve, hay enfriamiento de 3 s y lista cerrada', () => {
  const { engine, advance } = setup();
  // En el lobby (sala en 'ready', sin cuenta atrás) no hay reacciones.
  const host0 = engine.createRoom('Ana');
  const guest0 = engine.joinRoom(host0.inviteToken, 'Luis');
  throwsCode(() => engine.react(host0.roomId, host0.playerToken, '🔥'), 'no_jugando', 409);
  assert.ok(guest0.playerToken);

  const { host, guest, roomId } = ready(engine); // ambos listos → cuenta atrás
  // En la cuenta atrás ya se puede reaccionar.
  const r = engine.react(roomId, host.playerToken, '🔥');
  assert.equal(r.reaction.emoji, '🔥');
  const guestView = engine.stateFor(roomId, guest.playerToken);
  assert.equal(guestView.rival.reaction.emoji, '🔥', 'el rival la ve en su estado');
  throwsCode(() => engine.react(roomId, host.playerToken, '👏'), 'reaccion_cooldown', 429);
  throwsCode(() => engine.react(roomId, host.playerToken, '💩'), 'reaccion_invalida', 400);
  advance(3000);
  assert.equal(engine.react(roomId, host.playerToken, '👏').ok, true, 'tras 3 s, otra vez');
});

// --- Grito de guerra ----------------------------------------------------------------

test('grito de guerra: viaja con el jugador, el rival lo ve y viene saneado', () => {
  const { engine } = setup();
  const host = engine.createRoom('Ana', { cry: '¡A por todas!' });
  const guest = engine.joinRoom(host.inviteToken, 'Luis', { cry: 'Sin <script>miedo</script>' });
  const guestView = engine.stateFor(host.roomId, guest.playerToken);
  assert.equal(guestView.you.cry, 'Sin scriptmiedo/script', 'sin HTML: solo texto');
  assert.equal(guestView.rival.cry, '¡A por todas!', 'el grito del rival se ve en el VS');
  assert.ok(guestView.you.cry.length <= 40);
});

// --- Muerte súbita a cara descubierta --------------------------------------------------

test('muerte súbita: sin poderes (a cara descubierta) pero con reacciones', () => {
  const { engine, advance } = setup();
  const { host, guest, roomId } = ready(engine);
  advance(3500);
  // Ambos: 3 aciertos al principio (375 y escudo ganado) + 1 al final (100).
  for (let i = 0; i < 3; i++) {
    answerCurrent(engine, roomId, host.playerToken);
    answerCurrent(engine, roomId, guest.playerToken);
  }
  advanceAlive(engine, advance, roomId, host, guest, 50000); // quedan 10 s
  advanceAlive(engine, advance, roomId, host, guest, 5000);  // quedan 5 s
  answerCurrent(engine, roomId, host.playerToken);
  answerCurrent(engine, roomId, guest.playerToken);
  advance(5001);
  const view = engine.stateFor(roomId, host.playerToken);
  assert.equal(view.state, 'suddendeath');
  assert.ok(view.you.powers.includes('escudo'), 'el escudo llegó guardado al desempate…');
  throwsCode(() => engine.usePower(roomId, host.playerToken, 'escudo'), 'no_jugando', 409);
  assert.equal(engine.react(roomId, host.playerToken, '😤').ok, true, '…pero reaccionar sí se puede');
});

// --- Capa HTTP ---------------------------------------------------------------------------

function fakeApp() {
  const routes = [];
  const add = (method) => (path, handler) => routes.push({ method, path, handler });
  return {
    get: add('GET'), post: add('POST'),
    call(method, url, { body, token, ip = '1.2.3.4' } = {}) {
      for (const r of routes) {
        if (r.method !== method) continue;
        const names = [];
        const pattern = new RegExp('^' + r.path.replace(/:(\w+)/g, (_, n) => { names.push(n); return '([^/]+)'; }) + '$');
        const match = url.match(pattern);
        if (!match) continue;
        const req = {
          body, ip, params: Object.fromEntries(names.map((n, i) => [n, decodeURIComponent(match[i + 1])])),
          get: (h) => (h === 'authorization' && token ? `Bearer ${token}` : undefined),
        };
        const res = {
          statusCode: 200, headers: {}, payload: null,
          set(k, v) { this.headers[k] = v; return this; },
          status(c) { this.statusCode = c; return this; },
          json(p) { this.payload = p; return this; },
        };
        r.handler(req, res);
        return res;
      }
      throw new Error(`Sin ruta ${method} ${url}`);
    },
  };
}

test('HTTP: rutas de poder, doble o nada y reacción; el grito viaja al crear', () => {
  let t = 3_000_000;
  const app = fakeApp();
  mountPvp(app, { corpus, now: () => t });

  const created = app.call('POST', '/pvp-api/rooms', { body: { name: 'Ana', cry: '¡Sin miedo!' } });
  const { roomId, playerToken: hostToken, inviteToken } = created.payload;
  const joined = app.call('POST', `/pvp-api/invite/${inviteToken}/join`, { body: { name: 'Luis' }, ip: '5.6.7.8' });
  const guestToken = joined.payload.playerToken;

  app.call('POST', `/pvp-api/rooms/${roomId}/ready`, { token: hostToken });
  app.call('POST', `/pvp-api/rooms/${roomId}/ready`, { token: guestToken });
  const state = app.call('GET', `/pvp-api/rooms/${roomId}/state`, { token: hostToken }).payload;
  assert.equal(state.you.cry, '¡Sin miedo!', 'el grito llegó por HTTP');

  const react = app.call('POST', `/pvp-api/rooms/${roomId}/react`, { token: hostToken, body: { emoji: '🔥' } });
  assert.equal(react.statusCode, 200);
  assert.equal(react.payload.reaction.emoji, '🔥');

  t += 3500; // empieza la batalla
  const noPower = app.call('POST', `/pvp-api/rooms/${roomId}/power`, { token: hostToken, body: { power: 'doble' } });
  assert.equal(noPower.statusCode, 409);
  assert.equal(noPower.payload.code, 'poder_no_disponible');

  const st = app.call('GET', `/pvp-api/rooms/${roomId}/state`, { token: hostToken }).payload;
  const gamble = app.call('POST', `/pvp-api/rooms/${roomId}/gamble`, {
    token: hostToken, body: { qIndex: st.question.qIndex },
  });
  assert.equal(gamble.statusCode, 200);
  const ans = app.call('POST', `/pvp-api/rooms/${roomId}/answer`, {
    token: hostToken, body: { qIndex: st.question.qIndex, optionIndex: correctIndex(st.question) },
  });
  assert.equal(ans.payload.points, 250, 'el doble o nada se aplicó por HTTP (125 × 2)');
});
