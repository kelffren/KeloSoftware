// KELO RPG · cooperativo (Fase 3 del Blueprint Maestro)
// ============================================================================
// GUÍA RÁPIDA (60 segundos)
// ----------------------------------------------------------------------------
// Salas de equipo 2v2/3v3 (normal en igualdad y Coliseo con atributos) y
// mazmorras cooperativas contra jefes con fases, sobre los perfiles y el
// motor de ejercicios de maestría existentes. Servidor autoritativo: el
// cliente elige acción y objetivo, resuelve un ejercicio de inglés y el
// servidor aplica daño/curación/escudo. Sin ejercicio correcto no hay
// efecto: el conocimiento sigue siendo el recurso fundamental.
//
// Cómo se juega una sala:
//   createRoom → joinRoom (código de invitación) → fillBots (opcional)
//   → startRoom → chooseAction (atacar/curar/proteger/defender/revivir)
//   → answerAction → los bots responden solos → finish con recompensas.
//
// QTE cooperativos (mazmorra): el jefe atrapa a un compañero (los demás
// lo liberan acertando) o carga un ataque devastador al cambiar de fase
// (el grupo lo interrumpe acertando). Mientras dura el evento no hay
// acciones normales.
//
// Límites honestos: salas en memoria con polling (como el PvP actual);
// un reinicio del servidor las pierde. Soporta grupos reales de hasta
// 6 jugadores (3v3) o 3 en mazmorra, mezclados con bots.
//
// Gancho Parte 2 (Economy): coste de entrada a mazmorra configurable
// (config.coop.dungeonEntryCost, hoy 0) y recompensas asentadas en el
// ledger del perfil (engine.recordReward) para el motor económico futuro.
// ============================================================================

import { RPG_CONFIG as C } from './config.mjs';
import {
  RpgError, coliseoMods, specialization, masteryExercise, createItem,
  weightedPick, itemView, recordReward,
} from './engine.mjs';

const pick = (arr, rng) => arr[Math.floor(rng() * arr.length)];
const randRange = ([lo, hi], rng) => lo + Math.floor(rng() * (hi - lo + 1));
const norm = (s) => String(s || '').toLowerCase().normalize('NFD')
  .replace(/[̀-ͯ]/g, '').trim();

let roomSeq = 0;
/** Código corto de invitación (sin caracteres ambiguos). */
export function newRoomCode(rng = Math.random) {
  const abc = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  return Array.from({ length: 6 }, () => abc[Math.floor(rng() * abc.length)]).join('');
}

/** Miembro de sala desde un perfil RPG (foto de mods/rol al entrar). */
function memberFromProfile(profile, team, variant) {
  const mods = variant === 'coliseo' ? coliseoMods(profile) : null;
  const spec = specialization(profile);
  const maxHp = Math.round(C.coop.baseHp * (mods ? mods.hpMult : 1));
  return {
    id: profile.id, name: profile.name, team, bot: false,
    role: spec.role, roleName: spec.name, roleIcon: spec.icon,
    mods, hp: maxHp, maxHp, shield: 0, alive: true, trapped: false,
    correct: 0, attempts: 0, pending: null, lastTargetId: null,
  };
}

function botMember(rng, team, variant, usedNames) {
  const name = C.coop.botNames.find((n) => !usedNames.has(n)) || `Bot ${usedNames.size + 1}`;
  usedNames.add(name);
  const role = pick(C.specialization.roles, rng);
  const level = pick(Object.keys(C.coop.botAccuracy), rng);
  return {
    id: `bot_${++roomSeq}_${Math.floor(rng() * 1e6).toString(36)}`,
    name, team, bot: true, botLevel: level,
    role, roleName: C.specialization.names[role], roleIcon: C.specialization.icons[role],
    mods: null, hp: C.coop.baseHp, maxHp: C.coop.baseHp, shield: 0,
    alive: true, trapped: false, correct: 0, attempts: 0, pending: null, lastTargetId: null,
  };
}

/**
 * Crea una sala. kind: 'equipo' (2v2/3v3) o 'mazmorra' (grupo vs jefe).
 * variant: 'normal' (igualdad) o 'coliseo' (atributos dentro del techo).
 */
