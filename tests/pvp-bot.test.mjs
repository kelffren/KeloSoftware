// Tests del modo «PRÁCTICA CONTRA IA» — el rival programado de KELO.
// Ejecutar desde la raíz del repo:
//   node --test tests/pvp-bot.test.mjs
// Qué se prueba: los perfiles y su precisión MEDIDA con semilla fija, el
// cerebro puro (decideAnswer/pickWrongOption), partidas completas de
// práctica con el conductor y reloj falso (Duelo y Carrera), el uso de
// poderes del bot, la muerte súbita contra el bot, la revancha decidida
// solo por el humano, que el bot nunca abandona, la capa HTTP y que la
// práctica NO contamina series ni récords contra humanos (exp.mjs).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  createPvpEngine, PvpError, mulberry32,
} from '../src/pvp/engine.mjs';
import {
  BOT_PROFILES, BOT_LEVELS, botProfile, effectiveAccuracy,
  decideAnswer, pickWrongOption, findCorrectIndex, attachBotDriver,
} from '../src/pvp/bot.mjs';
import { mountPvp } from '../src/pvp/http.mjs';
import * as EXP from '../site/academy/time-rush/exp.mjs';

// Corpus de juguete: 60 pares únicos palabra/oración (igual que las suites).
const corpus = Array.from({ length: 60 }, (_, i) => ({
  id: `t-${i}`,
  en: i % 2 ? `Sentence number ${i}.` : `word${i}`,
  es: i % 2 ? `Oración número ${i}.` : `palabra${i}`,
  kind: i % 2 ? 'sentence' : 'word',
}));

const throwsCode = (fn, code, status) =>
  assert.throws(fn, (e) => e instanceof PvpError && e.code === code && e.status === status);

/** Mundo con reloj falso y planificador falso compartidos (motor + bot). */
function makeWorld(config) {
  let t = 1_000_000;
  const queue = [];
  const engine = createPvpEngine({ corpus, now: () => t, rnd: mulberry32(7), config });
  const schedule = (fn, ms) => { const h = { at: t + ms, fn }; queue.push(h); return h; };
  const advance = (ms) => {
    const target = t + ms;
    for (;;) {
      queue.sort((a, b) => a.at - b.at);
      const next = queue[0];
      if (!next || next.at > target) break;
      t = next.at;
      queue.shift();
      next.fn();
    }
    t = target;
  };
  return { engine, schedule, advance, now: () => t };
}

/** Crea la práctica y conecta al conductor con semilla fija. */
function startPractice(world, { mode = 'battle', level = 'tito', rng = mulberry32(99) } = {}) {
  const p = botProfile(level);
  const created = world.engine.createPracticeRoom('Ana', {
    mode, botLevel: level, botName: p.name, botCry: p.cry, botAvatar: p.emoji,
  });
  attachBotDriver(world.engine, created.roomId, created.botToken, {
    level, corpus, rng, schedule: world.schedule, now: world.now,
  });
  return created;
}

/** Responde la pregunta actual de un jugador (con el giro ESPEJO incluido). */
function answerFor(engine, roomId, token, correctly = true) {
  const view = engine.stateFor(roomId, token);
  const q = view.question;
  assert.ok(q, 'hay pregunta que responder');
  const { index } = findCorrectIndex(q, corpus);
  const wrong = pickWrongOption({ ...q, correctIndex: index }, mulberry32(3));
  const chosen = q.mirror ? (correctly ? wrong : index) : (correctly ? index : wrong);
  return engine.answer(roomId, token, q.qIndex, chosen);
}

/**
 * Juega una práctica entera contra el conductor: el humano responde al
 * instante en cada paso de 200 ms; el bot, a su ritmo programado.
 */
function runPracticeBattle(opts = {}) {
  const world = makeWorld(opts.config);
  const created = startPractice(world, opts);
  world.engine.setReady(created.roomId, created.playerToken);
  let guard = 0;
  while (guard++ < 3000) {
    world.advance(200);
    const view = world.engine.stateFor(created.roomId, created.playerToken);
    if (view.state === 'finished' || view.state === 'abandoned') return { world, created, view };
    if ((view.state === 'playing' || view.state === 'suddendeath') && view.question) {
      try { answerFor(world.engine, created.roomId, created.playerToken, opts.humanCorrect !== false); }
      catch { /* el estado se movió entre la vista y la respuesta: siguiente paso */ }
    }
  }
  throw new Error('la partida de práctica no terminó');
}

