// KELO RPG · motor económico de palabras (Fase 4 · Parte 2 Economy & Mastery)
// ============================================================================
// GUÍA RÁPIDA (60 segundos)
// ----------------------------------------------------------------------------
// Las 721 palabras son recursos: se PRODUCEN acertando ejercicios validados
// por el servidor, se COMERCIAN en un mercado bursátil entre jugadores con
// el oro existente, y se CONSUMEN subiendo el árbol de maestría (9 niveles
// por palabra). En Fase 5 las consumirán también clanes, edificios, realeza,
// guerras e invocaciones (ganchos preparados abajo).
//
// INVARIANTES que este motor hace cumplir siempre:
//   · El mercado NO crea oro ni palabras: cada operación mueve oro del
//     comprador al vendedor (menos impuesto quemado) y unidades del
//     vendedor al comprador. Conservación comprobable en tests.
//   · Toda orden de compra está respaldada por oro reservado; toda orden de
//     venta, por unidades reservadas. Sin respaldo no hay orden.
//   · Precios SOLO por oferta/demanda: no hay precio oficial ni NPC.
//   · Anti-wash: nadie se compra a sí mismo (el matching salta órdenes
//     propias). Límites de órdenes/minuto y por jugador (anti-bot).
//   · Cotización de referencia anti-manipulación: mediana ponderada por
//     volumen en ventana; lista para la realeza de Fase 5.
//   · Cada movimiento queda en el ledger económico (perfil + mercado).
//   · Comprar palabras acelera el árbol, pero subir exige dominio
//     lingüístico demostrado (puntos + contextos). El conocimiento manda.
//
// Ejemplo ejecutable:
//   import { createMarket, recordProduction, placeOrder } from './economy.mjs';
//   const market = createMarket();
//   recordProduction(ana, 12, { weight: 6, source: 'maestria' }); // +1 unidad
//   placeOrder(market, luis, { side: 'buy', rank: 12, price: 20, qty: 1 }, profiles);
// ============================================================================

import { RPG_CONFIG as C } from './config.mjs';
import { RpgError, wordBand, wordAttribute } from './engine.mjs';

const E = C.economy;
const dayKey = (now) => new Date(now).toISOString().slice(0, 10);

// ---------------------------------------------------------------------------
// Estado económico del perfil (migración suave de perfiles de fases 1-3)
// ---------------------------------------------------------------------------

/** Garantiza los campos económicos en perfiles creados antes de la Fase 4. */
export function ensureEconomy(profile) {
  profile.wordUnits ??= {};      // rank -> unidades disponibles
  profile.wordReserved ??= {};   // rank -> unidades reservadas en ventas
  profile.goldReserved ??= 0;    // oro reservado en órdenes de compra
  profile.production ??= {};     // rank -> {progress, produced}
  profile.tree ??= {};           // rank -> nivel de árbol 0..9
  profile.econLedger ??= [];     // movimientos económicos del jugador
  profile.econDaily ??= {};      // día -> {produced, byWord:{}}
  profile.stats.wordsProduced ??= 0;
  profile.stats.trades ??= 0;
  profile.stats.treeLevels ??= 0;
  return profile;
}

function ledger(profile, market, entry, now) {
  const row = { at: now, profileId: profile.id, ...entry };
  profile.econLedger.push(row);
  if (profile.econLedger.length > 200) {
    profile.econLedger.splice(0, profile.econLedger.length - 200);
  }
  if (market) {
    market.ledger.push(row);
    if (market.ledger.length > 2000) market.ledger.splice(0, market.ledger.length - 2000);
  }
  return row;
}

// ---------------------------------------------------------------------------
// Producción de palabras
// ---------------------------------------------------------------------------

/** Esfuerzo (aciertos efectivos) para producir 1 unidad de esta palabra. */
export function productionEffort(rank) {
  const band = Math.min(wordBand(rank), E.production.effortByBand.length - 1);
  return +(E.production.baseEffort * E.production.effortByBand[band]).toFixed(2);
}

/**
 * Registra aciertos validados de una palabra y produce unidades.
 * `weight` ya viene con anti-farmeo aplicado (puntos de maestría del
 * acierto: repetir contexto hoy rinde la mitad cada vez). Topes diarios
 * anti-bot por palabra y totales. Devuelve unidades producidas ahora.
 */
