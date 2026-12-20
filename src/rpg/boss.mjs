// KELO RPG · jefes de capítulo + QTE cinematográficos (Fase 2 del Blueprint)
// ============================================================================
// GUÍA RÁPIDA (60 segundos)
// ----------------------------------------------------------------------------
// Este archivo es el motor de los jefes de capítulo de KeloLingo (uno por
// unidad del currículo) y de los eventos QTE individuales (esquivar, bloquear,
// contraatacar, resucitar, ejecutar). No sabe de HTTP ni de DOM: recibe el
// perfil (objeto JSON) y el CURRICULUM de la unidad, muta profile.boss y
// devuelve vistas públicas; quien lo guarda es http.mjs/store. Todos los
// números viven en config.mjs (secciones boss y qte); si faltan, aquí hay
// defaults defensivos idénticos a los del Blueprint.
//
// INVARIANTES que el motor hace cumplir siempre:
//   · Los ejercicios del jefe salen SOLO del contenido de su unidad
//     (palabras y frases de sus lecciones): el jefe examina lo estudiado.
//   · La respuesta correcta jamás viaja en bossPublic: pending/telegraph/qte
//     guardan `answer` en el servidor y la vista pública la recorta.
//   · El ataque telegrafiado no muestra contador visible al cliente: solo
//     `expiresAt` para que la UI anime el aviso; el tiempo lo juzga el
//     servidor al responder (expirado = golpe recibido).
//   · Recompensas de victoria decididas en servidor: oro + piedra posible +
//     cofre posible vía rollChestReward (el equipamiento solo nace jugando,
//     nunca se compra: aquí tampoco existe ese camino).
//   · Una resurrección por combate; la ejecución se ofrece una sola vez al
//     caer el jefe al executeAtHpFrac de vida. Estados terminales
//     (victoria/derrota) no pagan dos veces ni aceptan más respuestas.
//   · RNG y reloj inyectables (tests deterministas); en producción
//     Math.random/Date.now del servidor.
//
// Ejemplo ejecutable:
//   import { startBoss, answerBoss, bossTelegraph } from './boss.mjs';
//   const state = startBoss(profile, 'u1', CURRICULUM);   // vista pública
//   const r = answerBoss(profile, CURRICULUM, 'hello');   // golpe o error
//   const t = bossTelegraph(profile, CURRICULUM);         // ¿ataca el jefe?
// ============================================================================

import { RPG_CONFIG as C } from './config.mjs';
import { RpgError, coliseoMods, rollChestReward, masteryExercise, weightedPick } from './engine.mjs';

import { CURRICULUM } from '../../site/lingo/content.mjs';
export const BOSS_UNITS = Object.freeze(CURRICULUM.map(unit => unit.id));

// Defaults defensivos: si config.mjs aún no trae boss/qte, el motor funciona
// con los números del Blueprint. Cuando config los trae, manda config.
const BOSS_DEFAULTS = {
  baseHp: 600, hpPerUnit: 180, playerBaseHp: 1000,
  hitDamage: [55, 85], comboDamagePerStreak: 4, errorDamage: 45,
  attackDamage: [60, 95], attackEveryMs: [14000, 24000], telegraphMs: 6000,
  qteChance: 0.22, executeAtHpFrac: 0.15,
  rewards: { gold: [80, 160], stoneChance: 0.7, chestChance: 0.35 },
  bosses: {},
};
const QTE_DEFAULTS = {
  types: ['esquivar', 'bloquear', 'contraatacar', 'resucitar', 'ejecutar'],
  typeNames: {
    esquivar: '¡Esquiva!', bloquear: '¡Bloquea!', contraatacar: '¡Contraataca!',
    resucitar: '¡Levántate!', ejecutar: '¡Ejecuta!',
  },
  windowMs: 9000, healFrac: 0.18, shieldGain: 60,
  counterDamage: [70, 110], executeDamage: 9999, resurrectHpFrac: 0.35,
  standaloneGold: [5, 15], standaloneMaxPerDay: 12,
};
// QTE que pueden salir al azar en combate (resucitar/ejecutar tienen su
// propio disparador: caer tú o dejar al jefe al borde de la muerte).
const RANDOM_QTE_TYPES = ['esquivar', 'bloquear', 'contraatacar'];

const bossCfg = () => {
  const b = C.boss || {};
  return { ...BOSS_DEFAULTS, ...b, rewards: { ...BOSS_DEFAULTS.rewards, ...(b.rewards || {}) }, bosses: b.bosses || {} };
};
const qteCfg = () => ({ ...QTE_DEFAULTS, ...(C.qte || {}), typeNames: { ...QTE_DEFAULTS.typeNames, ...((C.qte || {}).typeNames || {}) } });

const pick = (arr, rng) => arr[Math.floor(rng() * arr.length)];
/** Entero aleatorio inclusivo en [lo, hi] con el RNG dado. */
const randRange = ([lo, hi], rng) => lo + Math.floor(rng() * (hi - lo + 1));
const shuffle = (arr, rng) => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
// Misma normalización que engine.mjs: sin acentos, sin mayúsculas, sin signos.
const norm = (s) => String(s || '').toLowerCase().normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9 ]/g, '').replace(/\s+/g, ' ').trim();
const sameAnswer = (given, answer) => norm(given) !== '' && norm(given) === norm(answer);

