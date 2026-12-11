// KELO World · mapa, guerra de clanes y diplomacia (Fase 5B · Parte 3)
// ============================================================================
// GUÍA RÁPIDA (60 segundos)
// ----------------------------------------------------------------------------
// El mundo multimasivo de KELO: todos los clanes comparten UNA rejilla de
// territorios (minas de rubí/zafiro/esmeralda, fortalezas, puertos…), cada
// clan con su capital protegida e inconquistable. Los territorios producen
// también desconectado (acumulación al consultar, con tope). La guerra es
// semanal y ASINCRÓNICA, todos contra todos: cualquier clan ataca desde
// sus fronteras, varios pueden golpear el mismo territorio, cada barra de
// vida muestra el daño por clan y el daño es acumulativo y persistente.
// Se daña/defiende/repara resolviendo ejercicios de inglés acordes al
// nivel (motor de maestría F1): el conocimiento es el poder militar.
//
// Diplomacia completa: alianzas, coaliciones con pacto de reparto previo,
// confederaciones (tesoro común opcional, defensa mutua, independencia),
// traiciones posibles y registradas PÚBLICAMENTE, rendición negociada,
// vasallaje con tributo de producción y rebelión. Territorio a cero =
// conquista + saqueo del 10% de UN recurso del tesoro (reliquias
// protegidas, límite semanal). Rendirse duele menos que ser destruido
// (tabla Parte 3 §11); durante la penalización se sigue aprendiendo,
// farmeando y defendiendo. Honor militar independiente del poder, bandera
// blanca 24 h tras rendición y KELO CHRONICLES: periódico automático por
// plantillas de código, sin IA, narrando hechos reales.
//
// REGLA DE ORO: ninguna derrota borra progreso educativo. Este motor
// jamás toca maestría, árbol, equipo ni oro personal de aprendizaje; solo
// territorios, tesoros de clan, honor y tratados.
//
// Estado: `world` en memoria en http.mjs (migración SQL en el PR; sin
// aplicarla, persistent:false declarado). Territorios y reliquias
// permanecen tras el cierre semanal.
//
// Ejemplo ejecutable:
//   const world = createWorld();
//   ensureCapital(world, society, clanA); ensureCapital(world, society, clanB);
//   const b = startWarBattle(world, society, WORDS, ana, { territoryId, mode:'attack' });
//   answerWarBattle(world, society, ana, { id: b.battle.id, answer });
// ============================================================================

import { RPG_CONFIG as C } from './config.mjs';
import { RpgError, masteryExercise, recordMasteryAnswer } from './engine.mjs';
import { ensureSociety, clanOf, relicPower } from './society.mjs';
import { ensureEconomy } from './economy.mjs';

const W = C.world;
const GEMS = ['rubi', 'zafiro', 'esmeralda'];
const RESOURCES = [...GEMS, 'gold'];
const HOUR = 3600e3;

export const weekOf = (now = Date.now()) => Math.floor(now / (W.weekDays * 864e5));

// ---------------------------------------------------------------------------
// Mapa: rejilla determinista de territorios
// ---------------------------------------------------------------------------

const KIND_PATTERN = [
  'mina_rubi', 'llanura', 'mina_zafiro', 'fortaleza', 'llanura', 'mina_esmeralda', 'puerto', 'llanura',
  'llanura', 'academia', 'llanura', 'mina_rubi', 'puerto', 'llanura', 'fortaleza', 'mina_zafiro',
  'mina_zafiro', 'llanura', 'fortaleza', 'llanura', 'mina_esmeralda', 'llanura', 'academia', 'llanura',
  'puerto', 'llanura', 'mina_rubi', 'llanura', 'llanura', 'fortaleza', 'mina_rubi', 'llanura',
  'llanura', 'fortaleza', 'llanura', 'mina_zafiro', 'academia', 'llanura', 'mina_esmeralda', 'puerto',
  'mina_esmeralda', 'llanura', 'puerto', 'llanura', 'mina_rubi', 'llanura', 'mina_zafiro', 'fortaleza',
];
const REGION_NAMES = ['Norte', 'del Río', 'de la Colina', 'del Puerto', 'del Bosque', 'de la Torre',
  'del Mercado', 'de la Mina', 'del Puente', 'de la Academia', 'del Faro', 'de la Muralla'];

/** Estado del mundo compartido (en memoria; migración SQL en el PR). */
export function createWorld({ now = Date.now() } = {}) {
  const territories = {};
  const { cols, rows } = W.map;
  for (let y = 0; y < rows; y += 1) {
    for (let x = 0; x < cols; x += 1) {
      const i = y * cols + x;
      const kind = KIND_PATTERN[i % KIND_PATTERN.length];
      const cfg = W.territoryKinds[kind];
      const id = `t_${x}_${y}`;
      territories[id] = {
        id, x, y, kind,
        name: `${cfg.name} ${REGION_NAMES[i % REGION_NAMES.length]}`,
        ownerClanId: null, capitalOf: null,
        hp: Math.round(cfg.hp * W.neutralHpFactor),
        maxHp: cfg.hp,
        damageByClan: {},          // daño acumulativo de la semana por clan
        stored: { rubi: 0, zafiro: 0, esmeralda: 0, gold: 0 },
        lastProductionAt: now,
        heroicRewardedWeek: null,
      };
    }
  }
  return {
    territories,
    treaties: {},        // id -> tratado (alianza/coalición/confederación)
    offers: {},          // id -> oferta diplomática/rendición/vasallaje
    pendingLoot: [],     // saqueos por elegir {id, winnerClanId, fromClanId,...}
    chronicle: [],       // KELO CHRONICLES (plantillas, sin IA)
    ledger: [],          // cada movimiento de guerra/diplomacia
    seq: 0,
    week: weekOf(now),
  };
}

const neighborsOf = (world, t) => Object.values(world.territories).filter(
  (o) => Math.abs(o.x - t.x) + Math.abs(o.y - t.y) === 1,
);

