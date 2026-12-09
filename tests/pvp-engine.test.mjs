// Tests del KELO PvP Engine + capa HTTP. Ejecutar desde la raíz del repo:
//   node --test tests/pvp-engine.test.mjs
// Todo usa un reloj falso inyectado: caducidades de 15 min y batallas de
// 60 s se prueban en milisegundos, sin esperas reales.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createPvpEngine, PvpError, EXPIRED_MESSAGE } from '../src/pvp/engine.mjs';
import { mountPvp } from '../src/pvp/http.mjs';

// Corpus de juguete: 60 pares únicos palabra/oración.
const corpus = Array.from({ length: 60 }, (_, i) => ({
  id: `t-${i}`,
  en: i % 2 ? `Sentence number ${i}.` : `word${i}`,
  es: i % 2 ? `Oración número ${i}.` : `palabra${i}`,
  kind: i % 2 ? 'sentence' : 'word',
}));

// Generador pseudoaleatorio con semilla: mazos reproducibles.
function seeded(seed = 42) {
  let s = seed;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; };
}

/** Motor nuevo con reloj falso controlable. */
function setup(config) {
  let t = 1_000_000;
  const engine = createPvpEngine({ corpus, now: () => t, rnd: seeded(), config });
  return { engine, advance: (ms) => { t += ms; }, now: () => t };
}

/** Índice de la opción correcta, deducido del corpus (como haría un humano). */
function correctIndex(question) {
  const item = corpus.find((i) => i.en === question.prompt || i.es === question.prompt);
  const expected = question.mode === 1 ? item.en : item.es;
  return question.options.indexOf(expected);
}
const wrongIndex = (q) => (correctIndex(q) + 1) % q.options.length;

/** Crea sala, une invitado y deja a ambos listos: devuelve todo lo útil. */
function battleReady(engine) {
  const host = engine.createRoom('Ana');
  const guest = engine.joinRoom(host.inviteToken, 'Luis');
  engine.setReady(host.roomId, host.playerToken);
  const view = engine.setReady(host.roomId, guest.playerToken);
  return { host, guest, roomId: host.roomId, startsAt: view.startsAt, endsAt: view.endsAt };
}

/** Responde la pregunta actual de un jugador (bien o mal) vía la vista. */
function answerCurrent(engine, roomId, token, correctly = true) {
  const q = engine.stateFor(roomId, token).question;
  return engine.answer(roomId, token, q.qIndex, correctly ? correctIndex(q) : wrongIndex(q));
}

const throwsCode = (fn, code, status) =>
  assert.throws(fn, (e) => e instanceof PvpError && e.code === code && e.status === status);

test('flujo completo: crear → preview → unirse → countdown → jugar → resultados', () => {
  const { engine, advance } = setup();
  const host = engine.createRoom('Ana');
  assert.ok(host.inviteToken.length >= 40, 'token de invitación largo e impredecible');
  assert.equal(host.expiresAt - 1_000_000, 15 * 60 * 1000, 'caduca a los 15 minutos');

  const preview = engine.invitePreview(host.inviteToken);
  assert.equal(preview.hostName, 'Ana');
  assert.equal(preview.state, 'waiting');

  const guest = engine.joinRoom(host.inviteToken, 'Luis');
  assert.equal(guest.role, 'guest');
  assert.equal(engine.stateFor(host.roomId, host.playerToken).state, 'ready');

  engine.setReady(host.roomId, host.playerToken);
  const cd = engine.setReady(host.roomId, guest.playerToken);
  assert.equal(cd.state, 'countdown');
  assert.equal(cd.startsAt - cd.serverNow, 3500);
  assert.equal(cd.endsAt - cd.startsAt, 60000, 'batalla de 60 segundos');

  advance(3500);
  const playing = engine.stateFor(host.roomId, host.playerToken);
  assert.equal(playing.state, 'playing');
  assert.ok(playing.question, 'hay pregunta');
  assert.equal(playing.question.correctIndex, undefined, 'la respuesta correcta nunca viaja al cliente');

  const r = answerCurrent(engine, host.roomId, host.playerToken);
  assert.equal(r.ok, true);
  assert.equal(r.points, 125, '100 + 25 de rapidez instantánea');

  advance(60000);
  const end = engine.stateFor(host.roomId, guest.playerToken);
  assert.equal(end.state, 'finished');
  assert.equal(end.results.winner, 'host');
  assert.equal(end.results.host.score, 125);
  assert.equal(end.results.host.accuracy, 1);
  assert.equal(end.results.guest.score, 0);
});