export function recordProduction(profile, rank, {
  weight = 1, source = 'maestria', market = null, now = Date.now(),
} = {}) {
  ensureEconomy(profile);
  rank = Number(rank);
  if (!Number.isInteger(rank) || rank < 1) return { produced: 0, progress: 0 };
  const w = Math.max(0, Number(weight) || 0) * (E.production.sourceWeight[source] ?? 1);
  if (!w) return { produced: 0, progress: profile.production[rank]?.progress || 0 };

  const today = dayKey(now);
  const bucket = profile.econDaily[today] ??= { produced: 0, byWord: {} };
  for (const k of Object.keys(profile.econDaily)) {
    if (k < dayKey(now - 864e5)) delete profile.econDaily[k];
  }
  const slot = profile.production[rank] ??= { progress: 0, produced: 0 };
  slot.progress = +(slot.progress + w).toFixed(3);

  const effort = productionEffort(rank);
  let produced = 0;
  while (slot.progress >= effort
    && (bucket.byWord[rank] || 0) < E.production.maxUnitsPerWordPerDay
    && bucket.produced < E.production.maxUnitsPerDay) {
    slot.progress = +(slot.progress - effort).toFixed(3);
    slot.produced += 1;
    produced += 1;
    bucket.produced += 1;
    bucket.byWord[rank] = (bucket.byWord[rank] || 0) + 1;
    profile.wordUnits[rank] = (profile.wordUnits[rank] || 0) + 1;
    profile.stats.wordsProduced += 1;
    if (market) market.stats.produced += 1;
    ledger(profile, market, { kind: 'produccion', rank, qty: 1, source }, now);
  }
  // Si topó el techo diario, el progreso no se acumula infinito (anti-bot).
  if (slot.progress > effort) slot.progress = effort;
  return {
    produced,
    progress: slot.progress,
    effort,
    units: profile.wordUnits[rank] || 0,
  };
}

// ---------------------------------------------------------------------------
// Mercado: libro de órdenes con matching servidor-autoritativo
// ---------------------------------------------------------------------------

/** Estado del mercado (en memoria; migración SQL incluida en el PR). */
export function createMarket() {
  return {
    orders: [],   // órdenes abiertas (y cerradas recientes)
    trades: [],   // operaciones ejecutadas
    ledger: [],   // registro completo de movimientos
    seq: 0,
    orderHits: {}, // profileId -> [timestamps] (anti-bot)
    stats: {
      produced: 0, consumed: 0, taxBurned: 0,
      volumeGold: 0, volumeUnits: 0, trades: 0,
    },
    // Ganchos Fase 5 (modelo preparado, sin mecánica cerrada):
    hooks: {
      clanConsumption: [],   // donaciones de palabras a clanes/edificios
      royaltyDonations: [],  // donaciones oro/palabras a la corona
      warPreparations: [],   // abastecimiento de guerras semanales
      invocations: [],       // desbloqueo de mazmorras/jefes mundiales
      shortPositions: [],    // Short: préstamo/garantía/liquidación (apagado)
    },
  };
}

const openOrders = (market, rank, side) => market.orders
  .filter((o) => o.status === 'open' && o.rank === rank && o.side === side)
  .sort((a, b) => (side === 'buy'
    ? b.price - a.price || a.seq - b.seq
    : a.price - b.price || a.seq - b.seq));

/** Cotización de una palabra: mejor compra/venta, último precio, referencia. */
export function quote(market, rank, { now = Date.now() } = {}) {
  const bids = openOrders(market, rank, 'buy');
  const asks = openOrders(market, rank, 'sell');
  const trades = market.trades.filter((t) => t.rank === rank);
  const last = trades.at(-1) || null;
  const dayAgo = now - 24 * 3600e3;
  const volume24h = trades.filter((t) => t.at >= dayAgo)
    .reduce((s, t) => s + t.qty, 0);
  return {
    rank,
    bestBid: bids[0]?.price ?? null,
    bestAsk: asks[0]?.price ?? null,
    bidQty: bids.reduce((s, o) => s + o.remaining, 0),
    askQty: asks.reduce((s, o) => s + o.remaining, 0),
    lastPrice: last?.price ?? null,
    referencePrice: referencePrice(market, rank, { now }),
    volume24h,
    trades: trades.length,
  };
}

