// KELO RPG · sociedad: clanes, reliquias, realeza (Fase 5A · Partes 1+2+3)
// ============================================================================
// GUÍA RÁPIDA (60 segundos)
// ----------------------------------------------------------------------------
// La capa social del mundo KELO. Un clan es un grupo con capital protegida,
// líder, rangos militares, chat privado, tesoro, historial y CINCO
// RELIQUIAS (Espada/Casco/Armadura/Escudo/Botas) que todo el clan mejora
// con piedras preciosas farmeadas en expediciones de inglés: rubí=nivel,
// zafiro=calidad, esmeralda=atributos. El clan sube de nivel y construye
// edificios consumiendo palabras donadas (economía F4); los edificios piden
// mantenimiento o su beneficio se apaga sin destruir progreso.
//
// PODER DEL CLAN (Parte 3 §1) = maestría de inglés de TODOS sus miembros
// + poder de las cinco reliquias (+ bonus de edificios activos). Ni el oro
// ni las donaciones sustituyen el conocimiento.
//
// REALEZA (Parte 1 §10 + Parte 2 §8): donar oro da puntos directos; donar
// palabras da bonificación sobre la cotización de referencia
// anti-manipulación del mercado (F4). Títulos caballero→rey/reina con
// multiplicador dentro del techo Coliseo +40%. Temporadas con reinicio:
// la corona se defiende estudiando. Puntos intransferibles.
//
// GANCHOS 5B (mapa/guerra): capital protegida, honor, historial público
// (traiciones futuras), tesoro saqueable y territorios quedan en el modelo
// sin implementar guerra todavía. Ninguna derrota futura podrá borrar el
// progreso educativo: este motor nunca toca maestría/árbol del jugador.
//
// Estado: `society` en memoria en http.mjs (migración SQL en el PR; sin
// aplicarla, persistent:false declarado, igual que mercado F4).
//
// Ejemplo ejecutable:
//   const society = createSociety();
//   const clan = createClan(society, ana, { name: 'Lobos del Bronx', tag: 'LOBOS' });
//   joinClan(society, luis, { code: clan.inviteCode });
//   donateGems(society, luis, { gem: 'rubi', qty: 3 });
//   upgradeRelic(society, ana, { relic: 'espada', path: 'nivel' });
// ============================================================================

import { RPG_CONFIG as C } from './config.mjs';
import {
  RpgError, masteryExercise, recordMasteryAnswer, equipmentScore, wordBand,
} from './engine.mjs';
import { ensureEconomy, referencePrice } from './economy.mjs';

const S = C.society;
const norm = (s) => String(s || '').toLowerCase().normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '').trim();
const masteryPointsOf = (profile) => Object.values(profile?.mastery || {})
  .reduce((sum, m) => sum + (m.points || 0), 0);

// ---------------------------------------------------------------------------
// Estado del perfil (migración suave de perfiles de fases 1-4)
// ---------------------------------------------------------------------------

/** Garantiza los campos de sociedad en perfiles anteriores a la Fase 5A. */
export function ensureSociety(profile) {
  ensureEconomy(profile);
  profile.clanId ??= null;
  profile.gems ??= { rubi: 0, zafiro: 0, esmeralda: 0 };
  for (const g of S.gems.types) profile.gems[g] ??= 0;
  profile.contributions ??= { gems: 0, words: 0, gold: 0, expeditions: 0 };
  profile.expedition ??= null;
  profile.royalty ??= { season: 0, points: 0, lifetimePoints: 0, title: null, mult: 1 };
  profile.stats.expeditions ??= 0;
  profile.stats.expeditionsWon ??= 0;
  profile.stats.gemsDonated ??= 0;
  profile.stats.wordsDonated ??= 0;
  profile.stats.royaltyDonations ??= 0;
  return profile;
}

/** Estado social global (en memoria; migración SQL incluida en el PR). */
export function createSociety() {
  return {
    clans: {},        // id -> clan
    seq: 0,
    ledger: [],       // cada movimiento oro/palabras/piedras de sociedad
  };
}

function ledger(society, profile, market, entry, now) {
  const row = { at: now, profileId: profile.id, ...entry };
  profile.econLedger.push(row);
  if (profile.econLedger.length > 200) {
    profile.econLedger.splice(0, profile.econLedger.length - 200);
  }
  society.ledger.push(row);
  if (society.ledger.length > 2000) {
    society.ledger.splice(0, society.ledger.length - 2000);
  }
  if (market) {
    market.ledger.push(row);
    if (market.ledger.length > 2000) market.ledger.splice(0, market.ledger.length - 2000);
  }
  return row;
}

// ---------------------------------------------------------------------------
// Clanes: crear, invitar, unirse, salir, expulsar, chat, rangos
// ---------------------------------------------------------------------------

const newCode = (rng) => Array.from({ length: 6 },
  () => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.floor(rng() * 32)]).join('');

function history(clan, kind, text, now, extra = {}) {
  clan.history.push({ at: now, kind, text, public: true, ...extra });
  if (clan.history.length > S.clan.historyCap) {
    clan.history.splice(0, clan.history.length - S.clan.historyCap);
  }
}

function memberRecord(profile, now) {
  return {
    id: profile.id,
    name: profile.name,
    rank: 'recluta',
    manualRank: null,        // ascenso del líder (piso, no techo)
    joinedAt: now,
    masterySnapshot: +masteryPointsOf(profile).toFixed(2),
    contributions: { gems: 0, words: 0, gold: 0, expeditions: 0, war: 0 },
  };
}

