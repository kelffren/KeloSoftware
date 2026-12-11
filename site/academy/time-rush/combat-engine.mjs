// KELO Time Rush · Combat Engine V4.1 (motor puro; decisión del fundador
// 2026-12-10/11: las 3 mecánicas oficiales base son Infinite Pairs, Combo
// Constructor y Translation Strike; el Choque es evento especial y las
// demás mecánicas de la fase 2 viven en el Combat Lab, sin borrar código)
// ============================================================================
// GUÍA RÁPIDA PARA QUIEN LLEGA NUEVO
// ----------------------------------------------------------------------------
// Este archivo es el "mando de combate": convierte cada acierto educativo en
// un golpe inmediato contra el rival. No sabe nada de HTTP, DOM, vídeos ni
// sonidos: recibe acciones («estas dos tarjetas», «esta es el intruso»,
// «esta palabra va aquí») y devuelve EVENTOS de combate (COMBAT_HIT,
// COMBAT_MISS, …). Quien pinta (pvp.mjs / combat.mjs) escucha esos eventos y
// anima a los personajes existentes; si mañana cambian las animaciones, este
// motor no se toca.
//
// DÓNDE VIVE (duplicado a propósito, con test de paridad byte a byte):
//   · src/pvp/combat-engine.mjs            → el servidor (Render) manda.
//   · site/academy/time-rush/combat-engine.mjs → Combat Lab local en Pages.
// GitHub Pages solo sirve site/ y Render solo ejecuta src/: por eso hay dos
// copias IDÉNTICAS. tests/pvp-combat.test.mjs comprueba que no divergen.
//
// CONTENIDO (fase 2): createCombatBattle recibe el objeto generado por
// scripts/build-combat-content.mjs (combat-content.json, idéntico en src/ y
// site/): las 721 palabras NGSL-Spoken con su audio de site/kelo-audio/, las
// oraciones del corpus de lecciones y la capa curada editable
// (src/pvp/combat-curated.json: pasados, sinónimos, antónimos, categorías,
// expresiones, cadenas, correcciones, construcciones, ortografía). Si se le
// pasa un array (corpus viejo de la fase 1), sigue funcionando con las
// mecánicas que ese corpus sostiene.
//
// JUSTICIA PvP: la batalla nace de UNA semilla. Cada jugador tiene su propio
// estado, pero generado desde la misma semilla: mismos bloques en el mismo
// orden, mismo tablero inicial, misma cola. Lo único que difiere es la
// velocidad y los errores de cada uno. El cliente nunca envía daño ni
// puntos: solo la acción; aquí se valida contra el tablero real de ese
// jugador y se calcula daño/combo/vida/KO. La vista pública jamás filtra la
// respuesta (pairId/isTarget/answer/valid/correctUid nunca salen).
//
// MECÁNICAS (director por bloques; el tablero continuo sigue siendo la
// estrella y abre cada batalla):
//   1. ContinuousMatchCombat  — 12 tarjetas, acierto = golpe y las 2 se
//      renuevan EN SU SITIO. Variaciones: palabra EN↔ES (721), oración
//      EN↔ES, presente↔pasado, sinónimo, antónimo, expresión (take↔care).
//   2. TargetEliminationCombat — destruye una categoría: idioma, tipo,
//      categoría semántica (animales/dinero/…), verbos en pasado.
//   3. SwipeClassificationCombat — desliza o toca: idioma, palabra/oración,
//      presente/pasado, verbo/sustantivo.
//   4. PairValidationCombat — ¿coinciden? traducción, pasado o sinónimo.
//   5. OddOneOutCombat — el intruso (categoría, tiempo verbal, ortografía):
//      golpe crítico y explicación tras resolverlo.
//   6. LanguageChainCombat — dominó go→went→yesterday solo con relaciones
//      validadas; cada conexión golpea, la cadena completa remata.
//   7. SentenceCorrectionCombat — toca el error (golpe 1), elige la
//      corrección (golpe 2, mayor) y ves la oración correcta + explicación.
//   8. SentenceComboCombat — construye la oración: CADA palabra bien
//      colocada golpea al instante; completarla remata. Acepta variantes.
//   9. AudioMatchCombat — suena la palabra/frase real de kelo-audio y tocas
//      su significado; reescuchar es gratis y nunca suenan dos a la vez
//      (eso lo garantiza el cliente; aquí se valida la elección).
//  10. PowerClashCombat — CHOQUE DE PODERES como bloque especial una vez
//      por batalla: tablero de parejas con frente compartido; cada acierto
//      empuja el frente, el primero en conectar 3 gana el bonus de daño.
//
// COMBOS (tabla del prompt maestro): 1–2 ×1 · 3–4 ×1.15 · 5–7 ×1.30 ·
// 8–10 ×1.50 · 11+ ×1.75. Daño base experimental: 30 sobre 1000 HP
// (≈25 golpes con combo para el KO: da tiempo a rotar mecánicas y llegar
// al Choque; ajustable en el Combat Lab). Las
// mecánicas binarias o de pasos pequeños pegan menos por acierto (factor
// por mecánica); el intruso y la corrección pegan más. El servidor limita
// el ritmo a 1 acción/400 ms: adivinar no es gratis ni instantáneo.
// ============================================================================

/** Eventos del sistema unificado de impactos. */
export const COMBAT_EVENT_TYPES = Object.freeze([
  'COMBAT_HIT', 'COMBAT_MISS', 'COMBAT_CRITICAL', 'COMBAT_COMBO',
  'COMBAT_FINISHER', 'COMBAT_BLOCK', 'COMBAT_COUNTER', 'COMBAT_KO',
]);

/**
 * Rotación principal oficial V4.1 (fases de la batalla, en orden):
 *   1. ContinuousMatchCombat = Infinite Pairs (12 tarjetas, renovación en
 *      sitio de solo las 2 posiciones acertadas; variaciones EN↔ES, oración,
 *      pasado, sinónimo, antónimo, expresión).
 *   2. ComboConstructorCombat = dos oraciones simultáneas con banco
 *      compartido; tocar la palabra que sigue en la otra oración cambia de
 *      objetivo y golpea; completar una oración remata y entra otra.
 *   3. TranslationStrikeCombat = palabra EN grande + fonética + audio y 6
 *      traducciones ES; acierto = golpe y siguiente palabra al instante.
 * Ciclo 6 parejas → 2 oraciones → 8 traducciones hasta K.O. o 75 s.
 */
export const COMBAT_MECHANICS = Object.freeze([
  'ContinuousMatchCombat', 'ComboConstructorCombat', 'TranslationStrikeCombat',
]);

/**
 * Todas las mecánicas que el Combat Lab puede forzar: las 3 oficiales más
 * las de la fase 2 (fuera de la rotación principal, código vivo).
 */
export const LAB_MECHANICS = Object.freeze([
  'ContinuousMatchCombat', 'ComboConstructorCombat', 'TranslationStrikeCombat',
  'TargetEliminationCombat', 'SwipeClassificationCombat',
  'PairValidationCombat', 'OddOneOutCombat', 'LanguageChainCombat',
  'SentenceCorrectionCombat', 'SentenceComboCombat', 'AudioMatchCombat',
]);

/** Competencia que entrena cada mecánica (reconocer ≠ construir). */
export const COMBAT_COMPETENCE = Object.freeze({
  ContinuousMatchCombat: 'asociar',
  ComboConstructorCombat: 'construir',
  TranslationStrikeCombat: 'traducir',
  TargetEliminationCombat: 'reconocer',
  SwipeClassificationCombat: 'clasificar',
  PairValidationCombat: 'verificar',
  OddOneOutCombat: 'discriminar',
  LanguageChainCombat: 'relacionar',
  SentenceCorrectionCombat: 'corregir',
  SentenceComboCombat: 'construir',
  AudioMatchCombat: 'escuchar',
  PowerClashCombat: 'asociar',
});

/** Bloque especial del Choque (no rota: una vez por batalla). */
export const CLASH_MECHANIC = 'PowerClashCombat';

export const COMBAT_DEFAULTS = Object.freeze({
  version: 3,           // V4.1: rotación oficial de 3 mecánicas (capabilities)
  maxHp: 1000,          // vida simétrica PvP; calibrada por simulación
  // (scripts/simulate-combat-balance.mjs): ciclo perfecto ≈ K.O. justo,
  // jugador medio decide por vida o K.O. tardío, novato llega al Choque.
  baseDamage: 30,       // ancla = pareja (proporción V4: pareja 80 → 30)
  // Proporciones V4 escaladas ×0,375 sobre 1000 HP: traducción 65→24,
  // palabra colocada 45→17, remate de oración 170→64. Se derivan de
  // baseDamage para que el Lab pueda reescalar todo con un número.
  finisherDamage: 25,   // remate al cerrar bloque (solo mecánicas Lab)
  counterBonus: 15,     // PvP: el fallo abre ventana; el próximo golpe
  counterWindowMs: 2500, // rival dentro de la ventana pega +15 (sin
  // autodaño inmediato: un error no castiga dos veces)
  missSelfDamage: 23,   // solitario/IA (counterMode 'self-damage'): 60×0,375
  counterMode: 'counter-window', // 'counter-window' PvP · 'self-damage' solo
  binaryDamageFactor: 0.6, // clasificar/¿coinciden? pega menos: es binario
  minActionIntervalMs: 250, // ritmo máximo de acciones (ráfaga sin spam)
  criticalEvery: 5,     // cada 5 aciertos seguidos, el golpe es crítico
  criticalMult: 1.5,
  matchCards: 12,       // Infinite Pairs: 12 tarjetas = 6 parejas vivas
  matchBlockPairs: 6,   // fase 1: 6 parejas
  comboBlockSentences: 2, // fase 2: 2 oraciones completadas
  comboBankTiles: 12,   // banco compartido del Combo Constructor
  translationBlockHits: 8, // fase 3: 8 traducciones
  translationOptions: 6,
  targetCards: 12,      // tablero de objetivos (Lab)
  swipeBlockCards: 4,
  pairBlockCards: 4,
  oddBlockRounds: 3,
  chainBlockLinks: 4,
  correctionBlockHits: 4,
  buildBlockSentences: 2,
  audioBlockCards: 4,
  clashNeed: 3,         // aciertos para ganar el Choque
  clashBonus: 60,       // daño bonus al ganador del Choque
  clashAtBlock: 2,      // entre Combo y Translation del primer ciclo
  // (simulación: así lo ven el 100% medio/experto y ~50% novato; en el
  // bloque 3 el experto a veces ganaba por K.O. antes de verlo)
});

/** Daño base por acción oficial, derivado del ancla (proporciones V4). */
export function combatDamageTable(cfg) {
  const base = cfg.baseDamage;
  return {
    pair: base,
    translation: Math.max(1, Math.round(base * 65 / 80)),
    word: Math.max(1, Math.round(base * 45 / 80)),
    sentenceFinisher: Math.max(1, Math.round(base * 170 / 80)),
  };
}