/**
 * Cotización de referencia anti-manipulación: mediana ponderada por volumen
 * de las operaciones en la ventana. Una operación ficticia pequeña no mueve
 * la mediana; moverla exige volumen real sostenido. Sin datos suficientes
 * devuelve null (la realeza no pagará sobre humo).
 */
export function referencePrice(market, rank, { now = Date.now() } = {}) {
  const since = now - E.market.refWindowMs;
  const trades = market.trades
    .filter((t) => t.rank === rank && t.at >= since)
    .sort((a, b) => a.price - b.price);
  if (trades.length < E.market.refMinTrades) return null;
  const totalQty = trades.reduce((s, t) => s + t.qty, 0);
  let acc = 0;
  for (const t of trades) {
    acc += t.qty;
    if (acc >= totalQty / 2) return t.price;
  }
  return trades.at(-1).price;
}

/** Libro de órdenes agregado por precio (vista pública, sin identidades). */
export function orderBook(market, rank, depth = 10) {
  const agg = (side) => {
    const byPrice = new Map();
    for (const o of openOrders(market, rank, side)) {
      byPrice.set(o.price, (byPrice.get(o.price) || 0) + o.remaining);
    }
    return [...byPrice.entries()].slice(0, depth)
      .map(([price, qty]) => ({ price, qty }));
  };
  return { bids: agg('buy'), asks: agg('sell') };
}

/** Historial de precios de una palabra (últimas operaciones). */
export function priceHistory(market, rank, limit = 50) {
  return market.trades.filter((t) => t.rank === rank).slice(-limit)
    .map((t) => ({ price: t.price, qty: t.qty, at: t.at }));
}

function validateOrder(profile, { side, rank, price, qty }) {
  if (!['buy', 'sell'].includes(side)) {
    throw new RpgError('orden_invalida', 400, 'La orden debe ser de compra o de venta.');
  }
  if (!Number.isInteger(rank) || rank < 1) {
    throw new RpgError('palabra_invalida', 400, 'Esa palabra no está en las 721.');
  }
  if (!Number.isInteger(price) || price < E.market.minPrice || price > E.market.maxPrice) {
    throw new RpgError('precio_invalido', 400,
      `El precio debe ser un entero entre ${E.market.minPrice} y ${E.market.maxPrice} de oro.`);
  }
  if (!Number.isInteger(qty) || qty < 1 || qty > E.market.maxQtyPerOrder) {
    throw new RpgError('cantidad_invalida', 400,
      `La cantidad debe ser entre 1 y ${E.market.maxQtyPerOrder} unidades.`);
  }
  ensureEconomy(profile);
  if (side === 'buy' && profile.gold < price * qty) {
    throw new RpgError('oro_insuficiente', 400,
      `Necesitas ${price * qty} de oro reservado y tienes ${profile.gold}. Estudia, vende palabras o baja la orden.`);
  }
  if (side === 'sell' && (profile.wordUnits[rank] || 0) < qty) {
    throw new RpgError('sin_unidades', 400,
      'No tienes tantas unidades de esa palabra. Prodúcelas acertando ejercicios en la Zona de Maestría.');
  }
}

/**
 * Coloca una orden respaldada y cruza contra el libro (precio-tiempo).
 * Precio de ejecución = precio de la orden que ya estaba (maker). Impuesto
 * sobre la venta: se quema (sumidero declarado, nunca va a un jugador).
 * `profiles` = Map id->perfil de todos los jugadores cargados (para pagar
 * a la contraparte). Anti-wash: nunca cruza contra órdenes propias.
 */