/** Garantiza campos de guerra en clanes de fases anteriores. */
export function ensureWarClan(clan) {
  clan.honor ??= 0;
  clan.whiteFlagUntil ??= 0;
  clan.betrayals ??= [];
  clan.territories ??= [];
  clan.capital ??= { name: `Capital de ${clan.name}`, protected: true, territoryId: null };
  clan.war ??= { wins: 0, losses: 0, surrenders: 0, lootTakenWeek: 0, lootWeek: null };
  clan.war.offensiveBlockUntil ??= 0;
  clan.war.productionCutUntil ??= 0;
  clan.war.lootLostWeek ??= 0;
  clan.war.lootLostAmount ??= 0;
  clan.vassalOf ??= null;
  clan.vassalPct ??= 0;
  clan.warPrep ??= { week: null, bonus: 0, donatedWords: 0, donatedGems: 0 };
  return clan;
}

function ledger(world, society, profile, entry, now) {
  const row = { at: now, profileId: profile?.id || null, ...entry };
  world.ledger.push(row);
  if (world.ledger.length > 2000) world.ledger.splice(0, world.ledger.length - 2000);
  if (society) {
    society.ledger.push(row);
    if (society.ledger.length > 2000) society.ledger.splice(0, society.ledger.length - 2000);
  }
  if (profile) {
    ensureEconomy(profile);
    profile.econLedger.push(row);
    if (profile.econLedger.length > 200) {
      profile.econLedger.splice(0, profile.econLedger.length - 200);
    }
  }
  return row;
}

function history(clan, kind, text, now) {
  clan.history.push({ at: now, kind, text, public: true });
  if (clan.history.length > C.society.clan.historyCap) {
    clan.history.splice(0, clan.history.length - C.society.clan.historyCap);
  }
}

/** KELO CHRONICLES: noticia por plantilla de código, sin IA. */
export function chronicle(world, kind, title, text, now = Date.now()) {
  const item = { at: now, kind, title, text };
  world.chronicle.push(item);
  if (world.chronicle.length > W.chronicleCap) {
    world.chronicle.splice(0, world.chronicle.length - W.chronicleCap);
  }
  return item;
}

// ---------------------------------------------------------------------------
// Semana de guerra: cierre y apertura (territorios y reliquias permanecen)
// ---------------------------------------------------------------------------

/** Cierra la semana si cambió: regen parcial, límites reseteados, periódico. */
export function ensureWeek(world, society, { now = Date.now() } = {}) {
  const week = weekOf(now);
  if (world.week === week) return { closed: false, week };
  const closedWeek = world.week;
  for (const t of Object.values(world.territories)) {
    accrueTerritory(world, society, t, now);
    t.hp = Math.min(t.maxHp, Math.round(t.hp + t.maxHp * W.weeklyHpRegen));
    t.damageByClan = {};
  }
  for (const clan of Object.values(society.clans)) {
    ensureWarClan(clan);
    clan.war.lootTakenWeek = 0;
    clan.war.lootWeek = week;
    clan.war.lootLostWeek = week;
    clan.war.lootLostAmount = 0;
    if (clan.warPrep.week !== week) clan.warPrep = { week, bonus: 0, donatedWords: 0, donatedGems: 0 };
  }
  world.week = week;
  chronicle(world, 'semana', '🌅 Comienza una nueva semana de guerra',
    `Se cerró la semana ${closedWeek}. Los territorios y las reliquias permanecen; `
    + 'las murallas se reparan en parte y los límites de saqueo se renuevan. '
    + 'Que el inglés decida el mapa.', now);
  return { closed: true, closedWeek, week };
}

// ---------------------------------------------------------------------------
// Capital protegida y producción (también desconectado)
// ---------------------------------------------------------------------------

/**
 * Asigna la capital protegida de un clan en un territorio libre del borde
 * del mapa. Inconquistable para siempre: siempre hay donde recuperarse.
 */
export function ensureCapital(world, society, clan, { now = Date.now() } = {}) {
  ensureWarClan(clan);
  if (clan.capital.territoryId && world.territories[clan.capital.territoryId]) {
    return world.territories[clan.capital.territoryId];
  }
  const { cols, rows } = W.map;
  const free = Object.values(world.territories)
    .filter((t) => !t.ownerClanId && !t.capitalOf)
    .sort((a, b) => {
      const edge = (t) => (t.x === 0 || t.y === 0 || t.x === cols - 1 || t.y === rows - 1 ? 0 : 1);
      return edge(a) - edge(b) || a.y - b.y || a.x - b.x;
    });
  const t = free[0];
  if (!t) return null; // mapa lleno de capitales: el clan espera expansión del mundo
  t.kind = 'capital';
  t.name = clan.capital.name;
  t.ownerClanId = clan.id;
  t.capitalOf = clan.id;
  t.maxHp = W.territoryKinds.capital.hp;
  t.hp = t.maxHp;
  t.damageByClan = {};
  t.lastProductionAt = now;
  clan.capital.territoryId = t.id;
  if (!clan.territories.includes(t.id)) clan.territories.push(t.id);
  return t;
}

/**
 * Acumula producción del territorio hasta ahora (offline incluido), con
 * tope de horas y de almacén. Penalización de producción y tributo de
 * vasallaje se aplican aquí. Devuelve lo producido en esta pasada.
 */
export function accrueTerritory(world, society, t, now = Date.now()) {
  const produced = { rubi: 0, zafiro: 0, esmeralda: 0, gold: 0 };
  if (!t.ownerClanId) { t.lastProductionAt = now; return produced; }
  const hours = Math.min(W.productionCapHours, Math.max(0, (now - t.lastProductionAt) / HOUR));
  t.lastProductionAt = now;
  if (hours <= 0) return produced;
  const owner = society.clans[t.ownerClanId];
  let factor = 1;
  if (owner) {
    ensureWarClan(owner);
    if (owner.war.productionCutUntil > now) {
      factor *= W.consequences.destruction.productionCutFactor;
    }
  }
  const rates = W.territoryKinds[t.kind].rates;
  for (const r of RESOURCES) {
    const amount = Math.floor(rates[r] * hours * factor);
    if (amount <= 0) continue;
    produced[r] = amount;
    // Tributo de vasallaje: un % va directo al tesoro del señor.
    let kept = amount;
    if (owner?.vassalOf && society.clans[owner.vassalOf]) {
      const tribute = Math.floor(amount * (owner.vassalPct || W.diplomacy.vassalDefaultPct));
      if (tribute > 0) {
        kept -= tribute;
        const overlord = society.clans[owner.vassalOf];
        if (r === 'gold') overlord.treasury.gold += tribute;
        else overlord.treasury.gems[r] += tribute;
      }
    }
    t.stored[r] = Math.min(W.storedCap, t.stored[r] + kept);
  }
  return produced;
}

