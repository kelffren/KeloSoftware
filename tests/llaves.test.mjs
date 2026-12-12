import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG, TIERS, earnedCostFor, goldPriceFor } from '../src/llaves/config.mjs';
import * as E from '../src/llaves/engine.mjs';

const T0 = Date.UTC(2026, 11, 12, 12, 0, 0);
const MIN = 60000, DAY = 24 * 3600e3;
const cfgPaid = structuredClone(CONFIG);
for (const k of Object.keys(cfgPaid.checkout.stripeLinks)) cfgPaid.checkout.stripeLinks[k] = 'https://example.invalid/pay';

test('catálogo y precios oficiales', () => {
  assert.deepEqual(TIERS.map((t) => [t.minutes, t.gold, t.usd]), [
    [5, 400, 1], [10, 750, 1.79], [20, 1400, 2.99], [30, 2000, 3.99],
    [60, 3600, 4.99], [1440, 7500, 7.99], [10080, 25000, 14.99],
  ]);
  assert.equal(CONFIG.pack.usd, 3.99);
});

test('curva de encarecimiento y factor de oro con tope', () => {
  assert.deepEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 20].map(earnedCostFor),
    [10, 12, 15, 20, 25, 30, 40, 50, 60, 60]);
  assert.equal(goldPriceFor('bronce', 0), 400);
  assert.equal(goldPriceFor('bronce', 2), 600);   // ×1,5
  assert.equal(goldPriceFor('bronce', 99), 1200); // tope ×3
});

test('cadencia: 10 min de calidad → llave de Bronce; AFK no cuenta', () => {
  const s = E.createState(T0);
  let r = E.addQualityMinutes(s, T0, 10, { correct: 0 });
  assert.equal(r.counted, 0); assert.equal(s.keys.length, 0);
  r = E.addQualityMinutes(s, T0, 10, { correct: 40 });
  assert.ok(r.granted); assert.equal(r.granted.tier, 'bronce');
  assert.equal(r.granted.transferible, false);
  assert.equal(r.granted.expiresAt, T0 + DAY);
});

test('tope 2 ganadas/día e inventario máximo 2; caduca a las 24 h', () => {
  const s = E.createState(T0); s.trial.cutDone = true;
  E.addQualityMinutes(s, T0, 10, { correct: 99 });
  E.addQualityMinutes(s, T0, 10, { correct: 99 });
  const r = E.addQualityMinutes(s, T0, 10, { correct: 99 });
  assert.equal(r.granted, null);
  assert.equal(s.keys.filter((k) => k.source === 'ganada').length, 2);
  E.tick(s, T0 + DAY + 1);
  assert.equal(s.keys.length, 0);
});

test('presión interna: el reloj corre aunque salgas; una sola a la vez', () => {
  const s = E.createState(T0); s.gold = 5000;
  const a = E.buyWithGold(s, T0, 'bronce').key;
  const b = E.buyWithGold(s, T0, 'bronce').key;
  assert.throws(() => E.activateKey(s, T0, a.id), /no se pausa/);
  const { nextEarnedCostMin } = E.activateKey(s, T0, a.id, { confirmed: true });
  assert.equal(nextEarnedCostMin, 12); // usarla encarece la siguiente
  assert.throws(() => E.activateKey(s, T0, b.id, { confirmed: true }), /corriendo/);
  // Sales de la app 4 minutos: quedan 1, no 5. Sin pausa.
  assert.equal(E.activeKeyRemainingMs(s, T0 + 4 * MIN), MIN);
  E.tick(s, T0 + 5 * MIN);
  assert.equal(s.activeKey, null);
  assert.equal(s.usedCount, 1);
});

test('corte amable: termina la pelea en curso', () => {
  const s = E.createState(T0); s.gold = 5000;
  const k = E.buyWithGold(s, T0, 'bronce').key;
  E.activateKey(s, T0, k.id, { confirmed: true });
  E.setInBattle(s, T0 + 4 * MIN, true);
  E.tick(s, T0 + 6 * MIN);
  assert.equal(E.accessLevel(s, T0 + 6 * MIN), 'completa'); // sigue en la pelea
  E.setInBattle(s, T0 + 6 * MIN, false);
  assert.equal(s.activeKey, null);
});