/** Puntuación de aportación de un miembro (para rangos automáticos). */
export function contributionScore(contrib) {
  const w = S.contributionWeights;
  return Math.round(
    (contrib.gems || 0) * w.gems + (contrib.words || 0) * w.words
    + (contrib.gold || 0) * w.gold + (contrib.expeditions || 0) * w.expeditions + (contrib.war || 0) * (w.war || 0),
  );
}

/** Rango efectivo: el mayor entre el automático por aportación y el manual. */
export function effectiveRank(member) {
  const score = contributionScore(member.contributions);
  let auto = 0;
  S.rankThresholds.forEach((t, i) => { if (score >= t) auto = i; });
  const manual = member.manualRank ? S.ranks.indexOf(member.manualRank) : 0;
  return S.ranks[Math.max(auto, manual)];
}

export function clanOf(society, profile) {
  ensureSociety(profile);
  return profile.clanId ? society.clans[profile.clanId] || null : null;
}

function requireClan(society, profile) {
  const clan = clanOf(society, profile);
  if (!clan) {
    throw new RpgError('sin_clan', 400,
      'Todavía no tienes clan. Crea el tuyo o únete con un código de invitación.');
  }
  return clan;
}

export function maxMembers(clan) {
  return S.clan.baseMaxMembers + (clan.level - 1) * S.clan.maxMembersPerLevel;
}

/** Crea un clan: capital protegida, cinco reliquias a cero, código de invitación. */
export function createClan(society, profile, { name, tag, emblem } = {}, { rng = Math.random, now = Date.now() } = {}) {
  ensureSociety(profile);
  if (profile.clanId && society.clans[profile.clanId]) {
    throw new RpgError('ya_en_clan', 400, 'Ya perteneces a un clan. Sal de él antes de crear otro.');
  }
  const cleanName = String(name || '').trim().slice(0, S.clan.nameMax);
  const cleanTag = String(tag || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, S.clan.tagMax);
  if (cleanName.length < S.clan.nameMin) {
    throw new RpgError('nombre_invalido', 400, `El nombre del clan necesita al menos ${S.clan.nameMin} letras.`);
  }
  if (cleanTag.length < S.clan.tagMin) {
    throw new RpgError('tag_invalido', 400, `La etiqueta del clan necesita ${S.clan.tagMin}-${S.clan.tagMax} caracteres.`);
  }
  const taken = Object.values(society.clans).some(
    (c) => !c.dissolved && (norm(c.name) === norm(cleanName) || c.tag === cleanTag),
  );
  if (taken) throw new RpgError('clan_existe', 409, 'Ya existe un clan con ese nombre o etiqueta. Elige otro.');
  if (profile.gold < S.clan.createGoldCost) {
    throw new RpgError('oro_insuficiente', 400, `Crear un clan cuesta ${S.clan.createGoldCost} de oro.`);
  }
  profile.gold -= S.clan.createGoldCost;
  society.seq += 1;
  let inviteCode = newCode(rng);
  while (Object.values(society.clans).some((c) => c.inviteCode === inviteCode)) {
    inviteCode = newCode(rng);
  }
  const clan = {
    id: `clan_${society.seq}_${Math.floor(rng() * 1e9).toString(36)}`,
    name: cleanName,
    tag: cleanTag,
    emblem: S.clan.emblems.includes(emblem) ? emblem : '🦁',
    leaderId: profile.id,
    inviteCode,
    level: 1,
    dissolved: false,
    createdAt: now,
    members: { [profile.id]: memberRecord(profile, now) },
    chat: [],
    history: [],
    // Tesoro: lo donado y aún no consumido. En 5B será saqueable al 10%
    // de UN recurso; lo invertido en reliquias estará protegido.
    treasury: { gold: 0, gems: { rubi: 0, zafiro: 0, esmeralda: 0 }, words: {} },
    // Progreso hacia el siguiente nivel (donaciones de palabras consumidas).
    levelProgress: { units: 0, ranks: {}, hardUnits: 0 },
    relics: Object.fromEntries(Object.keys(S.relics).map(
      (r) => [r, { nivel: 0, calidad: 0, atributos: 0 }],
    )),
    buildings: {}, // id -> {level, activeUntil}
    // Ganchos 5B KELO World (modelo listo, guerra aún no):
    capital: { name: `Capital de ${cleanName}`, protected: true, territoryId: null },
    territories: [],
    honor: 0,
    whiteFlagUntil: 0,
    betrayals: [], // historial público de traiciones (5B)
    war: { wins: 0, losses: 0, surrenders: 0, lootTakenWeek: 0, lootWeek: null },
  };
  society.clans[clan.id] = clan;
  profile.clanId = clan.id;
  history(clan, 'fundacion', `${profile.name} fundó el clan ${cleanName} [${cleanTag}].`, now);
  return clan;
}

/** Unirse por código de invitación (o por id desde el directorio público). */
export function joinClan(society, profile, { code, clanId } = {}, { now = Date.now() } = {}) {
  ensureSociety(profile);
  if (profile.clanId && society.clans[profile.clanId]) {
    throw new RpgError('ya_en_clan', 400, 'Ya perteneces a un clan. Sal de él antes de unirte a otro.');
  }
  const clan = clanId
    ? society.clans[clanId]
    : Object.values(society.clans).find(
      (c) => c.inviteCode === String(code || '').trim().toUpperCase(),
    );
  if (!clan || clan.dissolved) {
    throw new RpgError('clan_no_encontrado', 404, 'Ese clan no existe o el código caducó. Pide uno nuevo.');
  }
  if (Object.keys(clan.members).length >= maxMembers(clan)) {
    throw new RpgError('clan_lleno', 400,
      `El clan está lleno (${maxMembers(clan)} miembros). Subir su nivel abre más plazas.`);
  }
  clan.members[profile.id] = memberRecord(profile, now);
  profile.clanId = clan.id;
  history(clan, 'ingreso', `${profile.name} se unió al clan.`, now);
  return clan;
}

