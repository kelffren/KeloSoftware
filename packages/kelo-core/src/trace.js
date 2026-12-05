// Trace ids and a bounded in-instance trace ring (no module-level mutable state).
export function createTraceIdFactory() {
  let n = 0;
  const c = globalThis.crypto;
  return () => (c && typeof c.randomUUID === 'function' ? c.randomUUID() : `t-${Date.now().toString(36)}-${(++n).toString(36)}`);
}

export function createTraceRing(max = 200) {
  const items = [];
  return {
    push(event) { items.push(event); if (items.length > max) items.splice(0, items.length - max); },
    recent: (limit = 20) => items.slice(-limit),
  };
}