export function placeOrder(market, profile, input, profiles, { now = Date.now() } = {}) {
  const side = input?.side;
  const rank = Number(input?.rank);
  const price = Math.floor(Number(input?.price));
  const qty = Math.floor(Number(input?.qty));
  validateOrder(profile, { side, rank, price, qty });

  // Anti-bot: límite de órdenes por minuto y abiertas por jugador.
  const hits = (market.orderHits[profile.id] ??= [])
    .filter((t) => now - t < 60e3);
  if (hits.length >= E.market.ordersPerMinute) {
    throw new RpgError('demasiadas_ordenes', 429,
      'Demasiadas órdenes seguidas. Espera un minuto: el mercado es para estudiantes, no para bots.');
  }
  hits.push(now);
  market.orderHits[profile.id] = hits;
  const mine = market.orders.filter((o) => o.status === 'open' && o.profileId === profile.id);
  if (mine.length >= E.market.maxOpenOrders) {
    throw new RpgError('limite_ordenes', 400,
      `Ya tienes ${E.market.maxOpenOrders} órdenes abiertas. Cancela alguna primero.`);
  }

  // Reserva del respaldo: sin respaldo no hay orden.
  if (side === 'buy') {
    profile.gold -= price * qty;
    profile.goldReserved += price * qty;
  } else {
    profile.wordUnits[rank] -= qty;
    profile.wordReserved[rank] = (profile.wordReserved[rank] || 0) + qty;
  }

  const order = {
    id: `ord_${++market.seq}`,
    seq: market.seq,
    profileId: profile.id,
    name: profile.name,
    side, rank, price, qty,
    remaining: qty,
    contract: side === 'buy' && qty >= E.market.contractMinQty,
    status: 'open',
    createdAt: now,
  };
  market.orders.push(order);
  ledger(profile, market, {
    kind: side === 'buy' ? 'orden_compra' : 'orden_venta',
    rank, qty, price, orderId: order.id, contract: order.contract,
  }, now);

  const trades = matchOrder(market, order, profiles, now);
  return { order: orderView(order), trades };
}

function matchOrder(market, taker, profiles, now) {
  const trades = [];
  const opposite = taker.side === 'buy' ? 'sell' : 'buy';
  while (taker.remaining > 0) {
    const book = openOrders(market, taker.rank, opposite)
      .filter((o) => o.profileId !== taker.profileId); // anti-wash
    const maker = book[0];
    if (!maker) break;
    const crosses = taker.side === 'buy'
      ? taker.price >= maker.price
      : taker.price <= maker.price;
    if (!crosses) break;

    const qty = Math.min(taker.remaining, maker.remaining);
    const price = maker.price; // precio de quien ya estaba en el libro
    const buyOrder = taker.side === 'buy' ? taker : maker;
    const sellOrder = taker.side === 'sell' ? taker : maker;
    const buyer = profiles.get(buyOrder.profileId);
    const seller = profiles.get(sellOrder.profileId);
    if (!buyer || !seller) break; // contraparte no cargada: no se inventa nada
    ensureEconomy(buyer); ensureEconomy(seller);

    const gross = price * qty;
    const tax = Math.floor(gross * E.market.taxRate);
    // Comprador: su reserva era a su precio límite; se le devuelve la mejora.
    buyer.goldReserved -= buyOrder.price * qty;
    buyer.gold += (buyOrder.price - price) * qty;
    buyer.wordUnits[taker.rank] = (buyer.wordUnits[taker.rank] || 0) + qty;
    // Vendedor: entrega unidades reservadas, recibe oro menos impuesto.
    seller.wordReserved[taker.rank] -= qty;
    seller.gold += gross - tax;
    market.stats.taxBurned += tax;
    market.stats.volumeGold += gross;
    market.stats.volumeUnits += qty;
    market.stats.trades += 1;
    buyer.stats.trades += 1;
    seller.stats.trades += 1;

    buyOrder.remaining -= qty;
    sellOrder.remaining -= qty;
    for (const o of [buyOrder, sellOrder]) {
      if (o.remaining === 0) o.status = 'filled';
    }
    const trade = {
      id: `tr_${++market.seq}`,
      rank: taker.rank, price, qty, tax,
      buyerId: buyer.id, sellerId: seller.id,
      buyOrderId: buyOrder.id, sellOrderId: sellOrder.id,
      at: now,
    };
    market.trades.push(trade);
    const perWord = market.trades.filter((t) => t.rank === taker.rank);
    if (perWord.length > E.market.historyCap) {
      const drop = new Set(perWord.slice(0, perWord.length - E.market.historyCap));
      market.trades = market.trades.filter((t) => !drop.has(t));
    }
    ledger(buyer, market, { kind: 'compra', rank: taker.rank, qty, price, tax: 0, tradeId: trade.id }, now);
    ledger(seller, market, { kind: 'venta', rank: taker.rank, qty, price, tax, tradeId: trade.id }, now);
    trades.push(tradeView(trade));
  }
  // Poda de órdenes cerradas viejas (memoria acotada).
  const closed = market.orders.filter((o) => o.status !== 'open');
  if (closed.length > 500) {
    const drop = new Set(closed.slice(0, closed.length - 500));
    market.orders = market.orders.filter((o) => !drop.has(o));
  }
  return trades;
}