export function createRoom({ code, kind, format, variant, dungeonId, host, now = Date.now(), rng = Math.random }) {
  if (!['equipo', 'mazmorra'].includes(kind)) {
    throw new RpgError('sala_invalida', 400, 'Elige batalla en equipo o mazmorra.');
  }
  const fmt = kind === 'mazmorra' ? C.coop.maxParty
    : (C.coop.formats.includes(Number(format)) ? Number(format) : 2);
  const room = {
    code, kind, format: fmt,
    variant: variant === 'coliseo' ? 'coliseo' : 'normal',
    dungeonId: kind === 'mazmorra' && C.coop.dungeons[dungeonId] ? dungeonId : 'subway',
    hostId: host.id,
    state: 'lobby', // lobby → battle → finished
    members: [],
    boss: null,
    event: null,    // QTE cooperativo en curso
    answersSinceBoss: 0,
    log: [],
    winner: null,   // 'A' | 'B' | 'party' | 'boss'
    rewards: {},    // profileId -> recompensa aplicada
    createdAt: now, updatedAt: now,
  };
  room.members.push(memberFromProfile(host, kind === 'mazmorra' ? 'party' : 'A', room.variant));
  log(room, `Sala creada por ${host.name}. Comparte el código ${code}.`);
  return room;
}

function log(room, text) {
  room.log.push(text);
  if (room.log.length > 30) room.log.splice(0, room.log.length - 30);
}

/** Capacidad por equipo (mazmorra: un solo grupo). */
function capacity(room, team) {
  return room.kind === 'mazmorra' ? C.coop.maxParty : room.format;
}

/** Unirse por código: equipo más vacío en batallas, grupo en mazmorra. */
export function joinRoom(room, profile) {
  if (room.state !== 'lobby') throw new RpgError('sala_en_curso', 409, 'Esa sala ya empezó. Pide un código nuevo.');
  if (room.members.some((m) => m.id === profile.id)) return room;
  let team = 'party';
  if (room.kind === 'equipo') {
    const a = room.members.filter((m) => m.team === 'A').length;
    const b = room.members.filter((m) => m.team === 'B').length;
    team = a <= b ? 'A' : 'B';
    if ((team === 'A' ? a : b) >= room.format) {
      throw new RpgError('sala_llena', 409, 'Esa sala ya está completa.');
    }
  } else if (room.members.length >= C.coop.maxParty) {
    throw new RpgError('sala_llena', 409, 'El grupo de mazmorra ya está completo (3).');
  }
  room.members.push(memberFromProfile(profile, team, room.variant));
  log(room, `${profile.name} se unió (${team === 'party' ? 'grupo' : `equipo ${team}`}).`);
  return room;
}

/** Rellena huecos con bots para poder jugar ya (solo anfitrión, en lobby). */
export function fillBots(room, { rng = Math.random } = {}) {
  if (room.state !== 'lobby') throw new RpgError('sala_en_curso', 409, 'La sala ya empezó.');
  const used = new Set(room.members.map((m) => m.name));
  if (room.kind === 'mazmorra') {
    while (room.members.length < C.coop.maxParty) room.members.push(botMember(rng, 'party', room.variant, used));
  } else {
    for (const team of ['A', 'B']) {
      while (room.members.filter((m) => m.team === team).length < room.format) {
        room.members.push(botMember(rng, team, room.variant, used));
      }
    }
  }
  log(room, 'Compañeros bot listos. ¡A pelear con inglés!');
  return room;
}

