// KELO Time Rush · MODO BERSERKER — motor del gran juego único (2026-12-11)
// ============================================================================
// Orden del fundador: «quiero hacer un gran juego, no mil cosas sueltas»,
// «constrúyelo así: un solo juego por asaltos» y (09:44 ET) rotar también
// los ejercicios anteriores: habilidades → preguntando → escuchando →
// combo → final. Y su idea 10:58 ET («perfecto, así va perfecto» + nueva
// mecánica): asalto ✍️ Escríbelo, 4 palabras en español, eliges la
// habilidad que quieras AUNQUE esté en cooldown, suena el inglés y lo
// escribes manualmente. UNA pelea de 90 s, 6 asaltos que rotan solos; vida,
// habilidades y cooldowns se ARRASTRAN de asalto en
// asalto. Este motor es PURO y determinista (semilla): la UI pinta y el
// servidor autoritativo podrá validar los mismos eventos en PvP real
// (ROUND_START por reloj de servidor, ABILITY_WINDOW 3.000 ms,
// RIVAL_CHARGING, cooldowns en combinaciones). Sin energía oculta: el único
// sistema es habilidades + cooldowns + carga rival visible.
// ============================================================================
import {
  createStrategyBattle, applyStrategyHit, applyStrategyMiss, tickStrategy,
  startAbilityWindow, expireAbilityWindow, clearAbilityWindow, strategyRng,
  activateBerserkerState, isBerserk,
} from './strategy-engine.mjs?v=combat21';

// DOS MODOS (fundador 2026-12-11 22:38 ET): «las 5 cosas hacen lo mismo.
// Dejemos Time Rush parejas infinitas con las habilidades y el Modo
// Berserk es modo por round con habilidades». Mismo motor, dos formas:
//  ♾️ Time Rush (pairs): UNA mecánica pura, 60 s de parejas infinitas.
//  🩸 Modo Berserker (rounds): 6 rounds/90 s, cada uno un arma distinta.
export const PAIRS_SECONDS = 60;
export const PAIRS_ROUNDS = Object.freeze([
  { id: 'pairs', icon: '♾️', name: 'Parejas infinitas',
    banner: '♾️ PAREJAS INFINITAS · HABILIDADES', seconds: PAIRS_SECONDS },
]);
export const BERSERKER_ROUNDS = Object.freeze([
  { id: 'pairs', icon: '♾️', name: 'Parejas', banner: 'ASALTO 1 · PAREJAS CON HABILIDADES', seconds: 20 },
  { id: 'question', icon: '❓', name: 'Preguntando', banner: 'ASALTO 2 · PREGUNTANDO', seconds: 15 },
  { id: 'listening', icon: '👂', name: 'Escuchando', banner: 'ASALTO 3 · ESCUCHANDO', seconds: 15 },
  { id: 'writing', icon: '✍️', name: 'Escríbelo', banner: 'ASALTO 4 · ESCRÍBELO · HABILIDAD LIBRE', seconds: 15 },
  { id: 'strike', icon: '⚔️', name: 'Elige tu golpe', banner: 'ASALTO 5 · ELIGE TU GOLPE', seconds: 15 },
  { id: 'berserker', icon: '🩸', name: 'Asalto Final', banner: 'ASALTO FINAL · AMBOS ×2', seconds: 10 },
]);
/** ✍️ Tiempo para escribir una palabra (generoso: es escritura manual). */
export const WRITE_TIME_MS = 10000;
/** Grafías válidas alternativas (US/UK): escribirlas también acierta. */
export const WRITE_VARIANTS = Object.freeze({
  color: ['colour'], center: ['centre'], program: ['programme'],
  gray: ['grey'], favorite: ['favourite'], theater: ['theatre'],
  mom: ['mum'], organize: ['organise'], realize: ['realise'],
  traveled: ['travelled'], license: ['licence'], check: ['cheque'],
});
/** ⚔️ Elige tu golpe (fundador 11:06 ET, sustituye a Combo Constructor):
 * 4 tarjetas mapeadas a NUESTRAS habilidades, sin habilidades nuevas.
 * La dificultad de la frase es el precio: fácil (3 palabras) = efecto
 * menor; media (4 palabras, adjetivo antes del sustantivo) = mayor.
 * Valores en nuestra escala de 1000 HP (las cifras 15/30/+20 de la
 * captura eran sobre 100, ilustrativas). */
