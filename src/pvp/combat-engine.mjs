// KELO Time Rush · Combat Interaction Engine (motor puro, fase 1)
// ============================================================================
// GUÍA RÁPIDA PARA QUIEN LLEGA NUEVO
// ----------------------------------------------------------------------------
// Este archivo es el "mando de combate": convierte cada acierto educativo en
// un golpe inmediato contra el rival. No sabe nada de HTTP, DOM, vídeos ni
// sonidos: recibe acciones («estas dos tarjetas», «esta tarjeta es un
// objetivo», «deslizo a la izquierda», «sí coinciden») y devuelve EVENTOS de
// combate (COMBAT_HIT, COMBAT_MISS, …). Quien pinta (pvp.mjs / combat.mjs)
// escucha esos eventos y anima a los personajes existentes; si mañana
// cambian las animaciones, este motor no se toca.
//
// DÓNDE VIVE (duplicado a propósito, con test de paridad byte a byte):
//   · src/pvp/combat-engine.mjs            → el servidor (Render) manda.
//   · site/academy/time-rush/combat-engine.mjs → Combat Lab local en Pages.
// GitHub Pages solo sirve site/ y Render solo ejecuta src/: por eso hay dos
// copias IDÉNTICAS. tests/pvp-combat.test.mjs comprueba que no divergen.
//
// JUSTICIA PvP: la batalla nace de UNA semilla. Cada jugador tiene su propio
// estado, pero generado desde la misma semilla: mismos bloques en el mismo
// orden, mismo tablero inicial, misma cola de parejas/objetivos. Lo único
// que difiere es la velocidad y los errores de cada uno. El cliente nunca
// envía daño ni puntos: solo la acción; aquí se valida contra el tablero
// real de ese jugador y se calcula daño/combo/vida/KO.
//
// MECÁNICAS DE LA FASE 1 (director mínimo determinista por bloques):
//   1. ContinuousMatchCombat  — tablero continuo de parejas (la estrella):
//      12 tarjetas, acierto = golpe y las 2 tarjetas se renuevan EN SU
//      SITIO; el resto no se mueve. Variaciones con datos reales del corpus:
//      palabra EN↔ES y oración EN↔ES (el corpus no trae pasado/sinónimos:
//      no se inventan datos; esas variaciones llegan con el corpus 721).
//   2. TargetEliminationCombat — destruye todos los de una categoría
//      (inglés/español u oración/palabra, categorías reales del corpus).
//   3. SwipeClassificationCombat — desliza o toca: ¿inglés o español?
//      ¿palabra u oración?
//   4. PairValidationCombat — ¿coinciden? Sí/No, sin patrón predecible.
// Fase 2/3 (intruso, dominó, corrección, construcción, audio, adaptativo)
// quedan documentadas en docs/blueprints/TIMERUSH-COMBAT-INTERACTION-ENGINE.md.
//
// COMBOS (tabla del prompt maestro): 1–2 ×1 · 3–4 ×1.15 · 5–7 ×1.30 ·
// 8–10 ×1.50 · 11+ ×1.75. Daño base experimental: 60 sobre 1000 HP
// (≈17 golpes limpios para el KO; ajustable en el Combat Lab).
// ============================================================================

/** Eventos del sistema unificado de impactos. */
export const COMBAT_EVENT_TYPES = Object.freeze([
  'COMBAT_HIT', 'COMBAT_MISS', 'COMBAT_CRITICAL', 'COMBAT_COMBO',
  'COMBAT_FINISHER', 'COMBAT_BLOCK', 'COMBAT_COUNTER', 'COMBAT_KO',
]);

/** Mecánicas de la fase 1, en orden de rotación base del director. */
export const COMBAT_MECHANICS = Object.freeze([
  'ContinuousMatchCombat', 'TargetEliminationCombat',
  'SwipeClassificationCombat', 'PairValidationCombat',
]);

