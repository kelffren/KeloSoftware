// KELO RPG Fase 5A · tests de sociedad (clanes, reliquias, realeza)
// Poder = maestría + reliquias, chat/rangos, expediciones, donaciones con
// ledger, edificios con mantenimiento, realeza por temporadas y rankings.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createProfile, coliseoMods } from '../src/rpg/engine.mjs';
import { createMarket, placeOrder } from '../src/rpg/economy.mjs';
import {
  createSociety, ensureSociety, createClan, joinClan, leaveClan, kickMember,
  promoteMember, postChat, clanPower, clanView, donateGems, donateWordsToClan,
  upgradeRelic, buildBuilding, maintainBuilding, startExpedition,
  answerExpedition, donateRoyaltyGold, donateRoyaltyWords, royaltyView,
  rankings, effectiveRank,
} from '../src/rpg/society.mjs';
import { mountRpg } from '../src/rpg/http.mjs';
import WORDS from '../src/rpg/words.json' with { type: 'json' };

const mk = (id, gold = 500) => {
  const p = createProfile({ id, name: id, rng: () => 0.5 });
  ensureSociety(p);
  p.gold = gold;
  return p;
};
const profilesOf = (...ps) => new Map(ps.map((p) => [p.id, p]));

test('clan: crear, unirse por código, poder = maestría + reliquias', () => {
  const society = createSociety();
  const ana = mk('ana');
  const luis = mk('luis');
  ana.mastery[1] = { points: 120, step: 0, streak: 0, contexts: {}, today: { day: '', contexts: {} }, correct: 0, attempts: 0 };
  luis.mastery[2] = { points: 80, step: 0, streak: 0, contexts: {}, today: { day: '', contexts: {} }, correct: 0, attempts: 0 };
  const clan = createClan(society, ana, { name: 'Lobos del Bronx', tag: 'lobos', emblem: '🐺' });
  assert.equal(clan.tag, 'LOBOS');
  assert.equal(clan.capital.protected, true, 'capital protegida (gancho 5B)');
  assert.ok(clan.inviteCode.length === 6);
  joinClan(society, luis, { code: clan.inviteCode });
  assert.equal(luis.clanId, clan.id);
  const power = clanPower(society, clan, profilesOf(ana, luis));
  assert.equal(power.mastery, 200, 'maestría de TODOS los miembros');
  assert.equal(power.relics, 0);
  assert.equal(power.total, 200);
  // Nombre/etiqueta duplicados y doble clan: rechazados.
  const otro = mk('otro');
  assert.throws(() => createClan(society, otro, { name: 'lobos del bronx', tag: 'OTRO' }), /Ya existe/);
  assert.throws(() => joinClan(society, luis, { code: clan.inviteCode }), /Ya perteneces/);
});

test('chat privado, rangos por aportación, ascenso manual, expulsión y salida con herencia', () => {
  const society = createSociety();
  const ana = mk('ana'); const luis = mk('luis'); const rosa = mk('rosa');
  const clan = createClan(society, ana, { name: 'Fénix', tag: 'FENIX' });
  joinClan(society, luis, { code: clan.inviteCode });
  joinClan(society, rosa, { code: clan.inviteCode });
  const msg = postChat(society, luis, { text: '¡A farmear esmeraldas hoy!' });
  assert.equal(msg.name, 'luis');
  assert.throws(() => postChat(society, mk('fuera'), { text: 'hola' }), /Todavía no tienes clan/);
  // Aportación sube rango automáticamente (25 = soldado).
  luis.gems.rubi = 30;
  donateGems(society, luis, { gem: 'rubi', qty: 30 });
  assert.equal(effectiveRank(clan.members.luis), 'soldado');
  // Ascenso manual solo del líder.
  assert.throws(() => promoteMember(society, luis, { memberId: 'rosa', rank: 'capitan' }), /Solo el líder/);
  promoteMember(society, ana, { memberId: 'rosa', rank: 'capitan' });
  assert.equal(effectiveRank(clan.members.rosa), 'capitan');
  // Expulsar: no al líder; sí a un miembro menor.
  assert.throws(() => kickMember(society, rosa, profilesOf(ana, luis, rosa), { memberId: 'ana' }), /líder/);
  kickMember(society, ana, profilesOf(ana, luis, rosa), { memberId: 'rosa' });
  assert.equal(rosa.clanId, null);
  // Si sale la líder, hereda el siguiente.
  leaveClan(society, ana);
  assert.equal(clan.leaderId, 'luis');
  assert.equal(ana.clanId, null);
});