/** Salir del clan. Si sale el líder, hereda el de mayor rango/antigüedad. */
export function leaveClan(society, profile, { now = Date.now() } = {}) {
  const clan = requireClan(society, profile);
  delete clan.members[profile.id];
  profile.clanId = null;
  history(clan, 'salida', `${profile.name} dejó el clan.`, now);
  const rest = Object.values(clan.members);
  if (!rest.length) {
    clan.dissolved = true;
    history(clan, 'disolucion', 'El clan se disolvió: no quedó nadie en la capital.', now);
    return { clan, dissolved: true };
  }
  if (clan.leaderId === profile.id) {
    rest.sort((a, b) => S.ranks.indexOf(effectiveRank(b)) - S.ranks.indexOf(effectiveRank(a))
      || a.joinedAt - b.joinedAt);
    clan.leaderId = rest[0].id;
    history(clan, 'liderazgo', `${rest[0].name} heredó el liderazgo del clan.`, now);
  }
  return { clan, dissolved: false };
}

/** Expulsar: líder o general/comandante sobre rangos menores. Nunca al líder. */
export function kickMember(society, profile, profiles, { memberId } = {}, { now = Date.now() } = {}) {
  const clan = requireClan(society, profile);
  const me = clan.members[profile.id];
  const target = clan.members[memberId];
  if (!target) throw new RpgError('miembro_no_encontrado', 404, 'Ese miembro no está en tu clan.');
  if (memberId === clan.leaderId) {
    throw new RpgError('no_expulsar_lider', 400, 'No se puede expulsar al líder del clan.');
  }
  const myRank = S.ranks.indexOf(effectiveRank(me));
  const targetRank = S.ranks.indexOf(effectiveRank(target));
  const isLeader = clan.leaderId === profile.id;
  if (!isLeader && !(myRank >= S.ranks.indexOf('general') && myRank > targetRank)) {
    throw new RpgError('sin_permiso', 403, 'Solo el líder (o un general sobre rangos menores) puede expulsar.');
  }
  delete clan.members[memberId];
  const targetProfile = profiles?.get?.(memberId);
  if (targetProfile) { ensureSociety(targetProfile); targetProfile.clanId = null; }
  history(clan, 'expulsion', `${target.name} fue expulsado del clan.`, now);
  return { clan, kicked: target.name };
}

/** Ascenso manual del líder (piso de rango; el automático puede superarlo). */
export function promoteMember(society, profile, { memberId, rank } = {}, { now = Date.now() } = {}) {
  const clan = requireClan(society, profile);
  if (clan.leaderId !== profile.id) {
    throw new RpgError('solo_lider', 403, 'Solo el líder puede ascender miembros a mano.');
  }
  const target = clan.members[memberId];
  if (!target) throw new RpgError('miembro_no_encontrado', 404, 'Ese miembro no está en tu clan.');
  if (!S.ranks.includes(rank)) throw new RpgError('rango_invalido', 400, 'Ese rango militar no existe.');
  target.manualRank = rank;
  history(clan, 'ascenso', `${target.name} ascendió a ${S.rankNames[rank]}.`, now);
  return { clan, member: target.name, rank };
}

/** Chat privado del clan (polling, como el resto del juego). */
export function postChat(society, profile, { text } = {}, { now = Date.now() } = {}) {
  const clan = requireClan(society, profile);
  const clean = String(text || '').trim().slice(0, S.clan.chatMaxLength);
  if (!clean) throw new RpgError('mensaje_vacio', 400, 'Escribe algo para tu clan.');
  const recent = clan.chat.filter((m) => m.profileId === profile.id && now - m.at < 60e3);
  if (recent.length >= S.clan.chatPerMinute) {
    throw new RpgError('chat_rapido', 429, 'Vas muy rápido en el chat. Respira y sigue.');
  }
  const msg = {
    id: `msg_${now.toString(36)}_${clan.chat.length}`,
    profileId: profile.id, name: profile.name, text: clean, at: now,
  };
  clan.chat.push(msg);
  if (clan.chat.length > S.clan.chatHistoryCap) {
    clan.chat.splice(0, clan.chat.length - S.clan.chatHistoryCap);
  }
  return msg;
}

// ---------------------------------------------------------------------------
// Poder del clan y reliquias
// ---------------------------------------------------------------------------

/** Poder de una reliquia: suma de sus tres caminos. */
export function relicPower(relic) {
  return Math.round(
    relic.nivel * S.relicPaths.nivel.powerPerStep
    + relic.calidad * S.relicPaths.calidad.powerPerStep
    + relic.atributos * S.relicPaths.atributos.powerPerStep,
  );
}

export function relicView(clan, relicId) {
  const meta = S.relics[relicId];
  const r = clan.relics[relicId];
  const paths = {};
  for (const [path, cfg] of Object.entries(S.relicPaths)) {
    paths[path] = {
      name: cfg.name, gem: cfg.gem, gemName: S.gems.names[cfg.gem],
      gemIcon: S.gems.icons[cfg.gem], value: r[path], max: cfg.max,
      nextCost: r[path] >= cfg.max ? null
        : Math.ceil(cfg.baseCost * (cfg.costGrowth ** r[path])),
    };
  }
  return {
    id: relicId, name: meta.name, icon: meta.icon,
    stat: meta.stat, statName: meta.statName,
    ...r,
    qualityName: S.relicQualityNames[Math.min(r.calidad, S.relicQualityNames.length - 1)],
    power: relicPower(r),
    paths,
  };
}

