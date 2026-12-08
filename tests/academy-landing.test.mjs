// KELO Landing Engine: config contract for /academy/trailer/ (calm 8-section page, Hormozi offer, honesty rules).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
const p = JSON.parse(await fs.readFile(new URL('../site/academy/products/english/product.json', import.meta.url), 'utf8'));
const engine = await fs.readFile(new URL('../site/academy/landing-engine/index.mjs', import.meta.url), 'utf8');
const all = JSON.stringify(p).toLowerCase();

test('eight sections, in the agreed order, each with a renderer', () => {
  assert.deepEqual(p.sectionOrder, ['hero', 'demo', 'transformation', 'steps', 'reviews', 'offer', 'faq', 'closing']);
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
test('no fluency or guaranteed-raise promises; $15 → $35 is labelled as an example', async () => {
  for (const bad of ['garantizamos', 'serás fluido', 'hablarás fluido', 'aumento garantizado', 'te garantizamos']) assert.ok(!all.includes(bad), bad);
  const t = p.transformation;
  assert.equal(t.before.rate, 15); assert.equal(t.after.rate, 35);
  assert.match(t.note, /no garantiza/); assert.ok(!/ejemplo/i.test(t.note), 'no doubled «ejemplo» next to the EJEMPLO tag');
  const sec = await fs.readFile(new URL('../site/academy/landing-engine/sections.mjs', import.meta.url), 'utf8');
  assert.match(sec, /lx-tag\.lx-tf-tag', \{ text: 'Ejemplo' \}/, 'note carries the EJEMPLO tag');
  assert.ok(!all.includes('867') && !all.includes('dejas en la mesa'), 'loss framing gone');
});
test('founder block: name and photo slot are config, quote stays within what the founder said', () => {
  assert.equal(typeof p.founder.name, 'string');
  assert.ok('photo' in p.founder);
  assert.match(p.founder.quote, /me cambió la vida/);
  assert.match(p.founder.quote, /trabajos mejores/);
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
  for (const x of P) { // round 3: same base and round-2 fixes + demo / transformation / founder / progress bar
    const s = x.r3, sum = x.base + ['F1', 'F2', 'F3', 'F4', 'F5', 'demo', 'tf', 'fundador', 'progreso'].reduce((n, k) => n + s[k], 0) + Object.values(s.persist).reduce((n, v) => n + v, 0);
    assert.equal(x.p_r3, Math.max(1, Math.min(60, sum)), x.name + ' r3');
  }
});

test('demo pool: 12+ micro-lessons, all five exercise types, each one well-formed', async () => {
  const pool = p.demo.pool, types = new Set(pool.map(x => x.type));
  assert.ok(pool.length >= 12);
  for (const t of ['listen', 'choose', 'build', 'speak', 'match']) assert.ok(types.has(t), t);
  assert.equal(new Set(pool.map(x => x.id)).size, pool.length, 'unique ids');
  for (const l of pool) {
    assert.ok(l.title && l.prompt && l.explain, l.id);
    if (l.type === 'choose') assert.ok(l.options[l.answer], l.id);
    if (l.type === 'listen') for (const v of l.variants) assert.ok(l.options[v.answer] && v.say, l.id);
    if (l.type === 'build') assert.ok(Array.isArray(l.answer) ? l.answer.length >= 2 : l.answer.split(' ').length >= 3, l.id);
    if (l.type === 'match') assert.ok(l.pairs.length >= 3, l.id);
    if (l.type === 'speak') assert.ok(l.phrase && l.meaning, l.id);
  }
  assert.equal(p.demo.lessons, 22); assert.equal(p.demo.days, p.learning.programDays);
});
test('demo sessions: 4 different types, opener is quick, never the same set twice in a row', async () => {
  const { pickSession } = await import('../site/academy/landing-engine/demo-pick.mjs');
  let last = '';
  for (let i = 0; i < 200; i++) {
    const set = pickSession(p.demo.pool, 4, last), key = set.map(x => x.id).sort().join(',');
    assert.equal(new Set(set.map(x => x.type)).size, 4);
    assert.ok(['listen', 'choose'].includes(set[0].type));
    assert.notEqual(key, last); last = key;
  }
});
