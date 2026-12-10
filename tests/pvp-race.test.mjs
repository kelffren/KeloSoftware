// Tests de la SEGUNDA modalidad PvP: «Carrera Time Rush» (mode 'race').
// Ejecutar desde la raíz del repo:
//   node --test tests/pvp-race.test.mjs
// La suite de la batalla («Duelo Relámpago») vive en pvp-engine.test.mjs y
// debe seguir pasando SIN tocarla: la carrera no sustituye a la batalla.
//
// Reglas de carrera bajo prueba (espejo determinista de session.mjs):
//   acierto = round(100 × MULT[fire]), MULT=[1,1.5,2,3,4,5]; racha
//   NEED=[3,3,4,5,5,∞] para subir de fuego; perfecto +25 (<1400 ms, modo≠2);
//   energía +1 por acierto, a los 10 → SUPERNOVA +500; jefe con 100 HP tras
//   la respuesta nº 12, −20 por acierto, +500 al caer; fallo: racha 0 y
//   fuego −1. Duración 45.000 ms. Mismo mazo para ambos, ritmos libres.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createPvpEngine, PvpError } from '../src/pvp/engine.mjs';
import { mountPvp } from '../src/pvp/http.mjs';

// Corpus de juguete: 60 pares únicos palabra/oración (igual que la suite vieja).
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

function answerCurrent(engine, roomId, token, correctly = true) {
  const q = engine.stateFor(roomId, token).question;
  return engine.answer(roomId, token, q.qIndex, correctly ? correctIndex(q) : wrongIndex(q));
}

/** Sala de carrera lista para arrancar (cuenta atrás en curso). */
function raceReady(engine) {
  const host = engine.createRoom('Ana', { mode: 'race' });
  const guest = engine.joinRoom(host.inviteToken, 'Luis');
  engine.setReady(host.roomId, host.playerToken);
  const view = engine.setReady(host.roomId, guest.playerToken);
  return { host, guest, roomId: host.roomId, startsAt: view.startsAt, endsAt: view.endsAt };
}

test('sala race: mode en preview/join/state y duración de 45 s', () => {
  const { engine, advance } = setup();
  const host = engine.createRoom('Ana', { mode: 'race' });
  assert.equal(host.mode, 'race');

  const preview = engine.invitePreview(host.inviteToken);
  assert.equal(preview.mode, 'race', 'el invitado sabe que entra a una Carrera');

  const guest = engine.joinRoom(host.inviteToken, 'Luis');
  assert.equal(guest.mode, 'race');

  engine.setReady(host.roomId, host.playerToken);
  const cd = engine.setReady(host.roomId, guest.playerToken);
  assert.equal(cd.mode, 'race');
  assert.equal(cd.battleMs, 45000);
  assert.equal(cd.endsAt - cd.startsAt, 45000, 'la carrera dura lo que un Time Rush normal');

  advance(3500);
  const playing = engine.stateFor(host.roomId, host.playerToken);
  assert.equal(playing.state, 'playing');
  assert.equal(playing.mode, 'race');
});

test('batalla por defecto no se ve afectada: sin mode sigue siendo 60 s', () => {
  const { engine } = setup();
  const host = engine.createRoom('Ana');
  assert.equal(host.mode, 'battle');
  assert.equal(engine.invitePreview(host.inviteToken).mode, 'battle');
  const guest = engine.joinRoom(host.inviteToken, 'Luis');
  engine.setReady(host.roomId, host.playerToken);
  const cd = engine.setReady(host.roomId, guest.playerToken);
  assert.equal(cd.endsAt - cd.startsAt, 60000);
  assert.equal(cd.battleMs, 60000);
});

test('mode inválido: el motor lo rechaza con 400', () => {
  const { engine } = setup();
  assert.throws(() => engine.createRoom('Ana', { mode: 'turbo' }),
    (e) => e instanceof PvpError && e.code === 'modo_invalido' && e.status === 400);
  assert.throws(() => engine.createRoom('Ana', { mode: 'RACE' }),
    (e) => e.code === 'modo_invalido');
});