/** Recoge lo producido por un territorio propio al tesoro del clan. */
export function claimProduction(world, society, profile, { territoryId } = {}, { now = Date.now() } = {}) {
  ensureWeek(world, society, { now });
  const clan = requireWarClan(society, profile);
  const t = world.territories[territoryId];
  if (!t || t.ownerClanId !== clan.id) {
    throw new RpgError('territorio_ajeno', 400, 'Ese territorio no es de tu clan.');
  }
  accrueTerritory(world, society, t, now);
  const claimed = { ...t.stored };
  for (const r of RESOURCES) {
    if (r === 'gold') clan.treasury.gold += claimed[r];
    else clan.treasury.gems[r] += claimed[r];
    t.stored[r] = 0;
  }
  ledger(world, society, profile, { kind: 'produccion_territorio', clanId: clan.id, territoryId, ...claimed }, now);
  return { claimed, territory: territoryView(world, society, t, clan, now) };
}

function requireWarClan(society, profile) {
  ensureSociety(profile);
  const clan = clanOf(society, profile);
  if (!clan || clan.dissolved) {
    throw new RpgError('sin_clan', 400,
      'KELO World es de clanes: crea el tuyo o únete a uno en la pestaña Clan.');
  }
  return ensureWarClan(clan);
}

const requireLeader = (clan, profile) => {
  if (clan.leaderId !== profile.id) {
    throw new RpgError('solo_lider', 403, 'Solo el líder del clan puede firmar esto.');
  }
};

/** ¿El territorio toca frontera propia (capital incluida)? */
export function isFrontier(world, clan, t) {
  if (t.ownerClanId === clan.id) return true;
  return neighborsOf(world, t).some((n) => n.ownerClanId === clan.id);
}

// ---------------------------------------------------------------------------
// Diplomacia: tratados, traiciones, vasallaje
// ---------------------------------------------------------------------------

export function activeTreaty(world, aId, bId) {
  return Object.values(world.treaties).find((tr) => tr.active
    && ((tr.aClanId === aId && tr.bClanId === bId) || (tr.aClanId === bId && tr.bClanId === aId)));
}

const areAllies = (world, aId, bId) => Boolean(activeTreaty(world, aId, bId));

function recordBetrayal(world, society, clan, victim, now, reason) {
  ensureWarClan(clan);
  clan.honor += W.honor.betrayal;
  clan.betrayals.push({ at: now, againstClanId: victim.id, againstName: victim.name, reason });
  history(clan, 'traicion',
    `🗡️ ${clan.name} traicionó a ${victim.name}: ${reason}. Queda en su historial público.`, now);
  history(victim, 'traicion_recibida',
    `🗡️ ${clan.name} rompió su palabra con ${victim.name}: ${reason}.`, now);
  chronicle(world, 'traicion', '🗡️ Traición en KELO World',
    `${clan.name} rompe su acuerdo con ${victim.name} (${reason}) y pierde `
    + `${Math.abs(W.honor.betrayal)} de honor. Su historial público lo recordará.`, now);
  ledger(world, society, null, { kind: 'traicion', clanId: clan.id, againstClanId: victim.id, reason }, now);
}

/** Propone alianza/coalición/confederación (líder; pacto de reparto previo). */
export function proposeTreaty(world, society, profile, { toClanId, type, sharePct, sharedTreasury } = {}, { now = Date.now() } = {}) {
  ensureWeek(world, society, { now });
  const clan = requireWarClan(society, profile);
  requireLeader(clan, profile);
  const other = society.clans[toClanId];
  if (!other || other.dissolved || other.id === clan.id) {
    throw new RpgError('clan_no_encontrado', 404, 'Ese clan no existe.');
  }
  if (!W.diplomacy.types.includes(type)) {
    throw new RpgError('tratado_invalido', 400, 'Elige alianza, coalición o confederación.');
  }
  if (activeTreaty(world, clan.id, other.id)) {
    throw new RpgError('ya_aliados', 400, 'Ya tenéis un tratado activo. Rompedlo antes de firmar otro.');
  }
  world.seq += 1;
  const offer = {
    id: `off_${world.seq}`, kind: 'tratado', type,
    fromClanId: clan.id, toClanId: other.id,
    sharePct: Math.min(90, Math.max(10, Number(sharePct) || 50)),
    sharedTreasury: Boolean(sharedTreasury),
    createdAt: now, expiresAt: now + W.diplomacy.offerTtlDays * 864e5, status: 'pendiente',
  };
  world.offers[offer.id] = offer;
  return { offer };
}

