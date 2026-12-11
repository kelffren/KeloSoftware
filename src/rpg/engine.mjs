// KELO RPG · motor puro (Fase 1 del Blueprint Maestro TimeRush RPG & KeloLingo)
// ============================================================================
// GUÍA RÁPIDA (60 segundos)
// ----------------------------------------------------------------------------
// Este archivo es el cerebro del RPG: perfil, inventario, cofres, forja,
// tienda de piedras, Equipment Score/aura, modificadores del Coliseo y el
// motor adaptativo de la Zona de Maestría. No sabe de HTTP ni de DOM: recibe
// el perfil (objeto JSON) y devuelve resultados; quien lo guarda es
// http.mjs/store. Todos los números viven en config.mjs.
//
// INVARIANTES que el motor hace cumplir siempre:
//   · El equipamiento solo nace jugando (cofres / kit inicial). No hay
//     función de comprar equipamiento: no existe ese camino en el código.
//   · La forja nunca destruye el equipo, nunca baja de +0 y nunca cambia
//     la calidad. El fallo destruye la piedra; 3 fallos seguidos = −1 nivel.
//   · La ventaja total del Coliseo nunca supera config.coliseo.maxAdvantage
//     (+40%): se escala todo proporcionalmente si el equipo la rebasa.
//   · La maestría anti-farmeo: repetir el mismo contexto el mismo día
//     rinde la mitad cada vez.
//   · RNG inyectable (tests deterministas); en producción Math.random del
//     servidor. El cliente jamás decide recompensas ni probabilidades.
//
// Ejemplo ejecutable:
//   import { createProfile, rollChestReward, forgeItem } from './engine.mjs';
//   const p = createProfile({ id: 'x', name: 'Ana' });
//   const premio = rollChestReward(p);           // oro | piedra | equipamiento
//   const r = forgeItem(p, p.equipped.espada, 'poder:comun');
// ============================================================================

import { RPG_CONFIG as C } from './config.mjs';

export class RpgError extends Error {
  constructor(code, status, message) {
    super(message);
    this.code = code;
    this.status = status;
  }
}

const pick = (arr, rng) => arr[Math.floor(rng() * arr.length)];

/** Elige una clave según pesos {clave: probabilidad} usando el RNG dado. */
export function weightedPick(odds, rng = Math.random) {
  let roll = rng();
  for (const [key, p] of Object.entries(odds)) {
    roll -= p;
    if (roll < 0) return key;
  }
  return Object.keys(odds).at(-1);
}

let fallbackSeq = 0;
/** Id único de objeto (identidad propia de cada pieza). */
function newItemId(rng) {
  fallbackSeq = (fallbackSeq + 1) % 1e6;
  return `it_${Date.now().toString(36)}_${fallbackSeq.toString(36)}_${Math.floor(rng() * 1e9).toString(36)}`;
}

// ---------------------------------------------------------------------------
// Equipamiento
// ---------------------------------------------------------------------------

/**
 * Crea una pieza de equipamiento con identidad propia.
 * Solo lo llaman los cofres y el kit inicial: no hay compra posible.
 */
export function createItem({ slot, quality, special, rng = Math.random, now = Date.now() } = {}) {
  const s = C.slots.includes(slot) ? slot : pick(C.slots, rng);
  const q = C.qualities.includes(quality) ? quality : 'comun';
  const sp = C.specials.includes(special) ? special : pick(C.specials, rng);
  return {
    id: newItemId(rng),
    slot: s,
    quality: q,
    special: sp,
    name: `${pick(C.itemNameParts[s], rng)} ${pick(C.itemEpithets, rng)}`,
    forgeLevel: 0,       // +0, +1, +2… (piedras de Poder)
    bonusLife: 0,        // mejoras planas de piedras de Vida
    bonusDefense: 0,     // mejoras planas de piedras de Defensa
    failStreak: 0,       // fallos consecutivos de forja en esta pieza
    obtainedAt: now,
  };
}

/** Atributos efectivos de una pieza (base × pieza × forja + mejoras planas). */
export function itemStats(item) {
  const base = C.qualityBase[item.quality];
  const f = C.slotFactor[item.slot];
  const growth = C.forge.levelGrowth ** item.forgeLevel;
  return {
    life: Math.round(base.life * f.life * growth) + item.bonusLife,
    defense: Math.round(base.defense * f.defense * growth) + item.bonusDefense,
    special: +(base.special * f.special * growth).toFixed(4),
    score: Math.round(base.score + item.forgeLevel * C.forge.scorePerLevel
      + item.bonusLife * 0.5 + item.bonusDefense * 1.5),
  };
}