/** Bonus de edificios ACTIVOS (mantenimiento al día) sobre el poder. */
export function buildingsBonus(clan, { now = Date.now() } = {}) {
  let bonus = 0;
  for (const [id, b] of Object.entries(clan.buildings)) {
    if (b.activeUntil > now) bonus += (S.buildings[id]?.powerBonus || 0) * b.level;
  }
  return +bonus.toFixed(4);
}

/**
 * Poder del clan = maestría de inglés de todos sus miembros + reliquias,
 * amplificado por edificios activos. `profiles` = Map id->perfil cargado;
 * para miembros no cargados se usa su snapshot de maestría.
 */
export function clanPower(society, clan, profiles, { now = Date.now() } = {}) {
  let mastery = 0;
  for (const member of Object.values(clan.members)) {
    const p = profiles?.get?.(member.id);
    const points = p ? masteryPointsOf(p) : (member.masterySnapshot || 0);
    if (p) member.masterySnapshot = +points.toFixed(2);
    mastery += points;
  }
  const relics = Object.values(clan.relics).reduce((s, r) => s + relicPower(r), 0);
  const bonus = buildingsBonus(clan, { now });
  const total = Math.round((mastery + relics) * (1 + bonus));
  return {
    mastery: Math.round(mastery), relics, buildingsBonus: bonus, total,
    members: Object.keys(clan.members).length,
  };
}

/** Vista pública/directorio de un clan (sin chat ni código si no eres miembro). */
export function clanPublic(society, clan, profiles, { viewerId = null, now = Date.now() } = {}) {
  const isMember = Boolean(viewerId && clan.members[viewerId]);
  const power = clanPower(society, clan, profiles, { now });
  return {
    id: clan.id, name: clan.name, tag: clan.tag, emblem: clan.emblem,
    level: clan.level, dissolved: clan.dissolved,
    leaderId: clan.leaderId,
    membersCount: power.members, maxMembers: maxMembers(clan),
    power, honor: clan.honor,
    capital: clan.capital,
    inviteCode: isMember ? clan.inviteCode : null,
    createdAt: clan.createdAt,
  };
}

/** Vista completa para un miembro: tesoro, reliquias, edificios, chat… */
export function clanView(society, clan, profile, profiles, { now = Date.now() } = {}) {
  const req = clan.level >= S.clan.maxLevel ? null : S.clan.levelRequirement(clan.level);
  return {
    ...clanPublic(society, clan, profiles, { viewerId: profile.id, now }),
    isLeader: clan.leaderId === profile.id,
    myRank: effectiveRank(clan.members[profile.id]),
    treasury: {
      gold: clan.treasury.gold,
      gems: { ...clan.treasury.gems },
      wordUnits: Object.values(clan.treasury.words).reduce((a, n) => a + n, 0),
      words: { ...clan.treasury.words },
    },
    levelProgress: {
      ...clan.levelProgress,
      distinctWords: Object.keys(clan.levelProgress.ranks).length,
      requirement: req,
    },
    members: Object.values(clan.members)
      .map((m) => ({
        id: m.id, name: m.name, isLeader: m.id === clan.leaderId,
        rank: effectiveRank(m), rankName: S.rankNames[effectiveRank(m)],
        rankIcon: S.rankIcons[effectiveRank(m)],
        contributionScore: contributionScore(m.contributions),
        contributions: { ...m.contributions },
        mastery: Math.round(profiles?.get?.(m.id)
          ? masteryPointsOf(profiles.get(m.id)) : (m.masterySnapshot || 0)),
        joinedAt: m.joinedAt,
      }))
      .sort((a, b) => b.contributionScore - a.contributionScore),
    relics: Object.keys(S.relics).map((r) => relicView(clan, r)),
    buildings: Object.entries(S.buildings).map(([id, cfg]) => {
      const b = clan.buildings[id];
      return {
        id, name: cfg.name, icon: cfg.icon, desc: cfg.desc,
        clanLevelRequired: cfg.clanLevel,
        level: b?.level || 0,
        active: Boolean(b && b.activeUntil > now),
        activeUntil: b?.activeUntil || null,
        buildCostWords: Math.ceil(cfg.buildCostWords
          * (S.buildingUpgradeGrowth ** (b?.level || 0))),
        maintenanceWords: cfg.maintenanceWords * (b?.level || 1),
        maintenanceDays: cfg.maintenanceDays,
        powerBonus: cfg.powerBonus,
      };
    }),
    chat: clan.chat.slice(-50),
    history: clan.history.slice(-30).reverse(),
    myGems: { ...profile.gems },
    myContributions: { ...profile.contributions },
  };
}

/** Directorio público de clanes (para reclutar/descubrir). */
export function clanDirectory(society, profiles, { now = Date.now(), limit = 30 } = {}) {
  return Object.values(society.clans)
    .filter((c) => !c.dissolved)
    .map((c) => clanPublic(society, c, profiles, { now }))
    .sort((a, b) => b.power.total - a.power.total)
    .slice(0, limit);
}

// ---------------------------------------------------------------------------
// Donaciones y desarrollo: piedras, oro y palabras (ledger económico F4)
// ---------------------------------------------------------------------------

function addContribution(clan, profile, kind, qty) {
  const member = clan.members[profile.id];
  if (member) member.contributions[kind] = (member.contributions[kind] || 0) + qty;
  profile.contributions[kind] = (profile.contributions[kind] || 0) + qty;
}

