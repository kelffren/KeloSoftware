// KELO Time Rush · Adaptive Memory Engine (pure, no DOM). Origin: V5.1 queue + blueprint v0.7 «Adaptive Memory Engine».
// Per item: correct, errors, streak, seen, last (ms), due (ms), stage. In-session: an error comes back after exactly ONE
// different question (Memory Loop); a correct answer is spaced 3, 7, 15, 30 questions; across days 10 min, 1 d, 3 d, 7 d.
// Intervals are the founder's hypotheses (documented), not validated science.
export const IN_SESSION = [3, 7, 15, 30];
export const ACROSS = [10 * 60e3, 24 * 3600e3, 3 * 24 * 3600e3, 7 * 24 * 3600e3];
export const MASTERY_STAGE = 3; // ≥3 spaced successes, at least one after ≥10 min → «dominada»

export function createMemory(saved = {}) { return { items: { ...(saved.items || {}) } }; }
const blank = () => ({ correct: 0, errors: 0, streak: 0, seen: 0, last: 0, due: 0, stage: 0, spaced: 0 });
export const stateOf = (m, id) => m.items[id] || blank();
export const isMastered = (m, id) => { const s = m.items[id]; return !!s && s.stage >= MASTERY_STAGE && s.spaced >= 1; };

/** Records an answer. Returns {recovered, review} so rewards can be tied to real learning events. */
export function record(m, id, ok, now = Date.now()) {
  const s = { ...stateOf(m, id) }, wasFailed = s.streak === 0 && s.errors > 0, review = s.seen > 0 && now - s.last >= ACROSS[0];
  s.seen++;
  if (ok) {
    s.correct++; s.streak++;
    if (review) s.spaced++;
    s.stage = Math.min(ACROSS.length, s.stage + (review || s.stage === 0 ? 1 : 0));
    s.due = now + ACROSS[Math.max(0, s.stage - 1)];
  } else { s.errors++; s.streak = 0; s.stage = Math.max(0, s.stage - 1); s.due = now; }
  s.last = now; m.items[id] = s;
  return { recovered: ok && wasFailed, review: ok && review, mastered: isMastered(m, id) };
}

/**
 * Session scheduler. queue: {id → {at, failed}} in question numbers.
 * Order: 1) in-session due (failed first), 2) overdue across days (weakest first), 3) new items in level order
 * (at most `maxNew` new before reviewing again), 4) anything not just shown. Never repeats the item just shown.
 */
export function createSession(items, memory, { level = 1, maxNew = 4, rnd = Math.random } = {}) {
  return { items, memory, level, maxNew, rnd, n: 0, queue: {}, last: null, introduced: 0 };
}
export function next(ss, now = Date.now()) {
  const { items, memory, queue, last } = ss, byId = id => items.find(x => x.id === id);
  const due = Object.entries(queue).filter(([id, q]) => q.at <= ss.n && id !== last).sort((a, b) => (b[1].failed - a[1].failed) || (a[1].at - b[1].at));
  if (due.length) return byId(due[0][0]);
  const open = items.filter(x => x.id !== last && !(x.id in queue) && x.level <= ss.level + 1);
  const overdue = open.filter(x => memory.items[x.id] && memory.items[x.id].due <= now)
    .sort((a, b) => weakness(memory, b.id) - weakness(memory, a.id) || memory.items[a.id].due - memory.items[b.id].due);
  const fresh = open.filter(x => !memory.items[x.id]).sort((a, b) => a.level - b.level || rank(a) - rank(b));
  const newOk = ss.introduced - Math.floor(ss.n / 3) < ss.maxNew;
  if (overdue.length && (!newOk || ss.rnd() < 0.6)) return overdue[0];
  if (fresh.length && newOk) { ss.introduced++; return fresh[Math.floor(ss.rnd() * Math.min(3, fresh.length))]; }
  if (overdue.length) return overdue[0];
  const rest = items.filter(x => x.id !== last && !(x.id in queue));
  return (rest.length ? rest : items.filter(x => x.id !== last))[Math.floor(ss.rnd() * Math.max(1, (rest.length || items.length - 1)))];
}
const rank = x => (x.origin === 'demo' ? 1 : 0); // real course content first; prototype demo words only fill the gap
export const weakness = (m, id) => { const s = m.items[id]; return s ? s.errors * 2 - s.streak - s.stage : 0; };

/** Call after each answer to schedule the in-session return. */
export function answered(ss, id, ok) {
  ss.n++; ss.last = id;
  const s = stateOf(ss.memory, id);
  ss.queue[id] = ok ? { at: ss.n + IN_SESSION[Math.min(IN_SESSION.length - 1, Math.max(0, s.streak - 1))], failed: false } : { at: ss.n + 1, failed: true };
  // in-session «correct» entries only matter while the item is still fragile
  if (ok && s.streak >= 2) delete ss.queue[id];
}

// Near-synonym guard: «¿Puedes repetirlo?» vs «¿Me lo puede repetir, por favor?» are both right answers to "Can you repeat
// that?". Compare 5-letter stems of content words (≥4 letters) on BOTH sides; if half of the shorter set overlaps, skip it.
const STOP = new Set(['este', 'esta', 'para', 'como', 'pero', 'with', 'that', 'this', 'have', 'from', 'your', 'what', 'tengo', 'eres', 'estoy']);
export const stems = t => new Set(String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z' ]+/g, ' ').split(/\s+/).filter(w => w.length >= 4 && !STOP.has(w)).map(w => w.slice(0, 5)));
const close = (a, b) => { const A = stems(a), B = stems(b); if (!A.size || !B.size) return false; let k = 0; for (const x of A) if (B.has(x)) k++; return k / Math.min(A.size, B.size) >= 0.5; };
export const tooSimilar = (a, b) => close(a.es, b.es) || close(a.en, b.en);

/** Distractors from the same kind and nearby level, never the answer itself nor a near-synonym of it. */
export function distractors(items, target, n = 3, rnd = Math.random) {
  const all = items.filter(x => x.id !== target.id && x.kind === target.kind && x.es !== target.es && x.en !== target.en);
  const clean = all.filter(x => !tooSimilar(x, target));
  const pool = clean.length >= n ? clean : all;
  const near = pool.filter(x => Math.abs(x.level - target.level) <= 1);
  const src = near.length >= n ? near : pool;
  const out = []; const copy = [...src];
  while (out.length < n && copy.length) out.push(copy.splice(Math.floor(rnd() * copy.length), 1)[0]);
  return out;
}