export const STRIKE_CARDS = Object.freeze([
  { ability: 'fast', icon: '⚔️', name: 'Ataque rápido', difficulty: 'fácil',
    words: 3, base: 72, effect: 'golpe rápido' },
  { ability: 'berserker', icon: '🔥', name: 'Ataque pesado', difficulty: 'media',
    words: 4, base: 56, effect: '🩸 golpe brutal, pagas vida' },
  { ability: 'breaker', icon: '🛡', name: 'Escudo', difficulty: 'fácil',
    words: 3, base: 30, effect: 'invulnerable al próximo golpe' },
  { ability: 'heal', icon: '❤️', name: 'Curación', difficulty: 'media',
    words: 4, base: 30, effect: '+60 HP' },
]);
/** ⚔️ Tiempo para construir la frase elegida. */
export const STRIKE_TIME_MS = 9000;
/** Normaliza lo escrito: minúsculas, sin acentos ni espacios sobrantes. */
export const normalizeWriting = (text) => String(text ?? '')
  .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .trim().toLowerCase().replace(/\s+/g, ' ');
/**
 * ¿La escritura acierta? Acepta la palabra esperada, sus variantes
 * US/UK y cualquier traducción válida de la misma palabra española
 * (p. ej. «casa» = house Y home: ambas aciertan, sin trampa).
 */
export function checkWriting(expected, text, variants = []) {
  const got = normalizeWriting(text);
  if (!got) return false;
  const ok = [expected, ...(WRITE_VARIANTS[normalizeWriting(expected)] ?? []),
    ...variants].map(normalizeWriting);
  return ok.includes(got);
}
export const ABILITY_COOLDOWNS = Object.freeze(
  { breaker: 3, heal: 2, heavy: 3, berserker: 3 });
export const ABILITY_ORDER = Object.freeze(['breaker', 'heal', 'heavy', 'berserker']);

// ⚡ COMBATE LÓGICO (fundador 2026-12-11 22:05 ET): cada acierto es una
// DECISIÓN con coste de oportunidad. Eliges postura en flujo:
//   👊 COBRAR: golpe completo + gastas tu ⚡ Impulso en daño extra.
//   ⚡ CARGAR: golpe flojo (×0,55) pero ganas 1 Impulso (máx 5).
// Si fallas, pierdes TODO el Impulso acumulado: guardar es arriesgar.
// Ventana reactiva ¡AHORA! (2,5 s): rival expuesto / guardia rota / carga
// a punto de salir → acertar ahí es contraataque ×1,8 y +2 Impulso.
// Triángulo de contras: rápido interrumpe carga; 💥 pesado atraviesa la
// guardia pero te expone (el rival ataca antes); 🛡 anula pero pega poco
// y construye Impulso; ❤️ curar mientras carga regala tempo (su golpe
// viene antes); 🩸 berserker lo apuesta todo (Impulso a cero).
export const LOGIC = Object.freeze({
  impulsoMax: 5, chargeDamageMult: 0.65, cashBonusPerPip: 10,
  fullCashExtra: 20, ahoraMs: 2500, ahoraMult: 1.4, ahoraImpulso: 1,
});

/**
 * Crea la pelea. `timeScale` solo acelera el reloj de asaltos (pruebas);
 * en producción es 1 y la pelea dura 20+15+15+15+15+10 = 90 s.
 */