/** Vista pública de una pieza con sus atributos calculados. */
export function itemView(item) {
  const st = itemStats(item);
  return {
    ...item,
    life: st.life, defense: st.defense, specialValue: st.special, score: st.score,
    qualityName: C.qualityNames[item.quality],
    color: C.qualityColors[item.quality],
    slotName: C.slotNames[item.slot], slotIcon: C.slotIcons[item.slot],
    specialName: C.specialNames[item.special],
    specialDesc: C.specialDesc[item.special],
  };
}

// ---------------------------------------------------------------------------
// Perfil
// ---------------------------------------------------------------------------

/**
 * Perfil RPG nuevo. Kit inicial común equipado + oro + piedras para que la
 * primera pantalla ya se sienta RPG (declarado en el PR: es onboarding,
 * no compra; todo lo demás se gana jugando).
 */
export function createProfile({ id, name, rng = Math.random, now = Date.now() } = {}) {
  const items = C.slots.map((slot) => createItem({ slot, quality: 'comun', rng, now }));
  const equipped = {};
  for (const it of items) equipped[it.slot] = it.id;
  return {
    version: C.version,
    id,
    name: String(name || 'Jugador KELO').slice(0, C.limits.nameMax),
    gold: C.gold.starter,
    crownGold: 0, // base preparada para la realeza (fase posterior)
    items,
    equipped,
    stones: { 'vida:comun': 1, 'defensa:comun': 1, 'poder:comun': 1 },
    mastery: {}, // rank -> {points, step, streak, contexts:{}, today:{day,contexts:{}}, correct, attempts}
    daily: {},   // 'YYYY-MM-DD' -> {earn:{fuente:n}, chests:n}
    chest: { lastAt: 0, pending: null },
    stats: { chestsOpened: 0, forges: 0, forgeFails: 0, coliseoPlayed: 0, coliseoWon: 0, bossPlayed: 0, bossWins: 0, qtePlayed: 0, qteWon: 0, coopPlayed: 0, coopWon: 0, dungeonPlayed: 0, dungeonWon: 0, wordsProduced: 0, trades: 0, treeLevels: 0, expeditions: 0, expeditionsWon: 0, gemsDonated: 0, wordsDonated: 0, royaltyDonations: 0 },
    rewardsLedger: [], // ledger de recompensas (gancho motor económico Parte 2)
    // Fase 4 · economía de palabras (ver economy.mjs)
    wordUnits: {}, wordReserved: {}, goldReserved: 0,
    production: {}, tree: {}, econLedger: [], econDaily: {},
    // Fase 5A · sociedad (ver society.mjs): clan, piedras preciosas,
    // aportaciones, expedición en curso y realeza por temporadas.
    clanId: null,
    gems: { rubi: 0, zafiro: 0, esmeralda: 0 },
    contributions: { gems: 0, words: 0, gold: 0, expeditions: 0 },
    expedition: null,
    royalty: { season: 0, points: 0, lifetimePoints: 0, title: null, mult: 1 },
    boss: null,       // batalla de jefe en curso (Fase 2, solo servidor)
    bossWins: {},     // unitId -> true (jefes de capítulo derrotados)
    qteShield: 0,     // escudo ganado en QTE de Coliseo/práctica
    seenEarnKeys: [],
    createdAt: now,
    updatedAt: now,
  };
}

const dayKey = (now) => new Date(now).toISOString().slice(0, 10);
function dailyBucket(profile, now) {
  const k = dayKey(now);
  if (!profile.daily[k]) profile.daily[k] = { earn: {}, chests: 0 };
  // Poda: solo guardamos hoy y ayer (memoria acotada).
  for (const key of Object.keys(profile.daily)) {
    if (key < dayKey(now - 864e5)) delete profile.daily[key];
  }
  return profile.daily[k];
}

export function findItem(profile, itemId) {
  return profile.items.find((i) => i.id === itemId) ?? null;
}

/** Equipa una pieza del inventario (cambia especialización sin clases fijas). */
export function equipItem(profile, itemId) {
  const item = findItem(profile, itemId);
  if (!item) throw new RpgError('objeto_no_encontrado', 404, 'Esa pieza no está en tu inventario.');
  profile.equipped[item.slot] = item.id;
  return itemView(item);
}

/** Totales del equipo puesto: vida, defensa, especial más fuerte, score. */
export function equippedTotals(profile) {
  let life = 0, defense = 0, score = 0, bestSpecial = null;
  const pieces = [];
  for (const slot of C.slots) {
    const item = findItem(profile, profile.equipped[slot]);
    if (!item) continue;
    const st = itemStats(item);
    life += st.life; defense += st.defense; score += st.score;
    if (!bestSpecial || st.special > bestSpecial.value) {
      bestSpecial = { type: item.special, value: st.special };
    }
    pieces.push(itemView(item));
  }
  return { life, defense, score, bestSpecial, pieces };
}

