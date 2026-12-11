// KELO World Fase 5B · tests de mapa, guerra de clanes y diplomacia
// Producción offline, fronteras, daño por clan, conquista + saqueo 10% de
// UN recurso con límite semanal, rendición vs destrucción, traición
// registrada, vasallaje/rebelión, honor/bandera blanca, KELO CHRONICLES
// por plantillas y cierre semanal que conserva territorios/reliquias.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createProfile } from '../src/rpg/engine.mjs';
import {
  createSociety, ensureSociety, createClan, joinClan,
} from '../src/rpg/society.mjs';
import {
  createWorld, ensureCapital, accrueTerritory, claimProduction, isFrontier,
  startWarBattle, answerWarBattle, claimLoot, proposeTreaty, answerOffer,
  breakTreaty, offerSurrender, proposeVassalage, rebel, donateWarPrep,
  ensureWeek, worldView, weekOf,
} from '../src/rpg/world.mjs';
import { mountRpg } from '../src/rpg/http.mjs';
import WORDS from '../src/rpg/words.json' with { type: 'json' };

const T0 = Date.UTC(2026, 11, 14, 12, 0, 0); // lunes, semana estable
const mk = (id) => {
  const p = createProfile({ id, name: id, rng: () => 0.5 });
  ensureSociety(p);
  return p;
};
const profilesOf = (...ps) => new Map(ps.map((p) => [p.id, p]));

/** Dos clanes con capitales vecinas en el borde del mapa. */
function twoClans(now = T0) {
  const society = createSociety();
  const world = createWorld({ now });
  const ana = mk('ana'); const beto = mk('beto');
  const lobos = createClan(society, ana, { name: 'Lobos', tag: 'LOBOS', emblem: '🐺' }, { now });
  const fenix = createClan(society, beto, { name: 'Fénix', tag: 'FENIX', emblem: '🔥' }, { now });
  const capA = ensureCapital(world, society, lobos, { now });
  const capB = ensureCapital(world, society, fenix, { now });
  return { society, world, ana, beto, lobos, fenix, capA, capB };
}

const hit = (world, society, profile, territoryId, now = T0, opts = {}) => {
  const started = startWarBattle(world, society, WORDS, profile,
    { territoryId, mode: opts.mode || 'attack', betray: opts.betray }, { rng: () => 0.1, now });
  assert.equal(started.battle.exercise.answer, undefined, 'la respuesta jamás viaja al cliente');
  return answerWarBattle(world, society, profile,
    { id: started.battle.id, answer: profile.warBattle.exercise.answer }, { now });
};

test('mapa: capitales protegidas, fronteras y producción offline con tope', () => {
  const { society, world, ana, lobos, capA, capB } = twoClans();
  assert.equal(capA.capitalOf, lobos.id);
  assert.equal(capA.ownerClanId, lobos.id);
  // La capital enemiga jamás se ataca.
  assert.throws(
    () => startWarBattle(world, society, WORDS, ana, { territoryId: capB.id }, { now: T0 }),
    /capitales están protegidas/);
  // Territorio lejano sin frontera: rechazado.
  const far = world.territories.t_7_5;
  assert.equal(isFrontier(world, lobos, far), false);
  assert.throws(
    () => startWarBattle(world, society, WORDS, ana, { territoryId: far.id }, { now: T0 }),
    /fronteras/);
  // Producción offline: 10 h de capital (rubí 2/h, oro 5/h) al consultar.
  const later = T0 + 10 * 3600e3;
  const produced = accrueTerritory(world, society, capA, later);
  assert.equal(produced.rubi, 20);
  assert.equal(produced.gold, 50);
  // Tope de acumulación: 200 h cuentan como 48.
  const capped = accrueTerritory(world, society, capA, later + 200 * 3600e3);
  assert.equal(capped.rubi, 96, 'tope 48 h × 2 rubí/h');
  // Recoger al tesoro.
  const { claimed } = claimProduction(world, society, ana, { territoryId: capA.id }, { now: later + 200 * 3600e3 });
  assert.ok(claimed.rubi > 0 && lobos.treasury.gems.rubi >= claimed.rubi);
  assert.equal(capA.stored.rubi, 0);
});

