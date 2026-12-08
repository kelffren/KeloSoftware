// KELO Landing Engine: config contract for /academy/trailer/ (calm 8-section page, Hormozi offer, honesty rules).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
const p = JSON.parse(await fs.readFile(new URL('../site/academy/products/english/product.json', import.meta.url), 'utf8'));
const engine = await fs.readFile(new URL('../site/academy/landing-engine/index.mjs', import.meta.url), 'utf8');
const all = JSON.stringify(p).toLowerCase();

test('eight sections, in the agreed order, each with a renderer', () => {
  assert.deepEqual(p.sectionOrder, ['hero', 'pain', 'demo', 'steps', 'reviews', 'offer', 'faq', 'closing']);
  for (const s of p.sectionOrder) assert.match(engine, new RegExp(`\\b${s}[:,]`), s);
});
test('offer: $1 for 7 days then $30/month, guarantee stated', () => {
  assert.equal(p.offer.introductoryPriceCents, 100);
  assert.equal(p.offer.introductoryDays, 7);
  assert.equal(p.offer.recurringPriceCents, 3000);
  assert.match(p.offerSection.guarantee, /devolvemos tu \$1/);
  assert.ok(p.legal.cancellation.some(t => /devolvemos tu \$1/.test(t)));
});
test('value stack: one card, few rows, anchored values above the price', () => {
  const rows = p.offerSection.rows;
  assert.ok(rows.length >= 3 && rows.length <= 6, 'short stack');
  assert.ok(rows.some(r => /bonus/i.test(r.name)));
  assert.ok(rows.reduce((n, x) => n + x.value, 0) * 100 > p.offer.introductoryPriceCents);
});
test('FAQ absorbs the five objections, max six questions', () => {
  assert.ok(p.faq.length <= 6);
  const qs = p.faq.map(([q]) => q.toLowerCase()).join(' ');
  for (const o of ['truco', 'intenté', 'tiempo', '40', 'caro', 'cancelo']) assert.ok(qs.includes(o), o);
});
test('no fluency or guaranteed-raise promises; cost figure keeps its disclaimer', () => {
  for (const bad of ['garantizamos', 'serás fluido', 'hablarás fluido', 'aumento garantizado', 'te garantizamos']) assert.ok(!all.includes(bad), bad);
  assert.match(p.pain.figureNote, /no garantiza/);
});
test('reviews: rating, short quotes, invented items always flagged', () => {
  const r = p.reviews;
  assert.equal(typeof r.showExamples, 'boolean');
  assert.equal(typeof r.summary.example, 'boolean');
  assert.ok(r.items.length >= 3);
  for (const x of r.items) { assert.equal(typeof x.example, 'boolean'); assert.ok(x.name && x.job && x.city && x.rating); assert.ok(x.quote.length <= 140, x.name); }
  assert.ok(r.items[p.hero.quote] && r.items[p.offerSection.quote], 'quotes near hero and offer');
});

test('simulation data: 10 personas, 80% mobile, probabilities equal base + penalties', async () => {
  const P = JSON.parse(await fs.readFile(new URL('../docs/simulacion/personas.json', import.meta.url), 'utf8'));
  assert.equal(P.length, 10);
  assert.equal(P.filter(x => x.mobile).length, 8);
  for (const x of P) for (const w of ['before', 'after']) {
    const s = x[w], sum = x.base + ['F1', 'F2', 'F3', 'F4', 'F5'].reduce((n, k) => n + s[k], 0) + Object.values(s.persist).reduce((n, v) => n + v, 0);
    assert.equal(x['p_' + w], Math.max(1, Math.min(60, sum)), x.name + ' ' + w);
  }
});