/** Equipment Score + rango de aura (1..9) según la tabla de config. */
export function equipmentScore(profile) {
  const { score } = equippedTotals(profile);
  let rank = 1;
  C.ranks.forEach((r, i) => { if (score >= r.min) rank = i + 1; });
  const next = C.ranks[rank] ?? null; // ranks[rank] es el siguiente (rank es 1-based)
  return {
    score,
    rank,
    rankName: C.ranks[rank - 1].name,
    aura: C.ranks[rank - 1].aura,
    nextAt: next ? next.min : null,
    nextName: next ? next.name : null,
  };
}

// ---------------------------------------------------------------------------
// Coliseo: modificadores con techo de ventaja total
// ---------------------------------------------------------------------------

/**
 * Convierte equipo + maestría en modificadores de combate del Coliseo.
 * La ventaja efectiva total (HP + daño + defensa + especial + maestría)
 * se escala para no pasar jamás de config.coliseo.maxAdvantage (+40%).
 */
export function coliseoMods(profile) {
  const t = equippedTotals(profile);
  const sword = findItem(profile, profile.equipped.espada);
  const swordScore = sword ? itemStats(sword).score : 0;
  const masteryPoints = Object.values(profile.mastery)
    .reduce((sum, m) => sum + (m.points || 0), 0);

  let hpBonus = t.life * C.coliseo.lifeToHp;
  let dmgBonus = swordScore * C.coliseo.swordScoreToDamage;
  let defBonus = Math.min(C.coliseo.defenseCap,
    t.defense / (t.defense + C.coliseo.defenseCurve));
  let specialValue = t.bestSpecial ? t.bestSpecial.value : 0;
  let masteryBonus = Math.min(C.coliseo.masteryCap, masteryPoints * C.coliseo.masteryToBonus);
  // Fase 2: atributos permanentes desbloqueados en el tablero de maestría.
  let attributeBonus = Math.min(C.mastery.attributeCap, masteryAttributes(profile).total);
  // Fase 5A: multiplicador nobiliario (título de la temporada), dentro del
  // mismo techo total: la corona acompaña, el inglés manda.
  let royaltyBonus = Math.min(C.royalty.coliseoCap,
    Math.max(0, (profile.royalty?.mult || 1) - 1));

  const raw = hpBonus + dmgBonus + defBonus + specialValue + masteryBonus + attributeBonus + royaltyBonus;
  const cap = C.coliseo.maxAdvantage;
  const scale = raw > cap ? cap / raw : 1;
  hpBonus *= scale; dmgBonus *= scale; defBonus *= scale;
  specialValue *= scale; masteryBonus *= scale; attributeBonus *= scale; royaltyBonus *= scale;

  return {
    hpMult: +(1 + hpBonus + masteryBonus / 2 + attributeBonus / 2 + royaltyBonus / 2).toFixed(4),
    dmgMult: +(1 + dmgBonus + masteryBonus / 2 + attributeBonus / 2 + royaltyBonus / 2).toFixed(4),
    defMult: +(1 - defBonus).toFixed(4), // multiplicador del daño RECIBIDO
    special: t.bestSpecial
      ? { type: t.bestSpecial.type, value: +specialValue.toFixed(4) }
      : null,
    advantage: +(hpBonus + dmgBonus + defBonus + specialValue + masteryBonus + attributeBonus + royaltyBonus).toFixed(4),
    royaltyBonus: +royaltyBonus.toFixed(4),
    attributeBonus: +attributeBonus.toFixed(4),
    score: t.score,
  };
}

// ---------------------------------------------------------------------------
// Cofres
// ---------------------------------------------------------------------------

/**
 * ¿Aparece un cofre ahora? Probabilidad, enfriamiento y tope diario los
 * decide el servidor; el cliente solo avisa «completé un ejercicio».
 */
export function chestAppears(profile, { rng = Math.random, now = Date.now() } = {}) {
  const bucket = dailyBucket(profile, now);
  if (profile.chest.pending) return false;
  if (bucket.chests >= C.chest.maxPerDay) return false;
  if (now - profile.chest.lastAt < C.chest.cooldownMs) return false;
  return rng() < C.chest.appearChance;
}