export function createBerserkerMatch({ seed = 1, now = Date.now(),
  timeScale = 1, startRound = null, mode = 'rounds' } = {}) {
  const rounds = mode === 'pairs' ? PAIRS_ROUNDS : BERSERKER_ROUNDS;
  const battle = createStrategyBattle({ seed, config: { energyPerHit: 0,
    damageMult: 0.5, rivalDamageMult: 1.62 } });
  battle.nextRivalAt = now + 2600;
  // Entrada directa a un asalto (práctica/pruebas ?round=writing).
  const startIndex = Math.max(0,
    rounds.findIndex((r) => r.id === startRound));
  if (rounds[startIndex].id === 'berserker') {
    battle.config.damageMult *= 2;
    battle.config.rivalDamageMult *= 2;
  }
  const state = {
    seed, battle, timeScale, mode, rounds,
    roundIndex: startIndex,
    roundStartedAt: now,
    roundEndsAt: now + rounds[startIndex].seconds * 1000 / timeScale,
    bannerUntil: now + 1000,
    cooldowns: { breaker: 0, heal: 0, heavy: 0, berserker: 0 },
    damageByRound: rounds.map(() => 0),
    rivalDamageByRound: rounds.map(() => 0),
    combinations: 0,
    impulso: 0, rivalImpulso: 0, stance: 'cash',
    ahoraUntil: 0, ahoraReason: '', ahoraChargeAt: 0, playerExposedUntil: 0,
    suddenDeath: false, suddenEndsAt: 0, nextAiBerserkCheckAt: now + 5000,
    nextAiWriteAt: rounds[startIndex].id === 'writing'
      ? now + 5500 / timeScale : Infinity,
    nextAiStrikeAt: rounds[startIndex].id === 'strike'
      ? now + 5000 / timeScale : Infinity,
    finished: false, winner: null, finishReason: null,
    events: [{ kind: 'round-start', type: 'ROUND_START', round: startIndex,
      roundId: rounds[startIndex].id, startedAt: now,
      endsAt: now + rounds[startIndex].seconds * 1000 / timeScale }],
  };
  return state;
}

export const currentRound = (state) => (state.rounds ?? BERSERKER_ROUNDS)[state.roundIndex];
export const roundLeftMs = (state, now = Date.now()) =>
  Math.max(0, state.roundEndsAt - now);

function finish(state, winner, reason) {
  state.finished = true; state.winner = winner; state.finishReason = reason;
  state.battle.finished = true; state.battle.winner = winner;
  state.events.push({ kind: 'match-end', type: 'MATCH_END', winner, reason,
    playerHp: Math.ceil(state.battle.player.hp),
    rivalHp: Math.ceil(state.battle.rival.hp) });
}

/** Habilidades listas (cooldown 0), en orden fijo. */
export const readyAbilities = (state) =>
  ABILITY_ORDER.filter((t) => state.cooldowns[t] === 0);

/**
 * Una combinación completada (pareja / frase / traducción correcta):
 * descuenta 1 a los cooldowns que esperan y devuelve las que vuelven.
 * La habilidad usada entra en cooldown DESPUÉS (useAbility), así vuelve
 * tras exactamente N combinaciones más, como pidió el fundador.
 */
export function completeCombination(state) {
  state.combinations++;
  const readyNow = [];
  for (const t of ABILITY_ORDER) {
    if (state.cooldowns[t] > 0 && --state.cooldowns[t] === 0) readyNow.push(t);
  }
  return readyNow;
}
/** Usar/fallar/expirar una habilidad la pone en su cooldown. */
export function useAbility(state, type) {
  if (ABILITY_COOLDOWNS[type]) state.cooldowns[type] = ABILITY_COOLDOWNS[type];
}

/**
 * ✍️ Intento de escritura del asalto Escríbelo. La habilidad elegida es
 * LIBRE: vale aunque esté en cooldown en el resto de la pelea (esa es
 * la recompensa del asalto). Evento para PvP autoritativo: el servidor
 * recibirá {word, ability, text} y validará escritura y tiempo contra
 * su reloj; el cliente nunca decide el acierto en PvP real.
 */