test('expediciones: elegir piedra, acertar da piedras y maestría; fallar re-enseña', () => {
  const society = createSociety();
  const ana = mk('ana');
  const clan = createClan(society, ana, { name: 'Imperio', tag: 'IMP' });
  const { expedition } = startExpedition(society, WORDS, ana, { gem: 'esmeralda' }, { rng: () => 0 });
  assert.equal(expedition.gem, 'esmeralda');
  assert.equal(expedition.exercise.answer, undefined, 'la respuesta no viaja al cliente');
  const word = WORDS.find((w) => w.rank === expedition.exercise.rank);
  const out = answerExpedition(society, ana, { id: expedition.id, answer: word.meaning });
  assert.equal(out.correct, true);
  assert.ok(out.gemsWon >= 1);
  assert.equal(ana.gems.esmeralda, out.gemsWon);
  assert.equal(clan.members.ana.contributions.expeditions, 1, 'aportación registrada');
  // Fallo: sin piedras, con re-enseñanza.
  const second = startExpedition(society, WORDS, ana, { gem: 'rubi' }, { rng: () => 0.01 });
  const fail = answerExpedition(society, ana, { id: second.expedition.id, answer: 'no-es' });
  assert.equal(fail.correct, false);
  assert.equal(fail.gemsWon, 0);
  assert.ok(fail.reteach.word);
});

test('reliquias: tres caminos con su piedra, costes progresivos, tesoro manda', () => {
  const society = createSociety();
  const ana = mk('ana');
  const clan = createClan(society, ana, { name: 'Dragones', tag: 'DRG' });
  assert.throws(() => upgradeRelic(society, ana, { relic: 'espada', path: 'nivel' }), /tesoro/);
  ana.gems = { rubi: 100, zafiro: 100, esmeralda: 100 };
  donateGems(society, ana, { gem: 'rubi', qty: 100 });
  donateGems(society, ana, { gem: 'zafiro', qty: 100 });
  donateGems(society, ana, { gem: 'esmeralda', qty: 100 });
  const up1 = upgradeRelic(society, ana, { relic: 'espada', path: 'nivel' });
  assert.equal(up1.relic.nivel, 1);
  assert.equal(up1.cost, 3, 'primer nivel accesible');
  const up2 = upgradeRelic(society, ana, { relic: 'espada', path: 'nivel' });
  assert.ok(up2.cost > up1.cost, 'coste progresivo');
  const q = upgradeRelic(society, ana, { relic: 'escudo', path: 'calidad' });
  assert.equal(q.relic.qualityName, 'Poco común');
  assert.equal(q.gem, 'zafiro', 'zafiro = calidad');
  const a = upgradeRelic(society, ana, { relic: 'botas', path: 'atributos' });
  assert.equal(a.gem, 'esmeralda', 'esmeralda = atributos');
  const power = clanPower(society, clan, profilesOf(ana));
  assert.ok(power.relics > 0 && power.total >= power.relics);
});

