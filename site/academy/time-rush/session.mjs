// KELO Time Rush · Session engine (pure, no DOM, no audio). Origin: SUPERNOVA (energy, reels, boss, shield, perfect)
// + V5.1 Overdrive (multiplier ladder, Memory Loop, adaptive level). Every reward is caused by a REAL learning event
// (a correct answer, a recovered error, a spaced review, a mastered item). The clock never pauses.
import { createSession, next, answered, record, distractors, isMastered } from './memory.mjs';

export const DURATION = 45000, FEEDBACK_MS = 1500, NEXT_MS = 220, PERFECT_MS = 1400;
export const MULT = [1, 1.5, 2, 3, 4, 5], NEED = [3, 3, 4, 5, 5, Infinity];
export const TIERS = ['CALENTANDO', 'ENCENDIDO', 'FIRE COMBO', 'ON FIRE', 'INFERNO', 'SUPERNOVA'];
export const MODES = ['TRADUCE AL ESPAÑOL', 'TRADUCE AL INGLÉS', 'ESCUCHA Y ELIGE'];
export const LUCKY_P = 0.12; // variable reward — only ever on a correct answer, never on a miss

export function createGame(items, memory, { now = 0, audio = true, rnd = Math.random } = {}) {
  return { items, memory, rnd, audio, ss: createSession(items, memory, { rnd }), start: now, end: now + DURATION,
    running: true, score: 0, hits: 0, total: 0, fire: 0, streak: 0, best: 0, energy: 0, shield: false, boss: 0,
    reels: [false, false, false], level: 1, recent: [], recovered: 0, reviews: 0, perfects: 0, mastered: [], newSeen: 0,
    q: null, events: [] };
}
export const left = (g, now) => Math.max(0, g.end - now);

/** Next question: item, mode, options (ids), correct index. */
export function ask(g, now) {
  g.ss.level = g.level;
  const item = next(g.ss, Date.now()), qd = g.ss.queue[item.id];
  let mode = qd?.failed ? 0 : g.ss.n % 3 === 2 ? 2 : g.ss.n % 3 === 1 ? 1 : 0; // recovery always in the easiest direction
  if (mode === 2 && !g.audio) mode = 1;
  const opts = [item, ...distractors(g.items, item, 3, g.rnd)];
  for (let i = opts.length - 1; i > 0; i--) { const j = Math.floor(g.rnd() * (i + 1)); [opts[i], opts[j]] = [opts[j], opts[i]]; }
  if (!g.memory.items[item.id]) g.newSeen++;
  g.q = { item, mode, options: opts, answer: opts.indexOf(item), shown: now, recovery: !!qd?.failed, golden: g.total > 0 && g.total % 9 === 0 };
  return g.q;
}

/** Applies an answer; returns {ok, points, events[]} — the FX/audio layers only react to these events. */
export function answer(g, index, now) {
  const q = g.q, ok = index === q.answer, ev = [];
  if (!g.running || !q) return { ok: false, points: 0, events: ev };
  if (now >= g.end) { finish(g); return { ok: false, points: 0, events: [{ type: 'time.up' }] }; }
  g.total++;
  const mem = record(g.memory, q.item.id, ok, Date.now());
  answered(g.ss, q.item.id, ok);
  let points = 0;
  if (ok) {
    g.hits++; g.streak++;
    const fast = q.mode !== 2 && now - q.shown < PERFECT_MS;
    const lucky = g.rnd() < LUCKY_P;
    points = Math.round(100 * g.level * MULT[g.fire] * (q.golden ? 2 : 1) * (lucky ? 2 : 1));
    ev.push({ type: 'answer.correct', combo: g.streak, fire: g.fire });
    if (lucky) ev.push({ type: 'reward.lucky' });
    if (q.golden) ev.push({ type: 'reward.golden' });
    if (fast) { g.perfects++; points += 25; ev.push({ type: 'answer.perfect' }); }
    if (mem.recovered || q.recovery) { g.recovered++; points += 50; g.shield = true; ev.push({ type: 'memory.recovered' }); }
    if (mem.review) { g.reviews++; points += 30; ev.push({ type: 'memory.review' }); }
    if (mem.mastered && !g.mastered.includes(q.item.id)) { g.mastered.push(q.item.id); points += 200; ev.push({ type: 'mastery.earned', item: q.item }); }
    if (g.streak >= NEED[g.fire]) { g.fire++; g.streak = 0; ev.push({ type: 'combo.up', fire: g.fire }); }
    g.reels[q.mode] = true;
    if (g.reels.every(Boolean)) { g.reels = [false, false, false]; points += 300; ev.push({ type: 'reward.triple' }); }
    if (++g.energy >= 10) { g.energy = 0; points += 500; ev.push({ type: 'reward.supernova' }); }
    if (g.boss) { g.boss = Math.max(0, g.boss - 20); ev.push({ type: 'boss.hit', hp: g.boss }); if (!g.boss) { points += 500; ev.push({ type: 'boss.defeated' }); } }
  } else {
    g.streak = 0;
    if (g.shield) { g.shield = false; ev.push({ type: 'shield.used' }); }
    else if (g.fire) { g.fire--; ev.push({ type: 'combo.down', fire: g.fire }); }
    ev.push({ type: 'answer.incorrect', item: q.item });
  }
  if (g.total === 12) { g.boss = 100; ev.push({ type: 'boss.appeared' }); }
  g.score += points;
  g.recent.push({ ok, t: now - q.shown }); if (g.recent.length > 6) g.recent.shift();
  const acc = g.recent.filter(x => x.ok).length / g.recent.length;
  if (g.recent.length === 6 && acc >= 0.83 && g.recent.reduce((s, x) => s + x.t, 0) / 6 < 3500 && g.level < 5) { g.level++; g.recent = []; ev.push({ type: 'level.up', level: g.level }); }
  else if (g.recent.length >= 4 && acc < 0.6 && g.level > 1) { g.level--; g.recent = []; }
  ev.forEach(e => g.events.push(e.type));
  return { ok, points, events: ev, delay: ok ? NEXT_MS : FEEDBACK_MS };
}
export function finish(g) { g.running = false; g.q = null; return summary(g); }
export function summary(g) {
  const min = DURATION / 60000;
  return { score: g.score, hits: g.hits, total: g.total, accuracy: g.total ? g.hits / g.total : 0, recovered: g.recovered, reviews: g.reviews,
    perfects: g.perfects, mastered: g.mastered.length, newSeen: g.newSeen,
    // proxy of «conocimiento retenido por minuto»: correct answers that prove memory (recovered errors + spaced reviews + masteries)
    retainedPerMin: +((g.recovered + g.reviews + g.mastered.length) / min).toFixed(1) };
}
export { isMastered };