export function recordWriting(state, { word, ability, text, correct,
  now = Date.now() } = {}) {
  const ev = { kind: 'write-attempt', type: 'WRITE_ATTEMPT', word, ability,
    text: normalizeWriting(text), correct: !!correct, at: now };
  state.events.push(ev);
  return ev;
}

/** Postura elegida en flujo: 'cash' 👊 cobrar o 'charge' ⚡ cargar. */
export function setStance(state, stance) {
  if (stance === 'cash' || stance === 'charge') state.stance = stance;
  return state.stance;
}
export const ahoraActive = (state, now = Date.now()) => now < state.ahoraUntil;
function openAhora(state, now, reason) {
  if (state.finished || ahoraActive(state, now)) return null;
  state.ahoraUntil = now + LOGIC.ahoraMs; state.ahoraReason = reason;
  const ev = { kind: 'ahora', type: 'AHORA_WINDOW', reason,
    startedAt: now, endsAt: state.ahoraUntil };
  state.events.push(ev); return ev;
}

/** Golpe del jugador con registro por asalto y muerte súbita. */
export function berserkerHit(state, opts = {}) {
  if (state.finished) return null;
  const now = opts.now ?? Date.now();
  const type = opts.type ?? 'normal';
  const ahora = ahoraActive(state, now);
  const stance = opts.stance ?? state.stance;
  let base = opts.base ?? 30;
  let impulsoSpent = 0; let impulsoGained = 0; let counter = '';
  // ⚡ Decisión: cobrar el Impulso en daño o cargar golpeando flojo.
  if (type === 'berserker') { impulsoSpent = state.impulso; state.impulso = 0; }
  else if (stance === 'charge' && state.impulso < LOGIC.impulsoMax) {
    base = Math.max(1, Math.round(base * LOGIC.chargeDamageMult));
    impulsoGained = 1;
  } else if (state.impulso > 0) {
    impulsoSpent = state.impulso;
    base += impulsoSpent * LOGIC.cashBonusPerPip
      + (impulsoSpent >= LOGIC.impulsoMax ? LOGIC.fullCashExtra : 0);
    state.impulso = 0;
  }
  if (type === 'breaker') impulsoGained += 1; // defender construye
  if (ahora) { base = Math.round(base * LOGIC.ahoraMult); impulsoGained += LOGIC.ahoraImpulso; }
  // Triángulo de contras (legible, sin números que estudiar):
  if (type === 'heavy' && state.battle.rival.guard > 0
      && state.battle.rivalState !== 'charging') {
    base = Math.round(base * 1.5); // atraviesa la guardia…
    state.playerExposedUntil = now + 3000; // …pero quedas expuesto
    state.battle.nextRivalAt = Math.min(state.battle.nextRivalAt, now + 1100);
    counter = 'heavy-pierces-guard';
  }
  if (type === 'heal' && state.battle.rivalState === 'charging') {
    state.battle.chargeEndsAt = Math.max(now + 400, state.battle.chargeEndsAt - 1300);
    counter = 'heal-gives-tempo'; // curarte regala tempo: su golpe viene antes
  }
  const ev = applyStrategyHit(state.battle, { ...opts, base, now });
  if (!ev) return null;
  state.impulso = Math.min(LOGIC.impulsoMax, state.impulso + impulsoGained);
  if (ahora) state.ahoraUntil = 0;
  Object.assign(ev, { stance, ahora, impulsoSpent, impulsoGained,
    impulso: state.impulso, counter });
  if (ev.interrupted || (ev.guardBroken && ev.guardDamage > 0)) {
    openAhora(state, now, ev.interrupted ? 'interrupted' : 'guard-broken');
  }
  state.damageByRound[state.roundIndex] += ev.damage;
  if (state.suddenDeath) finish(state, 'player', 'sudden-death');
  else if (state.battle.finished) finish(state, state.battle.winner, 'ko');
  return ev;
}
export function berserkerMiss(state, opts = {}) {
  if (state.finished) return null;
  const ev = applyStrategyMiss(state.battle, opts);
  if (ev) { ev.impulsoLost = state.impulso; state.impulso = 0; }
  return ev;
}
export { startAbilityWindow, expireAbilityWindow, clearAbilityWindow, isBerserk };
/**
 * 🩸 Botón MODO BERSERKER del jugador (6 s ×2/×2, cooldown 20 s tras
 * expirar). En el asalto final el botón se desactiva: ya están los dos
 * en ×2 forzado y no debe apilarse a ×4 por botón.
 */
