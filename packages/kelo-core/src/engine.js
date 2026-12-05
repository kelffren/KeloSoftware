// Execution Engine: KELO.execute(ref, params, ctx) -> structured result. Never throws, never rejects.
// resolve -> manifest -> status/permissions -> input schema -> idempotency -> breaker -> queue -> lazy import (LRU)
// -> deadline + AbortSignal -> output schema -> controlled retries (idempotent only) -> trace.
import { ERROR_CODES, KeloError, toErrorInfo } from './errors.js';
import { validateSchema } from './schema.js';
import { createLru } from './runtime/lru.js';
import { createBreakers } from './runtime/breaker.js';
import { createLimiter } from './runtime/queue.js';
import { runWithDeadline, sleep } from './runtime/timeout.js';
import { createIdempotencyStore } from './runtime/idempotency.js';
import { createTraceIdFactory, createTraceRing } from './trace.js';

const NO_RETRY = new Set([ERROR_CODES.ABORTED, ERROR_CODES.INVALID_INPUT, ERROR_CODES.INVALID_OUTPUT, ERROR_CODES.PERMISSION_DENIED, ERROR_CODES.CIRCUIT_OPEN, ERROR_CODES.QUEUE_FULL]);

/** "net:*" grants "net:radio-browser"; "*" grants everything. */
export function missingPermissions(required, granted) {
  if (granted === '*') return [];
  const set = new Set(granted ?? []);
  if (set.has('*')) return [];
  return required.filter(p => !set.has(p) && !set.has(`${p.split(':')[0]}:*`));
}