/** Cancela una orden propia y devuelve el respaldo reservado. */
export function cancelOrder(market, profile, orderId, { now = Date.now() } = {}) {
  ensureEconomy(profile);
  const order = market.orders.find((o) => o.id === orderId);
  if (!order || order.status !== 'open') {
    throw new RpgError('orden_no_encontrada', 404, 'Esa orden ya no está abierta.');
  }
  if (order.profileId !== profile.id) {
    throw new RpgError('orden_ajena', 403, 'Solo puedes cancelar tus propias órdenes.');
  }
  if (order.side === 'buy') {
    profile.goldReserved -= order.price * order.remaining;
    profile.gold += order.price * order.remaining;
  } else {
    profile.wordReserved[order.rank] -= order.remaining;
    profile.wordUnits[order.rank] = (profile.wordUnits[order.rank] || 0) + order.remaining;
  }
  order.status = 'cancelled';
  ledger(profile, market, {
    kind: 'orden_cancelada', rank: order.rank, qty: order.remaining,
    price: order.price, orderId: order.id,
  }, now);
  return { order: orderView(order) };
}

export const orderView = (o) => ({
  id: o.id, side: o.side, rank: o.rank, price: o.price, qty: o.qty,
  remaining: o.remaining, contract: o.contract, status: o.status,
  createdAt: o.createdAt,
});
export const tradeView = (t) => ({
  id: t.id, rank: t.rank, price: t.price, qty: t.qty, tax: t.tax, at: t.at,
});

/** Mis órdenes abiertas y mis operaciones recientes. */
export function myMarket(market, profile) {
  return {
    orders: market.orders
      .filter((o) => o.profileId === profile.id && o.status === 'open')
      .map(orderView),
    trades: market.trades
      .filter((t) => t.buyerId === profile.id || t.sellerId === profile.id)
      .slice(-30).reverse()
      .map((t) => ({
        ...tradeView(t),
        side: t.buyerId === profile.id ? 'buy' : 'sell',
      })),
  };
}

/**
 * Tablón de demanda / contratos de abastecimiento: qué palabras se buscan,
 * cuánto y a qué precio. El oro ya está reservado: comprador real garantizado.
 * Es la brújula del estudiante: practica lo que el mercado necesita.
 */
export function demandBoard(market, limit = 30) {
  const byRank = new Map();
  for (const o of market.orders) {
    if (o.status !== 'open' || o.side !== 'buy') continue;
    if (!byRank.has(o.rank)) {
      byRank.set(o.rank, {
        rank: o.rank, wantedQty: 0, bestPrice: 0, orders: 0,
        contracts: 0, goldReserved: 0,
      });
    }
    const row = byRank.get(o.rank);
    row.wantedQty += o.remaining;
    row.bestPrice = Math.max(row.bestPrice, o.price);
    row.orders += 1;
    row.contracts += o.contract ? 1 : 0;
    row.goldReserved += o.price * o.remaining;
  }
  return [...byRank.values()]
    .sort((a, b) => b.goldReserved - a.goldReserved)
    .slice(0, limit);
}

// ---------------------------------------------------------------------------
// Árbol de maestría: 9 niveles por palabra, consume unidades
// ---------------------------------------------------------------------------

