// Web Locks provide exclusive leadership; storage leases are best-effort only.
export function createLeader({ id, storage, locks, now = Date.now, ttl = 4000 } = {}) {
  const self = id == null || id === '' ? null : String(id);
  if (!Number.isFinite(ttl) || ttl <= 0) throw new RangeError('Invalid leader lease TTL');
  let leader = false, holding = null, unlock = null, generation = 0;
  function tick(time = now()) {
    if (!self || !Number.isFinite(time)) return false;
    if (locks?.request) return leader;
    leader = false;
    try {
      const current = storage?.get();
      if (!self || !storage?.set || !storage?.get) return false;
      if (!current || !Number.isFinite(current.at) || time < current.at || time - current.at >= ttl || current.id === self) {
        storage.set({ id: self, at: time });
        const confirmed = storage.get();
        leader = confirmed?.id === self && confirmed?.at === time;
      }
    } catch { leader = false; }
    return leader;
  }
  function claim() {
    if (!self) return false;
    if (!locks?.request) return tick();
    if (holding) return;
    const epoch = ++generation;
    try {
      holding = Promise.resolve(locks.request('kelo-turbo-leader', () => {
        if (epoch !== generation) return;
        leader = true;
        return new Promise(resolve => { unlock = resolve; });
      })).catch(() => {}).finally(() => {
        if (epoch === generation) { leader = false; holding = null; unlock = null; }
      });
    } catch { leader = false; holding = null; }
  }
  function release() {
    generation++;
    leader = false;
    const done = unlock;
    unlock = null;
    holding = null;
    done?.();
    // Do not delete a storage lease: another tab may already own it.
    // It expires naturally, avoiding a non-atomic delete of another owner's lease.
  }
  function isLeader() {
    if (!leader || locks?.request) return leader;
    try {
      const current = storage.get();
      const age = now() - current?.at;
      leader = current?.id === self && Number.isFinite(age) && age >= 0 && age < ttl;
    } catch { leader = false; }
    return leader;
  }
  return { claim, tick, release, isLeader };
}
