// Medición del embudo + checkout de KELO Academy (tarea del fundador, 2026-12-10:
// «empieza por el checkout y la medición»). Todo con almacenamiento falso en memoria:
// ningún evento sale a la red y ningún pago se simula.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  FUNNEL_EVENT_IDS, EVENTS_KEY, sessionId, captureUtm, recordEvent, readEvents,
  funnelSummary, writeTrial, readTrial, trialDay, trialReminder, firstChargeDate,
} from '../site/academy/funnel-events.mjs';
import {
  PAYMENT_PROVIDER, CHECKOUT_URL, checkoutReady, writePendingIntent, readPendingIntent,
  classifyReturn, clearPendingIntent,
} from '../site/academy/checkout-config.mjs';
import { enroll, readEnrollments, writeEnrollments } from '../site/academy/my-courses.mjs';

const mem = () => { const m = new Map(); return {
  getItem: k => (m.has(k) ? m.get(k) : null),
  setItem: (k, v) => m.set(k, String(v)),
  removeItem: k => m.delete(k),
}; };
const DAY = 86400000, T0 = Date.UTC(2026, 11, 10, 15, 0, 0);

test('the six funnel stages exist, in plain-Spanish order', () => {
  assert.deepEqual(FUNNEL_EVENT_IDS, ['vista_oferta', 'clic_empezar', 'lead', 'inicio_prueba', 'pago_30', 'cancelacion']);
});

test('recordEvent stores step, date, anonymous session and origin — never personal data', () => {
  const s = mem();
  const ev = recordEvent(s, 'lead', { source: 'biblioteca-el-codigo-del-ingles', video: 'reel-100' },
    { now: T0, search: '?utm_source=instagram&utm_campaign=libros&utm_content=reel-100&email=no@debe.salir' });
  assert.ok(ev); assert.equal(ev.name, 'lead'); assert.equal(ev.at, T0);
  assert.equal(ev.source, 'biblioteca-el-codigo-del-ingles'); assert.equal(ev.video, 'reel-100');
  assert.equal(ev.utm.utm_campaign, 'libros');
  assert.ok(!JSON.stringify(ev).includes('no@debe.salir'), 'no personal data leaks into the event');
  assert.equal(readEvents(s).length, 1);
  assert.equal(sessionId(s), ev.session, 'session is stable per browser');
});

test('unknown steps are refused and corrupt storage reads as empty', () => {
  const s = mem();
  assert.equal(recordEvent(s, 'compra_inventada'), null);
  s.setItem(EVENTS_KEY, '{roto');
  assert.deepEqual(readEvents(s), []);
});

test('captureUtm keeps only the five campaign keys, trimmed and short', () => {
  assert.deepEqual(captureUtm('?utm_source=ig&utm_medium=social&foo=bar&utm_term='), { utm_source: 'ig', utm_medium: 'social' });
  assert.deepEqual(captureUtm(''), {});
});

test('funnelSummary counts today vs total and computes the rates between stages', () => {
  const s = mem();
  const yesterday = T0 - DAY;
  for (let i = 0; i < 4; i++) recordEvent(s, 'vista_oferta', {}, { now: T0 });
  recordEvent(s, 'vista_oferta', {}, { now: yesterday });
  for (let i = 0; i < 2; i++) recordEvent(s, 'lead', {}, { now: T0 });
  recordEvent(s, 'inicio_prueba', {}, { now: T0 });
  const sum = funnelSummary(readEvents(s), T0);
  assert.equal(sum.total.find(x => x.id === 'vista_oferta').n, 5);
  assert.equal(sum.today.find(x => x.id === 'vista_oferta').n, 4);
  assert.equal(sum.rates.leadPorVista, 40);        // 2 de 5
  assert.equal(sum.rates.pruebaPorLead, 50);       // 1 de 2
  assert.equal(sum.rates.pagoPorPrueba, 0);         // 0 de 1: tasa real, no inventada
  assert.equal(funnelSummary([], T0).rates.leadPorVista, null, 'no denominator → null, never a fake 0');
});

test('trial reminders fire ONLY on days 5 and 6, with the plain-language texts', () => {
  assert.equal(trialDay(T0, T0), 1);
  assert.equal(trialReminder(T0, T0 + 3 * DAY), null, 'day 4: no reminder');
  const d5 = trialReminder(T0, T0 + 4 * DAY); assert.equal(d5.kind, 'dia5'); assert.match(d5.message, /En 2 días/); assert.match(d5.message, /cancela en 1 clic/);
  const d6 = trialReminder(T0, T0 + 5 * DAY); assert.equal(d6.kind, 'dia6'); assert.match(d6.message, /Mañana termina/);
  assert.equal(trialReminder(T0, T0 + 6 * DAY), null, 'day 7: charge day, reminder window closed');
  assert.equal(trialReminder(null, T0), null);
  assert.equal(firstChargeDate(T0).getTime(), T0 + 7 * DAY);
});

test('trial record round-trips and rejects garbage', () => {
  const s = mem();
  assert.equal(readTrial(s), null);
  assert.equal(writeTrial(s, { startedAt: T0, checkoutSession: 'cs_live_abcdefghij' }), true);
  assert.deepEqual(readTrial(s), { startedAt: T0, checkoutSession: 'cs_live_abcdefghij' });
  assert.equal(writeTrial(s, { startedAt: NaN }), false);
});

test('checkout ships DISABLED: no invented link, and the config says how to activate it', () => {
  assert.equal(PAYMENT_PROVIDER, 'stripe');
  assert.equal(CHECKOUT_URL, '', 'no payment link exists until the founder creates it — never invent one');
  assert.equal(checkoutReady(), false);
  assert.equal(checkoutReady('https://buy.stripe.com/test_abc123'), true);
  assert.equal(checkoutReady('http://inseguro.example/pagar'), false);
});

test('a paid enrollment requires BOTH the provider session id AND a prior intent in this browser', () => {
  const s = mem();
  const cs = 'cs_live_1234567890abcdef';
  assert.deepEqual(classifyReturn('?cs=' + cs, null), { ok: false, reason: 'sin-intencion-previa' });
  assert.deepEqual(classifyReturn('', { session: 's-1', at: T0 }), { ok: false, reason: 'sin-sesion-de-pago' });
  assert.equal(classifyReturn('?cs=escrito-a-mano', { session: 's-1', at: T0 }).ok, false);
  writePendingIntent(s, { session: 's-1', now: T0 });
  assert.deepEqual(classifyReturn('?cs=' + cs, readPendingIntent(s, T0 + 1000)), { ok: true, checkoutSession: cs });
  assert.equal(readPendingIntent(s, T0 + DAY + 1), null, 'intent older than 24h no longer verifies anything');
  clearPendingIntent(s); assert.equal(readPendingIntent(s, T0), null);
});

test("my-courses accepts the new 'paid-verified' source and keeps old data readable", () => {
  const s = mem();
  const items = enroll([], 'ingles-para-ganar-mas', { source: 'paid-verified', now: T0 });
  assert.equal(items[0].source, 'paid-verified');
  writeEnrollments(s, items);
  assert.equal(readEnrollments(s)[0].source, 'paid-verified');
  const legacy = enroll([], 'ingles-para-ganar-mas', { source: 'paid', now: T0 });
  assert.equal(legacy[0].source, 'paid', "the existing 'paid' (= entered the paid course) keeps its meaning");
});