/** Empieza la batalla. En mazmorra nace el jefe escalado al grupo. */
export function startRoom(room, profilesById, { now = Date.now() } = {}) {
  if (room.state !== 'lobby') throw new RpgError('sala_en_curso', 409, 'La sala ya empezó.');
  if (room.kind === 'equipo') {
    const a = room.members.filter((m) => m.team === 'A').length;
    const b = room.members.filter((m) => m.team === 'B').length;
    if (!a || !b) throw new RpgError('faltan_jugadores', 400, 'Falta un equipo: invita con el código o rellena con bots.');
  }
  // Gancho Parte 2: coste de entrada configurable (hoy 0 = gratis).
  const cost = room.kind === 'mazmorra' ? C.coop.dungeonEntryCost : { gold: 0 };
  if (cost.gold > 0) {
    for (const m of room.members.filter((x) => !x.bot)) {
      const p = profilesById.get(m.id);
      if (!p || p.gold < cost.gold) {
        throw new RpgError('oro_insuficiente', 400, `${m.name} no tiene el oro de entrada (${cost.gold}).`);
      }
    }
    for (const m of room.members.filter((x) => !x.bot)) profilesById.get(m.id).gold -= cost.gold;
  }
  if (room.kind === 'mazmorra') {
    const d = C.coop.dungeons[room.dungeonId];
    const hp = Math.round(d.bossHp * (1 + d.partyHpScale * (room.members.length - 1)));
    room.boss = {
      id: 'boss', name: d.name, icon: d.icon, desc: d.desc,
      hp, maxHp: hp, phase: 1, shield: 0,
    };
    log(room, `${d.icon} ${d.name} despierta con ${hp} de vida. ¡Grupo, a por él!`);
  } else {
    log(room, `¡Batalla ${room.format}v${room.format} ${room.variant === 'coliseo' ? 'del Coliseo' : 'en igualdad'}! Cada acierto es un golpe.`);
  }
  room.state = 'battle';
  room.updatedAt = now;
  return room;
}

const member = (room, id) => room.members.find((m) => m.id === id) ?? null;
const aliveTeam = (room, team) => room.members.filter((m) => m.team === team && m.alive);

/** Ejercicio de inglés para una acción (palabra según palabras empezadas). */
function actionExercise(words, profile, rng) {
  const started = profile ? Object.keys(profile.mastery || {}).length : 0;
  const band = Math.min(words.length, 140 + started * 4);
  const word = words[Math.floor(rng() * band)];
  // Perfil mínimo para bots/sin maestría: masteryExercise solo lee mastery.
  return masteryExercise(words, profile || { mastery: {} }, word.rank, { rng });
}

const ACTIONS = ['atacar', 'curar', 'proteger', 'defender', 'revivir', 'evento'];

/**
 * Elige acción y objetivo: devuelve el ejercicio a resolver (sin respuesta).
 * Sin acierto no hay efecto, así que elegir objetivo no basta: hay que saber.
 */
export function chooseAction(room, memberId, { action, targetId } = {}, words, profile, { rng = Math.random } = {}) {
  if (room.state !== 'battle') throw new RpgError('sin_batalla', 409, 'La batalla no está en curso.');
  const me = member(room, memberId);
  if (!me || me.bot) throw new RpgError('sin_miembro', 403, 'No estás en esta sala.');
  if (!me.alive) throw new RpgError('caido', 409, 'Estás caído: un compañero soporte/curador puede revivirte.');
  if (me.trapped) throw new RpgError('atrapado', 409, '¡Estás atrapado! Tus compañeros deben liberarte acertando.');
  if (!ACTIONS.includes(action)) throw new RpgError('accion_invalida', 400, 'Acción no válida.');

  if (room.event) {
    if (action !== 'evento') {
      throw new RpgError('evento_activo', 409, room.event.type === 'rescate'
        ? '¡Rescata a tu compañero primero!' : '¡Interrumpe el ataque devastador primero!');
    }
  } else if (action === 'evento') {
    throw new RpgError('sin_evento', 409, 'Ahora mismo no hay evento cooperativo.');
  }

  // Validación de objetivo según acción.
  let target = null;
  if (action === 'atacar') {
    if (room.kind === 'mazmorra') target = room.boss;
    else {
      target = member(room, targetId);
      if (!target || target.team === me.team || !target.alive) {
        throw new RpgError('objetivo_invalido', 400, 'Elige un rival vivo como objetivo.');
      }
    }
  } else if (['curar', 'proteger', 'revivir'].includes(action)) {
    target = member(room, targetId) || me;
    if (target.team !== me.team) throw new RpgError('objetivo_invalido', 400, 'Ese objetivo no es de tu equipo.');
    if (action === 'revivir') {
      if (target.alive) throw new RpgError('objetivo_invalido', 400, 'Ese compañero sigue en pie.');
      if (!['soporte', 'curador'].includes(me.role)) {
        throw new RpgError('rol_no_puede', 400, 'Solo Soporte y Curador pueden revivir. Cambia tu equipo para serlo.');
      }
    } else if (!target.alive) {
      throw new RpgError('objetivo_invalido', 400, 'Ese compañero está caído: revívelo primero.');
    }
  } else if (action === 'defender') target = me;

  const exercise = actionExercise(words, profile, rng);
  me.pending = { action, targetId: target ? target.id : null, exercise };
  const { answer: _secreta, ...pub } = exercise;
  return { action, targetId: me.pending.targetId, exercise: pub };
}

