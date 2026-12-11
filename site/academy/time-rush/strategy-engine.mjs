// KELO Time Rush · Estrategia e Impacto (prototipo Combat Lab, 2026-12-11)
// ============================================================================
// Orden del fundador: «el PvP se tiene que sentir como que tú estás peleando
// en vivo ahí, como que cada decisión que tú tomas es trascendental».
// Motor PURO y determinista (semilla): listo para servidor autoritativo —
// misma semilla, las decisiones divergen. Solo se usa en el Combat Lab;
// la rotación PvP oficial y su balance NO cambian.
//
// Daño = Base × Tipo × Velocidad(relativa a dificultad) × Combo × Táctico
//   Base: pareja 30 · traducción 24 · palabra 17 · remate 64 (1000 HP)
//   Velocidad 0,85–1,30 amortiguada (raíz) · Combo techo ×1,8 y se enfría
//   Táctico: contra ×1,5 · guardia rota ×1,4 · interrumpir carga ×1,25 ·
//            contra guardia intacta ×0,5
// Recursos visibles: guardia rival (parte el daño y se regenera), energía
// propia (remate guardable), combo/ritmo que se enfría.
// HABILIDAD POR PRIMERA PALABRA (idea del fundador 2026-12-11 07:31,
// ajuste 07:45): el símbolo de habilidad va SOLO en la tarjeta en inglés;
// la traducción va neutra, sin pista de pareja. Empezar por el inglés
// ELIGE la habilidad y completar con la traducción la ACTIVA; empezar por
// la traducción completa con golpe normal sin habilidad. Solo 4:
// 🛡 Escudo (INVULNERABLE al siguiente ataque rival completo, sea básico
// o el golpe grande cargado; de paso agrieta su guardia) · ❤️ Curar ·
// 💥 Crítico (golpe grande
// sin coste) · 🩸 Berserker (sacrificas ~8% de tu vida por el ataque más
// fuerte, que además atraviesa la guardia). Sin guía que revele la
// respuesta. Elegir mal cuesta:
// ventana perdida, carga
// rival que entra, combo frío. Anti-bola-de-nieve: techo combo, guardia
// regenera, energía de remontada, rendimiento decreciente por repetir tipo.
// ============================================================================

export const OBJECTIVE_TYPES = Object.freeze({
  fast:    { icon: '⚡', name: 'Rápido',        factor: 0.9, expectedMs: 1100 },
  normal:  { icon: '•',  name: 'Normal',        factor: 1.0,  expectedMs: 1700 },
  heavy:   { icon: '💥', name: 'Crítico',       factor: 2.6, expectedMs: 2600 },
  breaker: { icon: '🛡', name: 'Escudo',        factor: 0.5,  expectedMs: 1900 },
  heal:    { icon: '❤️', name: 'Curar',         factor: 0.7,  expectedMs: 1700 },
  berserker: { icon: '🩸', name: 'Berserker',   factor: 3.8, expectedMs: 2600 },
});

export const STRATEGY_DEFAULTS = Object.freeze({
  maxHp: 1000,
  maxGuard: 40,
  guardChip: 11,          // golpe normal apenas astilla la guardia
  breakerGuardDamage: 34,
  guardBrokenMs: 5000,   // ventana de daño ×1,4
  guardRegenPerSec: 4,
  energyPerHit: 13,
  energyComebackBonus: 7, // si vas perdiendo, cargas más rápido
  energyFinisherMult: 1.6,
  healAmount: 60,
  shieldHits: 5,          // 🛡 invulnerable hasta bloquear o 5 golpes tuyos
  berserkerCostPct: 0.08, // 🩸 sacrificio: 8% de la vida máxima (80/1000)
  berserkerCap: 175,      // techo propio: el golpe más fuerte del juego
  comboDecayAfterMs: 3500,
  chargeMs: 3600,         // ventana de carga rival: da tiempo a 🛡 o interrumpir
  chargeDamage: 92,      // golpe grande 💥 al llenarse el medidor
  chargeBerserkerDamage: 130, // 🩸 rival: más fuerte, paga 80 de su vida
  chargeHitsToInterrupt: 2, // básicos para pararla; 💥/🩸 la paran de una
  exposedMs: 3200,
  abilityWindowMs: 3000,  // ⏱ ventana para activar una habilidad empezada
  damageMult: 1,          // multiplicador de daño del jugador (asalto final ×2)
  rivalDamageMult: 1,     // multiplicador de daño rival (asalto final ×2)
  berserkerStateMs: 6000, // 🩸 BOTÓN Modo Berserker: 6 s exactos (fundador 08:56)
  berserkerStateCooldownMs: 20000, // cooldown tras expirar: no es permanente
  berserkerStateCap: 260, // techo absoluto de un golpe con el estado activo
});