/** Responde una oferta diplomática (líder del clan destinatario). */
export function answerOffer(world, society, profile, { offerId, accept } = {}, { now = Date.now() } = {}) {
  ensureWeek(world, society, { now });
  const clan = requireWarClan(society, profile);
  requireLeader(clan, profile);
  const offer = world.offers[offerId];
  if (!offer || offer.status !== 'pendiente' || offer.expiresAt < now) {
    throw new RpgError('oferta_caducada', 410, 'Esa oferta ya no está sobre la mesa.');
  }
  if (offer.toClanId !== clan.id && offer.kind !== 'rendicion') {
    throw new RpgError('oferta_ajena', 403, 'Esa oferta no va dirigida a tu clan.');
  }
  if (!accept) {
    offer.status = 'rechazada';
    return { offer, accepted: false };
  }
  offer.status = 'aceptada';
  const from = society.clans[offer.fromClanId];
  if (offer.kind === 'tratado') {
    world.seq += 1;
    const treaty = {
      id: `tr_${world.seq}`, type: offer.type,
      aClanId: offer.fromClanId, bClanId: offer.toClanId,
      sharePct: offer.sharePct, sharedTreasury: offer.sharedTreasury,
      active: true, createdAt: now,
    };
    world.treaties[treaty.id] = treaty;
    for (const c of [from, clan]) {
      ensureWarClan(c);
      c.honor += W.honor.allianceFormed;
      history(c, 'tratado',
        `🤝 ${W.diplomacy.typeNames[offer.type]} firmada entre ${from.name} y ${clan.name}`
        + (offer.type === 'coalicion' ? ` (reparto pactado ${offer.sharePct}/${100 - offer.sharePct})` : '')
        + (offer.type === 'confederacion' ? ' (defensa mutua, independencia intacta)' : '') + '.', now);
    }
    chronicle(world, 'tratado',
      offer.type === 'confederacion' ? '👑 Nace una nueva confederación' : '🤝 Nuevo pacto en el mapa',
      `${from.name} y ${clan.name} firman una ${W.diplomacy.typeNames[offer.type].toLowerCase()}`
      + (offer.type === 'coalicion' ? ` con reparto pactado ${offer.sharePct}/${100 - offer.sharePct}.` : '.')
      + ' El mapa se mueve sin una sola batalla.', now);
    ledger(world, society, profile, { kind: 'tratado', treatyId: treaty.id, type: offer.type }, now);
    return { offer, accepted: true, treaty };
  }
  if (offer.kind === 'vasallaje') {
    ensureWarClan(from);
    from.vassalOf = clan.id;
    from.vassalPct = offer.pct;
    clan.honor += W.honor.vassalAccepted;
    history(from, 'vasallaje',
      `🏳️ ${from.name} se convierte en vasallo de ${clan.name}: entrega el `
      + `${Math.round(offer.pct * 100)}% de su producción a cambio de protección.`, now);
    chronicle(world, 'vasallaje', '🏳️ Un clan acepta vasallaje',
      `${from.name} conservará sus territorios bajo la protección de ${clan.name}, `
      + `entregando el ${Math.round(offer.pct * 100)}% de su producción.`, now);
    ledger(world, society, profile, { kind: 'vasallaje', clanId: from.id, overlordClanId: clan.id, pct: offer.pct }, now);
    return { offer, accepted: true };
  }
  if (offer.kind === 'rendicion') return acceptSurrender(world, society, profile, offer, now);
  return { offer, accepted: true };
}

/** Rompe un tratado. Romperlo para atacar = traición registrada y pública. */
export function breakTreaty(world, society, profile, { treatyId, betray = false } = {}, { now = Date.now() } = {}) {
  const clan = requireWarClan(society, profile);
  requireLeader(clan, profile);
  const treaty = world.treaties[treatyId];
  if (!treaty || !treaty.active
    || (treaty.aClanId !== clan.id && treaty.bClanId !== clan.id)) {
    throw new RpgError('tratado_no_encontrado', 404, 'Ese tratado no existe o ya no está activo.');
  }
  treaty.active = false;
  treaty.brokenAt = now;
  treaty.brokenBy = clan.id;
  const other = society.clans[treaty.aClanId === clan.id ? treaty.bClanId : treaty.aClanId];
  if (betray) {
    recordBetrayal(world, society, clan, other, now, 'rompió el pacto para atacar');
  } else {
    history(clan, 'tratado_roto', `📜 ${clan.name} disolvió su pacto con ${other.name} de forma pública.`, now);
    history(other, 'tratado_roto', `📜 ${clan.name} disolvió su pacto con ${other.name}.`, now);
    chronicle(world, 'tratado_roto', '📜 Se disuelve un pacto',
      `${clan.name} y ${other.name} ya no son aliados. Sin traición: a plena luz.`, now);
  }
  ledger(world, society, profile, { kind: 'tratado_roto', treatyId, betray }, now);
  return { treaty };
}

/** Pide vasallaje a un clan más fuerte (líder): producción por protección. */
export function proposeVassalage(world, society, profile, { overlordClanId, pct } = {}, { now = Date.now() } = {}) {
  const clan = requireWarClan(society, profile);
  requireLeader(clan, profile);
  const overlord = society.clans[overlordClanId];
  if (!overlord || overlord.dissolved || overlord.id === clan.id) {
    throw new RpgError('clan_no_encontrado', 404, 'Ese clan no existe.');
  }
  if (clan.vassalOf) throw new RpgError('ya_vasallo', 400, 'Ya eres vasallo de otro clan. Rebélate primero.');
  world.seq += 1;
  const offer = {
    id: `off_${world.seq}`, kind: 'vasallaje',
    fromClanId: clan.id, toClanId: overlord.id,
    pct: Math.min(W.diplomacy.vassalMaxPct, Math.max(0.05, Number(pct) || W.diplomacy.vassalDefaultPct)),
    createdAt: now, expiresAt: now + W.diplomacy.offerTtlDays * 864e5, status: 'pendiente',
  };
  world.offers[offer.id] = offer;
  return { offer };
}

/** Rebelión: el vasallo recupera su independencia (queda registrado). */
export function rebel(world, society, profile, { now = Date.now() } = {}) {
  const clan = requireWarClan(society, profile);
  requireLeader(clan, profile);
  if (!clan.vassalOf) throw new RpgError('no_vasallo', 400, 'Tu clan no es vasallo de nadie.');
  const overlord = society.clans[clan.vassalOf];
  clan.vassalOf = null;
  clan.vassalPct = 0;
  clan.honor += W.honor.rebellion;
  history(clan, 'rebelion', `🔥 ${clan.name} se rebela contra ${overlord?.name || 'su señor'} y recupera su independencia.`, now);
  chronicle(world, 'rebelion', '🔥 Rebelión en KELO World',
    `${clan.name} rompe su vasallaje con ${overlord?.name || 'su señor'}. `
    + 'Su producción vuelve a ser suya; su honor paga el precio.', now);
  ledger(world, society, profile, { kind: 'rebelion', clanId: clan.id, overlordClanId: overlord?.id }, now);
  return { rebelled: true };
}

// ---------------------------------------------------------------------------
// Batallas de guerra: dañar, defender, reparar con inglés
// ---------------------------------------------------------------------------

function relicWarBonus(clan, stat) {
  const relicId = { ataque: 'espada', defensa: 'escudo', vida: 'armadura' }[stat];
  const power = relicId ? relicPower(clan.relics[relicId]) : 0;
  return Math.min(W.relicWarBonusCap, power * W.relicWarBonusPerPoint);
}

const prepBonus = (clan, now) => (clan.warPrep?.week === weekOf(now) ? clan.warPrep.bonus || 0 : 0);