/** HP máximo del jefe de una unidad: base + escalón por capítulo (u1 = base). */
function bossMaxHpFor(unitId) {
  const cfg = bossCfg();
  return cfg.baseHp + cfg.hpPerUnit * BOSS_UNITS.indexOf(unitId);
}

function bossInfo(unitId) {
  const info = bossCfg().bosses[unitId] || {};
  const n = BOSS_UNITS.indexOf(unitId) + 1;
  return {
    name: info.name || `Jefe del capítulo ${n}`,
    icon: info.icon || '👹',
    desc: info.desc || CURRICULUM[n - 1]?.title || 'Demuestra lo aprendido en esta unidad para derrotarlo.',
  };
}

/** Catálogo público de jefes (para la pantalla de selección de capítulo). */
export function bossCatalog() {
  return BOSS_UNITS.map((unitId) => ({ unitId, ...bossInfo(unitId), hp: bossMaxHpFor(unitId) }));
}

// ---------------------------------------------------------------------------
// Contenido de la unidad y generación de ejercicios
// ---------------------------------------------------------------------------

/** Palabras y frases de TODAS las lecciones de la unidad, sin duplicados. */
function unitContent(units, unitId) {
  const unit = (Array.isArray(units) ? units : []).find((u) => u && u.id === unitId);
  if (!unit) throw new RpgError('unidad_no_encontrada', 404, 'Esa unidad no existe en el curso.');
  const words = [];
  const phrases = [];
  const seenW = new Set();
  const seenP = new Set();
  for (const lesson of unit.lessons || []) {
    for (const w of lesson.words || []) {
      if (!w || !w.en || !w.es || seenW.has(norm(w.en))) continue;
      seenW.add(norm(w.en));
      words.push({ en: w.en, es: w.es, fon: w.fon || '' });
    }
    for (const p of lesson.phrases || []) {
      if (!p || !p.en || !p.es || seenP.has(norm(p.en))) continue;
      seenP.add(norm(p.en));
      phrases.push({ en: p.en, es: p.es, fon: p.fon || '' });
    }
  }
  if (!words.length && !phrases.length) {
    throw new RpgError('unidad_sin_contenido', 422, 'Esta unidad todavía no tiene contenido para su jefe.');
  }
  return { unit, words, phrases };
}

/** Opciones: la respuesta + hasta 3 distractores distintos de la misma unidad. */
function buildOptions(answer, pool, rng) {
  const distractors = [];
  const used = new Set([norm(answer)]);
  for (const cand of shuffle(pool, rng)) {
    if (distractors.length >= 3) break;
    if (!cand || used.has(norm(cand))) continue;
    used.add(norm(cand));
    distractors.push(cand);
  }
  return shuffle([answer, ...distractors], rng);
}

const EXERCISE_KINDS = ['significado', 'inverso', 'completar', 'traducir_frase'];
const STOPWORDS = new Set(['the', 'a', 'an', 'is', 'are', 'am', 'i', 'you', 'he', 'she', 'it', 'we', 'they', 'to', 'of', 'in', 'on', 'at', 'my', 'your', 'me', 'do', 'does', 'and', 'or', 'for', 'with', 'this', 'that']);

/**
 * Genera UN ejercicio solo con contenido de la unidad. `seq` rota el tipo:
 * significado EN→ES, inverso ES→EN, completar frase con hueco y traducir
 * frase ES→EN. Si el tipo que toca no tiene material (p. ej. sin frases),
 * cae al siguiente tipo viable. Devuelve el ejercicio CON respuesta: es
 * estado de servidor, jamás se envía tal cual al cliente.
 */
