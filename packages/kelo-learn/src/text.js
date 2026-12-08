// Text helpers shared by every exercise that compares what the learner typed or built with the expected answer.
// Pure functions: no DOM, safe in Node tests.

/**
 * Normalises a sentence for comparison: lower case, no accents, curly quotes → straight, no punctuation,
 * single spaces. "My car WON’T start!" → "my car won't start".
 * @param {string} s
 * @returns {string}
 */
export function normalize(s) {
  return String(s ?? '')
    .normalize('NFD').replace(/\p{Diacritic}/gu, '')
    .replace(/[’‘`´]/g, "'")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}' ]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Edit distance (insertions, deletions, substitutions) between two strings. Used by dictation to accept a
 * tiny typo ("redy" for "ready") while still telling the learner what was expected.
 * @param {string} a
 * @param {string} b
 */
export function levenshtein(a, b) {
  a = String(a); b = String(b);
  if (a === b) return 0;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[b.length];
}

/**
 * Deterministic shuffle (same seed → same order) so tiles do not jump between renders and tests are
 * reproducible. Never returns the original order when there are 2+ different items.
 * @template T
 * @param {T[]} items
 * @param {string} seed usually the exercise id
 * @returns {T[]}
 */
export function seededShuffle(items, seed = '') {
  let h = 2166136261;
  for (const ch of String(seed)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  const rand = () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return ((h ^= h >>> 16) >>> 0) / 4294967296; };
  const out = items.slice();
  for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
  const same = out.every((x, i) => x === items[i]);
  if (same && new Set(items).size > 1) out.push(out.shift()); // rotate once so the answer is never pre-solved
  return out;
}

/** Splits a sentence into word tiles, keeping apostrophes ("won't") and dropping final punctuation. */
export function words(sentence) {
  return String(sentence).replace(/[.,!?¿¡;:]+/g, ' ').split(/\s+/).filter(Boolean);
}
