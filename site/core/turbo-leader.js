// One leader per browser profile. Web Locks when present; otherwise a short lease.
export function createLeader({ id, storage, locks, now = Date.now, ttl = 4000 } = {}) {
  const self = String(id || 'tab');
  let leader = false;
  let holding = null;
  function read() {
    try { return storage?.get() || null; } catch { return null; }
  }
  function tick(time = now()) {
    if (locks?.request) return leader;
    const current = read();
    if (!current || time - current.at > ttl || current.id === self) {
      storage?.set({ id: self, at: time });
      leader = true;
    } else leader = false;
    return leader;
  }
  function claim() {
    if (locks?.request && !holding) {
      holding = locks.request('kelo-turbo-leader', () => new Promise(() => { leader = true; }));
      return;
    }
    tick();
  }
  return { claim, tick, isLeader: () => leader };
}