/** Recompensa del cofre ya abierto (tras resolver el ejercicio). */
export function rollChestReward(profile, { rng = Math.random, now = Date.now() } = {}) {
  const kind = weightedPick(C.chest.rewardOdds, rng);
  if (kind === 'equipamiento' && profile.items.length < C.limits.maxItems) {
    const quality = weightedPick(C.qualityOdds, rng);
    const item = createItem({ quality, rng, now });
    profile.items.push(item);
    return { kind, item: itemView(item) };
  }
  if (kind === 'piedra') {
    const type = pick(C.stones.types, rng);
    const quality = weightedPick(C.stones.dropOdds, rng);
    const key = `${type}:${quality}`;
    profile.stones[key] = (profile.stones[key] || 0) + 1;
    return { kind, stone: { type, quality, key, name: C.stones.typeNames[type], icon: C.stones.typeIcons[type] } };
  }
  const [lo, hi] = C.chest.goldRange;
  const gold = lo + Math.floor(rng() * (hi - lo + 1));
  profile.gold += gold;
  return { kind: 'oro', gold };
}

// ---------------------------------------------------------------------------
// Forja y tienda
// ---------------------------------------------------------------------------

export function parseStoneKey(key) {
  const [type, quality] = String(key || '').split(':');
  if (!C.stones.types.includes(type) || !C.stones.qualities.includes(quality)) return null;
  return { type, quality, key: `${type}:${quality}` };
}

/** Probabilidad de éxito de forjar esta pieza con esta piedra (0..1). */
export function forgeSuccessChance(item, stone) {
  const base = C.forge.baseSuccess(item.forgeLevel);
  return Math.min(0.98, base + C.stones.successBonus[stone.quality]);
}

/**
 * Forja una pieza con una piedra del inventario.
 * Éxito: Poder sube el nivel (+1); Vida/Defensa suman mejora plana.
 * Fallo: la piedra se destruye; 3 fallos seguidos bajan el nivel en uno
 * (nunca de +0). El equipo jamás se destruye ni cambia de calidad.
 */
export function forgeItem(profile, itemId, stoneKey, { rng = Math.random } = {}) {
  const item = findItem(profile, itemId);
  if (!item) throw new RpgError('objeto_no_encontrado', 404, 'Esa pieza no está en tu inventario.');
  const stone = parseStoneKey(stoneKey);
  if (!stone) throw new RpgError('piedra_invalida', 400, 'Esa piedra no existe.');
  if ((profile.stones[stone.key] || 0) < 1) {
    throw new RpgError('sin_piedra', 400, 'No tienes esa piedra. Gánala en cofres o cómprala con oro en la tienda.');
  }
  if (stone.type === 'poder' && item.forgeLevel >= C.forge.maxLevel) {
    throw new RpgError('forja_maxima', 400, `Esa pieza ya está en +${C.forge.maxLevel}, el máximo.`);
  }
  profile.stones[stone.key] -= 1; // la piedra se consume siempre
  const chance = forgeSuccessChance(item, stone);
  const success = rng() < chance;
  profile.stats.forges += 1;
  let dropped = false;
  if (success) {
    item.failStreak = 0;
    if (stone.type === 'poder') item.forgeLevel += 1;
    else if (stone.type === 'vida') item.bonusLife += C.stones.lifeGain[stone.quality];
    else item.bonusDefense += C.stones.defenseGain[stone.quality];
  } else {
    profile.stats.forgeFails += 1;
    item.failStreak += 1;
    if (item.failStreak >= C.forge.failsToDrop) {
      item.failStreak = 0;
      if (item.forgeLevel > 0) { item.forgeLevel -= 1; dropped = true; }
    }
  }
  return { success, chance: +chance.toFixed(3), dropped, item: itemView(item) };
}

/** Tienda: SOLO piedras con oro. El equipamiento no se vende, por diseño. */
export function buyStone(profile, stoneKey) {
  const stone = parseStoneKey(stoneKey);
  if (!stone) throw new RpgError('piedra_invalida', 400, 'Esa piedra no existe.');
  const price = C.stones.prices[stone.type][stone.quality];
  if (profile.gold < price) {
    throw new RpgError('oro_insuficiente', 400,
      `Te faltan ${price - profile.gold} de oro. Estudia una lección o abre un cofre para ganar más.`);
  }
  profile.gold -= price;
  profile.stones[stone.key] = (profile.stones[stone.key] || 0) + 1;
  return { stone: { ...stone, name: C.stones.typeNames[stone.type], icon: C.stones.typeIcons[stone.type] }, price, gold: profile.gold };
}

/**
 * Donación a la corona: base preparada para la realeza (fase posterior).
 * El oro donado sale de la economía; aún no otorga título ni multiplicador.
 */
export function donateCrown(profile, amount) {
  const gold = Math.floor(Number(amount) || 0);
  if (gold <= 0) throw new RpgError('donacion_invalida', 400, 'Dona una cantidad de oro mayor que cero.');
  if (profile.gold < gold) throw new RpgError('oro_insuficiente', 400, 'No tienes tanto oro.');
  profile.gold -= gold;
  profile.crownGold += gold;
  return { donated: gold, crownGold: profile.crownGold, gold: profile.gold };
}