/** Unidades que cuesta subir esta palabra AL nivel dado (1..9). */
export function treeCost(rank, level) {
  const band = Math.min(wordBand(rank), E.tree.costByBand.length - 1);
  return Math.max(1, Math.round(
    E.tree.baseCost * (E.tree.costGrowth ** (level - 1)) * E.tree.costByBand[band],
  ));
}

export function treeLevel(profile, rank) {
  return profile.tree?.[rank] || 0;
}

/**
 * Sube un nivel del árbol de una palabra: consume unidades de ESA palabra
 * y exige dominio lingüístico demostrado (puntos + contextos). Comprar
 * acelera, pero sin saber usarla no subes: el conocimiento manda.
 */
export function levelUpTree(profile, rank, { market = null, now = Date.now() } = {}) {
  ensureEconomy(profile);
  rank = Number(rank);
  const level = treeLevel(profile, rank);
  if (level >= E.tree.maxLevel) {
    throw new RpgError('arbol_maximo', 400,
      'Esa palabra ya está en nivel 9, el máximo del árbol. ¡A presumirla!');
  }
  const next = level + 1;
  const m = profile.mastery?.[String(rank)];
  const points = m?.points || 0;
  const contexts = m ? Object.keys(m.contexts || {}).length : 0;
  const needPoints = E.tree.masteryRequired[next - 1];
  const needContexts = E.tree.contextsRequired[next - 1];
  if (points < needPoints || contexts < needContexts) {
    throw new RpgError('dominio_insuficiente', 400,
      `Para el nivel ${next} debes demostrar dominio: ${needPoints} puntos de maestría y ${needContexts} contextos (llevas ${points} y ${contexts}). Practícala en la Zona de Maestría.`);
  }
  const cost = treeCost(rank, next);
  if ((profile.wordUnits[rank] || 0) < cost) {
    throw new RpgError('sin_unidades', 400,
      `El nivel ${next} consume ${cost} unidades de esta palabra y tienes ${profile.wordUnits[rank] || 0}. Prodúcelas estudiando o cómpralas en el mercado.`);
  }
  profile.wordUnits[rank] -= cost;
  profile.tree[rank] = next;
  profile.stats.treeLevels += 1;
  if (market) market.stats.consumed += cost;
  ledger(profile, market, { kind: 'arbol', rank, qty: -cost, level: next }, now);
  return {
    rank, level: next, cost,
    unitsLeft: profile.wordUnits[rank],
    attribute: wordAttribute(rank),
    nextCost: next < E.tree.maxLevel ? treeCost(rank, next + 1) : null,
  };
}

/**
 * Nivel general de maestría por progreso acumulado (niveles de árbol +
 * desbloqueos del tablero). Arquitectura preparada: al llegar al nivel
 * general de config se podrá desbloquear la expansión a 3.000 palabras.
 */
export function generalMastery(profile) {
  ensureEconomy(profile);
  const treeLevels = Object.values(profile.tree).reduce((s, l) => s + l, 0);
  const unlocks = Object.values(profile.mastery || {}).reduce(
    (s, m) => s + C.mastery.unlockThresholds.filter((t) => (m.points || 0) >= t).length, 0,
  );
  const progress = treeLevels * 3 + unlocks;
  let level = 0;
  E.tree.generalThresholds.forEach((t, i) => { if (progress >= t) level = i + 1; });
  return {
    level,
    progress,
    treeLevels,
    unlocks,
    nextAt: E.tree.generalThresholds[level] ?? null,
    expansionReady: level >= E.tree.expansionAtGeneralLevel,
    expansionWords: E.tree.expansionWords,
  };
}