export const COMBAT_DEFAULTS = Object.freeze({
  version: 1,
  maxHp: 1000,          // vida de cada luchador
  baseDamage: 60,       // daño de un golpe limpio sin combo
  finisherDamage: 40,   // remate al cerrar un bloque (además del golpe)
  counterDamage: 15,    // contraataque rival en cada fallo (anti-spam)
  binaryDamageFactor: 0.6, // clasificar/¿coinciden? pega menos: es binario
  minActionIntervalMs: 400, // ritmo máximo de acciones por jugador
  criticalEvery: 5,     // cada 5 aciertos seguidos, el golpe es crítico
  criticalMult: 1.5,
  matchCards: 12,       // tablero de parejas: 12 tarjetas = 6 parejas vivas
  matchBlockPairs: 6,   // parejas para cerrar el bloque de parejas
  targetCards: 12,      // tablero de objetivos
  swipeBlockCards: 6,   // tarjetas para cerrar el bloque de clasificación
  pairBlockCards: 6,    // decisiones para cerrar el bloque ¿coinciden?
});

/** Multiplicador de combo (tabla del prompt; nunca ilimitado). */
export function comboMultiplier(combo) {
  if (combo >= 11) return 1.75;
  if (combo >= 8) return 1.5;
  if (combo >= 5) return 1.3;
  if (combo >= 3) return 1.15;
  return 1;
}