/**
 * Inicia una batalla de guerra sobre un territorio: atacar (frontera,
 * capital jamás, aliados solo con traición explícita) o defender/reparar
 * uno propio. Ejercicio acorde al nivel; la respuesta no viaja al cliente.
 */
export function startWarBattle(world, society, words, profile, { territoryId, mode = 'attack', betray = false } = {}, { rng = Math.random, now = Date.now() } = {}) {
  ensureWeek(world, society, { now });
  const clan = requireWarClan(society, profile);
  ensureCapital(world, society, clan, { now });
  const t = world.territories[territoryId];
  if (!t) throw new RpgError('territorio_no_encontrado', 404, 'Ese territorio no está en el mapa.');
  const today = new Date(now).toISOString().slice(0, 10);
  profile.warDaily ??= {};
  if ((profile.warDaily[today] || 0) >= W.battle.maxPerDay) {
    throw new RpgError('guerra_agotada', 429,
      'Ya peleaste mucho hoy. Descansa, estudia y mañana el mapa sigue ahí.');
  }
  if (mode === 'attack') {
    if (t.capitalOf) {
      throw new RpgError('capital_protegida', 400,
        '🏰 Las capitales están protegidas: ningún clan puede perder su hogar.');
    }
    if (t.ownerClanId === clan.id) {
      throw new RpgError('territorio_propio', 400, 'Ese territorio ya es tuyo. Defiéndelo o repara su vida.');
    }
    if (!isFrontier(world, clan, t)) {
      throw new RpgError('sin_frontera', 400,
        'Solo puedes atacar territorios vecinos de tus fronteras. Conquista paso a paso.');
    }
    if (clan.war.offensiveBlockUntil > now) {
      throw new RpgError('bloqueo_ofensivo', 403,
        'Tu clan está en bloqueo ofensivo tras su derrota. Puedes aprender, farmear y defender.');
    }
    const owner = t.ownerClanId ? society.clans[t.ownerClanId] : null;
    if (owner && areAllies(world, clan.id, owner.id)) {
      if (!betray) {
        throw new RpgError('es_aliado', 409,
          `${owner.name} es tu aliado. Atacarlo sería una traición pública: confírmala si es lo que quieres.`);
      }
      const treaty = activeTreaty(world, clan.id, owner.id);
      treaty.active = false;
      treaty.brokenAt = now;
      treaty.brokenBy = clan.id;
      recordBetrayal(world, society, clan, owner, now, 'atacó a su aliado en plena guerra');
    }
    if (owner && clan.vassalOf === owner.id) {
      throw new RpgError('es_senor', 409,
        `${owner.name} es tu señor. Rebélate primero si quieres su tierra.`);
    }
  } else if (mode === 'defend') {
    const confederate = t.ownerClanId && areAllies(world, clan.id, t.ownerClanId)
      && activeTreaty(world, clan.id, t.ownerClanId)?.type === 'confederacion';
    if (t.ownerClanId !== clan.id && !confederate) {
      throw new RpgError('territorio_ajeno', 400,
        'Solo defiendes territorios tuyos (o de tu confederación).');
    }
    if (t.hp >= t.maxHp) {
      throw new RpgError('territorio_sano', 400, 'Ese territorio está a vida completa. Nada que reparar.');
    }
  } else {
    throw new RpgError('modo_invalido', 400, 'Modo de guerra no válido.');
  }
  const started = Object.keys(profile.mastery || {}).length;
  const band = Math.min(words.length, 150 + started * 5);
  const word = words[Math.floor(rng() * band)];
  const exercise = masteryExercise(words, profile, word.rank, { rng });
  const id = `war_${now.toString(36)}_${Math.floor(rng() * 1e9).toString(36)}`;
  profile.warBattle = {
    id, territoryId, mode, rank: word.rank, exercise,
    hpBefore: t.hp, expiresAt: now + W.battle.ttlMs,
  };
  const { answer: _secreta, ...pub } = exercise;
  return {
    battle: {
      id, mode, territory: territoryView(world, society, t, clan, now),
      exercise: pub,
      todayLeft: W.battle.maxPerDay - (profile.warDaily[today] || 0),
    },
  };
}

function applyConsequences(world, society, loser, kind, now) {
  const c = W.consequences[kind];
  ensureWarClan(loser);
  loser.honor += c.honor;
  loser.war.offensiveBlockUntil = now + c.offensiveBlockHours * HOUR;
  loser.war.productionCutUntil = now + c.productionCutHours * HOUR;
  if (c.whiteFlagHours) loser.whiteFlagUntil = now + c.whiteFlagHours * HOUR;
  if (kind === 'surrender') loser.war.surrenders += 1;
  loser.war.losses += 1;
  return c;
}

function transferTerritory(world, society, t, winner, now) {
  const loser = t.ownerClanId ? society.clans[t.ownerClanId] : null;
  if (loser) loser.territories = loser.territories.filter((id) => id !== t.id);
  accrueTerritory(world, society, t, now);
  t.ownerClanId = winner.id;
  t.hp = Math.round(t.maxHp * W.conqueredHpFactor);
  t.damageByClan = {};
  t.lastProductionAt = now;
  if (!winner.territories.includes(t.id)) winner.territories.push(t.id);
  return loser;
}

/**
 * Responde la batalla: acierto = daño (ataque) o reparación (defensa),
 * con bonus de reliquias y preparativos. Si el territorio cae, conquista
 * el clan con MÁS daño acumulado, con saqueo por elegir y consecuencias.
 */