/** Daño con escudo, defensa del Coliseo y rol tanque/protector. */
function hurt(room, target, raw) {
  let dmg = raw;
  if (target.mods) dmg *= target.mods.defMult;
  dmg *= C.specialization.bonus[target.role]?.damageTaken ?? 1;
  dmg = Math.round(dmg);
  const absorbed = Math.min(target.shield || 0, dmg);
  target.shield = (target.shield || 0) - absorbed;
  target.hp = Math.max(0, target.hp - (dmg - absorbed));
  if (target.hp <= 0 && target.alive !== undefined) {
    target.alive = false;
    target.trapped = false;
    log(room, `💀 ${target.name} cayó.`);
  }
  return dmg - absorbed;
}

/** Aplica el efecto de una acción acertada (humano o bot). */
function applyAction(room, me, action, target, rng) {
  const bonus = C.specialization.bonus[me.role];
  const dmgMult = (me.mods ? me.mods.dmgMult : 1) * bonus.damage;
  if (action === 'atacar') {
    let dmg = randRange(C.coop.hitDamage, rng) * dmgMult;
    // Ataque coordinado: mismo objetivo que el último aliado que pegó.
    const coordinated = room.members.some((m) => m.id !== me.id && m.team === me.team
      && m.lastTargetId === target.id);
    if (coordinated) dmg *= 1 + C.coop.coordinatedBonus;
    me.lastTargetId = target.id;
    const dealt = target === room.boss
      ? (() => { target.hp = Math.max(0, target.hp - Math.round(dmg)); return Math.round(dmg); })()
      : hurt(room, target, dmg);
    log(room, `${me.roleIcon} ${me.name} golpea a ${target.name} por ${dealt}${coordinated ? ' (¡coordinado!)' : ''}.`);
    return { dealt, coordinated };
  }
  if (action === 'curar') {
    const amount = Math.round(randRange(C.coop.healAmount, rng) * bonus.heal);
    target.hp = Math.min(target.maxHp, target.hp + amount);
    log(room, `💚 ${me.name} cura a ${target.name} (+${amount}).`);
    return { healed: amount };
  }
  if (action === 'proteger' || action === 'defender') {
    const amount = Math.round(randRange(C.coop.shieldAmount, rng) * bonus.shield);
    target.shield = (target.shield || 0) + amount;
    log(room, `🛡️ ${me.name} protege a ${target.name} (escudo +${amount}).`);
    return { shield: amount };
  }
  if (action === 'revivir') {
    target.alive = true;
    target.hp = Math.round(target.maxHp * C.coop.reviveHpFrac);
    log(room, `🌟 ${me.name} revive a ${target.name} con ${target.hp} de vida.`);
    return { revived: target.hp };
  }
  return {};
}

