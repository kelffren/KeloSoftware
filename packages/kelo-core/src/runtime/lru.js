// Bounded LRU map. onEvict lets the owner release resources (e.g. a capability module's release()).
export function createLru({ max = 64, onEvict } = {}) {
  if (!Number.isInteger(max) || max < 1) throw new RangeError('max must be >= 1');
  const map = new Map();
  const evict = (key, value, reason) => { try { onEvict?.(key, value, reason); } catch { /* eviction hooks never throw outward */ } };
  return {
    get(key) {
      if (!map.has(key)) return undefined;
      const value = map.get(key);
      map.delete(key); map.set(key, value); // refresh recency
      return value;
    },
    has: (key) => map.has(key),
    set(key, value) {
      if (map.has(key)) map.delete(key);
      map.set(key, value);
      while (map.size > max) { const [k, v] = map.entries().next().value; map.delete(k); evict(k, v, 'capacity'); }
    },
    delete(key) { if (!map.has(key)) return false; const v = map.get(key); map.delete(key); evict(key, v, 'delete'); return true; },
    clear() { for (const [k, v] of [...map]) { map.delete(k); evict(k, v, 'clear'); } },
    keys: () => [...map.keys()],
    get size() { return map.size; },
  };
}