export function answerWarBattle(world, society, profile, { id, answer } = {}, { market = null, now = Date.now() } = {}) {
  ensureWeek(world, society, { now });
  const clan = requireWarClan(society, profile);
  const pending = profile.warBattle;
  if (!pending || pending.id !== id || pending.expiresAt < now) {
    profile.warBattle = null;
    throw new RpgError('batalla_expirada', 410, 'Esa batalla ya terminó. Vuelve al mapa.');
  }
  profile.warBattle = null;
  const t = world.territories[pending.territoryId];
  const today = new Date(now).toISOString().slice(0, 10);
  profile.warDaily ??= {};
  profile.warDaily[today] = (profile.warDaily[today] || 0) + 1;
  const result = recordMasteryAnswer(profile, pending.exercise, answer, { now });
  const out = {
    correct: result.correct, answer: result.answer, reteach: result.reteach,
    points: result.points, rank: pending.rank, mode: pending.mode,
    damage: 0, repaired: 0, conquered: null, heroic: false,
  };
  if (!result.correct || !t) {
    out.territory = t ? territoryView(world, society, t, clan, now) : null;
    return out;
  }
  // Recompensa individual y aportación de guerra (rangos F5A).
  profile.gold += W.battle.goldOnCorrect;
  profile.stats.warBattles = (profile.stats.warBattles || 0) + 1;
  const member = clan.members[profile.id];
  if (member) {
    member.contributions.war = (member.contributions.war || 0) + W.battle.contributionPerCorrect;
  }
  profile.contributions.war = (profile.contributions.war || 0) + W.battle.contributionPerCorrect;

  if (pending.mode === 'defend') {
    const wasCritical = t.hp / t.maxHp < W.battle.heroicThreshold;
    const repair = Math.round(W.battle.defendRepair
      * (1 + relicWarBonus(clan, 'defensa') + prepBonus(clan, now)));
    t.hp = Math.min(t.maxHp, t.hp + repair);
    out.repaired = repair;
    if (wasCritical && t.heroicRewardedWeek !== world.week) {
      t.heroicRewardedWeek = world.week;
      out.heroic = true;
      const owner = society.clans[t.ownerClanId] || clan;
      ensureWarClan(owner);
      owner.honor += W.battle.heroicHonor;
      owner.treasury.gold += W.battle.heroicGold;
      history(owner, 'defensa_heroica',
        `🛡️ Defensa heroica de ${t.name}: estaba a punto de caer y ${profile.name} la salvó estudiando.`, now);
      chronicle(world, 'defensa_heroica', '🛡️ Defensa heroica',
        `${t.name} estaba a punto de caer y ${owner.name} la defendió a base de inglés. `
        + `+${W.battle.heroicHonor} de honor.`, now);
    }
    ledger(world, society, profile, {
      kind: 'guerra_defensa', clanId: clan.id, territoryId: t.id, repaired: repair, rank: pending.rank,
    }, now);
    out.territory = territoryView(world, society, t, clan, now);
    return out;
  }

  // Ataque.
  const damage = Math.round(W.battle.baseDamage
    * (1 + relicWarBonus(clan, 'ataque') + prepBonus(clan, now)));
  out.damage = damage;
  t.hp -= damage;
  t.damageByClan[clan.id] = (t.damageByClan[clan.id] || 0) + damage;
  ledger(world, society, profile, {
    kind: 'guerra_ataque', clanId: clan.id, territoryId: t.id, damage, rank: pending.rank,
  }, now);

  if (t.hp <= 0 && !t.capitalOf) {
    // Conquista el clan con más daño acumulado de la semana.
    const [winnerId] = Object.entries(t.damageByClan).sort((a, b) => b[1] - a[1])[0] || [clan.id];
    const winner = ensureWarClan(society.clans[winnerId] || clan);
    const loser = t.ownerClanId ? society.clans[t.ownerClanId] : null;
    const damageTable = { ...t.damageByClan };
    transferTerritory(world, society, t, winner, now);
    winner.war.wins += 1;
    winner.honor += W.honor.conquest;
    let loot = null;
    if (loser && loser.id !== winner.id) {
      applyConsequences(world, society, loser, 'destruction', now);
      world.seq += 1;
      loot = {
        id: `loot_${world.seq}`, winnerClanId: winner.id, fromClanId: loser.id,
        territoryId: t.id, territoryName: t.name, week: world.week,
        expiresAt: now + W.loot.claimWindowDays * 864e5, claimed: null,
      };
      world.pendingLoot.push(loot);
      history(loser, 'territorio_perdido',
        `💥 ${t.name} cayó ante ${winner.name}. Bloqueo ofensivo 48 h, producción reducida 48 h, `
        + 'honor −100. Tu capital y tu progreso educativo están intactos.', now);
      chronicle(world, 'conquista', `⚔️ Cae ${t.name}`,
        `${winner.name} conquista ${t.name} de ${loser.name} tras una guerra de inglés. `
        + `Daño por clan: ${Object.entries(damageTable).map(([cid, d]) => `${society.clans[cid]?.name || cid} ${d}`).join(' · ')}. `
        + 'El vencedor podrá saquear el 10% de un recurso del tesoro.', now);
    } else {
      chronicle(world, 'conquista', `⚔️ ${winner.name} se expande`,
        `${winner.name} conquista ${t.name}, tierra sin dueño, a base de estudiar.`, now);
    }
    history(winner, 'conquista', `⚔️ ${winner.name} conquistó ${t.name}.`, now);
    out.conquered = {
      territoryId: t.id, territoryName: t.name,
      winnerClanId: winner.id, winnerName: winner.name,
      loserName: loser?.name || null, lootId: loot?.id || null,
      mine: winner.id === clan.id,
    };
    ledger(world, society, profile, {
      kind: 'conquista', clanId: winner.id, fromClanId: loser?.id || null,
      territoryId: t.id, lootId: loot?.id || null,
    }, now);
  }
  out.territory = territoryView(world, society, t, clan, now);
  return out;
}

/**
 * Saqueo: el vencedor elige UN recurso y se lleva el 10% del tesoro
 * enemigo (reliquias protegidas: lo invertido no se toca), con límite
 * semanal de lo que un clan puede perder para que nadie sea vaciado.
 */