export function activateBerserkerMode(state, now = Date.now()) {
  if (state.finished || state.suddenDeath || currentRound(state).id === 'berserker') return null;
  const ev = activateBerserkerState(state.battle, { who: 'player', now });
  if (ev) state.events.push(ev);
  return ev;
}

function advanceRound(state, now) {
  state.roundIndex++;
  const round = currentRound(state);
  state.roundStartedAt = now;
  state.roundEndsAt = now + round.seconds * 1000 / state.timeScale;
  state.bannerUntil = now + 1000;
  // ✍️ La IA también escribe en su asalto: primer intento a los ~5,5 s.
  state.nextAiWriteAt = round.id === 'writing'
    ? now + 5500 / state.timeScale : Infinity;
  state.nextAiStrikeAt = round.id === 'strike'
    ? now + 5000 / state.timeScale : Infinity;
  clearAbilityWindow(state.battle);
  if (round.id === 'berserker') { // ×2 para ambos sobre su base del asalto
    state.battle.config.damageMult *= 2;
    state.battle.config.rivalDamageMult *= 2;
  }
  const ev = { kind: 'round-start', type: 'ROUND_START', round: state.roundIndex,
    roundId: round.id, startedAt: now, endsAt: state.roundEndsAt };
  state.events.push(ev);
  return ev;
}

/**
 * Reloj de la pelea: rival IA (tickStrategy), rotación de asaltos por
 * tiempo, fin por K.O./tiempo y muerte súbita si hay empate exacto.
 * Devuelve los eventos nuevos (rival + asaltos + fin).
 */