test('ambos reciben las mismas preguntas, en el mismo orden y con las mismas opciones', () => {
  const { engine, advance } = setup();
  const { host, guest, roomId } = battleReady(engine);
  advance(3500);
  for (let i = 0; i < 10; i++) {
    const qh = engine.stateFor(roomId, host.playerToken).question;
    const qg = engine.stateFor(roomId, guest.playerToken).question;
    assert.deepEqual(qh, qg, `pregunta ${i} idéntica para ambos`);
    answerCurrent(engine, roomId, host.playerToken);
    answerCurrent(engine, roomId, guest.playerToken, i % 2 === 0);
  }
});

test('puntuación exacta: rapidez que decae, combo de 5 y fallo que reinicia', () => {
  const { engine, advance } = setup();
  const { host, roomId } = battleReady(engine);
  advance(3500); // empieza la batalla

  // 4 aciertos instantáneos: 4 × 125 = 500
  for (let i = 0; i < 4; i++) assert.equal(answerCurrent(engine, roomId, host.playerToken).points, 125);
  // 5º acierto: 125 + 50 de combo = 175 → total 675
  const fifth = answerCurrent(engine, roomId, host.playerToken);
  assert.equal(fifth.points, 175);
  assert.equal(fifth.comboBonus, 50);
  assert.equal(fifth.score, 675);
  assert.equal(fifth.combo, 5);

  // Acierto tras 4 s pensando: rapidez = round(25 × (1 − 4000/8000)) = 13
  advance(4000);
  assert.equal(answerCurrent(engine, roomId, host.playerToken).points, 113);

  // Fallo: 0 puntos, combo a cero, sin restar nada
  const miss = answerCurrent(engine, roomId, host.playerToken, false);
  assert.equal(miss.ok, false);
  assert.equal(miss.points, 0);
  assert.equal(miss.combo, 0);
  assert.equal(miss.score, 675 + 113);

  // Acierto lento (≥8 s): solo los 100 base
  advance(9000);
  assert.equal(answerCurrent(engine, roomId, host.playerToken).points, 100);
});

test('manipulación rechazada: saltar, repetir, opción inválida, fuera de tiempo, token ajeno', () => {
  const { engine, advance } = setup();
  const { host, roomId } = battleReady(engine);
  advance(3500);
  const q = engine.stateFor(roomId, host.playerToken).question;

  throwsCode(() => engine.answer(roomId, host.playerToken, q.qIndex + 1, 0), 'pregunta_invalida', 409);
  throwsCode(() => engine.answer(roomId, host.playerToken, q.qIndex, 99), 'opcion_invalida', 400);
  throwsCode(() => engine.answer(roomId, host.playerToken, q.qIndex, -1), 'opcion_invalida', 400);
  throwsCode(() => engine.answer(roomId, 'token-inventado', q.qIndex, 0), 'no_autorizado', 401);
  throwsCode(() => engine.stateFor('sala-que-no-existe', host.playerToken), 'sala_no_encontrada', 404);

  engine.answer(roomId, host.playerToken, q.qIndex, correctIndex(q));
  // Repetir la misma pregunta para farmear puntos: rechazado
  throwsCode(() => engine.answer(roomId, host.playerToken, q.qIndex, correctIndex(q)), 'pregunta_invalida', 409);

  // Responder después de que el reloj del servidor cerró la batalla
  advance(60000);
  const after = engine.stateFor(roomId, host.playerToken);
  assert.equal(after.state, 'finished');
  throwsCode(() => engine.answer(roomId, host.playerToken, 1, 0), 'no_jugando', 409);
});