/** Oro por estudiar/jugar: fuente validada, tope diario e idempotencia. */
export function earnGold(profile, source, { key, now = Date.now() } = {}) {
  const rule = C.gold.earn[source];
  if (!rule) throw new RpgError('fuente_invalida', 400, 'Esa actividad no da oro.');
  const bucket = dailyBucket(profile, now);
  if (key && profile.seenEarnKeys.includes(key)) return { gold: 0, duplicate: true, balance: profile.gold };
  if ((bucket.earn[source] || 0) >= rule.maxPerDay) {
    return { gold: 0, capped: true, balance: profile.gold };
  }
  bucket.earn[source] = (bucket.earn[source] || 0) + 1;
  if (key) {
    profile.seenEarnKeys.push(key);
    if (profile.seenEarnKeys.length > 200) profile.seenEarnKeys.splice(0, 100);
  }
  profile.gold += rule.amount;
  return { gold: rule.amount, balance: profile.gold };
}

// ---------------------------------------------------------------------------
// Zona de Maestría (721 palabras, dificultad adaptativa)
// ---------------------------------------------------------------------------

/** Estado de maestría de una palabra (se crea al primer contacto). */
export function masteryOf(profile, rank) {
  const key = String(rank);
  if (!profile.mastery[key]) {
    profile.mastery[key] = {
      points: 0, step: 0, streak: 0, contexts: {},
      today: { day: '', contexts: {} }, correct: 0, attempts: 0,
    };
  }
  return profile.mastery[key];
}

/** Atributo que desbloquea una palabra según su rank (rotación determinista). */
export function wordAttribute(rank) {
  return C.mastery.attributes[(rank - 1) % C.mastery.attributes.length];
}

/** Progreso de desbloqueo de una palabra: nivel alcanzado y próximo umbral. */
export function masteryProgress(profile, rank) {
  const m = masteryOf(profile, rank);
  const thresholds = C.mastery.unlockThresholds;
  const level = thresholds.filter((t) => m.points >= t).length;
  return {
    rank, points: +m.points.toFixed(2), step: m.step,
    stepName: C.mastery.stepNames[C.mastery.steps[m.step]],
    contextsDominated: Object.keys(m.contexts).length,
    correct: m.correct, attempts: m.attempts,
    attribute: wordAttribute(rank),
    attributeName: C.mastery.attributeNames[wordAttribute(rank)],
    unlockLevel: level,
    nextUnlockAt: level < thresholds.length ? thresholds[level] : null,
  };
}

const norm = (s) => String(s || '').toLowerCase().normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9 ]/g, '').replace(/\s+/g, ' ').trim();

/** Distractores: lejos en rank al reconocer, cerca (parecidos) al subir. */
function distractors(words, word, step, count, rng) {
  const pool = words.filter((w) => w.rank !== word.rank && norm(w.meaning) !== norm(word.meaning));
  const sorted = pool.sort((a, b) => Math.abs(a.rank - word.rank) - Math.abs(b.rank - word.rank));
  // Escalón bajo: distractores lejanos (fáciles). Alto: vecinos de frecuencia
  // y misma zona NYC (parecidos, exigen precisión).
  const slice = step <= 1
    ? sorted.slice(Math.floor(sorted.length * 0.5))
    : sorted.filter((w) => w.zone === word.zone).concat(sorted).slice(0, 60);
  const out = [];
  const used = new Set([norm(word.meaning), norm(word.word)]);
  while (out.length < count && slice.length) {
    const cand = slice.splice(Math.floor(rng() * slice.length), 1)[0];
    const key = norm(cand.meaning) + '|' + norm(cand.word);
    if (used.has(norm(cand.meaning)) || used.has(norm(cand.word))) continue;
    used.add(norm(cand.meaning)); used.add(norm(cand.word));
    out.push(cand);
  }
  return out;
}

/** Deja el hueco en la frase-escena (acepta la forma flexionada: happen→happened). */
function blankPhrase(word) {
  const exact = new RegExp(`\\b${word.word}\\b`, 'i');
  if (exact.test(word.phrase)) return word.phrase.replace(exact, '____');
  const stem = word.word.slice(0, Math.max(3, word.word.length - 1));
  return word.phrase.replace(new RegExp(`\\b${stem}[a-z]*\\b`, 'i'), '____');
}

const shuffle = (arr, rng) => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

/**
 * Genera UN ejercicio de maestría para una palabra en su escalón actual.
 * Devuelve la vista pública (sin respuesta) + la respuesta esperada, que
 * solo el servidor conoce. Contexto = zona NYC + escalón + escena.
 */
