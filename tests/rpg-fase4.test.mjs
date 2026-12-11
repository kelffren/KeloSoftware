// KELO RPG Fase 4 · tests de economía de palabras (Parte 2 Economy & Mastery)
// Producción, mercado con conservación, órdenes respaldadas, impuestos,
// árbol 9 niveles con dominio, anti-wash, referencia anti-manipulación,
// contratos de abastecimiento, salud económica y rutas HTTP.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createProfile, boardNodes } from '../src/rpg/engine.mjs';
import {
  createMarket, ensureEconomy, recordProduction, productionEffort,
  placeOrder, cancelOrder, quote, referencePrice, demandBoard,
  levelUpTree, treeCost, generalMastery, economyHealth, wordInventory,
} from '../src/rpg/economy.mjs';
import { mountRpg } from '../src/rpg/http.mjs';
import WORDS from '../src/rpg/words.json' with { type: 'json' };

const mk = (id, gold = 0) => {
  const p = createProfile({ id, name: id, rng: () => 0.5 });
  ensureEconomy(p);
  p.gold = gold;
  return p;
};
const totals = (profiles) => ({
  gold: profiles.reduce((s, p) => s + p.gold + (p.goldReserved || 0), 0),
  units: profiles.reduce((s, p) => s
    + Object.values(p.wordUnits).reduce((a, n) => a + n, 0)
    + Object.values(p.wordReserved).reduce((a, n) => a + n, 0), 0),
});

test('producción: aciertos validados producen unidades, esfuerzo por dificultad', () => {
  const p = mk('ana');
  const effort = productionEffort(1);
  let r = recordProduction(p, 1, { weight: effort - 1 });
  assert.equal(r.produced, 0);
  r = recordProduction(p, 1, { weight: 1 });
  assert.equal(r.produced, 1);
  assert.equal(p.wordUnits[1], 1);
  // Palabra difícil (banda alta) cuesta más esfuerzo que una común.
  assert.ok(productionEffort(700) > productionEffort(1));
  // Techo diario anti-bot por palabra.
  const q = mk('bot');
  recordProduction(q, 1, { weight: 100000 });
  assert.ok(q.wordUnits[1] <= 12, 'tope diario por palabra');
});

test('mercado: matching conserva oro y palabras, impuesto quemado declarado', () => {
  const market = createMarket();
  const seller = mk('vendedora', 0);
  const buyer = mk('comprador', 1000);
  seller.wordUnits[12] = 10;
  const profiles = new Map([[seller.id, seller], [buyer.id, buyer]]);
  const before = totals([seller, buyer]);

  placeOrder(market, seller, { side: 'sell', rank: 12, price: 20, qty: 10 }, profiles);
  const { trades } = placeOrder(market, buyer,
    { side: 'buy', rank: 12, price: 25, qty: 4 }, profiles);
  assert.equal(trades.length, 1);
  assert.equal(trades[0].price, 20, 'precio del maker, no del taker');
  assert.equal(trades[0].tax, 4, '5% de 80 quemado');
  assert.equal(buyer.wordUnits[12], 4);
  assert.equal(buyer.gold, 1000 - 80, 'se devuelve la mejora de precio');
  assert.equal(seller.gold, 76);
  const after = totals([seller, buyer]);
  assert.equal(after.units, before.units, 'ninguna palabra creada/destruida');
  assert.equal(after.gold, before.gold - trades[0].tax,
    'el oro solo baja por el impuesto quemado');
  assert.equal(market.stats.taxBurned, 4);
  const q = quote(market, 12);
  assert.equal(q.lastPrice, 20);
  assert.equal(q.bestAsk, 20);
  assert.equal(q.askQty, 6);
});

test('órdenes respaldadas: sin oro/unidades no hay orden; cancelar devuelve', () => {
  const market = createMarket();
  const poor = mk('pobre', 10);
  const profiles = new Map([[poor.id, poor]]);
  assert.throws(
    () => placeOrder(market, poor, { side: 'buy', rank: 1, price: 20, qty: 1 }, profiles),
    /oro reservado/);
  assert.throws(
    () => placeOrder(market, poor, { side: 'sell', rank: 1, price: 20, qty: 1 }, profiles),
    /unidades/);
  poor.gold = 500;
  const { order } = placeOrder(market, poor,
    { side: 'buy', rank: 1, price: 20, qty: 5 }, profiles);
  assert.equal(poor.gold, 400);
  assert.equal(poor.goldReserved, 100);
  cancelOrder(market, poor, order.id);
  assert.equal(poor.gold, 500);
  assert.equal(poor.goldReserved, 0);
});