/** ¿Terminó la batalla? Aplica recompensas una sola vez. */
function maybeFinish(room, profilesById, rng, now) {
  if (room.state !== 'battle') return false;
  let winner = null;
  if (room.kind === 'mazmorra') {
    if (room.boss.hp <= 0) winner = 'party';
    else if (!aliveTeam(room, 'party').length) winner = 'boss';
  } else {
    if (!aliveTeam(room, 'A').length) winner = 'B';
    else if (!aliveTeam(room, 'B').length) winner = 'A';
  }
  if (!winner) return false;
  room.state = 'finished';
  room.winner = winner;
  room.event = null;
  log(room, winner === 'boss' ? '👹 El jefe ganó esta vez. Estudia y vuelve con tu grupo.'
    : winner === 'party' ? '🏆 ¡Mazmorra conquistada! El inglés del grupo ganó.'
      : `🏆 ¡Equipo ${winner} gana la batalla!`);

  for (const m of room.members.filter((x) => !x.bot)) {
    const p = profilesById.get(m.id);
    if (!p) continue;
    p.stats = p.stats || {};
    const reward = { gold: 0, stone: null, item: null };
    if (room.kind === 'mazmorra') {
      p.stats.dungeonPlayed = (p.stats.dungeonPlayed || 0) + 1;
      if (winner === 'party') {
        p.stats.dungeonWon = (p.stats.dungeonWon || 0) + 1;
        const d = C.coop.dungeons[room.dungeonId];
        reward.gold = randRange(d.rewards.gold, rng);
        p.gold += reward.gold;
        if (rng() < d.rewards.stoneChance) {
          const type = pick(C.stones.types, rng);
          const quality = weightedPick(C.stones.dropOdds, rng);
          const key = `${type}:${quality}`;
          p.stones[key] = (p.stones[key] || 0) + 1;
          reward.stone = { type, quality, key, name: C.stones.typeNames[type], icon: C.stones.typeIcons[type] };
        }
        // Equipamiento exclusivo de mazmorra: solo jugando, jamás comprable.
        if (rng() < d.rewards.exclusiveChance && p.items.length < C.limits.maxItems) {
          const item = createItem({
            quality: weightedPick(C.coop.exclusiveQualityOdds, rng), rng, now,
          });
          item.source = 'mazmorra';
          item.name = `${item.name} de la mazmorra`;
          p.items.push(item);
          reward.item = itemView(item);
        }
      }
    } else {
      p.stats.coopPlayed = (p.stats.coopPlayed || 0) + 1;
      const won = m.team === winner;
      if (won) p.stats.coopWon = (p.stats.coopWon || 0) + 1;
      reward.gold = randRange(won ? C.coop.teamRewards.winGold : C.coop.teamRewards.loseGold, rng);
      p.gold += reward.gold;
    }
    room.rewards[m.id] = reward;
    recordReward(p, {
      source: room.kind === 'mazmorra' ? `mazmorra:${room.dungeonId}` : `equipo:${room.format}v${room.format}:${room.variant}`,
      winner, ...reward,
    }, { now });
  }
  return true;
}

/** Turno de un bot: cura si un aliado sufre, si no ataca al más débil. */
function botTurn(room, bot, rng) {
  if (!bot.alive || bot.trapped || room.state !== 'battle') return;
  const allies = room.members.filter((m) => m.team === bot.team && m.alive);
  const hurtAlly = allies.filter((m) => m.hp < m.maxHp * 0.45)
    .sort((a, b) => a.hp - b.hp)[0];
  const fallen = room.members.find((m) => m.team === bot.team && !m.alive);
  let action = 'atacar', target = null;
  if (fallen && ['soporte', 'curador'].includes(bot.role)) { action = 'revivir'; target = fallen; }
  else if (hurtAlly && ['curador', 'soporte'].includes(bot.role)) { action = 'curar'; target = hurtAlly; }
  else if (room.kind === 'mazmorra') target = room.boss;
  else {
    target = room.members.filter((m) => m.team !== bot.team && m.alive)
      .sort((a, b) => a.hp - b.hp)[0];
  }
  if (!target) return;
  bot.attempts += 1;
  if (rng() < (C.coop.botAccuracy[bot.botLevel] ?? 0.7)) {
    bot.correct += 1;
    applyAction(room, bot, action, target, rng);
  } else {
    log(room, `${bot.name} falló su ejercicio.`);
  }
}