/** RNG determinista mulberry32: misma semilla → misma secuencia siempre. */
export function combatRng(seed) {
  let a = (typeof seed === 'string'
    ? [...seed].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) | 0, 7)
    : seed | 0) >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const shuffle = (list, rng) => {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
const norm = (s) => String(s ?? '').trim().toLowerCase();

/**
 * Prepara el corpus: solo ítems {id,en,es,kind} utilizables y SIN ambigüedad.
 * Un texto es ambiguo si aparece como inglés de un ítem y español de otro
 * (o repetido en el mismo idioma): esos ítems salen de las mecánicas de
 * categoría/parejas para que ningún tablero tenga dos respuestas válidas.
 */
export function prepareCombatCorpus(corpus) {
  const items = (corpus ?? []).filter((i) => i && i.id && i.en && i.es);
  const enCount = new Map(); const esCount = new Map();
  for (const i of items) {
    enCount.set(norm(i.en), (enCount.get(norm(i.en)) ?? 0) + 1);
    esCount.set(norm(i.es), (esCount.get(norm(i.es)) ?? 0) + 1);
  }
  const clean = items.filter((i) =>
    enCount.get(norm(i.en)) === 1 && esCount.get(norm(i.es)) === 1
    && !esCount.has(norm(i.en)) && !enCount.has(norm(i.es)));
  return {
    all: clean,
    words: clean.filter((i) => i.kind !== 'sentence'),
    sentences: clean.filter((i) => i.kind === 'sentence'),
  };
}

// ---------------------------------------------------------------------------
// Director mínimo: secuencia de bloques determinista por semilla.
// El primer bloque SIEMPRE es el tablero continuo (la estrella); después se
// rota el resto barajado por semilla, sin repetir mecánica dos veces seguidas
// y volviendo a parejas cada ciclo. Mismo orden para los dos jugadores.
// ---------------------------------------------------------------------------
export function buildBlockSequence(seed, count = 24) {
  const rng = combatRng((seed | 0) ^ 0x5eed);
  const seq = ['ContinuousMatchCombat'];
  let cycle = 0;
  while (seq.length < count) {
    const rest = shuffle(
      ['TargetEliminationCombat', 'SwipeClassificationCombat', 'PairValidationCombat'], rng);
    for (const m of rest) {
      if (seq.length >= count) break;
      if (seq[seq.length - 1] !== m) seq.push(m);
    }
    cycle++;
    if (seq.length < count) seq.push('ContinuousMatchCombat');
    if (cycle > 50) break; // seguridad: nunca un bucle infinito
  }
  return seq.slice(0, count);
}

// ---------------------------------------------------------------------------
// Estado de UN jugador. Nace solo de (corpus, semilla, config): dos jugadores
// con la misma semilla reciben exactamente la misma secuencia de desafíos.
// ---------------------------------------------------------------------------
function newPlayerCombat(pools, seed, cfg, sequence) {
  const p = {
    hp: cfg.maxHp, combo: 0, bestCombo: 0,
    hits: 0, misses: 0, actions: 0, damageDealt: 0, damageTaken: 0,
    blockIndex: 0, blockProgress: 0, mechanic: null, board: null,
    mastery: {}, // vocabId -> {mechanic: {hits, misses}} (dominio por competencia)
    practiced: [], mistakes: [], responseMsTotal: 0,
    lastActionAt: null,
    _rng: combatRng(seed),
    _uid: 0,
    _queues: { words: [], sentences: [], all: [] },
    _matchVariant: 'words',
    _targetVariant: 0,
    _swipeVariant: 0,
    _sequence: sequence,
  };
  startBlock(p, pools, cfg);
  return p;
}

/** Cola barajada de ítems de un pool; se rellena sola al agotarse. */
function drawItem(p, pools, poolName, avoidIds = new Set(), avoidTexts = new Set()) {
  const pool = pools[poolName]?.length ? pools[poolName] : pools.all;
  if (!pool.length) return null;
  for (let tries = 0; tries < pool.length * 2; tries++) {
    if (!p._queues[poolName]?.length) p._queues[poolName] = shuffle(pool, p._rng);
    const item = p._queues[poolName].shift();
    if (avoidIds.has(item.id)) continue;
    if (avoidTexts.has(norm(item.en)) || avoidTexts.has(norm(item.es))) continue;
    return item;
  }
  // Último recurso: cualquier ítem del pool que no esté ya en el tablero.
  return pool.find((i) => !avoidIds.has(i.id)) ?? pool[0];
}

function boardTexts(cards) {
  return new Set(cards.filter(Boolean).map((c) => norm(c.text)));
}

/** Construye el tablero del bloque actual según la mecánica que toca. */
function startBlock(p, pools, cfg) {
  p.mechanic = p._sequence[p.blockIndex % p._sequence.length];
  p.blockProgress = 0;
  if (p.mechanic === 'ContinuousMatchCombat') {
    // Alterna variación por bloque de parejas: palabras ↔ oraciones.
    p._matchVariant = p._matchVariant === 'words' ? 'sentences' : 'words';
    if (p.blockIndex === 0) p._matchVariant = 'words';
    const poolName = pools[p._matchVariant]?.length >= 8 ? p._matchVariant : 'all';
    const pairs = Math.floor(cfg.matchCards / 2);
    const cards = [];
    const usedIds = new Set(); const usedTexts = new Set();
    for (let k = 0; k < pairs; k++) {
      const item = drawItem(p, pools, poolName, usedIds, usedTexts);
      usedIds.add(item.id); usedTexts.add(norm(item.en)); usedTexts.add(norm(item.es));
      cards.push(
        { uid: `c${++p._uid}`, pairId: item.id, text: item.en, lang: 'en', vocabId: item.id },
        { uid: `c${++p._uid}`, pairId: item.id, text: item.es, lang: 'es', vocabId: item.id },
      );
    }
    p.board = {
      kind: 'match', variant: poolName,
      prompt: poolName === 'sentences' ? 'Empareja cada oración con su traducción' : 'Empareja cada palabra con su traducción',
      cards: shuffle(cards, p._rng),
    };
  } else if (p.mechanic === 'TargetEliminationCombat') {
    // Categorías reales del corpus: idioma (en/es) y tipo (oración/palabra).
    const variants = [
      { cat: 'lang', target: 'en', prompt: 'Destruye todo lo que está en INGLÉS' },
      { cat: 'lang', target: 'es', prompt: 'Destruye todo lo que está en ESPAÑOL' },
      { cat: 'kind', target: 'sentence', prompt: 'Destruye todas las ORACIONES' },
      { cat: 'kind', target: 'word', prompt: 'Destruye todas las PALABRAS sueltas' },
    ];
    const usable = variants.filter((x) => x.cat === 'lang'
      || (pools.words.length >= 4 && pools.sentences.length >= 4));
    const v = usable[p._targetVariant++ % usable.length];
    const total = cfg.targetCards;
    const nTargets = 4 + Math.floor(p._rng() * 3); // 4–6 objetivos
    const cards = []; const usedTexts = new Set(); const usedIds = new Set();
    const makeCard = (isTarget) => {
      for (let tries = 0; tries < 60; tries++) {
        const item = drawItem(p, pools, 'all', usedIds, usedTexts);
        const lang = p._rng() < 0.5 ? 'en' : 'es';
        const value = v.cat === 'lang' ? lang : (item.kind === 'sentence' ? 'sentence' : 'word');
        if ((value === v.target) !== isTarget) continue;
        if (usedTexts.has(norm(item[lang]))) continue;
        usedIds.add(item.id); usedTexts.add(norm(item[lang]));
        return {
          uid: `c${++p._uid}`, text: item[lang], lang, vocabId: item.id,
          en: item.en, es: item.es, isTarget, alive: true,
        };
      }
      return null;
    };
    for (let k = 0; k < nTargets; k++) { const c = makeCard(true); if (c) cards.push(c); }
    while (cards.length < total) { const c = makeCard(false); if (!c) break; cards.push(c); }
    p.board = {
      kind: 'target', prompt: v.prompt, category: v.cat, target: v.target,
      cards: shuffle(cards, p._rng),
      targetsLeft: cards.filter((c) => c.isTarget).length,
      goal: cards.filter((c) => c.isTarget).length,
    };
  } else if (p.mechanic === 'SwipeClassificationCombat') {
    const variants = [
      { cat: 'lang', left: 'es', right: 'en', leftLabel: 'ESPAÑOL', rightLabel: 'ENGLISH', prompt: '¿En qué idioma está?' },
      { cat: 'kind', left: 'word', right: 'sentence', leftLabel: 'PALABRA', rightLabel: 'ORACIÓN', prompt: '¿Palabra u oración?' },
    ];
    const v = variants[p._swipeVariant++ % variants.length];
    p.board = { kind: 'swipe', ...v, card: nextSwipeCard(p, pools, v) };
  } else { // PairValidationCombat
    p.board = { kind: 'pairval', prompt: '¿Coinciden?', card: null, lastValid: null, runSame: 0 };
    p.board.card = nextPairValCard(p, pools);
  }
}

function nextSwipeCard(p, pools, v) {
  const item = drawItem(p, pools, 'all');
  const lang = p._rng() < 0.5 ? 'en' : 'es';
  const answer = v.cat === 'lang' ? lang : (item.kind === 'sentence' ? 'sentence' : 'word');
  return { uid: `c${++p._uid}`, text: item[lang], lang, vocabId: item.id, en: item.en, es: item.es, answer };
}

function nextPairValCard(p, pools) {
  // ~50% válidas, sin rachas de más de 3 iguales (patrón no predecible).
  let valid = p._rng() < 0.5;
  const b = p.board;
  if (b && b.lastValid === valid && b.runSame >= 3) valid = !valid;
  const item = drawItem(p, pools, 'all');
  const enFirst = p._rng() < 0.5;
  let other = item;
  if (!valid) {
    // Distractor del mismo tipo, jamás la traducción correcta.
    const poolName = item.kind === 'sentence' ? 'sentences' : 'words';
    const avoid = new Set([item.id]);
    const avoidTexts = new Set([norm(item.en), norm(item.es)]);
    other = drawItem(p, pools, pools[poolName]?.length >= 4 ? poolName : 'all', avoid, avoidTexts) ?? item;
    if (other.id === item.id) valid = true; // corpus minúsculo: no mentir
  }
  const aText = enFirst ? item.en : item.es;
  const bText = enFirst ? other.es : other.en;
  if (b) { b.runSame = b.lastValid === valid ? b.runSame + 1 : 1; b.lastValid = valid; }
  return {
    uid: `c${++p._uid}`, a: aText, b: bText, valid,
    vocabId: item.id, en: item.en, es: item.es,
  };
}

/** ¿Cuántas acciones correctas cierran el bloque actual? */
function blockGoal(p, cfg) {
  if (p.mechanic === 'ContinuousMatchCombat') return cfg.matchBlockPairs;
  if (p.mechanic === 'TargetEliminationCombat') return p.board.goal;
  if (p.mechanic === 'SwipeClassificationCombat') return cfg.swipeBlockCards;
  return cfg.pairBlockCards;
}

// ---------------------------------------------------------------------------
// La batalla: dos jugadores, una semilla, un registro de eventos.
// ---------------------------------------------------------------------------
export function createCombatBattle(corpus, { seed = 1, config = {} } = {}) {
  const cfg = { ...COMBAT_DEFAULTS, ...config };
  const pools = prepareCombatCorpus(corpus);
  if (pools.all.length < 8 || (pools.words.length < 6 && pools.sentences.length < 6)) {
    const e = new Error('Corpus insuficiente para el combate.');
    e.code = 'corpus_insuficiente';
    throw e;
  }
  const sequence = buildBlockSequence(seed);
  const mk = () => newPlayerCombat(pools, seed, cfg, sequence);
  return {
    version: cfg.version, seed, config: cfg, pools, sequence,
    players: { host: mk(), guest: mk() },
    events: [], eventSeq: 0, finished: false, winner: null,
    seenActions: new Map(), // `${role}:${actionId}` -> resultado (idempotencia)
  };
}

function recordMastery(p, vocabId, mechanic, correct) {
  if (!vocabId) return;
  const m = p.mastery[vocabId] ?? (p.mastery[vocabId] = {});
  const s = m[mechanic] ?? (m[mechanic] = { hits: 0, misses: 0 });
  if (correct) s.hits++; else s.misses++;
}

/**
 * Aplica UNA acción de un jugador. Es la única puerta de daño del sistema:
 * valida contra el tablero real, calcula combo/daño/vida y devuelve los
 * eventos. Acción inválida (tarjeta que no existe, mecánica equivocada)
 * NO daña ni rompe combo: devuelve {invalid:true} sin eventos de golpe.
 * Idempotencia: repetir el mismo actionId devuelve el resultado guardado.
 */
export function applyCombatAction(battle, role, action, nowMs = Date.now()) {
  const cfg = battle.config;
  const me = battle.players[role];
  const rivalRole = role === 'host' ? 'guest' : 'host';
  const rival = battle.players[rivalRole];
  if (!me || !action || typeof action !== 'object') return { invalid: true, reason: 'accion_invalida', events: [] };
  const actionId = typeof action.actionId === 'string' ? action.actionId.slice(0, 80) : null;
  if (actionId) {
    const key = `${role}:${actionId}`;
    if (battle.seenActions.has(key)) {
      return { ...battle.seenActions.get(key), deduplicated: true };
    }
  }
  if (battle.finished) return { invalid: true, reason: 'batalla_terminada', events: [] };
  // Ritmo máximo: nadie golpea más rápido que un humano tocando.
  if (me.lastActionAt && nowMs - me.lastActionAt < cfg.minActionIntervalMs) {
    return { invalid: true, reason: 'accion_rapida', retryAfterMs: cfg.minActionIntervalMs - (nowMs - me.lastActionAt), events: [] };
  }

  const t0 = me.lastActionAt;
  const responseTimeMs = t0 ? Math.max(0, nowMs - t0) : null;
  const verdict = judgeAction(battle, me, action);
  if (verdict.invalid) {
    const invalid = { invalid: true, reason: verdict.reason, events: [] };
    if (actionId) battle.seenActions.set(`${role}:${actionId}`, invalid);
    return invalid;
  }

  me.actions++;
  me.lastActionAt = nowMs;
  if (responseTimeMs) me.responseMsTotal += responseTimeMs;
  if (verdict.practice) {
    me.practiced.push({ ...verdict.practice, correct: verdict.correct });
    if (!verdict.correct) me.mistakes.push({ ...verdict.practice, chosen: '', correctText: verdict.practice.es });
  }
  const events = [];
  const emit = (type, extra = {}) => {
    const ev = {
      seq: ++battle.eventSeq, type, mechanic: me.mechanic, role,
      correct: verdict.correct, damage: 0, combo: me.combo,
      impactType: 'normal', vocabularyId: verdict.vocabId ?? null,
      responseTimeMs, at: nowMs, ...extra,
    };
    battle.events.push(ev);
    if (battle.events.length > 200) battle.events.splice(0, battle.events.length - 200);
    events.push(ev);
    return ev;
  };

  let damage = 0;
  if (verdict.correct) {
    me.hits++;
    me.combo++;
    me.bestCombo = Math.max(me.bestCombo, me.combo);
    const critical = me.combo % cfg.criticalEvery === 0;
    const binary = me.mechanic === 'SwipeClassificationCombat' || me.mechanic === 'PairValidationCombat';
    damage = Math.min(rival.hp, Math.round(cfg.baseDamage * (binary ? cfg.binaryDamageFactor : 1)
      * comboMultiplier(me.combo) * (critical ? cfg.criticalMult : 1)));
    rival.hp = Math.max(0, rival.hp - damage);
    rival.damageTaken += damage;
    me.damageDealt += damage;
    emit(critical ? 'COMBAT_CRITICAL' : 'COMBAT_HIT', {
      damage, combo: me.combo, impactType: critical ? 'critical' : 'normal',
      multiplier: comboMultiplier(me.combo), rivalHp: rival.hp,
    });
    if (me.combo >= 3) emit('COMBAT_COMBO', { combo: me.combo, multiplier: comboMultiplier(me.combo) });
    recordMastery(me, verdict.vocabId, me.mechanic, true);
    // Avance de bloque / remate: cerrar bloque = golpe extra + siguiente mecánica.
    me.blockProgress++;
    if (me.blockProgress >= blockGoal(me, cfg)) {
      const fin = Math.min(cfg.finisherDamage, rival.hp);
      rival.hp = Math.max(0, rival.hp - fin);
      rival.damageTaken += fin;
      me.damageDealt += fin;
      damage += fin;
      emit('COMBAT_FINISHER', { damage: fin, combo: me.combo, impactType: 'finisher', rivalHp: rival.hp });
      me.blockIndex++;
      if (rival.hp > 0) startBlock(me, battle.pools, cfg);
    } else {
      advanceBoard(battle, me, verdict);
    }
  } else {
    me.misses++;
    const lostCombo = me.combo;
    me.combo = 0;
    recordMastery(me, verdict.vocabId, me.mechanic, false);
    emit('COMBAT_MISS', { combo: 0, lostCombo });
    emit('COMBAT_BLOCK', { combo: 0, lostCombo });
    if (me.hp > 0) {
      // Contraataque: fallar deja la guardia abierta. Sin esto, adivinar
      // en binario o probar combinaciones sería gratis (spam = KO).
      const counter = Math.min(cfg.counterDamage, me.hp);
      me.hp = Math.max(0, me.hp - counter);
      me.damageTaken += counter;
      rival.damageDealt += counter;
      emit('COMBAT_COUNTER', { damage: counter, role: rivalRole, combo: rival.combo, impactType: 'counter' });
    }
    advanceBoard(battle, me, verdict);
  }

  // KO: cualquiera de los dos puede caer (golpe, remate o contraataque).
  if (!battle.finished && (rival.hp <= 0 || me.hp <= 0)) {
    battle.finished = true;
    battle.winner = rival.hp <= 0 && me.hp > 0 ? role
      : me.hp <= 0 && rival.hp > 0 ? rivalRole : 'draw';
    emit('COMBAT_KO', { damage, combo: me.combo, impactType: 'ko', winner: battle.winner });
  }

  const result = {
    ok: verdict.correct, correct: verdict.correct, damage,
    combo: me.combo, mechanic: me.mechanic, events,
    correctText: verdict.correctText ?? null,
    finished: battle.finished, winner: battle.winner,
  };
  if (actionId) {
    battle.seenActions.set(`${role}:${actionId}`, result);
    if (battle.seenActions.size > 1000) {
      // Memoria acotada: fuera las claves más viejas.
      for (const k of battle.seenActions.keys()) {
        battle.seenActions.delete(k);
        if (battle.seenActions.size <= 800) break;
      }
    }
  }
  return result;
}

/** Juzga la acción contra el tablero real SIN mutar (salvo lectura). */
function judgeAction(battle, me, action) {
  const b = me.board;
  if (!b) return { invalid: true, reason: 'sin_tablero' };
  if (b.kind === 'match') {
    const [u1, u2] = Array.isArray(action.cards) ? action.cards : [];
    const c1 = b.cards.find((c) => c.uid === u1);
    const c2 = b.cards.find((c) => c.uid === u2);
    if (!c1 || !c2 || c1.uid === c2.uid) return { invalid: true, reason: 'tarjeta_invalida' };
    return {
      correct: c1.pairId === c2.pairId, vocabId: c1.vocabId,
      cards: [c1, c2],
      correctText: c1.pairId === c2.pairId ? (c1.lang === 'en' ? c1.text : c2.text) : null,
      practice: { en: c1.lang === 'en' ? c1.text : c2.text, es: c1.lang === 'en' ? c2.text : c1.text },
    };
  }
  if (b.kind === 'target') {
    const c = b.cards.find((x) => x.uid === action.card && x.alive);
    if (!c) return { invalid: true, reason: 'tarjeta_invalida' };
    return { correct: c.isTarget, vocabId: c.vocabId, card: c, correctText: c.isTarget ? c.en : null, practice: { en: c.en, es: c.es } };
  }
  if (b.kind === 'swipe') {
    if (action.card !== b.card.uid) return { invalid: true, reason: 'tarjeta_invalida' };
    if (action.side !== 'left' && action.side !== 'right') return { invalid: true, reason: 'lado_invalido' };
    const chosen = action.side === 'left' ? b.left : b.right;
    return {
      correct: chosen === b.card.answer, vocabId: b.card.vocabId,
      correctText: b.card.en, practice: { en: b.card.en, es: b.card.es },
    };
  }
  // pairval
  if (action.card !== b.card.uid) return { invalid: true, reason: 'tarjeta_invalida' };
  if (typeof action.saysValid !== 'boolean') return { invalid: true, reason: 'decision_invalida' };
  return {
    correct: action.saysValid === b.card.valid, vocabId: b.card.vocabId,
    correctText: b.card.en, practice: { en: b.card.en, es: b.card.es },
  };
}

/** Mueve el tablero tras una acción juzgada (renovar, retirar, siguiente). */
function advanceBoard(battle, me, verdict) {
  const b = me.board;
  const pools = battle.pools;
  if (b.kind === 'match') {
    if (!verdict.correct) return; // error: feedback y a seguir, tablero intacto
    // Renovar SOLO las dos posiciones acertadas con una pareja nueva que no
    // colisione con ningún texto vivo: el tablero sigue resoluble e inequívoco.
    const [c1, c2] = verdict.cards;
    const rest = b.cards.filter((c) => c.uid !== c1.uid && c.uid !== c2.uid);
    const usedIds = new Set(rest.map((c) => c.pairId));
    const usedTexts = boardTexts(rest);
    const item = drawItem(me, pools, b.variant, usedIds, usedTexts);
    const fresh = [
      { uid: `c${++me._uid}`, pairId: item.id, text: item.en, lang: 'en', vocabId: item.id },
      { uid: `c${++me._uid}`, pairId: item.id, text: item.es, lang: 'es', vocabId: item.id },
    ];
    // El orden en/es en las dos posiciones también es sembrado (justo).
    if (me._rng() < 0.5) fresh.reverse();
    b.cards = b.cards.map((c) => (c.uid === c1.uid ? fresh[0] : c.uid === c2.uid ? fresh[1] : c));
  } else if (b.kind === 'target') {
    if (verdict.correct) {
      verdict.card.alive = false;
      b.targetsLeft = Math.max(0, b.targetsLeft - 1);
    }
  } else if (b.kind === 'swipe') {
    b.card = nextSwipeCard(me, pools, b);
  } else {
    b.card = nextPairValCard(me, pools);
  }
}

/**
 * Vista pública para UN jugador: su tablero SIN respuestas (jamás pairId,
 * isTarget, answer ni valid), vida/combo de ambos y eventos recientes para
 * que el rival vea cada golpe recibido al sondear.
 */
export function combatViewFor(battle, role, { sinceSeq = 0 } = {}) {
  const me = battle.players[role];
  const rival = battle.players[role === 'host' ? 'guest' : 'host'];
  const b = me.board;
  let board = null;
  if (b?.kind === 'match') {
    board = {
      kind: 'match', variant: b.variant, prompt: b.prompt,
      cards: b.cards.map((c) => ({ uid: c.uid, text: c.text, lang: c.lang })),
    };
  } else if (b?.kind === 'target') {
    board = {
      kind: 'target', prompt: b.prompt, targetsLeft: b.targetsLeft,
      // Sin `lang`: en la variante de idioma sería regalar la respuesta.
      cards: b.cards.map((c) => ({ uid: c.uid, text: c.text, alive: c.alive })),
    };
  } else if (b?.kind === 'swipe') {
    board = {
      kind: 'swipe', prompt: b.prompt,
      leftLabel: b.leftLabel, rightLabel: b.rightLabel,
      card: { uid: b.card.uid, text: b.card.text },
    };
  } else if (b?.kind === 'pairval') {
    board = {
      kind: 'pairval', prompt: b.prompt,
      card: { uid: b.card.uid, a: b.card.a, b: b.card.b },
    };
  }
  const pub = (p) => ({
    hp: p.hp, maxHp: battle.config.maxHp, combo: p.combo, bestCombo: p.bestCombo,
    hits: p.hits, misses: p.misses, actions: p.actions, damageDealt: p.damageDealt,
  });
  return {
    version: battle.version,
    mechanic: me.mechanic,
    blockIndex: me.blockIndex,
    blockProgress: me.blockProgress,
    blockGoal: blockGoal(me, battle.config),
    board,
    you: pub(me),
    rival: pub(rival),
    finished: battle.finished,
    winner: battle.winner,
    events: battle.events.filter((e) => e.seq > sinceSeq).slice(-30),
    lastEventSeq: battle.eventSeq,
  };
}

/** Resumen final para resultados/persistencia (sin estado interno). */
export function combatSummary(battle) {
  const pub = (p) => ({
    hp: p.hp, maxHp: battle.config.maxHp, combo: p.combo, bestCombo: p.bestCombo,
    hits: p.hits, misses: p.misses, actions: p.actions,
    damageDealt: p.damageDealt, damageTaken: p.damageTaken,
    blocksCleared: p.blockIndex,
    mastery: JSON.parse(JSON.stringify(p.mastery)),
  });
  return {
    version: battle.version, seed: battle.seed,
    winner: battle.winner, finished: battle.finished,
    host: pub(battle.players.host), guest: pub(battle.players.guest),
  };
}

/**
 * Acción del rival programado (práctica) o del Lab: el servidor conoce el
 * tablero real; `knows` decide si acierta (precisión del perfil del bot).
 * Devuelve una acción lista para applyCombatAction, nunca daño.
 */
export function combatBotAction(battle, role, knows, rng = Math.random) {
  const me = battle.players[role];
  const b = me.board;
  const id = `bot-${battle.eventSeq}-${me.actions}-${Math.floor(rng() * 1e9)}`;
  if (!b) return null;
  if (b.kind === 'match') {
    const first = b.cards[Math.floor(rng() * b.cards.length)];
    const mate = b.cards.find((c) => c.pairId === first.pairId && c.uid !== first.uid);
    const wrong = b.cards.filter((c) => c.pairId !== first.pairId);
    const second = knows || !wrong.length ? mate : wrong[Math.floor(rng() * wrong.length)];
    return { actionId: id, cards: [first.uid, second.uid] };
  }
  if (b.kind === 'target') {
    const alive = b.cards.filter((c) => c.alive);
    const targets = alive.filter((c) => c.isTarget);
    const others = alive.filter((c) => !c.isTarget);
    const pick = knows && targets.length ? targets : (others.length ? others : targets);
    if (!pick.length) return null;
    return { actionId: id, card: pick[Math.floor(rng() * pick.length)].uid };
  }
  if (b.kind === 'swipe') {
    const correctSide = b.card.answer === b.left ? 'left' : 'right';
    return { actionId: id, card: b.card.uid, side: knows ? correctSide : (correctSide === 'left' ? 'right' : 'left') };
  }
  return { actionId: id, card: b.card.uid, saysValid: knows ? b.card.valid : !b.card.valid };
}

/**
 * Solo para el Combat Lab y las pruebas: fuerza la mecánica actual de un
 * jugador y le construye un tablero nuevo de esa mecánica. En PvP real
 * jamás se usa: allí manda el director sembrado.
 */
export function forceMechanic(battle, role, mechanic) {
  if (!COMBAT_MECHANICS.includes(mechanic)) return false;
  const me = battle.players[role];
  me._sequence = [mechanic];
  me.blockIndex = 0;
  startBlock(me, battle.pools, battle.config);
  return true;
}
