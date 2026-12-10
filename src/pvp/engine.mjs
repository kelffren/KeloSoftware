// KELO Time Rush · PvP Engine (motor puro: sin Express, sin DOM, sin red)
// ============================================================================
// GUÍA RÁPIDA PARA QUIEN LLEGA NUEVO
// ----------------------------------------------------------------------------
// Este archivo es el "árbitro" del duelo 1 contra 1. No sabe nada de HTTP ni
// de pantallas: solo recibe órdenes (crear sala, unirse, estar listo,
// responder, revancha, salir) y devuelve datos. La capa HTTP (http.mjs) lo
// expone por internet y el cliente (pvp.mjs) lo pinta en el teléfono.
//
// Reglas de oro del diseño:
//  1. El SERVIDOR manda. El cliente nunca envía puntos ni tiempos: solo dice
//     "en la pregunta N elijo la opción X". Aquí se valida y se puntúa.
//  2. Ambos jugadores reciben EL MISMO mazo de preguntas, en el mismo orden
//     y con las mismas opciones. La única diferencia es su velocidad.
//  3. Las salas viven en memoria y son efímeras a propósito: una invitación
//     caduca a los 15 minutos si nadie la usa. No hay nada que guardar.
//  4. El reloj es inyectable (`now`) para poder probar caducidades, cuenta
//     atrás y abandono sin esperar de verdad en los tests.
//
// Máquina de estados de una sala:
//   waiting ──(invitado entra)──▶ ready ──(ambos listos)──▶ countdown
//      │                            │                          │
//      │ caduca 15 min              │ alguien sale             ▼ (startsAt)
//      ▼                            ▼                       playing ──▶ finished
//   expired                      cancelled                  │  ▲          │
//                                                           │  └──────────┘ revancha
//                                          sin señal 45 s ──▶ abandoned  (ambos votan)
//
// MUERTE SÚBITA (paquete «Batalla a muerte», 2026-12-10): si el tiempo
// reglamentario acaba en EMPATE exacto y la partida está «viva» (alguien
// respondió en los últimos 10 s), la sala pasa a 'suddendeath' 15 s: ambos
// reciben la MISMA siguiente pregunta (el índice mayor del mazo; quien iba
// detrás salta a ese índice), el primero que acierta gana al instante, un
// fallo bloquea 3 s, y si nadie acierta decide la precisión (o empate
// final). Si el empate llega con la partida dormida, se cierra como empate
// de siempre: la muerte súbita premia las batallas vivas, no resucita las
// abandonadas a medias.
//
// SEGUNDA MODALIDAD · CARRERA (orden del fundador, 2026-12-10):
//   La batalla NO es la única forma de jugar. Al crear la sala se elige:
//     · mode 'battle' (default): «Duelo Relámpago», 60 s, puntuación PvP
//       (100 + rapidez ≤25 + combo 50/5). Lo de siempre, intacto.
//     · mode 'race': dos Time Rush COMPLETOS en paralelo, 45 s (la duración
//       normal de session.mjs). El servidor reparte EXACTAMENTE el mismo
//       mazo (buildDeck) y el mismo arranque (startsAt) a los dos, pero cada
//       jugador avanza a SU ritmo: su qIndex es independiente. La puntuación
//       es el espejo determinista de session.mjs (ver RACE_* más abajo) y
//       también la calcula y valida el servidor. El HUD del rival muestra
//       puntaje, pregunta actual (qIndex) y fuego (fire).
//
// Uso mínimo:
//   const engine = createPvpEngine({ corpus });       // corpus = items[]
//   const { roomId, playerToken, inviteToken } = engine.createRoom('Ana');
//   const guest = engine.joinRoom(inviteToken, 'Luis');
//   engine.setReady(roomId, playerToken);
//   engine.setReady(roomId, guest.playerToken);       // arranca countdown
//   const view = engine.stateFor(roomId, playerToken); // lo que ve Ana
//   engine.answer(roomId, playerToken, 0, 2);          // pregunta 0, opción 2
// ============================================================================

import { randomBytes, createHash, timingSafeEqual } from 'node:crypto';

/** Configuración por defecto. Todo es ajustable sin tocar la lógica. */
export const PVP_DEFAULTS = Object.freeze({
  inviteTtlMs: 15 * 60 * 1000, // la invitación caduca a los 15 min sin usar
  countdownMs: 3500,           // 3… 2… 1… ¡TIME RUSH! (con margen de red)
  battleMs: 60 * 1000,         // Duelo Relámpago: 60 segundos
  raceMs: 45 * 1000,           // carrera: la duración normal de Time Rush
  deckSize: 40,                // preguntas por batalla (sobran para 60 s)
  abandonMs: 45 * 1000,        // sin señal durante la batalla = abandono
  suddenDeathMs: 15 * 1000,    // muerte súbita: 15 s para desempatar
  suddenDeathLockMs: 3 * 1000, // fallo en muerte súbita = 3 s bloqueado
  suddenDeathLiveWindowMs: 10 * 1000, // «partida viva»: respuesta en los últimos 10 s
  lobbyIdleMs: 5 * 60 * 1000,  // lobby abandonado por ambos = se cierra
  roomKeepMs: 30 * 60 * 1000,  // cuánto se conserva una sala terminada
  maxRooms: 200,               // tope de salas vivas (protección antiabuso)
  scoring: Object.freeze({
    correct: 100,        // puntos por acierto
    speedBonusMax: 25,   // bonificación máxima por rapidez…
    speedWindowMs: 8000, // …que decae linealmente hasta 0 en 8 segundos
    comboEvery: 5,       // cada 5 aciertos seguidos…
    comboBonus: 50,      // …50 puntos extra
  }),
});