/** Donar piedras preciosas personales al tesoro del clan. */
export function donateGems(society, profile, { gem, qty } = {}, { market = null, now = Date.now() } = {}) {
  ensureSociety(profile);
  const clan = requireClan(society, profile);
  const n = Math.floor(Number(qty) || 0);
  if (!S.gems.types.includes(gem) || n <= 0) {
    throw new RpgError('donacion_invalida', 400, 'Elige una piedra válida y una cantidad mayor que cero.');
  }
  if ((profile.gems[gem] || 0) < n) {
    throw new RpgError('sin_piedras', 400,
      `No tienes ${n} ${S.gems.names[gem]}. Farmea en expediciones respondiendo inglés.`);
  }
  profile.gems[gem] -= n;
  clan.treasury.gems[gem] += n;
  profile.stats.gemsDonated += n;
  addContribution(clan, profile, 'gems', n);
  ledger(society, profile, market,
    { kind: 'clan_donacion_piedra', clanId: clan.id, gem, qty: n }, now);
  return { clan, gem, qty: n, treasuryGems: { ...clan.treasury.gems } };
}

/** Donar oro al tesoro del clan (sale del bolsillo, entra al tesoro). */
export function donateGoldToClan(society, profile, { amount } = {}, { market = null, now = Date.now() } = {}) {
  ensureSociety(profile);
  const clan = requireClan(society, profile);
  const gold = Math.floor(Number(amount) || 0);
  if (gold <= 0) throw new RpgError('donacion_invalida', 400, 'Dona una cantidad de oro mayor que cero.');
  if (profile.gold < gold) throw new RpgError('oro_insuficiente', 400, 'No tienes tanto oro.');
  profile.gold -= gold;
  clan.treasury.gold += gold;
  addContribution(clan, profile, 'gold', gold);
  ledger(society, profile, market,
    { kind: 'clan_donacion_oro', clanId: clan.id, qty: gold }, now);
  return { clan, donated: gold, treasuryGold: clan.treasury.gold };
}

/**
 * Donar unidades de palabra al clan: se CONSUMEN (sumidero económico F4) y
 * alimentan el desarrollo (nivel del clan) + tesoro de palabras para
 * edificios. Si el progreso cumple el requisito, el clan sube de nivel.
 */
export function donateWordsToClan(society, profile, { rank, qty } = {}, { market = null, now = Date.now() } = {}) {
  ensureSociety(profile);
  const clan = requireClan(society, profile);
  const r = Number(rank);
  const n = Math.floor(Number(qty) || 0);
  if (!Number.isInteger(r) || r < 1 || r > 721 || n <= 0) {
    throw new RpgError('donacion_invalida', 400, 'Elige una de las 721 palabras y una cantidad mayor que cero.');
  }
  if ((profile.wordUnits[r] || 0) < n) {
    throw new RpgError('sin_unidades', 400,
      'No tienes tantas unidades de esa palabra. Prodúcelas estudiando o cómpralas en el mercado.');
  }
  profile.wordUnits[r] -= n;
  clan.treasury.words[r] = (clan.treasury.words[r] || 0) + n;
  clan.levelProgress.units += n;
  clan.levelProgress.ranks[r] = (clan.levelProgress.ranks[r] || 0) + n;
  if (r > S.clan.hardRankFrom) clan.levelProgress.hardUnits += n;
  profile.stats.wordsDonated += n;
  addContribution(clan, profile, 'words', n);
  if (market) {
    market.stats.consumed += n;
    market.hooks.clanConsumption.push(
      { at: now, clanId: clan.id, profileId: profile.id, rank: r, qty: n },
    );
  }
  ledger(society, profile, market,
    { kind: 'clan_donacion_palabra', clanId: clan.id, rank: r, qty: n }, now);

  let leveledUp = false;
  while (clan.level < S.clan.maxLevel) {
    const req = S.clan.levelRequirement(clan.level);
    const distinct = Object.keys(clan.levelProgress.ranks).length;
    if (clan.levelProgress.units < req.units || distinct < req.distinctWords
      || clan.levelProgress.hardUnits < req.hardUnits) break;
    clan.level += 1;
    clan.levelProgress = { units: 0, ranks: {}, hardUnits: 0 };
    leveledUp = true;
    history(clan, 'nivel', `¡El clan subió al nivel ${clan.level}! Más plazas y edificios nuevos.`, now);
  }
  return { clan, rank: r, qty: n, leveledUp, clanLevel: clan.level };
}

// ---------------------------------------------------------------------------
// Reliquias: mejorar un camino con piedras del tesoro
// ---------------------------------------------------------------------------

/** Mejora un camino de una reliquia gastando piedras del tesoro del clan. */
export function upgradeRelic(society, profile, { relic, path } = {}, { market = null, now = Date.now() } = {}) {
  ensureSociety(profile);
  const clan = requireClan(society, profile);
  if (!S.relics[relic] || !S.relicPaths[path]) {
    throw new RpgError('reliquia_invalida', 400, 'Esa reliquia o camino de mejora no existe.');
  }
  const cfg = S.relicPaths[path];
  const current = clan.relics[relic][path];
  if (current >= cfg.max) {
    throw new RpgError('reliquia_maxima', 400,
      `La ${S.relics[relic].name} ya está al máximo en ${cfg.name}. Esfuerzo colectivo legendario.`);
  }
  const cost = Math.ceil(cfg.baseCost * (cfg.costGrowth ** current));
  if ((clan.treasury.gems[cfg.gem] || 0) < cost) {
    throw new RpgError('sin_piedras_tesoro', 400,
      `Faltan ${S.gems.names[cfg.gem]} en el tesoro: cuesta ${cost} y hay ${clan.treasury.gems[cfg.gem] || 0}. Expediciones y a donar.`);
  }
  clan.treasury.gems[cfg.gem] -= cost;
  clan.relics[relic][path] = current + 1;
  ledger(society, profile, market, {
    kind: 'reliquia_mejora', clanId: clan.id, relic, path, gem: cfg.gem, qty: -cost,
  }, now);
  history(clan, 'reliquia',
    `${profile.name} mejoró la ${S.relics[relic].name} (${cfg.name} ${current + 1}).`, now);
  return { clan, relic: relicView(clan, relic), cost, gem: cfg.gem };
}