test('un tercero no puede entrar y la invitación muere tras la batalla', () => {
  const { engine, advance } = setup();
  const host = engine.createRoom('Ana');
  engine.joinRoom(host.inviteToken, 'Luis');
  throwsCode(() => engine.joinRoom(host.inviteToken, 'Intruso'), 'sala_llena', 409);
  throwsCode(() => engine.invitePreview(host.inviteToken), 'sala_llena', 409);

  const guest2 = engine.createRoom('Marta');
  const g = engine.joinRoom(guest2.inviteToken, 'Pedro');
  engine.setReady(guest2.roomId, guest2.playerToken);
  engine.setReady(guest2.roomId, g.playerToken);
  advance(3500 + 60000);
  assert.equal(engine.stateFor(guest2.roomId, guest2.playerToken).state, 'finished');
  // Enlace reutilizado después de la batalla: 410 con el mensaje exacto
  assert.throws(() => engine.joinRoom(guest2.inviteToken, 'Tarde'),
    (e) => e.status === 410 && e.message === EXPIRED_MESSAGE);
  assert.throws(() => engine.invitePreview(guest2.inviteToken),
    (e) => e.status === 410 && e.message === EXPIRED_MESSAGE);
});

test('invitación sin usar caduca a los 15 minutos (validado en servidor)', () => {
  const { engine, advance } = setup();
  const host = engine.createRoom('Ana');
  advance(15 * 60 * 1000 - 1);
  assert.equal(engine.invitePreview(host.inviteToken).state, 'waiting', 'aún viva un ms antes');
  advance(1);
  assert.throws(() => engine.joinRoom(host.inviteToken, 'Luis'),
    (e) => e.status === 410 && e.message === EXPIRED_MESSAGE);
  assert.equal(engine.stateFor(host.roomId, host.playerToken).state, 'expired');
  assert.equal(engine.metrics().invitesExpired, 1);
});

test('revancha: solo con el voto de ambos, mazo nuevo, sala cerrada a terceros', () => {
  const { engine, advance } = setup();
  const { host, guest, roomId } = battleReady(engine);
  advance(3500);
  answerCurrent(engine, roomId, host.playerToken);
  advance(60000);
  assert.equal(engine.stateFor(roomId, host.playerToken).state, 'finished');

  const oneVote = engine.voteRematch(roomId, host.playerToken);
  assert.equal(oneVote.state, 'finished', 'un solo voto no arranca nada');
  assert.equal(oneVote.you.rematchVote, true);
  assert.equal(engine.stateFor(roomId, guest.playerToken).rival.rematchVote, true, 'el rival ve el voto');

  const rematch = engine.voteRematch(roomId, guest.playerToken);
  assert.equal(rematch.state, 'ready');
  assert.equal(rematch.rematchCount, 1);
  assert.equal(rematch.you.score, 0, 'puntuaciones reiniciadas');
  throwsCode(() => engine.joinRoom(host.inviteToken, 'Intruso'), 'sala_llena', 409);

  engine.setReady(roomId, host.playerToken);
  engine.setReady(roomId, guest.playerToken);
  advance(3500);
  assert.equal(engine.stateFor(roomId, host.playerToken).state, 'playing', 'la revancha se juega');
  assert.equal(engine.metrics().rematches, 1);
});

test('abandono: sin señal 45 s en batalla, el rival gana y conserva su puntuación', () => {
  const { engine, advance } = setup();
  const { host, guest, roomId } = battleReady(engine);
  advance(3500);
  answerCurrent(engine, roomId, host.playerToken); // Ana suma 125
  // Luis deja de dar señal; Ana sigue haciendo poll cada 10 s
  for (let i = 0; i < 5; i++) { advance(10000); engine.stateFor(roomId, host.playerToken); }
  const end = engine.stateFor(roomId, host.playerToken);
  assert.equal(end.state, 'abandoned');
  assert.equal(end.results.winner, 'host');
  assert.equal(end.results.reason, 'abandoned');
  assert.equal(end.results.host.score, 125, 'la puntuación del que se quedó se conserva');
  // Luis vuelve tarde: encuentra la batalla cerrada, no puede resucitarla
  assert.equal(engine.stateFor(roomId, guest.playerToken).state, 'abandoned');
});