test('anti-wash: nadie se compra a sí mismo', () => {
  const market = createMarket();
  const p = mk('wash', 1000);
  p.wordUnits[3] = 5;
  const profiles = new Map([[p.id, p]]);
  placeOrder(market, p, { side: 'sell', rank: 3, price: 10, qty: 5 }, profiles);
  const { trades } = placeOrder(market, p,
    { side: 'buy', rank: 3, price: 50, qty: 5 }, profiles);
  assert.equal(trades.length, 0, 'sin auto-cruce');
  assert.equal(market.stats.trades, 0);
});

test('referencia anti-manipulación: mediana ponderada por volumen', () => {
  const market = createMarket();
  const seller = mk('s', 0); seller.wordUnits[5] = 100;
  const buyer = mk('b', 100000);
  const profiles = new Map([[seller.id, seller], [buyer.id, buyer]]);
  const now = Date.now();
  // Tres operaciones reales a 20 y una ficticia pequeña a 500: la mediana
  // ponderada se queda en 20.
  for (let i = 0; i < 3; i++) {
    placeOrder(market, seller, { side: 'sell', rank: 5, price: 20, qty: 10 }, profiles, { now });
    placeOrder(market, buyer, { side: 'buy', rank: 5, price: 20, qty: 10 }, profiles, { now });
  }
  const whale = mk('ballena', 100000); whale.wordUnits[5] = 1;
  profiles.set(whale.id, whale);
  placeOrder(market, whale, { side: 'sell', rank: 5, price: 500, qty: 1 }, profiles, { now });
  placeOrder(market, buyer, { side: 'buy', rank: 5, price: 500, qty: 1 }, profiles, { now });
  assert.equal(referencePrice(market, 5, { now }), 20);
  assert.equal(referencePrice(market, 999, { now }), null, 'sin datos, sin referencia');
});

test('contratos de abastecimiento: demanda con oro reservado en el tablón', () => {
  const market = createMarket();
  const clan = mk('clan', 100000);
  const profiles = new Map([[clan.id, clan]]);
  const { order } = placeOrder(market, clan,
    { side: 'buy', rank: 42, price: 30, qty: 50 }, profiles);
  assert.equal(order.contract, true, 'compra grande = contrato');
  const board = demandBoard(market);
  assert.equal(board[0].rank, 42);
  assert.equal(board[0].wantedQty, 50);
  assert.equal(board[0].goldReserved, 1500);
  assert.equal(board[0].contracts, 1);
});

test('árbol 9 niveles: consume unidades, exige dominio, coste exponencial', () => {
  const p = mk('arbol');
  p.wordUnits[1] = 100;
  // Sin dominio demostrado no sube aunque tenga unidades compradas.
  assert.throws(() => levelUpTree(p, 1), /demostrar dominio/);
  p.mastery[1] = { points: 200, contexts: { a: 1, b: 1, c: 1, d: 1, e: 1 } };
  const cost1 = treeCost(1, 1);
  const r = levelUpTree(p, 1);
  assert.equal(r.level, 1);
  assert.equal(p.wordUnits[1], 100 - cost1);
  assert.ok(treeCost(1, 9) > treeCost(1, 5) * 5, 'exponencial');
  assert.ok(treeCost(700, 1) >= treeCost(1, 1), 'difícil cuesta más');
  const g = generalMastery(p);
  assert.ok(g.treeLevels >= 1);
  assert.equal(g.expansionWords, 3000, 'arquitectura expansión preparada');
});

test('inventario buscable y tablero con nivel de árbol por nodo', () => {
  const market = createMarket();
  const p = mk('inv');
  p.wordUnits[1] = 3;
  p.tree[1] = 2;
  const inv = wordInventory(WORDS, market, p, { q: 'be' });
  assert.ok(inv.some((r) => r.rank === 1 && r.units === 3 && r.tree.level === 2));
  const nodes = boardNodes(WORDS, p, { band: 0 });
  const node = nodes.find((n) => n.rank === 1);
  assert.equal(node.treeLevel, 2);
  assert.equal(node.units, 3);
});