// ---------------------------------------------------------------------------
// Edificios: construir/mejorar y mantener con palabras del tesoro
// ---------------------------------------------------------------------------

function spendTreasuryWords(clan, units) {
  // Consume unidades del tesoro empezando por las palabras más comunes.
  let left = units;
  for (const rank of Object.keys(clan.treasury.words).map(Number).sort((a, b) => a - b)) {
    if (left <= 0) break;
    const take = Math.min(left, clan.treasury.words[rank]);
    clan.treasury.words[rank] -= take;
    if (!clan.treasury.words[rank]) delete clan.treasury.words[rank];
    left -= take;
  }
  return left === 0;
}

const treasuryWordUnits = (clan) => Object.values(clan.treasury.words)
  .reduce((a, n) => a + n, 0);

/** Construye o mejora un edificio consumiendo palabras del tesoro. */
export function buildBuilding(society, profile, { buildingId } = {}, { market = null, now = Date.now() } = {}) {
  ensureSociety(profile);
  const clan = requireClan(society, profile);
  const cfg = S.buildings[buildingId];
  if (!cfg) throw new RpgError('edificio_invalido', 400, 'Ese edificio no existe.');
  if (clan.level < cfg.clanLevel) {
    throw new RpgError('nivel_clan_insuficiente', 400,
      `${cfg.name} exige clan nivel ${cfg.clanLevel} y el tuyo es ${clan.level}. Donen palabras para subir.`);
  }
  const current = clan.buildings[buildingId]?.level || 0;
  if (current >= S.maxBuildingLevel) {
    throw new RpgError('edificio_maximo', 400, `${cfg.name} ya está al nivel máximo.`);
  }
  const cost = Math.ceil(cfg.buildCostWords * (S.buildingUpgradeGrowth ** current));
  if (treasuryWordUnits(clan) < cost) {
    throw new RpgError('sin_palabras_tesoro', 400,
      `Faltan palabras en el tesoro: cuesta ${cost} unidades y hay ${treasuryWordUnits(clan)}. Donen palabras producidas estudiando.`);
  }
  spendTreasuryWords(clan, cost);
  const activeUntil = now + cfg.maintenanceDays * 864e5;
  clan.buildings[buildingId] = { level: current + 1, activeUntil };
  if (market) market.stats.consumed += cost;
  ledger(society, profile, market, {
    kind: 'edificio_construccion', clanId: clan.id, buildingId, qty: -cost,
  }, now);
  history(clan, 'edificio',
    `${profile.name} ${current ? 'mejoró' : 'construyó'} ${cfg.name} (nivel ${current + 1}).`, now);
  return { clan, buildingId, level: current + 1, cost, activeUntil };
}

/** Mantenimiento: palabras del tesoro reactivan/extienden el beneficio. */
export function maintainBuilding(society, profile, { buildingId } = {}, { market = null, now = Date.now() } = {}) {
  ensureSociety(profile);
  const clan = requireClan(society, profile);
  const cfg = S.buildings[buildingId];
  const b = clan.buildings[buildingId];
  if (!cfg || !b) throw new RpgError('edificio_no_construido', 400, 'Ese edificio aún no está construido.');
  const cost = cfg.maintenanceWords * b.level;
  if (treasuryWordUnits(clan) < cost) {
    throw new RpgError('sin_palabras_tesoro', 400,
      `El mantenimiento cuesta ${cost} unidades y el tesoro tiene ${treasuryWordUnits(clan)}. Sin mantenimiento el beneficio se apaga, pero no se pierde lo construido.`);
  }
  spendTreasuryWords(clan, cost);
  b.activeUntil = Math.max(b.activeUntil, now) + cfg.maintenanceDays * 864e5;
  if (market) market.stats.consumed += cost;
  ledger(society, profile, market, {
    kind: 'edificio_mantenimiento', clanId: clan.id, buildingId, qty: -cost,
  }, now);
  return { clan, buildingId, cost, activeUntil: b.activeUntil };
}

// ---------------------------------------------------------------------------
// Expediciones: farmear piedras preciosas respondiendo inglés
// ---------------------------------------------------------------------------

/**
 * Inicia una expedición por la piedra elegida: ejercicio de una palabra
 * acorde al nivel (bandas bajas para principiantes: contribuyen desde el
 * día uno). La respuesta correcta jamás viaja al cliente.
 */
export function startExpedition(society, words, profile, { gem } = {}, { rng = Math.random, now = Date.now() } = {}) {
  ensureSociety(profile);
  if (!S.gems.types.includes(gem)) {
    throw new RpgError('piedra_invalida', 400, 'Elige rubí, zafiro o esmeralda.');
  }
  const today = new Date(now).toISOString().slice(0, 10);
  profile.expeditionDaily ??= {};
  if ((profile.expeditionDaily[today] || 0) >= S.expedition.maxPerDay) {
    throw new RpgError('expediciones_agotadas', 429,
      'Ya hiciste tus expediciones de hoy. Mañana las minas vuelven a abrir.');
  }
  const started = Object.keys(profile.mastery || {}).length;
  const band = Math.min(words.length, 150 + started * 5);
  const word = words[Math.floor(rng() * band)];
  const exercise = masteryExercise(words, profile, word.rank, { rng });
  const id = `exp_${now.toString(36)}_${Math.floor(rng() * 1e9).toString(36)}`;
  profile.expedition = {
    id, gem, rank: word.rank, exercise, expiresAt: now + S.expedition.ttlMs,
  };
  profile.stats.expeditions += 1;
  const { answer: _secreta, ...pub } = exercise;
  return {
    expedition: {
      id, gem, gemName: S.gems.names[gem], gemIcon: S.gems.icons[gem],
      exercise: pub,
      todayLeft: S.expedition.maxPerDay - (profile.expeditionDaily[today] || 0),
    },
  };
}

