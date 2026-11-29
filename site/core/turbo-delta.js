// Cursor sync: inclusive (timestamp, id), dedupe, periodic full reconciliation.
// Does not persist customer rows. Callers keep authorization on the server.

export function stamp(value) {
  if (typeof value === 'number' && Number.isFinite(value)) return value > 1e12 ? value : value * 1000;
  if (typeof value === 'string' && /^\d{10,16}$/.test(value)) {
    const numeric = Number(value);
    return numeric > 1e12 ? numeric : numeric * 1000;
  }
  const parsed = Date.parse(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function createDeltaSync({ fullEvery = 60000, limit = 1000, now = Date.now } = {}) {
  let state = null;
  return {
    reset() { state = null; },
    async read(scope, fetchRows) {
      const previous = state;
      const full = !previous || previous.scope !== scope || now() - previous.fullAt >= fullEvery || !previous.rows.length;
      const cursor = full ? null : { ts: previous.rows.at(-1).ts, id: String(previous.rows.at(-1).id) };
      let rows = await fetchRows(cursor);
      let reconcile = full;
      if (!full && rows.length >= limit) {
        rows = await fetchRows(null);
        reconcile = true;
      }
      const merged = new Map();
      for (const row of reconcile ? rows : [...previous.rows, ...rows]) merged.set(String(row.id), row);
      const result = [...merged.values()]
        .sort((a, b) => stamp(a.ts) - stamp(b.ts) || String(a.id).localeCompare(String(b.id)))
        .slice(-limit);
      if (state === previous) state = { scope, rows: result, fullAt: reconcile ? now() : previous.fullAt };
      return result;
    }
  };
}