// --- Perfiles -----------------------------------------------------------------

test('perfiles: tres niveles con sus números declarados y grito propio', () => {
  assert.deepEqual(BOT_LEVELS, ['tito', 'vecina', 'leyenda']);
  const tito = botProfile('tito');
  assert.equal(tito.name, 'Tito el Tranquilo');
  assert.equal(tito.emoji, '🐢');
  assert.equal(tito.accuracy, 0.55);
  assert.equal(tito.delayMin, 2500); assert.equal(tito.delayMax, 4200);
  const vecina = botProfile('vecina');
  assert.equal(vecina.name, 'La Vecina Competitiva');
  assert.equal(vecina.accuracy, 0.70);
  assert.equal(vecina.delayMin, 1500); assert.equal(vecina.delayMax, 3000);
  assert.equal(vecina.powerUseProb, 0.7);
  const leyenda = botProfile('leyenda');
  assert.equal(leyenda.name, 'KELO-BOT Leyenda');
  assert.equal(leyenda.accuracy, 0.85);
  assert.equal(leyenda.delayMin, 900); assert.equal(leyenda.delayMax, 1800);
  assert.equal(leyenda.powerUseProb, 0.9);
  for (const p of Object.values(BOT_PROFILES)) assert.ok(p.cry.length > 0, 'todo nivel tiene grito');
  assert.equal(botProfile('robot'), null, 'nivel desconocido → null (HTTP lo convierte en 400)');
});

// --- El cerebro puro ------------------------------------------------------------

test('decideAnswer: determinista con semilla y tiempos siempre en rango', () => {
  const profile = botProfile('vecina');
  const seq = (seed) => {
    const rng = mulberry32(seed);
    return Array.from({ length: 50 }, () => decideAnswer(profile, { mode: 0, kind: 'word' }, {}, rng));
  };
  assert.deepEqual(seq(42), seq(42), 'misma semilla → mismas decisiones');
  for (const level of BOT_LEVELS) {
    const p = botProfile(level);
    const rng = mulberry32(1);
    for (let i = 0; i < 200; i++) {
      const d = decideAnswer(p, { mode: 1, kind: 'word' }, {}, rng);
      assert.ok(d.delayMs >= p.delayMin && d.delayMs <= p.delayMax,
        `${level}: ${d.delayMs} fuera de [${p.delayMin}, ${p.delayMax}]`);
    }
  }
});

test('decideAnswer: la precisión MEDIDA cae a ±0,07 del objetivo por nivel', () => {
  const seeds = { tito: 11, vecina: 22, leyenda: 33 };
  for (const level of BOT_LEVELS) {
    const p = botProfile(level);
    const rng = mulberry32(seeds[level]);
    let hits = 0;
    const N = 500;
    for (let i = 0; i < N; i++) {
      if (decideAnswer(p, { mode: 0, kind: 'word' }, {}, rng).correct) hits++;
    }
    const measured = hits / N;
    assert.ok(Math.abs(measured - p.accuracy) <= 0.07,
      `${level}: medida ${measured.toFixed(3)} vs objetivo ${p.accuracy}`);
  }
});