test('guerra: daño por clan acumulativo, conquista del mayor daño y saqueo 10% un recurso', () => {
  const { society, world, ana, beto, lobos, fenix, capA } = twoClans();
  // Territorio de Fénix vecino a la capital de Lobos.
  const target = world.territories.t_0_1;
  target.ownerClanId = fenix.id;
  fenix.territories.push(target.id);
  target.hp = 300; target.maxHp = 10000;
  fenix.treasury.gems.rubi = 1000;
  fenix.treasury.gems.zafiro = 500;
  const honorBefore = fenix.honor;
  const out1 = hit(world, society, ana, target.id);
  assert.ok(out1.damage >= 220);
  assert.equal(target.damageByClan[lobos.id], out1.damage, 'daño por clan visible');
  const out2 = hit(world, society, ana, target.id);
  assert.ok(out2.conquered, 'el territorio cae');
  assert.equal(out2.conquered.winnerClanId, lobos.id);
  assert.equal(target.ownerClanId, lobos.id);
  // Destrucción: honor −100, bloqueo 48 h, anuncio en el periódico.
  assert.equal(fenix.honor, honorBefore - 100);
  assert.ok(fenix.war.offensiveBlockUntil >= T0 + 47 * 3600e3);
  assert.ok(world.chronicle.some((n) => n.kind === 'conquista'));
  // Saqueo: 10% de UN recurso; el otro intacto; reliquias protegidas.
  const loot = claimLoot(world, society, ana,
    { lootId: out2.conquered.lootId, resource: 'rubi' }, { now: T0 });
  assert.equal(loot.amount, 100, '10% de 1000 rubíes');
  assert.equal(fenix.treasury.gems.rubi, 900);
  assert.equal(fenix.treasury.gems.zafiro, 500, 'solo UN recurso');
  assert.equal(lobos.treasury.gems.rubi, 100);
  // Límite semanal anti-vaciado: segundo saqueo la misma semana, techo 25%.
  const target2 = world.territories.t_1_1;
  target2.ownerClanId = fenix.id;
  fenix.territories.push(target2.id);
  target2.hp = 100;
  const out3 = hit(world, society, ana, target2.id);
  assert.ok(out3.conquered?.lootId);
  const loot2 = claimLoot(world, society, ana,
    { lootId: out3.conquered.lootId, resource: 'rubi' }, { now: T0 });
  assert.ok(loot2.amount <= 90, '10% de lo que queda, dentro del techo semanal');
  assert.ok(fenix.war.lootLostAmount <= 250, 'nunca más del 25% semanal: no se vacía a un clan');
  // El progreso educativo del perdedor intacto.
  assert.ok(beto.mastery !== undefined && beto.gold >= 0);
  assert.equal(capA.ownerClanId, lobos.id);
});

test('defensa: reparar con inglés y defensa heroica con honor', () => {
  const { society, world, ana, lobos, capA } = twoClans();
  capA.hp = Math.round(capA.maxHp * 0.1); // bajo el umbral heroico
  const out = hit(world, society, ana, capA.id, T0, { mode: 'defend' });
  assert.ok(out.repaired >= 260);
  assert.equal(out.heroic, true);
  assert.equal(lobos.honor, 25);
  assert.ok(world.chronicle.some((n) => n.kind === 'defensa_heroica'));
});

