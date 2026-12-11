// KELO Time Rush · MODO BERSERKER — motor del gran juego único (2026-12-11)
// ============================================================================
// Orden del fundador: «quiero hacer un gran juego, no mil cosas sueltas»,
// «constrúyelo así: un solo juego por asaltos» y (09:44 ET) rotar también
// los ejercicios anteriores: habilidades → preguntando → escuchando →
// combo → final. UNA pelea de 90 s, 5 asaltos que rotan solos; vida,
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
} from './strategy-engine.mjs?v=combat17';

export const BERSERKER_ROUNDS = Object.freeze([
  { id: 'pairs', icon: '♾️', name: 'Parejas', banner: 'ASALTO 1 · PAREJAS CON HABILIDADES', seconds: 25 },
  { id: 'question', icon: '❓', name: 'Preguntando', banner: 'ASALTO 2 · PREGUNTANDO', seconds: 20 },
  { id: 'listening', icon: '👂', name: 'Escuchando', banner: 'ASALTO 3 · ESCUCHANDO', seconds: 15 },
  { id: 'combo', icon: '🧱', name: 'Combo', banner: 'ASALTO 4 · CONSTRUYE TU GOLPE', seconds: 20 },
  { id: 'berserker', icon: '🩸', name: 'Asalto Final', banner: 'ASALTO FINAL · AMBOS ×2', seconds: 10 },
]);
export const ABILITY_COOLDOWNS = Object.freeze(
  { breaker: 3, heal: 2, heavy: 3, berserker: 3 });
export const ABILITY_ORDER = Object.freeze(['breaker', 'heal', 'heavy', 'berserker']);

/**
 * Crea la pelea. `timeScale` solo acelera el reloj de asaltos (pruebas);
 * en producción es 1 y la pelea dura 25+20+15+20+10 = 90 s.
 */
export function createBerserkerMatch({ seed = 1, now = Date.now(), timeScale = 1 } = {}) {
  const battle = createStrategyBattle({ seed, config: { energyPerHit: 0,
    damageMult: 0.5, rivalDamageMult: 1.45 } });
  battle.nextRivalAt = now + 2600;
  const state = {
    seed, battle, timeScale,
    roundIndex: 0,
    roundStartedAt: now,
    roundEndsAt: now + BERSERKER_ROUNDS[0].seconds * 1000 / timeScale,
    bannerUntil: now + 1000,
    cooldowns: { breaker: 0, heal: 0, heavy: 0, berserker: 0 },
    damageByRound: BERSERKER_ROUNDS.map(() => 0),
    rivalDamageByRound: BERSERKER_ROUNDS.map(() => 0),
    combinations: 0,
    suddenDeath: false, suddenEndsAt: 0, nextAiBerserkCheckAt: now + 5000,
    finished: false, winner: null, finishReason: null,
    events: [{ kind: 'round-start', type: 'ROUND_START', round: 0,
      roundId: 'pairs', startedAt: now, endsAt: now + BERSERKER_ROUNDS[0].seconds * 1000 / timeScale }],
  };
  return state;
}

export const currentRound = (state) => BERSERKER_ROUNDS[state.roundIndex];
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

/** Golpe del jugador con registro por asalto y muerte súbita. */
export function berserkerHit(state, opts = {}) {
  if (state.finished) return null;
  const ev = applyStrategyHit(state.battle, opts);
  if (!ev) return null;
  state.damageByRound[state.roundIndex] += ev.damage;
  if (state.suddenDeath) finish(state, 'player', 'sudden-death');
  else if (state.battle.finished) finish(state, state.battle.winner, 'ko');
  return ev;
}
export function berserkerMiss(state, opts = {}) {
  if (state.finished) return null;
  return applyStrategyMiss(state.battle, opts);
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
  const rivalEvents = tickStrategy(state.battle, now);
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
    if (state.roundIndex < BERSERKER_ROUNDS.length - 1) {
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
  combo: { ms: 4200, acc: 0.85, base: 56 },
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
    else if (ready.length && rng() < ({ pairs: 0.45, question: 0.25, listening: 0.25, combo: 0.5, berserker: 0.45 }[round.id] ?? 0.4)) {
      if (me.hp < 350 && ready.includes('heal')) type = 'heal';
      else if (state.battle.rivalState === 'charging' && ready.includes('breaker')) type = 'breaker';
      else if (foe.hp < 220 && ready.includes('berserker')) type = 'berserker';
      else type = ready[Math.floor(rng() * ready.length)];
    }
    const readyNow = completeCombination(state);
    void readyNow;
    if (type !== 'normal') useAbility(state, type);
    berserkerHit(state, { base: pace.base, type, responseMs: pace.ms / skill,
      finisher: round.id === 'combo', now });
  }
  return { winner: state.winner, reason: state.finishReason, reachedFinal,
    playerHp: Math.ceil(state.battle.player.hp),
    rivalHp: Math.ceil(state.battle.rival.hp),
    damageByRound: [...state.damageByRound],
    rivalDamageByRound: [...state.rivalDamageByRound] };
}
export function simulateBerserker({ matches = 400, skill = 1 } = {}) {
  const out = {};
  for (const policy of ['balanced', 'fast', 'berserker-spam']) {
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
