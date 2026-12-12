// Sistema de Facturación No Forzoso KELO — configuración oficial.
// Fuente: LLAVES-DE-ACCESO-KELO.md (diseño del fundador, 2026-12-11/12).

export const TIERS = [
  { id: 'bronce',    name: 'Llave de Bronce',    icon: '🥉', minutes: 5,            gold: 400,   usd: 1.00 },
  { id: 'plata',     name: 'Llave de Plata',     icon: '🥈', minutes: 10,           gold: 750,   usd: 1.79 },
  { id: 'oro',       name: 'Llave de Oro',       icon: '🥇', minutes: 20,           gold: 1400,  usd: 2.99 },
  { id: 'rubi',      name: 'Llave Rubí',         icon: '🔴', minutes: 30,           gold: 2000,  usd: 3.99 },
  { id: 'zafiro',    name: 'Llave Zafiro',       icon: '🔵', minutes: 60,           gold: 3600,  usd: 4.99 },
  { id: 'esmeralda', name: 'Llave Esmeralda',    icon: '🟢', minutes: 60 * 24,      gold: 7500,  usd: 7.99 },
  { id: 'corona',    name: 'Llave Corona',       icon: '👑', minutes: 60 * 24 * 7,  gold: 25000, usd: 14.99 },
];

// Encarecimiento por uso: costo en minutos activos de calidad de la
// siguiente llave ganada según llaves ya usadas (tope 60).
export const EARNED_COST_CURVE = [10, 12, 15, 20, 25, 30, 40, 50, 60];
// Factor de precio en oro por nivel de uso (tope ×3).
export const GOLD_FACTOR_CURVE = [1, 1.2, 1.5, 2, 2.5, 3];

export const CONFIG = {
  starterGold: 100,
  trialCutMin: 12,        // corte de la prueba inicial (evento)
  trialHardCapMin: 15,    // techo duro terminando la pelea en curso
  workEntryMinPerDay: 5,  // entrada diaria gratis en modo trabajo
  earnedKeyTier: 'bronce',
  earnedMaxPerDay: 2,
  earnedInventoryMax: 2,
  earnedExpiryMs: 24 * 3600 * 1000,
  pack: { tier: 'bronce', count: 5, usd: 3.99, expiryMs: 30 * 24 * 3600 * 1000 },
  subscriptionUsd: 30,
  trialOffer: { usd: 1, days: 7 },
  // PUNTO DE ACTIVACIÓN DE COBRO REAL: pegar aquí los enlaces de pago de
  // Stripe creados por el fundador (uno por llave y el paquete). Mientras
  // estén vacíos, la compra con dólares NO acuña llaves y la UI lo dice
  // con honestidad. Nunca simular un pago exitoso.
  checkout: { stripeLinks: { bronce: '', plata: '', oro: '', rubi: '', zafiro: '', esmeralda: '', corona: '', paquete: '', prueba: '', suscripcion: '' } },
};

export const tierById = (id) => TIERS.find((t) => t.id === id);
export const earnedCostFor = (usedCount) =>
  EARNED_COST_CURVE[Math.min(usedCount, EARNED_COST_CURVE.length - 1)];
export const goldFactorFor = (usedCount) =>
  GOLD_FACTOR_CURVE[Math.min(usedCount, GOLD_FACTOR_CURVE.length - 1)];
export const goldPriceFor = (tierId, usedCount) =>
  Math.round(tierById(tierId).gold * goldFactorFor(usedCount));
export const accessLabel = (minutes) =>
  minutes < 60 ? `${minutes} min` : minutes < 1440 ? '1 hora' : minutes < 10080 ? '1 día' : '1 semana';