/** RNG determinista (mulberry32): misma semilla = misma batalla. */
export function strategyRng(seed = 1) {
  let a = (seed >>> 0) || 1;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const round2 = (v) => Math.round(v * 100) / 100;

/** Velocidad relativa a la dificultad, amortiguada: 0,85–1,30. */
export function speedFactor(responseMs, expectedMs) {
  if (!responseMs || !expectedMs) return 1;
  return round2(clamp(Math.sqrt(expectedMs / Math.max(250, responseMs)), 0.85, 1.30));
}

/** Combo/ritmo: +0,15 cada 3 golpes, techo ×1,8. */
export function comboMultiplier(combo) {
  return round2(Math.min(1.8, 1 + Math.floor(Math.max(0, combo) / 3) * 0.15));
}

/** 🩸 Coste Berserker: 8% de la vida máxima; con poca vida se ajusta a la
 * mitad de la que te queda. Nunca te mata: siempre quedas con ≥1 HP. */
export function berserkerCost(hp, maxHp = STRATEGY_DEFAULTS.maxHp,
  cfg = STRATEGY_DEFAULTS) {
  const full = Math.round(maxHp * cfg.berserkerCostPct);
  return Math.max(0, Math.min(full, Math.floor(hp / 2), hp - 1));
}

function fighter(cfg) {
  return {
    hp: cfg.maxHp, maxHp: cfg.maxHp,
    guard: cfg.maxGuard, maxGuard: cfg.maxGuard,
    energy: 0, combo: 0, bestCombo: 0, lastHitAt: 0,
    damageDealt: 0, hits: 0, misses: 0,
  };
}

export function createStrategyBattle({ seed = 1, config = {} } = {}) {
  const cfg = { ...STRATEGY_DEFAULTS, ...config };
  const player = fighter(cfg);
  // 🛡 Invulnerable: se gana activando Escudo; bloquea UN ataque completo.
  player.invulnerable = false; player.shieldHitsLeft = 0;
  return {
    seed, config: cfg, rng: strategyRng(seed),
    player, rival: fighter(cfg),
    // Estado telegrafiado del rival: open | charging | guarding | exposed
    rivalState: 'open', stateUntil: 0, chargeEndsAt: 0,
    // Medidor de carga rival (fundador 08:03: «debemos saber que el rival
    // está cargando»): inicio/fin/tipo para pintar el progreso sin leer.
    chargeStartedAt: 0, chargeKind: 'heavy', chargeHitsLeft: cfg.chargeHitsToInterrupt,
    // Cooldowns del rival (mismas 4 habilidades): su fila se lee igual
    // que la tuya, símbolos encendidos/apagados con puntitos.
    rivalCooldowns: { breaker: 0, heal: 0, heavy: 0, berserker: 0 },
    guardBrokenUntil: 0, nextRivalAt: 2600, lastTickAt: 0,
    abilityWindow: null, // ⏱ ventana de activación abierta (3 s) o null
    // 🩸 ESTADO Modo Berserker (botón): quien lo activa pega ×2 y recibe
    // ×2 durante 6 s. Distinto de la habilidad 🩸 de pareja (−80 vida).
    berserk: { playerUntil: 0, rivalUntil: 0, playerReadyAt: 0, rivalReadyAt: 0 },
    lastType: null, typeStreak: 0,
    synergy: { key: null, count: 0, mult: 1 },
    habit: {}, adaptLabel: '',
    decisive: [],
    finished: false, winner: null, events: [],
  };
}

/** El combo es ritmo: si tardas, se enfría (no solo se rompe al fallar). */
export function decayCombo(f, now, cfg = STRATEGY_DEFAULTS) {
  if (!f.combo || !f.lastHitAt) return f.combo;
  const idle = now - f.lastHitAt;
  if (idle > cfg.comboDecayAfterMs) {
    const lost = Math.floor((idle - cfg.comboDecayAfterMs) / 1200) + 1;
    f.combo = Math.max(0, f.combo - lost);
  }
  return f.combo;
}

/** Multiplicador táctico según el estado VISIBLE de la batalla. */
export function tacticalFor(state, now, type = 'normal') {
  if (state.rivalState === 'exposed' && now < state.stateUntil) {
    const comeback = state.player.hp <= state.rival.hp - 250;
    return { mult: comeback ? 1.65 : 1.5,
      label: comeback ? '¡CONTRA DE REMONTADA!' : '¡CONTRAATAQUE!' };
  }
  if (now < state.guardBrokenUntil) return { mult: 1.4, label: '¡GUARDIA ROTA!' };
  if (state.rivalState === 'charging') return { mult: 1.25, label: '¡INTERRUMPE LA CARGA!' };
  if (state.rival.guard > 0 && type !== 'breaker' && type !== 'berserker') {
    return { mult: 0.5, label: 'contra guardia 🛡' };
  }
  return { mult: 1, label: '' };
}

/** Desglose legible: el jugador entiende por qué pegó 75 y no 30. */
export function damageBreakdown({ base, type = 'normal', responseMs, expectedMs, combo, tactical }) {
  const t = OBJECTIVE_TYPES[type] ?? OBJECTIVE_TYPES.normal;
  const speed = speedFactor(responseMs, expectedMs ?? t.expectedMs);
  const comboMult = comboMultiplier(combo);
  const damage = Math.max(1, Math.round(base * t.factor * speed * comboMult * tactical));
  return { base, type, typeFactor: t.factor, speed, comboMult, tactical, damage };
}

function checkFinish(state) {
  if (state.rival.hp <= 0) { state.finished = true; state.winner = 'player'; }
  else if (state.player.hp <= 0) { state.finished = true; state.winner = 'rival'; }
}

/** ¿Está `who` ('player'|'rival') en estado Modo Berserker en `now`? */
export function isBerserk(state, who, now = Date.now()) {
  return now < (who === 'player' ? state.berserk.playerUntil : state.berserk.rivalUntil);
}
/**
 * 🩸 BOTÓN MODO BERSERKER (fundador 2026-12-11 08:56): donde decía Doble
 * o Nada. Al pulsarlo, 6 s exactos pegando ×2 y recibiendo ×2; luego
 * cooldown de 20 s. No se reactiva activo ni en cooldown. Emite
 * BERSERKER_STATE {who, startedAt, endsAt:+6000}: en PvP real el servidor
 * autoritativo valida activación, reloj y orden (escudo antes del
 * impacto = bloqueado entero, también dentro del estado).
 */
export function activateBerserkerState(state, { who = 'player', now = Date.now() } = {}) {
  if (state.finished || isBerserk(state, who, now)) return null;
  const readyAt = who === 'player' ? state.berserk.playerReadyAt : state.berserk.rivalReadyAt;
  if (now < readyAt) return null;
  const endsAt = now + state.config.berserkerStateMs;
  if (who === 'player') {
    state.berserk.playerUntil = endsAt;
    state.berserk.playerReadyAt = endsAt + state.config.berserkerStateCooldownMs;
  } else {
    state.berserk.rivalUntil = endsAt;
    state.berserk.rivalReadyAt = endsAt + state.config.berserkerStateCooldownMs;
  }
  const event = { kind: 'berserker-state', type: 'BERSERKER_STATE', who,
    startedAt: now, endsAt, durationMs: state.config.berserkerStateMs };
  state.events.push(event);
  return event;
}
/** Multiplicador del estado para un golpe de `attacker` sobre el otro. */
function berserkMult(state, attacker, now) {
  const defender = attacker === 'player' ? 'rival' : 'player';
  return (isBerserk(state, attacker, now) ? 2 : 1)
    * (isBerserk(state, defender, now) ? 2 : 1);
}

/**
 * Golpe del jugador. type/finisher deciden el gasto de energía: con la
 * energía llena, 💥 pesado o remate de oración la gasta (×1,6); elegir
 * ⚡/🛡 la guarda para la ventana. Esa es la decisión trascendental.
 */
export function applyStrategyHit(state, {
  base = 30, type = 'normal', responseMs = null, expectedMs = null,
  finisher = false, synergyKey = null, now = Date.now(),
} = {}) {
  if (state.finished) return null;
  const cfg = state.config;
  const me = state.player; const rival = state.rival;
  decayCombo(me, now, cfg);
  const tactical = tacticalFor(state, now, type);
  const bd = damageBreakdown({ base, type, responseMs, expectedMs, combo: me.combo, tactical: tactical.mult });

  // Rendimiento decreciente: repetir el mismo tipo deja de ser gratis.
  state.typeStreak = state.lastType === type ? state.typeStreak + 1 : 1;
  state.lastType = type;
  const repeatFactor = state.typeStreak > 2
    ? Math.max(0.8, 0.92 ** (state.typeStreak - 2)) : 1;

  // Sinergia (capa 4): encadenar la misma zona/tipo construye multiplicador;
  // cambiar lo pierde. Especializarse o adaptarse: decisión del jugador.
  if (synergyKey) {
    if (state.synergy.key === synergyKey) state.synergy.count++;
    else state.synergy = { key: synergyKey, count: 1, mult: 1 };
    state.synergy.mult = round2(1 + Math.min(0.20, (state.synergy.count - 1) * 0.05));
  }
  const synergyMult = synergyKey ? state.synergy.mult : 1;
  state.habit[type] = (state.habit[type] ?? 0) + 1;
  // Energía: gastar en pesado/remate o guardar para la ventana. Remontada:
  // perdiendo por 250+, el remate cargado vale más (sin regalar victoria).
  const comeback = me.hp <= rival.hp - 250;
  let energyMult = 1; let energySpent = false;
  if (me.energy >= 100 && (type === 'heavy' || finisher)) {
    energyMult = comeback ? 1.85 : cfg.energyFinisherMult;
    energySpent = true; me.energy = 0;
  }
  // Techo por golpe: ni la mejor ventana borra media barra de un toque.
  const mult = cfg.damageMult ?? 1;
  // 🩸 Estado: pegas ×2 si lo activaste y el rival recibe ×2 si lo activó
  // él (×4 si ambos). La habilidad 🩸 de pareja dentro del estado SÍ se
  // multiplica, con techo absoluto berserkerStateCap: nada absurdo.
  const stateMult = berserkMult(state, 'player', now);
  const cap = Math.min(cfg.berserkerStateCap,
    (type === 'berserker' ? cfg.berserkerCap : finisher ? 170 : 115) * mult * stateMult);
  const damage = Math.min(rival.hp, cap,
    Math.max(1, Math.round(bd.damage * repeatFactor * energyMult * synergyMult * mult * stateMult)));
  rival.hp -= damage; me.damageDealt += damage; me.hits++;
  me.combo++; me.bestCombo = Math.max(me.bestCombo, me.combo); me.lastHitAt = now;
  if (!energySpent) {
    const comeback = me.hp < rival.hp ? cfg.energyComebackBonus : 0;
    me.energy = Math.min(100, me.energy + cfg.energyPerHit + comeback);
  }

  // Efectos por tipo de objetivo.
  let guardDamage = 0; let guardBroken = false; let healed = 0; let interrupted = false;
  let shieldUp = false; let shieldAlready = false; let shieldExpired = false;
  let selfDamage = 0;
  if (type === 'breaker') {
    // 🛡 Escudo: INVULNERABLE al siguiente ataque rival completo (fundador
    // 07:53: «ahí sí hay PvP»). No se acumula: reactivar ya invulnerable
    // solo renueva la caducidad. El escudazo agrieta la guardia rival.
    shieldAlready = me.invulnerable;
    me.invulnerable = true; me.shieldHitsLeft = cfg.shieldHits;
    shieldUp = true;
    guardDamage = Math.min(rival.guard, cfg.breakerGuardDamage);
    rival.guard -= guardDamage;
  } else if (me.invulnerable && --me.shieldHitsLeft <= 0) {
    // Caducidad: si el rival no ataca, la burbuja se apaga tras 5 golpes.
    me.invulnerable = false; shieldExpired = true;
  } else if (rival.guard > 0 && now >= state.guardBrokenUntil) {
    guardDamage = Math.min(rival.guard, cfg.guardChip);
    rival.guard -= guardDamage;
  }
  if (rival.guard <= 0 && now >= state.guardBrokenUntil) {
    guardBroken = true;
    state.guardBrokenUntil = now + cfg.guardBrokenMs;
    if (state.rivalState === 'guarding') state.rivalState = 'open';
  }
  if (type === 'heal') {
    healed = Math.min(cfg.healAmount, me.maxHp - me.hp);
    me.hp += healed;
  }
  if (type === 'berserker') {
    // 🩸 Berserker: pagas con tu vida el golpe más fuerte (atraviesa la
    // guardia: tacticalFor no lo parte a la mitad). Nunca te mata.
    selfDamage = berserkerCost(me.hp, me.maxHp, cfg);
    me.hp = Math.max(1, me.hp - selfDamage);
  }
  let chargeChipped = false;
  if (state.rivalState === 'charging') {
    // Interrumpir la carga: 💥 Crítico o 🩸 Berserker la paran de UNA;
    // un golpe básico la frena (empuja el medidor) y dos la paran.
    const power = (type === 'heavy' || type === 'berserker') ? 2 : 1;
    state.chargeHitsLeft = (state.chargeHitsLeft ?? cfg.chargeHitsToInterrupt) - power;
    if (state.chargeHitsLeft <= 0) {
      interrupted = true;
      state.rivalState = 'exposed';
      state.stateUntil = now + 2600;
      rival.energy = Math.max(0, rival.energy - 30);
    } else {
      chargeChipped = true;
      state.chargeEndsAt += 700; // el medidor retrocede: ganaste tiempo
    }
  }

  const event = {
    kind: 'hit', type, finisher, damage, healed, shieldUp, shieldAlready, shieldExpired,
    selfDamage, guardDamage, guardBroken,
    interrupted, chargeChipped, chargeHitsLeft: state.chargeHitsLeft,
    energySpent, energyMult, repeatFactor, berserkMult: stateMult,
    tacticalLabel: tactical.label, combo: me.combo,
    synergyKey, synergyCount: state.synergy.count, synergyMult, comeback,
    breakdown: { ...bd, repeatFactor, energyMult, synergyMult },
    explain: `${damage} = ${base} base ×${bd.typeFactor} tipo ×${bd.speed} velocidad`
      + ` ×${bd.comboMult} combo ×${tactical.mult} táctico`
      + (energyMult > 1 ? ` ×${energyMult} energía` : '')
      + (synergyMult > 1 ? ` ×${synergyMult} sinergia ${synergyKey}` : '')
      + (repeatFactor < 1 ? ` ×${round2(repeatFactor)} repetir` : ''),
  };
  // Momentos decisivos: la jugada que volteó la pelea, para la revancha.
  const swing = damage + (guardBroken ? 35 : 0) + (interrupted ? 30 : 0)
    + (energySpent && comeback ? 40 : 0) + (healed >= 30 ? 25 : 0);
  if (swing >= 75) {
    state.decisive.push({ swing, damage, type, label: event.explain,
      tacticalLabel: tactical.label, atHp: [Math.ceil(me.hp), Math.ceil(rival.hp)] });
    state.decisive.sort((a, b) => b.swing - a.swing);
    state.decisive = state.decisive.slice(0, 3);
  }
  state.events.push(event);
  checkFinish(state);
  return event;
}

/** Fallar cuesta de verdad: combo a cero y la carga rival se acelera. */
export function applyStrategyMiss(state, { now = Date.now() } = {}) {
  if (state.finished) return null;
  const me = state.player;
  const lostCombo = me.combo;
  me.combo = 0; me.misses++;
  state.synergy = { key: null, count: 0, mult: 1 };
  state.rival.energy = Math.min(100, state.rival.energy + 14);
  // Ventana de contraataque: el rival aprovecha tu fallo y ataca antes.
  if (state.rivalState !== 'charging') {
    state.nextRivalAt = Math.min(state.nextRivalAt, now + 900);
  }
  let chargeHastened = false;
  if (state.rivalState === 'charging') {
    state.chargeEndsAt = Math.max(now + 400, state.chargeEndsAt - 800);
    chargeHastened = true;
  }
  const event = { kind: 'miss', lostCombo, chargeHastened };
  state.events.push(event);
  return event;
}

/**
 * ⏱ VENTANA DE ACTIVACIÓN (fundador 2026-12-11 08:19): empezar una
 * habilidad abre EXACTAMENTE 3 s para completar la pareja; si no, miss y
 * cooldown. El evento lleva startedAt/endsAt: en PvP real el servidor
 * autoritativo validará el segundo toque contra endsAt (mismo contrato
 * que RIVAL_CHARGING). Las parejas básicas no abren ventana.
 */
export function startAbilityWindow(state, { type, now = Date.now() } = {}) {
  const durationMs = state.config?.abilityWindowMs ?? STRATEGY_DEFAULTS.abilityWindowMs;
  const win = { ability: type, startedAt: now, endsAt: now + durationMs, durationMs };
  state.abilityWindow = win;
  const event = { kind: 'ability-window', type: 'ABILITY_WINDOW', ...win };
  state.events.push(event);
  return event;
}
/** Progreso 0–1 consumido de la ventana (para pintar barra/anillo). */
export function abilityWindowProgress(win, now = Date.now()) {
  if (!win) return 0;
  return clamp((now - win.startedAt) / win.durationMs, 0, 1);
}
/** Cierra la ventana al completar/fallar la pareja (sin miss extra). */
export function clearAbilityWindow(state) { state.abilityWindow = null; }
/**
 * Si la ventana expiró: MISS (combo a cero, rival aprovecha igual que al
 * fallar) y evento ABILITY_TIMEOUT. Devuelve el evento o null.
 */
export function expireAbilityWindow(state, now = Date.now()) {
  const win = state.abilityWindow;
  if (!win || now < win.endsAt || state.finished) return null;
  state.abilityWindow = null;
  const missEvent = applyStrategyMiss(state, { now });
  const event = { kind: 'ability-timeout', type: 'ABILITY_TIMEOUT',
    ability: win.ability, startedAt: win.startedAt, endsAt: win.endsAt,
    chargeHastened: !!missEvent?.chargeHastened };
  state.events.push(event);
  return event;
}

function rivalStrike(state, now, big = false) {
  const cfg = state.config; const me = state.player; const rival = state.rival;
  // 🩸 Estado: el rival pega ×2 si lo activó y tú recibes ×2 si lo
  // activaste tú (×4 si ambos), techo absoluto berserkerStateCap.
  const stateMult = berserkMult(state, 'rival', now);
  let damage = Math.min(cfg.berserkerStateCap, Math.round((big
    ? (state.chargeKind === 'berserker' ? cfg.chargeBerserkerDamage : cfg.chargeDamage)
    : 16 + state.rng() * 14) * (cfg.rivalDamageMult ?? cfg.damageMult ?? 1) * stateMult));
  if (big && state.chargeKind === 'berserker') {
    rival.hp = Math.max(1, rival.hp - berserkerCost(rival.hp, rival.maxHp, cfg));
  }
  let absorbed = 0; let blocked = false;
  if (me.invulnerable) {
    // 🛡 INVULNERABLE: el ataque completo se anula, sea básico o el golpe
    // grande cargado. La burbuja se rompe y se consume. En PvP real el
    // servidor autoritativo decide el orden: escudo activo antes del
    // impacto = bloqueado.
    absorbed = damage; damage = 0; blocked = true;
    me.invulnerable = false; me.shieldHitsLeft = 0;
  }
  damage = Math.min(me.hp, damage);
  me.hp -= damage; rival.damageDealt += damage; rival.hits++;
  rival.combo++; rival.lastHitAt = now;
  const event = { kind: big ? 'rival-charge-hit' : 'rival-hit', damage, absorbed, blocked,
    berserkMult: stateMult, chargeKind: big ? state.chargeKind : null };
  state.events.push(event);
  checkFinish(state);
  return event;
}


const RIVAL_COOLDOWNS = { breaker: 3, heal: 2, heavy: 3, berserker: 3 };
/** Cada acción rival descuenta 1 a sus cooldowns (menos la recién usada). */
function rivalCooldownTick(state, except = null) {
  for (const k of Object.keys(state.rivalCooldowns)) {
    if (k !== except && state.rivalCooldowns[k] > 0) state.rivalCooldowns[k]--;
  }
}
/**
 * Empieza la carga rival y emite el evento telegrafiado. En PvP real el
 * servidor autoritativo enviará este mismo evento (RIVAL_CHARGING con
 * chargeKind/startedAt/endsAt) y el cliente solo pinta el medidor.
 */
function startRivalCharge(state, now, kind = 'heavy') {
  const cfg = state.config;
  state.rivalState = 'charging';
  state.chargeKind = kind;
  state.chargeStartedAt = now;
  state.chargeEndsAt = now + cfg.chargeMs;
  state.chargeHitsLeft = cfg.chargeHitsToInterrupt;
  rivalCooldownTick(state, kind);
  state.rivalCooldowns[kind] = RIVAL_COOLDOWNS[kind];
  state.events.push({ kind: 'rival-charging', type: 'RIVAL_CHARGING',
    chargeKind: kind, startedAt: now, endsAt: state.chargeEndsAt,
    durationMs: cfg.chargeMs });
}

/**
 * Reloj de la batalla + IA rival que DECIDE y telegrafía: carga remate si
 * tiene energía, se guarda si su guardia está baja o tú tienes remate
 * listo, ataca y a veces falla y queda expuesto. Devuelve eventos nuevos.
 */
export function tickStrategy(state, now = Date.now()) {
  if (state.finished) return [];
  const cfg = state.config;
  const before = state.events.length;
  const dt = state.lastTickAt ? Math.max(0, now - state.lastTickAt) : 0;
  state.lastTickAt = now;
  decayCombo(state.player, now, cfg);
  decayCombo(state.rival, now, cfg);
  // 🩸 Expiración del estado Modo Berserker (6 s): evento para la UI.
  for (const who of ['player', 'rival']) {
    const key = who === 'player' ? 'playerUntil' : 'rivalUntil';
    if (state.berserk[key] && now >= state.berserk[key]) {
      state.berserk[key] = 0;
      state.events.push({ kind: 'berserker-state-end', type: 'BERSERKER_STATE_END', who, endedAt: now });
    }
  }

  // Guardia rival regenera tras la ventana rota (anti-bola-de-nieve).
  if (now >= state.guardBrokenUntil && state.rival.guard < state.rival.maxGuard) {
    const boost = state.rivalState === 'guarding' ? 2.2 : 1;
    state.rival.guard = Math.min(state.rival.maxGuard,
      state.rival.guard + (dt / 1000) * cfg.guardRegenPerSec * boost);
  }
  if (state.rivalState === 'charging' && now >= state.chargeEndsAt) {
    state.rivalState = 'open';
    state.rival.energy = 0;
    rivalStrike(state, now, true);
    state.nextRivalAt = now + 2400 + state.rng() * 1200;
    return state.events.slice(before);
  }
  if ((state.rivalState === 'exposed' || state.rivalState === 'guarding')
    && now >= state.stateUntil) {
    state.rivalState = 'open';
  }
  if (now >= state.nextRivalAt && state.rivalState !== 'charging') {
    const rival = state.rival;
    // Capa 5: la IA lee tu hábito y se adapta (telegrafiado, no trampa).
    const totalHits = Object.values(state.habit).reduce((a, b) => a + b, 0);
    const fastRatio = totalHits >= 6 ? (state.habit.fast ?? 0) / totalHits : 0;
    if (fastRatio > 0.55 && rival.guard < rival.maxGuard
      && state.rivalCooldowns.breaker === 0) {
      state.rivalState = 'guarding';
      state.stateUntil = now + 3200;
      rivalCooldownTick(state, 'breaker');
      state.rivalCooldowns.breaker = RIVAL_COOLDOWNS.breaker;
      state.adaptLabel = '🛡 El rival leyó tu ritmo rápido y se guarda: rompe o varía';
      state.events.push({ kind: 'rival-adapts', label: state.adaptLabel });
      state.nextRivalAt = now + 3200;
      return state.events.slice(before);
    }
    if (rival.hp < 320 && state.rivalCooldowns.heal === 0 && state.rng() < 0.65) {
      // ❤️ El rival también se cura (y su ❤️ se apaga en su fila).
      const healed = Math.min(cfg.healAmount, rival.maxHp - rival.hp);
      rival.hp += healed;
      rivalCooldownTick(state, 'heal');
      state.rivalCooldowns.heal = RIVAL_COOLDOWNS.heal;
      state.events.push({ kind: 'rival-heal', healed });
      state.nextRivalAt = now + 2200;
      return state.events.slice(before);
    }
    if (state.player.energy >= 100 && rival.energy >= 45
      && state.rivalCooldowns.heavy === 0) {
      state.adaptLabel = '🔥 El rival vio tu energía llena y carga antes: interrúmpelo';
      state.events.push({ kind: 'rival-adapts', label: state.adaptLabel });
      startRivalCharge(state, now, 'heavy');
      return state.events.slice(before);
    }
    if (rival.energy >= 70
      && (state.rivalCooldowns.heavy === 0 || state.rivalCooldowns.berserker === 0)) {
      // 🩸 Berserker rival solo para cerrar: tú tocado y él con vida.
      const berserk = state.player.hp < 280 && rival.hp > 320
        && state.rivalCooldowns.berserker === 0;
      startRivalCharge(state, now, berserk ? 'berserker'
        : state.rivalCooldowns.heavy === 0 ? 'heavy' : 'berserker');
    } else if ((rival.guard < 18 || (state.player.energy >= 100 && rival.guard < 40))
      && state.rivalCooldowns.breaker === 0) {
      state.rivalState = 'guarding';
      state.stateUntil = now + 3000;
      rivalCooldownTick(state, 'breaker');
      state.rivalCooldowns.breaker = RIVAL_COOLDOWNS.breaker;
      state.events.push({ kind: 'rival-guarding' });
      state.nextRivalAt = now + 3000;
    } else if (state.rng() < 0.74) {
      rivalStrike(state, now, false);
      rivalCooldownTick(state);
      rival.energy = Math.min(100, rival.energy + 16);
      state.nextRivalAt = now + 2300 + state.rng() * 1300;
    } else {
      rivalCooldownTick(state);
      // Falló: expuesto — ventana de contraataque ×1,5.
      state.rivalState = 'exposed';
      state.stateUntil = now + cfg.exposedMs;
      rival.combo = 0; rival.misses++;
      state.events.push({ kind: 'rival-exposed' });
      state.nextRivalAt = now + cfg.exposedMs + 900;
    }
  }
  return state.events.slice(before);
}

/** Vista legible para la UI: todo lo que el jugador debe VER para decidir. */
export function strategyView(state, now = Date.now()) {
  const tactical = tacticalFor(state, now);
  return {
    player: { ...state.player }, rival: { ...state.rival },
    rivalState: state.rivalState,
    chargeLeftMs: state.rivalState === 'charging'
      ? Math.max(0, state.chargeEndsAt - now) : 0,
    // Progreso 0–1 del medidor de carga: lo único que la UI necesita
    // para que sepas SIEMPRE que está cargando y cuánto falta.
    chargeProgress: state.rivalState === 'charging'
      ? clamp((now - (state.chargeStartedAt || state.chargeEndsAt - state.config.chargeMs))
          / Math.max(1, state.chargeEndsAt
            - (state.chargeStartedAt || state.chargeEndsAt - state.config.chargeMs)), 0, 1)
      : 0,
    chargeKind: state.chargeKind ?? 'heavy',
    chargeHitsLeft: state.chargeHitsLeft ?? state.config.chargeHitsToInterrupt,
    rivalCooldowns: { ...state.rivalCooldowns },
    exposedLeftMs: state.rivalState === 'exposed'
      ? Math.max(0, state.stateUntil - now) : 0,
    guardBrokenLeftMs: Math.max(0, state.guardBrokenUntil - now),
    comboMult: comboMultiplier(state.player.combo),
    tacticalLabel: tactical.label, tacticalMult: tactical.mult,
    finished: state.finished, winner: state.winner,
    synergy: { ...state.synergy }, adaptLabel: state.adaptLabel,
    decisive: [...state.decisive],
    comeback: state.player.hp <= state.rival.hp - 250,
    invulnerable: !!state.player.invulnerable,
    shieldHitsLeft: state.player.shieldHitsLeft ?? 0,
    // 🩸 Estado Modo Berserker de ambos: activo/restante/cooldown visible.
    berserk: {
      playerActive: isBerserk(state, 'player', now),
      rivalActive: isBerserk(state, 'rival', now),
      playerLeftMs: Math.max(0, state.berserk.playerUntil - now),
      rivalLeftMs: Math.max(0, state.berserk.rivalUntil - now),
      playerCooldownLeftMs: Math.max(0, state.berserk.playerReadyAt - now),
      rivalCooldownLeftMs: Math.max(0, state.berserk.rivalReadyAt - now),
    },
  };
}

/** Daño potencial visible de un objetivo AHORA (velocidad neutra ×1). */
export function potentialDamage(state, { base = 30, type = 'normal',
  finisher = false, synergyKey = null } = {}, now = Date.now()) {
  const tactical = tacticalFor(state, now, type);
  const bd = damageBreakdown({ base, type, responseMs: null, combo: state.player.combo,
    tactical: tactical.mult });
  const synergyMult = synergyKey && state.synergy.key === synergyKey
    ? round2(1 + Math.min(0.20, state.synergy.count * 0.05)) : 1;
  const energyMult = state.player.energy >= 100 && (type === 'heavy' || finisher)
    ? (state.player.hp <= state.rival.hp - 250 ? 1.85 : state.config.energyFinisherMult) : 1;
  return Math.min(type === 'berserker' ? state.config.berserkerCap
      : finisher ? 170 : 115,
    Math.max(1, Math.round(bd.damage * synergyMult * energyMult)));
}

// ---------------------------------------------------------------------------
// Simulación de balance: políticas puras contra la IA y entre sí (espejo).
// Ninguna estrategia dominante: solo-rápidos / solo-pesados / solo-romper
// no deben pasar del 55% contra el perfil equilibrado.
// ---------------------------------------------------------------------------
const TYPE_TIME = { fast: 1050, normal: 1600, heavy: 2250, breaker: 1800, heal: 1600, berserker: 2400 };
const TYPE_SUCCESS = { fast: 0.93, normal: 0.87, heavy: 0.84, breaker: 0.80, heal: 0.88, berserker: 0.82 };
export const STRATEGY_POLICIES = Object.freeze(['fast', 'heavy', 'breaker', 'berserker', 'balanced', 'random', 'synergy', 'counter']);

function chooseType(policy, me, foe, rng, guardBroken) {
  switch (policy) {
    case 'fast': return 'fast';
    case 'heavy': return 'heavy';
    case 'berserker': return 'berserker'; // siempre sacrifica: ¿domina?
    case 'breaker': return foe.guard > 0 && !guardBroken ? 'breaker' : 'heavy';
    case 'random': return ['fast', 'heavy', 'breaker', 'heal', 'berserker'][Math.floor(rng() * 5)];
    case 'synergy': // especializarse: misma zona, rompe solo si guardia llena
      return foe.guard >= foe.maxGuard && !guardBroken ? 'breaker' : 'fast';
    case 'counter': // caza la ventana: rompe, espera y remata pesado
      return guardBroken || me.energy >= 100 ? 'heavy'
        : (foe.guard > 0 ? 'breaker' : 'fast');
    default: // balanced: lee el estado
      if (me.hp < 320 && rng() < 0.7) return 'heal';
      if (foe.guard > 0 && !guardBroken) return rng() < 0.75 ? 'breaker' : 'fast';
      if (me.energy >= 100 || guardBroken) return 'heavy';
      // Berserker con cabeza: solo para cerrar o con vida de sobra.
      if (foe.hp < 200 && me.hp > 350 && rng() < 0.65) return 'berserker';
      return 'fast';
  }
}

/** Batalla espejo política vs política con las mismas reglas del prototipo. */
export function simulateStrategyBattle(policyA, policyB, seed = 1, skill = 1) {
  const cfg = STRATEGY_DEFAULTS;
  const rng = strategyRng(seed);
  const mk = () => ({ ...fighter(cfg), nextAt: 900 + rng() * 500, brokenUntil: 0, lastType: null, streak: 0 });
  const A = mk(); const B = mk();
  let now = 0;
  let aWasBehind = false; let bWasBehind = false; let lastNow = 0;
  const act = (me, foe, policy) => {
    const guardBroken = now < foe.brokenUntil;
    const type = chooseType(policy, me, foe, rng, guardBroken);
    const time = TYPE_TIME[type] / skill * (0.85 + rng() * 0.3)
;
    me.nextAt = now + time;
    if (rng() > Math.min(0.96, TYPE_SUCCESS[type] * (0.92 + skill * 0.08))) {
      me.combo = 0; me.synStreak = 0; foe.energy = Math.min(100, foe.energy + 14); return;
    }
    decayCombo(me, now, cfg);
    let tactical = guardBroken ? 1.4 : (foe.guard > 0 && type !== 'breaker' && type !== 'berserker' ? 0.5 : 1);
    if (policy === 'counter' && guardBroken) tactical = me.hp <= foe.hp - 250 ? 1.65 : 1.5;
    const bd = damageBreakdown({ base: 30, type, responseMs: time, combo: me.combo, tactical });
    me.streak = me.lastType === type ? me.streak + 1 : 1; me.lastType = type;
    const repeat = me.streak > 2 ? Math.max(0.8, 0.92 ** (me.streak - 2)) : 1;
    let energyMult = 1;
    if (me.energy >= 100 && type === 'heavy') { energyMult = cfg.energyFinisherMult; me.energy = 0; }
    // Sinergia real: el tablero no siempre ofrece tu zona (~55%): si no
    // sale, la cadena se corta. Especializarse tiene costo de oportunidad.
    let synergyMult = 1;
    {
      const offerP = policy === 'synergy' ? 0.30 : 0.18;
      if (rng() < offerP) {
        me.synStreak = (me.synStreak ?? 0) + 1;
        synergyMult = 1 + Math.min(0.20, Math.max(0, me.synStreak - 1) * 0.05);
      } else me.synStreak = 0;
    }
    foe.hp -= Math.min(type === 'berserker' ? cfg.berserkerCap : 115,
      Math.round(bd.damage * repeat * energyMult * synergyMult));
    me.combo++; me.lastHitAt = now;
    if (energyMult === 1) {
      me.energy = Math.min(100, me.energy + cfg.energyPerHit
        + (me.hp < foe.hp ? cfg.energyComebackBonus : 0));
    }
    if (type === 'breaker') foe.guard = Math.max(0, foe.guard - cfg.breakerGuardDamage);
    else if (foe.guard > 0 && !guardBroken) foe.guard = Math.max(0, foe.guard - cfg.guardChip);
    if (foe.guard <= 0 && !guardBroken) foe.brokenUntil = now + cfg.guardBrokenMs;
    if (type === 'heal') me.hp = Math.min(me.maxHp, me.hp + cfg.healAmount);
    if (type === 'berserker') me.hp = Math.max(1, me.hp - berserkerCost(me.hp, me.maxHp, cfg));
  };
  while (A.hp > 0 && B.hp > 0 && now < 180000) {
    now = Math.min(A.nextAt, B.nextAt);
    const dtSec = Math.max(0, (now - lastNow) / 1000); lastNow = now;
    for (const f of [A, B]) {
      if (now >= f.brokenUntil && f.guard < f.maxGuard) {
        f.guard = Math.min(f.maxGuard, f.guard + cfg.guardRegenPerSec * dtSec);
      }
    }
    if (A.nextAt <= B.nextAt) act(A, B, policyA); else act(B, A, policyB);
    if (A.hp <= B.hp - 250) aWasBehind = true;
    if (B.hp <= A.hp - 250) bWasBehind = true;
  }
  const winner = A.hp === B.hp ? 'draw' : (A.hp > B.hp ? 'A' : 'B');
  return { winner,
    comeback: (winner === 'A' && aWasBehind) || (winner === 'B' && bWasBehind) };
}

/** Matriz de victorias % de cada política contra equilibrado y espejo. */
export function simulateStrategyMatrix({ battles = 400, skill = 1 } = {}) {
  const out = {};
  for (const policy of STRATEGY_POLICIES) {
    let wins = 0; let draws = 0; let comebacks = 0;
    for (let i = 0; i < battles; i++) {
      const r = simulateStrategyBattle(policy, 'balanced', 1000 + i * 17, skill);
      if (r.winner === 'A') wins++; else if (r.winner === 'draw') draws++;
      if (r.comeback && r.winner === 'A') comebacks++;
    }
    out[policy] = { vsBalancedWinPct: Math.round((wins / battles) * 1000) / 10, draws,
      comebackWinPct: wins ? Math.round((comebacks / wins) * 1000) / 10 : 0 };
  }
  return out;
}

/** Victorias % de cada política contra TODO el campo (las demás). */
export function simulateStrategyField({ battles = 300, skill = 1 } = {}) {
  const field = STRATEGY_POLICIES.filter((p) => !['heavy', 'random'].includes(p));
  const out = {};
  for (const policy of STRATEGY_POLICIES) {
    let wins = 0; let total = 0; let comebacks = 0;
    for (const foe of field) {
      if (foe === policy) continue;
      for (let i = 0; i < battles; i++) {
        const r = simulateStrategyBattle(policy, foe, 5000 + i * 31, skill);
        total++; if (r.winner === 'A') wins++;
        if (r.comeback && r.winner === 'A') comebacks++;
      }
    }
    out[policy] = { fieldWinPct: Math.round((wins / total) * 1000) / 10,
      comebackWinPct: wins ? Math.round((comebacks / wins) * 1000) / 10 : 0 };
  }
  return out;
}