export function createEngine({
  registry,
  providers = null,
  concurrency = 16,
  maxQueue = 1000,
  moduleCacheSize = 64,
  breaker = {},
  idempotency = createIdempotencyStore(),
  logger = null,
  now = () => (globalThis.performance ? performance.now() : Date.now()),
  maxDepth = 8,
  defaultPermissions = [],
} = {}) {
  if (!registry) throw new TypeError('registry is required');
  const newTraceId = createTraceIdFactory();
  const traces = createTraceRing(200);
  const breakers = createBreakers(breaker);
  const limiter = createLimiter({ concurrency, maxQueue });
  const inUse = new Map();
  const pendingRelease = new Map();
  const releaseModule = (mod) => { try { mod?.release?.(); } catch { /* ignore */ } };
  const modules = createLru({
    max: moduleCacheSize,
    onEvict: (key, promise) => {
      promise.then(mod => { if (inUse.get(key)) pendingRelease.set(key, mod); else releaseModule(mod); }, () => {});
    },
  });
  let executing = 0;
  let loadsTotal = 0;
  let executionsTotal = 0;
  const log = (event) => { traces.push(event); try { logger?.(event); } catch { /* logging never breaks execution */ } };

  function loadModule(key, manifest) {
    let p = modules.get(key);
    if (!p) {
      loadsTotal++;
      p = Promise.resolve().then(() => manifest.load()).then(mod => {
        const fn = typeof mod?.run === 'function' ? mod.run : typeof mod?.default === 'function' ? mod.default : typeof mod?.default?.run === 'function' ? mod.default.run : null;
        if (!fn) throw new KeloError(ERROR_CODES.LOAD_FAILED, `${key}: module exports no run()`, { retryable: false });
        return { run: fn, release: mod.release ?? mod.default?.release };
      });
      p.catch(() => modules.delete(key)); // a failed import is not cached
      modules.set(key, p);
    }
    return p;
  }

  async function execute(ref, params = {}, ctx = {}) {
    const traceId = ctx.traceId ?? newTraceId();
    const t0 = now();
    const timings = { resolveMs: 0, queueMs: 0, loadMs: 0, runMs: 0, totalMs: 0 };
    let key = String(ref);
    let attempts = 0;
    const fail = (err) => {
      const error = toErrorInfo(err);
      timings.totalMs = now() - t0;
      log({ type: 'capability.end', traceId, parentTraceId: ctx.parentTraceId, capability: key, ok: false, code: error.code, message: error.message, attempts, timings });
      return { ok: false, error, traceId, capability: key, attempts, timings };
    };
    try {
      const depth = ctx.depth ?? 0;
      if (depth > maxDepth) return fail(new KeloError(ERROR_CODES.EXECUTION_FAILED, `nested execution deeper than ${maxDepth}`, { retryable: false }));
      const resolved = registry.resolve(ref);
      if (!resolved.ok) return fail(new KeloError(resolved.error.code, resolved.error.message, { retryable: false }));
      key = resolved.key;
      let manifest;
      try { manifest = await registry.getManifest(key); } catch (e) { return fail(new KeloError(ERROR_CODES.LOAD_FAILED, `manifest load failed: ${e?.message ?? e}`, { retryable: false })); }
      if (!manifest) return fail(new KeloError(ERROR_CODES.NOT_FOUND, `${key} has no manifest`, { retryable: false }));
      timings.resolveMs = now() - t0;
      if (manifest.status === 'disabled') return fail(new KeloError(ERROR_CODES.DISABLED, `${key} is disabled`));
      const missing = missingPermissions(manifest.permissions, ctx.permissions ?? defaultPermissions);
      if (missing.length) return fail(new KeloError(ERROR_CODES.PERMISSION_DENIED, `missing permissions: ${missing.join(', ')}`, { details: { missing } }));
      const input = validateSchema(manifest.input, params);
      if (!input.valid) return fail(new KeloError(ERROR_CODES.INVALID_INPUT, 'input does not match schema', { details: input.errors }));
      if (manifest.effects === 'external') {
        if (!ctx.idempotencyKey) return fail(new KeloError(ERROR_CODES.IDEMPOTENCY_KEY_REQUIRED, `${key} has external effects: pass ctx.idempotencyKey`));
        const { replay, promise } = idempotency.run(`${key}:${ctx.idempotencyKey}`, () => runGuarded(manifest, key, params, ctx, traceId, t0, timings));
        const result = await promise;
        return replay ? { ...result, replayed: true } : result;
      }
      return await runGuarded(manifest, key, params, ctx, traceId, t0, timings);
    } catch (e) {
      return fail(e);
    }

    async function runGuarded(manifest, key, params, ctx, traceId, t0, timings) {
      if (!breakers.allow(key)) return fail(new KeloError(ERROR_CODES.CIRCUIT_OPEN, `${key} circuit is open after repeated failures`));
      const tq = now();
      let release;
      try { release = await limiter.acquire(ctx.signal); } catch (e) { return fail(e); }
      timings.queueMs = now() - tq;
      executing++; executionsTotal++;
      inUse.set(key, (inUse.get(key) ?? 0) + 1);
      log({ type: 'capability.start', traceId, parentTraceId: ctx.parentTraceId, capability: key });
      try {
        const maxAttempts = 1 + (manifest.idempotent ? (manifest.retry?.attempts ?? 0) : 0);
        const timeoutMs = Math.min(manifest.resources.timeoutMs, ctx.timeoutMs ?? Infinity);
        let lastError;
        while (attempts < maxAttempts) {
          attempts++;
          try {
            const tl = now();
            const mod = await loadModule(key, manifest).catch(e => { throw e instanceof KeloError ? e : new KeloError(ERROR_CODES.LOAD_FAILED, `import failed: ${e?.message ?? e}`); });
            timings.loadMs += now() - tl;
            const tr = now();
            const data = await runWithDeadline(signal => mod.run(params, {
              signal,
              traceId,
              idempotencyKey: ctx.idempotencyKey,
              log: (message, extra) => log({ type: 'capability.log', traceId, capability: key, message: String(message).slice(0, 500), extra }),
              providers: providers ? { call: (p, opts = {}) => providers.call(manifest.id, p, { signal, traceId, prefer: opts.prefer ?? ctx.provider }) } : null,
              execute: (subRef, subParams, subCtx = {}) => execute(subRef, subParams, { permissions: ctx.permissions ?? defaultPermissions, ...subCtx, signal, depth: (ctx.depth ?? 0) + 1, parentTraceId: traceId }),
            }), { timeoutMs, signal: ctx.signal });
            timings.runMs += now() - tr;
            const out = validateSchema(manifest.output, data);
            if (!out.valid) throw new KeloError(ERROR_CODES.INVALID_OUTPUT, 'output does not match schema', { details: out.errors });
            breakers.success(key);
            timings.totalMs = now() - t0;
            log({ type: 'capability.end', traceId, parentTraceId: ctx.parentTraceId, capability: key, ok: true, attempts, timings });
            return { ok: true, data, traceId, capability: key, attempts, timings };
          } catch (e) {
            lastError = e;
            const info = toErrorInfo(e);
            const canRetry = attempts < maxAttempts && !NO_RETRY.has(info.code) && !ctx.signal?.aborted && (info.retryable || (info.code === ERROR_CODES.EXECUTION_FAILED && e?.retryable !== false));
            if (!canRetry) break;
            await sleep((manifest.retry?.backoffMs ?? 100) * 2 ** (attempts - 1), ctx.signal).catch(() => {});
          }
        }
        if (toErrorInfo(lastError).code !== ERROR_CODES.ABORTED) breakers.failure(key);
        return fail(lastError);
      } finally {
        executing--;
        const n = (inUse.get(key) ?? 1) - 1;
        if (n <= 0) { inUse.delete(key); if (pendingRelease.has(key)) { releaseModule(pendingRelease.get(key)); pendingRelease.delete(key); } } else inUse.set(key, n);
        release();
      }
    }
  }

  return {
    execute,
    /** Drops a cached implementation (e.g. after a hot update). */
    unload: (key) => modules.delete(key),
    breakerState: (key) => breakers.state(key),
    recentTraces: (limit) => traces.recent(limit),
    stats: () => {
      const r = registry.stats();
      const q = limiter.stats();
      return { registered: r.versions, capabilities: r.capabilities, loaded: modules.size, executing, queued: q.queued, concurrency: q.concurrency, openCircuits: breakers.openCount(), loadsTotal, executionsTotal, idempotencyEntries: idempotency.size() };
    },
  };
}
