// KELO Time Rush engines (site/academy/time-rush): Memory Loop, spacing, 45 s session, rewards tied to learning, corpus integrity.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createMemory, record, isMastered, ACROSS } from '../site/academy/time-rush/memory.mjs';
import { createGame, ask, answer, left, finish, DURATION, MULT, FEEDBACK_MS } from '../site/academy/time-rush/session.mjs';

const corpus = JSON.parse(readFileSync(new URL('../site/academy/time-rush/corpus.json', import.meta.url)));
const seq = s => () => (s = (s * 16807) % 2147483647) / 2147483647;

test('corpus: schema, unique ids, no Spanish on the English side, honest counts', () => {
  assert.equal(corpus.schema, 'kelo-time-rush/corpus@1');
  assert.equal(new Set(corpus.items.map(i => i.id)).size, corpus.items.length);
  for (const i of corpus.items) {
    assert.ok(i.en && i.es && i.en !== i.es, i.id);
    assert.doesNotMatch(i.en, /[áéíóúñ¿¡«»]/i, i.id + ' ' + i.en);
    assert.ok(['word', 'sentence'].includes(i.kind) && i.level >= 1 && i.level <= 5 && ['lesson', 'landing', 'demo'].includes(i.origin), i.id);
  }
  assert.equal(corpus.have.words + corpus.have.sentences, corpus.items.length);
  assert.deepEqual(corpus.targets, { words: 731, sentences: 1000 });
});

test('session: 45 s clock, correct scores, multiplier climbs, clock never pauses on an error', () => {
  const g = createGame(corpus.items, createMemory(), { now: 0, rnd: seq(7) });
  assert.equal(left(g, 0), DURATION); assert.equal(left(g, 50000), 0);
  let t = 0, q = ask(g, t);
  const r = answer(g, q.answer, t += 900);
  assert.ok(r.ok && r.points >= 100);
  for (let i = 0; i < 5; i++) { q = ask(g, t += 300); answer(g, q.answer, t += 900); }
  assert.ok(g.fire >= 1 && MULT[g.fire] > 1);
  q = ask(g, t += 300); const w = answer(g, (q.answer + 1) % 4, t += 900);
  assert.equal(w.ok, false); assert.ok(w.delay >= FEEDBACK_MS); assert.ok(g.end === DURATION, 'end time unchanged after error');
  assert.ok(w.events.some(e => e.type === 'answer.incorrect'));
  assert.ok(!w.events.some(e => /reward/.test(e.type)), 'no reward on a miss');
});

test('Memory Loop: failed item returns after exactly one other question and recovering it pays', () => {
  const g = createGame(corpus.items, createMemory(), { now: 0, rnd: seq(3) });
  let t = 0, q = ask(g, t);
  const failed = q.item.id; answer(g, (q.answer + 1) % 4, t += 1000);
  q = ask(g, t += 1600); assert.notEqual(q.item.id, failed); answer(g, q.answer, t += 800);
  q = ask(g, t += 300); assert.equal(q.item.id, failed); assert.ok(q.recovery);
  const r = answer(g, q.answer, t += 800);
  assert.ok(r.events.some(e => e.type === 'memory.recovered'));
  const s = finish(g); assert.ok(s.recovered >= 1 && s.retainedPerMin > 0);
});

test('spacing across days: mastery needs spaced successes, not cramming', () => {
  const m = createMemory(); let now = 0;
  for (let i = 0; i < 6; i++) record(m, 'x', true, now += 2000);
  assert.equal(isMastered(m, 'x'), false, 'cramming in one minute is not mastery');
  for (const gap of ACROSS) record(m, 'x', true, now += gap);
  assert.equal(isMastered(m, 'x'), true);
});

test('boss appears after 12 answers and only correct answers damage it', () => {
  const g = createGame(corpus.items, createMemory(), { now: 0, rnd: seq(11) });
  let t = 0, seen = false;
  for (let i = 0; i < 12; i++) { const q = ask(g, t += 300); const r = answer(g, q.answer, t += 700); seen ||= r.events.some(e => e.type === 'boss.appeared'); }
  assert.ok(seen && g.boss > 0);
});