test('effectiveAccuracy: escucha ×0,9, frase ×0,95, fatiga y rubber-band declarado', () => {
  const tito = botProfile('tito'); // 0,55
  const word = { mode: 0, kind: 'word' };
  assert.equal(effectiveAccuracy(tito, word, {}), 0.55);
  assert.ok(Math.abs(effectiveAccuracy(tito, { mode: 2, listen: true, kind: 'word' }, {}) - 0.55 * 0.9) < 1e-9,
    'la escucha penaliza a todos los niveles');
  assert.ok(Math.abs(effectiveAccuracy(tito, { mode: 0, kind: 'sentence' }, {}) - 0.55 * 0.95) < 1e-9);
  assert.ok(Math.abs(effectiveAccuracy(tito, word, { progress: 0.9 }) - (0.55 - 0.03)) < 1e-9,
    'último tercio: fatiga −0,03');
  assert.ok(Math.abs(effectiveAccuracy(tito, word, { myScore: 0, rivalScore: 400 }) - 0.60) < 1e-9,
    'perdiendo por >300: aprieta +0,05');
  assert.ok(Math.abs(effectiveAccuracy(tito, word, { myScore: 400, rivalScore: 0 }) - 0.50) < 1e-9,
    'ganando por >300: afloja −0,05');
  assert.equal(effectiveAccuracy(tito, word, { myScore: 300, rivalScore: 0 }), 0.55,
    'con 300 exactos aún no hay ajuste: el salto es a partir de >300');
});

test('pickWrongOption: jamás la correcta, y determinista con semilla', () => {
  const q = { options: ['a', 'b', 'c', 'd'], correctIndex: 2 };
  const rng = mulberry32(42);
  for (let i = 0; i < 100; i++) {
    const idx = pickWrongOption(q, rng);
    assert.ok([0, 1, 3].includes(idx), `eligió ${idx}`);
  }
  const run = () => { const r = mulberry32(7); return Array.from({ length: 10 }, () => pickWrongOption(q, r)); };
  assert.deepEqual(run(), run());
});

test('findCorrectIndex: localiza la respuesta en el corpus por prompt y modo', () => {
  const item = corpus[0]; // word0 / palabra0
  const q0 = { prompt: item.en, mode: 0, options: ['x', item.es, 'y', 'z'] };
  assert.equal(findCorrectIndex(q0, corpus).index, 1);
  const q1 = { prompt: item.es, mode: 1, options: ['x', 'y', item.en, 'z'] };
  assert.equal(findCorrectIndex(q1, corpus).index, 2);
  assert.equal(findCorrectIndex({ prompt: 'no-existe', mode: 0, options: [] }, corpus).index, -1);
});

// --- La sala de práctica en el motor ---------------------------------------------

test('sala de práctica: nace en ready con el bot listo, sin invitación usable', () => {
  const { engine } = makeWorld();
  const created = engine.createPracticeRoom('Ana', {
    botLevel: 'vecina', botName: 'La Vecina Competitiva', botCry: '¡A mí no me gana cualquiera!', botAvatar: '😤',
  });
  assert.equal(created.practice, true);
  assert.equal(created.botLevel, 'vecina');
  assert.ok(created.botToken, 'el servidor recibe el token del bot');
  assert.equal(created.inviteToken, undefined, 'no hay token de invitación que compartir');

  const view = engine.stateFor(created.roomId, created.playerToken);
  assert.equal(view.state, 'ready', 'sin fase de espera: los dos ya están dentro');
  assert.equal(view.practice, true);
  assert.equal(view.botLevel, 'vecina');
  assert.equal(view.rival.isBot, true);
  assert.equal(view.rival.ready, true, 'el bot ya está listo: solo faltas tú');
  assert.equal(view.rival.name, 'La Vecina Competitiva');
  assert.equal(view.rival.avatar, '😤');
  assert.equal(view.rival.cry, '¡A mí no me gana cualquiera!');
  assert.equal(engine.metrics().practiceCreated, 1);

  // Nadie puede «unirse» a una práctica: no existe invitación en el índice.
  throwsCode(() => engine.invitePreview('z'.repeat(30)), 'desafio_terminado', 410);
  throwsCode(() => engine.joinRoom('z'.repeat(30), 'Eva'), 'desafio_terminado', 410);

  throwsCode(() => engine.createPracticeRoom('Ana', { botLevel: 'robot' }), 'nivel_invalido', 400);
  throwsCode(() => engine.createPracticeRoom('Ana', { mode: 'cartas' }), 'modo_invalido', 400);

  // Con el «Listo» del humano basta: cuenta atrás sin segundo voto.
  const started = engine.setReady(created.roomId, created.playerToken);
  assert.equal(started.state, 'countdown');
});