test('salir en el lobby cancela; salir en batalla da la victoria al rival', () => {
  const { engine, advance } = setup();
  const host = engine.createRoom('Ana');
  assert.equal(engine.leave(host.roomId, host.playerToken).state, 'cancelled');
  assert.throws(() => engine.joinRoom(host.inviteToken, 'Luis'), (e) => e.status === 410);

  const b = battleReady(engine);
  advance(3500);
  answerCurrent(engine, b.roomId, b.guest.playerToken);
  const left = engine.leave(b.roomId, b.host.playerToken);
  assert.equal(left.state, 'abandoned');
  const end = engine.stateFor(b.roomId, b.guest.playerToken);
  assert.equal(end.results.winner, 'guest');
  assert.equal(end.results.reason, 'left');
});

test('empate y resultados completos: precisión, tiempo medio, errores y practicadas', () => {
  const { engine, advance } = setup();
  const { host, guest, roomId } = battleReady(engine);
  advance(3500);
  // Ambos: 1 acierto instantáneo + 1 fallo → empate a 125
  answerCurrent(engine, roomId, host.playerToken);
  answerCurrent(engine, roomId, guest.playerToken);
  advance(2000);
  answerCurrent(engine, roomId, host.playerToken, false);
  answerCurrent(engine, roomId, guest.playerToken, false);
  advance(60000);
  const { results } = engine.stateFor(roomId, host.playerToken);
  assert.equal(results.winner, 'draw');
  assert.equal(results.host.accuracy, 0.5);
  assert.equal(results.host.hits, 1);
  assert.equal(results.host.avgResponseMs, 1000, '(0 + 2000) / 2');
  assert.equal(results.host.mistakes.length, 1);
  assert.ok(results.host.mistakes[0].en && results.host.mistakes[0].es, 'error listo para repasar EN=ES');
  assert.equal(results.host.practiced.length, 2);
  assert.equal(results.guest.mistakes.length, 1);
});

test('apodo opcional: autogenerado si viene vacío, saneado si trae HTML', () => {
  const { engine } = setup();
  const a = engine.createRoom('');
  const viewA = engine.stateFor(a.roomId, a.playerToken);
  assert.ok(viewA.you.name.length > 2, `apodo generado: ${viewA.you.name}`);
  assert.ok(viewA.you.avatar, 'avatar emoji asignado');
  const b = engine.createRoom('<script>alert(1)</script>');
  assert.ok(!engine.stateFor(b.roomId, b.playerToken).you.name.includes('<'));
});

test('idempotencia: reintentar crear/unirse con la misma clientKey no duplica', () => {
  const { engine } = setup();
  const first = engine.createRoom('Ana', { clientKey: 'clave-cliente-123456' });
  const retry = engine.createRoom('Ana', { clientKey: 'clave-cliente-123456' });
  assert.equal(retry.roomId, first.roomId);
  assert.equal(retry.inviteToken, first.inviteToken);
  assert.equal(retry.deduplicated, true);

  const join1 = engine.joinRoom(first.inviteToken, 'Luis', { clientKey: 'clave-invitado-12345' });
  const join2 = engine.joinRoom(first.inviteToken, 'Luis', { clientKey: 'clave-invitado-12345' });
  assert.equal(join2.playerToken, join1.playerToken);
  assert.equal(engine.metrics().invitesCreated, 1);
  assert.equal(engine.metrics().invitesAccepted, 1);
});

test('métricas y resultados pendientes de persistir', () => {
  const { engine, advance } = setup();
  const { host, roomId } = battleReady(engine);
  advance(3500);
  answerCurrent(engine, roomId, host.playerToken);
  answerCurrent(engine, roomId, host.playerToken, false);
  advance(60000);
  engine.stateFor(roomId, host.playerToken); // dispara el cierre
  const m = engine.metrics();
  assert.equal(m.invitesCreated, 1);
  assert.equal(m.invitesAccepted, 1);
  assert.equal(m.battlesStarted, 1);
  assert.equal(m.battlesCompleted, 1);
  assert.equal(m.totalAnswered, 2);
  assert.equal(m.totalHits, 1);
  const pending = engine.drainResults();
  assert.equal(pending.length, 1);
  assert.equal(pending[0].winner, 'host');
  assert.equal(engine.drainResults().length, 0, 'drenar vacía la cola');
});