test('salud económica: oro circulante, liquidez, impuestos, virtual', () => {
  const market = createMarket();
  const a = mk('a', 500); a.wordUnits[7] = 5;
  const b = mk('b', 500);
  const profiles = new Map([[a.id, a], [b.id, b]]);
  placeOrder(market, a, { side: 'sell', rank: 7, price: 10, qty: 5 }, profiles);
  placeOrder(market, b, { side: 'buy', rank: 7, price: 10, qty: 2 }, profiles);
  const h = economyHealth(market, profiles);
  assert.equal(h.virtualOnly, true);
  assert.equal(h.trades, 1);
  assert.ok(h.taxBurned >= 1);
  assert.equal(h.goldTotal, 1000 - h.taxBurned);
  assert.equal(h.unitsInInventories + h.unitsReserved, 5);
});

test('HTTP mercado: producir en maestría, vender, comprar, árbol, salud', async () => {
  const routes = new Map();
  const app = {
    get: (path, fn) => routes.set(`GET ${path}`, fn),
    post: (path, fn) => routes.set(`POST ${path}`, fn),
  };
  mountRpg(app, { rng: () => 0.42 });
  const call = async (method, path, { body = {}, token = '', query = {}, params = {} } = {}) => {
    const fn = routes.get(`${method} ${path}`);
    assert.ok(fn, `ruta ${method} ${path}`);
    let status = 200, payload = null;
    const req = {
      body, query, params, ip: '127.0.0.1',
      get: (h) => (h === 'authorization' && token ? `Bearer ${token}` : ''),
    };
    const res = { set() {}, status(c) { status = c; return this; }, json(d) { payload = d; } };
    await fn(req, res);
    return { status, data: payload };
  };

  const ana = (await call('POST', '/rpg-api/profile', { body: { name: 'Ana' } })).data;
  const luis = (await call('POST', '/rpg-api/profile', { body: { name: 'Luis' } })).data;
  assert.equal(ana.persistent, false, 'sin migración se declara');

  // Ana practica «be» (rank 1) hasta producir al menos una unidad.
  let produced = 0;
  for (let i = 0; i < 60 && produced < 1; i++) {
    const ex = (await call('POST', '/rpg-api/mastery/:rank/exercise',
      { token: ana.token, params: { rank: '1' } })).data.exercise;
    const answer = ex.options?.find((o) => o === 'ser o estar' || o === 'be')
      || ex.options?.find((o) => o.includes('be on time')) || ex.options?.[0] || 'be';
    const r = (await call('POST', '/rpg-api/mastery/:rank/answer',
      { token: ana.token, params: { rank: '1' }, body: { exerciseId: ex.id, answer } })).data;
    produced += r.result?.production?.produced || 0;
  }
  assert.ok(produced >= 1, 'la Zona de Maestría produce unidades');

  const sell = await call('POST', '/rpg-api/market/order', {
    token: ana.token, body: { side: 'sell', rank: 1, price: 10, qty: 1 },
  });
  assert.equal(sell.status, 200);
  const buy = await call('POST', '/rpg-api/market/order', {
    token: luis.token, body: { side: 'buy', rank: 1, price: 10, qty: 1 },
  });
  assert.equal(buy.status, 200);
  assert.equal(buy.data.trades.length, 1);
  assert.equal(buy.data.profile.gold, 90, '100 iniciales - 10 de la compra');

  const view = await call('GET', '/rpg-api/market/word/:rank',
    { token: luis.token, params: { rank: '1' } });
  assert.equal(view.data.view.units, 1);
  assert.equal(view.data.view.quote.lastPrice, 10);

  const market = await call('GET', '/rpg-api/market', { token: luis.token });
  assert.equal(market.data.virtualOnly, true);
  assert.ok(market.data.health.trades >= 1);

  const health = await call('GET', '/rpg-api/economy/health');
  assert.equal(health.status, 200);
  assert.equal(health.data.health.virtualOnly, true);
});