/** Ficha económica de una palabra para un jugador (inventario + árbol). */
export function wordEconomyView(words, market, profile, rank, { now = Date.now() } = {}) {
  ensureEconomy(profile);
  const word = words.find((w) => w.rank === rank);
  const level = treeLevel(profile, rank);
  const q = quote(market, rank, { now });
  const units = profile.wordUnits[rank] || 0;
  const reserved = profile.wordReserved[rank] || 0;
  const ref = q.referencePrice ?? q.lastPrice ?? q.bestBid;
  return {
    rank,
    word: word?.word, meaning: word?.meaning, zone: word?.zone,
    units, reserved,
    estimatedValue: ref ? ref * (units + reserved) : null,
    production: {
      progress: profile.production[rank]?.progress || 0,
      effort: productionEffort(rank),
      produced: profile.production[rank]?.produced || 0,
    },
    tree: {
      level,
      maxLevel: E.tree.maxLevel,
      nextCost: level < E.tree.maxLevel ? treeCost(rank, level + 1) : null,
      masteryRequired: level < E.tree.maxLevel ? E.tree.masteryRequired[level] : null,
      contextsRequired: level < E.tree.maxLevel ? E.tree.contextsRequired[level] : null,
      attribute: wordAttribute(rank),
    },
    quote: q,
    book: orderBook(market, rank),
    history: priceHistory(market, rank),
  };
}

/** Inventario de palabras del jugador: solo filas con algo (buscable en UI). */
export function wordInventory(words, market, profile, { q = '', now = Date.now() } = {}) {
  ensureEconomy(profile);
  const norm = (s) => String(s || '').toLowerCase().normalize('NFD')
    .replace(/[̀-ͯ]/g, '').trim();
  const query = norm(q);
  const ranks = new Set([
    ...Object.keys(profile.wordUnits),
    ...Object.keys(profile.wordReserved),
    ...Object.keys(profile.tree),
    ...Object.keys(profile.production),
  ].map(Number));
  const rows = [];
  for (const rank of ranks) {
    const word = words.find((w) => w.rank === rank);
    if (!word) continue;
    if (query && !norm(word.word).includes(query) && !norm(word.meaning).includes(query)) continue;
    const view = wordEconomyView(words, market, profile, rank, { now });
    if (view.units + view.reserved + view.tree.level === 0
      && view.production.progress === 0) continue;
    rows.push(view);
  }
  return rows.sort((a, b) => (b.estimatedValue || 0) - (a.estimatedValue || 0)
    || b.units - a.units || a.rank - b.rank);
}

// ---------------------------------------------------------------------------
// Motor de supervisión económica
// ---------------------------------------------------------------------------

/**
 * Salud económica: producción, consumo, inventarios, liquidez, cotizaciones
 * y oro circulante. Solo lectura; sirve para balancear con datos reales y
 * detectar manipulación (volumen sin producción, liquidez muerta, etc.).
 */
export function economyHealth(market, profiles, { now = Date.now() } = {}) {
  let goldCirculating = 0, goldReserved = 0, unitsInInventories = 0, unitsReserved = 0;
  for (const p of profiles.values()) {
    ensureEconomy(p);
    goldCirculating += p.gold;
    goldReserved += p.goldReserved;
    unitsInInventories += Object.values(p.wordUnits).reduce((s, n) => s + n, 0);
    unitsReserved += Object.values(p.wordReserved).reduce((s, n) => s + n, 0);
  }
  const open = market.orders.filter((o) => o.status === 'open');
  const wordsWithBid = new Set(open.filter((o) => o.side === 'buy').map((o) => o.rank));
  const wordsWithAsk = new Set(open.filter((o) => o.side === 'sell').map((o) => o.rank));
  const liquid = [...wordsWithBid].filter((r) => wordsWithAsk.has(r)).length;
  const dayAgo = now - 24 * 3600e3;
  const trades24h = market.trades.filter((t) => t.at >= dayAgo);
  return {
    players: profiles.size,
    goldCirculating,
    goldReserved,
    goldTotal: goldCirculating + goldReserved,
    taxBurned: market.stats.taxBurned,
    unitsProduced: market.stats.produced,
    unitsConsumed: market.stats.consumed,
    unitsInInventories,
    unitsReserved,
    openOrders: open.length,
    contracts: open.filter((o) => o.contract).length,
    wordsWithDemand: wordsWithBid.size,
    wordsWithSupply: wordsWithAsk.size,
    liquidWords: liquid,
    trades: market.stats.trades,
    trades24h: trades24h.length,
    volumeGold24h: trades24h.reduce((s, t) => s + t.price * t.qty, 0),
    volumeUnits24h: trades24h.reduce((s, t) => s + t.qty, 0),
    taxRate: E.market.taxRate,
    virtualOnly: true, // sin conversión a dinero real, por diseño
  };
}