export function masteryExercise(words, profile, rank, { rng = Math.random } = {}) {
  const word = words.find((w) => w.rank === rank);
  if (!word) throw new RpgError('palabra_no_encontrada', 404, 'Esa palabra no está en las 721.');
  const m = masteryOf(profile, rank);
  const step = Math.min(m.step, C.mastery.steps.length - 1);
  const kind = C.mastery.steps[step];
  const contextId = `${word.zone}:${kind}`;
  const ds = distractors(words, word, step, 3, rng);
  let prompt, options = null, answer, speak = word.word;

  if (kind === 'reconocer') {
    prompt = `¿Qué significa «${word.word}»? (${word.phonetic})`;
    options = shuffle([word, ...ds].map((w) => w.meaning), rng);
    answer = word.meaning;
  } else if (kind === 'completar') {
    const blanked = blankPhrase(word);
    prompt = `Completa la escena (${word.zone}): «${blanked}» — ${word.phraseEs}`;
    options = shuffle([word, ...ds].map((w) => w.word), rng);
    answer = word.word;
    speak = word.phrase;
  } else if (kind === 'construir') {
    prompt = `¿Cuál frase usa bien «${word.word}» (${word.meaning}) en ${word.zone}?`;
    const wrong = ds.map((w) => w.phrase);
    options = shuffle([word.phrase, ...wrong], rng);
    answer = word.phrase;
    speak = word.phrase;
  } else if (kind === 'traducir') {
    prompt = `Traduce la escena: «${word.phraseEs}»`;
    options = shuffle([word, ...ds].map((w) => w.phrase), rng);
    answer = word.phrase;
    speak = word.phrase;
  } else { // producir: escribir la palabra, sin opciones
    const blanked = blankPhrase(word);
    prompt = `Escribe la palabra que falta (${word.meaning}): «${blanked}»`;
    answer = word.word;
    speak = word.phrase;
  }
  return {
    rank, kind, step, contextId, prompt, options, speak,
    word: word.word, phonetic: word.phonetic, meaning: word.meaning,
    zone: word.zone, phrase: word.phrase, phraseEs: word.phraseEs,
    answer, // SOLO servidor: http.mjs no lo envía al cliente
  };
}

/**
 * Registra la respuesta de maestría: adaptativo + anti-farmeo + teach-first.
 * Acierto: suma puntos (con decaimiento si repite contexto hoy) y a los
 * 2 seguidos sube escalón. Fallo: baja un escalón y devuelve la re-enseñanza.
 */
export function recordMasteryAnswer(profile, exercise, given, { now = Date.now() } = {}) {
  const m = masteryOf(profile, exercise.rank);
  const correct = norm(given) === norm(exercise.answer);
  m.attempts += 1;
  const today = dayKey(now);
  if (m.today.day !== today) m.today = { day: today, contexts: {} };
  let points = 0;
  if (correct) {
    m.correct += 1;
    const repeats = m.today.contexts[exercise.contextId] || 0;
    points = C.mastery.pointsPerStep[exercise.step] * (C.mastery.repeatDecay ** repeats);
    m.today.contexts[exercise.contextId] = repeats + 1;
    m.contexts[exercise.contextId] = (m.contexts[exercise.contextId] || 0) + 1;
    m.points = +(m.points + points).toFixed(2);
    m.streak += 1;
    if (m.streak >= C.mastery.correctStreakToUp && m.step < C.mastery.steps.length - 1) {
      m.step += 1;
      m.streak = 0;
    }
  } else {
    m.streak = 0;
    m.step = Math.max(0, m.step - 1); // baja un escalón: ni tan difícil
  }
  return {
    correct,
    points: +points.toFixed(2),
    answer: exercise.answer,
    // Teach-first: al fallar se re-enseña antes de re-preguntar.
    reteach: correct ? null : {
      word: exercise.word, phonetic: exercise.phonetic, meaning: exercise.meaning,
      phrase: exercise.phrase, phraseEs: exercise.phraseEs, zone: exercise.zone,
    },
    progress: masteryProgress(profile, exercise.rank),
  };
}


// ---------------------------------------------------------------------------
// Tablero de destino y atributos permanentes (Fase 2)
// ---------------------------------------------------------------------------

/** Banda de frecuencia de una palabra (0 = las 100 más frecuentes). */
export function wordBand(rank) {
  return Math.floor((rank - 1) / C.board.bandSize);
}

/**
 * Atributos permanentes desbloqueados dominando palabras en contextos
 * distintos. Cada nivel de desbloqueo de una palabra suma valor a su
 * atributo, escalado por la dificultad (banda) de la palabra. Es progreso
 * real de conocimiento: no se compra y cuenta en el Coliseo dentro del
 * techo total de ventaja.
 */
