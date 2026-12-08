// KELO Landing Engine: config contract for /academy/trailer/ (Hormozi offer sections, honesty rules).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
const p = JSON.parse(await fs.readFile(new URL('../site/academy/products/english/product.json', import.meta.url), 'utf8'));
const engine = await fs.readFile(new URL('../site/academy/landing-engine/index.mjs', import.meta.url), 'utf8');
const all = JSON.stringify(p).toLowerCase();

test('every section in sectionOrder has a renderer', () => {
  for (const s of p.sectionOrder) assert.match(engine, new RegExp(`\\b${s}:`), s);
});
test('offer: $1 for 7 days then $30/month, guarantee stated', () => {
  assert.equal(p.offer.introductoryPriceCents, 100);
  assert.equal(p.offer.introductoryDays, 7);
  assert.equal(p.offer.recurringPriceCents, 3000);
  assert.match(p.guarantee.title, /\$1/);
  assert.ok(p.legal.cancellation.some(t => /devolvemos tu \$1/.test(t)));
});
test('value stack: anchored values, named bonuses, total above price', () => {
  assert.ok(p.stack.items.length >= 5 && p.stack.bonuses.length >= 3);
  for (const b of p.stack.bonuses) assert.match(b.name, /^Bonus \d · /);
  const total = [...p.stack.items, ...p.stack.bonuses].reduce((n, x) => n + x.value, 0);
  assert.ok(total * 100 > p.offer.introductoryPriceCents * 100);
});
test('the five objections are answered', () => {
  const qs = p.objections.items.map(([q]) => q.toLowerCase()).join(' ');
  for (const o of ['tiempo', 'intenté', 'mayor', 'caro', 'no sé nada']) assert.ok(qs.includes(o), o);
});
test('no fluency or guaranteed-raise promises; calculator keeps its disclaimer', () => {
  for (const bad of ['garantizamos', 'serás fluido', 'hablarás fluido', 'aumento garantizado', 'te garantizamos']) assert.ok(!all.includes(bad), bad);
  assert.match(p.costOfInaction.disclaimer, /no garantiza/);
});
test('invented social proof is always tagged as an example', () => {
  for (const x of [...p.socialProof.stats, ...p.socialProof.testimonials]) assert.equal(typeof x.example, 'boolean');
  assert.equal(typeof p.socialProof.showExamples, 'boolean');
});