function makeExercise(content, seq, rng) {
  const { words, phrases } = content;
  for (let i = 0; i < EXERCISE_KINDS.length; i++) {
    const kind = EXERCISE_KINDS[(seq + i) % EXERCISE_KINDS.length];

    if (kind === 'significado' && words.length >= 2) {
      const w = pick(words, rng);
      return {
        kind, answer: w.es, speak: w.en,
        prompt: `¿Qué significa «${w.en}»${w.fon ? ` (${w.fon})` : ''}?`,
        options: buildOptions(w.es, words.map((x) => x.es), rng),
        reteach: { en: w.en, es: w.es, fon: w.fon },
      };
    }
    if (kind === 'inverso' && words.length >= 2) {
      const w = pick(words, rng);
      return {
        kind, answer: w.en, speak: null, // no pronunciar la respuesta
        prompt: `¿Cómo se dice «${w.es}» en inglés?`,
        options: buildOptions(w.en, words.map((x) => x.en), rng),
        reteach: { en: w.en, es: w.es, fon: w.fon },
      };
    }
    if (kind === 'completar' && phrases.length && words.length >= 2) {
      // Frase de la unidad con hueco: se tapa una palabra de la lección que
      // aparezca en la frase; si ninguna aparece, una palabra con peso de
      // la propia frase (nunca un artículo/pronombre).
      for (const phrase of shuffle(phrases, rng)) {
        const inPhrase = words.filter((w) => new RegExp(`\\b${w.en.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(phrase.en));
        let answer = null;
        let blanked = null;
        if (inPhrase.length) {
          const w = pick(inPhrase, rng);
          answer = phrase.en.match(new RegExp(`\\b${w.en.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i'))[0];
          blanked = phrase.en.replace(new RegExp(`\\b${w.en.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i'), '____');
        } else {
          const tokens = phrase.en.replace(/[^A-Za-z' ]/g, '').split(/\s+/)
            .filter((t) => t.length >= 3 && !STOPWORDS.has(t.toLowerCase()));
          if (!tokens.length) continue;
          answer = pick(tokens, rng);
          blanked = phrase.en.replace(new RegExp(`\\b${answer}\\b`, 'i'), '____');
        }
        const w = words.find((x) => norm(x.en) === norm(answer));
        return {
          kind, answer, speak: phrase.en,
          prompt: `Completa la frase: «${blanked}» — ${phrase.es}`,
          options: buildOptions(answer, words.map((x) => x.en), rng),
          reteach: { en: answer, es: w ? w.es : phrase.es, fon: w ? w.fon : '', phrase: phrase.en, phraseEs: phrase.es },
        };
      }
      continue; // ninguna frase sirvió: probar el siguiente tipo
    }
    if (kind === 'traducir_frase' && phrases.length >= 2) {
      const p = pick(phrases, rng);
      return {
        kind, answer: p.en, speak: null, // no pronunciar la respuesta
        prompt: `Traduce la frase: «${p.es}»`,
        options: buildOptions(p.en, phrases.map((x) => x.en), rng),
        reteach: { en: p.en, es: p.es, fon: p.fon, phrase: p.en, phraseEs: p.es },
      };
    }
  }
  // Contenido mínimo (una sola palabra/frase): pregunta directa sin rotación.
  if (words.length) {
    const w = words[0];
    return {
      kind: 'significado', answer: w.es, speak: w.en,
      prompt: `¿Qué significa «${w.en}»${w.fon ? ` (${w.fon})` : ''}?`,
      options: [w.es],
      reteach: { en: w.en, es: w.es, fon: w.fon },
    };
  }
  const p = phrases[0];
  return {
    kind: 'traducir_frase', answer: p.en, speak: null,
    prompt: `Traduce la frase: «${p.es}»`,
    options: [p.en],
    reteach: { en: p.en, es: p.es, fon: p.fon, phrase: p.en, phraseEs: p.es },
  };
}

/** Vista pública de un ejercicio interno: sin `answer` ni `reteach`. */
const publicExercise = (ex) => (ex
  ? { prompt: ex.prompt, options: ex.options, speak: ex.speak ?? null, kind: ex.kind }
  : null);

// ---------------------------------------------------------------------------
// Estado del combate
// ---------------------------------------------------------------------------

function ensureBossFields(profile) {
  if (!profile.stats) profile.stats = {};
  for (const k of ['bossWins', 'bossPlayed', 'qteWon', 'qtePlayed']) {
    if (typeof profile.stats[k] !== 'number') profile.stats[k] = 0;
  }
  if (!profile.bossWins || typeof profile.bossWins !== 'object') profile.bossWins = {};
  if (!profile.stones) profile.stones = {};
}

function requireBoss(profile) {
  if (!profile || !profile.boss) {
    throw new RpgError('sin_jefe', 409, 'No tienes ningún jefe activo. Elige un capítulo para empezar el combate.');
  }
  return profile.boss;
}

/**
 * Vista pública del combate SIN respuestas secretas. Sin jefe activo
 * devuelve active:false (no lanza: es una vista, no una acción).
 */
export function bossPublic(profile) {
  const b = profile && profile.boss;
  if (!b) {
    return {
      active: false, unitId: null, boss: null, player: null,
      round: 0, correct: 0, errors: 0,
      telegraph: null, qte: null, exercise: null, finished: null,
    };
  }
  const info = bossInfo(b.unitId);
  const view = {
    active: !b.finished,
    unitId: b.unitId,
    boss: { name: info.name, icon: info.icon, desc: info.desc, hp: Math.max(0, b.bossHp), maxHp: b.bossMaxHp },
    player: { hp: Math.max(0, b.playerHp), maxHp: b.playerMaxHp, shield: b.shield || 0 },
    round: b.round, correct: b.correct, errors: b.errors,
    telegraph: b.telegraph
      ? { type: b.telegraph.type, expiresAt: b.telegraph.expiresAt, exercise: publicExercise(b.telegraph.exercise) }
      : null,
    qte: b.qte
      ? {
        type: b.qte.type, name: qteCfg().typeNames[b.qte.type] || b.qte.type,
        expiresAt: b.qte.expiresAt, ...publicExercise(b.qte.exercise),
      }
      : null,
    exercise: publicExercise(b.pending),
    finished: b.finished || null,
  };
  if (b.rewards) view.rewards = b.rewards;
  return view;
}

/**
 * Empieza el combate contra el jefe de una unidad. La vida del jugador
 * incluye el equipo vía coliseoMods (hpMult, dentro del techo +40%).
 * Si había un combate activo, se abandona (no cuenta como derrota) y
 * empieza uno nuevo. Devuelve la vista pública ya con el primer ejercicio.
 */
export function startBoss(profile, unitId, units, { rng = Math.random, now = Date.now() } = {}) {
  if (!BOSS_UNITS.includes(unitId)) {
    throw new RpgError('unidad_invalida', 400, 'Ese capítulo no tiene jefe. Elige una unidad de la ruta.');
  }
  const content = unitContent(units, unitId); // valida unidad y contenido
  ensureBossFields(profile);
  const cfg = bossCfg();
  const playerMaxHp = Math.round(cfg.playerBaseHp * coliseoMods(profile).hpMult);
  const bossMaxHp = bossMaxHpFor(unitId);
  profile.boss = {
    unitId,
    bossHp: bossMaxHp, bossMaxHp,
    playerHp: playerMaxHp, playerMaxHp,
    shield: 0, round: 0, correct: 0, errors: 0,
    streak: 0, exSeq: 0,
    pending: null, telegraph: null, qte: null,
    resurrected: false, executeOffered: false,
    startedAt: now,
    nextAttackAt: now + randRange(cfg.attackEveryMs, rng),
    finished: null, rewards: null,
  };
  profile.boss.pending = makeExercise(content, profile.boss.exSeq++, rng);
  return bossPublic(profile);
}

/**
 * Siguiente ejercicio normal del combate. Si hay ataque telegrafiado, QTE
 * activo o el combate terminó, no genera nada: devuelve el estado tal cual.
 * Si ya hay un ejercicio pendiente lo devuelve sin cambiarlo (sin re-roll:
 * no se puede farmear la pregunta fácil pidiendo otra).
 */
export function bossNextExercise(profile, units, { rng = Math.random, now = Date.now() } = {}) {
  const b = requireBoss(profile);
  if (b.finished || b.telegraph || b.qte || b.pending) return bossPublic(profile);
  const content = unitContent(units, b.unitId);
  b.pending = makeExercise(content, b.exSeq++, rng);
  return bossPublic(profile);
}

// ---------------------------------------------------------------------------
// Daño, muerte, victoria: piezas compartidas por todas las respuestas
// ---------------------------------------------------------------------------

/** Daño al jugador: el escudo absorbe primero. Devuelve el desglose real. */
function damagePlayer(b, amount) {
  const absorbed = Math.min(b.shield || 0, amount);
  b.shield = (b.shield || 0) - absorbed;
  const hpLost = amount - absorbed;
  b.playerHp = Math.max(0, b.playerHp - hpLost);
  return { hpLost, absorbed };
}

/** Daño al jefe, recortado a su vida restante (sin overkill en el reporte). */
function damageBoss(b, amount) {
  const applied = Math.min(b.bossHp, amount);
  b.bossHp = Math.max(0, b.bossHp - amount);
  return applied;
}

/** Dispara un QTE dentro del combate con un ejercicio de la unidad. */
function triggerQte(profile, content, type, rng, now) {
  const b = profile.boss;
  b.qte = {
    type,
    expiresAt: now + qteCfg().windowMs,
    exercise: makeExercise(content, b.exSeq++, rng),
  };
  b.pending = null;
  return type;
}

/**
 * Victoria: recompensas decididas en servidor (oro, piedra posible, cofre
 * posible vía rollChestReward, que es el único camino del equipamiento).
 * Idempotente: si ya terminó, no vuelve a pagar.
 */
function finishVictory(profile, rng, now) {
  const b = profile.boss;
  if (b.finished) return b.rewards;
  ensureBossFields(profile);
  const cfg = bossCfg();
  const gold = randRange(cfg.rewards.gold, rng);
  profile.gold = (profile.gold || 0) + gold;
  let stone = null;
  if (rng() < cfg.rewards.stoneChance) {
    const type = pick(C.stones.types, rng);
    const quality = weightedPick(C.stones.dropOdds, rng);
    const key = `${type}:${quality}`;
    profile.stones[key] = (profile.stones[key] || 0) + 1;
    stone = { type, quality, key, name: C.stones.typeNames[type], icon: C.stones.typeIcons[type] };
  }
  const chest = rng() < cfg.rewards.chestChance ? rollChestReward(profile, { rng, now }) : null;
  b.rewards = { gold, stone, chest };
  b.finished = 'victoria';
  b.pending = null; b.telegraph = null; b.qte = null;
  profile.stats.bossWins += 1;
  profile.stats.bossPlayed += 1;
  profile.bossWins[b.unitId] = true;
  return b.rewards;
}

/** Derrota definitiva (ya resucitó una vez o falló la resurrección). */
function finishDefeat(profile) {
  const b = profile.boss;
  if (b.finished) return;
  ensureBossFields(profile);
  b.finished = 'derrota';
  b.pending = null; b.telegraph = null; b.qte = null;
  profile.stats.bossPlayed += 1;
}

/**
 * Tras recibir daño mortal: si aún no resucitó, dispara el QTE de
 * resurrección; si ya resucitó, derrota. Devuelve el evento a reportar
 * o null si el jugador sigue en pie.
 */
function handlePlayerDown(profile, content, rng, now) {
  const b = profile.boss;
  if (b.playerHp > 0 || b.finished) return null;
  if (!b.resurrected) {
    triggerQte(profile, content, 'resucitar', rng, now);
    return 'qte_resucitar';
  }
  finishDefeat(profile);
  return 'derrota';
}

/**
 * Cierre común tras un golpe que deja al jefe vivo: ¿ejecución (una vez,
 * al caer al executeAtHpFrac), QTE al azar, o siguiente ejercicio normal?
 * Devuelve el tipo de QTE disparado o null.
 */
function afterBossSurvives(profile, content, rng, now) {
  const b = profile.boss;
  const cfg = bossCfg();
  if (!b.executeOffered && b.bossHp > 0 && b.bossHp <= cfg.executeAtHpFrac * b.bossMaxHp) {
    b.executeOffered = true;
    return triggerQte(profile, content, 'ejecutar', rng, now);
  }
  if (rng() < cfg.qteChance) {
    return triggerQte(profile, content, pick(RANDOM_QTE_TYPES, rng), rng, now);
  }
  b.pending = makeExercise(content, b.exSeq++, rng);
  return null;
}

const reteachView = (ex) => ({
  answer: ex.answer,
  ...(ex.reteach || {}),
  message: ex.reteach && ex.reteach.phrase
    ? `Era «${ex.answer}». Frase completa: ${ex.reteach.phrase} (${ex.reteach.phraseEs}).`
    : `Era «${ex.answer}»${ex.reteach ? `: ${ex.reteach.en} = ${ex.reteach.es}` : ''}.`,
});

// ---------------------------------------------------------------------------
// Respuestas del combate
// ---------------------------------------------------------------------------

/**
 * Responde el ejercicio normal en curso. Acierto: golpe al jefe
 * (hitDamage × dmgMult del Coliseo + combo pequeño por racha, con techo).
 * Error: el jefe contraataca (errorDamage, el escudo absorbe primero) y
 * se re-enseña la respuesta (teach-first). Después se resuelven, en orden:
 * victoria, caída del jugador (resurrección o derrota), ejecución, QTE al
 * azar o siguiente ejercicio.
 */
export function answerBoss(profile, units, answer, { rng = Math.random, now = Date.now() } = {}) {
  const b = requireBoss(profile);
  if (b.finished) throw new RpgError('jefe_terminado', 409, 'Este combate ya terminó. Empieza otro cuando quieras.');
  if (b.qte) throw new RpgError('qte_activo', 409, '¡Hay un evento en curso! Responde eso primero.');
  if (b.telegraph) throw new RpgError('ataque_en_curso', 409, '¡El jefe está atacando! Esquiva o bloquea primero.');
  if (!b.pending) throw new RpgError('sin_ejercicio', 409, 'No hay ejercicio en curso. Pide el siguiente.');
  const content = unitContent(units, b.unitId);
  const cfg = bossCfg();
  const ex = b.pending;
  b.pending = null;
  b.round += 1;
  const correct = sameAnswer(answer, ex.answer);
  let event;
  let message;
  let damageToBoss = 0;
  let damageToPlayer = 0;
  let shieldAbsorbed = 0;
  let reteach = null;
  let qte = null;

  if (correct) {
    b.correct += 1;
    b.streak = (b.streak || 0) + 1;
    const combo = cfg.comboDamagePerStreak * Math.min(b.streak - 1, 5);
    const raw = Math.round(randRange(cfg.hitDamage, rng) * coliseoMods(profile).dmgMult) + combo;
    damageToBoss = damageBoss(b, raw);
    event = 'golpe';
    message = b.streak >= 3
      ? `¡Combo x${b.streak}! Golpe de ${damageToBoss} al jefe.`
      : `¡Bien! Golpe de ${damageToBoss} al jefe.`;
  } else {
    b.errors += 1;
    b.streak = 0;
    const hit = damagePlayer(b, cfg.errorDamage);
    damageToPlayer = hit.hpLost;
    shieldAbsorbed = hit.absorbed;
    reteach = reteachView(ex);
    event = 'error';
    message = `El jefe aprovecha tu error y te golpea por ${cfg.errorDamage}.`;
  }

  if (b.bossHp <= 0) {
    finishVictory(profile, rng, now);
    event = 'victoria';
    message = `¡${bossInfo(b.unitId).name} ha caído! Capítulo conquistado.`;
  } else {
    const down = handlePlayerDown(profile, content, rng, now);
    if (down) {
      event = down;
      message = down === 'derrota'
        ? 'Has caído. Estudia la unidad y vuelve por la revancha.'
        : '¡Estás en el suelo! Responde bien y levántate.';
    } else if (correct) {
      qte = afterBossSurvives(profile, content, rng, now);
      if (qte === 'ejecutar') message = '¡El jefe está al borde! ¡Ejecútalo!';
      else if (qte) message = `${qteCfg().typeNames[qte] || '¡Evento!'} Responde rápido.`;
    } else {
      b.pending = makeExercise(content, b.exSeq++, rng);
    }
  }

  return {
    correct, event, damageToBoss, damageToPlayer, shieldAbsorbed,
    ...(reteach ? { reteach } : {}),
    qte, message, state: bossPublic(profile),
  };
}

/**
 * ¿Toca ataque del jefe? Si now >= nextAttackAt y no hay QTE/telegraph ni
 * combate terminado, crea el ataque telegrafiado: aviso animado/sonoro en
 * el cliente (sin contador visible) + ejercicio de la unidad para
 * esquivar/bloquear. Interrumpe el ejercicio normal en curso. Si no toca,
 * devuelve el estado sin cambios (seguro para polling).
 */
export function bossTelegraph(profile, units, { rng = Math.random, now = Date.now() } = {}) {
  const b = requireBoss(profile);
  if (b.finished || b.qte || b.telegraph || now < b.nextAttackAt) return bossPublic(profile);
  const content = unitContent(units, b.unitId);
  b.telegraph = {
    type: 'ataque',
    expiresAt: now + bossCfg().telegraphMs,
    exercise: makeExercise(content, b.exSeq++, rng),
  };
  b.pending = null; // el ataque interrumpe: primero sobrevive
  return bossPublic(profile);
}

/**
 * Responde el ataque telegrafiado. Acierto a tiempo: esquivado, 0 daño.
 * Fallo o expirado: daño attackDamage (el escudo absorbe primero).
 * Limpia el telegraph, programa el próximo ataque y genera el siguiente
 * ejercicio normal; la caída del jugador se maneja igual que en answerBoss.
 */
export function answerTelegraph(profile, units, answer, { rng = Math.random, now = Date.now() } = {}) {
  const b = requireBoss(profile);
  if (b.finished) throw new RpgError('jefe_terminado', 409, 'Este combate ya terminó. Empieza otro cuando quieras.');
  if (!b.telegraph) throw new RpgError('sin_ataque', 409, 'El jefe no está atacando ahora mismo.');
  const content = unitContent(units, b.unitId);
  const cfg = bossCfg();
  const ex = b.telegraph.exercise;
  const expired = now > b.telegraph.expiresAt;
  b.telegraph = null;
  b.nextAttackAt = now + randRange(cfg.attackEveryMs, rng);
  const correct = !expired && sameAnswer(answer, ex.answer);
  let event;
  let message;
  let damageToPlayer = 0;
  let shieldAbsorbed = 0;
  let reteach = null;

  if (correct) {
    b.correct += 1;
    event = 'esquivado';
    message = '¡Esquivado! El golpe del jefe corta el aire.';
  } else {
    b.errors += 1;
    b.streak = 0;
    const raw = randRange(cfg.attackDamage, rng);
    const hit = damagePlayer(b, raw);
    damageToPlayer = hit.hpLost;
    shieldAbsorbed = hit.absorbed;
    reteach = reteachView(ex);
    event = expired ? 'ataque_expirado' : 'golpe_recibido';
    message = expired
      ? `¡Demasiado tarde! El jefe te golpea por ${raw}.`
      : `¡No esquivaste! El jefe te golpea por ${raw}.`;
  }

  const down = handlePlayerDown(profile, content, rng, now);
  if (down) {
    event = down;
    message = down === 'derrota'
      ? 'El golpe te deja fuera de combate. Vuelve por la revancha.'
      : '¡Ese golpe te tumbó! Responde bien y levántate.';
  } else {
    b.pending = makeExercise(content, b.exSeq++, rng);
  }

  return {
    correct, expired, event, damageToBoss: 0, damageToPlayer, shieldAbsorbed,
    ...(reteach ? { reteach } : {}),
    qte: b.qte ? b.qte.type : null, message, state: bossPublic(profile),
  };
}

/**
 * Resuelve el QTE en curso según su tipo (expirado = fallo):
 *   esquivar     acierto: escudo += shieldGain · fallo: golpe errorDamage
 *   bloquear     acierto: curación healFrac + medio escudo · fallo: golpe
 *   contraatacar acierto: counterDamage × dmgMult al jefe · fallo: nada
 *   ejecutar     acierto: el jefe muere (victoria) · fallo: sobrevive con
 *                poca vida y contraataca con attackDamage
 *   resucitar    acierto: vuelves con resurrectHpFrac de vida · fallo: derrota
 * Al cerrar, reprograma el próximo ataque (respiro tras el evento) y
 * genera el siguiente ejercicio si el combate sigue.
 */
export function answerQte(profile, units, answer, { rng = Math.random, now = Date.now() } = {}) {
  const b = requireBoss(profile);
  if (b.finished) throw new RpgError('jefe_terminado', 409, 'Este combate ya terminó. Empieza otro cuando quieras.');
  if (!b.qte) throw new RpgError('sin_qte', 409, 'No hay ningún evento en curso ahora mismo.');
  const content = unitContent(units, b.unitId);
  const cfg = bossCfg();
  const q = qteCfg();
  const { type, exercise: ex } = b.qte;
  const expired = now > b.qte.expiresAt;
  b.qte = null;
  const correct = !expired && sameAnswer(answer, ex.answer);
  let event = correct ? 'qte_logrado' : 'qte_fallado';
  let message;
  let damageToBoss = 0;
  let damageToPlayer = 0;
  let shieldAbsorbed = 0;
  let heal = 0;
  let shieldGained = 0;
  let reteach = correct ? null : reteachView(ex);
  let chainedQte = null;

  const hitPlayer = (raw) => {
    const hit = damagePlayer(b, raw);
    damageToPlayer = hit.hpLost;
    shieldAbsorbed = hit.absorbed;
    return raw;
  };

  if (type === 'esquivar') {
    if (correct) {
      shieldGained = q.shieldGain;
      b.shield = (b.shield || 0) + shieldGained;
      b.correct += 1;
      message = `¡Esquiva perfecta! Ganas ${shieldGained} de escudo.`;
    } else {
      b.errors += 1; b.streak = 0;
      message = `No esquivaste a tiempo: golpe de ${hitPlayer(cfg.errorDamage)}.`;
    }
  } else if (type === 'bloquear') {
    if (correct) {
      heal = Math.min(b.playerMaxHp - b.playerHp, Math.round(q.healFrac * b.playerMaxHp));
      b.playerHp += heal;
      shieldGained = Math.round(q.shieldGain / 2);
      b.shield = (b.shield || 0) + shieldGained;
      b.correct += 1;
      message = `¡Bloqueo firme! Recuperas ${heal} de vida y ${shieldGained} de escudo.`;
    } else {
      b.errors += 1; b.streak = 0;
      message = `El bloqueo cede: golpe de ${hitPlayer(cfg.errorDamage)}.`;
    }
  } else if (type === 'contraatacar') {
    if (correct) {
      const raw = Math.round(randRange(q.counterDamage, rng) * coliseoMods(profile).dmgMult);
      damageToBoss = damageBoss(b, raw);
      b.correct += 1;
      message = `¡Contraataque brutal! ${damageToBoss} de daño al jefe.`;
    } else {
      b.errors += 1; b.streak = 0;
      message = 'La ventana se cerró: el jefe recupera la guardia.';
    }
  } else if (type === 'ejecutar') {
    if (correct) {
      damageToBoss = damageBoss(b, q.executeDamage);
      b.correct += 1;
      message = '¡Ejecución perfecta!';
    } else {
      b.errors += 1; b.streak = 0;
      // Sobrevive con poca vida (la que ya tenía, ≤ executeAtHpFrac) y pega.
      const raw = hitPlayer(randRange(cfg.attackDamage, rng));
      message = `¡Fallaste la ejecución! El jefe sobrevive y contraataca por ${raw}.`;
    }
  } else if (type === 'resucitar') {
    if (correct) {
      b.resurrected = true;
      b.playerHp = Math.round(q.resurrectHpFrac * b.playerMaxHp);
      heal = b.playerHp;
      b.correct += 1;
      event = 'resucitado';
      message = `¡Te levantas con ${b.playerHp} de vida! Esto no ha terminado.`;
    } else {
      b.errors += 1;
      finishDefeat(profile);
      event = 'derrota';
      message = 'No logras levantarte. Estudia la unidad y vuelve por la revancha.';
    }
  } else {
    throw new RpgError('qte_invalido', 400, 'Ese evento no existe.');
  }

  if (!b.finished && b.bossHp <= 0) {
    finishVictory(profile, rng, now);
    event = 'victoria';
    message = `¡${bossInfo(b.unitId).name} ha caído! Capítulo conquistado.`;
  } else if (!b.finished) {
    const down = handlePlayerDown(profile, content, rng, now);
    if (down) {
      event = down;
      if (down === 'qte_resucitar') message += ' ¡Estás en el suelo! Responde bien y levántate.';
      else message = 'Has caído. Estudia la unidad y vuelve por la revancha.';
    } else if (type === 'contraatacar' && correct
      && !b.executeOffered && b.bossHp <= cfg.executeAtHpFrac * b.bossMaxHp) {
      // El contraataque lo dejó al borde: encadena la ejecución.
      b.executeOffered = true;
      chainedQte = triggerQte(profile, content, 'ejecutar', rng, now);
      message += ' ¡Está al borde! ¡Ejecútalo!';
    } else {
      b.nextAttackAt = now + randRange(cfg.attackEveryMs, rng); // respiro
      b.pending = makeExercise(content, b.exSeq++, rng);
    }
  }

  return {
    correct, expired, event, type, damageToBoss, damageToPlayer, shieldAbsorbed,
    heal, shieldGained,
    ...(reteach ? { reteach } : {}),
    qte: chainedQte || (b.qte ? b.qte.type : null),
    message, state: bossPublic(profile),
  };
}

// ---------------------------------------------------------------------------
// QTE suelto (Coliseo / práctica, sobre las 721 palabras)
// ---------------------------------------------------------------------------

let qteSeq = 0;

/**
 * QTE independiente para Coliseo/práctica: ejercicio de maestría de una
 * palabra ya empezada (si no hay ninguna, una de la primera banda, suave).
 * Sin `type` sale esquivar/bloquear/contraatacar al azar; resucitar y
 * ejecutar solo si se piden explícitamente. `_answer`, `_rank` y
 * `_exercise` son SOLO servidor: http.mjs los guarda y no los envía (con
 * `_exercise` puede registrar la maestría vía recordMasteryAnswer).
 */
export function standaloneQte(words, profile, { rng = Math.random, now = Date.now(), type } = {}) {
  const q = qteCfg();
  const chosen = type || pick(RANDOM_QTE_TYPES, rng);
  if (!q.types.includes(chosen)) {
    throw new RpgError('qte_invalido', 400, 'Ese evento no existe.');
  }
  if (!Array.isArray(words) || !words.length) {
    throw new RpgError('sin_palabras', 422, 'No hay palabras disponibles para el evento.');
  }
  ensureBossFields(profile);
  const byRank = new Map(words.map((w) => [w.rank, w]));
  const started = Object.keys(profile.mastery || {})
    .map(Number).filter((rank) => byRank.has(rank));
  const rank = started.length
    ? pick(started, rng)
    : pick([...words].sort((a, b) => a.rank - b.rank).slice(0, 100), rng).rank;
  const exercise = masteryExercise(words, profile, rank, { rng });
  qteSeq = (qteSeq + 1) % 1e6;
  return {
    id: `qte_${now.toString(36)}_${qteSeq.toString(36)}_${Math.floor(rng() * 1e9).toString(36)}`,
    type: chosen,
    name: q.typeNames[chosen] || chosen,
    prompt: exercise.prompt,
    options: exercise.options,
    speak: exercise.speak ?? null,
    kind: exercise.kind,
    expiresAt: now + q.windowMs,
    _answer: exercise.answer,
    _rank: rank,
    _exercise: exercise,
  };
}

/**
 * Resuelve un QTE suelto (expirado = fallo, sin castigo duro: solo se
 * pierde el efecto y se re-enseña la respuesta). El efecto se registra en
 * el perfil para que Coliseo/práctica lo consuma:
 *   esquivar → profile.qteShield · bloquear/resucitar → profile.qteHeal
 *   contraatacar/ejecutar → profile.qteCounter
 * Además, todo acierto da oro pequeño con tope diario (stats), para que el
 * evento siempre pague algo sin convertirse en granja.
 */
export function resolveStandaloneQte(profile, pending, answer, { now = Date.now(), rng = Math.random } = {}) {
  if (!pending || !pending.type || pending._answer === undefined) {
    throw new RpgError('sin_qte', 409, 'No hay ningún evento en curso ahora mismo.');
  }
  ensureBossFields(profile);
  const q = qteCfg();
  const expired = now > (pending.expiresAt ?? Infinity);
  const correct = !expired && sameAnswer(answer, pending._answer);
  profile.stats.qtePlayed += 1;

  if (!correct) {
    return {
      correct: false, expired,
      effect: { kind: 'ninguno', amount: 0 },
      gold: 0,
      answer: pending._answer,
      message: expired
        ? `Se acabó el tiempo. Era «${pending._answer}». La próxima sale.`
        : `Casi. Era «${pending._answer}». Sin castigo: a seguir.`,
    };
  }

  profile.stats.qteWon += 1;
  let effect;
  if (pending.type === 'esquivar') {
    profile.qteShield = (profile.qteShield || 0) + q.shieldGain;
    effect = { kind: 'escudo', amount: q.shieldGain };
  } else if (pending.type === 'bloquear' || pending.type === 'resucitar') {
    const frac = pending.type === 'resucitar' ? q.resurrectHpFrac : q.healFrac;
    const amount = Math.round(frac * bossCfg().playerBaseHp);
    profile.qteHeal = (profile.qteHeal || 0) + amount;
    effect = { kind: 'curacion', amount };
  } else { // contraatacar / ejecutar: daño guardado para el próximo golpe
    const amount = pending.type === 'ejecutar'
      ? q.counterDamage[1]
      : randRange(q.counterDamage, rng);
    profile.qteCounter = (profile.qteCounter || 0) + amount;
    effect = { kind: 'contraataque', amount };
  }

  // Oro pequeño por acierto, con tope diario registrado en stats.
  const day = new Date(now).toISOString().slice(0, 10);
  if (profile.stats.qteGoldDay !== day) {
    profile.stats.qteGoldDay = day;
    profile.stats.qteGoldToday = 0;
  }
  let gold = 0;
  if (profile.stats.qteGoldToday < q.standaloneMaxPerDay) {
    gold = randRange(q.standaloneGold, rng);
    profile.stats.qteGoldToday += 1;
    profile.gold = (profile.gold || 0) + gold;
  }

  const effectText = {
    escudo: `+${effect.amount} de escudo`,
    curacion: `+${effect.amount} de curación guardada`,
    contraataque: `contraataque de ${effect.amount} listo`,
  }[effect.kind];
  return {
    correct: true, expired: false, effect, gold,
    answer: pending._answer,
    message: `¡${q.typeNames[pending.type] || 'Evento'} logrado! ${effectText}${gold ? ` y +${gold} de oro` : ''}.`,
  };
}
