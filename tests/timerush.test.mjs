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
import { spin, applySpin, createDarkState, openChest, streakStatus, playDay, saveStreak, fakeBoard, planFlash, dayNum, SPIN_COST, CHEST_COST, SAVE_COST, JACK, LDW, P, WINS, WELCOME, CHEST_GOAL, welcomeSpin, tierOf, addProgress, chestLeft, chainBonus, hatTrick, pickGoals, checkGoals, GOALS, rankInfo, START_COINS, MAX_MULT, chestPoints, readyCount, slotTick, CHEST_PTS } from '../site/academy/time-rush/modes/dark.mjs';
import * as X from '../site/academy/time-rush/modes/dark.mjs';
import { createMetrics, recordSession, recordOneMore, recordVisit, rates } from '../site/academy/time-rush/modes/metrics.mjs';
import { distractors, tooSimilar } from '../site/academy/time-rush/memory.mjs';
const fixed = (...v) => { let i = 0; return () => v[i++ % v.length]; };

test('dark spin: near-miss shows two sevens and the third one short', () => {
  const s = spin(fixed(0.5, 0.1, 0.1, 0.0, 0.1, 0.9), { ok: true }); // no jackpot, win (2 picks), base 20, near (0.1 < P.near), no surprise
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
  assert.ok(Math.abs(sim.j / 4000 - P.jackpot) < 0.012 && sim.n / 4000 <= P.near + 0.02 && sim.n > 100);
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
  assert.ok(saveStreak(st, d0 + 3 * D)); assert.equal(st.coins, START_COINS - SAVE_COST); assert.equal(playDay(st, d0 + 3 * D), 3);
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

// ───────── Modo Dark v2 (t81u): diagnóstico «aburre en 10-30 s» → top 10 ─────────
test('welcome prize: big, labelled, mega tier, pays +150 and funds the chest bar at once', () => {
  const w = welcomeSpin(); assert.equal(w.kind, 'welcome'); assert.equal(w.payout, WELCOME); assert.equal(w.tier, 'mega'); assert.deepEqual(w.reels, [JACK, JACK, JACK]);
  const st = createDarkState(); const coins = applySpin(st, w); assert.equal(coins, START_COINS - SPIN_COST + WELCOME);
  addProgress(st, chestPoints(w)); assert.equal(st.chestProgress, CHEST_PTS.mega); assert.equal(chestLeft(st), CHEST_GOAL - CHEST_PTS.mega);
});
test('visible chest meter: chest points fill it, a full bar fills a slot, correct answers unlock it, ready chest opens without coins', () => {
  const st = createDarkState({ coins: 0 }); assert.equal(addProgress(st, CHEST_GOAL * 2 + 50, fixed(0.1)), 2); assert.equal(st.slots.length, 2); assert.equal(st.chestProgress, 50);
  assert.equal(readyCount(st), 0); assert.equal(openChest(st, fixed(0.1), { ready: true }), null);
  let opened = null; for (let i = 0; i < 20 && !opened; i++) opened = slotTick(st); assert.ok(opened); assert.equal(readyCount(st), 1);
  const c = openChest(st, fixed(0.1), { ready: true }); assert.ok(c && st.slots.length === 1 && st.coins === c.coins);
  assert.equal(openChest(st, fixed(0.1), { ready: true }), null);
  assert.equal(chestPoints({ kind: 'lose', payout: 6, tier: 'small' }), 0, 'payline crumbs do not fill the chest');
});
test('celebration scale has 4 levels that follow the prize', () => {
  assert.deepEqual([10, 40, 100, 250].map(p => tierOf(p, 'win')), ['small', 'medium', 'big', 'mega']); assert.equal(tierOf(5, 'jackpot'), 'mega');
  const seen = new Set(); let x = 9; const r = () => (x = (x * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 400; i++) seen.add(spin(r, { ok: i % 6 !== 0 }).tier);
  assert.ok(seen.size >= 3, [...seen].join());
  assert.ok(new Set(WINS.map(w => w[0])).size >= 4 && Math.abs(WINS.reduce((s, w) => s + w[1], 0) - 1) < 1e-9);
});
test('near-miss never sits next to a big payout (it contradicted itself)', () => {
  let x = 5; const r = () => (x = (x * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 6000; i++) { const z = spin(r, { ok: true, bonus: i % 3 ? 1 : 3 }); if (z.near) assert.ok(z.payout < 75); }
});
test('chain rounds pay a growing bonus, capped; hat-trick on the 3rd round of the day, once', () => {
  assert.deepEqual([0, 1, 2, 3, 9].map(chainBonus), [0, 200, 400, 600, 1000]);
  const st = createDarkState(), d = Date.UTC(2026, 11, 8, 15);
  assert.deepEqual([hatTrick(st, d), hatTrick(st, d + 1e3), hatTrick(st, d + 2e3), hatTrick(st, d + 3e3)], [false, false, true, false]); assert.equal(st.slots.length, 1); assert.ok(st.slots[0].r >= 1);
  assert.equal(hatTrick(st, d + 864e5), false); assert.equal(st.todayN, 1);
});
test('session goals: one easy, one medium, one hard; checked against the shared engine counters; each completes once', () => {
  const goals = pickGoals(() => 0); assert.equal(goals.length, 3); assert.ok(GOALS.every(t => t.length >= 2));
  assert.deepEqual(checkGoals(goals, { hits: 8, perfects: 0, fire: 0, recovered: 0, score: 0 }).map(x => x.id), ['h8']);
  assert.deepEqual(checkGoals(goals, { hits: 8, perfects: 0, fire: 0, recovered: 0, score: 0 }), []);
  assert.equal(checkGoals(goals, { hits: 20, perfects: 5, fire: 3, recovered: 2, score: 9000 }).length, 2); assert.ok(goals.every(x => x.done));
});
test('live rank: gap to the next simulated player shrinks as the score grows', () => {
  const a = rankInfo(500, 3000, 4), b = rankInfo(1200, 3000, 4); assert.ok(a.rank >= b.rank); assert.ok(a.gap > 0 && b.gap >= 0 && b.gap < a.gap + 1);
  assert.equal(rankInfo(99999, 3000, 4).rank, 1); assert.equal(rankInfo(99999, 3000, 4).gap, 0);
});
test('golden word and golden final round multiply the payout (capped at MAX_MULT), only on correct/final spins', () => {
  const base = spin(fixed(0.5, 0.1, 0.1, 0.0, 0.9, 0.9), { ok: true }).payout;
  assert.equal(spin(fixed(0.5, 0.1, 0.1, 0.0, 0.9, 0.9), { ok: true, bonus: 5 }).payout, base * 5);
  assert.equal(spin(fixed(0.5, 0.1, 0.1, 0.0, 0.9, 0.9), { ok: true, bonus: 99 }).payout, base * MAX_MULT);
});

// ───────── Modo Dark v3 (t82u): las 49 funciones ─────────
const day0 = Date.UTC(2026, 11, 8, 15), DY = 864e5;
const R = seed => { let x = seed; return () => (x = (x * 16807) % 2147483647) / 2147483647; };
test('n.º 11 pity: the jackpot chance grows with dry spins and is certain on the 25th', () => {
  assert.equal(X.jackpotChance(P.jackpot, 0), P.jackpot); assert.ok(X.jackpotChance(P.jackpot, 10) > P.jackpot); assert.equal(X.jackpotChance(P.jackpot, X.PITY - 1), 1);
  const st = createDarkState(); const r = R(3); let longest = 0, dry = 0;
  for (let i = 0; i < 3000; i++) { const s = spin(r, { ok: i % 3 !== 0, dry: st.dry }); applySpin(st, s); dry = s.kind === 'jackpot' ? 0 : dry + 1; longest = Math.max(longest, dry); }
  assert.ok(longest < X.PITY, longest);
});
test('n.º 13 stars, n.º 24 hot reels, n.º 33 paylines', () => {
  assert.equal(X.starsOf({ score: 9000, recovered: 0, hits: 9, total: 10 }), 2); assert.equal(X.starsOf({ score: 9000, recovered: 1, hits: 9, total: 10 }), 3); assert.equal(X.nextStar(3000), 5000);
  assert.equal(X.heat({ fire: 0, streak: 0 }), 0); assert.equal(X.heat({ fire: 4, streak: 3 }), 1);
  const avg = hot => { const r = R(8); let s = 0; for (let i = 0; i < 3000; i++) s += spin(r, { ok: true, hot }).payout; return s / 3000; };
  assert.ok(avg(1) > avg(0) * 1.2, 'hot reels pay more');
  const r = R(4); let lit = 0, crumbs = 0; for (let i = 0; i < 2000; i++) { const s = spin(r, { ok: false, lines: true }); lit += s.lines.some(Boolean); crumbs += s.kind === 'lose' && s.linePay > 0; assert.equal(s.lines.length, 5); }
  assert.ok(lit / 2000 > 0.75, 'almost every spin lights a line'); assert.ok(crumbs > 0);
});
test('n.º 14 freezer + n.º 23 milestones + n.º 35 in-page reminder + n.º 37 welcome-back', () => {
  const st = createDarkState(); for (let i = 0; i < 10; i++) X.earnFreeze(st); assert.equal(st.freezes, 2);
  playDay(st, day0); playDay(st, day0 + DY); assert.equal(X.applyFreezes(st, day0 + 3 * DY), 1); assert.equal(playDay(st, day0 + 3 * DY), 3); assert.equal(st.freezes, 1);
  assert.deepEqual(X.streakMilestone(st), { days: 3, rarity: 1, badge: 'Llama 3' }); assert.equal(X.streakMilestone(st), null);
  const rem = X.streakReminder(st, day0 + 4 * DY); assert.ok(rem && rem.streak === 3 && rem.ms > 0); assert.equal(X.streakReminder(st, day0 + 4 * DY + 1000), null, 'once a day');
  assert.equal(X.returnBonus(st, day0 + 4 * DY), null); assert.deepEqual(X.returnBonus(st, day0 + 9 * DY), { away: 6, coins: 1800, rarity: 1 });
});
test('n.º 15 cliffhanger, n.º 16 words in danger, n.º 38 garden, n.º 39 prestige (learning state is only read)', () => {
  const mem = createMemory(), items = corpus.items.slice(0, 6); let t = day0;
  for (const it of items.slice(0, 3)) for (let k = 0; k < 4; k++) record(mem, it.id, true, t += ACROSS[1] + 1);
  record(mem, items[3].id, true, t);
  const snap = JSON.stringify(mem);
  const cl = X.cliffhanger(mem, items, isMastered); assert.ok(cl && cl.en === items[3].en && cl.left >= 1);
  const gd = X.garden(mem, items, isMastered, t); assert.equal(gd.length, 3); assert.ok(X.garden(mem, items, isMastered, t + 30 * DY).every(x => !x.lit), 'overdue gems go dark');
  assert.ok(X.dangerWords(mem, items, t + 8 * DY).length >= 1);
  assert.equal(JSON.stringify(mem), snap, 'dark helpers never write the memory');
  const st = createDarkState(); assert.equal(X.prestige(st, 49), false); assert.equal(X.prestige(st, 50), true); assert.equal(X.prestigeMult(st), 1.1); assert.equal(X.canPrestige(st, 99), false);
});
test('n.º 17 interrupted round, n.º 20 daily challenge, n.º 21 share grid, n.º 22 ghost, n.º 40 85 % zone', () => {
  const st = createDarkState(); assert.equal(X.savePending(st, 3000, day0), null); assert.ok(X.savePending(st, 18000, day0)); assert.equal(X.pendingOffer(st, day0 + 1000).left, 18000); assert.equal(X.pendingOffer(st, day0 + 2 * DY), null);
  const c = X.dailyChallenge(dayNum(day0)); assert.deepEqual(c, X.dailyChallenge(dayNum(day0)), 'same for everybody'); assert.ok(c.hits >= 10 && c.hits <= 16);
  assert.ok(X.challengeDone(c, { hits: 20, total: 21 })); assert.ok(!X.challengeDone(c, { hits: 20, total: 40 }));
  const g = X.shareGrid(['ok', 'bad', 'rec', 'ok'], { hits: 3, total: 4, recovered: 1, stars: 2 }, dayNum(day0)); assert.match(g, /🟩🟥🟨🟩/); assert.match(g, /★★☆/); assert.doesNotMatch(g, /[a-z]{4,}\s=\s/);
  assert.equal(X.ghostAt([0, 100, 300], 1), 100); assert.equal(X.ghostAt([0, 100, 300], 99), 300); assert.equal(X.ghostAt(null, 3), 0);
  assert.equal(X.zoneOf(['ok', 'ok']), null); assert.ok(X.zoneOf(['ok', 'ok', 'ok', 'ok', 'ok', 'bad', 'ok', 'ok']).inZone); assert.ok(!X.zoneOf(['bad', 'bad', 'ok', 'bad']).inZone);
});
test('n.º 18 weekly league with relegation zone; n.º 43 fabricated «one step» board; n.º 44 named rival', () => {
  const st = createDarkState(), lg = X.leagueState(st, day0); assert.equal(lg.tier, 0);
  const b = X.leagueBoard(lg, lg.week, 0.5); assert.equal(b.length, X.LEAGUE_SIZE); assert.equal(b.filter(x => x.zone === 'down').length, X.RELEGATE); assert.equal(b.find(x => x.you).zone, 'down');
  lg.pts = 1e7; const next = X.leagueState(st, day0 + 7 * DY); assert.equal(next.tier, 1); assert.equal(next.last, 1); assert.equal(next.pts, 0);
  const tb = X.tightBoard(fakeBoard(2000, 3000, 4), () => 0.5), me = tb.find(x => x.you), above = tb[me.rank - 2]; assert.ok(above.score - me.score > 0 && above.score - me.score <= 90 && above.tight);
  const rv = X.rivalPlan(3000, 7); assert.ok(rv.name && rv.avatar && rv.target >= 1800); assert.equal(X.rivalScore(rv, 0), 0); assert.equal(X.rivalScore(rv, 45000), rv.target);
});
test('n.º 19 path with bosses, n.º 29 season pass, n.º 26 cascade, n.º 25 word reels', () => {
  const st = createDarkState(); let r = X.pathAdvance(st, 39); assert.equal(r.node, 4); assert.deepEqual(r.bosses, []); r = X.pathAdvance(st, 1); assert.deepEqual(r.bosses, [5]);
  const p = X.passAdd(st, X.PASS_XP * 10, day0); assert.equal(p.level, 10); assert.equal(p.rewards.length, 10); assert.ok(p.rewards[4].chest && p.rewards[9].skin);
  assert.equal(X.passAdd(st, 1e6, day0).level, X.PASS_LEVELS); assert.equal(X.passAdd(st, 0, Date.UTC(2027, 1, 3)).level, 0, 'new season');
  assert.equal(X.cascadeNext(0, 900, true), 1); assert.equal(X.cascadeNext(3, 900, true), 4); assert.equal(X.cascadeNext(4, 900, true), 4); assert.equal(X.cascadeNext(2, 2000, true), 0); assert.equal(X.cascadeNext(2, 500, false), 0);
  const s0 = createDarkState({ coins: 100 }); applySpin(s0, { payout: 0, kind: 'lose' }, { free: true }); assert.equal(s0.coins, 100, 'cascade spin is free');
  assert.ok(X.wordFits('cat') && !X.wordFits('Nice to meet you.'));
});
test('n.º 27 boosters, n.º 28 slots (overflow), n.º 47 visible odds + legendary pity, n.º 46 dust, n.º 45 album', () => {
  const st = createDarkState({ coins: 300 }); assert.equal(X.buyBoosters(st, ['shield', 'start2', 'boost5']), null); assert.deepEqual(X.buyBoosters(st, ['shield']), ['shield']); assert.equal(st.coins, 150);
  for (let i = 0; i < X.SLOTS; i++) assert.ok(!X.earnChest(st, () => 0.1).overflow); assert.ok(X.earnChest(st, () => 0.1).overflow); assert.equal(st.coins, 150 + X.OVERFLOW);
  const p = createDarkState(); const seen = []; for (let i = 0; i < X.LEGEND_PITY; i++) seen.push(X.rollRarity(p, () => 0.1)); assert.equal(seen.at(-1), 3, 'legendary on the 20th'); assert.equal(X.pityLeft(p), X.LEGEND_PITY);
  assert.ok(Math.abs(X.RARITY.reduce((s, r) => s + r[1], 0) - 1) < 1e-9);
  const d = createDarkState(); assert.equal(X.addBadge(d, 'As dorado', 'épica'), 'new'); assert.equal(X.addBadge(d, 'As dorado', 'legendaria'), 'dust'); assert.equal(d.dust, 100); assert.ok(X.craft(d, 'Diamante KELO')); assert.equal(d.dust, 0); assert.equal(X.craft(d, 'Dado de fuego'), false);
  const a = createDarkState(); assert.equal(X.albumAdd(a, '🍒'), null); assert.equal(X.albumAdd(a, '🍋'), 'Serie Frutas'); assert.equal(X.albumAdd(a, '🍋'), null); assert.ok(a.badges.includes('Serie Frutas'));
});
test('n.º 31 daily wheel with near-miss, n.º 32 double or nothing, n.º 34 lives, n.º 36 happy hour, n.º 48 skins, n.º 49 smart pause', () => {
  const st = createDarkState(); const w = X.spinWheel(st, R(2), day0); assert.ok(w && X.WHEEL[w.i] === w.prize); assert.equal(X.spinWheel(st, R(2), day0 + 1000), null, 'once a day');
  let nears = 0; for (let i = 0; i < 400; i++) { const s = createDarkState(); const z = X.spinWheel(s, R(i + 5), day0); nears += z.near; if (z.near) assert.ok(Math.abs(z.i - X.TOP) === 1); } assert.ok(nears > 100, nears);
  const dn = createDarkState({ coins: 500 }); const r1 = X.doubleOrNothing(dn, 200, () => 0.1); assert.deepEqual([r1.win, dn.coins], [true, 700]); X.doubleOrNothing(dn, 900, () => 0.9); assert.equal(dn.coins, 0); assert.equal(X.doubleOrNothing(dn, 100, () => 0.1), null);
  const lv = createDarkState({ coins: 1000 }); for (let i = 0; i < X.LIVES; i++) assert.ok(X.useLife(lv, day0)); assert.equal(X.useLife(lv, day0), false);
  assert.equal(X.livesNow(lv, day0 + X.LIFE_MS + 5), 1); assert.ok(X.nextLifeMs(lv, day0 + X.LIFE_MS + 5) > 0); assert.ok(X.refillLives(lv, day0 + X.LIFE_MS + 5)); assert.equal(lv.lives, X.LIVES); assert.equal(lv.coins, 1000 - X.REFILL);
  const hh = createDarkState(); assert.equal(X.happyHour(hh, day0), null); const at = new Date(2026, 11, 8, 19, 10).getTime(); for (let i = 0; i < 3; i++) X.noteHour(hh, at);
  assert.ok(X.happyHour(hh, at).active); assert.ok(!X.happyHour(hh, at + 3 * 3600e3).active && X.happyHour(hh, at + 3 * 3600e3).startsIn > 0);
  const sk = createDarkState({ coins: 100 }); assert.equal(X.buySkin(sk, 'espacio'), false); sk.coins = 5000; assert.ok(X.buySkin(sk, 'espacio')); assert.equal(X.skinSym(sk, '🍒', X.SKINS.clasico.sym), '🚀'); assert.equal(X.skinSym(sk, JACK, X.SKINS.clasico.sym), JACK);
  const pz = createDarkState(); for (let i = 0; i < 9; i++) X.earnFreeze(pz); assert.ok(!X.pauseOffer(pz)); X.earnFreeze(pz); assert.ok(X.pauseOffer(pz));
});
test('v3 economy: a fast bot no longer opens a chest per answer; an average player earns ~1 chest every 1-2 rounds', () => {
  const r = R(21); const pts = (n, acc) => { const st = createDarkState(); let p = CHEST_PTS.mega + 2 * 80; for (let i = 0; i < n; i++) { const s = spin(r, { ok: r() < acc, lines: true, dry: st.dry }); applySpin(st, s); p += chestPoints(s); } return p; };
  let human = 0, bot = 0; for (let k = 0; k < 500; k++) { human += pts(20, 0.75); bot += pts(46, 0.7); }
  human /= 500 * CHEST_GOAL; bot /= 500 * CHEST_GOAL; assert.ok(human > 0.4 && human < 1, human); assert.ok(bot < 2, bot);
});
test('metrics: visits, rounds per visit and visit length per mode', () => {
  const m = createMetrics(), v = {};
  recordVisit(m, v, 'dark', 0, 'start'); recordSession(m, 'dark', { total: 10, hits: 8, recovered: 0, reviews: 0, mastered: 0 }, 45000); recordVisit(m, v, 'dark', 45000, 'end');
  recordVisit(m, v, 'dark', 50000, 'start'); recordSession(m, 'dark', { total: 10, hits: 8, recovered: 0, reviews: 0, mastered: 0 }, 45000); recordVisit(m, v, 'dark', 95000, 'end');
  const d = rates(m.dark); assert.equal(d.visits, 1); assert.equal(d.perVisit, 2); assert.ok(Math.abs(d.visitMin - 95000 / 60000) < 1e-9);
});

test('ui (t83u): Apple layer is linked, animates only transform/opacity, respects reduced motion, DOBLE O NADA lives in the coin row', () => {
  const dir = '../site/academy/time-rush/';
  const html = readFileSync(new URL(dir + 'index.html', import.meta.url), 'utf8');
  const css = readFileSync(new URL(dir + 'ui-apple.css', import.meta.url), 'utf8');
  assert.ok(html.indexOf('ui-apple.css') > html.indexOf('time-rush.css'), 'ui-apple.css loads after the base sheet');
  for (const [, name, body] of css.matchAll(/@keyframes\s+([\w-]+)\s*\{((?:[^{}]*\{[^{}]*\})*)\s*\}/g))
    for (const [, props] of body.matchAll(/\{([^{}]*)\}/g))
      for (const decl of props.split(';').filter(d => d.trim())) assert.match(decl.trim().split(':')[0], /^(transform|opacity)$/, `@keyframes ${name} animates only transform/opacity`);
  assert.match(css, /prefers-reduced-motion:reduce/); assert.match(css, /safe-area-inset-bottom/);
  assert.match(html, /class="dk-only dk-bar">.*id="dkDouble"[^>]*><\/button><\/div>/, 'double sits inside the coin row');
  assert.doesNotMatch(html, /class="dk-only dk-double"/, 'no longer absolute over the stage');
});

import { proposito, leerBucle, fechaClave } from '../site/academy/time-rush/rush-loop.mjs';
test('bucle: propósito en 5 s según estado real', () => {
  assert.match(proposito({}).titulo, /Árbol/);
  assert.match(proposito({ best: 1800, mastered: 3, total: 139, rondas: 2 }).titulo, /3 de 139/);
  assert.match(proposito({ best: 9, mastered: 139, total: 139, rondas: 5 }).titulo, /dominado/);
  assert.equal(leerBucle('basura').rondas, 0);
  assert.match(fechaClave(new Date(2026, 11, 15)), /^2026-12-15$/);
});
import { comboMeta } from '../site/academy/time-rush/rush-loop.mjs';
import { NEED as NEED2, MULT as MULT2 } from '../site/academy/time-rush/session.mjs';
test('bucle: meta de combo visible y sonido principal sin oscilador', () => {
  assert.match(comboMeta(0, 0, NEED2, MULT2), /3 aciertos más y subes a ×1\.5/);
  assert.match(comboMeta(5, 0, NEED2, MULT2), /máximo/);
  const audio = readFileSync(new URL('../site/academy/time-rush/audio.mjs', import.meta.url), 'utf8');
  for (const f of ['correct_', 'streak', 'matchOk', 'goalReached', 'unlock']) assert.ok(audio.includes(f), f);
  assert.doesNotMatch(audio, /case 'correct': \{[^}]*note\(/);
});
import { casiLogro, proximoDesbloqueo } from '../site/academy/time-rush/rush-loop.mjs';
test('bucle: casi-logro y próximo desbloqueo', () => {
  assert.match(casiLogro({ score: 1700, best: 1800, rondas: 4, mastered: 4 }), /100 puntos|1 ronda|1 para/);
  assert.equal(proximoDesbloqueo(0).id, 'bronce');
  assert.equal(proximoDesbloqueo(4).faltan, 1);
  assert.equal(proximoDesbloqueo(99), null);
});
import { misionDelDia, registrarRonda, rachaTexto, estadoVacio } from '../site/academy/time-rush/rush-loop.mjs';
test('bucle: misión del día y racha persistente por días seguidos', () => {
  let s = estadoVacio();
  s = registrarRonda(s, { hits: 7, score: 1800 }, '2026-12-14');
  assert.equal(s.racha, 1);
  s = registrarRonda(s, { hits: 5, score: 900 }, '2026-12-15');
  assert.equal(s.racha, 2); assert.equal(s.rondas, 2);
  s = registrarRonda(s, { hits: 1, score: 100 }, '2026-12-15');
  assert.equal(s.racha, 2, 'mismo día no infla la racha');
  assert.match(rachaTexto(s, '2026-12-16'), /en juego/);
  const m = misionDelDia(s, '2026-12-15'); assert.ok(m.meta > 0 && m.progreso <= m.meta);
});
test('bucle: Árbol visible al terminar con enlace al mapa', () => {
  const html = readFileSync(new URL('../site/academy/time-rush/index.html', import.meta.url), 'utf8');
  assert.ok(html.includes('../../arbol-palabras/') && html.includes('rlPalabras'));
  const game = readFileSync(new URL('../site/academy/time-rush/game.mjs', import.meta.url), 'utf8');
  assert.ok(game.includes('arbolPalabras') && game.includes("registrarAcierto(q.item.en,'Time Rush',15)"));
});
test('bucle: UI sin solapes y botones ≥44px', () => {
  const css = readFileSync(new URL('../site/academy/time-rush/rush-loop.css', import.meta.url), 'utf8');
  assert.ok(css.includes('padding:8px 10px 10px 94px') && css.includes('.tr-modebtn{min-height:44px}'));
  assert.ok(css.includes('.rl-laurel'));
});
test('bucle: accesibilidad e intocables', () => {
  const css = readFileSync(new URL('../site/academy/time-rush/rush-loop.css', import.meta.url), 'utf8');
  assert.ok(css.includes(':focus-visible') && css.includes('prefers-reduced-motion'));
  const html = readFileSync(new URL('../site/academy/time-rush/index.html', import.meta.url), 'utf8');
  assert.ok(html.includes('prueba-45.js') && html.includes('data-inicio="#start"'), '?prueba=45 intacto');
  assert.ok(html.includes('kelo-arbol-bus.js') && html.includes('pvp.mjs'), 'bus y PvP intactos');
});

import { faceZones, dentroDeZona, xLibre } from '../site/academy/time-rush/fx.mjs';
test('ciclo9: confeti con zona de exclusión de la cara (Guardián)', () => {
  const zonas = faceZones([{ left: 129, top: 114, width: 132, height: 176 }, { left: 0, top: 0, width: 0, height: 0 }]);
  assert.equal(zonas.length, 1, 'retratos ocultos no crean zona');
  assert.ok(dentroDeZona(195, 150, zonas) && !dentroDeZona(40, 150, zonas));
  let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 500; i++) { const x = xLibre(rnd, 390, zonas); assert.ok(x <= zonas[0].x0 || x >= zonas[0].x1, 'nace fuera: ' + x); }
  const fx = readFileSync(new URL('../site/academy/time-rush/fx.mjs', import.meta.url), 'utf8');
  assert.ok(fx.includes('setFaceGuard') && fx.includes('zonasVivas()'), 'exclusión viva en el loop');
});
test('ciclo9: toast sin tapar botones y sin duplicar el aviso del Árbol', () => {
  const css = readFileSync(new URL('../site/academy/time-rush/rush-loop.css', import.meta.url), 'utf8');
  assert.match(css, /--kelo-toast-bottom:calc\(92px/, 'carril del toast sobre OTRA RONDA/Terminar');
  assert.ok(css.includes('.portada-toast{pointer-events:none'), 'toast campana no bloquea');
  const game = readFileSync(new URL('../site/academy/time-rush/game.mjs', import.meta.url), 'utf8');
  assert.doesNotMatch(game, /KeloArbolBus\?\.celebrar/, 'sin toast duplicado al terminar: manda la tarjeta rlArbol');
  assert.ok(game.includes("setFaceGuard([$('trHero'), $('trBuddy'), $('trEndBuddy')])"));
});

import { cruzadoHoy } from '../site/academy/time-rush/rush-loop.mjs';
test('ciclo10: portada refleja progreso cruzado del bus', () => {
  const p = proposito({ best: 0, mastered: 0, total: 139, rondas: 0, encendidas: 1 });
  assert.match(p.titulo, /1\/721 encendidas/); // ciclo13: etiqueta oficial única assert.doesNotMatch(p.titulo, /primera ronda/);
  assert.match(proposito({ best: 900, mastered: 2, total: 139, rondas: 3, encendidas: 15 }).detalle, /15\/721 encendidas/);
  const game = readFileSync(new URL('../site/academy/time-rush/game.mjs', import.meta.url), 'utf8');
  assert.ok(game.includes('KeloArbolBus?.estado') && game.includes('kelo-arbol:cambio'), 'lee el bus por su API y en vivo');
  assert.ok(game.includes('de ${corpus.length} dominadas'), 'ciclo13: el X de 139 se etiqueta dominadas, nunca encendidas');
});
test('ciclo10: misión del día cuenta lo cruzado de hoy', () => {
  let s = estadoVacio();
  s.bus = { fechaBase: '2026-12-14', baseEnc: 0, basePts: 0, ultEnc: 0, ultPts: 0, ultFecha: '2026-12-14' };
  const cz = cruzadoHoy(s, { descubiertas: 2, puntosTotales: 40 }, '2026-12-15'); // BE+HELLO en Word hoy
  assert.equal(cz.encendidasHoy, 2); assert.equal(cz.puntosHoy, 40);
  const m = misionDelDia(cz.estado, '2026-12-15', cz);
  assert.ok(m.progreso >= 1 && /🌳\+2 encendidas hoy/.test(m.texto), m.texto);
  const cz2 = cruzadoHoy(cz.estado, { descubiertas: 2, puntosTotales: 40 }, '2026-12-16');
  assert.equal(cz2.encendidasHoy, 0, 'mañana la base se reinicia sin inventar');
  const nuevo = cruzadoHoy(estadoVacio(), { descubiertas: 5, puntosTotales: 90 }, '2026-12-15');
  assert.equal(nuevo.encendidasHoy, 0, 'primera vez: no se inventa pasado');
  assert.equal(nuevo.encendidas, 5);
});

import { shouldNotifyVoiceFail } from '../site/academy/time-rush/audio.mjs';
test('ciclo11: aviso TTS solo sin voz de verdad y descartable', () => {
  assert.equal(shouldNotifyVoiceFail({ hasSynth: false }), true);
  assert.equal(shouldNotifyVoiceFail({ voices: 0, error: 'synthesis-failed' }), true);
  assert.equal(shouldNotifyVoiceFail({ voices: 12, error: 'interrupted' }), false, 'iPhone con voces: no estorba');
  assert.equal(shouldNotifyVoiceFail({ voices: 12, error: 'canceled' }), false);
  assert.equal(shouldNotifyVoiceFail({ voices: 12, error: 'timeout' }), false);
  const game = readFileSync(new URL('../site/academy/time-rush/game.mjs', import.meta.url), 'utf8');
  assert.ok(game.includes('voiceNoteDismissed') && game.includes('wireVoiceNotes'));
  assert.doesNotMatch(game, /voiceNote[\s\S]{0,200}setTimeout/, 'persistente: sin auto-ocultado');
  const html = readFileSync(new URL('../site/academy/time-rush/index.html', import.meta.url), 'utf8');
  assert.match(html, /Toca aquí para cerrar/);
});
test('ciclo11: tercio inferior compactado, botones ≥44px, sin osciladores nuevos', () => {
  const css = readFileSync(new URL('../site/academy/time-rush/rush-loop.css', import.meta.url), 'utf8');
  assert.match(css, /\.tr-answers button\{min-height:92px/);
  assert.match(css, /@media \(max-height:700px\)/, 'pantallas bajas revierten');
  assert.match(css, /\.tr-stop\{min-height:48px\}/);
  const audio = readFileSync(new URL('../site/academy/time-rush/audio.mjs', import.meta.url), 'utf8');
  assert.ok(audio.includes('lingo/assets/sfx'), 'familia oficial de sonidos');
});
test('ciclo12: toast del bus nunca sobre la cara ni botones; dock resultado sin solape', () => {
  const game = readFileSync(new URL('../site/academy/time-rush/game.mjs', import.meta.url), 'utf8');
  assert.ok(game.includes('vigilarToastBus') && game.includes('rectsProtegidos'), 'guardián observa el toast del bus');
  assert.ok(game.includes("'-240px'"), 'sin carril libre el toast sale de pantalla, no tapa la cara');
  assert.ok(game.includes('montarDockResultado'), 'mapa+otra ronda viven en el dock');
  const css = readFileSync(new URL('../site/academy/time-rush/rush-loop.css', import.meta.url), 'utf8');
  assert.match(css, /\.rl-dock\{position:sticky;bottom:0/, 'dock pegado abajo');
  assert.match(css, /\.rl-dock #again\{position:static/, 'OTRA RONDA ya no flota sobre Ver mi Árbol');
  assert.match(css, /--kelo-toast-top/, 'carril inicial para el bus nuevo');
  const html = readFileSync(new URL('../site/academy/time-rush/index.html', import.meta.url), 'utf8');
  assert.ok(html.includes('id="rlDock"') && html.includes('id="rlMapa"'));
  const portada = readFileSync(new URL('../site/academy/time-rush/portada.css', import.meta.url), 'utf8');
  assert.match(portada, /\.portada-lede \{[^}]*font-size: 23\.5px/, '«Aprende inglés» libre del brazo');
});
import { encendidasOficiales, etiquetaEncendidas } from '../site/academy/time-rush/rush-loop.mjs';
test('ciclo13: una sola cifra oficial X/721 (la raíz no infla el conteo)', () => {
  const m = {}; for (const w of ['be','the','today','hi','is']) m[w] = { t: 1, pts: 25 };
  const raw = JSON.stringify({ v: 2, m });
  assert.equal(encendidasOficiales({ descubiertas: 5 }, raw), 3, '5 descubiertas − 2 raíz = 3/721');
  assert.equal(encendidasOficiales({ descubiertas: 19 }, JSON.stringify({ m: { hi: { t: 1 }, is: { t: 1 } } })), 17, 'caso auditoría: 19 → 17/721 como el Árbol');
  assert.equal(encendidasOficiales({ encendidas: 17, descubiertas: 17, raizDescubiertas: 2 }, raw), 17, 'bus ciclo12: encendidas ya oficiales, sin doble resta');
  assert.equal(encendidasOficiales({ descubiertas: 0 }, null), 0);
  assert.equal(encendidasOficiales({}, 'basura'), 0, 'sin estado legible no inventa');
  assert.equal(etiquetaEncendidas(17), '17/721 encendidas');
  const game = readFileSync(new URL('../site/academy/time-rush/game.mjs', import.meta.url), 'utf8');
  assert.ok(!game.includes('descubiertas || 0} encendidas'), 'descubiertas jamás etiquetadas encendidas');
  assert.ok(game.includes('frases más'), 'chips ocultos se cuentan, no se esconden');
});
test('ciclo14: meta visible en juego (misión + X/721), tercio inferior con propósito', () => {
  const html = readFileSync(new URL('../site/academy/time-rush/index.html', import.meta.url), 'utf8');
  assert.ok(html.includes('id="rlMeta"'), 'tira de meta en la pantalla de juego');
  const game = readFileSync(new URL('../site/academy/time-rush/game.mjs', import.meta.url), 'utf8');
  assert.ok(game.includes('pintarMetaJuego') && game.includes('Misión de hoy ${m.progreso}/${m.meta}'));
  const css = readFileSync(new URL('../site/academy/time-rush/rush-loop.css', import.meta.url), 'utf8');
  assert.match(css, /\.rl-meta\{margin:auto/, 'meta anclada abajo: sin aire muerto');
});

test('ciclo16: Batalla PvP, Modo RPG y Árbol visibles en portada con nombre real', () => {
  const html = readFileSync(new URL('../site/academy/time-rush/index.html', import.meta.url), 'utf8');
  const jugar = html.indexOf('id="start"');
  const modos = html.indexOf('rl-modos');
  const proposito = html.indexOf('rlProposito');
  assert.ok(jugar > -1 && modos > jugar && modos < proposito, 'los 3 modos van justo bajo JUGAR, antes del scroll');
  assert.ok(html.includes('id="portadaBatalla"') && html.includes('Batalla PvP'));
  assert.ok(html.includes('href="../../rpg/"') && html.includes('Modo RPG'));
  assert.ok(html.includes('href="../../arbol-palabras/"') && html.includes('Árbol'));
  assert.ok(!html.includes('<span>Mi personaje</span>'), 'nada de nombres que esconden el modo');
  const pvp = readFileSync(new URL('../site/academy/time-rush/pvp.mjs', import.meta.url), 'utf8');
  assert.ok(pvp.includes("'#portadaBatalla'") && pvp.includes("'#portadaRetar'"), 'ambas entradas abren el Coliseo PvP');
});
