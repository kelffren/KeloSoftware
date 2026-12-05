// Idempotency store for capabilities with external effects: same key -> same result, concurrent duplicates share one run.
// Bounded and TTL-based; inject a durable store (same interface) when results must survive restarts.
export function createIdempotencyStore({ ttlMs = 24 * 3600 * 1000, max = 5000, now = () => Date.now() } = {}) {
  const entries = new Map();
  const sweep = () => {
    const t = now();
    for (const [k, e] of entries) { if (e.expires <= t) entries.delete(k); else break; }
    while (entries.size > max) entries.delete(entries.keys().next().value);
  };
  return {
    /** Returns the stored (or in-flight) promise for key, or runs `start` and stores it. Failed runs are not stored. */
    run(key, start) {
      sweep();
      const hit = entries.get(key);
      if (hit && hit.expires > now()) return { replay: true, promise: hit.promise };
      const promise = Promise.resolve().then(start);
      entries.set(key, { promise, expires: now() + ttlMs });
      promise.then(result => { if (!result?.ok) entries.delete(key); }, () => entries.delete(key));
      return { replay: false, promise };
    },
    size: () => entries.size,
  };
}
