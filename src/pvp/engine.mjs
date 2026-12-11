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
// MODO PRÁCTICA CONTRA IA (2026-12-10): createPracticeRoom crea la sala
// con el segundo jugador siendo un BOT programado por KELO (bot.mjs):
// sin invitación, ya listo, nunca abandona y su revancha la decide el
// humano. No es un modelo de lenguaje ni una API externa: es un rival
// virtual con perfiles de precisión/velocidad programados, $0. Juega por
// las MISMAS operaciones públicas del motor (answer/usePower/react).
//
// PAQUETE «DIVERSIÓN» (2026-12-10): sobre la batalla y la carrera se
// monta la capa de juego de verdad — poderes que se ganan SOLO sabiendo
// (usePower), eventos sorpresa simétricos por índice de mazo (calendario
// determinista por semilla de sala), JEFE FINAL compartido en los últimos
// 15 s, doble o nada opcional (gamble) y reacciones rápidas (react).
// Todo lo que afecta a puntos lo sigue validando ESTE motor; la muerte
// súbita se juega a cara descubierta (sin eventos ni poderes). El detalle
// y el catálogo de las 80 mejoras: docs-fun-section.md.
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
// Combat Interaction Engine (fase 2): motor puro de golpes por acierto.
// La sala 'combat' lo usa como árbitro; battle/race no lo tocan.
// Contenido: combat-content.json generado por scripts/build-combat-content.mjs
// desde las 721 palabras + corpus + capa curada (fuente única, ver script).
import {
  createCombatBattle, applyCombatAction, combatViewFor, combatSummary,
  combatBotAction, COMBAT_DEFAULTS,
} from './combat-engine.mjs';
import COMBAT_CONTENT from './combat-content.json' with { type: 'json' };

/** Configuración por defecto. Todo es ajustable sin tocar la lógica. */
export const PVP_DEFAULTS = Object.freeze({
  inviteTtlMs: 15 * 60 * 1000, // la invitación caduca a los 15 min sin usar
  countdownMs: 3500,           // 3… 2… 1… ¡TIME RUSH! (con margen de red)
  battleMs: 60 * 1000,         // Duelo Relámpago: 60 segundos
  raceMs: 45 * 1000,           // carrera: la duración normal de Time Rush
  combatMs: 75 * 1000,         // combate: 75 s de golpes por acierto (KO o vida)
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
  // Paquete «DIVERSIÓN» (2026-12-10): poderes ganados sabiendo, eventos
  // sorpresa SIMÉTRICOS y jefe final compartido. Todo lo valida el motor:
  // el cliente solo pide («quiero usar…», «doble o nada») y pinta.
  fun: Object.freeze({
    perfectMs: 1400,          // acierto «perfecto» (como session.mjs, modo ≠ escucha)
    powerBankMax: 2,          // poderes guardados a la vez, ni uno más
    gamblePenalty: 50,        // doble o nada: el fallo resta 50 (con suelo en 0)
    berserkerStateMs: 6000,   // 🩸 botón Modo Berserker (práctica): 6 s ×2/×2
    berserkerStateCooldownMs: 20000, // cooldown tras expirar (práctica)
    lightningWindowMs: 2000,  // ronda relámpago: acierto en <2 s vale ×2
    bossHp: 600,              // vida del JEFE FINAL compartido
    bossWindowMs: 15 * 1000,  // entra en los últimos 15 s de la partida
    bossBonus: 150,           // +150 al cierre para quien más daño le hizo
    clashBonus: 150,          // CHOQUE DE PODERES: +150 a quien gane la secuencia
    clashNeed: 3,             // aciertos dentro de la secuencia para ganarlo al instante
    reactionCooldownMs: 3000, // reacciones rápidas: una cada 3 s como mucho
    // Calendario de eventos por ÍNDICE de mazo (determinista por semilla).
    // La carrera arranca más tarde a propósito: sus primeras 17 preguntas
    // son el espejo exacto de session.mjs y no se contaminan; la batalla,
    // más larga, recibe su primer evento en la pregunta 10.
    battleEventsAt: Object.freeze([9, 19, 29]),
    raceEventsAt: Object.freeze([19, 29, 39]),
    // Orden de tipos para las pruebas (si es null, se baraja con la semilla).
    eventTypes: null,
  }),
});

/** Poderes que un jugador puede guardar y usar (jamás atacan al rival). */
export const POWER_IDS = Object.freeze(['escudo', 'doble', 'cincuenta', 'lupa', 'segunda', 'comodin']);

/** Eventos sorpresa del mazo: simétricos (mismo índice = mismo evento). */
export const EVENT_TYPES = Object.freeze(['oro', 'relampago', 'espejo', 'cadena', 'gigante', 'niebla', 'choque']);
/** Cuántas preguntas dura cada evento (los demás duran solo la suya). */
export const EVENT_SPANS = Object.freeze({ oro: 1, relampago: 3, espejo: 1, cadena: 5, gigante: 1, niebla: 1, choque: 3 });

/** Reacciones rápidas permitidas (sin texto libre: imposible insultar). */
export const REACTION_EMOJIS = Object.freeze(['😤', '🔥', '👏', '😅']);

/** RNG determinista (mulberry32): misma semilla → mismo calendario siempre. */
export function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Calendario de eventos de una sala: { [índice]: { type, span } }.
 * Determinista por semilla: la misma semilla produce el mismo calendario
 * en cualquier máquina, y como el evento depende del ÍNDICE del mazo, el
 * rival vive exactamente el mismo evento al llegar a esa pregunta.
 * `forcedTypes` (config de pruebas) fija el tipo de cada índice en orden.
 */
export function buildEventCalendar(seed, indices, deckSize, forcedTypes = null) {
  // CHOQUE DE PODERES (fundador, 2026-12-10): el PRIMER hueco de eventos
  // es siempre el choque (momento declarado, una vez por partida, lejos
  // del JEFE FINAL de los últimos 15 s y de la muerte súbita); el resto
  // se baraja por semilla sin repetir el choque. Con forcedTypes (pruebas)
  // manda la lista dada, como siempre.
  const types = forcedTypes ? [...forcedTypes]
    : ['choque', ...shuffled(EVENT_TYPES.filter((t) => t !== 'choque'), mulberry32(seed >>> 0))];
  const cal = {};
  (indices ?? []).forEach((idx, i) => {
    if (idx < 0 || idx >= deckSize) return;
    const type = types[i % types.length];
    cal[idx] = { type, span: EVENT_SPANS[type] ?? 1 };
  });
  return cal;
}

/** Evento activo en un índice del mazo (teniendo en cuenta la duración). */
export function eventAtIndex(calendar, qIndex) {
  for (const [start, ev] of Object.entries(calendar ?? {})) {
    const s = Number(start);
    if (qIndex >= s && qIndex < s + ev.span) return { type: ev.type, start: s, span: ev.span };
  }
  return null;
}

/** Modalidades de sala válidas. Cualquier otra se rechaza con 400. */
export const PVP_MODES = Object.freeze(['battle', 'race', 'combat', 'coliseo']);