test('diplomacia: alianza, traición registrada pública y honor', () => {
  const { society, world, ana, beto, lobos, fenix } = twoClans();
  const { offer } = proposeTreaty(world, society, ana,
    { toClanId: fenix.id, type: 'coalicion', sharePct: 60 }, { now: T0 });
  const accepted = answerOffer(world, society, beto, { offerId: offer.id, accept: true }, { now: T0 });
  assert.equal(accepted.treaty.sharePct, 60, 'reparto pactado antes de la guerra');
  assert.ok(world.chronicle.some((n) => n.kind === 'tratado'));
  // Atacar al aliado sin confirmar traición: bloqueado.
  const target = world.territories.t_0_1;
  target.ownerClanId = fenix.id;
  fenix.territories.push(target.id);
  assert.throws(
    () => startWarBattle(world, society, WORDS, ana, { territoryId: target.id }, { now: T0 }),
    /traición pública/);
  // Con traición explícita: se rompe el pacto y queda registrado.
  const honorBefore = lobos.honor;
  hit(world, society, ana, target.id, T0, { betray: true });
  assert.equal(lobos.betrayals.length, 1);
  assert.ok(lobos.honor < honorBefore, 'traicionar cuesta honor');
  assert.ok(lobos.history.some((h) => h.kind === 'traicion' && h.public));
  assert.ok(world.chronicle.some((n) => n.kind === 'traicion'));
  // Romper un pacto sin traición: público pero sin castigo de traidor.
  const { offer: offer2 } = proposeTreaty(world, society, ana,
    { toClanId: fenix.id, type: 'alianza' }, { now: T0 });
  const acc2 = answerOffer(world, society, beto, { offerId: offer2.id, accept: true }, { now: T0 });
  breakTreaty(world, society, ana, { treatyId: acc2.treaty.id, betray: false }, { now: T0 });
  assert.equal(lobos.betrayals.length, 1, 'disolver a plena luz no es traición');
});

test('rendición negociada: tesoro protegido, bandera blanca, honor −50', () => {
  const { society, world, ana, beto, lobos, fenix } = twoClans();
  const target = world.territories.t_0_1;
  target.ownerClanId = fenix.id;
  fenix.territories.push(target.id);
  fenix.treasury.gems.rubi = 800;
  hit(world, society, ana, target.id); // Lobos ataca: hay atacante principal
  const { offer } = offerSurrender(world, society, beto, { territoryId: target.id }, { now: T0 });
  assert.equal(offer.toClanId, lobos.id);
  const honorBefore = fenix.honor;
  const out = answerOffer(world, society, ana, { offerId: offer.id, accept: true }, { now: T0 });
  assert.ok(out.surrendered);
  assert.equal(target.ownerClanId, lobos.id);
  assert.equal(fenix.treasury.gems.rubi, 800, 'rendirse protege el tesoro: sin saqueo');
  assert.equal(fenix.honor, honorBefore - 50);
  assert.ok(fenix.whiteFlagUntil > T0, 'bandera blanca 24 h');
  assert.ok(fenix.war.offensiveBlockUntil <= T0 + 24 * 3600e3 + 1000, 'bloqueo 24 h, no 48');
  assert.ok(world.chronicle.some((n) => n.kind === 'rendicion'));
});

test('vasallaje: tributo de producción al señor y rebelión registrada', () => {
  const { society, world, ana, beto, lobos, fenix, capB } = twoClans();
  const { offer } = proposeVassalage(world, society, beto,
    { overlordClanId: lobos.id, pct: 0.2 }, { now: T0 });
  answerOffer(world, society, ana, { offerId: offer.id, accept: true }, { now: T0 });
  assert.equal(fenix.vassalOf, lobos.id);
  // 10 h de capital de Fénix: rubí 20 → tributo 4 a Lobos, 16 guardados.
  accrueTerritory(world, society, capB, T0 + 10 * 3600e3);
  assert.equal(lobos.treasury.gems.rubi, 4, '20% de tributo al señor');
  assert.equal(capB.stored.rubi, 16);
  rebel(world, society, beto, { now: T0 });
  assert.equal(fenix.vassalOf, null);
  assert.ok(world.chronicle.some((n) => n.kind === 'rebelion'));
});