/**
 * Responde la expedición: acertar da piedras (más si la palabra es de banda
 * difícil o la Academia del clan está activa) y también suma maestría y
 * producción de la palabra (lo cablea http.mjs). Fallar re-enseña.
 */
export function answerExpedition(society, profile, { id, answer } = {}, { market = null, now = Date.now() } = {}) {
  ensureSociety(profile);
  const pending = profile.expedition;
  if (!pending || pending.id !== id || pending.expiresAt < now) {
    profile.expedition = null;
    throw new RpgError('expedicion_expirada', 410, 'Esa expedición ya terminó. Sal a otra.');
  }
  profile.expedition = null;
  const today = new Date(now).toISOString().slice(0, 10);
  profile.expeditionDaily ??= {};
  profile.expeditionDaily[today] = (profile.expeditionDaily[today] || 0) + 1;
  for (const k of Object.keys(profile.expeditionDaily)) {
    if (k < new Date(now - 864e5).toISOString().slice(0, 10)) delete profile.expeditionDaily[k];
  }
  const result = recordMasteryAnswer(profile, pending.exercise, answer, { now });
  let gemsWon = 0;
  if (result.correct) {
    const [lo, hi] = S.expedition.gemsOnCorrect;
    gemsWon = lo + Math.min(hi - lo, Math.floor(wordBand(pending.rank) / 2));
    if (wordBand(pending.rank) >= S.expedition.hardBandBonusFrom) gemsWon += 1;
    const clan = clanOf(society, profile);
    if (clan?.buildings?.academia?.activeUntil > now) gemsWon += 1;
    profile.gems[pending.gem] += gemsWon;
    profile.stats.expeditionsWon += 1;
    if (clan) addContribution(clan, profile, 'expeditions', 1);
    else profile.contributions.expeditions += 1;
    ledger(society, profile, market, {
      kind: 'expedicion', gem: pending.gem, qty: gemsWon, rank: pending.rank,
    }, now);
  }
  return {
    correct: result.correct,
    answer: result.answer,
    reteach: result.reteach,
    points: result.points,
    progress: result.progress,
    gem: pending.gem,
    gemsWon,
    gems: { ...profile.gems },
    rank: pending.rank,
  };
}

// ---------------------------------------------------------------------------
// Realeza por temporadas
// ---------------------------------------------------------------------------

export const seasonOf = (now = Date.now()) => Math.floor(now / (C.royalty.seasonDays * 864e5));

export function royaltyTitle(points) {
  let title = null;
  for (const t of C.royalty.titles) if (points >= t.minPoints) title = t;
  return title;
}

/** Aplica el reinicio de temporada si cambió (la corona se defiende). */
export function ensureRoyalty(profile, { now = Date.now() } = {}) {
  ensureSociety(profile);
  const season = seasonOf(now);
  if (profile.royalty.season !== season) {
    profile.royalty.season = season;
    profile.royalty.points = 0;
    profile.royalty.title = null;
    profile.royalty.mult = 1;
  }
  return profile.royalty;
}

function awardRoyaltyPoints(profile, points, now) {
  const r = ensureRoyalty(profile, { now });
  const before = r.title;
  r.points = Math.round(r.points + points);
  r.lifetimePoints = Math.round((r.lifetimePoints || 0) + points);
  const title = royaltyTitle(r.points);
  r.title = title?.id || null;
  r.mult = title?.mult || 1;
  profile.stats.royaltyDonations += 1;
  return {
    points: r.points, awarded: Math.round(points),
    title: title ? { ...title } : null,
    mult: r.mult,
    titleUp: Boolean(title && title.id !== before),
    season: r.season,
    seasonEndsAt: (r.season + 1) * C.royalty.seasonDays * 864e5,
  };
}

/** Donar oro a la corona: puntos directos, oro fuera de la economía. */
export function donateRoyaltyGold(society, profile, { amount } = {}, { market = null, now = Date.now() } = {}) {
  ensureSociety(profile);
  const gold = Math.floor(Number(amount) || 0);
  if (gold <= 0) throw new RpgError('donacion_invalida', 400, 'Dona una cantidad de oro mayor que cero.');
  if (profile.gold < gold) throw new RpgError('oro_insuficiente', 400, 'No tienes tanto oro.');
  profile.gold -= gold;
  profile.crownGold = (profile.crownGold || 0) + gold;
  const out = awardRoyaltyPoints(profile, gold, now);
  if (market) {
    market.hooks.royaltyDonations.push(
      { at: now, profileId: profile.id, kind: 'oro', qty: gold, points: out.awarded },
    );
  }
  ledger(society, profile, market,
    { kind: 'realeza_oro', qty: gold, points: out.awarded }, now);
  return { ...out, donatedGold: gold, gold: profile.gold };
}