test('el bot nunca abandona: sin sondeos del bot la sala sigue viva si el humano sigue', () => {
  const world = makeWorld();
  const { engine, advance } = world;
  const created = engine.createPracticeRoom('Ana', { botLevel: 'tito', botName: 'Tito el Tranquilo' });
  const started = engine.setReady(created.roomId, created.playerToken);
  advance(3500); // empieza la batalla (startsAt)
  // 50 s sin UNA sola señal del bot (su conductor «murió»): el humano sí sondea.
  let view;
  for (let i = 0; i < 10; i++) {
    advance(5000);
    view = engine.stateFor(created.roomId, created.playerToken);
  }
  assert.equal(view.state, 'playing', 'pasaron 50 s > abandono (45 s) y la sala NO cayó por el bot');
  // Y la partida se cierra por el reloj, con ganador por puntos (0–0: empate).
  let guard = 0;
  while (view.state === 'playing' && guard++ < 10) {
    advance(5000);
    view = engine.stateFor(created.roomId, created.playerToken);
  }
  assert.equal(view.state, 'finished');
  assert.equal(view.results.reason, 'time');
  assert.equal(view.results.winnerReason, 'score');
  assert.equal(view.results.practice, true);
});

// --- Partidas completas contra el conductor ---------------------------------------

test('práctica en DUELO: el bot responde solo, la partida termina y el humano puede ganar', () => {
  const { created, view } = runPracticeBattle({ level: 'tito', humanCorrect: true });
  assert.equal(view.state, 'finished');
  const r = view.results;
  assert.equal(r.practice, true);
  assert.equal(r.botLevel, 'tito');
  assert.equal(r.mode, 'battle');
  assert.equal(r.winner, 'host', 'respondiendo todo bien y al instante, el humano gana');
  assert.ok(r.guest.answered >= 5, `el bot jugó de verdad (${r.guest.answered} respuestas)`);
  assert.ok(r.guest.score > 0, 'el bot también sumó puntos');
  assert.equal(r.guest.isBot, true);
  assert.ok(created.roomId);
});

test('práctica en DUELO: el humano también puede perder contra el bot', () => {
  const { view } = runPracticeBattle({ level: 'vecina', humanCorrect: false });
  const r = view.results;
  assert.equal(r.winner, 'guest', 'fallándolo todo, gana la Vecina');
  assert.equal(r.host.score, 0);
  assert.ok(r.guest.score > 0);
});

test('práctica en CARRERA: mismo mazo y arranque, cada uno a su ritmo, con marca de práctica', () => {
  const { view } = runPracticeBattle({ mode: 'race', level: 'tito', humanCorrect: true });
  const r = view.results;
  assert.equal(view.state, 'finished');
  assert.equal(r.mode, 'race');
  assert.equal(r.practice, true);
  assert.equal(r.winner, 'host');
  assert.ok(r.guest.answered >= 3, 'el bot corrió su propia carrera en paralelo');
});

test('el bot usa sus poderes cuando los gana (perfil que decide usarlos)', () => {
  const world = makeWorld();
  const { engine, advance } = world;
  // rng casi constante: el bot SIEMPRE «sabe» (0,05 < precisión) y casi
  // siempre decide usar el poder (0,05 < 0,9 de KELO-BOT Leyenda).
  const created = startPractice(world, { level: 'leyenda', rng: () => 0.05 });
  engine.setReady(created.roomId, created.playerToken);
  let view;
  let guard = 0;
  while (guard++ < 300) {
    advance(500);
    view = engine.stateFor(created.roomId, created.playerToken); // el humano solo mira (y no abandona)
    if (view.state === 'finished' || view.state === 'abandoned') break;
  }
  assert.equal(view.state, 'finished');
  const used = view.results.guest.powersUsed;
  const totalUsed = Object.values(used).reduce((a, b) => a + b, 0);
  assert.ok(totalUsed >= 1, `el bot usó al menos un poder: ${JSON.stringify(used)}`);
  assert.ok(view.results.guest.score > 0);
  assert.equal(view.results.winner, 'guest', 'el humano no respondió: la Leyenda se lo lleva');
});

// --- Muerte súbita y revancha contra el bot ----------------------------------------