test('desarrollo: donar palabras consume, sube nivel del clan y alimenta edificios', () => {
  const society = createSociety();
  const market = createMarket();
  const ana = mk('ana');
  const clan = createClan(society, ana, { name: 'Academia FC', tag: 'AFC' });
  // Nivel 1→2 pide 20 unidades, 4 palabras distintas, 4 duras (rank>300).
  ana.wordUnits = { 1: 8, 2: 4, 3: 4, 400: 6 };
  let out = donateWordsToClan(society, ana, { rank: 1, qty: 8 }, { market });
  assert.equal(out.leveledUp, false);
  donateWordsToClan(society, ana, { rank: 2, qty: 4 }, { market });
  donateWordsToClan(society, ana, { rank: 3, qty: 4 }, { market });
  out = donateWordsToClan(society, ana, { rank: 400, qty: 6 }, { market });
  assert.equal(out.leveledUp, true);
  assert.equal(clan.level, 2);
  assert.equal(ana.wordUnits[1], 0, 'unidades consumidas del jugador');
  assert.equal(market.stats.consumed, 22, 'consumo registrado en economía F4');
  assert.equal(market.hooks.clanConsumption.length, 4);
  assert.ok(ana.econLedger.some((r) => r.kind === 'clan_donacion_palabra'), 'ledger');
  // Edificio nivel 1 (academia, 30 palabras): faltan en tesoro (22).
  assert.throws(() => buildBuilding(society, ana, { buildingId: 'academia' }, { market }), /tesoro/);
  ana.wordUnits[5] = 20;
  donateWordsToClan(society, ana, { rank: 5, qty: 20 }, { market });
  const built = buildBuilding(society, ana, { buildingId: 'academia' }, { market });
  assert.equal(built.level, 1);
  const view = clanView(society, clan, ana, profilesOf(ana));
  assert.equal(view.buildings.find((b) => b.id === 'academia').active, true);
  // Mantenimiento extiende; sin palabras, error claro y progreso intacto.
  ana.wordUnits[6] = 8;
  donateWordsToClan(society, ana, { rank: 6, qty: 8 }, { market });
  const maint = maintainBuilding(society, ana, { buildingId: 'academia' }, { market });
  assert.ok(maint.activeUntil > built.activeUntil);
});

test('realeza: oro directo, palabras con bonificación sobre referencia, temporada reinicia', () => {
  const society = createSociety();
  const market = createMarket();
  const ana = mk('ana', 1000);
  const now = Date.UTC(2026, 11, 11);
  let out = donateRoyaltyGold(society, ana, { amount: 120 }, { market, now });
  assert.equal(out.awarded, 120);
  assert.equal(out.title.id, 'caballero');
  assert.equal(ana.gold, 880, 'oro fuera de la economía');
  // Palabras sin referencia: base por banda (rank 1 → 4 pts/unidad).
  ana.wordUnits[1] = 10;
  out = donateRoyaltyWords(society, ana, { rank: 1, qty: 10 }, { market, now });
  assert.equal(out.usedFallback, true);
  assert.equal(out.awarded, 40);
  assert.equal(ana.wordUnits[1], 0, 'unidades consumidas');
  // Con referencia real (3 operaciones a 20): 20 × 2 = 40 pts/unidad.
  const seller = mk('vendedora', 0); seller.wordUnits[12] = 10;
  const buyer = mk('comprador', 1000);
  const profiles = profilesOf(seller, buyer);
  for (let i = 0; i < 3; i++) {
    placeOrder(market, seller, { side: 'sell', rank: 12, price: 20, qty: 1 }, profiles, { now });
    placeOrder(market, buyer, { side: 'buy', rank: 12, price: 20, qty: 1 }, profiles, { now });
  }
  ana.wordUnits[12] = 2;
  out = donateRoyaltyWords(society, ana, { rank: 12, qty: 2 }, { market, now });
  assert.equal(out.referencePrice, 20);
  assert.equal(out.awarded, 80, 'cotización 20 → 40 puntos por unidad (ejemplo del blueprint)');
  // Temporada nueva: puntos a cero, título se defiende estudiando.
  const later = now + 31 * 864e5;
  const view = royaltyView(ana, { now: later });
  assert.equal(view.points, 0);
  assert.equal(view.title, null);
  assert.ok(view.lifetimePoints > 0, 'el historial de por vida se conserva');
});

test('multiplicador nobiliario cuenta dentro del techo Coliseo +40%', () => {
  const ana = mk('ana', 100000);
  donateRoyaltyGold(createSociety(), ana, { amount: 6000 });
  assert.equal(ana.royalty.title, 'rey');
  const mods = coliseoMods(ana);
  assert.ok(mods.royaltyBonus > 0 && mods.royaltyBonus <= 0.06);
  assert.ok(mods.advantage <= 0.4001, 'techo total intacto');
});