/** Factor de daño por mecánica: pasos pequeños pegan menos por acierto. */
const DAMAGE_FACTOR = {
  SwipeClassificationCombat: 0.6,
  PairValidationCombat: 0.6,
  SentenceComboCombat: 0.6,   // cada palabra es un golpe, pero son muchas
  LanguageChainCombat: 0.8,
  OddOneOutCombat: 1.5,       // el intruso es golpe crítico por diseño
};

/** Multiplicador de combo V4: +0,15 cada 3 aciertos, techo ×1.8. */
export function comboMultiplier(combo) {
  if (combo <= 1) return 1;
  return Math.min(1.8, 1 + Math.floor((combo - 1) / 3) * 0.15);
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
 * Prepara ítems {id,en,es,kind} SIN ambigüedad: un texto es ambiguo si se
 * repite en el mismo idioma o aparece como inglés de uno y español de otro.
 * Esos ítems salen de parejas/categorías para que ningún tablero tenga dos
 * respuestas válidas. (Con las 721 quedan 560 palabras limpias, 543 con audio.)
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

/** Polisémicas frecuentes: fuera de Translation Strike sin contexto. */
const POLYSEMOUS = new Set([
  'right', 'can', 'watch', 'light', 'left', 'kind', 'mean', 'well', 'fair',
  'bank', 'match', 'play', 'change', 'point', 'case', 'state', 'stand',
  'turn', 'live', 'close', 'present', 'record', 'work', 'move', 'set',
  'run', 'head', 'hand', 'face', 'back', 'form', 'order', 'check', 'call',
]);

/**
 * Normaliza el contenido de combate (objeto fase 2 o array fase 1) en pools
 * listos para generar tableros. Cada pool curado se valida aquí: duplicados
 * y relaciones ambiguas se descartan, nunca se inventan.
 */
export function prepareCombatContent(content) {
  const isObj = content && !Array.isArray(content);
  const words721 = isObj ? (content.words ?? []) : [];
  const lessonWords = isObj ? (content.lessonWords ?? []) : [];
  const sentences = isObj ? (content.sentences ?? []) : [];
  const curated = isObj ? (content.curated ?? {}) : {};
  const legacy = Array.isArray(content) ? content : null;

  const wordItems = legacy
    ? legacy.filter((i) => i.kind !== 'sentence')
    : [...words721.map((w) => ({ ...w, kind: 'word' })),
       ...lessonWords.map((w) => ({ ...w, kind: 'word' }))];
  const sentenceItems = legacy
    ? legacy.filter((i) => i.kind === 'sentence')
    : sentences.map((s) => ({ ...s, kind: 'sentence' }));
  const pools = prepareCombatCorpus([...wordItems, ...sentenceItems]);
  // El audio vive en las fichas 721: solo palabras limpias con audio real.
  pools.audioWords = pools.words.filter((w) => w.audio);
  pools.byEn = new Map(pools.all.map((i) => [norm(i.en), i]));

  const pairList = (list, kind) => (list ?? [])
    .filter((p) => Array.isArray(p) && p[0] && p[1] && norm(p[0]) !== norm(p[1]))
    .map(([a, b], i) => ({
      id: `${kind}-${i}`, a: String(a), b: String(b),
      en: String(a), es: String(b), vocabId: `${kind}:${norm(a)}`,
    }));
  pools.verbs = (curated.verbs ?? [])
    .filter((v) => v?.base && v?.past && norm(v.base) !== norm(v.past))
    .map((v, i) => ({
      id: `verb-${i}`, a: v.base, b: v.past, en: v.base, es: v.es ?? v.base,
      vocabId: `verb:${norm(v.base)}`,
    }));
  pools.synonyms = pairList(curated.synonyms, 'syn');
  pools.antonyms = pairList(curated.antonyms, 'ant');
  pools.expressions = pairList(curated.expressions, 'expr');
  pools.categories = {};
  for (const [name, list] of Object.entries(curated.categories ?? {})) {
    const clean = [...new Set((list ?? []).map((w) => String(w).trim()).filter(Boolean))];
    if (clean.length >= 6) pools.categories[name] = clean;
  }
  pools.chains = (curated.chains ?? [])
    .filter((c) => Array.isArray(c) && c.length === 3 && c.every(Boolean));
  pools.corrections = (curated.corrections ?? [])
    .filter((c) => c?.wrong && Number.isInteger(c.errorIndex) && Array.isArray(c.options)
      && c.options.includes(c.correct) && c.fixed)
    .map((c, i) => ({ ...c, id: `corr-${i}` }));
  pools.builds = (curated.builds ?? [])
    .filter((b) => b?.es && b?.en && Array.isArray(b.alt) && b.alt.length)
    .map((b, i) => {
      // Una variante solo es alcanzable si usa EXACTAMENTE las palabras del
      // banco (mismo multiconjunto): las demás se descartan, no se prometen.
      const bank = b.en.split(/\s+/).map(norm).sort().join(' ');
      const alt = b.alt.filter((a) => a.split(/\s+/).map(norm).sort().join(' ') === bank);
      return { ...b, alt: alt.length ? alt : [b.en], id: `build-${i}` };
    });
  pools.misspellings = (curated.misspellings ?? [])
    .filter((m) => m?.wrong && m?.right && norm(m.wrong) !== norm(m.right));
  pools.verbBases = new Set(pools.verbs.map((v) => norm(v.a)));
  pools.verbPasts = new Set(pools.verbs.map((v) => norm(v.b)));
  pools.categoryWords = [...new Set(Object.values(pools.categories).flat())];
  // Grafo de equivalencias validadas (V4.1): sinónimos/antónimos curados.
  // Sirve para que ningún tablero tenga una segunda respuesta válida:
  // si «big» y «large» conviven, la traducción de uno podría valer para
  // el otro; si «hot↔cold» y «warm↔cool» conviven, hay parejas cruzadas.
  const graph = (pairs) => {
    const m = new Map();
    for (const { a, b } of pairs) {
      const na = norm(a); const nb = norm(b);
      if (!m.has(na)) m.set(na, new Set());
      if (!m.has(nb)) m.set(nb, new Set());
      m.get(na).add(nb); m.get(nb).add(na);
    }
    return m;
  };
  pools.synonymOf = graph(pools.synonyms);
  pools.antonymOf = graph(pools.antonyms);
  // Combo Constructor: oraciones curadas cortas (3–6 palabras) para que
  // dos misiones simultáneas quepan en el banco compartido de 12 fichas.
  pools.comboBuilds = pools.builds.filter((b) => {
    const n = b.en.split(/\s+/).length;
    return n >= 3 && n <= 6;
  });
  // Translation Strike: palabras limpias sin polisemia conocida (sin
  // contexto, «right» = correcto/derecha/derecho sería injusto).
  const withVoice = pools.words.filter(
    (w) => w.phonetic && w.audio && !POLYSEMOUS.has(norm(w.en)));
  pools.translationWords = withVoice.length >= 12 ? withVoice
    : pools.words.filter((w) => !POLYSEMOUS.has(norm(w.en)));
  return pools;
}

/** Mecánicas que el contenido realmente sostiene (sin datos no se promete).
 * Devuelve en orden LAB_MECHANICS; la rotación principal filtra las 3. */
export function availableMechanics(pools) {
  const out = ['ContinuousMatchCombat'];
  if (pools.comboBuilds?.length >= 6) out.push('ComboConstructorCombat');
  if (pools.translationWords?.length >= 12) out.push('TranslationStrikeCombat');
  out.push('TargetEliminationCombat', 'SwipeClassificationCombat',
    'PairValidationCombat');
  if (Object.keys(pools.categories).length >= 3 || pools.verbs.length >= 12
    || pools.misspellings.length >= 6) out.push('OddOneOutCombat');
  if (pools.chains.length >= 6) out.push('LanguageChainCombat');
  if (pools.corrections.length >= 6) out.push('SentenceCorrectionCombat');
  if (pools.builds.length >= 6) out.push('SentenceComboCombat');
  if (pools.audioWords.length >= 12) out.push('AudioMatchCombat');
  return LAB_MECHANICS.filter((m) => out.includes(m));
}

// ---------------------------------------------------------------------------
// Director V4.1 sin amnesia: ciclo fijo de fases oficiales (6 parejas →
// 2 oraciones → 8 traducciones) repetido hasta K.O./75 s, con el Choque
// insertado UNA vez tras el primer ciclo. Mismo orden para ambos (semilla).
// El estado de cada mecánica (tablero, misiones a medias, cursores de cola)
// se conserva entre fases en p._savedBoards: volver a una fase retoma
// donde quedó; vida y combo jamás se reinician al cambiar de fase.
// ---------------------------------------------------------------------------
export function buildBlockSequence(seed, count = 36, mechanics = COMBAT_MECHANICS, clashAt = COMBAT_DEFAULTS.clashAtBlock) {
  const list = mechanics?.length ? mechanics : [...COMBAT_MECHANICS];
  const seq = [];
  while (seq.length < count) seq.push(...list);
  const out = seq.slice(0, count);
  // Choque: evento especial único, solo en la rotación oficial completa.
  const official = COMBAT_MECHANICS.every((m) => list.includes(m));
  if (official && clashAt > 0 && clashAt < out.length) {
    out.splice(clashAt, 0, CLASH_MECHANIC);
  }
  return out.slice(0, count);
}

// ---------------------------------------------------------------------------
// Estado de UN jugador. Nace solo de (contenido, semilla, config): dos
// jugadores con la misma semilla reciben exactamente la misma secuencia.
// ---------------------------------------------------------------------------
// Modificadores RPG del Coliseo (Blueprint Maestro, fase 1): el servidor RPG
// ya capó la ventaja total (+40%); aquí solo se sanean rangos por defensa en
// profundidad. Sin mods (PvP normal) todo es 1: igualdad total, como siempre.
function sanitizeRpgMods(mods) {
  const clamp = (v, lo, hi, dflt) => (Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : dflt);
  const types = ['regeneracion', 'resurreccion', 'evasion', 'escudo', 'curacion', 'contraataque'];
  return {
    hpMult: clamp(mods?.hpMult, 0.5, 1.6, 1),
    dmgMult: clamp(mods?.dmgMult, 0.5, 1.6, 1),
    defMult: clamp(mods?.defMult, 0.5, 1.2, 1),
    special: types.includes(mods?.special?.type)
      ? { type: mods.special.type, value: clamp(mods.special.value, 0, 0.4, 0) }
      : null,
  };
}

function newPlayerCombat(pools, seed, cfg, sequence, rpgMods) {
  const mods = sanitizeRpgMods(rpgMods);
  const maxHp = Math.round(cfg.maxHp * mods.hpMult);
  const p = {
    hp: maxHp, maxHp, mods,
    shield: mods.special?.type === 'escudo' ? Math.round(maxHp * mods.special.value) : 0,
    resurrected: false,
    combo: 0, bestCombo: 0,
    hits: 0, misses: 0, actions: 0, damageDealt: 0, damageTaken: 0,
    blockIndex: 0, blockProgress: 0, mechanic: null, board: null,
    mastery: {}, // vocabId -> {mechanic: {hits, misses}} (dominio por competencia)
    practiced: [], mistakes: [], responseMsTotal: 0,
    lastActionAt: null,
    _rng: combatRng(seed),
    _seed: seed,
    _audioTokens: new Map(), // token opaco -> ruta real (solo servidor/Lab)
    _uid: 0,
    _queues: {},
    _savedBoards: {}, // director sin amnesia: tablero por mecánica
    counterWindowUntil: 0, // ventana de contraataque abierta por un fallo
    _variant: {}, // contador de variación por mecánica (offset sembrado abajo)
    _sequence: sequence,
  };
  // Offset de variantes por semilla: no todas las partidas abren igual.
  p._variant = {
    target: Math.floor(p._rng() * 4), swipe: Math.floor(p._rng() * 4),
  };
  startBlock(p, pools, cfg);
  return p;
}

const uid = (p) => `c${++p._uid}`;

/** Cola barajada de un pool; se rellena sola al agotarse. */
function drawFrom(p, poolName, pool, avoidIds = new Set(), avoidTexts = new Set()) {
  if (!pool?.length) return null;
  for (let tries = 0; tries < pool.length * 2; tries++) {
    if (!p._queues[poolName]?.length) p._queues[poolName] = shuffle(pool, p._rng);
    const item = p._queues[poolName].shift();
    if (avoidIds.has(item.id)) continue;
    const texts = [item.en, item.es, item.a, item.b].filter(Boolean).map(norm);
    if (texts.some((t) => avoidTexts.has(t))) continue;
    return item;
  }
  return pool.find((i) => !avoidIds.has(i.id)) ?? pool[0];
}

function drawItem(p, pools, poolName, avoidIds, avoidTexts) {
  const pool = pools[poolName]?.length ? pools[poolName] : pools.all;
  return drawFrom(p, poolName, pool, avoidIds, avoidTexts);
}

const boardTexts = (cards) => new Set(cards.filter(Boolean).map((c) => norm(c.text)));
const nextVariant = (p, key, variants) => variants[((p._variant[key] = (p._variant[key] ?? 0) + 1) - 1) % variants.length];

/** Fuentes de parejas del tablero continuo, según la variación del bloque. */
function matchVariants(pools) {
  const v = [{ key: 'words', pool: 'words', prompt: 'Empareja cada palabra con su traducción' }];
  if (pools.sentences.length >= 8) v.push({ key: 'sentences', pool: 'sentences', prompt: 'Empareja cada oración con su traducción' });
  if (pools.verbs.length >= 8) v.push({ key: 'past', pool: 'verbs', prompt: 'Empareja presente ↔ pasado (go ↔ went)' });
  if (pools.synonyms.length >= 8) v.push({ key: 'synonym', pool: 'synonyms', prompt: 'Empareja cada palabra con su sinónimo' });
  if (pools.antonyms.length >= 8) v.push({ key: 'antonym', pool: 'antonyms', prompt: 'Empareja cada palabra con su antónimo' });
  if (pools.expressions.length >= 8) v.push({ key: 'expression', pool: 'expressions', prompt: 'Completa la expresión (take ↔ care)' });
  return v;
}

/** Una pareja como dos tarjetas {a,b} con sus idiomas/etiquetas. */
function pairCards(p, variant, item) {
  if (variant === 'past' || variant === 'synonym' || variant === 'antonym' || variant === 'expression') {
    return [
      { uid: uid(p), pairId: item.id, text: item.a, lang: 'en', vocabId: item.vocabId ?? item.id, en: item.en, es: item.es },
      { uid: uid(p), pairId: item.id, text: item.b, lang: 'en', vocabId: item.vocabId ?? item.id, en: item.en, es: item.es },
    ];
  }
  return [
    { uid: uid(p), pairId: item.id, text: item.en, lang: 'en', vocabId: item.id, en: item.en, es: item.es },
    { uid: uid(p), pairId: item.id, text: item.es, lang: 'es', vocabId: item.id, en: item.en, es: item.es },
  ];
}

/**
 * ¿Crearía este ítem una segunda pareja válida con las tarjetas vivas?
 * (equivalencia semántica, no solo etiqueta: sinónimos/antónimos cruzados)
 */
function matchConflict(pools, variant, item, restCards) {
  if (!restCards.length) return false;
  if (variant === 'synonym' || variant === 'antonym') {
    const graph = variant === 'synonym' ? pools.synonymOf : pools.antonymOf;
    const mine = [norm(item.a), norm(item.b)];
    return restCards.some((c) => mine.some(
      (t) => graph?.get(t)?.has(norm(c.text))));
  }
  if (variant === 'words' || variant === 'sentences') {
    const syns = pools.synonymOf?.get(norm(item.en));
    if (!syns?.size) return false;
    return restCards.some((c) => syns.has(norm(c.en)));
  }
  return false;
}

/** Saca un ítem de parejas sin conflicto de equivalencia con el tablero. */
function drawMatchItem(p, pools, variant, restCards) {
  const usedIds = new Set(restCards.map((c) => c.pairId));
  const usedTexts = boardTexts(restCards);
  let item = null;
  for (let tries = 0; tries < 40; tries++) {
    item = drawItem(p, pools, variant.pool, usedIds, usedTexts);
    if (!item) break;
    if (!matchConflict(pools, variant.key, item, restCards)) return item;
    usedIds.add(item.id);
  }
  return item;
}

function buildMatchBoard(p, pools, cfg, clash = false) {
  const variants = matchVariants(pools);
  const v = clash ? variants[0] : variants[((p._variant.match = (p._variant.match ?? 0) + 1) - 1) % variants.length];
  const variant = variants.includes(v) ? v : variants[0];
  const pairs = Math.floor(cfg.matchCards / 2);
  const cards = [];
  for (let k = 0; k < pairs; k++) {
    const item = drawMatchItem(p, pools, variant, cards);
    cards.push(...pairCards(p, variant.key, item));
  }
  return {
    kind: clash ? 'clash' : 'match', variant: variant.key, pool: variant.pool,
    prompt: clash ? '⚡ CHOQUE DE PODERES: empareja y empuja el frente' : variant.prompt,
    cards: shuffle(cards, p._rng),
  };
}

function buildTargetBoard(p, pools, cfg) {
  const variants = [
    { cat: 'lang', target: 'en', prompt: 'Destruye todo lo que está en INGLÉS' },
    { cat: 'lang', target: 'es', prompt: 'Destruye todo lo que está en ESPAÑOL' },
  ];
  if (pools.words.length >= 4 && pools.sentences.length >= 4) {
    variants.push(
      { cat: 'kind', target: 'sentence', prompt: 'Destruye todas las ORACIONES' },
      { cat: 'kind', target: 'word', prompt: 'Destruye todas las PALABRAS sueltas' },
    );
  }
  const catNames = Object.keys(pools.categories);
  if (catNames.length >= 3) variants.push({ cat: 'semantic', prompt: null });
  if (pools.verbs.length >= 12) variants.push({ cat: 'past', target: 'past', prompt: 'Destruye todos los verbos en PASADO' });
  const v = nextVariant(p, 'target', variants) ?? variants[0];
  const total = cfg.targetCards;
  const nTargets = 3 + Math.floor(p._rng() * 2); // 3–4 objetivos (bloque corto)
  const cards = []; const usedTexts = new Set();

  if (v.cat === 'semantic') {
    const name = catNames[Math.floor(p._rng() * catNames.length)];
    const mine = shuffle(pools.categories[name], p._rng);
    const others = shuffle(semanticDistractors(pools, name), p._rng);
    for (let k = 0; k < nTargets && k < mine.length; k++) {
      cards.push({ uid: uid(p), text: mine[k], vocabId: `cat:${norm(mine[k])}`, en: mine[k], es: name, isTarget: true, alive: true });
      usedTexts.add(norm(mine[k]));
    }
    for (const w of others) {
      if (cards.length >= total) break;
      if (usedTexts.has(norm(w))) continue;
      cards.push({ uid: uid(p), text: w, vocabId: `cat:${norm(w)}`, en: w, es: name, isTarget: false, alive: true });
      usedTexts.add(norm(w));
    }
    return finishTarget(p, cards, `Destruye todo lo de: ${name.toUpperCase()}`);
  }
  if (v.cat === 'past') {
    const verbs = shuffle(pools.verbs, p._rng);
    for (let k = 0; k < nTargets; k++) {
      const verb = verbs[k];
      cards.push({ uid: uid(p), text: verb.b, vocabId: verb.vocabId, en: verb.a, es: verb.es, isTarget: true, alive: true });
      usedTexts.add(norm(verb.b));
    }
    for (let k = nTargets; cards.length < total && k < verbs.length; k++) {
      const verb = verbs[k];
      if (usedTexts.has(norm(verb.a)) || pools.verbPasts.has(norm(verb.a))) continue;
      cards.push({ uid: uid(p), text: verb.a, vocabId: verb.vocabId, en: verb.a, es: verb.es, isTarget: false, alive: true });
      usedTexts.add(norm(verb.a));
    }
    return finishTarget(p, cards, v.prompt);
  }
  const usedIds = new Set();
  const makeCard = (isTarget) => {
    for (let tries = 0; tries < 80; tries++) {
      const item = drawItem(p, pools, 'all', usedIds, usedTexts);
      const lang = p._rng() < 0.5 ? 'en' : 'es';
      const value = v.cat === 'lang' ? lang : (item.kind === 'sentence' ? 'sentence' : 'word');
      if ((value === v.target) !== isTarget) continue;
      if (usedTexts.has(norm(item[lang]))) continue;
      usedIds.add(item.id); usedTexts.add(norm(item[lang]));
      return {
        uid: uid(p), text: item[lang], lang, vocabId: item.id,
        en: item.en, es: item.es, isTarget, alive: true,
      };
    }
    return null;
  };
  for (let k = 0; k < nTargets; k++) { const c = makeCard(true); if (c) cards.push(c); }
  while (cards.length < total) { const c = makeCard(false); if (!c) break; cards.push(c); }
  return finishTarget(p, cards, v.prompt);
}

function finishTarget(p, cards, prompt) {
  const shuffled = shuffle(cards, p._rng);
  const goal = shuffled.filter((c) => c.isTarget).length;
  return { kind: 'target', prompt, cards: shuffled, targetsLeft: goal, goal };
}

function swipeVariants(pools) {
  const v = [
    { cat: 'lang', left: 'es', right: 'en', leftLabel: 'ESPAÑOL', rightLabel: 'ENGLISH', prompt: '¿En qué idioma está?' },
    { cat: 'kind', left: 'word', right: 'sentence', leftLabel: 'PALABRA', rightLabel: 'ORACIÓN', prompt: '¿Palabra u oración?' },
  ];
  if (pools.verbs.length >= 12) {
    v.push({ cat: 'tense', left: 'present', right: 'past', leftLabel: 'PRESENTE', rightLabel: 'PASADO', prompt: '¿Presente o pasado?' });
    v.push({ cat: 'pos', left: 'verb', right: 'noun', leftLabel: 'VERBO', rightLabel: 'SUSTANTIVO', prompt: '¿Verbo o sustantivo?' });
  }
  return v;
}

function nextSwipeCard(p, pools, v) {
  if (v.cat === 'tense') {
    const verb = drawFrom(p, 'verbs', pools.verbs);
    const past = p._rng() < 0.5;
    return {
      uid: uid(p), text: past ? verb.b : verb.a, vocabId: verb.vocabId,
      en: verb.a, es: verb.es, answer: past ? 'past' : 'present',
    };
  }
  if (v.cat === 'pos') {
    const AMBIGUOUS_POS = new Set(['work','cook','fish','duck','dress','train','bill','cost','price','change','hand','head','eye','room','home','house','table','chair','bed','hat','coat','baby','child','mother','father','sister','brother','today','morning','night','food','drink']);
    const nouns = pools.categoryWords.filter((w) => !pools.verbBases.has(norm(w)) && !AMBIGUOUS_POS.has(norm(w)));
    if (p._rng() < 0.5 || !nouns.length) {
      const verb = drawFrom(p, 'verbs', pools.verbs);
      return { uid: uid(p), text: verb.a, vocabId: verb.vocabId, en: verb.a, es: verb.es, answer: 'verb' };
    }
    const noun = nouns[Math.floor(p._rng() * nouns.length)];
    return { uid: uid(p), text: noun, vocabId: `cat:${norm(noun)}`, en: noun, es: noun, answer: 'noun' };
  }
  const item = drawItem(p, pools, 'all');
  const lang = p._rng() < 0.5 ? 'en' : 'es';
  const answer = v.cat === 'lang' ? lang : (item.kind === 'sentence' ? 'sentence' : 'word');
  return { uid: uid(p), text: item[lang], lang, vocabId: item.id, en: item.en, es: item.es, answer };
}

function nextPairValCard(p, pools) {
  const b = p.board;
  let valid = p._rng() < 0.5;
  if (b && b.lastValid === valid && b.runSame >= 3) valid = !valid;
  const modes = ['translation'];
  if (pools.verbs.length >= 8) modes.push('past');
  if (pools.synonyms.length >= 8) modes.push('synonym');
  const mode = modes[Math.floor(p._rng() * modes.length)];
  let card;
  if (mode === 'past' || mode === 'synonym') {
    const pool = mode === 'past' ? pools.verbs : pools.synonyms;
    const item = drawFrom(p, mode === 'past' ? 'verbs' : 'synonyms', pool);
    let other = item;
    if (!valid) {
      other = drawFrom(p, mode === 'past' ? 'verbs' : 'synonyms', pool,
        new Set([item.id]), new Set([norm(item.a), norm(item.b)])) ?? item;
      if (other.id === item.id) valid = true;
    }
    card = {
      uid: uid(p), a: item.a, b: other.b, valid, vocabId: item.vocabId,
      en: item.en, es: item.es,
      prompt: mode === 'past' ? '¿Es ese su pasado?' : '¿Son sinónimos?',
    };
  } else {
    const item = drawItem(p, pools, 'all');
    const enFirst = p._rng() < 0.5;
    let other = item;
    if (!valid) {
      const poolName = item.kind === 'sentence' ? 'sentences' : 'words';
      other = drawItem(p, pools, pools[poolName]?.length >= 4 ? poolName : 'all',
        new Set([item.id]), new Set([norm(item.en), norm(item.es)])) ?? item;
      if (other.id === item.id) valid = true;
    }
    card = {
      uid: uid(p), a: enFirst ? item.en : item.es, b: enFirst ? other.es : other.en,
      valid, vocabId: item.id, en: item.en, es: item.es, prompt: '¿Coinciden?',
    };
  }
  if (b) { b.runSame = b.lastValid === valid ? b.runSame + 1 : 1; b.lastValid = valid; }
  return card;
}

/** Categorías que se pisan semánticamente: sus palabras no sirven de
 * intruso/distractor entre sí (fish es animal y comida; egg, parecido). */
const RELATED_CATEGORIES = {
  animales: ['comida'], comida: ['animales'],
  casa: ['familia'], familia: ['casa'],
  trabajo: ['dinero'], dinero: ['trabajo'],
};
function semanticDistractors(pools, name) {
  const banned = new Set([
    ...(pools.categories[name] ?? []),
    ...(RELATED_CATEGORIES[name] ?? []).flatMap((n) => pools.categories[n] ?? []),
  ]);
  return pools.categoryWords.filter((w) => !banned.has(w));
}

function nextOddRound(p, pools) {
  const modes = [];
  if (Object.keys(pools.categories).length >= 3) modes.push('category');
  if (pools.verbs.length >= 12) modes.push('tense');
  if (pools.misspellings.length >= 6) modes.push('spelling');
  const mode = modes[Math.floor(p._rng() * modes.length)] ?? 'category';
  let cards = []; let explain = ''; let prompt = 'Elimina el intruso';
  if (mode === 'category') {
    const names = Object.keys(pools.categories);
    const name = names[Math.floor(p._rng() * names.length)];
    const mine = shuffle(pools.categories[name], p._rng).slice(0, 5);
    const others = semanticDistractors(pools, name);
    const intruder = others[Math.floor(p._rng() * others.length)];
    cards = [...mine.map((w) => ({ text: w, odd: false })),
             { text: intruder, odd: true }];
    explain = `«${intruder}» no es de ${name}; los demás sí.`;
    prompt = `Elimina el intruso: todo es de ${name} menos uno`;
  } else if (mode === 'tense') {
    const pastRound = p._rng() < 0.5;
    const verbs = shuffle(pools.verbs, p._rng).slice(0, 6);
    // La MAYORÍA manda el enunciado: si la ronda es de pasados, cinco
    // tarjetas van en pasado (v.b) y solo el intruso (i===0) en presente
    // (v.a); si es de presentes, al revés. (Antes el ternario estaba
    // invertido y el enunciado describía lo contrario del tablero.)
    cards = verbs.map((v, i) => ({
      text: i === 0
        ? (pastRound ? v.a : v.b)   // intruso: tiempo contrario a la mayoría
        : (pastRound ? v.b : v.a),  // mayoría: el tiempo que anuncia el prompt
      odd: i === 0,
    }));
    explain = pastRound
      ? `«${verbs[0].a}» está en presente; los demás en pasado.`
      : `«${verbs[0].b}» está en pasado; los demás en presente.`;
    prompt = pastRound ? 'Elimina el intruso: todo está en pasado menos uno'
      : 'Elimina el intruso: todo está en presente menos uno';
  } else {
    const rights = shuffle(pools.misspellings, p._rng).slice(0, 6);
    cards = rights.map((m, i) => ({ text: i === 0 ? m.wrong : m.right, odd: i === 0 }));
    explain = `«${rights[0].wrong}» está mal escrita: es «${rights[0].right}».`;
    prompt = 'Elimina el intruso: una palabra está mal escrita';
  }
  return {
    kind: 'odd', prompt, explain,
    cards: shuffle(cards, p._rng).map((c) => ({
      uid: uid(p), text: c.text, isOdd: c.odd, vocabId: `odd:${norm(c.text)}`,
      en: c.text, es: explain,
    })),
  };
}

function nextChainStep(p, pools, board) {
  // Distractores: formas verbales de otras cadenas. Nunca un objeto que
  // pudiera encajar («ate → dinner» sería válido y rompería el dominó).
  const chain = board.chain;
  const step = board.built.length; // 1 = buscar el medio, 2 = buscar el final
  const correct = chain[step];
  const decoys = new Set();
  const verbForms = pools.chains.flatMap((c) => [c[0], c[1]]);
  // Paso 1: formas verbales (hay que saber la conjugación). Paso 2: mezcla
  // de formas verbales y sustantivos de categorías, para que la respuesta
  // no sea simplemente «la única que no es verbo».
  const source = step === 1 ? verbForms
    : [...shuffle(verbForms, p._rng).slice(0, 2),
       ...shuffle(pools.categoryWords, p._rng).slice(0, 6),
       ...shuffle(verbForms, p._rng).slice(0, 2)];
  for (const w of shuffle(source, p._rng)) {
    if (decoys.size >= 5) break;
    if (norm(w) === norm(correct) || board.built.some((x) => norm(x) === norm(w))) continue;
    decoys.add(w);
  }
  const options = shuffle([correct, ...decoys], p._rng)
    .map((text) => ({ uid: uid(p), text, isNext: norm(text) === norm(correct) }));
  return options;
}

function startChain(p, pools) {
  const chain = drawFrom(p, 'chains', pools.chains.map((c, i) => ({ id: `chain-${i}`, c })))?.c
    ?? pools.chains[0];
  const board = {
    kind: 'chain', prompt: 'Dominó: sigue la cadena', chain,
    built: [chain[0]], options: [], vocabId: `chain:${norm(chain[0])}`,
    en: chain.join(' → '), es: chain.join(' → '),
  };
  board.options = nextChainStep(p, pools, board);
  return board;
}

function startCorrection(p, pools) {
  const item = drawFrom(p, 'corrections', pools.corrections);
  const words = item.wrong.split(/\s+/);
  return {
    kind: 'correction', prompt: 'Toca la palabra con el error', item,
    stage: 'find',
    words: words.map((text, i) => ({ uid: uid(p), text, index: i, isError: i === item.errorIndex })),
    options: [],
    vocabId: item.id, en: item.fixed, es: item.explain,
  };
}

function startBuild(p, pools, item = null) {
  item = item ?? drawFrom(p, 'builds', pools.builds);
  const words = item.en.split(/\s+/);
  return {
    kind: 'build', prompt: `Construye: «${item.es}»`, item,
    built: [], // textos ya colocados, en orden
    bank: shuffle(words, p._rng).map((text) => ({ uid: uid(p), text, used: false })),
    vocabId: item.id, en: item.en, es: item.es,
  };
}

/** Token opaco de audio: la vista pública jamás lleva la ruta del mp3
 * (el nombre del archivo ES la palabra: en/kill.mp3 filtraría la respuesta).
 * El servidor resuelve token→ruta; el Lab lo resuelve desde el motor local. */
function audioToken(seed, uidValue, path) {
  let h1 = 0x811c9dc5; let h2 = 0x01000193;
  const str = `${seed}:${uidValue}:${path}`;
  for (let i = 0; i < str.length; i++) {
    h1 = Math.imul(h1 ^ str.charCodeAt(i), 0x01000193) >>> 0;
    h2 = Math.imul(h2 + str.charCodeAt(i), 0x85ebca6b) >>> 0;
  }
  return `a${h1.toString(16).padStart(8, '0')}${h2.toString(16).padStart(8, '0')}`;
}

function nextAudioCard(p, pools) {
  const item = drawFrom(p, 'audioWords', pools.audioWords);
  const phraseRound = item.audioPhrase && item.phraseEs && p._rng() < 0.35;
  const correctText = phraseRound ? item.phraseEs : item.es;
  const options = [{ uid: uid(p), text: correctText, isCorrect: true }];
  const used = new Set([norm(correctText)]);
  for (let tries = 0; tries < 80 && options.length < 6; tries++) {
    const other = drawFrom(p, 'audioWords', pools.audioWords);
    const text = phraseRound ? other.phraseEs : other.es;
    if (!text || used.has(norm(text))) continue;
    used.add(norm(text));
    options.push({ uid: uid(p), text, isCorrect: false });
  }
  const cardUid = uid(p);
  const audioPath = phraseRound ? item.audioPhrase : item.audio;
  const token = audioToken(p._seed ?? 0, cardUid, audioPath);
  p._audioTokens?.set(token, audioPath);
  return {
    uid: cardUid,
    audio: token, // opaco: ver audioToken()
    phrase: !!phraseRound,
    options: shuffle(options, p._rng),
    vocabId: item.id, en: phraseRound ? item.phrase : item.en, es: correctText,
  };
}

// ---------------------------------------------------------------------------
// Combo Constructor V4.1: DOS oraciones simultáneas, banco compartido.
// Cada palabra bien colocada golpea; completar remata (170 proporcional) y
// entra otra oración en su lugar conservando el progreso de la otra y las
// posiciones de las fichas que siguen necesarias (reconciliación por
// cantidad: dos «I» necesarias = dos fichas consumibles; nunca falta una
// requerida). Tocar la palabra que sigue en la OTRA oración no es error:
// cambia de objetivo y conecta el golpe.
// ---------------------------------------------------------------------------
function comboMission(p, pools, avoidIds = new Set()) {
  const item = drawFrom(p, 'comboBuilds', pools.comboBuilds, avoidIds)
    ?? drawFrom(p, 'builds', pools.builds, avoidIds);
  return {
    uid: uid(p), item, built: [], vocabId: item.id,
    prompt: item.es, en: item.en, es: item.es,
  };
}

/** ¿Encaja `text` como siguiente palabra de la misión (alguna variante)? */
function comboFits(mission, text) {
  const prefix = [...mission.built, text];
  return mission.item.alt.some((alt) => {
    const words = alt.split(/\s+/);
    return prefix.length <= words.length
      && prefix.every((w, i) => norm(words[i]) === norm(w));
  });
}
function comboCompletes(mission, text) {
  const prefix = [...mission.built, text];
  return mission.item.alt.some((alt) => {
    const words = alt.split(/\s+/);
    return words.length === prefix.length
      && prefix.every((w, i) => norm(words[i]) === norm(w));
  });
}

/** Multiconjunto de palabras aún necesarias (total − ya colocadas). */
function comboRequired(board) {
  const need = new Map();
  for (const m of board.missions) {
    for (const w of m.item.en.split(/\s+/)) {
      need.set(norm(w), (need.get(norm(w)) ?? 0) + 1);
    }
    for (const w of m.built) need.set(norm(w), need.get(norm(w)) - 1);
  }
  for (const [k, v] of need) if (v <= 0) need.delete(k);
  return need;
}

/**
 * Reconcilia el banco: garantiza fichas para todo lo requerido (en huecos
 * libres, sin mover las vivas) y rellena huecos con distractores de otras
 * oraciones curadas que no encajen como siguiente palabra de ninguna
 * misión (un distractor que encaja sería una respuesta válida oculta).
 */
function reconcileComboBank(p, pools, board, cfg) {
  const need = comboRequired(board);
  const have = new Map();
  for (const t of board.bank) {
    if (t && !t.used) have.set(norm(t.text), (have.get(norm(t.text)) ?? 0) + 1);
  }
  const slots = Math.max(cfg.comboBankTiles,
    [...need.values()].reduce((a, b) => a + b, 0));
  while (board.bank.length < slots) board.bank.push(null);
  const freeSlot = () => board.bank.findIndex((t) => !t || t.used);
  for (const [word, count] of need) {
    let missing = count - (have.get(word) ?? 0);
    while (missing > 0) {
      const i = freeSlot();
      if (i < 0) { board.bank.push(null); continue; }
      // Texto con la capitalización de la oración que lo necesita.
      const src = board.missions.flatMap((m) => m.item.en.split(/\s+/))
        .find((w) => norm(w) === word) ?? word;
      board.bank[i] = { uid: uid(p), text: src, used: false, eliminated: false };
      missing--;
    }
  }
  // Distractores: palabras de otras construcciones, nunca requeridas ni
  // encajables ahora; sin repetir texto vivo.
  const liveTexts = new Set(board.bank.filter((t) => t && !t.used)
    .map((t) => norm(t.text)));
  const distractorPool = shuffle(
    [...new Set(pools.builds.flatMap((b) => b.en.split(/\s+/)))], p._rng);
  for (let i = 0; i < board.bank.length; i++) {
    if (board.bank[i] && !board.bank[i].used) continue;
    const word = distractorPool.find((w) => !liveTexts.has(norm(w))
      && !need.has(norm(w))
      && !board.missions.some((m) => comboFits(m, w)));
    if (!word) { board.bank[i] = null; continue; }
    board.bank[i] = { uid: uid(p), text: word, used: false, eliminated: false };
    liveTexts.add(norm(word));
  }
  board.bank = board.bank.filter(Boolean);
  return board;
}

function startCombo(p, pools, cfg) {
  const m1 = comboMission(p, pools);
  const m2 = comboMission(p, pools, new Set([m1.item.id]));
  const board = {
    kind: 'combo',
    prompt: 'Elige una frase y construye tu ataque',
    missions: [m1, m2], active: 0, bank: [],
    vocabId: m1.vocabId, en: m1.en, es: m1.es,
  };
  reconcileComboBank(p, pools, board, cfg);
  board.bank = shuffle(board.bank, p._rng);
  return board;
}

// ---------------------------------------------------------------------------
// Translation Strike V4.1: palabra EN grande + fonética + audio real de
// kelo-audio (token opaco) y 6 traducciones ES. Distractores de la misma
// zona cuando se puede, jamás sinónimos de la respuesta ni polisémicas
// como prompt. Acierto = golpe y siguiente palabra inmediata; el error
// revela la correcta (micro-feedback) y también avanza: ráfaga sin espera.
// ---------------------------------------------------------------------------
function nextTranslationCard(p, pools, cfg) {
  const item = drawFrom(p, 'translationWords', pools.translationWords)
    ?? drawFrom(p, 'words', pools.words);
  const syns = pools.synonymOf?.get(norm(item.en)) ?? new Set();
  const options = [{ uid: uid(p), text: item.es, isCorrect: true }];
  const used = new Set([norm(item.es)]);
  const tryPool = (list) => {
    for (let tries = 0; tries < 90 && options.length < cfg.translationOptions; tries++) {
      const other = drawFrom(p, 'translationWords', list);
      if (!other || other.id === item.id) continue;
      if (used.has(norm(other.es)) || syns.has(norm(other.en))) continue;
      used.add(norm(other.es));
      options.push({ uid: uid(p), text: other.es, isCorrect: false });
    }
  };
  // Primero misma zona (distractores semánticamente cercanos), luego resto.
  tryPool(pools.translationWords.filter((w) => w.zone && w.zone === item.zone));
  if (options.length < cfg.translationOptions) tryPool(pools.translationWords);
  const cardUid = uid(p);
  let audio = null;
  if (item.audio) {
    audio = audioToken(p._seed ?? 0, cardUid, item.audio);
    p._audioTokens?.set(audio, item.audio);
  }
  return {
    uid: cardUid, vocabId: item.id, en: item.en, es: item.es,
    phonetic: item.phonetic ?? null, audio,
    options: shuffle(options, p._rng),
  };
}

function startTranslation(p, pools, cfg) {
  return {
    kind: 'translation',
    prompt: 'Traduce y conecta el golpe',
    card: nextTranslationCard(p, pools, cfg),
  };
}

/** Construye el tablero del bloque actual según la mecánica que toca. */
function startBlock(p, pools, cfg) {
  const next = p._sequence[p.blockIndex % p._sequence.length];
  // Director sin amnesia: guarda el tablero saliente y retoma el entrante
  // tal como quedó (misiones a medias, tablero de parejas, pregunta viva).
  if (p.board && p.mechanic && p.mechanic !== next
    && COMBAT_MECHANICS.includes(p.mechanic)) {
    p._savedBoards[p.mechanic] = p.board;
  }
  p.mechanic = next;
  p.blockProgress = 0;
  // Lab (una sola mecánica): tablero continuo, salvo Objetivos agotado:
  // al destruir todos los blancos entra un tablero nuevo (sin esto la
  // mecánica forzada sola quedaba muerta tras el primer bloque).
  if (p.board && p._sequence.length === 1
    && !(p.board.kind === 'target' && p.board.targetsLeft <= 0)) return;
  if (p._savedBoards[next]) {
    p.board = p._savedBoards[next];
    delete p._savedBoards[next];
    return;
  }
  switch (p.mechanic) {
    case 'ContinuousMatchCombat':
      p.board = buildMatchBoard(p, pools, cfg);
      break;
    case 'ComboConstructorCombat':
      p.board = startCombo(p, pools, cfg);
      break;
    case 'TranslationStrikeCombat':
      p.board = startTranslation(p, pools, cfg);
      break;
    case CLASH_MECHANIC:
      p.board = buildMatchBoard(p, pools, cfg, true);
      break;
    case 'TargetEliminationCombat':
      p.board = buildTargetBoard(p, pools, cfg);
      break;
    case 'SwipeClassificationCombat': {
      const variants = swipeVariants(pools);
      const v = nextVariant(p, 'swipe', variants);
      p.board = { kind: 'swipe', ...v, card: nextSwipeCard(p, pools, v) };
      break;
    }
    case 'PairValidationCombat':
      p.board = { kind: 'pairval', prompt: '¿Coinciden?', card: null, lastValid: null, runSame: 0 };
      p.board.card = nextPairValCard(p, pools);
      p.board.prompt = p.board.card.prompt;
      break;
    case 'OddOneOutCombat':
      p.board = nextOddRound(p, pools);
      break;
    case 'LanguageChainCombat':
      p.board = startChain(p, pools);
      break;
    case 'SentenceCorrectionCombat':
      p.board = startCorrection(p, pools);
      break;
    case 'SentenceComboCombat': {
      // Meta del bloque: las palabras de N oraciones ya sorteadas (cada
      // palabra golpea; la cola garantiza que la meta es alcanzable).
      const items = Array.from({ length: cfg.buildBlockSentences },
        () => drawFrom(p, 'builds', pools.builds));
      p.board = startBuild(p, pools, items[0]);
      p.board.queue = items.slice(1);
      p.board.goalHits = items.reduce((n, b) => n + b.en.split(/\s+/).length, 0);
      break;
    }
    case 'AudioMatchCombat':
      p.board = { kind: 'audio', prompt: 'Escucha y toca el significado', card: nextAudioCard(p, pools) };
      break;
    default:
      p.mechanic = 'ContinuousMatchCombat';
      p.board = buildMatchBoard(p, pools, cfg);
  }
}

/** ¿Cuántas acciones correctas cierran el bloque actual? */
function blockGoal(p, cfg) {
  switch (p.mechanic) {
    case 'ContinuousMatchCombat': return cfg.matchBlockPairs;
    case 'ComboConstructorCombat': return cfg.comboBlockSentences;
    case 'TranslationStrikeCombat': return cfg.translationBlockHits;
    case CLASH_MECHANIC: return cfg.clashNeed;
    case 'TargetEliminationCombat': return p.board.goal;
    case 'SwipeClassificationCombat': return cfg.swipeBlockCards;
    case 'PairValidationCombat': return cfg.pairBlockCards;
    case 'OddOneOutCombat': return cfg.oddBlockRounds;
    case 'LanguageChainCombat': return cfg.chainBlockLinks;
    case 'SentenceCorrectionCombat': return cfg.correctionBlockHits;
    case 'SentenceComboCombat': return p.board.goalHits;
    case 'AudioMatchCombat': return cfg.audioBlockCards;
    default: return cfg.matchBlockPairs;
  }
}

// ---------------------------------------------------------------------------
// La batalla: dos jugadores, una semilla, un registro de eventos.
// ---------------------------------------------------------------------------
export function createCombatBattle(content, { seed = 1, config = {} } = {}) {
  const cfg = { ...COMBAT_DEFAULTS, ...config };
  const pools = prepareCombatContent(content);
  if (pools.all.length < 8 || (pools.words.length < 6 && pools.sentences.length < 6)) {
    const e = new Error('Corpus insuficiente para el combate.');
    e.code = 'corpus_insuficiente';
    throw e;
  }
  const available = availableMechanics(pools);
  // Rotación principal V4.1: solo las 3 oficiales que el contenido sostiene.
  // config.mechanics (Lab/tests) puede pedir otra lista explícita.
  const mechanics = (cfg.mechanics?.length
    ? cfg.mechanics.filter((m) => available.includes(m))
    : COMBAT_MECHANICS.filter((m) => available.includes(m)));
  const sequence = buildBlockSequence(seed, 36, mechanics.length ? mechanics : available,
    cfg.mechanics?.length ? 0 : cfg.clashAtBlock);
  // Coliseo: config.rpgMods {host, guest} activa equipo/atributos. El PvP
  // normal no pasa rpgMods y la batalla es idéntica a la de siempre.
  const mk = (role) => newPlayerCombat(pools, seed, cfg, sequence, cfg.rpgMods?.[role]);
  return {
    version: cfg.version, seed, config: cfg, pools, sequence, mechanics,
    players: { host: mk('host'), guest: mk('guest') },
    _specialRng: combatRng((seed ^ 0x9e3779b9) >>> 0), // evasión sin tocar los tableros
    // CHOQUE: frente compartido (>0 empuja hacia guest, <0 hacia host).
    clash: { front: 0, hits: { host: 0, guest: 0 }, winner: null, bonusPaid: false },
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
 * eventos. Acción inválida NO daña ni rompe combo. Idempotencia: repetir el
 * mismo actionId devuelve el resultado guardado sin doble impacto.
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
      competence: COMBAT_COMPETENCE[me.mechanic] ?? null,
      responseTimeMs, at: nowMs, ...extra,
    };
    battle.events.push(ev);
    if (battle.events.length > 200) battle.events.splice(0, battle.events.length - 200);
    events.push(ev);
    return ev;
  };
  const dealDamage = (amount) => {
    // Coliseo: daño del atacante × defensa del rival (mods ya capados en el
    // servidor RPG). En PvP normal ambos multiplicadores son 1.
    let scaled = Math.round(amount * me.mods.dmgMult * rival.mods.defMult);
    // Evasión: el rival esquiva el golpe entero (rng de batalla, sembrado).
    if (scaled > 0 && rival.mods.special?.type === 'evasion'
      && battle._specialRng() < rival.mods.special.value) {
      emit('COMBAT_BLOCK', { damage: 0, impactType: 'evasion', rivalHp: rival.hp });
      return 0;
    }
    // Escudo: absorbe daño antes de tocar la vida.
    if (scaled > 0 && rival.shield > 0) {
      const absorbed = Math.min(rival.shield, scaled);
      rival.shield -= absorbed;
      scaled -= absorbed;
      emit('COMBAT_BLOCK', { damage: 0, impactType: 'shield', absorbed, rivalHp: rival.hp });
    }
    const dealt = Math.min(scaled, rival.hp);
    rival.hp = Math.max(0, rival.hp - dealt);
    rival.damageTaken += dealt;
    me.damageDealt += dealt;
    // Contraataque: el rival devuelve una fracción del daño recibido.
    if (dealt > 0 && rival.mods.special?.type === 'contraataque' && rival.hp > 0) {
      const reflect = Math.min(me.hp, Math.round(dealt * rival.mods.special.value));
      if (reflect > 0) {
        me.hp = Math.max(0, me.hp - reflect);
        me.damageTaken += reflect;
        rival.damageDealt += reflect;
        emit('COMBAT_COUNTER', { damage: reflect, role: rivalRole, impactType: 'rpg-counter' });
      }
    }
    // Resurrección: una sola vez, con fracción de la vida máxima.
    if (rival.hp <= 0 && rival.mods.special?.type === 'resurreccion' && !rival.resurrected) {
      rival.resurrected = true;
      rival.hp = Math.max(1, Math.round(rival.maxHp * rival.mods.special.value));
      emit('COMBAT_COUNTER', { damage: 0, role: rivalRole, impactType: 'resurrection', rivalHp: rival.hp });
    }
    return dealt;
  };

  let damage = 0;
  if (verdict.correct) {
    me.hits++;
    me.combo++;
    me.bestCombo = Math.max(me.bestCombo, me.combo);
    const comboCritical = me.combo % cfg.criticalEvery === 0;
    const critical = comboCritical || verdict.critical;
    const factor = verdict.damageFactor ?? DAMAGE_FACTOR[me.mechanic] ?? 1;
    const base = verdict.baseDamage ?? cfg.baseDamage * factor;
    damage = dealDamage(Math.round(base
      * comboMultiplier(me.combo) * (comboCritical ? cfg.criticalMult : 1)));
    emit(critical ? 'COMBAT_CRITICAL' : 'COMBAT_HIT', {
      damage, combo: me.combo, impactType: critical ? 'critical' : 'normal',
      multiplier: comboMultiplier(me.combo), rivalHp: rival.hp,
    });
    if (me.combo >= 3) emit('COMBAT_COMBO', { combo: me.combo, multiplier: comboMultiplier(me.combo) });
    if (me.counterWindowUntil > nowMs && rival.hp > 0) {
      me.counterWindowUntil = 0;
      const bonus = dealDamage(cfg.counterBonus);
      damage += bonus;
      emit('COMBAT_COUNTER', {
        damage: bonus, combo: me.combo, impactType: 'counter', rivalHp: rival.hp,
      });
    }
    recordMastery(me, verdict.vocabId, me.mechanic, true);
    // Especiales de aguante del Coliseo: regeneración por acierto y curación
    // al encadenar combos de 5 (nunca por encima de la vida máxima).
    if (me.mods.special?.type === 'regeneracion' && me.hp > 0) {
      me.hp = Math.min(me.maxHp, me.hp + Math.round(me.maxHp * me.mods.special.value * 0.2));
    }
    if (me.mods.special?.type === 'curacion' && me.combo % 5 === 0 && me.hp > 0) {
      me.hp = Math.min(me.maxHp, me.hp + Math.round(me.maxHp * me.mods.special.value));
    }
    // Remate parcial (cadena/oración completada) sin cerrar el bloque.
    if (verdict.bonusDamage && rival.hp > 0) {
      const bonus = dealDamage(verdict.bonusDamage);
      damage += bonus;
      emit('COMBAT_FINISHER', { damage: bonus, combo: me.combo, impactType: 'finisher', rivalHp: rival.hp });
    }
    // CHOQUE: tu acierto empuja el frente; el primero en llegar gana bonus.
    if (me.mechanic === CLASH_MECHANIC) {
      battle.clash.hits[role]++;
      battle.clash.front = Math.max(-cfg.clashNeed, Math.min(cfg.clashNeed, battle.clash.front + (role === 'host' ? 1 : -1)));
      if (!battle.clash.winner && battle.clash.hits[role] >= cfg.clashNeed) {
        battle.clash.winner = role;
        if (!battle.clash.bonusPaid && rival.hp > 0) {
          battle.clash.bonusPaid = true;
          const bonus = dealDamage(cfg.clashBonus);
          damage += bonus;
          emit('COMBAT_FINISHER', {
            damage: bonus, combo: me.combo, impactType: 'clash',
            rivalHp: rival.hp, clashFront: battle.clash.front, clashWinner: role,
          });
        }
      }
    }
    // El tablero avanza ANTES de cambiar de fase: el director guarda el
    // estado ya renovado (nada de repetir la pareja/oración al volver).
    advanceBoard(battle, me, verdict);
    me.blockProgress += verdict.progressDelta ?? 1;
    if (me.blockProgress >= blockGoal(me, cfg)) {
      if (rival.hp > 0 && !COMBAT_MECHANICS.includes(me.mechanic)) {
        const fin = dealDamage(cfg.finisherDamage);
        damage += fin;
        emit('COMBAT_FINISHER', { damage: fin, combo: me.combo, impactType: 'finisher', rivalHp: rival.hp });
      }
      me.blockIndex++;
      if (rival.hp > 0) {
        startBlock(me, battle.pools, cfg);
        if (me.mechanic === CLASH_MECHANIC && rival.mechanic !== CLASH_MECHANIC
          && !battle.clash.winner) {
          // ⚡ El Choque arrastra a AMBOS: el rival entra ahora mismo,
          // aunque estuviera a mitad de otro bloque. Sin esto, el que va
          // ganando se llevaba el bonus sin rival enfrente (auditoría B3).
          rival.blockIndex = me.blockIndex;
          startBlock(rival, battle.pools, cfg);
          emit('COMBAT_COMBO', { combo: me.combo, impactType: 'clash-start', clashFront: battle.clash.front });
        }
        // La secuencia no repite el Choque al dar la vuelta.
        if (me.mechanic === CLASH_MECHANIC && battle.clash.winner) {
          me.blockIndex++;
          startBlock(me, battle.pools, cfg);
        }
      }
    }
  } else {
    me.misses++;
    const lostCombo = me.combo;
    me.combo = 0;
    recordMastery(me, verdict.vocabId, me.mechanic, false);
    emit('COMBAT_MISS', { combo: 0, lostCombo });
    emit('COMBAT_BLOCK', { combo: 0, lostCombo });
    if (me.mechanic === CLASH_MECHANIC) {
      battle.clash.front = Math.max(-cfg.clashNeed, Math.min(cfg.clashNeed, battle.clash.front + (role === 'host' ? -1 : 1)));
    }
    if (cfg.counterMode === 'self-damage' && me.hp > 0) {
      // Solitario/IA: el error cuesta vida (proporción V4 60 → 23).
      const counter = Math.min(cfg.missSelfDamage, me.hp);
      me.hp = Math.max(0, me.hp - counter);
      me.damageTaken += counter;
      rival.damageDealt += counter;
      emit('COMBAT_COUNTER', { damage: counter, role: rivalRole, combo: rival.combo, impactType: 'counter' });
    } else if (cfg.counterMode !== 'self-damage') {
      // PvP: sin autodaño inmediato (no castigar dos veces). El fallo
      // rompe el combo y abre ventana: el próximo golpe rival pega más.
      rival.counterWindowUntil = nowMs + cfg.counterWindowMs;
      emit('COMBAT_COUNTER', {
        damage: 0, role: rivalRole, combo: rival.combo,
        impactType: 'counter-window', windowMs: cfg.counterWindowMs,
      });
    }
    advanceBoard(battle, me, verdict);
  }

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
    explanation: verdict.explanation ?? null,
    finished: battle.finished, winner: battle.winner,
  };
  if (actionId) {
    battle.seenActions.set(`${role}:${actionId}`, result);
    if (battle.seenActions.size > 1000) {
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
  switch (b.kind) {
    case 'match':
    case 'clash': {
      const [u1, u2] = Array.isArray(action.cards) ? action.cards : [];
      const c1 = b.cards.find((c) => c.uid === u1);
      const c2 = b.cards.find((c) => c.uid === u2);
      if (!c1 || !c2 || c1.uid === c2.uid) return { invalid: true, reason: 'tarjeta_invalida' };
      const correct = c1.pairId === c2.pairId;
      return {
        correct, vocabId: c1.vocabId, cards: [c1, c2],
        baseDamage: combatDamageTable(battle.config).pair,
        correctText: c1.en,
        explanation: correct ? null : `«${c1.en}» va con «${c1.es}»`,
        practice: { en: c1.en, es: c1.es },
      };
    }
    case 'target': {
      const c = b.cards.find((x) => x.uid === action.card && x.alive);
      if (!c) return { invalid: true, reason: 'tarjeta_invalida' };
      return { correct: c.isTarget, vocabId: c.vocabId, card: c, correctText: c.isTarget ? c.en : null, practice: { en: c.en, es: c.es } };
    }
    case 'swipe': {
      if (action.card !== b.card.uid) return { invalid: true, reason: 'tarjeta_invalida' };
      if (action.side !== 'left' && action.side !== 'right') return { invalid: true, reason: 'lado_invalido' };
      const chosen = action.side === 'left' ? b.left : b.right;
      return {
        correct: chosen === b.card.answer, vocabId: b.card.vocabId,
        correctText: b.card.en, practice: { en: b.card.en, es: b.card.es },
      };
    }
    case 'pairval': {
      if (action.card !== b.card.uid) return { invalid: true, reason: 'tarjeta_invalida' };
      if (typeof action.saysValid !== 'boolean') return { invalid: true, reason: 'decision_invalida' };
      return {
        correct: action.saysValid === b.card.valid, vocabId: b.card.vocabId,
        correctText: b.card.en, practice: { en: b.card.en, es: b.card.es },
      };
    }
    case 'odd': {
      const c = b.cards.find((x) => x.uid === action.card && !x.eliminated);
      if (!c) return { invalid: true, reason: 'tarjeta_invalida' };
      return {
        correct: c.isOdd, critical: c.isOdd, vocabId: c.vocabId, card: c,
        correctText: c.isOdd ? c.text : null,
        explanation: c.isOdd ? b.explain : null,
        practice: { en: c.en, es: b.explain },
      };
    }
    case 'chain': {
      const c = b.options.find((x) => x.uid === action.card && !x.eliminated);
      if (!c) return { invalid: true, reason: 'tarjeta_invalida' };
      const completes = c.isNext && b.built.length === 2;
      return {
        correct: c.isNext, vocabId: b.vocabId, card: c,
        bonusDamage: completes ? battle.config.finisherDamage : 0,
        correctText: completes ? b.en : (c.isNext ? c.text : null),
        explanation: completes ? `Cadena completa: ${b.en}` : null,
        practice: { en: b.en, es: b.es },
      };
    }
    case 'correction': {
      if (b.stage === 'find') {
        const w = b.words.find((x) => x.uid === action.card && !x.eliminated);
        if (!w) return { invalid: true, reason: 'tarjeta_invalida' };
        return {
          correct: w.isError, vocabId: b.vocabId, card: w, stage: 'find',
          correctText: w.isError ? w.text : null,
          practice: { en: b.en, es: b.es },
        };
      }
      const o = b.options.find((x) => x.uid === action.card && !x.eliminated);
      if (!o) return { invalid: true, reason: 'tarjeta_invalida' };
      return {
        correct: o.isCorrect, vocabId: b.vocabId, card: o, stage: 'fix',
        damageFactor: 1.5, // segundo golpe, más potente
        correctText: o.isCorrect ? b.item.fixed : null,
        explanation: o.isCorrect ? `${b.item.fixed} — ${b.item.explain}` : null,
        practice: { en: b.en, es: b.es },
      };
    }
    case 'build': {
      const c = b.bank.find((x) => x.uid === action.card && !x.used && !x.eliminated);
      if (!c) return { invalid: true, reason: 'tarjeta_invalida' };
      const prefix = [...b.built, c.text];
      const alts = b.item.alt.map((s) => s.split(/\s+/));
      const fits = alts.some((alt) => prefix.every((w, i) => norm(alt[i]) === norm(w)));
      const completes = fits && alts.some((alt) => alt.length === prefix.length);
      return {
        correct: fits, vocabId: b.vocabId, card: c, completes,
        bonusDamage: completes ? battle.config.finisherDamage : 0,
        correctText: completes ? b.item.en : null,
        explanation: completes ? `«${b.item.en}» = ${b.item.es}` : null,
        practice: { en: b.en, es: b.es },
      };
    }
    case 'audio': {
      if (action.card !== b.card.uid && !b.card.options.some((o) => o.uid === action.card)) {
        return { invalid: true, reason: 'tarjeta_invalida' };
      }
      const o = b.card.options.find((x) => x.uid === action.card);
      if (!o) return { invalid: true, reason: 'tarjeta_invalida' };
      return {
        correct: o.isCorrect, vocabId: b.card.vocabId, card: o,
        correctText: o.isCorrect ? b.card.en : null,
        practice: { en: b.card.en, es: b.card.es },
      };
    }
    case 'combo': {
      const tile = b.bank.find((x) => x.uid === action.card && !x.used && !x.eliminated);
      if (!tile) return { invalid: true, reason: 'tarjeta_invalida' };
      const dmg = combatDamageTable(battle.config);
      const preferred = [0, 1].includes(action.mission) ? action.mission : b.active;
      const order = [preferred, 1 - preferred];
      for (const mi of order) {
        const mission = b.missions[mi];
        if (!comboFits(mission, tile.text)) continue;
        const completes = comboCompletes(mission, tile.text);
        return {
          correct: true, vocabId: mission.vocabId, card: tile,
          missionIndex: mi, completes,
          baseDamage: completes ? dmg.sentenceFinisher : dmg.word,
          progressDelta: completes ? 1 : 0,
          correctText: completes ? mission.item.en : null,
          explanation: completes
            ? `💥 «${mission.item.en}» = ${mission.item.es}` : null,
          practice: { en: mission.item.en, es: mission.item.es },
        };
      }
      const mission = b.missions[preferred];
      const nextWord = mission.item.alt
        .map((a) => a.split(/\s+/))
        .find((w) => mission.built.every((x, i) => norm(w[i]) === norm(x)))
        ?.[mission.built.length];
      return {
        correct: false, vocabId: mission.vocabId, card: tile,
        missionIndex: preferred, progressDelta: 0,
        correctText: mission.item.en,
        explanation: nextWord
          ? `En «${mission.item.es}» sigue «${nextWord}»` : null,
        practice: { en: mission.item.en, es: mission.item.es },
      };
    }
    case 'translation': {
      // Pregunta vieja (ráfaga con la tarjeta anterior) jamás daña.
      if (action.question && action.question !== b.card.uid) {
        return { invalid: true, reason: 'pregunta_vieja' };
      }
      const o = b.card.options.find((x) => x.uid === action.card);
      if (!o) return { invalid: true, reason: 'tarjeta_invalida' };
      return {
        correct: o.isCorrect, vocabId: b.card.vocabId, card: o,
        baseDamage: combatDamageTable(battle.config).translation,
        correctText: b.card.en,
        explanation: o.isCorrect ? null
          : `«${b.card.en}» = ${b.card.es}`,
        practice: { en: b.card.en, es: b.card.es },
      };
    }
    default:
      return { invalid: true, reason: 'sin_tablero' };
  }
}

/** Mueve el tablero tras una acción juzgada (renovar, retirar, siguiente). */
function advanceBoard(battle, me, verdict) {
  const b = me.board;
  const pools = battle.pools;
  switch (b.kind) {
    case 'match':
    case 'clash': {
      if (!verdict.correct) return; // error: feedback y a seguir, tablero intacto
      const [c1, c2] = verdict.cards;
      const rest = b.cards.filter((c) => c.uid !== c1.uid && c.uid !== c2.uid);
      const item = drawMatchItem(me, pools,
        { key: b.variant, pool: b.pool }, rest);
      const fresh = pairCards(me, b.variant, item);
      if (me._rng() < 0.5) fresh.reverse();
      b.cards = b.cards.map((c) => (c.uid === c1.uid ? fresh[0] : c.uid === c2.uid ? fresh[1] : c));
      break;
    }
    case 'target':
      if (verdict.correct) {
        verdict.card.alive = false;
        b.targetsLeft = Math.max(0, b.targetsLeft - 1);
      }
      break;
    case 'swipe':
      b.card = nextSwipeCard(me, pools, b);
      break;
    case 'pairval':
      b.card = nextPairValCard(me, pools);
      b.prompt = b.card.prompt;
      break;
    case 'odd':
      if (verdict.correct) me.board = nextOddRound(me, pools);
      else verdict.card.eliminated = true;
      break;
    case 'chain':
      if (!verdict.correct) verdict.card.eliminated = true;
      if (verdict.correct) {
        b.built.push(verdict.card.text);
        if (b.built.length >= 3) me.board = startChain(me, pools);
        else b.options = nextChainStep(me, pools, b);
      }
      break;
    case 'correction':
      if (!verdict.correct) verdict.card.eliminated = true;
      if (verdict.correct && verdict.stage === 'find') {
        b.stage = 'fix';
        b.prompt = 'Elige la corrección';
        b.options = shuffle(b.item.options, me._rng).map((text) => ({
          uid: uid(me), text, isCorrect: text === b.item.correct,
        }));
      } else if (verdict.correct && verdict.stage === 'fix') {
        me.board = startCorrection(me, pools);
      }
      break;
    case 'build':
      // Eliminada solo para ESTA posición: al colocar bien, el banco se
      // rehabilita (una palabra mala ahora puede ser la siguiente correcta).
      if (!verdict.correct) verdict.card.eliminated = true;
      if (verdict.correct) {
        for (const c of b.bank) c.eliminated = false;
        verdict.card.used = true;
        b.built.push(verdict.card.text);
        if (verdict.completes) {
          const next = b.queue?.shift();
          const goalHits = b.goalHits;
          me.board = startBuild(me, pools, next ?? null);
          me.board.queue = b.queue ?? [];
          me.board.goalHits = goalHits;
        }
      }
      break;
    case 'audio':
      b.card = nextAudioCard(me, pools);
      break;
    case 'combo': {
      if (!verdict.correct) {
        verdict.card.eliminated = true;
        break;
      }
      for (const t of b.bank) t.eliminated = false;
      verdict.card.used = true;
      const mission = b.missions[verdict.missionIndex];
      mission.built.push(verdict.card.text);
      b.active = verdict.missionIndex;
      if (verdict.completes) {
        // Entra otra oración en su lugar; la otra conserva su progreso.
        const other = b.missions[1 - verdict.missionIndex];
        b.missions[verdict.missionIndex] = comboMission(
          me, pools, new Set([other.item.id, mission.item.id]));
      }
      reconcileComboBank(me, pools, b, battle.config);
      break;
    }
    case 'translation':
      // Siguiente palabra inmediata, acierte o falle (la correcta ya se
      // reveló en la explicación): ráfaga sin pantalla intermedia.
      b.card = nextTranslationCard(me, pools, battle.config);
      break;
    default:
      break;
  }
}

/**
 * Vista pública para UN jugador: su tablero SIN respuestas (jamás pairId,
 * isTarget, answer, valid, isOdd, isNext, isCorrect ni isError), vida/combo
 * de ambos, frente del Choque desde sus ojos y eventos recientes.
 */
export function combatViewFor(battle, role, { sinceSeq = 0 } = {}) {
  const me = battle.players[role];
  const rival = battle.players[role === 'host' ? 'guest' : 'host'];
  const b = me.board;
  let board = null;
  if (b?.kind === 'match' || b?.kind === 'clash') {
    board = {
      kind: b.kind, variant: b.variant, prompt: b.prompt,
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
  } else if (b?.kind === 'odd') {
    board = {
      kind: 'odd', prompt: b.prompt,
      cards: b.cards.map((c) => ({ uid: c.uid, text: c.text, eliminated: !!c.eliminated })),
    };
  } else if (b?.kind === 'chain') {
    board = {
      kind: 'chain', prompt: b.prompt, built: [...b.built],
      cards: b.options.map((c) => ({ uid: c.uid, text: c.text, eliminated: !!c.eliminated })),
    };
  } else if (b?.kind === 'correction') {
    board = {
      kind: 'correction', prompt: b.prompt, stage: b.stage,
      words: b.words.map((w) => ({
        uid: w.uid, text: b.stage === 'fix' && w.isError ? '___' : w.text,
        // En la etapa de corrección la palabra errónea ya se reveló al
        // acertarla: marcarla no filtra nada nuevo.
        marked: b.stage === 'fix' && w.isError, eliminated: !!w.eliminated,
      })),
      cards: b.options.map((c) => ({ uid: c.uid, text: c.text, eliminated: !!c.eliminated })),
    };
  } else if (b?.kind === 'build') {
    board = {
      kind: 'build', prompt: b.prompt, built: [...b.built],
      cards: b.bank.map((c) => ({ uid: c.uid, text: c.text, used: c.used, eliminated: !!c.eliminated })),
    };
  } else if (b?.kind === 'audio') {
    board = {
      kind: 'audio', prompt: b.prompt,
      // Solo un token opaco y las opciones: ni el texto ni la ruta viajan.
      card: {
        uid: b.card.uid, audio: b.card.audio, phrase: b.card.phrase,
        options: b.card.options.map((o) => ({ uid: o.uid, text: o.text })),
      },
    };
  } else if (b?.kind === 'combo') {
    board = {
      kind: 'combo', prompt: b.prompt, active: b.active,
      missions: b.missions.map((m) => ({
        uid: m.uid, prompt: m.prompt, built: [...m.built],
        slots: m.item.en.split(/\s+/).length,
      })),
      cards: b.bank.map((c) => ({
        uid: c.uid, text: c.text, used: c.used, eliminated: !!c.eliminated,
      })),
    };
  } else if (b?.kind === 'translation') {
    board = {
      kind: 'translation', prompt: b.prompt,
      card: {
        uid: b.card.uid, en: b.card.en, phonetic: b.card.phonetic,
        audio: b.card.audio,
        options: b.card.options.map((o) => ({ uid: o.uid, text: o.text })),
      },
    };
  }
  const pub = (p) => ({
    hp: p.hp, maxHp: p.maxHp ?? battle.config.maxHp, combo: p.combo, bestCombo: p.bestCombo,
    hits: p.hits, misses: p.misses, actions: p.actions, damageDealt: p.damageDealt,
  });
  const sign = role === 'host' ? 1 : -1;
  return {
    version: battle.version,
    mechanic: me.mechanic,
    blockIndex: me.blockIndex,
    blockProgress: me.blockProgress,
    blockGoal: blockGoal(me, battle.config),
    board,
    you: pub(me),
    rival: pub(rival),
    clash: {
      front: battle.clash.front * sign, // >0: empujas hacia tu rival
      myHits: battle.clash.hits[role],
      rivalHits: battle.clash.hits[role === 'host' ? 'guest' : 'host'],
      need: battle.config.clashNeed,
      bonus: battle.config.clashBonus,
      winner: !battle.clash.winner ? null
        : battle.clash.winner === role ? 'me' : 'rival',
    },
    finished: battle.finished,
    winner: battle.winner,
    events: battle.events.filter((e) => e.seq > sinceSeq).slice(-30),
    lastEventSeq: battle.eventSeq,
  };
}

/** Resumen final para resultados/persistencia (sin estado interno). */
export function combatSummary(battle) {
  const pub = (p) => ({
    hp: p.hp, maxHp: p.maxHp ?? battle.config.maxHp, combo: p.combo, bestCombo: p.bestCombo,
    hits: p.hits, misses: p.misses, actions: p.actions,
    damageDealt: p.damageDealt, damageTaken: p.damageTaken,
    blocksCleared: p.blockIndex,
    mastery: JSON.parse(JSON.stringify(p.mastery)),
  });
  return {
    version: battle.version, seed: battle.seed,
    winner: battle.winner, finished: battle.finished,
    clashWinner: battle.clash.winner ?? (battle.clash.front > 0 ? 'host' : battle.clash.front < 0 ? 'guest' : null),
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
  const pick = (list) => list[Math.floor(rng() * list.length)];
  switch (b.kind) {
    case 'match':
    case 'clash': {
      const first = pick(b.cards);
      const mate = b.cards.find((c) => c.pairId === first.pairId && c.uid !== first.uid);
      const wrong = b.cards.filter((c) => c.pairId !== first.pairId);
      const second = knows || !wrong.length ? mate : pick(wrong);
      return { actionId: id, cards: [first.uid, second.uid] };
    }
    case 'target': {
      const alive = b.cards.filter((c) => c.alive);
      const targets = alive.filter((c) => c.isTarget);
      const others = alive.filter((c) => !c.isTarget);
      const pool = knows && targets.length ? targets : (others.length ? others : targets);
      if (!pool.length) return null;
      return { actionId: id, card: pick(pool).uid };
    }
    case 'swipe': {
      const correctSide = b.card.answer === b.left ? 'left' : 'right';
      return { actionId: id, card: b.card.uid, side: knows ? correctSide : (correctSide === 'left' ? 'right' : 'left') };
    }
    case 'pairval':
      return { actionId: id, card: b.card.uid, saysValid: knows ? b.card.valid : !b.card.valid };
    case 'odd': {
      const odd = b.cards.find((c) => c.isOdd);
      const others = b.cards.filter((c) => !c.isOdd && !c.eliminated);
      return { actionId: id, card: (knows ? odd : pick(others)).uid };
    }
    case 'chain': {
      const next = b.options.find((c) => c.isNext);
      const others = b.options.filter((c) => !c.isNext && !c.eliminated);
      return { actionId: id, card: (knows ? next : pick(others)).uid };
    }
    case 'correction': {
      if (b.stage === 'find') {
        const err = b.words.find((w) => w.isError);
        const others = b.words.filter((w) => !w.isError && !w.eliminated);
        return { actionId: id, card: (knows ? err : pick(others)).uid };
      }
      const ok = b.options.find((o) => o.isCorrect);
      const others = b.options.filter((o) => !o.isCorrect && !o.eliminated);
      return { actionId: id, card: (knows || !others.length ? ok : pick(others)).uid };
    }
    case 'build': {
      const alts = b.item.alt.map((s) => s.split(/\s+/));
      const good = b.bank.filter((c) => !c.used && alts.some((alt) =>
        [...b.built, c.text].every((w, i) => norm(alt[i]) === norm(w))));
      const bad = b.bank.filter((c) => !c.used && !c.eliminated && !good.includes(c));
      const pool = knows && good.length ? good : (bad.length ? bad : good);
      if (!pool.length) return null;
      return { actionId: id, card: pick(pool).uid };
    }
    case 'audio': {
      const ok = b.card.options.find((o) => o.isCorrect);
      const others = b.card.options.filter((o) => !o.isCorrect);
      return { actionId: id, card: (knows ? ok : pick(others)).uid };
    }
    case 'combo': {
      const live = b.bank.filter((c) => !c.used && !c.eliminated);
      const good = live.filter((c) => b.missions.some((m) => comboFits(m, c.text)));
      const bad = live.filter((c) => !good.includes(c));
      const pool = knows && good.length ? good : (bad.length ? bad : good);
      if (!pool.length) return null;
      const tile = pick(pool);
      const mi = b.missions.findIndex((m) => comboFits(m, tile.text));
      return { actionId: id, card: tile.uid, mission: mi >= 0 ? mi : b.active };
    }
    case 'translation': {
      const ok = b.card.options.find((o) => o.isCorrect);
      const others = b.card.options.filter((o) => !o.isCorrect);
      return {
        actionId: id, question: b.card.uid,
        card: (knows ? ok : pick(others)).uid,
      };
    }
    default:
      return null;
  }
}

/**
 * Solo para el Combat Lab y las pruebas: fuerza la mecánica actual de un
 * jugador y le construye un tablero nuevo. En PvP real jamás se usa: allí
 * manda el director sembrado.
 */
export function forceMechanic(battle, role, mechanic) {
  if (!LAB_MECHANICS.includes(mechanic) && mechanic !== CLASH_MECHANIC) return false;
  if (mechanic !== CLASH_MECHANIC && !availableMechanics(battle.pools).includes(mechanic)) return false;
  const me = battle.players[role];
  me._sequence = [mechanic];
  me.blockIndex = 0;
  me._savedBoards = {}; // Lab: tablero fresco, sin retomar estado guardado
  me.board = null; me.mechanic = null;
  startBlock(me, battle.pools, battle.config);
  return true;
}
