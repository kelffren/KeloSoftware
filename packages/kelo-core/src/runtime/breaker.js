// Circuit breaker per key (capability or provider). closed -> open after N consecutive failures; half-open after cooldown.
export function createBreakers({ failureThreshold = 5, cooldownMs = 30000, now = () => Date.now(), maxKeys = 10000 } = {}) {
  const states = new Map();
  const get = (key) => {
    let s = states.get(key);
    if (!s) {
      if (states.size >= maxKeys) states.delete(states.keys().next().value); // bounded memory
      s = { state: 'closed', failures: 0, openedAt: 0, probing: false };
      states.set(key, s);
    }
    return s;
  };
  return {
    /** true when a call may proceed. In half-open only one probe at a time is allowed. */
    allow(key) {
      const s = get(key);
      if (s.state === 'closed') return true;
      if (s.state === 'open' && now() - s.openedAt >= cooldownMs) { s.state = 'half-open'; s.probing = false; }
      if (s.state === 'half-open' && !s.probing) { s.probing = true; return true; }
      return false;
    },
    success(key) { const s = get(key); s.state = 'closed'; s.failures = 0; s.probing = false; },
    failure(key) {
      const s = get(key);
      s.failures += 1; s.probing = false;
      if (s.state === 'half-open' || s.failures >= failureThreshold) { s.state = 'open'; s.openedAt = now(); }
    },
    state: (key) => { const s = states.get(key); return s ? { state: s.state, failures: s.failures } : { state: 'closed', failures: 0 }; },
    openCount: () => { let n = 0; for (const s of states.values()) if (s.state !== 'closed') n++; return n; },
  };
}