/**
 * Donar palabras a la corona: bonificación sobre la cotización de
 * referencia anti-manipulación (×2 configurable). Sin referencia
 * suficiente se usa una base pequeña por banda: nunca puntos sobre humo.
 * Las unidades se consumen; los puntos no se transfieren ni se recuperan.
 */
export function donateRoyaltyWords(society, profile, { rank, qty } = {}, { market = null, now = Date.now() } = {}) {
  ensureSociety(profile);
  const r = Number(rank);
  const n = Math.floor(Number(qty) || 0);
  if (!Number.isInteger(r) || r < 1 || r > 721 || n <= 0) {
    throw new RpgError('donacion_invalida', 400, 'Elige una de las 721 palabras y una cantidad mayor que cero.');
  }
  if ((profile.wordUnits[r] || 0) < n) {
    throw new RpgError('sin_unidades', 400,
      'No tienes tantas unidades de esa palabra. Prodúcelas estudiando o cómpralas en el mercado: a la corona le encanta que compres a otros estudiantes.');
  }
  const ref = market ? referencePrice(market, r, { now }) : null;
  const band = Math.min(wordBand(r), C.royalty.fallbackWordPointsByBand.length - 1);
  const perUnit = ref
    ? ref * C.royalty.wordBonus
    : C.royalty.fallbackWordPointsByBand[band];
  profile.wordUnits[r] -= n;
  const out = awardRoyaltyPoints(profile, perUnit * n, now);
  if (market) {
    market.stats.consumed += n;
    market.hooks.royaltyDonations.push({
      at: now, profileId: profile.id, kind: 'palabra', rank: r, qty: n,
      referencePrice: ref, points: out.awarded,
    });
  }
  ledger(society, profile, market, {
    kind: 'realeza_palabra', rank: r, qty: n, referencePrice: ref, points: out.awarded,
  }, now);
  return {
    ...out, rank: r, qty: n, referencePrice: ref,
    pointsPerUnit: Math.round(perUnit), usedFallback: !ref,
  };
}

export function royaltyView(profile, { now = Date.now() } = {}) {
  const r = ensureRoyalty(profile, { now });
  const title = royaltyTitle(r.points);
  const next = C.royalty.titles.find((t) => t.minPoints > r.points) || null;
  return {
    season: r.season,
    seasonEndsAt: (r.season + 1) * C.royalty.seasonDays * 864e5,
    points: r.points,
    lifetimePoints: r.lifetimePoints || 0,
    crownGold: profile.crownGold || 0,
    title: title ? { ...title } : null,
    mult: r.mult,
    nextTitle: next ? { ...next, pointsLeft: next.minPoints - r.points } : null,
    titles: C.royalty.titles,
    wordBonus: C.royalty.wordBonus,
  };
}

// ---------------------------------------------------------------------------
// Clasificaciones independientes (Parte 1 §11)
// ---------------------------------------------------------------------------

/**
 * Seis tablas, seis formas de ser el mejor. PvP normal lee stats si el
 * motor PvP las registra (pvpNormalWon); Coliseo usa coliseoWon de F1.
 */
export function rankings(society, profiles, viewerId, { now = Date.now(), limit = 50 } = {}) {
  const list = [...profiles.values()];
  const table = (rows) => {
    const sorted = rows.sort((a, b) => b.value - a.value).slice(0, limit);
    sorted.forEach((row, i) => { row.position = i + 1; });
    return sorted;
  };
  const mine = (rows) => {
    const sorted = [...rows].sort((a, b) => b.value - a.value);
    const idx = sorted.findIndex((r) => r.id === viewerId);
    return idx >= 0 ? { position: idx + 1, value: sorted[idx].value } : null;
  };
  const defs = {
    pvpNormal: {
      name: 'PvP normal', icon: '🥊', unit: 'victorias en igualdad',
      rows: list.map((p) => ({ id: p.id, name: p.name, value: p.stats.pvpNormalWon || 0 })),
    },
    coliseo: {
      name: 'Coliseo', icon: '🏟️', unit: 'victorias con equipo',
      rows: list.map((p) => ({ id: p.id, name: p.name, value: p.stats.coliseoWon || 0 })),
    },
    maestria: {
      name: 'Maestría', icon: '📚', unit: 'puntos de maestría',
      rows: list.map((p) => ({
        id: p.id, name: p.name, value: Math.round(masteryPointsOf(p)),
      })),
    },
    equipamiento: {
      name: 'Poder de equipamiento', icon: '⭐', unit: 'Equipment Score',
      rows: list.map((p) => ({ id: p.id, name: p.name, value: equipmentScore(p).score })),
    },
    realeza: {
      name: 'Realeza', icon: '👑', unit: 'puntos de nobleza (temporada)',
      rows: list.map((p) => {
        ensureRoyalty(p, { now });
        return {
          id: p.id, name: p.name, value: p.royalty.points,
          title: royaltyTitle(p.royalty.points)?.name || null,
        };
      }),
    },
    clanes: {
      name: 'Clanes', icon: '🏰', unit: 'poder del clan',
      rows: Object.values(society.clans)
        .filter((c) => !c.dissolved)
        .map((c) => ({
          id: c.id, name: `${c.emblem} ${c.name} [${c.tag}]`,
          value: clanPower(society, c, profiles, { now }).total,
        })),
    },
  };
  const out = {};
  for (const [key, def] of Object.entries(defs)) {
    out[key] = {
      name: def.name, icon: def.icon, unit: def.unit,
      top: table(def.rows.map((r) => ({ ...r }))),
      me: key === 'clanes'
        ? mine(def.rows.map((r) => ({
          ...r,
          id: profiles.get(viewerId)?.clanId === r.id ? viewerId : r.id,
        })))
        : mine(def.rows),
    };
  }
  return out;
}