/** Ataque del jefe de mazmorra + posible QTE de rescate. */
function bossTurn(room, rng) {
  const alive = aliveTeam(room, 'party').filter((m) => !m.trapped);
  if (!alive.length || room.boss.hp <= 0) return;
  const d = C.coop.dungeons[room.dungeonId];
  const tank = alive.find((m) => m.role === 'tanque');
  const target = tank && rng() < 0.55 ? tank : pick(alive, rng);
  const phaseMult = 1 + (room.boss.phase - 1) * C.coop.bossPhaseDamageUp;
  const dealt = hurt(room, target, randRange(d.bossDamage, rng) * phaseMult);
  log(room, `${room.boss.icon} ${room.boss.name} golpea a ${target.name} por ${dealt}.`);
  // QTE cooperativo: atrapa a un compañero vivo.
  const candidates = aliveTeam(room, 'party').filter((m) => !m.trapped);
  if (candidates.length >= 2 && rng() < C.coop.coopQte.trapChance) {
    const trapped = pick(candidates, rng);
    trapped.trapped = true;
    room.event = {
      type: 'rescate', trappedId: trapped.id,
      needed: C.coop.coopQte.rescueNeeded, progress: 0,
      attemptsLeft: C.coop.coopQte.attempts,
    };
    log(room, `⛓️ ¡${room.boss.name} atrapó a ${trapped.name}! Compañeros: acertad ${room.event.needed} ejercicios para liberarlo.`);
  }
}

/** Cambio de fase del jefe: anuncia el ataque devastador (QTE grupal). */
function checkBossPhase(room) {
  if (room.kind !== 'mazmorra' || room.boss.hp <= 0) return;
  const frac = room.boss.hp / room.boss.maxHp;
  const phase = frac <= C.coop.bossPhases[1] ? 3 : frac <= C.coop.bossPhases[0] ? 2 : 1;
  if (phase > room.boss.phase) {
    room.boss.phase = phase;
    if (!room.event) {
      room.event = {
        type: 'devastador', trappedId: null,
        needed: C.coop.coopQte.interruptNeeded, progress: 0,
        attemptsLeft: C.coop.coopQte.attempts,
      };
      log(room, `🎬 ¡${room.boss.name} entra en fase ${phase} y carga un ataque devastador! Grupo: acertad ${room.event.needed} ejercicios para interrumpirlo.`);
    }
  }
}

/** Resuelve un intento de QTE cooperativo (humano o bot). */
function eventAttempt(room, me, correct, rng) {
  const ev = room.event;
  if (!ev) return null;
  if (correct) ev.progress += 1;
  else ev.attemptsLeft -= 1;
  if (ev.progress >= ev.needed) {
    if (ev.type === 'rescate') {
      const trapped = member(room, ev.trappedId);
      if (trapped) trapped.trapped = false;
      log(room, `🎉 ¡${trapped ? trapped.name : 'Compañero'} liberado! El grupo lo logró con inglés.`);
    } else {
      log(room, '🎉 ¡Ataque devastador interrumpido! El jefe pierde el turno.');
      const dmg = Math.round(randRange(C.coop.hitDamage, rng));
      room.boss.hp = Math.max(0, room.boss.hp - dmg);
      log(room, `💥 El contraataque del grupo hace ${dmg} al jefe.`);
    }
    room.event = null;
    return { resolved: true, success: true };
  }
  if (ev.attemptsLeft <= 0) {
    if (ev.type === 'rescate') {
      const trapped = member(room, ev.trappedId);
      if (trapped) {
        trapped.trapped = false;
        hurt(room, trapped, C.coop.coopQte.trapDamage);
        log(room, `⛓️ No llegaron a tiempo: ${trapped.name} se libera herido.`);
      }
    } else {
      log(room, '🌋 ¡El ataque devastador cae sobre todo el grupo!');
      for (const m of aliveTeam(room, 'party')) {
        hurt(room, m, m.maxHp * C.coop.coopQte.devastadorDamageFrac);
      }
    }
    room.event = null;
    return { resolved: true, success: false };
  }
  return { resolved: false, progress: ev.progress, needed: ev.needed, attemptsLeft: ev.attemptsLeft };
}

/**
 * Responde el ejercicio de la acción elegida. Aplica efecto si acierta,
 * daño propio si falla, turnos de bots, respuesta del jefe y QTE.
 */