export function masteryAttributes(profile) {
  const byAttribute = {};
  for (const a of C.mastery.attributes) {
    byAttribute[a] = { attribute: a, name: C.mastery.attributeNames[a], value: 0, words: 0, unlocks: 0 };
  }
  let total = 0, unlocks = 0;
  for (const [rankKey, m] of Object.entries(profile.mastery || {})) {
    const rank = Number(rankKey);
    const level = C.mastery.unlockThresholds.filter((t) => (m.points || 0) >= t).length;
    if (!level) continue;
    const scale = C.mastery.difficultyScale[Math.min(wordBand(rank), C.mastery.difficultyScale.length - 1)];
    const value = level * C.mastery.attributeValuePerLevel * scale;
    const bucket = byAttribute[wordAttribute(rank)];
    bucket.value += value; bucket.words += 1; bucket.unlocks += level;
    total += value; unlocks += level;
  }
  // Fase 4: niveles del árbol de maestría (consumen unidades de la palabra
  // y exigen dominio demostrado) suman al mismo atributo de la palabra.
  for (const [rankKey, level] of Object.entries(profile.tree || {})) {
    if (!level) continue;
    const rank = Number(rankKey);
    const scale = C.mastery.difficultyScale[Math.min(wordBand(rank), C.mastery.difficultyScale.length - 1)];
    const value = level * C.economy.tree.attributeValuePerLevel * scale;
    const bucket = byAttribute[wordAttribute(rank)];
    bucket.value += value; bucket.unlocks += level;
    total += value; unlocks += level;
  }
  for (const b of Object.values(byAttribute)) b.value = +b.value.toFixed(4);
  return { byAttribute, total: +total.toFixed(4), unlocks };
}

/** Resumen del tablero: zonas NYC, bandas de frecuencia y atributos. */
export function boardView(words, profile) {
  const zones = new Map(), bands = new Map();
  let started = 0, mastered = 0;
  for (const w of words) {
    const m = profile.mastery?.[String(w.rank)];
    const level = m ? C.mastery.unlockThresholds.filter((t) => (m.points || 0) >= t).length : 0;
    const isStarted = Boolean(m && (m.attempts > 0 || m.points > 0));
    const isMastered = level >= C.board.masteredAtLevel;
    if (isStarted) started += 1;
    if (isMastered) mastered += 1;
    for (const [map, key, label] of [
      [zones, w.zone, w.zone],
      [bands, wordBand(w.rank), `${wordBand(w.rank) * C.board.bandSize + 1}–${Math.min(words.length, (wordBand(w.rank) + 1) * C.board.bandSize)}`],
    ]) {
      if (!map.has(key)) map.set(key, { key, label, total: 0, started: 0, mastered: 0, points: 0 });
      const b = map.get(key);
      b.total += 1; b.started += isStarted ? 1 : 0; b.mastered += isMastered ? 1 : 0;
      b.points = +(b.points + (m?.points || 0)).toFixed(2);
    }
  }
  return {
    zones: [...zones.values()].map((z) => ({ zone: z.key, ...z })),
    bands: [...bands.values()].sort((a, b) => a.key - b.key).map((b) => ({ band: b.key, ...b })),
    attributes: masteryAttributes(profile),
    totals: {
      words: words.length, wordsStarted: started, wordsMastered: mastered,
      points: +Object.values(profile.mastery || {}).reduce((s, m) => s + (m.points || 0), 0).toFixed(2),
      unlocks: masteryAttributes(profile).unlocks,
    },
  };
}

/** Nodos del tablero de una zona o banda: cada palabra, su nodo. */
export function boardNodes(words, profile, { zone, band } = {}) {
  return words
    .filter((w) => (zone ? w.zone === zone : true) && (band == null || band === '' ? true : wordBand(w.rank) === Number(band)))
    .map((w) => {
      // Sin masteryOf(): mirar el tablero no debe crear progreso fantasma.
      const m = profile.mastery?.[String(w.rank)];
      const points = m?.points || 0;
      const level = C.mastery.unlockThresholds.filter((t) => points >= t).length;
      return {
        rank: w.rank, word: w.word, meaning: w.meaning, phonetic: w.phonetic,
        zone: w.zone, band: wordBand(w.rank),
        points: +points.toFixed(2), contexts: m ? Object.keys(m.contexts || {}).length : 0,
        unlockLevel: level,
        nextUnlockAt: level < C.mastery.unlockThresholds.length ? C.mastery.unlockThresholds[level] : null,
        attribute: wordAttribute(w.rank),
        attributeName: C.mastery.attributeNames[wordAttribute(w.rank)],
        step: m?.step || 0,
        treeLevel: profile.tree?.[w.rank] || 0, // Fase 4: árbol 0-9 por nodo
        units: profile.wordUnits?.[w.rank] || 0,
      };
    });
}