test('oro quemado e insuficiente', () => {
  const s = E.createState(T0);
  assert.throws(() => E.buyWithGold(s, T0, 'bronce'), /faltan 300/);
  s.gold = 1000;
  const { price } = E.buyWithGold(s, T0, 'bronce');
  assert.equal(price, 400); assert.equal(s.gold, 600);
});

test('dólares: sin Stripe no acuña; con pago verificado sí, no transferible', () => {
  const s = E.createState(T0);
  assert.throws(() => E.buyWithDollars(s, T0, 'bronce', { paymentVerified: true }), /no activada/);
  assert.throws(() => E.buyWithDollars(s, T0, 'bronce', {}, cfgPaid), /no verificado/);
  const { key } = E.buyWithDollars(s, T0, 'bronce', { paymentVerified: true }, cfgPaid);
  assert.equal(key.transferible, false);
  assert.throws(() => E.transferKey(s, T0, key.id), /solo la llave comprada con oro/i);
  const pack = E.buyPackWithDollars(s, T0, { paymentVerified: true }, cfgPaid);
  assert.equal(pack.keys.length, 5);
  assert.equal(pack.keys[0].expiresAt, T0 + 30 * DAY);
});

test('transferencia: solo oro y una sola vez', () => {
  const s = E.createState(T0); s.gold = 5000;
  const k = E.buyWithGold(s, T0, 'oro').key;
  const moved = E.transferKey(s, T0, k.id);
  const friend = E.createState(T0);
  E.receiveKey(friend, T0, moved);
  assert.throws(() => E.transferKey(friend, T0, moved.id), /una vez/);
});

test('prueba inicial: corte a los 12 por evento, techo 15', () => {
  const s = E.createState(T0);
  E.addQualityMinutes(s, T0, 11, { correct: 99 });
  assert.equal(E.trialCutDue(s, 'victoria-siguiente'), false);
  E.addQualityMinutes(s, T0, 1, { correct: 99 });
  assert.equal(E.trialCutDue(s, 'otro'), false);
  assert.equal(E.trialCutDue(s, 'victoria-siguiente'), true);
  const s2 = E.createState(T0);
  E.addQualityMinutes(s2, T0, 15, { correct: 99 });
  assert.equal(E.trialCutDue(s2, 'fin-pelea'), true);
});

test('entrada diaria modo trabajo y simulación días 1,2,4,7,11', () => {
  const s = E.createState(T0);
  const keyDays = [];
  for (let day = 1; day <= 11; day++) {
    const now = T0 + (day - 1) * DAY;
    E.tick(s, now);
    const minutes = day === 1 ? 12 : CONFIG.workEntryMinPerDay;
    let r = E.addQualityMinutes(s, now, minutes, { correct: 99 });
    if (day === 1) E.applyTrialCut(s, now);
    const earned = s.keys.find((k) => k.source === 'ganada');
    if (earned) {
      keyDays.push(day);
      E.activateKey(s, now, earned.id, { confirmed: true });
      E.addQualityMinutes(s, now, 5, { correct: 99 });
      E.tick(s, now + 5 * MIN);
    }
  }
  assert.deepEqual(keyDays, [1, 2, 4, 7, 11]);
});

test('válvulas: suscripción reinicia, guerra −1, ausencia −2', () => {
  const s = E.createState(T0); s.usedCount = 5;
  E.onClanWarWon(s, T0); assert.equal(s.usedCount, 4);
  E.tick(s, T0 + 15 * DAY); assert.equal(s.usedCount, 2);
  E.onSubscriptionPaid(s, T0 + 15 * DAY);
  assert.equal(s.usedCount, 0);
  assert.equal(E.accessLevel(s, T0 + 15 * DAY), 'completa');
});

test('suscripción activa no desperdicia llaves', () => {
  const s = E.createState(T0); s.gold = 5000;
  const k = E.buyWithGold(s, T0, 'bronce').key;
  E.onSubscriptionPaid(s, T0);
  assert.throws(() => E.activateKey(s, T0, k.id, { confirmed: true }), /se guarda/);
  assert.equal(s.keys.length, 1);
});

test('persistencia ida y vuelta', () => {
  const s = E.createState(T0); s.gold = 777;
  const back = E.deserialize(E.serialize(s), T0);
  assert.equal(back.gold, 777);
  assert.equal(E.deserialize('basura', T0).gold, CONFIG.starterGold);
});
