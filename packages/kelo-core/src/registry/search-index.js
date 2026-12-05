// Inverted index over compact capability records. Holds no implementations and no schemas.
import { normalizeText, tokenize } from '../text.js';

const NAME_WEIGHT = 3;
const CATEGORY_WEIGHT = 2;
const BODY_WEIGHT = 1;

function encodeCursor(offset) { return offset > 0 ? String(offset) : null; }
function decodeCursor(cursor) { const n = Number.parseInt(String(cursor ?? '0'), 10); return Number.isFinite(n) && n > 0 ? n : 0; }

export function createSearchIndex() {
  /** @type {object[]} compact records; position = ordinal */
  const records = [];
  /** @type {Map<string, number[]>} token -> packed (ordinal * 4 + weight), ascending by ordinal. Packing halves memory. */
  const postings = new Map();
  /** @type {Map<string, number[]>} category -> ordinals */
  const byCategory = new Map();
  const removed = new Set();
  let sortedIds = null; // lazily built for id-prefix browsing

  function addPosting(token, ordinal, weight) {
    let list = postings.get(token);
    if (!list) { list = []; postings.set(token, list); }
    list.push(ordinal * 4 + weight);
  }

  function add(record) {
    const ordinal = records.length;
    records.push(record);
    const seen = new Map();
    for (const t of tokenize(`${record.id.replace(/[.-]/g, ' ')} ${record.name}`)) seen.set(t, NAME_WEIGHT);
    for (const t of tokenize(record.category)) if (!seen.has(t)) seen.set(t, CATEGORY_WEIGHT);
    for (const t of tokenize(`${record.description} ${(record.tags ?? []).join(' ')}`, 48)) if (!seen.has(t)) seen.set(t, BODY_WEIGHT);
    for (const [t, w] of seen) addPosting(t, ordinal, w);
    const cat = normalizeText(record.category);
    let list = byCategory.get(cat);
    if (!list) { list = []; byCategory.set(cat, list); }
    list.push(ordinal);
    sortedIds = null;
    return ordinal;
  }

  function remove(ordinal) { removed.add(ordinal); sortedIds = null; }

  function idPrefixOrdinals(prefix) {
    if (!sortedIds) {
      sortedIds = [];
      for (let i = 0; i < records.length; i++) if (!removed.has(i)) sortedIds.push(i);
      sortedIds.sort((a, b) => (records[a].id < records[b].id ? -1 : records[a].id > records[b].id ? 1 : 0));
    }
    let lo = 0, hi = sortedIds.length;
    while (lo < hi) { const mid = (lo + hi) >> 1; if (records[sortedIds[mid]].id < prefix) lo = mid + 1; else hi = mid; }
    const out = [];
    for (let i = lo; i < sortedIds.length && records[sortedIds[i]].id.startsWith(prefix); i++) out.push(sortedIds[i]);
    return out;
  }

  /**
   * @param {{ text?: string, category?: string, idPrefix?: string, status?: string[], limit?: number, cursor?: string|null, accept?: (record: object) => boolean }} q
   * accept: optional extra filter (latest-version dedupe, permissions...).
   */
  function search(q = {}) {
    const limit = Math.max(1, Math.min(200, q.limit ?? 20));
    const offset = decodeCursor(q.cursor);
    const category = q.category ? normalizeText(q.category) : null;
    const statuses = q.status ? new Set(q.status) : null;
    const accept = (ordinal) => {
      if (removed.has(ordinal)) return false;
      const r = records[ordinal];
      if (category && normalizeText(r.category) !== category) return false;
      if (statuses && !statuses.has(r.status)) return false;
      if (q.idPrefix && !r.id.startsWith(q.idPrefix)) return false;
      return q.accept ? q.accept(r) : true;
    };
    const tokens = q.text ? tokenize(q.text, 16) : [];
    let ranked;
    if (tokens.length) {
      const scores = new Map();
      // rarest tokens first; skip tokens absent from the catalog
      const lists = tokens.map(t => postings.get(t)).filter(Boolean).sort((a, b) => a.length - b.length);
      for (const list of lists) for (let i = 0; i < list.length; i++) { const o = list[i] >> 2; scores.set(o, (scores.get(o) ?? 0) + (list[i] & 3)); }
      const hits = [];
      for (const [ordinal, score] of scores) if (accept(ordinal)) hits.push([ordinal, score]);
      hits.sort((a, b) => b[1] - a[1] || (records[a[0]].id < records[b[0]].id ? -1 : 1));
      ranked = hits;
    } else {
      const base = q.idPrefix ? idPrefixOrdinals(q.idPrefix) : category ? (byCategory.get(category) ?? []) : null;
      const hits = [];
      if (base) { for (const o of base) if (accept(o)) hits.push([o, 0]); }
      else for (let o = 0; o < records.length; o++) if (accept(o)) hits.push([o, 0]);
      ranked = hits;
    }
    const page = ranked.slice(offset, offset + limit).map(([o, score]) => ({ ...records[o], score }));
    return { items: page, total: ranked.length, nextCursor: offset + limit < ranked.length ? encodeCursor(offset + limit) : null };
  }

  return {
    add, remove, search,
    record: (ordinal) => (removed.has(ordinal) ? undefined : records[ordinal]),
    categories: () => [...byCategory.entries()].map(([name, list]) => ({ name, count: list.filter(o => !removed.has(o)).length })),
    stats: () => ({ records: records.length - removed.size, tokens: postings.size }),
  };
}