// ---------------------------------------------------------------------------
// Especialización sin clases fijas (Fase 3) y ledger de recompensas
// ---------------------------------------------------------------------------

/**
 * Especialización derivada del equipamiento y atributos puestos: no hay
 * clases permanentes; cambiar de equipo cambia el rol. Devuelve el rol
 * principal y la puntuación de cada rol (para que el jugador vea qué
 * equipo lo acerca a otro rol).
 */
export function specialization(profile) {
  const t = equippedTotals(profile);
  const sword = findItem(profile, profile.equipped.espada);
  const swordScore = sword ? itemStats(sword).score : 0;
  const attrs = masteryAttributes(profile).byAttribute;
  const sp = {};
  for (const slot of C.slots) {
    const item = findItem(profile, profile.equipped[slot]);
    if (item) sp[item.special] = (sp[item.special] || 0) + itemStats(item).special;
  }
  const scores = {
    tanque: t.life / 6 + t.defense * 1.2 + (sp.escudo || 0) * 1200 + (sp.contraataque || 0) * 800,
    curador: (sp.curacion || 0) * 2000 + (sp.regeneracion || 0) * 1400 + attrs.curacion.value * 1200,
    atacante: swordScore * 0.6 + attrs.poder.value * 1200 + (sp.contraataque || 0) * 800,
    protector: t.defense * 1.8 + (sp.escudo || 0) * 2200 + attrs.proteccion.value * 1200,
    soporte: (sp.resurreccion || 0) * 2200 + (sp.curacion || 0) * 1000 + (sp.regeneracion || 0) * 1000,
  };
  let role = 'atacante';
  for (const r of C.specialization.roles) if (scores[r] > scores[role]) role = r;
  return {
    role,
    name: C.specialization.names[role],
    icon: C.specialization.icons[role],
    desc: C.specialization.desc[role],
    bonus: C.specialization.bonus[role],
    scores: Object.fromEntries(Object.entries(scores).map(([k, v]) => [k, Math.round(v)])),
  };
}

/**
 * Registra una recompensa en el ledger del perfil. Gancho para el motor
 * económico futuro (Parte 2): toda recompensa cooperativa queda asentada
 * con fuente y detalle, reutilizable para auditoría/anti-manipulación.
 */
export function recordReward(profile, entry, { now = Date.now() } = {}) {
  if (!Array.isArray(profile.rewardsLedger)) profile.rewardsLedger = [];
  profile.rewardsLedger.push({ at: now, ...entry });
  if (profile.rewardsLedger.length > 100) {
    profile.rewardsLedger.splice(0, profile.rewardsLedger.length - 100);
  }
  return profile.rewardsLedger.at(-1);
}

// ---------------------------------------------------------------------------
// Vista pública completa del perfil
// ---------------------------------------------------------------------------

export function profileView(profile) {
  const totals = equippedTotals(profile);
  const score = equipmentScore(profile);
  const masteryPoints = Object.values(profile.mastery)
    .reduce((sum, m) => sum + (m.points || 0), 0);
  return {
    id: profile.id,
    name: profile.name,
    gold: profile.gold,
    crownGold: profile.crownGold,
    items: profile.items.map(itemView),
    equipped: { ...profile.equipped },
    stones: { ...profile.stones },
    totals: { life: totals.life, defense: totals.defense, bestSpecial: totals.bestSpecial },
    score,
    coliseo: coliseoMods(profile),
    mastery: {
      totalPoints: +masteryPoints.toFixed(2),
      wordsStarted: Object.keys(profile.mastery).length,
      attributes: masteryAttributes(profile),
    },
    bossWins: { ...(profile.bossWins || {}) },
    economy: {
      goldReserved: profile.goldReserved || 0,
      wordTypes: Object.keys(profile.wordUnits || {}).filter((r) => profile.wordUnits[r] > 0).length,
      totalUnits: Object.values(profile.wordUnits || {}).reduce((a, n) => a + n, 0),
      treeLevels: Object.values(profile.tree || {}).reduce((a, n) => a + n, 0),
    },
    specialization: specialization(profile),
    society: {
      clanId: profile.clanId || null,
      gems: { rubi: 0, zafiro: 0, esmeralda: 0, ...(profile.gems || {}) },
      contributions: { gems: 0, words: 0, gold: 0, expeditions: 0, ...(profile.contributions || {}) },
      royalty: profile.royalty
        ? { points: profile.royalty.points || 0, title: profile.royalty.title || null, mult: profile.royalty.mult || 1 }
        : { points: 0, title: null, mult: 1 },
    },
    stats: { ...profile.stats },
  };
}