/** ¿La sala se juega con el Combat Engine? 'combat' (igualdad) y 'coliseo'
 * (Blueprint RPG fase 1: mismo motor, con equipo/atributos activos y techo
 * de ventaja aplicado por el servidor RPG antes de llegar aquí). */
export const isCombatMode = (mode) => mode === 'combat' || mode === 'coliseo';

/** Capacidades del servidor: el cliente (Pages) las consulta antes de
 * ofrecer 'combat'; si Render aún no desplegó, cae al duelo clásico. */
export const PVP_CAPABILITIES = Object.freeze({
  modes: PVP_MODES, combat: COMBAT_DEFAULTS.version, practice: true, coliseo: true,
});

/**
 * Niveles del rival programado (modo práctica). Los PERFILES completos
 * (precisión, velocidad, personalidad) viven en bot.mjs; aquí solo se
 * valida el id, para que el motor no dependa del cerebro del bot.
 */
export const PVP_BOT_LEVELS = Object.freeze(['tito', 'vecina', 'leyenda']);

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
const AUTO_NAMES = ['Tigre', 'Águila', 'Lobo', 'Fénix', 'Cometa', 'Relámpago', 'Capitán', 'Estrella', 'Tornado', 'Zorro',
  // Apodos automáticos con gracia (paquete Diversión): quien entra sin
  // nombre no es «Invitado 42», es un personaje.
  'Valiente Sin Nombre', 'El Misterioso', 'La Misteriosa', 'Agente Secreto', 'Turista Perdido', 'El Valiente'];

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
  // Los apodos «con apellido» (Valiente Sin Nombre…) van tal cual, sin número.
  const base = AUTO_NAMES[Math.floor(rnd() * AUTO_NAMES.length)];
  return base.includes(' ') ? base : `${base} ${10 + Math.floor(rnd() * 90)}`;
}