test('muerte súbita contra el bot: empate vivo → desempate, y el bot puede ganarlo', () => {
  const world = makeWorld();
  const { engine, advance } = world;
  // Sin conductor: aquí se conduce al bot a mano para forzar el empate
  // exacto (el conductor real juega con su precisión, no a empatar).
  const created = engine.createPracticeRoom('Ana', { botLevel: 'vecina', botName: 'La Vecina Competitiva' });
  const started = engine.setReady(created.roomId, created.playerToken);
  advance(3500); // playing
  answerFor(engine, created.roomId, created.playerToken, true);
  answerFor(engine, created.roomId, created.botToken, true);
  answerFor(engine, created.roomId, created.playerToken, true);
  answerFor(engine, created.roomId, created.botToken, true);
  // Avanza con sondeos de ambos hasta dejar 5 s de reloj.
  const endsAt = started.endsAt;
  let view = engine.stateFor(created.roomId, created.playerToken);
  let guard = 0;
  while (world.now() < endsAt - 5000 && guard++ < 40) {
    advance(5000);
    engine.stateFor(created.roomId, created.playerToken);
    engine.stateFor(created.roomId, created.botToken);
    view = engine.stateFor(created.roomId, created.playerToken);
  }
  // Último acierto de cada uno dentro de la ventana «viva» (mismos puntos).
  answerFor(engine, created.roomId, created.playerToken, true);
  answerFor(engine, created.roomId, created.botToken, true);
  advance(5001); // se acaba el tiempo reglamentario en empate
  view = engine.stateFor(created.roomId, created.playerToken);
  assert.equal(view.state, 'suddendeath', 'empate exacto y vivo: hay desempate');
  assert.equal(view.results, null);
  // El bot acierta la pregunta del desempate y gana AL INSTANTE.
  answerFor(engine, created.roomId, created.botToken, true);
  view = engine.stateFor(created.roomId, created.playerToken);
  assert.equal(view.state, 'finished');
  assert.equal(view.results.winner, 'guest');
  assert.equal(view.results.winnerReason, 'suddendeath');
  assert.equal(view.results.practice, true);
});

test('revancha de práctica: la decide solo el humano y el bot vuelve listo', () => {
  const world = makeWorld({ battleMs: 6000 });
  const { engine, advance } = world;
  const created = engine.createPracticeRoom('Ana', { botLevel: 'tito', botName: 'Tito el Tranquilo' });
  engine.setReady(created.roomId, created.playerToken);
  advance(3500 + 6000 + 10); // cuenta atrás + partida (0–0: empate dormido, sin muerte súbita)
  let view = engine.stateFor(created.roomId, created.playerToken);
  assert.equal(view.state, 'finished');
  assert.equal(view.results.winner, 'draw');

  view = engine.voteRematch(created.roomId, created.playerToken); // UN solo voto: el del humano
  assert.equal(view.state, 'ready', 'la revancha nace al instante, sin esperar al bot');
  assert.equal(view.rival.isBot, true);
  assert.equal(view.rival.ready, true, 'el bot vuelve listo para la siguiente');
  assert.equal(view.rematchCount, 1);

  const again = engine.setReady(created.roomId, created.playerToken);
  assert.equal(again.state, 'countdown', 'y con tu Listo arranca la segunda práctica');
});

// --- Capa HTTP ------------------------------------------------------------------------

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