export function claimLoot(world, society, profile, { lootId, resource } = {}, { now = Date.now() } = {}) {
  ensureWeek(world, society, { now });
  const clan = requireWarClan(society, profile);
  requireLeader(clan, profile);
  if (!GEMS.includes(resource)) {
    throw new RpgError('recurso_invalido', 400, 'Elige un recurso: rubí, zafiro o esmeralda.');
  }
  const loot = world.pendingLoot.find((l) => l.id === lootId);
  if (!loot || loot.claimed || loot.expiresAt < now) {
    throw new RpgError('saqueo_caducado', 410, 'Ese saqueo ya no está disponible.');
  }
  if (loot.winnerClanId !== clan.id) {
    throw new RpgError('saqueo_ajeno', 403, 'Ese botín es de otro clan.');
  }
  const victim = ensureWarClan(society.clans[loot.fromClanId]);
  if (victim.war.lootLostWeek !== world.week) {
    victim.war.lootLostWeek = world.week;
    victim.war.lootLostAmount = 0;
  }
  const available = victim.treasury.gems[resource] || 0;
  // Límite semanal anti-vaciado: en total no puede perder más del
  // weeklyCapPct de lo que tenía al empezar la semana (aprox. con lo ya
  // perdido), aunque lo ataquen diez clanes seguidos.
  const weekBase = available + victim.war.lootLostAmount;
  const weeklyRoom = Math.max(0, Math.floor(weekBase * W.loot.weeklyCapPct)
    - victim.war.lootLostAmount);
  const amount = Math.min(Math.floor(available * W.loot.pct), weeklyRoom, available);
  victim.treasury.gems[resource] -= amount;
  clan.treasury.gems[resource] += amount;
  victim.war.lootLostAmount += amount;
  clan.war.lootTakenWeek = (clan.war.lootTakenWeek || 0) + amount;
  loot.claimed = { resource, amount, at: now };
  history(victim, 'saqueo',
    `🏴‍☠️ ${clan.name} saqueó ${amount} de ${resource} de tu tesoro (10% de un recurso). `
    + 'Tus reliquias están protegidas.', now);
  chronicle(world, 'saqueo', '🏴‍☠️ Saqueo tras la conquista',
    `${clan.name} se lleva ${amount} de ${resource} del tesoro de ${victim.name}. `
    + 'Cuanto más acumulas, más miedo da perder.', now);
  ledger(world, society, profile, {
    kind: 'saqueo', clanId: clan.id, fromClanId: victim.id, resource, amount,
  }, now);
  return { loot: loot.claimed, resource, amount };
}

// ---------------------------------------------------------------------------
// Rendición negociada
// ---------------------------------------------------------------------------

/** El defensor ofrece rendir un territorio al atacante principal (líder). */
export function offerSurrender(world, society, profile, { territoryId, toClanId, offerGold = 0 } = {}, { now = Date.now() } = {}) {
  ensureWeek(world, society, { now });
  const clan = requireWarClan(society, profile);
  requireLeader(clan, profile);
  const t = world.territories[territoryId];
  if (!t || t.ownerClanId !== clan.id || t.capitalOf) {
    throw new RpgError('territorio_ajeno', 400, 'Solo rindes territorios tuyos (la capital jamás).');
  }
  const topAttacker = Object.entries(t.damageByClan)
    .filter(([cid]) => cid !== clan.id).sort((a, b) => b[1] - a[1])[0]?.[0];
  const targetId = toClanId || topAttacker;
  const target = targetId ? society.clans[targetId] : null;
  if (!target) {
    throw new RpgError('sin_atacante', 400, 'Nadie está atacando ese territorio: no hay a quién rendirlo.');
  }
  world.seq += 1;
  const offer = {
    id: `off_${world.seq}`, kind: 'rendicion',
    fromClanId: clan.id, toClanId: target.id, territoryId,
    offerGold: Math.max(0, Math.floor(Number(offerGold) || 0)),
    createdAt: now, expiresAt: now + W.diplomacy.offerTtlDays * 864e5, status: 'pendiente',
  };
  world.offers[offer.id] = offer;
  return { offer };
}

function acceptSurrender(world, society, profile, offer, now) {
  const winner = requireWarClan(society, profile);
  if (offer.toClanId !== winner.id) {
    throw new RpgError('oferta_ajena', 403, 'Esa rendición no va dirigida a tu clan.');
  }
  const loser = ensureWarClan(society.clans[offer.fromClanId]);
  const t = world.territories[offer.territoryId];
  if (!t || t.ownerClanId !== loser.id) {
    throw new RpgError('territorio_ajeno', 400, 'Ese territorio ya cambió de manos.');
  }
  const gold = Math.min(offer.offerGold || 0, loser.treasury.gold);
  loser.treasury.gold -= gold;
  winner.treasury.gold += gold;
  transferTerritory(world, society, t, winner, now);
  winner.war.wins += 1;
  applyConsequences(world, society, loser, 'surrender', now);
  history(loser, 'rendicion',
    `🏳️ ${loser.name} rindió ${t.name} a ${winner.name} negociando: tesoro protegido, `
    + 'bloqueo 24 h, honor −50 y bandera blanca 24 h.', now);
  chronicle(world, 'rendicion', `🏳️ ${loser.name} anuncia su rendición`,
    `${loser.name} entrega ${t.name} a ${winner.name} antes de verla destruida `
    + 'y pierde 50 puntos de honor. Su tesoro queda protegido.', now);
  ledger(world, society, profile, {
    kind: 'rendicion', clanId: loser.id, toClanId: winner.id, territoryId: t.id, gold,
  }, now);
  return { offer, accepted: true, surrendered: { territoryId: t.id, gold } };
}

// ---------------------------------------------------------------------------
// Preparativos de guerra (consumidor recurrente de palabras/piedras)
// ---------------------------------------------------------------------------

/** Necesidad de la semana: banda de palabras que pide el frente. */
export function warNeed(now = Date.now()) {
  const band = W.warPrep.needBandByWeek[weekOf(now) % W.warPrep.needBandByWeek.length];
  return { week: weekOf(now), band, bonusCap: W.warPrep.bonusCap };
}

/**
 * Dona palabras (de la banda pedida esta semana valen doble) o piedras a
 * los preparativos: ventaja temporal de daño/defensa hasta el cierre.
 */