// --- Capa HTTP con una app Express falsa mínima ------------------------------
// Simula dos sesiones independientes (dos teléfonos) contra las rutas reales.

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

test('HTTP: dos sesiones juegan una batalla completa y el resultado se persiste', async () => {
  let t = 5_000_000;
  const persisted = [];
  const app = fakeApp();
  mountPvp(app, { corpus, now: () => t, persist: async (row) => persisted.push(row) });

  const created = app.call('POST', '/pvp-api/rooms', { body: { name: 'Ana' } });
  assert.equal(created.statusCode, 200);
  assert.equal(created.headers['Cache-Control'], 'no-store');
  const { roomId, playerToken: hostToken, inviteToken } = created.payload;

  const preview = app.call('GET', `/pvp-api/invite/${inviteToken}`);
  assert.equal(preview.payload.hostName, 'Ana');

  const joined = app.call('POST', `/pvp-api/invite/${inviteToken}/join`, { body: { name: 'Luis' }, ip: '5.6.7.8' });
  const guestToken = joined.payload.playerToken;
  assert.ok(guestToken && guestToken !== hostToken);

  // Tercero por HTTP: 409. Sin token: 401.
  assert.equal(app.call('POST', `/pvp-api/invite/${inviteToken}/join`, { body: {}, ip: '9.9.9.9' }).statusCode, 409);
  assert.equal(app.call('GET', `/pvp-api/rooms/${roomId}/state`).statusCode, 401);

  app.call('POST', `/pvp-api/rooms/${roomId}/ready`, { token: hostToken });
  app.call('POST', `/pvp-api/rooms/${roomId}/ready`, { token: guestToken });
  t += 3500;

  const state = app.call('GET', `/pvp-api/rooms/${roomId}/state`, { token: hostToken }).payload;
  assert.equal(state.state, 'playing');
  const ans = app.call('POST', `/pvp-api/rooms/${roomId}/answer`, {
    token: hostToken, body: { qIndex: state.question.qIndex, optionIndex: correctIndex(state.question) },
  });
  assert.equal(ans.payload.ok, true);
  assert.equal(ans.payload.score, 125);
  assert.ok(ans.payload.nextQuestion, 'llega la siguiente pregunta sin esperar al poll');

  t += 60000;
  const end = app.call('GET', `/pvp-api/rooms/${roomId}/state`, { token: guestToken }).payload;
  assert.equal(end.state, 'finished');
  assert.equal(end.results.winner, 'host');

  await new Promise((r) => setImmediate(r)); // persist es best-effort async
  assert.equal(persisted.length, 1);
  assert.equal(persisted[0].host_name, 'Ana');
  assert.equal(persisted[0].guest_name, 'Luis');
  assert.equal(persisted[0].host_score, 125);
  assert.equal(persisted[0].winner, 'host');
  assert.equal(persisted[0].duration_s, 60);
});

test('HTTP: rate limit por IP en creación (10 cada 10 min)', () => {
  const app = fakeApp();
  mountPvp(app, { corpus });
  for (let i = 0; i < 10; i++) {
    assert.equal(app.call('POST', '/pvp-api/rooms', { body: { name: 'X' }, ip: '7.7.7.7' }).statusCode, 200);
  }
  const blocked = app.call('POST', '/pvp-api/rooms', { body: { name: 'X' }, ip: '7.7.7.7' });
  assert.equal(blocked.statusCode, 429);
  assert.equal(blocked.payload.code, 'demasiados_intentos');
  // Otra IP no se ve afectada
  assert.equal(app.call('POST', '/pvp-api/rooms', { body: { name: 'Y' }, ip: '8.8.8.8' }).statusCode, 200);
});