export function tickBerserker(state, now = Date.now()) {
  if (state.finished) return [];
  const before = state.events.length;
  // 🩸 La IA también entra en Modo Berserker (visible y audible): cuando
  // vas tocado o ella va perdiendo con vida para aguantar el ×2 recibido.
  // Chequeo cada 4 s con el RNG de la batalla (determinista por semilla).
  if (!state.suddenDeath && currentRound(state).id !== 'berserker'
      && now >= state.nextAiBerserkCheckAt) {
    state.nextAiBerserkCheckAt = now + 4000;
    const me = state.battle.player; const foe = state.battle.rival;
    const favorable = foe.hp > 300 && (me.hp < 560 || foe.hp < me.hp - 120);
    if (favorable && state.battle.rng() < 0.6) {
      const ev = activateBerserkerState(state.battle, { who: 'rival', now });
      if (ev) state.events.push(ev);
    }
  }
  // ✍️ La IA juega Escríbelo: elige habilidad con criterio (se cura si
  // va tocada, se cubre si vas invulnerable, cierra con berserker si vas
  // bajo, si no crítico) y «escribe» con acierto según su nivel. Libre
  // de cooldown igual que tú. Visible vía evento rival-write.
  if (currentRound(state).id === 'writing' && now >= state.nextAiWriteAt
      && !state.battle.finished) {
    state.nextAiWriteAt = now + 7000 / state.timeScale;
    const me = state.battle.player; const foe = state.battle.rival;
    const ability = foe.hp < 420 ? 'heal'
      : me.invulnerable ? 'breaker'
      : me.hp < 300 && foe.hp > 350 ? 'berserker' : 'heavy';
    const success = state.battle.rng() < 0.72;
    const ev = { kind: 'rival-write', type: 'RIVAL_WRITE', ability, success,
      damage: 0, healed: 0, blocked: false, at: now };
    if (success) {
      if (ability === 'heal') {
        ev.healed = Math.min(60, foe.maxHp - foe.hp); foe.hp += ev.healed;
      } else if (ability === 'breaker') {
        foe.guard = foe.maxGuard;
      } else {
        let dmg = ability === 'berserker' ? 78 : 48;
        if (ability === 'berserker') foe.hp = Math.max(1, foe.hp - 60);
        if (me.invulnerable) {
          ev.blocked = true; ev.absorbed = dmg; dmg = 0;
          me.invulnerable = false; me.shieldHitsLeft = 0;
        }
        dmg = Math.min(me.hp, dmg);
        me.hp -= dmg; ev.damage = dmg;
        state.rivalDamageByRound[state.roundIndex] += dmg;
      }
      state.battle.rivalCooldowns[ability] = ABILITY_COOLDOWNS[ability];
    }
    state.events.push(ev);
    if (me.hp <= 0) {
      finish(state, 'rival', 'ko');
      return state.events.slice(before);
    }
  }
  // ⚔️ La IA juega Elige tu golpe: tarjeta con criterio (se cura tocada,
  // escudo si estás en Modo Berserker, pesado para cerrar, si no rápido)
  // y construye con acierto según su nivel. Visible vía rival-strike.
  // Aquí el cooldown SÍ manda (contraste con ✍️ Escríbelo).
  if (currentRound(state).id === 'strike' && now >= state.nextAiStrikeAt
      && !state.battle.finished) {
    state.nextAiStrikeAt = now + 6500 / state.timeScale;
    const me = state.battle.player; const foe = state.battle.rival;
    const cd = state.battle.rivalCooldowns;
    let ability = foe.hp < 420 && cd.heal === 0 ? 'heal'
      : isBerserk(state.battle, 'player', now) && cd.breaker === 0 ? 'breaker'
      : me.hp < 300 && foe.hp > 350 && cd.berserker === 0 ? 'berserker'
      : 'fast';
    if (ability !== 'fast' && cd[ability] > 0) ability = 'fast';
    const success = state.battle.rng() < 0.75;
    const ev = { kind: 'rival-strike', type: 'RIVAL_STRIKE', ability, success,
      damage: 0, healed: 0, blocked: false, at: now };
    if (success) {
      if (ability === 'heal') {
        ev.healed = Math.min(60, foe.maxHp - foe.hp); foe.hp += ev.healed;
      } else if (ability === 'breaker') {
        foe.guard = foe.maxGuard;
      } else {
        let dmg = ability === 'berserker' ? 78 : 34;
        if (ability === 'berserker') foe.hp = Math.max(1, foe.hp - 60);
        if (me.invulnerable) {
          ev.blocked = true; ev.absorbed = dmg; dmg = 0;
          me.invulnerable = false; me.shieldHitsLeft = 0;
        }
        dmg = Math.min(me.hp, dmg);
        me.hp -= dmg; ev.damage = dmg;
        state.rivalDamageByRound[state.roundIndex] += dmg;
      }
      if (ABILITY_COOLDOWNS[ability]) {
        state.battle.rivalCooldowns[ability] = ABILITY_COOLDOWNS[ability];
      }
    }
    state.events.push(ev);
    if (me.hp <= 0) {
      finish(state, 'rival', 'ko');
      return state.events.slice(before);
    }
  }
  // ¡AHORA! también cuando su carga está a punto de salir: el último
  // tramo es tu ventana para interrumpir con contraataque.
  if (state.battle.rivalState === 'charging'
      && state.ahoraChargeAt !== state.battle.chargeStartedAt) {
    const total = Math.max(1, state.battle.chargeEndsAt - state.battle.chargeStartedAt);
    if ((now - state.battle.chargeStartedAt) / total >= 0.62) {
      state.ahoraChargeAt = state.battle.chargeStartedAt;
      openAhora(state, now, 'charge-almost-out');
    }
  }
  if (state.battle.rivalState === 'exposed' && now < state.battle.stateUntil) {
    openAhora(state, now, 'rival-exposed');
  }
  const rivalEvents = tickStrategy(state.battle, now);
  for (const ev of rivalEvents) {
    if (ev.kind === 'rival-hit') {
      state.rivalImpulso = Math.min(LOGIC.impulsoMax, state.rivalImpulso + 1);
    }
    if (ev.kind === 'rival-charge-hit') state.rivalImpulso = 0;
  }
  for (const ev of rivalEvents) {
    if (ev.damage) state.rivalDamageByRound[state.roundIndex] += ev.damage;
    state.events.push(ev);
  }
  if (state.battle.finished) {
    finish(state, state.battle.winner, 'ko');
    return state.events.slice(before);
  }
  if (state.suddenDeath) {
    if (now >= state.suddenEndsAt) finish(state, 'rival', 'sudden-death');
    return state.events.slice(before);
  }
  if (now >= state.roundEndsAt) {
    if (state.roundIndex < state.rounds.length - 1) {
      advanceRound(state, now);
    } else {
      const p = state.battle.player.hp; const r = state.battle.rival.hp;
      if (Math.ceil(p) === Math.ceil(r)) {
        state.suddenDeath = true;
        state.suddenEndsAt = now + 6000 / state.timeScale;
        state.bannerUntil = now + 1000;
        state.events.push({ kind: 'sudden-death', type: 'SUDDEN_DEATH',
          startedAt: now, endsAt: state.suddenEndsAt });
      } else {
        finish(state, p > r ? 'player' : 'rival', 'time');
      }
    }
  }
  return state.events.slice(before);
}