test('clasificaciones: seis tablas independientes con mi posición', () => {
  const society = createSociety();
  const ana = mk('ana'); const luis = mk('luis');
  ana.stats.coliseoWon = 5; luis.stats.coliseoWon = 2;
  ana.mastery[1] = { points: 50, step: 0, streak: 0, contexts: {}, today: { day: '', contexts: {} }, correct: 0, attempts: 0 };
  const clan = createClan(society, ana, { name: 'Lobos', tag: 'LOB' });
  joinClan(society, luis, { code: clan.inviteCode });
  donateRoyaltyGold(society, luis, { amount: 150 });
  const ranks = rankings(society, profilesOf(ana, luis), 'ana');
  assert.deepEqual(Object.keys(ranks).sort(),
    ['clanes', 'coliseo', 'equipamiento', 'maestria', 'pvpNormal', 'realeza']);
  assert.equal(ranks.coliseo.top[0].id, 'ana');
  assert.equal(ranks.coliseo.me.position, 1);
  assert.equal(ranks.realeza.top[0].id, 'luis');
  assert.equal(ranks.clanes.top[0].value, clanPower(society, clan, profilesOf(ana, luis)).total);
  assert.equal(ranks.clanes.me.position, 1, 'mi clan en la tabla');
});

test('HTTP sociedad: crear clan, chat, expedición, realeza y rankings sin filtrar respuestas', async () => {
  const routes = new Map();
  const app = {
    get: (path, fn) => routes.set(`GET ${path}`, fn),
    post: (path, fn) => routes.set(`POST ${path}`, fn),
  };
  mountRpg(app, { rng: () => 0 });
  const call = async (method, path, { token, body = {}, query = {}, params = {} } = {}) => {
    const fn = routes.get(`${method} ${path}`);
    assert.ok(fn, `ruta ${method} ${path}`);
    let status = 200; let payload = null;
    const req = {
      body, query, params, ip: '1.2.3.4',
      get: (h) => (h === 'authorization' && token ? `Bearer ${token}` : ''),
    };
    const res = {
      set() {}, status(c) { status = c; return this; },
      json(d) { payload = d; return this; },
    };
    await fn(req, res);
    return { status, payload };
  };
  const created = await call('POST', '/rpg-api/profile', { body: { name: 'Ana' } });
  const token = created.payload.token;
  const clanRes = await call('POST', '/rpg-api/clan/create', {
    token, body: { name: 'Lobos del Bronx', tag: 'LOBOS', emblem: '🐺' },
  });
  assert.equal(clanRes.status, 200);
  assert.equal(clanRes.payload.clan.name, 'Lobos del Bronx');
  assert.ok(clanRes.payload.clan.inviteCode);
  assert.equal(clanRes.payload.clan.relics.length, 5, 'cinco reliquias');
  const chat = await call('POST', '/rpg-api/clan/chat', { token, body: { text: '¡Vamos equipo!' } });
  assert.equal(chat.payload.clan.chat.at(-1).text, '¡Vamos equipo!');
  const exp = await call('POST', '/rpg-api/expedition/start', { token, body: { gem: 'rubi' } });
  assert.equal(exp.payload.expedition.exercise.answer, undefined);
  const word = WORDS.find((w) => w.rank === exp.payload.expedition.exercise.rank);
  const ans = await call('POST', '/rpg-api/expedition/answer', {
    token, body: { id: exp.payload.expedition.id, answer: word.meaning },
  });
  assert.equal(ans.payload.result.correct, true);
  assert.ok(ans.payload.result.gemsWon >= 1);
  const roy = await call('POST', '/rpg-api/royalty/donate-gold', { token, body: { amount: 100 } });
  assert.equal(roy.payload.royalty.title.id, 'caballero');
  const ranks = await call('GET', '/rpg-api/rankings', { token });
  assert.ok(ranks.payload.rankings.clanes.top.length >= 1);
  const anon = await call('GET', '/rpg-api/clan', {});
  assert.equal(anon.status, 401);
});
