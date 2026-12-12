// Motor del Sistema de Facturación No Forzoso KELO.
// Puro y sin dependencias: todo el tiempo entra por parámetro `now` (ms),
// así los tests controlan el reloj. La persistencia es un adaptador
// (localStorage hoy; la interfaz de servidor se documenta en el README).
//
// Reglas duras del diseño:
// - Presión interna: llave activada = reloj en tiempo real, sin pausa.
// - Una sola llave corriendo a la vez. Activación solo manual y avisada.
// - Encarecimiento por uso (curva en config.mjs). Invitar amigos NO da nada.
// - Oro quemado al acuñar. Dólares: solo con enlace de Stripe configurado.

import { CONFIG, tierById, earnedCostFor, goldPriceFor } from './config.mjs';

let seq = 0;
const uid = () => `k${Date.now().toString(36)}${(seq++).toString(36)}`;
const dayOf = (now) => new Date(now).toISOString().slice(0, 10);

export function createState(now, cfg = CONFIG) {
  return {
    version: 1,
    gold: cfg.starterGold,
    keys: [],               // {id,tier,source,transferible,transfers,createdAt,expiresAt}
    activeKey: null,        // {keyId,tier,startedAt,endsAt}
    graceBattle: false,     // corte amable: termina la pelea en curso
    usedCount: 0,           // llaves usadas (nivel de encarecimiento)
    progressMin: 0,         // minutos activos de calidad hacia la ganada
    earnedToday: 0,
    earnedDay: dayOf(now),
    trial: { activeMin: 0, cutDone: false },
    workDay: dayOf(now),
    workMinUsed: 0,
    dollarPurchases: 0,
    subscriptionUntil: 0,
    lastSeenAt: now,
    ledger: [],
  };
}

const log = (s, now, type, detail) => s.ledger.push({ at: now, type, ...detail });
const fail = (code, msg) => { const e = new Error(msg); e.code = code; throw e; };

function mint(s, now, tierId, source, expiresAt = null) {
  const key = {
    id: uid(), tier: tierId, source,
    transferible: source === 'oro', // solo la acuñada con oro se mueve
    transfers: 0, createdAt: now, expiresAt,
  };
  s.keys.push(key);
  log(s, now, 'acunar', { keyId: key.id, tier: tierId, source });
  return key;
}

// --- Mantenimiento temporal: caducidades, día nuevo, ausencia --------------
export function tick(s, now, cfg = CONFIG) {
  const events = [];
  if (s.activeKey && now >= s.activeKey.endsAt && !s.graceBattle) {
    events.push({ type: 'llave-agotada', tier: s.activeKey.tier });
    log(s, now, 'llave-agotada', { tier: s.activeKey.tier });
    s.activeKey = null;
  }
  const before = s.keys.length;
  s.keys = s.keys.filter((k) => !k.expiresAt || k.expiresAt > now);
  if (s.keys.length < before) events.push({ type: 'llaves-caducadas', count: before - s.keys.length });
  if (dayOf(now) !== s.workDay) { s.workDay = dayOf(now); s.workMinUsed = 0; }
  if (dayOf(now) !== s.earnedDay) { s.earnedDay = dayOf(now); s.earnedToday = 0; }
  // Válvula: 14 días sin entrar baja 2 niveles (una sola vez por ausencia).
  if (now - s.lastSeenAt >= 14 * 24 * 3600 * 1000 && s.usedCount > 0) {
    s.usedCount = Math.max(0, s.usedCount - 2);
    events.push({ type: 'nivel-bajado-ausencia', usedCount: s.usedCount });
    log(s, now, 'valvula-ausencia', { usedCount: s.usedCount });
  }
  s.lastSeenAt = now;
  return events;
}

// --- Nivel de acceso ---------------------------------------------------------
export function accessLevel(s, now) {
  if (s.subscriptionUntil > now) return 'completa';
  if (s.activeKey && (now < s.activeKey.endsAt || s.graceBattle)) return 'completa';
  if (!s.trial.cutDone) return 'completa'; // prueba inicial en curso
  if (s.workMinUsed < CONFIG.workEntryMinPerDay) return 'trabajo';
  return 'cerrada';
}
export const activeKeyRemainingMs = (s, now) =>
  s.activeKey ? Math.max(0, s.activeKey.endsAt - now) : 0;