// ---------------------------------------------------------------------------
// Balance: simulación con el motor REAL (IA rival incluida) y un jugador
// simulado por asalto (ritmo/acierto típicos). Mide si la pelea llega viva
// al asalto final y si alguna política domina siempre.
// ---------------------------------------------------------------------------
const ROUND_PACE = { // ms por acción y acierto típicos por asalto
  pairs: { ms: 1700, acc: 0.88, base: 30 },
  question: { ms: 1900, acc: 0.87, base: 26 },
  listening: { ms: 3400, acc: 0.85, base: 40 },
  writing: { ms: 7000, acc: 0.82, base: 56 },
  strike: { ms: 5200, acc: 0.85, base: 56 },
  berserker: { ms: 1500, acc: 0.88, base: 30 },
};
export function simulateBerserkerMatch(policy = 'balanced', seed = 1, skill = 1) {
  const rng = strategyRng(seed * 7919 + 13);
  let now = 0;
  const state = createBerserkerMatch({ seed, now });
  let nextAct = 900;
  let reachedFinal = false;
  while (!state.finished && now < 200000) {
    now += 200;
    tickBerserker(state, now);
    if (state.roundIndex === BERSERKER_ROUNDS.length - 1) reachedFinal = true;
    if (state.finished || now < nextAct) continue;
    const round = currentRound(state);
    const pace = ROUND_PACE[round.id];
    nextAct = now + (pace.ms / skill) * (0.8 + rng() * 0.4);
    if (rng() > pace.acc) { berserkerMiss(state, { now }); continue; }
    if (policy === 'balanced' && state.roundIndex < BERSERKER_ROUNDS.length - 1
        && state.battle.rival.hp < 520 && state.battle.player.hp > 420) {
      activateBerserkerMode(state, now);
    }
    const ready = readyAbilities(state);
    const me = state.battle.player; const foe = state.battle.rival;
    let type = 'normal';
    if (policy === 'berserker-spam' && ready.includes('berserker')) type = 'berserker';
    else if (policy === 'fast') type = 'normal';
    else if (round.id === 'writing') {
      // ✍️ Habilidad LIBRE aunque esté en cooldown: siempre elige una.
      if (me.hp < 350) type = 'heal';
      else if (state.battle.rivalState === 'charging') type = 'breaker';
      else if (foe.hp < 260) type = 'berserker';
      else type = 'heavy';
    }
    else if (round.id === 'strike') {
      // ⚔️ Tarjeta según criterio; en cooldown no se puede (≠ Escríbelo).
      if (me.hp < 350 && ready.includes('heal')) type = 'heal';
      else if (foe.hp < 260 && ready.includes('berserker')) type = 'berserker';
      else if (state.battle.rivalState === 'charging' && ready.includes('breaker')) type = 'breaker';
      else type = 'fast';
    }
    else if (ready.length && rng() < ({ pairs: 0.45, question: 0.25, listening: 0.25, berserker: 0.45 }[round.id] ?? 0.4)) {
      if (me.hp < 350 && ready.includes('heal')) type = 'heal';
      else if (state.battle.rivalState === 'charging' && ready.includes('breaker')) type = 'breaker';
      else if (foe.hp < 220 && ready.includes('berserker')) type = 'berserker';
      else type = ready[Math.floor(rng() * ready.length)];
    }
    // ⚡ Postura según política: gastar ya, guardar hasta llenar,
    // reactiva (cobra solo en ¡AHORA!/expuesto/lleno) o equilibrada.
    const ahora = ahoraActive(state, now);
    if (policy === 'spend') setStance(state, 'cash');
    else if (policy === 'save') setStance(state, state.impulso >= LOGIC.impulsoMax ? 'cash' : 'charge');
    else if (policy === 'reactive') setStance(state,
      ahora || state.impulso >= LOGIC.impulsoMax || foe.hp < 200 ? 'cash' : 'charge');
    else setStance(state,
      ahora || state.impulso >= 3 || foe.hp < 260 || me.hp < 320 ? 'cash' : 'charge');
    const readyNow = completeCombination(state);
    void readyNow;
    if (type !== 'normal') useAbility(state, type);
    berserkerHit(state, { base: pace.base, type, responseMs: pace.ms / skill,
      finisher: round.id === 'strike', now });
  }
  return { winner: state.winner, reason: state.finishReason, reachedFinal,
    playerHp: Math.ceil(state.battle.player.hp),
    rivalHp: Math.ceil(state.battle.rival.hp),
    damageByRound: [...state.damageByRound],
    rivalDamageByRound: [...state.rivalDamageByRound] };
}
export function simulateBerserker({ matches = 400, skill = 1 } = {}) {
  const out = {};
  for (const policy of ['balanced', 'spend', 'save', 'reactive', 'fast', 'berserker-spam']) {
    let wins = 0; let finals = 0; let kos = 0;
    const dmg = BERSERKER_ROUNDS.map(() => 0);
    const rdmg = BERSERKER_ROUNDS.map(() => 0);
    for (let i = 0; i < matches; i++) {
      const r = simulateBerserkerMatch(policy, 1000 + i * 31, skill);
      if (r.winner === 'player') wins++;
      if (r.reachedFinal) finals++;
      if (r.reason === 'ko') kos++;
      r.damageByRound.forEach((d, j) => { dmg[j] += d / matches; });
      r.rivalDamageByRound.forEach((d, j) => { rdmg[j] += d / matches; });
    }
    out[policy] = {
      winPct: Math.round(wins / matches * 1000) / 10,
      reachedFinalPct: Math.round(finals / matches * 1000) / 10,
      koPct: Math.round(kos / matches * 1000) / 10,
      avgDamageByRound: dmg.map((d) => Math.round(d)),
      avgRivalDamageByRound: rdmg.map((d) => Math.round(d)),
    };
  }
  return out;
}