/** Modalidades de sala válidas. Cualquier otra se rechaza con 400. */
export const PVP_MODES = Object.freeze(['battle', 'race']);

/**
 * Puntuación de la CARRERA: espejo determinista de session.mjs (el Time Rush
 * de siempre), calculado en el servidor. Sin azar, para que sea justa:
 *   · acierto = round(100 × MULT[fire]); MULT sube con el fuego (combo);
 *   · racha NEED[fire] para subir de fuego (al subir, la racha vuelve a 0);
 *   · perfecto +25 si responde en <1400 ms y el modo no es escucha (≠2);
 *   · energía: cada acierto +1; al llegar a 10, +500 SUPERNOVA y energía=0;
 *   · jefe: aparece con 100 HP al llegar a 12 respuestas; cada acierto −20;
 *     al caer, +500;
 *   · fallo: racha a 0 y el fuego baja un nivel (si tenía).
 * EXCLUIDO a propósito (documentado en docs/KELO-TIME-RUSH.md): lucky ×2 y
 * reto dorado ×2 (azar: romperían la igualdad del examen), triple +300 y
 * escudo (en carrera v1 no hay escudo), y recuperación/repaso/memoria (eso
 * es del modo en solitario, con la memoria personal de cada uno; en carrera
 * ambos parten de cero y ven el mismo mazo lineal). El nivel/dificultad NO
 * cambia el mazo: mismo examen para ambos, siempre.
 */
export const RACE_MULT = Object.freeze([1, 1.5, 2, 3, 4, 5]);
export const RACE_NEED = Object.freeze([3, 3, 4, 5, 5, Infinity]);
export const RACE_PERFECT_MS = 1400;
export const RACE_ENERGY_MAX = 10;
export const RACE_SUPERNOVA = 500;
export const RACE_BOSS_AT = 12;
export const RACE_BOSS_HP = 100;
export const RACE_BOSS_DAMAGE = 20;
export const RACE_BOSS_BONUS = 500;

/** Mensaje exacto que ve quien abre un desafío caducado o ya usado. */
export const EXPIRED_MESSAGE =
  'Este desafío ha terminado. Pide a tu amigo que te envíe uno nuevo.';

/** Error del motor con código estable y estado HTTP sugerido para http.mjs. */
export class PvpError extends Error {
  constructor(code, status, message) {
    super(message);
    this.code = code;
    this.status = status;
  }
}
const err = (code, status, message) => new PvpError(code, status, message);

// ---------------------------------------------------------------------------
// Utilidades pequeñas
// ---------------------------------------------------------------------------

/** Token secreto imposible de adivinar: 32 bytes aleatorios en base64url. */
const newToken = () => randomBytes(32).toString('base64url');
const newId = () => randomBytes(16).toString('base64url');

/** Guardamos solo el hash de cada token: si alguien lee la memoria, no sirve. */
const hashToken = (token) => createHash('sha256').update(String(token)).digest();

/** Comparación en tiempo constante sobre hashes (no filtra por timing). */
function tokenMatches(candidate, storedHash) {
  if (typeof candidate !== 'string' || !candidate || !storedHash) return false;
  return timingSafeEqual(hashToken(candidate), storedHash);
}

/** Mezcla Fisher-Yates con generador inyectable (tests deterministas). */
function shuffled(list, rnd) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const AVATARS = ['🦁', '🐯', '🦊', '🐺', '🦅', '🐉', '🦄', '🐼', '🦉', '🐙', '🚀', '⚡', '🔥', '🌟', '🎯', '🏆'];
const AUTO_NAMES = ['Tigre', 'Águila', 'Lobo', 'Fénix', 'Cometa', 'Relámpago', 'Capitán', 'Estrella', 'Tornado', 'Zorro'];

/** Avatar emoji determinista: el mismo apodo+rol siempre da el mismo avatar. */
function avatarFor(name, role) {
  const h = createHash('sha256').update(`${role}:${name.toLowerCase()}`).digest();
  return AVATARS[h[0] % AVATARS.length];
}

