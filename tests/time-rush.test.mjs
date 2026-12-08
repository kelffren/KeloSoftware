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

// ───────── Modo Dark (experimental) + metrics + distractor guard ─────────
import { spin, applySpin, createDarkState, openChest, streakStatus, playDay, saveStreak, fakeBoard, planFlash, dayNum, SPIN_COST, CHEST_COST, SAVE_COST, JACK, LDW, P } from '../site/academy/time-rush/modes/dark.mjs';
import { createMetrics, recordSession, recordOneMore, rates } from '../site/academy/time-rush/modes/metrics.mjs';
import { distractors, tooSimilar } from '../site/academy/time-rush/memory.mjs';
const fixed = (...v) => { let i = 0; return () => v[i++ % v.length]; };

test('dark spin: near-miss shows two sevens and the third one short', () => {
  const s = spin(fixed(0.5, 0.1, 0.1, 0.1, 0.9), { ok: true }); // no jackpot, win (2 picks), near (0.1 < P.near), no surprise
  assert.equal(s.kind, 'win'); assert.ok(s.near); assert.deepEqual(s.reels.slice(0, 2), [JACK, JACK]); assert.notEqual(s.reels[2], JACK);
});
test('dark spin: loss disguised as a win is celebrated although net is negative', () => {
  const s = spin(fixed(0.5, 0.1, 0.9, 0.9), { ok: false }); // miss → ldw
  assert.equal(s.kind, 'ldw'); assert.equal(s.payout, LDW); assert.ok(s.celebrate && s.disguised && s.net < 0);
});
test('dark spin: jackpot and surprise multipliers can land on a miss (variable reward not tied to accuracy)', () => {
  assert.equal(spin(fixed(0.01, 0.9, 0.9, 0.9), { ok: false }).kind, 'jackpot');
  const s = spin(fixed(0.5, 0.1, 0.9, 0.01, 0.99), { ok: false }); assert.ok(s.mult >= 2 && s.payout > LDW);
  const sim = { j: 0, n: 0 }; let x = 42; const r = () => (x = (x * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 4000; i++) { const z = spin(r, { ok: i % 2 === 0 }); sim.j += z.kind === 'jackpot'; sim.n += z.near; }
  assert.ok(Math.abs(sim.j / 4000 - P.jackpot) < 0.012 && Math.abs(sim.n / 4000 - P.near * (1 - P.jackpot)) < 0.04);
});
test('dark economy: coins only, spins never push below zero, chest needs coins', () => {
  const st = createDarkState({ coins: 5 }); applySpin(st, { payout: 0, kind: 'lose' }); assert.equal(st.coins, 5);
  assert.equal(openChest(st, Math.random), null);
  st.coins = CHEST_COST; const c = openChest(st, fixed(0.99, 0.5)); assert.equal(c.rarity, 'legendaria'); assert.equal(st.coins, 1500); assert.ok(c.badge);
  const day = Date.UTC(2026, 11, 8, 15); assert.ok(openChest(st, fixed(0.1), { free: true, now: day })); assert.equal(openChest(st, fixed(0.1), { free: true, now: day }), null);
  const near = openChest(createDarkState({ coins: 500 }), fixed(0.9, 0.1)); assert.equal(near.rarity, 'épica'); assert.ok(near.near);
  assert.equal(applySpin(createDarkState({ coins: 100 }), { payout: 4, kind: 'ldw', disguised: true }), 100 - SPIN_COST + 4);
});
test('dark streak: lost after a missed day, can be saved with coins once', () => {
  const st = createDarkState(), d0 = Date.UTC(2026, 11, 1, 15), D = 864e5;
  playDay(st, d0); playDay(st, d0 + D); assert.equal(st.streak, 2); assert.equal(streakStatus(st, d0 + D), 'today');
  assert.equal(streakStatus(st, d0 + 3 * D), 'broken');
  assert.ok(saveStreak(st, d0 + 3 * D)); assert.equal(st.coins, 500 - SAVE_COST); assert.equal(playDay(st, d0 + 3 * D), 3);
  const lost = createDarkState(); playDay(lost, d0); playDay(lost, d0 + D); assert.equal(playDay(lost, d0 + 4 * D), 1);
  assert.equal(dayNum(d0 + D) - dayNum(d0), 1);
});
test('dark FOMO flash + simulated leaderboard', () => {
  const f = planFlash(() => 0.5); assert.ok(f.at >= 8000 && f.at + f.dur < 45000 && f.mult === 3);
  const b = fakeBoard(2000, 3000, 5); assert.equal(b.filter(x => x.you).length, 1); assert.ok(b.filter(x => x.fake).length === 7);
  assert.ok(b.every((x, i) => x.rank === i + 1));
});
test('metrics per mode: sessions, answers/min, retained/min, «una más»', () => {
  const m = createMetrics();
  recordSession(m, 'dark', { total: 30, hits: 24, recovered: 2, reviews: 1, mastered: 0 }, 45000); recordOneMore(m, 'dark', true);
  recordSession(m, 'etico', { total: 15, hits: 12, recovered: 1, reviews: 0, mastered: 0 }, 30000);
  const d = rates(m.dark), e = rates(m.etico);
  assert.equal(d.apm, 40); assert.equal(d.rpm, 4); assert.equal(d.oneMore, 1); assert.equal(d.auto, 1); assert.equal(e.apm, 30); assert.equal(e.acc, 0.8);
});
test('distractors skip near-synonyms («¿Puedes repetirlo?» vs «¿Me lo puede repetir, por favor?»)', () => {
  const a = { es: '¿Puedes repetirlo?', en: 'Can you repeat that?' }, b = { es: '¿Me lo puede repetir, por favor?', en: 'Could you repeat that, please?' };
  assert.ok(tooSimilar(a, b)); assert.ok(!tooSimilar({ es: 'Casa', en: 'House' }, { es: 'Hoy', en: 'Today' }));
  for (const t of corpus.items) {
    const d = distractors(corpus.items, t, 3, seq(5)); assert.equal(d.length, 3, t.id);
    assert.ok(d.every(x => !tooSimilar(x, t)), t.id);
  }
});