export function answerAction(room, memberId, answer, profilesById, { rng = Math.random, now = Date.now() } = {}) {
  if (room.state !== 'battle') throw new RpgError('sin_batalla', 409, 'La batalla no está en curso.');
  const me = member(room, memberId);
  if (!me || me.bot || !me.pending) {
    throw new RpgError('sin_accion', 409, 'Elige primero una acción y un objetivo.');
  }
  const { action, targetId, exercise } = me.pending;
  me.pending = null;
  const correct = norm(answer) === norm(exercise.answer);
  me.attempts += 1;
  let effect = null, eventResult = null;

  if (action === 'evento') {
    if (correct) me.correct += 1;
    eventResult = eventAttempt(room, me, correct, rng);
    // Los bots del grupo también intentan ayudar en el evento.
    for (const bot of room.members.filter((m) => m.bot && m.alive && !m.trapped)) {
      if (!room.event) break;
      eventAttempt(room, bot, rng() < (C.coop.botAccuracy[bot.botLevel] ?? 0.7), rng);
    }
  } else if (correct) {
    me.correct += 1;
    const target = targetId === 'boss' ? room.boss : member(room, targetId);
    if (target && (target === room.boss ? room.boss.hp > 0 : true)) {
      effect = applyAction(room, me, action, target, rng);
    }
  } else {
    hurt(room, me, C.coop.errorSelfDamage);
    log(room, `❌ ${me.name} falló: la respuesta era «${exercise.answer}».`);
  }

  checkBossPhase(room);
  if (!maybeFinish(room, profilesById, rng, now)) {
    // Bots actúan tras cada respuesta humana (salvo durante un evento).
    if (!room.event) {
      for (const bot of room.members.filter((m) => m.bot)) {
        botTurn(room, bot, rng);
        checkBossPhase(room);
        if (maybeFinish(room, profilesById, rng, now)) break;
        if (room.event) break;
      }
    }
    // El jefe responde cada N respuestas del grupo.
    if (room.kind === 'mazmorra' && room.state === 'battle' && !room.event) {
      room.answersSinceBoss += 1;
      if (room.answersSinceBoss >= C.coop.bossAttackEveryAnswers) {
        room.answersSinceBoss = 0;
        bossTurn(room, rng);
        maybeFinish(room, profilesById, rng, now);
      }
    }
  }
  room.updatedAt = now;
  return {
    correct, answer: exercise.answer, effect, eventResult,
    reteach: correct ? null : {
      word: exercise.word, phonetic: exercise.phonetic, meaning: exercise.meaning,
      phrase: exercise.phrase, phraseEs: exercise.phraseEs,
    },
    state: roomPublic(room, memberId),
  };
}

/** Vista pública de la sala (jamás respuestas de ejercicios). */
export function roomPublic(room, viewerId = null) {
  return {
    code: room.code, kind: room.kind, format: room.format, variant: room.variant,
    dungeonId: room.dungeonId,
    dungeon: room.kind === 'mazmorra' ? C.coop.dungeons[room.dungeonId] : null,
    hostId: room.hostId, state: room.state, winner: room.winner,
    members: room.members.map((m) => ({
      id: m.id, name: m.name, team: m.team, bot: m.bot,
      role: m.role, roleName: m.roleName, roleIcon: m.roleIcon,
      hp: m.hp, maxHp: m.maxHp, shield: m.shield, alive: m.alive,
      trapped: m.trapped, correct: m.correct, attempts: m.attempts,
      advantage: m.mods ? m.mods.advantage : 0,
      you: m.id === viewerId,
    })),
    boss: room.boss ? { ...room.boss } : null,
    event: room.event ? { ...room.event } : null,
    log: [...room.log],
    rewards: viewerId && room.rewards[viewerId] ? room.rewards[viewerId] : null,
    entryCost: room.kind === 'mazmorra' ? C.coop.dungeonEntryCost : { gold: 0 },
  };
}

/** Catálogo público para la pantalla Equipo. */
export function coopCatalog() {
  return {
    formats: C.coop.formats,
    maxParty: C.coop.maxParty,
    dungeons: Object.entries(C.coop.dungeons).map(([id, d]) => ({
      id, name: d.name, icon: d.icon, desc: d.desc, bossHp: d.bossHp,
      rewards: d.rewards,
    })),
    entryCost: C.coop.dungeonEntryCost,
    specialization: {
      roles: C.specialization.roles, names: C.specialization.names,
      icons: C.specialization.icons, desc: C.specialization.desc,
    },
  };
}