/** Limpia un apodo libre: sin HTML, sin controles, máximo 24 caracteres. */
export function sanitizeName(raw, rnd = Math.random) {
  const clean = String(raw ?? '')
    .replace(/[<>&"'`]/g, '')
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 24);
  if (clean) return clean;
  // Sin apodo: uno generado, para que nadie tenga que pensar antes de jugar.
  return `${AUTO_NAMES[Math.floor(rnd() * AUTO_NAMES.length)]} ${10 + Math.floor(rnd() * 90)}`;
}

// ---------------------------------------------------------------------------
// Mazo de preguntas
// ---------------------------------------------------------------------------

/**
 * Genera el mazo compartido de la batalla a partir del corpus de Time Rush.
 * Modos (misma convención que session.mjs):
 *   0 = prompt en inglés, opciones en español  (traduce al español)
 *   1 = prompt en español, opciones en inglés  (traduce al inglés)
 *   2 = escucha: prompt en inglés oculto, opciones en español
 * Los distractores salen del propio corpus, preferentemente del mismo tipo
 * (palabra con palabra, oración con oración) y sin repetir texto visible.
 */
export function buildDeck(corpus, { deckSize = PVP_DEFAULTS.deckSize, rnd = Math.random } = {}) {
  const items = (corpus ?? []).filter((i) => i && i.en && i.es);
  if (items.length < 8) throw err('corpus_insuficiente', 500, 'Corpus insuficiente para crear una batalla.');
  const picked = shuffled(items, rnd).slice(0, Math.min(deckSize, items.length));

  return picked.map((item, index) => {
    const mode = index % 3;
    const optionLang = mode === 1 ? 'en' : 'es';
    const seen = new Set([item[optionLang].toLowerCase()]);
    const pool = shuffled(items.filter((i) => i.id !== item.id), rnd)
      .sort((a, b) => (b.kind === item.kind) - (a.kind === item.kind)); // mismo tipo primero
    const distractors = [];
    for (const cand of pool) {
      const text = cand[optionLang];
      if (seen.has(text.toLowerCase())) continue;
      seen.add(text.toLowerCase());
      distractors.push(text);
      if (distractors.length === 3) break;
    }
    const options = shuffled([item[optionLang], ...distractors], rnd);
    return {
      itemId: item.id,
      en: item.en,
      es: item.es,
      kind: item.kind ?? 'word',
      mode,
      listen: mode === 2,
      prompt: mode === 1 ? item.es : item.en,
      options,
      correctIndex: options.indexOf(item[optionLang]),
    };
  });
}

/** Vista pública de una pregunta: jamás incluye la respuesta correcta. */
function publicQuestion(deck, qIndex) {
  const q = deck[qIndex];
  if (!q) return null; // terminó el mazo: espera al rival o al reloj
  return { qIndex, total: deck.length, mode: q.mode, listen: q.listen, prompt: q.prompt, options: [...q.options] };
}

// ---------------------------------------------------------------------------
// Jugadores y salas
// ---------------------------------------------------------------------------

function newPlayer(role, name, token, now) {
  return {
    role, name, avatar: avatarFor(name, role),
    tokenHash: hashToken(token),
    ready: false, left: false, rematchVote: false,
    score: 0, combo: 0, bestCombo: 0, hits: 0, answered: 0,
    qIndex: 0, questionShownAt: null, responseMsTotal: 0,
    mistakes: [], practiced: [],
    // Carrera (en batalla quedan a cero y no se usan): fuego/nivel de
    // multiplicador, energía hacia la SUPERNOVA y jefe personal.
    fire: 0, bestFire: 0, energy: 0, bossHp: 0, bossSpawned: false,
    // Muerte súbita: última respuesta (¿partida viva?) y bloqueo temporal.
    lastAnswerAt: null, sdLockedUntil: 0,
    lastSeen: now,
  };
}

/** Reinicia a un jugador para una revancha (conserva identidad y token). */
function resetPlayer(p) {
  Object.assign(p, {
    ready: false, rematchVote: false, score: 0, combo: 0, bestCombo: 0,
    hits: 0, answered: 0, qIndex: 0, questionShownAt: null,
    responseMsTotal: 0, mistakes: [], practiced: [],
    fire: 0, bestFire: 0, energy: 0, bossHp: 0, bossSpawned: false,
    lastAnswerAt: null, sdLockedUntil: 0,
  });
}

/** Datos de un jugador que el rival sí puede ver. */
function publicPlayer(p, now) {
  if (!p) return null;
  return {
    role: p.role, name: p.name, avatar: p.avatar,
    score: p.score, combo: p.combo, bestCombo: p.bestCombo,
    hits: p.hits, answered: p.answered, qIndex: p.qIndex,
    fire: p.fire, energy: p.energy,
    ready: p.ready, rematchVote: p.rematchVote, left: p.left,
    connected: now - p.lastSeen < 10000,
  };
}

function playerSummary(p, mode = 'battle') {
  return {
    role: p.role, name: p.name, avatar: p.avatar,
    score: p.score, hits: p.hits, answered: p.answered,
    accuracy: p.answered ? +(p.hits / p.answered).toFixed(4) : 0,
    avgResponseMs: p.answered ? Math.round(p.responseMsTotal / p.answered) : 0,
    bestCombo: p.bestCombo,
    // Solo la carrera presume de fuego máximo alcanzado.
    ...(mode === 'race' ? { bestFire: p.bestFire } : {}),
    mistakes: p.mistakes.map((m) => ({ ...m })),
    practiced: p.practiced.map((m) => ({ ...m })),
  };
}

// Transiciones permitidas. Cualquier otra es un bug o un intento de trampa.
const TRANSITIONS = {
  waiting: ['ready', 'expired', 'cancelled'],
  ready: ['countdown', 'cancelled', 'abandoned'],
  countdown: ['playing', 'abandoned'],
  playing: ['finished', 'abandoned', 'suddendeath'],
  suddendeath: ['finished', 'abandoned'],
  finished: ['ready'], // revancha votada por ambos
  expired: [], cancelled: [], abandoned: [],
};

// ---------------------------------------------------------------------------
// El motor
// ---------------------------------------------------------------------------

/**
 * Crea una instancia del motor PvP.
 * @param {object} opts
 * @param {Array}  opts.corpus  Ítems {id,en,es,kind} de corpus.json.
 * @param {Function} [opts.now] Reloj en ms (inyectable para tests).
 * @param {Function} [opts.rnd] Generador aleatorio [0,1) para mazos/apodos.
 * @param {object} [opts.config] Ajustes sobre PVP_DEFAULTS.
 */
export function createPvpEngine({ corpus, now = () => Date.now(), rnd = Math.random, config = {} } = {}) {
  const cfg = { ...PVP_DEFAULTS, ...config, scoring: { ...PVP_DEFAULTS.scoring, ...(config.scoring ?? {}) } };
  const rooms = new Map();       // roomId -> sala
  const inviteIndex = new Map(); // hash(inviteToken) hex -> roomId
  const idempotency = new Map(); // clientKey -> respuesta ya entregada (reintentos sin duplicar)
  const pendingResults = [];     // resultados terminados esperando persistencia
  const counters = {
    invitesCreated: 0, invitesAccepted: 0, invitesExpired: 0,
    battlesStarted: 0, battlesCompleted: 0, rematches: 0,
    totalAnswered: 0, totalHits: 0,
    // Las dos modalidades se miden por separado (batalla ≠ carrera).
    byMode: {
      battle: { started: 0, completed: 0 },
      race: { started: 0, completed: 0 },
    },
  };

  function setState(room, next) {
    if (!TRANSITIONS[room.state].includes(next)) {
      throw err('transicion_invalida', 409, `No se puede pasar de ${room.state} a ${next}.`);
    }
    room.state = next;
    room.stateChangedAt = now();
  }

  /** Cierra la batalla y construye el resultado oficial (única fuente). */
  function finishBattle(room, reason, forcedWinner = undefined, winnerReason = undefined) {
    const t = now();
    const host = playerSummary(room.host, room.mode);
    const guest = playerSummary(room.guest, room.mode);
    let winner = forcedWinner;
    if (winner === undefined) {
      winner = host.score === guest.score ? 'draw' : host.score > guest.score ? 'host' : 'guest';
    }
    room.results = {
      mode: room.mode, // 'battle' | 'race' (la persistencia lo guarda)
      reason, // 'time' | 'deck' | 'abandoned' | 'left' | 'suddendeath'
      // Cómo se decidió: 'score' (puntaje), 'suddendeath' (desempate),
      // 'abandonment' (el rival se fue). El cliente lo pinta con orgullo.
      winnerReason: winnerReason ?? (reason === 'abandoned' || reason === 'left' ? 'abandonment' : 'score'),
      winner, // 'host' | 'guest' | 'draw' | null (ambos abandonaron)
      finishedAt: t,
      durationMs: room.startsAt ? Math.max(0, Math.min(t, room.endsAt ?? t) - room.startsAt) : 0,
      rematchCount: room.rematchCount,
      host, guest,
    };
    setState(room, reason === 'abandoned' || reason === 'left' ? 'abandoned' : 'finished');
    if (room.state === 'finished') {
      counters.battlesCompleted++;
      counters.byMode[room.mode].completed++;
    }
    pendingResults.push({ roomId: room.id, ...room.results });
    return room.results;
  }

  /**
   * Avanza la sala según el reloj. Se llama al principio de cada operación:
   * caducidad, fin de cuenta atrás, fin de batalla y abandono se detectan
   * aquí, en el servidor, nunca confiando en el navegador.
   */
  function tick(room) {
    const t = now();
    if (room.state === 'waiting' && t >= room.inviteExpiresAt) {
      setState(room, 'expired');
      counters.invitesExpired++;
    } else if (room.state === 'ready' && t - Math.max(room.host.lastSeen, room.guest.lastSeen) > cfg.lobbyIdleMs) {
      setState(room, 'abandoned');
    } else if (room.state === 'countdown' && t >= room.startsAt) {
      setState(room, 'playing');
      // La primera pregunta "aparece" para ambos en startsAt: rapidez justa
      // aunque un teléfono tarde unos ms más en pintar la pantalla.
      room.host.questionShownAt = room.startsAt;
      room.guest.questionShownAt = room.startsAt;
    }
    if (room.state === 'playing') {
      const hostStale = t - room.host.lastSeen > cfg.abandonMs;
      const guestStale = t - room.guest.lastSeen > cfg.abandonMs;
      if (t >= room.endsAt) {
        // Empate exacto con la partida viva → muerte súbita; si no, cierre.
        if (!trySuddenDeath(room)) finishBattle(room, 'time');
      }
      else if (hostStale && guestStale) finishBattle(room, 'abandoned', null);
      else if (hostStale) finishBattle(room, 'abandoned', 'guest');
      else if (guestStale) finishBattle(room, 'abandoned', 'host');
    }
    if (room.state === 'suddendeath') {
      const hostStale = t - room.host.lastSeen > cfg.abandonMs;
      const guestStale = t - room.guest.lastSeen > cfg.abandonMs;
      if (t >= room.sdEndsAt) finishSuddenDeath(room);
      else if (hostStale && guestStale) finishBattle(room, 'abandoned', null);
      else if (hostStale) finishBattle(room, 'abandoned', 'guest');
      else if (guestStale) finishBattle(room, 'abandoned', 'host');
    }
    return room;
  }

  /**
   * ¿Merece esta sala muerte súbita? Solo si el tiempo reglamentario acaba
   * en empate EXACTO, alguien respondió en los últimos segundos (partida
   * viva) y queda una pregunta común en el mazo. Si entra, ambos reciben
   * LA MISMA pregunta: la del índice mayor; quien iba detrás salta a ese
   * índice (sus respuestas anteriores no cambian: solo se iguala el examen
   * final). Devuelve true si la sala pasó a 'suddendeath'.
   */
  function trySuddenDeath(room) {
    if (room.host.score !== room.guest.score) return false;
    const last = Math.max(room.host.lastAnswerAt ?? -Infinity, room.guest.lastAnswerAt ?? -Infinity);
    if (last < room.endsAt - cfg.suddenDeathLiveWindowMs) return false; // partida dormida: empate y ya
    const idx = Math.max(room.host.qIndex, room.guest.qIndex);
    if (idx >= room.deck.length) return false; // sin pregunta común: empate y ya
    const t = now();
    room.sdQIndex = idx;
    room.sdEndsAt = t + cfg.suddenDeathMs;
    room.regulationEndsAt = room.endsAt;
    room.endsAt = room.sdEndsAt; // el reloj del cliente muestra los 15 s
    for (const p of [room.host, room.guest]) {
      p.qIndex = idx;
      p.questionShownAt = t;
      p.sdLockedUntil = 0;
    }
    setState(room, 'suddendeath');
    return true;
  }

  /** Nadie acertó en la muerte súbita: gana la mayor precisión (o empate). */
  function finishSuddenDeath(room) {
    const acc = (p) => (p.answered ? p.hits / p.answered : 0);
    const winner = acc(room.host) === acc(room.guest) ? 'draw'
      : acc(room.host) > acc(room.guest) ? 'host' : 'guest';
    finishBattle(room, 'suddendeath', winner, 'suddendeath');
  }

  /** Borra salas viejas y claves de idempotencia caducadas. */
  function sweep() {
    const t = now();
    for (const [id, room] of rooms) {
      const terminal = ['expired', 'cancelled', 'abandoned', 'finished'].includes(room.state);
      if (terminal && t - room.stateChangedAt > cfg.roomKeepMs) {
        rooms.delete(id);
        inviteIndex.delete(room.inviteHashHex);
      }
    }
    for (const [key, entry] of idempotency) if (t > entry.expiresAt) idempotency.delete(key);
  }

  /** Localiza una sala por token de invitación (sin revelar si existe). */
  function roomByInvite(inviteToken) {
    if (typeof inviteToken !== 'string' || inviteToken.length < 20) return null;
    const roomId = inviteIndex.get(hashToken(inviteToken).toString('hex'));
    const room = roomId ? rooms.get(roomId) : null;
    return room ? tick(room) : null;
  }

  /** Autentica a un jugador dentro de su sala. Devuelve {room, me, rival}. */
  function auth(roomId, playerToken) {
    const room = rooms.get(roomId);
    if (!room) throw err('sala_no_encontrada', 404, 'Esta sala ya no existe. Crea un desafío nuevo.');
    tick(room);
    const me = tokenMatches(playerToken, room.host.tokenHash) ? room.host
      : room.guest && tokenMatches(playerToken, room.guest.tokenHash) ? room.guest
      : null;
    if (!me) throw err('no_autorizado', 401, 'Tu sesión de jugador no es válida para esta sala.');
    const rival = me.role === 'host' ? room.guest : room.host;
    return { room, me, rival };
  }

  // --- Operaciones públicas -------------------------------------------------

  /**
   * El anfitrión crea una sala y recibe el token de invitación para compartir.
   * `clientKey` (opcional) hace la operación idempotente: si el teléfono
   * reintenta porque Render tardó en despertar, recibe LA MISMA sala.
   */
  function createRoom(rawName, { clientKey, mode = 'battle' } = {}) {
    if (!PVP_MODES.includes(mode)) {
      throw err('modo_invalido', 400, 'Modalidad no válida: elige Duelo Relámpago o Carrera Time Rush.');
    }
    sweep();
    if (clientKey && idempotency.has(`create:${clientKey}`)) {
      return { ...idempotency.get(`create:${clientKey}`).value, deduplicated: true };
    }
    const active = [...rooms.values()].filter((r) => !['expired', 'cancelled', 'abandoned'].includes(r.state)).length;
    if (active >= cfg.maxRooms) throw err('servidor_lleno', 429, 'Hay demasiadas batallas ahora mismo. Inténtalo en un minuto.');

    const t = now();
    const playerToken = newToken();
    const inviteToken = newToken();
    const room = {
      id: newId(),
      mode, // 'battle' | 'race': la revancha lo conserva tal cual
      durationMs: mode === 'race' ? cfg.raceMs : cfg.battleMs,
      state: 'waiting',
      createdAt: t,
      stateChangedAt: t,
      inviteHashHex: hashToken(inviteToken).toString('hex'),
      inviteExpiresAt: t + cfg.inviteTtlMs,
      inviteUsed: false,
      host: newPlayer('host', sanitizeName(rawName, rnd), playerToken, t),
      guest: null,
      deck: buildDeck(corpus, { deckSize: cfg.deckSize, rnd }),
      startsAt: null, endsAt: null,
      sdQIndex: null, sdEndsAt: null, regulationEndsAt: null, // muerte súbita
      rematchCount: 0,
      results: null,
    };
    rooms.set(room.id, room);
    inviteIndex.set(room.inviteHashHex, room.id);
    counters.invitesCreated++;

    const value = { roomId: room.id, playerToken, inviteToken, expiresAt: room.inviteExpiresAt, role: 'host', mode: room.mode };
    if (clientKey) idempotency.set(`create:${clientKey}`, { value, expiresAt: room.inviteExpiresAt });
    return value;
  }

  /** Vista previa pública de una invitación (para la pantalla "¡Te han retado!"). */
  function invitePreview(inviteToken) {
    const room = roomByInvite(inviteToken);
    if (!room || ['expired', 'cancelled', 'finished', 'abandoned'].includes(room.state)) {
      throw err('desafio_terminado', 410, EXPIRED_MESSAGE);
    }
    if (room.state !== 'waiting') throw err('sala_llena', 409, 'Esta sala ya tiene dos jugadores.');
    return { hostName: room.host.name, hostAvatar: room.host.avatar, state: room.state, mode: room.mode, expiresAt: room.inviteExpiresAt, serverNow: now() };
  }

  /**
   * El invitado acepta el desafío SIN registrarse: recibe identidad temporal.
   * Un tercero, una invitación caducada o una ya usada son rechazados aquí.
   */
  function joinRoom(inviteToken, rawName, { clientKey } = {}) {
    if (clientKey && idempotency.has(`join:${clientKey}`)) {
      return { ...idempotency.get(`join:${clientKey}`).value, deduplicated: true };
    }
    const room = roomByInvite(inviteToken);
    if (!room || ['expired', 'cancelled', 'finished', 'abandoned'].includes(room.state)) {
      throw err('desafio_terminado', 410, EXPIRED_MESSAGE);
    }
    if (room.state !== 'waiting' || room.guest) {
      throw err('sala_llena', 409, 'Esta sala ya tiene dos jugadores.');
    }
    const playerToken = newToken();
    room.guest = newPlayer('guest', sanitizeName(rawName, rnd), playerToken, now());
    room.inviteUsed = true; // la invitación queda vinculada a estos dos y a nadie más
    setState(room, 'ready');
    counters.invitesAccepted++;

    const value = { roomId: room.id, playerToken, role: 'guest', hostName: room.host.name, mode: room.mode };
    if (clientKey) idempotency.set(`join:${clientKey}`, { value, expiresAt: now() + cfg.inviteTtlMs });
    return value;
  }

  /** Marca "estoy listo". Cuando ambos lo están, arranca la cuenta atrás. */
  function setReady(roomId, playerToken) {
    const { room, me, rival } = auth(roomId, playerToken);
    me.lastSeen = now();
    if (room.state !== 'ready') throw err('estado_invalido', 409, 'La sala no está esperando jugadores listos.');
    me.ready = true;
    if (rival?.ready) {
      room.startsAt = now() + cfg.countdownMs;
      room.endsAt = room.startsAt + room.durationMs;
      room.results = null;
      setState(room, 'countdown');
      counters.battlesStarted++;
      counters.byMode[room.mode].started++;
    }
    return stateFor(roomId, playerToken);
  }

  /**
   * Puntuación de UNA respuesta en modo carrera (espejo de session.mjs).
   * Muta el estado de carrera del jugador (fuego, energía, jefe) y devuelve
   * los puntos y las banderas que el cliente pinta (perfecto, supernova…).
   * El orden replica session.mjs: primero los puntos con el fuego ACTUAL,
   * después sube el fuego si la racha llega a NEED[fire].
   */
  function scoreRaceAnswer(me, q, correct, elapsedMs) {
    const out = { points: 0, perfect: false, supernova: false, bossDefeated: false, fireUp: false };
    if (!correct) {
      me.combo = 0; // la racha se rompe…
      if (me.fire > 0) me.fire--; // …y el fuego baja un nivel (sin escudo en v1)
      return out;
    }
    out.points = Math.round(100 * RACE_MULT[me.fire]);
    if (q.mode !== 2 && elapsedMs < RACE_PERFECT_MS) { out.points += 25; out.perfect = true; }
    me.energy++;
    if (me.energy >= RACE_ENERGY_MAX) { me.energy = 0; out.points += RACE_SUPERNOVA; out.supernova = true; }
    if (me.bossHp > 0) {
      me.bossHp = Math.max(0, me.bossHp - RACE_BOSS_DAMAGE);
      if (me.bossHp === 0) { out.points += RACE_BOSS_BONUS; out.bossDefeated = true; }
    }
    me.combo++;
    me.bestCombo = Math.max(me.bestCombo, me.combo);
    if (me.combo >= RACE_NEED[me.fire] && me.fire < RACE_MULT.length - 1) {
      me.fire++;
      me.bestFire = Math.max(me.bestFire, me.fire);
      me.combo = 0;
      out.fireUp = true;
    }
    return out;
  }

  /**
   * Responde la pregunta actual. Validación autoritativa completa:
   * estado jugando, índice exacto (ni saltar ni repetir), opción válida y
   * dentro del tiempo del servidor. El cliente jamás envía puntos.
   */
  function answer(roomId, playerToken, qIndex, optionIndex) {
    const { room, me } = auth(roomId, playerToken);
    const t = now();
    me.lastSeen = t;
    const inSuddenDeath = room.state === 'suddendeath';
    if (room.state !== 'playing' && !inSuddenDeath) throw err('no_jugando', 409, 'La batalla no está en curso.');
    if (!Number.isInteger(qIndex) || qIndex !== me.qIndex) {
      throw err('pregunta_invalida', 409, 'Esa no es tu pregunta actual.');
    }
    if (inSuddenDeath && t < me.sdLockedUntil) {
      // Falló la pregunta del desempate: 3 s mirando cómo el rival puede ganar.
      throw err('bloqueado_muerte_subita', 409,
        `¡Bloqueado! Tu fallo te deja ${Math.ceil((me.sdLockedUntil - t) / 1000)} s fuera de la muerte súbita.`);
    }
    const q = room.deck[qIndex];
    if (!q) throw err('sin_preguntas', 409, 'Ya terminaste todas las preguntas. Espera el resultado.');
    if (!Number.isInteger(optionIndex) || optionIndex < 0 || optionIndex >= q.options.length) {
      throw err('opcion_invalida', 400, 'Elige una de las opciones.');
    }

    const elapsedMs = Math.max(0, t - (me.questionShownAt ?? room.startsAt));
    const correct = optionIndex === q.correctIndex;
    me.lastAnswerAt = t; // marca de «partida viva» para la muerte súbita
    const s = cfg.scoring;
    let points = 0;
    let comboBonus = 0;
    let race = null; // banderas de carrera (perfecto, supernova, jefe…)
    if (room.mode === 'race') {
      // Carrera: reglas de Time Rush (session.mjs), sin azar. Ver scoreRaceAnswer.
      if (correct) me.hits++;
      else me.mistakes.push({ en: q.en, es: q.es, chosen: q.options[optionIndex], correctText: q.options[q.correctIndex] });
      race = scoreRaceAnswer(me, q, correct, elapsedMs);
      points = race.points;
    } else if (correct) {
      me.combo++;
      me.bestCombo = Math.max(me.bestCombo, me.combo);
      me.hits++;
      const speedBonus = Math.round(s.speedBonusMax * Math.max(0, 1 - elapsedMs / s.speedWindowMs));
      if (me.combo % s.comboEvery === 0) comboBonus = s.comboBonus;
      points = s.correct + speedBonus + comboBonus;
    } else {
      me.combo = 0; // fallar solo reinicia el combo: nunca resta puntos
      me.mistakes.push({ en: q.en, es: q.es, chosen: q.options[optionIndex], correctText: q.options[q.correctIndex] });
    }
    me.score += points;
    me.answered++;
    // Carrera: el jefe aparece DESPUÉS de la respuesta nº 12 (como en
    // session.mjs: esa respuesta aún no le hace daño; la siguiente sí).
    if (room.mode === 'race' && !me.bossSpawned && me.answered >= RACE_BOSS_AT) {
      me.bossSpawned = true;
      me.bossHp = RACE_BOSS_HP;
    }
    me.responseMsTotal += elapsedMs;
    me.practiced.push({ en: q.en, es: q.es, correct });
    me.qIndex++;
    me.questionShownAt = t;
    counters.totalAnswered++;
    if (correct) counters.totalHits++;

    // Muerte súbita (tras registrar la respuesta en las estadísticas):
    // acertar gana AL INSTANTE; fallar no avanza (la misma pregunta del
    // desempate te espera) pero bloquea 3 s.
    if (inSuddenDeath) {
      if (correct) {
        finishBattle(room, 'suddendeath', me.role, 'suddendeath');
      } else {
        me.qIndex--; // deshace el avance general: misma pregunta
        me.sdLockedUntil = t + cfg.suddenDeathLockMs;
        me.questionShownAt = me.sdLockedUntil; // la rapidez se mide desde el desbloqueo
      }
    }

    // Si ambos agotaron el mazo, no hace falta esperar a que acabe el reloj.
    if (room.state === 'playing' && room.host.qIndex >= room.deck.length && room.guest.qIndex >= room.deck.length) {
      finishBattle(room, 'deck');
    }

    return {
      ok: correct,
      correctIndex: q.correctIndex,
      points, comboBonus,
      score: me.score, combo: me.combo, hits: me.hits,
      // Solo carrera: fuego/energía/jefe para el HUD y el feedback.
      ...(race ? {
        fire: me.fire, energy: me.energy, bossHp: me.bossHp,
        perfect: race.perfect, supernova: race.supernova,
        bossDefeated: race.bossDefeated, fireUp: race.fireUp,
      } : {}),
      nextQuestion: room.state === 'playing' || room.state === 'suddendeath'
        ? publicQuestion(room.deck, me.qIndex) : null,
      // Muerte súbita: cuánto te queda de bloqueo (el cliente lo pinta).
      ...(inSuddenDeath ? {
        suddenDeath: {
          endsAt: room.sdEndsAt,
          lockedMs: correct ? 0 : Math.max(0, me.sdLockedUntil - t),
          winner: room.state === 'finished' ? room.results?.winner ?? null : null,
        },
      } : {}),
      state: room.state,
      serverNow: t,
    };
  }

  /** Voto de revancha. Solo con el voto de AMBOS nace la nueva partida. */
  function voteRematch(roomId, playerToken) {
    const { room, me, rival } = auth(roomId, playerToken);
    me.lastSeen = now();
    if (room.state !== 'finished') throw err('estado_invalido', 409, 'La revancha solo existe tras terminar la batalla.');
    if (!rival || rival.left) throw err('rival_fuera', 409, 'Tu rival ya salió de la sala.');
    me.rematchVote = true;
    if (rival.rematchVote) {
      resetPlayer(room.host);
      resetPlayer(room.guest);
      room.deck = buildDeck(corpus, { deckSize: cfg.deckSize, rnd });
      room.startsAt = null;
      room.endsAt = null;
      room.sdQIndex = null;
      room.sdEndsAt = null;
      room.regulationEndsAt = null;
      room.results = null;
      room.rematchCount++;
      setState(room, 'ready'); // la invitación sigue cerrada a terceros
      counters.rematches++;
    }
    return stateFor(roomId, playerToken);
  }

  /**
   * Salir: en el lobby cancela la sala; en plena batalla es abandono y el
   * rival gana (conservando su puntuación). Tras terminar, solo marca salida.
   */
  function leave(roomId, playerToken) {
    const { room, me, rival } = auth(roomId, playerToken);
    me.lastSeen = now();
    me.left = true;
    if (room.state === 'waiting' || room.state === 'ready') {
      setState(room, 'cancelled');
    } else if (room.state === 'countdown' || room.state === 'playing' || room.state === 'suddendeath') {
      finishBattle(room, 'left', rival.role);
    }
    return { ok: true, state: room.state };
  }

  /**
   * Estado completo de la sala desde los ojos de un jugador. Es lo que el
   * cliente pide cada ~600 ms; también actualiza su "última señal".
   * OJO: tick() corre ANTES de actualizar lastSeen, para que quien vuelve
   * tras 45 s de silencio encuentre la batalla ya cerrada por abandono.
   */
  function stateFor(roomId, playerToken) {
    const { room, me, rival } = auth(roomId, playerToken);
    const t = now();
    me.lastSeen = t;
    return {
      roomId: room.id,
      mode: room.mode,
      state: room.state,
      serverNow: t,
      inviteExpiresAt: room.inviteExpiresAt,
      startsAt: room.startsAt,
      endsAt: room.endsAt,
      battleMs: room.durationMs, // 60 s batalla · 45 s carrera
      rematchCount: room.rematchCount,
      you: publicPlayer(me, t),
      rival: publicPlayer(rival, t),
      question: room.state === 'playing' || room.state === 'suddendeath'
        ? publicQuestion(room.deck, me.qIndex) : null,
      // Muerte súbita en curso: fin, pregunta común y bloqueos de cada uno.
      suddenDeath: room.state === 'suddendeath' ? {
        endsAt: room.sdEndsAt,
        qIndex: room.sdQIndex,
        myLockedMs: Math.max(0, (me.sdLockedUntil ?? 0) - t),
        rivalLocked: !!rival && (rival.sdLockedUntil ?? 0) > t,
      } : null,
      results: ['finished', 'abandoned'].includes(room.state) ? room.results : null,
    };
  }

  /** Resultados terminados aún no persistidos (http.mjs los guarda best-effort). */
  function drainResults() {
    return pendingResults.splice(0, pendingResults.length);
  }

  return {
    createRoom, invitePreview, joinRoom, setReady, answer, voteRematch,
    leave, stateFor, drainResults, sweep,
    metrics: () => ({
      ...counters,
      byMode: { battle: { ...counters.byMode.battle }, race: { ...counters.byMode.race } },
      activeRooms: rooms.size,
    }),
    config: cfg,
  };
}