test('puntuación carrera exacta, paso a paso: MULT, perfecto, fuego y SUPERNOVA', () => {
  const { engine, advance } = setup();
  const { host, roomId } = raceReady(engine);
  advance(3500); // arranca; todas las respuestas son instantáneas (elapsed 0)

  // Modos del mazo: q0=0, q1=1, q2=2 (escucha: sin perfecto), y se repite.
  const expected = [
    125, // q0 modo0: 100×1   + 25 perfecto
    125, // q1 modo1: 100×1   + 25
    100, // q2 modo2: 100×1   (sin perfecto) → racha 3: fuego 1
    175, // q3 modo0: 100×1.5 + 25
    175, // q4 modo1: 100×1.5 + 25
    150, // q5 modo2: 100×1.5 → racha 3: fuego 2
    225, // q6 modo0: 100×2   + 25
    225, // q7 modo1: 100×2   + 25
    200, // q8 modo2: 100×2   (racha 3 de 4: aún no sube)
    725, // q9 modo0: 100×2 + 25 + 500 SUPERNOVA (energía llega a 10) → fuego 3
  ];
  let last;
  for (let i = 0; i < expected.length; i++) {
    last = answerCurrent(engine, roomId, host.playerToken);
    assert.equal(last.points, expected[i], `respuesta ${i + 1}`);
    if (i === 2) assert.equal(last.fire, 1, 'tras 3 aciertos el fuego es 1');
    if (i === 5) assert.equal(last.fire, 2);
  }
  assert.equal(last.score, 2225, 'suma exacta de las 10 respuestas');
  assert.equal(last.supernova, true, 'la décima enciende la SUPERNOVA');
  assert.equal(last.energy, 0, 'la energía se reinicia tras la SUPERNOVA');
  assert.equal(last.fire, 3, 'racha 4 con NEED[2]=4: fuego 3');
  assert.equal(last.fireUp, true);
});

test('jefe de carrera: aparece tras la respuesta 12 y paga +500 al caer', () => {
  const { engine, advance } = setup();
  const { host, roomId } = raceReady(engine);
  advance(3500);
  let r;
  for (let i = 0; i < 12; i++) r = answerCurrent(engine, roomId, host.playerToken);
  assert.equal(r.bossHp, 100, 'el jefe aparece con 100 HP DESPUÉS de la nº 12 (esa no le daña)');

  // Fuego 3 (×3) desde la nº 10; cada acierto le quita 20 HP.
  assert.equal(answerCurrent(engine, roomId, host.playerToken).bossHp, 80); // nº13 modo0: 325
  assert.equal(answerCurrent(engine, roomId, host.playerToken).bossHp, 60); // nº14 modo1: 325
  const r15 = answerCurrent(engine, roomId, host.playerToken);              // nº15 modo2: 300
  assert.equal(r15.bossHp, 40);
  assert.equal(r15.fire, 4, 'racha 5 con NEED[3]=5: fuego 4');
  const r16 = answerCurrent(engine, roomId, host.playerToken);              // nº16 modo0: 425
  assert.equal(r16.bossHp, 20);
  const r17 = answerCurrent(engine, roomId, host.playerToken);              // nº17 modo1: 400+25+500
  assert.equal(r17.bossHp, 0);
  assert.equal(r17.bossDefeated, true);
  assert.equal(r17.points, 925, '100×4 + 25 perfecto + 500 del jefe');
  assert.equal(r17.score, 5150, 'total exacto de las 17 respuestas');
});

test('fallo en carrera: 0 puntos, racha a cero y el fuego baja un nivel', () => {
  const { engine, advance } = setup();
  const { host, roomId } = raceReady(engine);
  advance(3500);
  answerCurrent(engine, roomId, host.playerToken);
  answerCurrent(engine, roomId, host.playerToken);
  const third = answerCurrent(engine, roomId, host.playerToken);
  assert.equal(third.fire, 1);
  const miss = answerCurrent(engine, roomId, host.playerToken, false);
  assert.equal(miss.ok, false);
  assert.equal(miss.points, 0);
  assert.equal(miss.combo, 0);
  assert.equal(miss.fire, 0, 'el fuego baja un nivel al fallar');
  assert.equal(miss.score, third.score, 'fallar nunca resta puntos');
  // Y el siguiente acierto vuelve a valer ×1 (más perfecto si toca).
  assert.equal(answerCurrent(engine, roomId, host.playerToken).points, 125);
});

test('perfecto exige <1400 ms: a los 2 s ya no hay +25', () => {
  const { engine, advance } = setup();
  const { host, roomId } = raceReady(engine);
  advance(3500);
  advance(2000); // piensa 2 s la primera (modo 0)
  const r = answerCurrent(engine, roomId, host.playerToken);
  assert.equal(r.perfect, false);
  assert.equal(r.points, 100, 'solo la base ×1, sin rapidez de batalla ni perfecto');
});

test('ritmos distintos: qIndex independientes y el rival se ve en vivo', () => {
  const { engine, advance } = setup();
  const { host, guest, roomId } = raceReady(engine);
  advance(3500);

  // Ana vuela: 10 respuestas. Luis, a su ritmo: solo 2.
  answerCurrent(engine, roomId, host.playerToken);
  answerCurrent(engine, roomId, host.playerToken);
  const anaQ2 = engine.stateFor(roomId, host.playerToken).question; // su pregunta nº 3 (índice 2)
  for (let i = 0; i < 8; i++) answerCurrent(engine, roomId, host.playerToken);
  answerCurrent(engine, roomId, guest.playerToken);
  answerCurrent(engine, roomId, guest.playerToken);

  const hostView = engine.stateFor(roomId, host.playerToken);
  assert.equal(hostView.you.qIndex, 10);
  assert.equal(hostView.rival.qIndex, 2, 'el HUD sabe en qué pregunta va el rival');
  assert.equal(hostView.rival.score, 250, 'y su puntaje (125 + 125)');
  assert.equal(hostView.you.fire, 3);
  assert.equal(hostView.rival.fire, 0);

  const guestView = engine.stateFor(roomId, guest.playerToken);
  assert.equal(guestView.you.qIndex, 2);
  assert.deepEqual(guestView.question, anaQ2,
    'Luis está exactamente en la pregunta 3 del MISMO mazo que Ana ya pasó');
});