/** Limpia un grito de guerra: texto corto y sin HTML (máx. 40 caracteres). */
export function sanitizeCry(raw) {
  return String(raw ?? '')
    .replace(/[<>&"'`]/g, '')
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 40);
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

function newPlayer(role, name, token, now, cry = '', extra = {}) {
  return {
    role, name, avatar: extra.avatar ?? avatarFor(name, role), cry,
    // Práctica contra IA: el rival puede ser un BOT programado por KELO
    // (isBot). Un bot nunca abandona y en la revancha «vota» solo: la
    // decide el humano. Su nivel viaja para pintar y persistir la partida.
    isBot: !!extra.isBot, botLevel: extra.botLevel ?? null,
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
    // Diversión: banco de poderes (máx 2), racha real de aciertos (en
    // carrera el combo se reinicia al subir el fuego; la racha, no),
    // perfectos, doble o nada, cadena de evento y reacciones rápidas.
    powers: [], powersUsed: {}, streak: 0, perfects: 0,
    shieldArmed: false, doubleArmed: false,
    gambleUsed: false, gambleQ: -1,
    berserkUntil: 0, berserkReadyAt: 0, // 🩸 estado Modo Berserker (práctica)
    lastMissQ: -1, retryQ: -1, eliminated: null,
    chainUntil: -1, chainCount: 0,
    reaction: null, lastReactionAt: 0, lastPower: null,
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
    powers: [], powersUsed: {}, streak: 0, perfects: 0,
    shieldArmed: false, doubleArmed: false,
    gambleUsed: false, gambleQ: -1, berserkUntil: 0, berserkReadyAt: 0,
    lastMissQ: -1, retryQ: -1, eliminated: null,
    chainUntil: -1, chainCount: 0,
    reaction: null, lastReactionAt: 0, lastPower: null,
  });
}

/** Datos de un jugador que el rival sí puede ver. */
function publicPlayer(p, now) {
  if (!p) return null;
  return {
    role: p.role, name: p.name, avatar: p.avatar, cry: p.cry,
    isBot: !!p.isBot, botLevel: p.botLevel ?? null,
    score: p.score, combo: p.combo, bestCombo: p.bestCombo,
    hits: p.hits, answered: p.answered, qIndex: p.qIndex,
    fire: p.fire, energy: p.energy,
    ready: p.ready, rematchVote: p.rematchVote, left: p.left,
    connected: now - p.lastSeen < 10000,
    // Diversión: el banco de poderes es público (presión sana: el rival
    // sabe lo que guardas), igual que tu último poder usado y tu última
    // reacción (el cliente la pinta ~2 s sobre tu avatar).
    powers: [...p.powers],
    shieldArmed: p.shieldArmed, doubleArmed: p.doubleArmed,
    gambleUsed: p.gambleUsed,
    berserkUntil: p.berserkUntil ?? 0, berserkReadyAt: p.berserkReadyAt ?? 0,
    lastPower: p.lastPower ? { ...p.lastPower } : null,
    reaction: p.reaction ? { ...p.reaction } : null,
  };
}

function playerSummary(p, mode = 'battle', bossDamage = 0) {
  return {
    role: p.role, name: p.name, avatar: p.avatar,
    isBot: !!p.isBot, botLevel: p.botLevel ?? null,
    score: p.score, hits: p.hits, answered: p.answered,
    accuracy: p.answered ? +(p.hits / p.answered).toFixed(4) : 0,
    avgResponseMs: p.answered ? Math.round(p.responseMsTotal / p.answered) : 0,
    bestCombo: p.bestCombo,
    // Diversión: perfectos, poderes usados y daño al JEFE FINAL, para que
    // los «premios de papel» de resultados salgan de datos reales.
    perfects: p.perfects,
    powersUsed: { ...p.powersUsed },
    bossDamage,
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
  const cfg = {
    ...PVP_DEFAULTS, ...config,
    scoring: { ...PVP_DEFAULTS.scoring, ...(config.scoring ?? {}) },
    fun: { ...PVP_DEFAULTS.fun, ...(config.fun ?? {}) },
  };
  const rooms = new Map();       // roomId -> sala
  const inviteIndex = new Map(); // hash(inviteToken) hex -> roomId
  const idempotency = new Map(); // clientKey -> respuesta ya entregada (reintentos sin duplicar)
  const pendingResults = [];     // resultados terminados esperando persistencia
  const counters = {
    invitesCreated: 0, invitesAccepted: 0, invitesExpired: 0,
    practiceCreated: 0, // salas de práctica contra la IA programada
    battlesStarted: 0, battlesCompleted: 0, rematches: 0,
    totalAnswered: 0, totalHits: 0,
    // Las dos modalidades se miden por separado (batalla ≠ carrera).
    byMode: {
      battle: { started: 0, completed: 0 },
      race: { started: 0, completed: 0 },
      combat: { started: 0, completed: 0 },
      coliseo: { started: 0, completed: 0 },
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
    // JEFE FINAL compartido: si cayó en tiempo reglamentario (cierre por
    // reloj o por mazo agotado), quien más daño le hizo suma el bonus
    // ANTES de decidir el ganador y de construir los resúmenes. En muerte
    // súbita o abandono no hay bonus: el jefe premia batallas completas.
    let bossInfo = null;
    if (room.boss) {
      const dmg = room.boss.damage;
      let bonusTo = null;
      if (room.boss.defeated && (reason === 'time' || reason === 'deck')) {
        if (dmg.host > dmg.guest) { room.host.score += cfg.fun.bossBonus; bonusTo = 'host'; }
        else if (dmg.guest > dmg.host) { room.guest.score += cfg.fun.bossBonus; bonusTo = 'guest'; }
        else if (dmg.host > 0) { room.host.score += cfg.fun.bossBonus; room.guest.score += cfg.fun.bossBonus; bonusTo = 'both'; }
      }
      room.boss.bonusTo = bonusTo;
      bossInfo = {
        defeated: room.boss.defeated, maxHp: room.boss.maxHp,
        damage: { ...dmg }, bonusTo, bonus: cfg.fun.bossBonus,
      };
    }
    // CHOQUE DE PODERES: si la partida cierra con la secuencia a medias
    // (reloj o mazo), el frente decide y se paga antes de los resúmenes.
    // En abandono o muerte súbita no hay premio: como el JEFE FINAL.
    let clashInfo = null;
    if (room.clash) {
      if (!room.clash.done && (reason === 'time' || reason === 'deck')) closeClash(room);
      const c = room.clash;
      clashInfo = {
        start: c.start, hits: { ...c.hits }, answered: { ...c.answered },
        front: c.front, winner: c.winner, bonusTo: c.bonusTo, bonus: cfg.fun.clashBonus,
      };
    }
    const host = playerSummary(room.host, room.mode, room.boss?.damage.host ?? 0);
    const guest = playerSummary(room.guest, room.mode, room.boss?.damage.guest ?? 0);
    let winner = forcedWinner;
    if (winner === undefined) {
      winner = host.score === guest.score ? 'draw' : host.score > guest.score ? 'host' : 'guest';
    }
    room.results = {
      mode: room.mode, // 'battle' | 'race' (la persistencia lo guarda)
      // Práctica contra IA: la partida se marca para que el cliente la
      // distinga (no alimenta series contra humanos) y sepa el nivel.
      practice: !!room.practice, botLevel: room.botLevel ?? null,
      reason, // 'time' | 'deck' | 'abandoned' | 'left' | 'suddendeath'
      // Cómo se decidió: 'score' (puntaje), 'suddendeath' (desempate),
      // 'abandonment' (el rival se fue). El cliente lo pinta con orgullo.
      winnerReason: winnerReason ?? (reason === 'abandoned' || reason === 'left' ? 'abandonment' : 'score'),
      winner, // 'host' | 'guest' | 'draw' | null (ambos abandonaron)
      boss: bossInfo, // null si el JEFE FINAL nunca entró en escena
      // Combate: resumen de vida/daño/dominio por mecánica (o null).
      combat: room.combat ? combatSummary(room.combat) : null,
      rpg: room.mode === 'coliseo' ? room.rpgMods : null,
      clash: clashInfo, // null si el CHOQUE nunca arrancó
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
    } else if (room.state === 'ready' && t - Math.max(...[room.host, room.guest].filter((p) => p && !p.isBot).map((p) => p.lastSeen)) > cfg.lobbyIdleMs) {
      // El lobby se cierra por inactividad de los HUMANOS: un bot no
      // «desconecta» nunca, así que su lastSeen no cuenta aquí.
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
      // Un bot NUNCA abandona: aunque su conductor deje de sondear, la
      // sala solo cae si el HUMANO se va (él es quien está probando).
      const guestStale = !room.guest.isBot && t - room.guest.lastSeen > cfg.abandonMs;
      if (t >= room.endsAt) {
        if (isCombatMode(room.mode) && room.combat) {
          // Combate sin KO: decide la vida que queda (empate si igual).
          const h = room.combat.players.host.hp;
          const g = room.combat.players.guest.hp;
          finishBattle(room, 'time', h === g ? 'draw' : h > g ? 'host' : 'guest', 'hp');
        }
        // Empate exacto con la partida viva → muerte súbita; si no, cierre.
        else if (!trySuddenDeath(room)) finishBattle(room, 'time');
      }
      else if (hostStale && guestStale) finishBattle(room, 'abandoned', null);
      else if (hostStale) finishBattle(room, 'abandoned', 'guest');
      else if (guestStale) finishBattle(room, 'abandoned', 'host');
      // JEFE FINAL compartido: entra cuando quedan ≤15 s de reloj (y la
      // partida sigue viva tras los chequeos de arriba). Su HP lo bajan
      // AMBOS con sus aciertos; ver answer() y finishBattle().
      if (room.state === 'playing' && !isCombatMode(room.mode) && !room.boss && room.endsAt - t <= cfg.fun.bossWindowMs) {
        room.boss = {
          hp: cfg.fun.bossHp, maxHp: cfg.fun.bossHp,
          damage: { host: 0, guest: 0 }, defeated: false, bonusTo: null,
        };
        // El JEFE manda el escenario final: si el CHOQUE seguía abierto
        // (jugadores lentos), se cierra por el frente antes de solaparse.
        if (room.clash && !room.clash.done) closeClash(room);
      }
    }
    if (room.state === 'suddendeath') {
      const hostStale = t - room.host.lastSeen > cfg.abandonMs;
      const guestStale = !room.guest.isBot && t - room.guest.lastSeen > cfg.abandonMs;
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
    if (isCombatMode(room.mode)) return false; // el combate decide por KO/vida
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
  function createRoom(rawName, { clientKey, mode = 'battle', cry, rpgMods } = {}) {
    if (!PVP_MODES.includes(mode)) {
      throw err('modo_invalido', 400, 'Modalidad no válida: elige Duelo Relámpago, Carrera Time Rush o Combate.');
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
    // Semilla de la sala: de ella sale el calendario de eventos (mismo
    // calendario para cualquier cliente que pregunte: es por índice).
    const seed = Math.floor(rnd() * 2 ** 31);
    const deck = buildDeck(corpus, { deckSize: cfg.deckSize, rnd });
    const room = {
      id: newId(),
      mode, // 'battle' | 'race': la revancha lo conserva tal cual
      practice: false, botLevel: null, // sala normal: hay invitación y humano rival
      durationMs: mode === 'race' ? cfg.raceMs : isCombatMode(mode) ? cfg.combatMs : cfg.battleMs,
      // Coliseo: mods RPG por rol (ya capados por el servidor RPG). El del
      // invitado llega al unirse y la batalla se recrea antes de empezar.
      rpgMods: mode === 'coliseo' ? { host: rpgMods ?? null, guest: null } : null,
      // Combate: batalla sembrada (misma secuencia para ambos) o null.
      combat: isCombatMode(mode)
        ? createCombatBattle(COMBAT_CONTENT, { seed, config: { rpgMods: mode === 'coliseo' ? { host: rpgMods ?? null } : undefined } })
        : null,
      state: 'waiting',
      createdAt: t,
      stateChangedAt: t,
      inviteHashHex: hashToken(inviteToken).toString('hex'),
      inviteExpiresAt: t + cfg.inviteTtlMs,
      inviteUsed: false,
      host: newPlayer('host', sanitizeName(rawName, rnd), playerToken, t, sanitizeCry(cry)),
      guest: null,
      deck,
      seed,
      events: buildEventCalendar(seed,
        mode === 'race' ? cfg.fun.raceEventsAt : cfg.fun.battleEventsAt,
        deck.length, cfg.fun.eventTypes),
      boss: null, // JEFE FINAL compartido (nace en los últimos 15 s)
      clash: null, // CHOQUE DE PODERES (nace al entrar en su secuencia)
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

  /**
   * PRÁCTICA CONTRA LA IA PROGRAMADA: sala sin invitación ni token de
   * invitado. El humano es el anfitrión y el segundo jugador es el BOT
   * (perfil en bot.mjs), que entra YA listo: el humano solo pulsa «Listo»
   * y arranca la cuenta atrás. Todo lo demás (mazo, eventos, poderes,
   * jefe, muerte súbita) es la misma sala de siempre: el bot juega con
   * las mismas reglas, llamando a las mismas operaciones del motor.
   * Devuelve también el token del bot: SOLO lo usa el servidor (http.mjs)
   * para conducirlo; jamás sale hacia un navegador.
   */
  function createPracticeRoom(rawName, { mode = 'battle', botLevel = 'vecina', botName, botCry, botAvatar, cry, rpgMods } = {}) {
    if (!PVP_MODES.includes(mode)) {
      throw err('modo_invalido', 400, 'Modalidad no válida: elige Duelo Relámpago, Carrera Time Rush o Combate.');
    }
    if (!PVP_BOT_LEVELS.includes(botLevel)) {
      throw err('nivel_invalido', 400, 'Nivel de práctica no válido: elige Tito, la Vecina o KELO-BOT Leyenda.');
    }
    sweep();
    const active = [...rooms.values()].filter((r) => !['expired', 'cancelled', 'abandoned'].includes(r.state)).length;
    if (active >= cfg.maxRooms) throw err('servidor_lleno', 429, 'Hay demasiadas batallas ahora mismo. Inténtalo en un minuto.');

    const t = now();
    const playerToken = newToken();
    const botToken = newToken();
    const seed = Math.floor(rnd() * 2 ** 31);
    const deck = buildDeck(corpus, { deckSize: cfg.deckSize, rnd });
    const bot = newPlayer('guest', sanitizeName(botName || 'KELO-BOT', rnd), botToken, t, sanitizeCry(botCry),
      { isBot: true, botLevel, avatar: botAvatar });
    bot.ready = true; // el rival programado siempre está listo: «ya está aquí»
    const room = {
      id: newId(),
      mode,
      practice: true, botLevel,
      durationMs: mode === 'race' ? cfg.raceMs : isCombatMode(mode) ? cfg.combatMs : cfg.battleMs,
      // Coliseo contra IA: el bot trae equipo acorde a su nivel (declarado).
      rpgMods: mode === 'coliseo' ? {
        host: rpgMods ?? null,
        guest: {
          tito: { hpMult: 1.02, dmgMult: 1.0, defMult: 0.99, special: null, advantage: 0.03, score: 60 },
          vecina: { hpMult: 1.08, dmgMult: 1.05, defMult: 0.95, special: { type: 'escudo', value: 0.05 }, advantage: 0.23, score: 320 },
          leyenda: { hpMult: 1.14, dmgMult: 1.1, defMult: 0.9, special: { type: 'contraataque', value: 0.08 }, advantage: 0.42, score: 900 },
        }[botLevel],
      } : null,
      combat: isCombatMode(mode)
        ? createCombatBattle(COMBAT_CONTENT, {
          seed,
          config: { rpgMods: mode === 'coliseo' ? undefined : undefined },
        })
        : null,
      state: 'ready', // nace con los dos dentro: sin fase de espera
      createdAt: t,
      stateChangedAt: t,
      inviteHashHex: hashToken(newToken()).toString('hex'), // sin invitación real: nadie puede unirse
      inviteExpiresAt: t + cfg.inviteTtlMs,
      inviteUsed: true,
      host: newPlayer('host', sanitizeName(rawName, rnd), playerToken, t, sanitizeCry(cry)),
      guest: bot,
      deck,
      seed,
      events: buildEventCalendar(seed,
        mode === 'race' ? cfg.fun.raceEventsAt : cfg.fun.battleEventsAt,
        deck.length, cfg.fun.eventTypes),
      boss: null,
      clash: null,
      startsAt: null, endsAt: null,
      sdQIndex: null, sdEndsAt: null, regulationEndsAt: null,
      rematchCount: 0,
      results: null,
    };
    if (room.mode === 'coliseo') {
      room.combat = createCombatBattle(COMBAT_CONTENT, { seed, config: { rpgMods: room.rpgMods } });
    }
    rooms.set(room.id, room);
    counters.practiceCreated++;
    return { roomId: room.id, playerToken, botToken, role: 'host', mode: room.mode, practice: true, botLevel };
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
  function joinRoom(inviteToken, rawName, { clientKey, cry, rpgMods } = {}) {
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
    room.guest = newPlayer('guest', sanitizeName(rawName, rnd), playerToken, now(), sanitizeCry(cry));
    if (room.mode === 'coliseo') {
      // El equipo del invitado entra ahora: misma semilla, batalla recreada
      // en el lobby (nadie ha jugado aún) con ambos mods activos.
      room.rpgMods = { host: room.rpgMods?.host ?? null, guest: rpgMods ?? null };
      room.combat = createCombatBattle(COMBAT_CONTENT, { seed: room.seed, config: { rpgMods: room.rpgMods } });
    }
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

  /** Otorga un poder si el banco no está lleno (máx. configurado). */
  function grantPower(me, power, gained) {
    if (me.powers.length >= cfg.fun.powerBankMax) return;
    me.powers.push(power);
    gained.push(power);
  }

  /**
   * CHOQUE DE PODERES (fundador, 2026-12-10): los dos ataques chocan en el
   * centro y arranca una secuencia de TRES ejercicios (el primer hueco del
   * calendario de eventos: batalla idx 9, carrera idx 19 — en Carrera va
   * desde donde ya van los eventos, sin contaminar el espejo de
   * session.mjs). Cada acierto EMPUJA el frente hacia el rival (+1) y cada
   * fallo deja avanzar al enemigo (−1). Gana quien complete primero sus 3
   * aciertos de la secuencia; si nadie los completa, gana quien lleve el
   * frente más lejos cuando ambos terminan la secuencia (o al cerrar la
   * partida / entrar el JEFE FINAL, para que jamás se solapen). Premio
   * simétrico declarado: +150 al ganador, sin castigo extra al perdedor.
   * El servidor lleva la cuenta; el cliente solo pinta el frente.
   */
  function ensureClash(room, evt) {
    if (!evt || evt.type !== 'choque') return null;
    if (!room.clash) {
      room.clash = {
        start: evt.start, span: evt.span,
        hits: { host: 0, guest: 0 }, answered: { host: 0, guest: 0 },
        front: 0, // >0 empuja hacia el guest; <0 hacia el host
        winner: null, bonusTo: null, done: false,
      };
    }
    return room.clash;
  }

  /** Cierra el choque y paga el premio una sola vez (idempotente). */
  function closeClash(room) {
    const c = room.clash;
    if (!c || c.done) return c;
    c.done = true;
    if (!c.winner) {
      c.winner = c.front > 0 ? 'host' : c.front < 0 ? 'guest' : 'draw';
    }
    if (c.winner === 'host' || c.winner === 'guest') {
      room[c.winner].score += cfg.fun.clashBonus;
      c.bonusTo = c.winner;
    } else if (c.winner === 'draw' && (c.answered.host > 0 || c.answered.guest > 0)) {
      // Empate de frente con la secuencia jugada: premio para ambos,
      // como el JEFE FINAL cuando el daño empata. Nadie sale castigado.
      room.host.score += cfg.fun.clashBonus;
      room.guest.score += cfg.fun.clashBonus;
      c.bonusTo = 'both';
    }
    return c;
  }

  /** Vista del CHOQUE desde los ojos de un jugador (frente con su signo). */
  function clashView(room, me, rival) {
    const c = room.clash;
    if (!c) return null;
    const sign = me.role === 'host' ? 1 : -1;
    return {
      start: c.start, span: c.span, need: cfg.fun.clashNeed, bonus: cfg.fun.clashBonus,
      active: !c.done,
      myHits: c.hits[me.role], rivalHits: rival ? c.hits[rival.role] : 0,
      myAnswered: c.answered[me.role], rivalAnswered: rival ? c.answered[rival.role] : 0,
      front: c.front * sign, // >0: estás empujando hacia tu rival
      winner: !c.winner ? null
        : c.winner === 'draw' ? 'draw' : c.winner === me.role ? 'me' : 'rival',
      bonusTo: !c.bonusTo ? null
        : c.bonusTo === 'both' ? 'both' : c.bonusTo === me.role ? 'me' : 'rival',
    };
  }

  /** Vista del JEFE FINAL compartido desde los ojos de un jugador. */
  function bossView(room, me, rival) {
    if (!room.boss) return null;
    return {
      hp: room.boss.hp, maxHp: room.boss.maxHp, defeated: room.boss.defeated,
      myDamage: room.boss.damage[me.role],
      rivalDamage: rival ? room.boss.damage[rival.role] : 0,
    };
  }

  /**
   * Pregunta pública PARA UN JUGADOR: la base de siempre más la capa de
   * diversión que le toca a él (evento del índice, niebla/espejo y las
   * opciones eliminadas por SU 50/50). En muerte súbita va pelada.
   */
  function questionFor(room, me) {
    const base = publicQuestion(room.deck, me.qIndex);
    if (!base) return null;
    if (room.state === 'suddendeath') return base;
    const evt = eventAtIndex(room.events, me.qIndex);
    // El CHOQUE nace en cuanto el primer jugador entra en la secuencia:
    // así ambos clientes ven el frente vivo desde el estado del servidor.
    if (evt?.type === 'choque') ensureClash(room, evt);
    const eliminated = me.eliminated?.qIndex === me.qIndex ? me.eliminated.indices : null;
    if (!evt && !eliminated) return base;
    const out = { ...base };
    if (evt) {
      out.event = { type: evt.type, start: evt.start };
      if (evt.type === 'niebla') out.fog = true;     // sin texto: solo audio
      if (evt.type === 'espejo') out.mirror = true;  // elige la INCORRECTA
    }
    if (eliminated) out.eliminated = [...eliminated];
    return out;
  }

  /**
   * Responde la pregunta actual. Validación autoritativa completa:
   * estado jugando, índice exacto (ni saltar ni repetir), opción válida y
   * dentro del tiempo del servidor. El cliente jamás envía puntos.
   */
  function answer(roomId, playerToken, qIndex, optionIndex) {
    const { room, me, rival } = auth(roomId, playerToken);
    const t = now();
    me.lastSeen = t;
    const inSuddenDeath = room.state === 'suddendeath';
    if (isCombatMode(room.mode)) throw err('modo_combate', 409, 'En combate se golpea con acciones del tablero, no con opciones.');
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
    // --- Diversión: contexto de ESTA respuesta ---------------------------
    // La muerte súbita se juega a cara descubierta: sin eventos, sin
    // poderes, sin doble o nada. El reintento (SEGUNDA OPORTUNIDAD) vale
    // 50 planos y no toca combo, eventos ni poderes.
    const isRetry = !inSuddenDeath && me.retryQ === qIndex;
    const evt = inSuddenDeath ? null : eventAtIndex(room.events, qIndex);
    const mirror = evt?.type === 'espejo';
    // En ESPEJO la pregunta pide la opción INCORRECTA: «acertar» es evitar
    // la correcta. Fallar en espejo NO deja error para repasar (¡sabías la
    // respuesta!: solo leíste el giro al revés), por eso no va a mistakes.
    const correct = mirror ? optionIndex !== q.correctIndex : optionIndex === q.correctIndex;
    me.lastAnswerAt = t; // marca de «partida viva» para la muerte súbita
    const s = cfg.scoring;
    let points = 0;
    let comboBonus = 0;
    let race = null; // banderas de carrera (perfecto, supernova, jefe…)
    let perfect = false;
    // ESCUDO armado: el fallo no rompe la racha ni deja error. Se consume.
    let shieldSaved = false;
    if (!correct && !inSuddenDeath && !isRetry && me.shieldArmed) {
      me.shieldArmed = false;
      shieldSaved = true;
    }
    const mistake = { en: q.en, es: q.es, chosen: q.options[optionIndex], correctText: q.options[q.correctIndex] };

    if (isRetry) {
      if (correct) { points = 50; me.hits++; }
      me.retryQ = -1;
      me.lastMissQ = -1;
    } else if (shieldSaved) {
      // Ni puntos ni castigo: combo, fuego y racha quedan intactos.
    } else if (room.mode === 'race') {
      // Carrera: reglas de Time Rush (session.mjs), sin azar. Ver scoreRaceAnswer.
      if (correct) me.hits++;
      else if (!mirror) me.mistakes.push(mistake);
      race = scoreRaceAnswer(me, q, correct, elapsedMs);
      points = race.points;
      perfect = !!race.perfect;
    } else if (correct) {
      me.combo++;
      me.bestCombo = Math.max(me.bestCombo, me.combo);
      me.hits++;
      const speedBonus = Math.round(s.speedBonusMax * Math.max(0, 1 - elapsedMs / s.speedWindowMs));
      if (me.combo % s.comboEvery === 0) comboBonus = s.comboBonus;
      points = s.correct + speedBonus + comboBonus;
      perfect = q.mode !== 2 && elapsedMs < cfg.fun.perfectMs;
    } else {
      me.combo = 0; // fallar solo reinicia el combo: nunca resta puntos
      if (!mirror) me.mistakes.push(mistake);
    }

    // Racha real y perfectos (la moneda con la que se GANAN los poderes).
    if (!inSuddenDeath && !isRetry) {
      if (correct) {
        me.streak = room.mode === 'race' ? me.streak + 1 : me.combo;
        if (perfect) me.perfects++;
        me.lastMissQ = -1;
      } else {
        if (!shieldSaved) { me.streak = 0; me.lastMissQ = qIndex; }
      }
    }

    // Eventos sorpresa: multiplican/suman sobre los puntos ya calculados.
    if (evt?.type === 'cadena' && me.chainUntil < qIndex) {
      me.chainUntil = evt.start + evt.span - 1; // entra en la ventana: cadena a cero
      me.chainCount = 0;
    }
    if (correct && evt && !isRetry && !inSuddenDeath) {
      if (evt.type === 'oro') points *= 3;                    // 🪙 pregunta de oro
      else if (evt.type === 'niebla') points *= 2;            // 🌫️ solo audio
      else if (evt.type === 'gigante') points += 100;         // 🐘 frase completa
      else if (evt.type === 'relampago' && elapsedMs < cfg.fun.lightningWindowMs) points *= 2;
      else if (evt.type === 'cadena') { me.chainCount++; points += 10 * me.chainCount; } // ⛓️ +10, +20…
    }
    if (!correct && !shieldSaved && evt?.type === 'cadena') me.chainCount = 0;

    // 🩸 MODO BERSERKER en práctica (fundador 08:56): 6 s pegando ×2 y
    // recibiendo ×2. En puntos: tu acierto vale ×2 si estás en berserker
    // y el acierto del rival vale ×2 contra ti (recibes el doble). La IA
    // también lo activa sola cuando va por detrás o tú vas tocado.
    let berserkMult = 1;
    if (room.practice && !inSuddenDeath && !isRetry) {
      if (me.isBot && t >= (me.berserkReadyAt ?? 0) && t >= (me.berserkUntil ?? 0)
          && rival.score > me.score + 150) {
        me.berserkUntil = t + cfg.fun.berserkerStateMs;
        me.berserkReadyAt = me.berserkUntil + cfg.fun.berserkerStateCooldownMs;
      }
      berserkMult = (t < (me.berserkUntil ?? 0) ? 2 : 1)
        * (t < (rival.berserkUntil ?? 0) ? 2 : 1);
      if (correct && berserkMult > 1) points *= berserkMult;
    }

    // DOBLE O NADA (decisión del jugador, una vez): acierto ×2, fallo −50.
    const gambled = !inSuddenDeath && !isRetry && me.gambleQ === qIndex;
    if (gambled) me.gambleQ = -1;
    let gambleDelta = 0;
    if (gambled) {
      if (correct) points *= 2;
      else gambleDelta = -Math.min(cfg.fun.gamblePenalty, me.score); // nunca por debajo de 0
    }
    // Poder ×2 SIGUIENTE armado: se consume en el próximo acierto.
    let doubled = false;
    if (correct && !isRetry && !inSuddenDeath && me.doubleArmed) {
      me.doubleArmed = false;
      doubled = true;
      points *= 2;
    }

    // Poderes ganados SOLO por saber (banco máximo 2; si está lleno, el
    // nuevo se pierde: úsalos o piérdelos, esa es la gracia).
    const powersGained = [];
    if (correct && !isRetry && !inSuddenDeath) {
      if (me.streak === 3) grantPower(me, 'escudo', powersGained);
      if (me.streak === 4) grantPower(me, 'lupa', powersGained);
      if (me.streak === 5) grantPower(me, 'doble', powersGained);
      if (me.streak === 7) grantPower(me, 'segunda', powersGained);
      if (perfect && me.perfects > 0 && me.perfects % 3 === 0) grantPower(me, 'cincuenta', powersGained);
      if (q.mode === 2 && !me.powers.includes('comodin')) grantPower(me, 'comodin', powersGained);
    }

    me.score += points + gambleDelta;

    // CHOQUE DE PODERES: tu respuesta mueve el frente en el servidor.
    // Acierto empuja hacia el rival; fallo deja avanzar al enemigo; el
    // escudo armado también protege el frente (ni empuja ni retrocede).
    // El reintento de SEGUNDA OPORTUNIDAD no cuenta: la secuencia ya se
    // jugó con la respuesta original.
    let clashJustWon = false;
    if (evt?.type === 'choque' && !isRetry && !inSuddenDeath) {
      const c = ensureClash(room, evt);
      if (c && !c.done) {
        const sign = me.role === 'host' ? 1 : -1;
        c.answered[me.role]++;
        if (correct) { c.hits[me.role]++; c.front += sign; }
        else if (!shieldSaved) { c.front -= sign; }
        if (c.hits[me.role] >= cfg.fun.clashNeed) {
          c.winner = me.role; // completó primero la secuencia
          closeClash(room);
          clashJustWon = true;
        } else if (c.answered.host >= c.span && c.answered.guest >= c.span) {
          closeClash(room); // nadie completó: decide el frente
          clashJustWon = c.winner === me.role;
        }
      }
    }

    // JEFE FINAL compartido: cada acierto le baja HP igual a tus puntos.
    let sharedBossDefeated = false;
    if (correct && !inSuddenDeath && room.boss && !room.boss.defeated && points > 0) {
      room.boss.damage[me.role] += points;
      room.boss.hp = Math.max(0, room.boss.hp - points);
      if (room.boss.hp === 0) { room.boss.defeated = true; sharedBossDefeated = true; }
    }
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
      points: points + gambleDelta, // el doble o nada perdido resta de verdad
      comboBonus,
      score: me.score, combo: me.combo, hits: me.hits,
      // Solo carrera: fuego/energía/jefe para el HUD y el feedback.
      ...(race ? {
        fire: me.fire, energy: me.energy, bossHp: me.bossHp,
        perfect: race.perfect, supernova: race.supernova,
        bossDefeated: race.bossDefeated, fireUp: race.fireUp,
      } : {}),
      // Diversión: evento de esta pregunta, perfecto también en batalla,
      // escudo/doble/doble o nada, poderes (ganados y banco) y JEFE FINAL.
      event: evt?.type ?? null,
      perfect,
      shieldSaved, doubled,
      gambled, gambleWon: gambled ? correct : null, berserkMult,
      chainCount: evt?.type === 'cadena' ? me.chainCount : 0,
      powersGained, powers: [...me.powers],
      boss: bossView(room, me, rival), sharedBossDefeated,
      clash: clashView(room, me, rival), clashJustWon,
      nextQuestion: room.state === 'playing' || room.state === 'suddendeath'
        ? questionFor(room, me) : null,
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

  /**
   * Usa un poder del banco. El servidor valida todo: que lo tengas, que la
   * partida esté en curso (la muerte súbita va sin poderes) y que el poder
   * aplique a tu pregunta actual. El uso queda registrado y el rival lo ve
   * (publicPlayer.lastPower). Ningún poder ataca al rival: todos te ayudan
   * a TI a saber más o a arriesgar mejor.
   *   · escudo: se ARMA; tu próximo fallo no romperá racha ni dejará error.
   *   · doble: se arma; tu próximo acierto vale ×2.
   *   · cincuenta: elimina 2 opciones falsas de tu pregunta actual.
   *   · lupa: devuelve la primera letra de la respuesta correcta.
   *   · segunda: vuelves a la pregunta que acabas de fallar (50 pts planos).
   *   · comodin: en pregunta de escucha, revela el texto de la frase.
   */
  function usePower(roomId, playerToken, powerId) {
    const { room, me } = auth(roomId, playerToken);
    const t = now();
    me.lastSeen = t;
    if (isCombatMode(room.mode)) throw err('modo_combate', 409, 'En combate no hay poderes: cada acierto es el golpe.');
    if (room.state !== 'playing') throw err('no_jugando', 409, 'Los poderes solo se usan durante la partida.');
    if (!POWER_IDS.includes(powerId)) throw err('poder_invalido', 400, 'Ese poder no existe.');
    const bankIdx = me.powers.indexOf(powerId);
    if (bankIdx === -1) throw err('poder_no_disponible', 409, 'No tienes ese poder guardado. Gánalo con tu racha.');
    const q = room.deck[me.qIndex];
    const effect = {};
    // Precondiciones ANTES de consumir: un poder mal pedido no se gasta.
    if (powerId === 'doble' && me.doubleArmed) {
      throw err('poder_ya_activo', 409, 'Tu ×2 ya está armado: acierta y se gasta solo.');
    }
    if (powerId === 'escudo' && me.shieldArmed) {
      throw err('poder_ya_activo', 409, 'Tu escudo ya está armado para el próximo fallo.');
    }
    if (powerId === 'cincuenta') {
      if (!q) throw err('sin_preguntas', 409, 'Ya terminaste todas las preguntas.');
      if (me.eliminated?.qIndex === me.qIndex) throw err('poder_ya_activo', 409, 'Esta pregunta ya tiene su 50/50.');
      const wrong = q.options.map((_, i) => i).filter((i) => i !== q.correctIndex);
      effect.eliminated = shuffled(wrong, rnd).slice(0, 2).sort((a, b) => a - b);
    }
    if (powerId === 'lupa') {
      if (!q) throw err('sin_preguntas', 409, 'Ya terminaste todas las preguntas.');
      effect.hint = q.options[q.correctIndex].trim().charAt(0).toUpperCase();
    }
    if (powerId === 'comodin') {
      if (!q || !q.listen) throw err('poder_no_aplica', 409, 'El comodín solo sirve en preguntas de escucha.');
      effect.reveal = q.en; // la frase que solo se oía, ahora se lee
    }
    if (powerId === 'segunda') {
      if (me.lastMissQ < 0 || me.qIndex !== me.lastMissQ + 1 || me.retryQ !== -1) {
        throw err('poder_no_aplica', 409, 'La segunda oportunidad solo sirve justo después de fallar una pregunta.');
      }
    }
    // Consumir y aplicar.
    me.powers.splice(bankIdx, 1);
    me.powersUsed[powerId] = (me.powersUsed[powerId] ?? 0) + 1;
    me.lastPower = { power: powerId, at: t };
    if (powerId === 'doble') me.doubleArmed = true;
    if (powerId === 'escudo') me.shieldArmed = true;
    if (powerId === 'cincuenta') me.eliminated = { qIndex: me.qIndex, indices: effect.eliminated };
    if (powerId === 'segunda') {
      me.retryQ = me.lastMissQ;
      me.qIndex = me.lastMissQ;
      me.questionShownAt = t; // la rapidez del reintento se mide desde aquí
    }
    return {
      ok: true, power: powerId, powers: [...me.powers], ...effect,
      question: questionFor(room, me),
      state: room.state, serverNow: t,
    };
  }

  /**
   * DOBLE O NADA: decisión explícita del jugador, una sola vez por
   * partida, sobre SU pregunta actual. Acierto ×2; fallo −50 (suelo 0).
   * Son puntos, jamás dinero: la única «apuesta» es tu orgullo.
   */
  function gamble(roomId, playerToken, qIndex) {
    const { room, me } = auth(roomId, playerToken);
    const t = now();
    me.lastSeen = t;
    if (isCombatMode(room.mode)) throw err('modo_combate', 409, 'En combate no hay doble o nada: cada acierto es el golpe.');
    if (room.state !== 'playing') throw err('no_jugando', 409, 'El doble o nada solo existe durante la partida.');
    if (room.practice) {
      // 🩸 En práctica ese botón es MODO BERSERKER: estado de 6 s ×2/×2
      // con cooldown de 20 s tras expirar. PvP oficial intacto (abajo).
      if (t < (me.berserkUntil ?? 0)) throw err('berserker_activo', 409, 'Ya estás en Modo Berserker.');
      if (t < (me.berserkReadyAt ?? 0)) {
        throw err('berserker_cooldown', 409,
          `Modo Berserker en cooldown: vuelve en ${Math.ceil((me.berserkReadyAt - t) / 1000)} s.`);
      }
      me.berserkUntil = t + cfg.fun.berserkerStateMs;
      me.berserkReadyAt = me.berserkUntil + cfg.fun.berserkerStateCooldownMs;
      return { ok: true, berserker: { type: 'BERSERKER_STATE', who: me.role,
        startedAt: t, endsAt: me.berserkUntil, readyAt: me.berserkReadyAt },
        state: room.state, serverNow: t };
    }
    if (me.gambleUsed) throw err('doble_usado', 409, 'El doble o nada es una sola vez por partida.');
    if (!Number.isInteger(qIndex) || qIndex !== me.qIndex) {
      throw err('pregunta_invalida', 409, 'El doble o nada va sobre tu pregunta actual.');
    }
    me.gambleUsed = true;
    me.gambleQ = qIndex;
    return { ok: true, gambleQ: qIndex, state: room.state, serverNow: t };
  }

  /**
   * Reacción rápida (😤🔥👏😅): sin texto libre, con enfriamiento de 3 s.
   * Queda en el jugador y el estado la expone: el rival la ve flotando
   * sobre tu avatar durante ~2 s. Pura diversión, cero puntos.
   */
  function react(roomId, playerToken, emoji) {
    const { room, me } = auth(roomId, playerToken);
    const t = now();
    me.lastSeen = t;
    if (!REACTION_EMOJIS.includes(emoji)) throw err('reaccion_invalida', 400, 'Esa reacción no existe.');
    if (!['countdown', 'playing', 'suddendeath'].includes(room.state)) {
      throw err('no_jugando', 409, 'Las reacciones son para la batalla en curso.');
    }
    if (t - me.lastReactionAt < cfg.fun.reactionCooldownMs) {
      throw err('reaccion_cooldown', 429, 'Espera un momento antes de reaccionar otra vez.');
    }
    me.lastReactionAt = t;
    me.reaction = { emoji, at: t };
    return { ok: true, reaction: { ...me.reaction }, state: room.state, serverNow: t };
  }

  /** Voto de revancha. Solo con el voto de AMBOS nace la nueva partida. */
  function voteRematch(roomId, playerToken) {
    const { room, me, rival } = auth(roomId, playerToken);
    me.lastSeen = now();
    if (room.state !== 'finished') throw err('estado_invalido', 409, 'La revancha solo existe tras terminar la batalla.');
    if (!rival || rival.left) throw err('rival_fuera', 409, 'Tu rival ya salió de la sala.');
    me.rematchVote = true;
    // En práctica el bot «vota» solo: la revancha la decide el humano y
    // nace al instante (misma sala, mazo y semilla nuevos, como siempre).
    if (rival.rematchVote || rival.isBot) {
      resetPlayer(room.host);
      resetPlayer(room.guest);
      if (room.guest.isBot) room.guest.ready = true; // el bot vuelve listo
      room.deck = buildDeck(corpus, { deckSize: cfg.deckSize, rnd });
      // Revancha = partida nueva de verdad: semilla, calendario y jefe
      // frescos (la modalidad se conserva, como siempre).
      room.seed = Math.floor(rnd() * 2 ** 31);
      room.events = buildEventCalendar(room.seed,
        room.mode === 'race' ? cfg.fun.raceEventsAt : cfg.fun.battleEventsAt,
        room.deck.length, cfg.fun.eventTypes);
      room.boss = null;
      room.clash = null;
      room.combat = isCombatMode(room.mode)
        ? createCombatBattle(COMBAT_CONTENT, { seed: room.seed, config: { rpgMods: room.mode === 'coliseo' ? room.rpgMods : undefined } })
        : null;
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
      practice: !!room.practice, botLevel: room.botLevel ?? null,
      state: room.state,
      serverNow: t,
      inviteExpiresAt: room.inviteExpiresAt,
      startsAt: room.startsAt,
      endsAt: room.endsAt,
      battleMs: room.durationMs, // 60 s batalla · 45 s carrera
      rematchCount: room.rematchCount,
      you: publicPlayer(me, t),
      rival: publicPlayer(rival, t),
      question: !isCombatMode(room.mode)
        && (room.state === 'playing' || room.state === 'suddendeath')
        ? questionFor(room, me) : null,
      // Combate: tablero propio sin respuestas + vida/combo/eventos.
      combat: room.combat && room.state === 'playing'
        ? combatViewFor(room.combat, me.role) : null,
      // Coliseo: ventaja/equipo de cada uno, declarado en pantalla.
      rpg: room.mode === 'coliseo' ? {
        you: room.rpgMods?.[me.role] ?? null,
        rival: rival ? (room.rpgMods?.[rival.role] ?? null) : null,
      } : null,
      // JEFE FINAL compartido: vida, si cayó y cuánto daño hizo cada uno.
      boss: bossView(room, me, rival),
      // CHOQUE DE PODERES: frente, aciertos de la secuencia y ganador.
      clash: clashView(room, me, rival),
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

  /**
   * COMBATE: aplica una acción del tablero (parejas/objetivos/clasificar/
   * ¿coinciden?). El servidor valida contra el tablero real de ese
   * jugador y calcula daño/combo/vida/KO; el cliente jamás envía daño.
   * Idempotencia por actionId dentro del motor de combate: un reintento
   * de red devuelve el mismo resultado sin doble impacto.
   */
  function combatAction(roomId, playerToken, action) {
    const { room, me, rival } = auth(roomId, playerToken);
    const t = now();
    me.lastSeen = t;
    if (!isCombatMode(room.mode) || !room.combat) {
      throw err('no_combate', 409, 'Esta sala no es de combate.');
    }
    if (!action || typeof action.actionId !== 'string' || !action.actionId) {
      throw err('accion_invalida', 400, 'Falta el identificador de la acción.');
    }
    // Reintento tras KO/tiempo: devuelve lo guardado, sin error ni daño.
    const seen = room.combat.seenActions.get(`${me.role}:${action.actionId}`);
    if (seen && !seen.invalid) {
      return { ...seen, deduplicated: true, view: combatViewFor(room.combat, me.role), state: room.state, serverNow: t };
    }
    if (room.state !== 'playing') throw err('no_jugando', 409, 'La batalla no está en curso.');
    const result = applyCombatAction(room.combat, me.role, action, t);
    if (result.invalid) {
      if (result.reason === 'accion_rapida') throw err('accion_rapida', 429, 'Demasiado rápido: respira y golpea otra vez.');
      throw err('accion_invalida', 409, 'Esa acción no encaja con tu tablero actual.');
    }
    syncCombatPlayers(room);
    if (room.combat.finished && room.state === 'playing') {
      finishBattle(room, 'ko', room.combat.winner, 'ko');
    }
    return {
      ...result,
      view: combatViewFor(room.combat, me.role),
      state: room.state, serverNow: t,
    };
  }

  /** Espejo combate → jugador clásico: score = daño, para HUD/resultados. */
  function syncCombatPlayers(room) {
    for (const p of [room.host, room.guest]) {
      if (!p) continue;
      const c = room.combat.players[p.role];
      p.score = c.damageDealt;
      p.combo = c.combo;
      p.bestCombo = c.bestCombo;
      p.hits = c.hits;
      p.answered = c.actions;
      p.qIndex = c.actions;
      p.streak = c.combo;
      p.practiced = c.practiced.map((x) => ({ ...x }));
      p.mistakes = c.mistakes.map((x) => ({ ...x }));
      p.responseMsTotal = c.responseMsTotal;
      if (c.actions) p.lastAnswerAt = c.lastActionAt;
    }
  }

  /**
   * Acción del rival programado en combate (solo servidor): el bot decide
   * si «sabe» según su perfil y el motor genera+aplica la acción real.
   */
  function combatBot(roomId, playerToken, knows, rng) {
    const { room, me } = auth(roomId, playerToken);
    if (!isCombatMode(room.mode) || !room.combat || room.state !== 'playing') return null;
    const action = combatBotAction(room.combat, me.role, !!knows, rng);
    if (!action) return null;
    return combatAction(roomId, playerToken, action);
  }

  /** Resultados terminados aún no persistidos (http.mjs los guarda best-effort). */
  function drainResults() {
    return pendingResults.splice(0, pendingResults.length);
  }

  /** Ruta real tras un token opaco de audio (la vista nunca la lleva:
   * el nombre del mp3 es la palabra escuchada). Solo salas vivas. */
  function combatAudioPath(token) {
    if (typeof token !== 'string' || !/^a[0-9a-f]{16}$/.test(token)) return null;
    for (const room of rooms.values()) {
      if (!room.combat) continue;
      for (const role of ['host', 'guest']) {
        const path = room.combat.players[role]._audioTokens?.get(token);
        if (path) return path;
      }
    }
    return null;
  }

  return {
    createRoom, createPracticeRoom, invitePreview, joinRoom, setReady, answer, voteRematch,
    combatAudioPath,
    usePower, gamble, react, combatAction, combatBotAction: combatBot,
    capabilities: () => ({ ...PVP_CAPABILITIES }),
    leave, stateFor, drainResults, sweep,
    metrics: () => ({
      ...counters,
      byMode: { battle: { ...counters.byMode.battle }, race: { ...counters.byMode.race }, combat: { ...counters.byMode.combat } },
      activeRooms: rooms.size,
    }),
    config: cfg,
  };
}