test('HTTP: POST /pvp-api/practice crea la sala, el bot juega solo y el token del bot no sale', () => {
  let t = 5_000_000;
  const queue = [];
  const schedule = (fn, ms) => { const h = { at: t + ms, fn }; queue.push(h); return h; };
  const advance = (ms) => {
    const target = t + ms;
    for (;;) {
      queue.sort((a, b) => a.at - b.at);
      const next = queue[0];
      if (!next || next.at > target) break;
      t = next.at;
      queue.shift();
      next.fn();
    }
    t = target;
  };
  const app = fakeApp();
  mountPvp(app, { corpus, now: () => t, bot: { schedule, rng: mulberry32(5), now: () => t } });

  const created = app.call('POST', '/pvp-api/practice', { body: { name: 'Ana', mode: 'battle', level: 'tito' } });
  assert.equal(created.statusCode, 200);
  const { roomId, playerToken } = created.payload;
  assert.equal(created.payload.practice, true);
  assert.equal(created.payload.botLevel, 'tito');
  assert.equal(created.payload.bot.name, 'Tito el Tranquilo');
  assert.equal(created.payload.bot.emoji, '🐢');
  assert.ok(!('botToken' in created.payload), 'el token del bot NUNCA sale del servidor');
  assert.ok(!('inviteToken' in created.payload), 'sin invitación que compartir');

  const state = app.call('GET', `/pvp-api/rooms/${roomId}/state`, { token: playerToken }).payload;
  assert.equal(state.state, 'ready');
  assert.equal(state.practice, true);
  assert.equal(state.rival.isBot, true);
  assert.equal(state.rival.ready, true);
  assert.equal(state.rival.name, 'Tito el Tranquilo');
  assert.equal(state.rival.avatar, '🐢');

  app.call('POST', `/pvp-api/rooms/${roomId}/ready`, { token: playerToken });
  // 16 s de partida: Tito (2,5–4,2 s por respuesta) ya respondió varias.
  let live;
  for (let i = 0; i < 64; i++) {
    advance(250);
    live = app.call('GET', `/pvp-api/rooms/${roomId}/state`, { token: playerToken }).payload;
  }
  assert.equal(live.state, 'playing');
  assert.ok(live.rival.answered >= 2, `el bot respondió solo por HTTP (${live.rival.answered})`);
  assert.ok(live.rival.score > 0 || live.rival.answered >= 2);

  const badLevel = app.call('POST', '/pvp-api/practice', { body: { name: 'Ana', level: 'robot' }, ip: '9.9.9.9' });
  assert.equal(badLevel.statusCode, 400);
  assert.equal(badLevel.payload.code, 'nivel_invalido');
  const badMode = app.call('POST', '/pvp-api/practice', { body: { name: 'Ana', mode: 'cartas' }, ip: '8.8.8.8' });
  assert.equal(badMode.statusCode, 400);
  assert.equal(badMode.payload.code, 'modo_invalido');
});

// --- exp.mjs: la práctica no contamina lo de los humanos -------------------------------

function fakeStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => { map.set(k, String(v)); },
    _map: map,
  };
}

test('exp: la práctica entra en el historial marcada, pero NO en series ni récords', () => {
  const st = fakeStorage();
  EXP.recordMatch(st, {
    at: 1000, mode: 'battle', rival: 'María', myScore: 500, rivalScore: 300,
    outcome: 'win', bestCombo: 3, mistakes: [],
  });
  EXP.recordMatch(st, {
    at: 2000, mode: 'battle', rival: 'Tito el Tranquilo', myScore: 900, rivalScore: 100,
    outcome: 'win', bestCombo: 9, practice: true, mistakes: [],
  });
  const history = EXP.loadHistory(st);
  assert.equal(history.length, 2, 'la práctica SÍ está en Mis batallas');
  assert.equal(history[0].practice, true, '…y va marcada como práctica');
  assert.equal(history[0].rival, 'Tito el Tranquilo');
  assert.equal(history[1].practice, false);

  assert.deepEqual(EXP.seriesFor(st, 'Tito el Tranquilo'), { w: 0, l: 0, d: 0 },
    'ganarle al bot no crea serie contra él');
  assert.equal(EXP.frequentRivals(st).find((r) => r.name === 'Tito el Tranquilo'), undefined,
    'el bot no aparece en «Tus rivales»');
  assert.deepEqual(EXP.seriesFor(st, 'María'), { w: 1, l: 0, d: 0, lastAt: 1000 },
    'la serie contra humanos queda intacta');

  const rec = EXP.personalRecords(history);
  assert.equal(rec.games, 1, 'los récords solo cuentan partidas contra humanos');
  assert.equal(rec.bestScore, 500);
  assert.equal(rec.bestCombo, 3);
  assert.equal(rec.practice.games, 1, 'la práctica cuenta APARTE');
  assert.equal(rec.practice.wins, 1);
  assert.equal(rec.practice.bestScore, 900);
});