// --- Prueba inicial: corte ~12 min por evento, techo 15 ---------------------
// event: 'victoria-siguiente' | 'recompensa-siguiente' | 'fin-pelea' | 'otro'
export function trialCutDue(s, event) {
  if (s.trial.cutDone) return false;
  if (s.trial.activeMin >= CONFIG.trialHardCapMin) return event === 'fin-pelea' || event === 'victoria-siguiente';
  if (s.trial.activeMin >= CONFIG.trialCutMin)
    return event === 'victoria-siguiente' || event === 'recompensa-siguiente';
  return false;
}
export function applyTrialCut(s, now) {
  s.trial.cutDone = true;
  log(s, now, 'corte-prueba', { activeMin: s.trial.activeMin });
}

// --- Minutos activos de calidad → llave ganada -------------------------------
// quality: { correct } respuestas correctas en ese tramo. Un minuto solo
// cuenta si hubo pelea/estudio real (>=2 aciertos por minuto de media).
export function addQualityMinutes(s, now, minutes, { correct = 0 } = {}, cfg = CONFIG) {
  tick(s, now, cfg);
  const qualityMin = correct >= minutes * 2 ? minutes : Math.floor(correct / 2);
  if (qualityMin <= 0) return { counted: 0, granted: null };
  if (!s.trial.cutDone) s.trial.activeMin += qualityMin;
  if (accessLevel(s, now) === 'trabajo') s.workMinUsed += qualityMin;
  s.progressMin += qualityMin;
  let granted = null;
  const cost = earnedCostFor(s.usedCount);
  const earnedInInventory = s.keys.filter((k) => k.source === 'ganada').length;
  if (s.progressMin >= cost && s.earnedToday < cfg.earnedMaxPerDay && earnedInInventory < cfg.earnedInventoryMax) {
    s.progressMin -= cost;
    s.earnedToday += 1;
    granted = mint(s, now, cfg.earnedKeyTier, 'ganada', now + cfg.earnedExpiryMs);
  } else if (s.progressMin > cost) {
    s.progressMin = cost; // barra llena esperando hueco/día: no se pierde ni se farmea
  }
  return { counted: qualityMin, granted };
}

export const progressInfo = (s) => ({
  progressMin: Math.floor(s.progressMin),
  costMin: earnedCostFor(s.usedCount),
  remainingMin: Math.max(0, earnedCostFor(s.usedCount) - Math.floor(s.progressMin)),
});

// --- Compras -----------------------------------------------------------------
export function buyWithGold(s, now, tierId) {
  tick(s, now);
  const price = goldPriceFor(tierId, s.usedCount);
  if (s.gold < price) fail('ORO_INSUFICIENTE', `Te faltan ${price - s.gold} de oro`);
  s.gold -= price; // oro quemado: sale de circulación
  const key = mint(s, now, tierId, 'oro');
  log(s, now, 'compra-oro', { tier: tierId, price });
  return { key, price };
}

// Dólares: SOLO acuña si el fundador configuró el enlace de Stripe y el
// pago volvió verificado (paymentVerified lo pone el retorno de checkout,
// nunca la UI por su cuenta).
export function buyWithDollars(s, now, tierId, { paymentVerified = false } = {}, cfg = CONFIG) {
  tick(s, now, cfg);
  if (!cfg.checkout.stripeLinks[tierId]) fail('PAGO_NO_DISPONIBLE', 'Compra con dólares aún no activada');
  if (!paymentVerified) fail('PAGO_NO_VERIFICADO', 'Pago no verificado');
  const key = mint(s, now, tierId, 'dolares');
  s.dollarPurchases += 1;
  log(s, now, 'compra-dolares', { tier: tierId, usd: tierById(tierId).usd });
  return { key, usd: tierById(tierId).usd, showSubscriptionNudge: s.dollarPurchases >= 3 };
}