test('ganador por puntaje al cerrar el tiempo; resultados con bestFire', () => {
  const { engine, advance } = setup();
  const { host, guest, roomId } = raceReady(engine);
  advance(3500);
  for (let i = 0; i < 3; i++) answerCurrent(engine, roomId, host.playerToken); // 350 pts, fuego 1
  answerCurrent(engine, roomId, guest.playerToken); // 125 pts
  advance(45000);
  const end = engine.stateFor(roomId, host.playerToken);
  assert.equal(end.state, 'finished');
  assert.equal(end.results.mode, 'race');
  assert.equal(end.results.winner, 'host');
  assert.equal(end.results.host.score, 350);
  assert.equal(end.results.host.bestFire, 1, 'fuego máximo en los resultados de carrera');
  assert.equal(end.results.guest.bestFire, 0);
  const m = engine.metrics();
  assert.equal(m.byMode.race.started, 1);
  assert.equal(m.byMode.race.completed, 1);
  assert.equal(m.byMode.battle.started, 0, 'la batalla no se contamina');
});

test('empate en carrera: mismo puntaje al cerrar = draw', () => {
  const { engine, advance } = setup();
  const { host, guest, roomId } = raceReady(engine);
  advance(3500);
  answerCurrent(engine, roomId, host.playerToken);
  answerCurrent(engine, roomId, guest.playerToken);
  advance(45000);
  const { results } = engine.stateFor(roomId, host.playerToken);
  assert.equal(results.winner, 'draw');
  assert.equal(results.host.score, results.guest.score);
});

test('revancha conserva la modalidad carrera (y sus 45 s)', () => {
  const { engine, advance } = setup();
  const { host, guest, roomId } = raceReady(engine);
  advance(3500 + 45000);
  assert.equal(engine.stateFor(roomId, host.playerToken).state, 'finished');
  engine.voteRematch(roomId, host.playerToken);
  const again = engine.voteRematch(roomId, guest.playerToken);
  assert.equal(again.state, 'ready');
  assert.equal(again.mode, 'race', 'la revancha no convierte la carrera en batalla');
  engine.setReady(roomId, host.playerToken);
  const cd = engine.setReady(roomId, guest.playerToken);
  assert.equal(cd.endsAt - cd.startsAt, 45000);
});

// --- Capa HTTP ---------------------------------------------------------------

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

test('HTTP: crear carrera, mode inválido 400 y persistencia con mode', async () => {
  let t = 9_000_000;
  const persisted = [];
  const app = fakeApp();
  mountPvp(app, { corpus, now: () => t, persist: async (row) => persisted.push(row) });

  const bad = app.call('POST', '/pvp-api/rooms', { body: { name: 'Ana', mode: 'turbo' } });
  assert.equal(bad.statusCode, 400);
  assert.equal(bad.payload.code, 'modo_invalido');

  const created = app.call('POST', '/pvp-api/rooms', { body: { name: 'Ana', mode: 'race' }, ip: '2.2.2.2' });
  assert.equal(created.statusCode, 200);
  assert.equal(created.payload.mode, 'race');
  const { roomId, playerToken: hostToken, inviteToken } = created.payload;

  const preview = app.call('GET', `/pvp-api/invite/${inviteToken}`);
  assert.equal(preview.payload.mode, 'race');

  const joined = app.call('POST', `/pvp-api/invite/${inviteToken}/join`, { body: { name: 'Luis' }, ip: '3.3.3.3' });
  assert.equal(joined.payload.mode, 'race');
  const guestToken = joined.payload.playerToken;

  app.call('POST', `/pvp-api/rooms/${roomId}/ready`, { token: hostToken });
  app.call('POST', `/pvp-api/rooms/${roomId}/ready`, { token: guestToken });
  t += 3500 + 45000; // cuenta atrás + carrera completa sin respuestas: empate a 0
  const end = app.call('GET', `/pvp-api/rooms/${roomId}/state`, { token: hostToken }).payload;
  assert.equal(end.state, 'finished');
  assert.equal(end.mode, 'race');

  await new Promise((r) => setImmediate(r));
  assert.equal(persisted.length, 1);
  assert.equal(persisted[0].mode, 'race', 'la fila persistida lleva la modalidad');
  assert.equal(persisted[0].duration_s, 45);
});