export function donateWarPrep(world, society, profile, { rank, qty, gem } = {}, { market = null, now = Date.now() } = {}) {
  ensureWeek(world, society, { now });
  const clan = requireWarClan(society, profile);
  ensureEconomy(profile);
  if (clan.warPrep.week !== world.week) {
    clan.warPrep = { week: world.week, bonus: 0, donatedWords: 0, donatedGems: 0 };
  }
  let gained = 0;
  if (gem) {
    const n = Math.floor(Number(qty) || 0);
    if (!GEMS.includes(gem) || n <= 0 || (profile.gems[gem] || 0) < n) {
      throw new RpgError('piedras_insuficientes', 400, 'No tienes esas piedras para los preparativos.');
    }
    profile.gems[gem] -= n;
    clan.warPrep.donatedGems += n;
    gained = (n / W.warPrep.gemPerBonus) * 0.01;
    ledger(world, society, profile, { kind: 'preparativos_guerra', clanId: clan.id, gem, qty: -n }, now);
  } else {
    const r = Number(rank);
    const n = Math.floor(Number(qty) || 0);
    if (!r || n <= 0 || (profile.wordUnits[r] || 0) < n) {
      throw new RpgError('palabras_insuficientes', 400,
        'No tienes esas unidades de palabra. Prodúcelas estudiando o cómpralas en el mercado.');
    }
    profile.wordUnits[r] -= n;
    clan.warPrep.donatedWords += n;
    const band = Math.min(7, Math.floor((r - 1) / 100));
    const factor = band === warNeed(now).band ? 2 : 1;
    gained = ((n * factor) / W.warPrep.wordUnitsPerBonus) * 0.01;
    ledger(world, society, profile, { kind: 'preparativos_guerra', clanId: clan.id, rank: r, qty: -n, factor }, now);
  }
  clan.warPrep.bonus = Math.min(W.warPrep.bonusCap, (clan.warPrep.bonus || 0) + gained);
  const member = clan.members[profile.id];
  if (member) member.contributions.war = (member.contributions.war || 0) + 1;
  return { warPrep: { ...clan.warPrep }, need: warNeed(now) };
}

// ---------------------------------------------------------------------------
// Vistas públicas
// ---------------------------------------------------------------------------

export function territoryView(world, society, t, viewerClan = null, now = Date.now()) {
  accrueTerritory(world, society, t, now);
  const owner = t.ownerClanId ? society.clans[t.ownerClanId] : null;
  const cfg = W.territoryKinds[t.kind];
  return {
    id: t.id, x: t.x, y: t.y, kind: t.kind, name: t.name, icon: cfg.icon,
    kindName: cfg.name, rates: cfg.rates,
    ownerClanId: t.ownerClanId,
    ownerName: owner?.name || null,
    ownerTag: owner?.tag || null,
    ownerEmblem: owner?.emblem || null,
    capital: Boolean(t.capitalOf),
    hp: Math.max(0, Math.round(t.hp)), maxHp: t.maxHp,
    hpPct: Math.max(0, Math.round((t.hp / t.maxHp) * 100)),
    damageByClan: Object.entries(t.damageByClan)
      .map(([clanId, damage]) => ({
        clanId, damage, name: society.clans[clanId]?.name || clanId,
        tag: society.clans[clanId]?.tag || '',
      }))
      .sort((a, b) => b.damage - a.damage),
    stored: { ...t.stored },
    mine: Boolean(viewerClan && t.ownerClanId === viewerClan.id),
    frontier: viewerClan ? isFrontier(world, viewerClan, t) : false,
    ally: Boolean(viewerClan && t.ownerClanId && t.ownerClanId !== viewerClan.id
      && areAllies(world, viewerClan.id, t.ownerClanId)),
  };
}

/** Vista completa del mundo para un jugador: mapa, diplomacia, periódico. */
export function worldView(world, society, profile, profiles, { now = Date.now() } = {}) {
  ensureWeek(world, society, { now });
  ensureSociety(profile);
  const clan = clanOf(society, profile);
  if (clan && !clan.dissolved) {
    ensureWarClan(clan);
    ensureCapital(world, society, clan, { now });
  }
  // Capitales de todos los clanes vivos (mapa compartido real).
  for (const c of Object.values(society.clans)) {
    if (!c.dissolved) ensureCapital(world, society, c, { now });
  }
  const clanBrief = (c) => {
    ensureWarClan(c);
    return {
      id: c.id, name: c.name, tag: c.tag, emblem: c.emblem, level: c.level,
      honor: c.honor, whiteFlag: c.whiteFlagUntil > now,
      territories: Object.values(world.territories).filter((t) => t.ownerClanId === c.id).length,
      betrayals: c.betrayals.length,
      vassalOf: c.vassalOf ? society.clans[c.vassalOf]?.name || null : null,
      war: { wins: c.war.wins, losses: c.war.losses, surrenders: c.war.surrenders },
    };
  };
  return {
    week: world.week,
    weekEndsAt: (world.week + 1) * W.weekDays * 864e5,
    map: { cols: W.map.cols, rows: W.map.rows },
    territories: Object.values(world.territories)
      .map((t) => territoryView(world, society, t, clan, now)),
    myClan: clan && !clan.dissolved ? {
      ...clanBrief(clan),
      isLeader: clan.leaderId === profile.id,
      offensiveBlockUntil: clan.war.offensiveBlockUntil || 0,
      productionCutUntil: clan.war.productionCutUntil || 0,
      whiteFlagUntil: clan.whiteFlagUntil || 0,
      warPrep: { ...clan.warPrep, bonus: prepBonus(clan, now) },
      treasury: { gold: clan.treasury.gold, gems: { ...clan.treasury.gems } },
      betrayals: clan.betrayals.slice(-10).reverse(),
    } : null,
    clans: Object.values(society.clans).filter((c) => !c.dissolved).map(clanBrief)
      .sort((a, b) => b.territories - a.territories || b.honor - a.honor),
    treaties: Object.values(world.treaties).filter((tr) => tr.active).map((tr) => ({
      ...tr,
      aName: society.clans[tr.aClanId]?.name, bName: society.clans[tr.bClanId]?.name,
      mine: Boolean(clan && (tr.aClanId === clan.id || tr.bClanId === clan.id)),
    })),
    offers: Object.values(world.offers)
      .filter((o) => o.status === 'pendiente' && o.expiresAt > now
        && clan && (o.toClanId === clan.id || o.fromClanId === clan.id))
      .map((o) => ({
        ...o,
        fromName: society.clans[o.fromClanId]?.name,
        toName: society.clans[o.toClanId]?.name,
        territoryName: o.territoryId ? world.territories[o.territoryId]?.name : null,
        incoming: Boolean(clan && o.toClanId === clan.id),
      })),
    pendingLoot: world.pendingLoot
      .filter((l) => !l.claimed && l.expiresAt > now && clan && l.winnerClanId === clan.id)
      .map((l) => ({ ...l, fromName: society.clans[l.fromClanId]?.name })),
    chronicle: world.chronicle.slice(-30).reverse(),
    need: warNeed(now),
    lootPct: W.loot.pct,
  };
}