export function buyPackWithDollars(s, now, { paymentVerified = false } = {}, cfg = CONFIG) {
  tick(s, now, cfg);
  if (!cfg.checkout.stripeLinks.paquete) fail('PAGO_NO_DISPONIBLE', 'Compra con dólares aún no activada');
  if (!paymentVerified) fail('PAGO_NO_VERIFICADO', 'Pago no verificado');
  const keys = Array.from({ length: cfg.pack.count }, () =>
    mint(s, now, cfg.pack.tier, 'paquete', now + cfg.pack.expiryMs));
  s.dollarPurchases += 1;
  log(s, now, 'compra-paquete', { count: keys.length, usd: cfg.pack.usd });
  return { keys, usd: cfg.pack.usd };
}

// --- Activación: presión interna ---------------------------------------------
// confirmed=true solo tras el aviso «empieza ahora, no se pausa».
export function activateKey(s, now, keyId, { confirmed = false } = {}) {
  tick(s, now);
  if (!confirmed) fail('FALTA_CONFIRMACION', 'Hay que avisar: empieza ahora y no se pausa');
  if (s.activeKey) fail('LLAVE_EN_CURSO', 'Ya hay una llave corriendo');
  if (s.subscriptionUntil > now) fail('SUSCRIPCION_ACTIVA', 'Con suscripción la llave se guarda, no se gasta');
  const i = s.keys.findIndex((k) => k.id === keyId);
  if (i < 0) fail('LLAVE_NO_EXISTE', 'Esa llave ya no está');
  const [key] = s.keys.splice(i, 1);
  const minutes = tierById(key.tier).minutes;
  s.activeKey = { keyId: key.id, tier: key.tier, startedAt: now, endsAt: now + minutes * 60000 };
  s.usedCount += 1; // usarla encarece la siguiente
  log(s, now, 'activar', { tier: key.tier, endsAt: s.activeKey.endsAt, usedCount: s.usedCount });
  return { activeKey: s.activeKey, nextEarnedCostMin: earnedCostFor(s.usedCount) };
}

// Corte amable: la pelea en curso se termina; al salir a resultados, corta.
export function setInBattle(s, now, inBattle) {
  s.graceBattle = inBattle;
  if (!inBattle) return tick(s, now);
  return [];
}

// --- Transferencia (solo oro, una sola vez) ----------------------------------
export function transferKey(s, now, keyId) {
  tick(s, now);
  const i = s.keys.findIndex((k) => k.id === keyId);
  if (i < 0) fail('LLAVE_NO_EXISTE', 'Esa llave ya no está');
  const key = s.keys[i];
  if (!key.transferible) fail('NO_TRANSFERIBLE', 'Solo la llave comprada con oro se puede regalar o vender');
  if (key.transfers >= 1) fail('YA_TRANSFERIDA', 'Una llave regalada solo cambia de manos una vez');
  s.keys.splice(i, 1);
  key.transfers += 1;
  log(s, now, 'transferir', { tier: key.tier });
  return key; // el receptor la importa con receiveKey (servidor en producción)
}
export function receiveKey(s, now, key) {
  tick(s, now);
  s.keys.push(key);
  log(s, now, 'recibir', { tier: key.tier });
  return key;
}

// --- Válvulas de bajada de nivel ---------------------------------------------
// OJO: invitar amigos NO baja nivel ni da llave (cuentas dobles).
export function onSubscriptionPaid(s, now, months = 1) {
  const base = Math.max(now, s.subscriptionUntil);
  s.subscriptionUntil = base + months * 30 * 24 * 3600 * 1000;
  s.usedCount = 0; // pagar un mes reinicia la curva
  log(s, now, 'suscripcion', { until: s.subscriptionUntil });
}
export function onClanWarWon(s, now) {
  s.usedCount = Math.max(0, s.usedCount - 1);
  log(s, now, 'valvula-guerra-clan', { usedCount: s.usedCount });
}

// --- Persistencia -------------------------------------------------------------
export const serialize = (s) => JSON.stringify(s);
export function deserialize(json, now) {
  try {
    const s = JSON.parse(json);
    if (s.version !== 1) return createState(now);
    tick(s, now);
    return s;
  } catch { return createState(now); }
}
