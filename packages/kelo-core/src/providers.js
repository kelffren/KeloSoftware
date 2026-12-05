// Provider adapters: one capability (e.g. ai.generate), many swappable backends, each behind its own circuit breaker.
import { ERROR_CODES, KeloError, toErrorInfo } from './errors.js';
import { createBreakers } from './runtime/breaker.js';

/**
 * adapter: { id: string, priority?: number, available?: () => boolean, run: (params, { signal, traceId }) => Promise<data> }
 */
export function createProviderRouter({ breaker = { failureThreshold: 3, cooldownMs: 60000 } } = {}) {
  const byCapability = new Map();
  const breakers = createBreakers(breaker);
  return {
    register(capabilityId, adapter) {
      if (!adapter || typeof adapter.id !== 'string' || typeof adapter.run !== 'function') throw new TypeError('adapter needs id and run()');
      const list = byCapability.get(capabilityId) ?? [];
      if (list.some(a => a.id === adapter.id)) throw new TypeError(`adapter ${adapter.id} already registered for ${capabilityId}`);
      list.push(adapter);
      list.sort((a, b) => (b.priority ?? 0) - (a.priority ?? 0));
      byCapability.set(capabilityId, list);
    },
    unregister(capabilityId, adapterId) {
      const list = byCapability.get(capabilityId) ?? [];
      byCapability.set(capabilityId, list.filter(a => a.id !== adapterId));
    },
    list: (capabilityId) => (byCapability.get(capabilityId) ?? []).map(a => ({ id: a.id, priority: a.priority ?? 0, available: a.available ? Boolean(a.available()) : true, circuit: breakers.state(`${capabilityId}:${a.id}`).state })),
    /** Tries the preferred adapter first, then the rest by priority; skips unavailable/open-circuit ones; falls back on failure. */
    async call(capabilityId, params, { signal, traceId, prefer } = {}) {
      const list = [...(byCapability.get(capabilityId) ?? [])];
      if (prefer) list.sort((a, b) => (a.id === prefer ? -1 : b.id === prefer ? 1 : 0));
      const tried = [];
      for (const adapter of list) {
        const bkey = `${capabilityId}:${adapter.id}`;
        let available = true;
        try { available = adapter.available ? Boolean(adapter.available()) : true; } catch { available = false; }
        if (!available) { tried.push({ provider: adapter.id, skipped: 'unavailable' }); continue; }
        if (!breakers.allow(bkey)) { tried.push({ provider: adapter.id, skipped: 'circuit-open' }); continue; }
        try {
          const data = await adapter.run(params, { signal, traceId });
          breakers.success(bkey);
          return { ...data, provider: adapter.id };
        } catch (e) {
          if (signal?.aborted) throw e;
          breakers.failure(bkey);
          tried.push({ provider: adapter.id, error: toErrorInfo(e).message });
        }
      }
      if (!tried.length) throw new KeloError(ERROR_CODES.NO_PROVIDER, `no provider registered for ${capabilityId}`, { retryable: false });
      throw new KeloError(ERROR_CODES.UPSTREAM_FAILED, `all providers failed for ${capabilityId}`, { details: tried, retryable: false });
    },
  };
}