test('preparativos: palabras de la banda pedida valen doble, techo de bonus', () => {
  const { society, world, ana, lobos } = twoClans();
  ana.wordUnits = { 1: 100, 350: 100 };
  const needBand = worldView(world, society, ana, profilesOf(ana), { now: T0 }).need.band;
  const rankInBand = needBand * 100 + 1;
  ana.wordUnits[rankInBand] = 40;
  const out = donateWarPrep(world, society, ana, { rank: rankInBand, qty: 40 }, { now: T0 });
  assert.ok(out.warPrep.bonus > 0);
  assert.equal(ana.wordUnits[rankInBand], 0, 'las palabras se consumen (ledger)');
  assert.ok(world.ledger.some((l) => l.kind === 'preparativos_guerra'));
});

test('cierre semanal: territorios y reliquias permanecen, daño se limpia', () => {
  const { society, world, ana, lobos, fenix } = twoClans();
  const target = world.territories.t_0_1;
  target.ownerClanId = fenix.id;
  fenix.territories.push(target.id);
  lobos.relics.espada.nivel = 3;
  hit(world, society, ana, target.id);
  assert.ok(target.damageByClan[lobos.id] > 0);
  const hpBefore = target.hp;
  const nextWeek = T0 + 8 * 864e5;
  const closed = ensureWeek(world, society, { now: nextWeek });
  assert.equal(closed.closed, true);
  assert.equal(world.week, weekOf(nextWeek));
  assert.equal(target.ownerClanId, fenix.id, 'el territorio permanece tras el cierre');
  assert.deepEqual(target.damageByClan, {}, 'daño semanal limpio');
  assert.ok(target.hp > hpBefore, 'regen parcial de murallas');
  assert.equal(lobos.relics.espada.nivel, 3, 'las reliquias permanecen');
  assert.ok(world.chronicle.some((n) => n.kind === 'semana'));
});

test('vista del mundo y HTTP: mapa sin respuestas filtradas', async () => {
  const { society, world, ana } = twoClans();
  const view = worldView(world, society, ana, profilesOf(ana), { now: T0 });
  assert.equal(view.territories.length, 48);
  assert.ok(view.myClan && view.chronicle !== undefined);
  // HTTP real montado en memoria (sin Express: mini app compatible).
  const routes = new Map();
  const app = {
    get: (path, fn) => routes.set(`GET ${path}`, fn),
    post: (path, fn) => routes.set(`POST ${path}`, fn),
  };
  mountRpg(app, { rng: () => 0.1, now: () => T0 });
  const call = async (method, path, { token, body } = {}) => {
    let status = 200; let json = null;
    const req = {
      body, ip: 'test',
      get: (h) => (h === 'authorization' && token ? `Bearer ${token}` : ''),
    };
    const res = {
      set() {}, status(c) { status = c; return this; },
      json(d) { json = d; return this; },
    };
    await routes.get(`${method} ${path}`)(req, res);
    return { status, json };
  };
  const created = await call('POST', '/rpg-api/profile', { body: { name: 'Ana' } });
  const token = created.json.token;
  await call('POST', '/rpg-api/clan/create', { token, body: { name: 'Lobos HTTP', tag: 'LHTTP' } });
  const w = await call('GET', '/rpg-api/world', { token });
  assert.equal(w.status, 200);
  assert.equal(w.json.world.territories.length, 48);
  assert.equal(w.json.persistent, false, 'sin migraciones se declara, no se finge');
  const mine = w.json.world.territories.find((t) => t.capital && t.mine);
  assert.ok(mine, 'capital asignada al crear el clan y abrir el mundo');
  const neighbor = w.json.world.territories.find((t) => t.frontier && !t.mine && !t.capital);
  const started = await call('POST', '/rpg-api/world/battle/start',
    { token, body: { territoryId: neighbor.id, mode: 'attack' } });
  assert.equal(started.status, 200);
  assert.equal(started.json.battle.exercise.answer, undefined);
  assert.ok(!JSON.stringify(started.json).includes('"answer":"'),
    'ninguna respuesta correcta viaja al cliente');
});
