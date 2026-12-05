import test from 'node:test';
import assert from 'node:assert/strict';
import { createKelo } from '../src/index.js';
import { manifest, delay } from './helpers.mjs';

test('execute: lazy dynamic import, structured result, trace', async () => {
  const kelo = createKelo();
  kelo.register(manifest());
  assert.equal(kelo.stats().loaded, 0, 'nothing loaded at startup');
  const r = await kelo.execute('test.echo@^1', { text: 'hola' });
  assert.equal(r.ok, true);
  assert.deepEqual(r.data, { text: 'hola' });
  assert.match(r.traceId, /\w+/);
  assert.equal(r.capability, 'test.echo@1.0.0');
  for (const k of ['resolveMs', 'queueMs', 'loadMs', 'runMs', 'totalMs']) assert.equal(typeof r.timings[k], 'number');
  assert.equal(kelo.stats().loaded, 1);
  assert.ok(kelo.engine.recentTraces().some(e => e.type === 'capability.end' && e.ok));
});

test('validation, permissions and unknown capabilities return errors, never throw', async () => {
  const kelo = createKelo();
  kelo.register(manifest({ permissions: ['net:radio'] }));
  assert.equal((await kelo.execute('test.echo', { text: 1 }, { permissions: ['net:*'] })).error.code, 'INVALID_INPUT');
  const denied = await kelo.execute('test.echo', { text: 'x' });
  assert.equal(denied.error.code, 'PERMISSION_DENIED');
  assert.deepEqual(denied.error.details.missing, ['net:radio']);
  assert.equal((await kelo.execute('test.echo', { text: 'x' }, { permissions: ['net:*'] })).ok, true);
  assert.equal((await kelo.execute('nope.nope', {})).error.code, 'NOT_FOUND');
  assert.equal((await kelo.execute('test.echo@^9', {})).error.code, 'NO_MATCHING_VERSION');
});

test('a crashing or broken capability never crashes the host', async () => {
  const kelo = createKelo();
  kelo.register(
    manifest({ id: 'bad.throws', load: async () => ({ run: () => { throw new TypeError('boom'); } }) }),
    manifest({ id: 'bad.import', load: () => import('./fixtures/does-not-exist.js') }),
    manifest({ id: 'bad.noexport', load: async () => ({ nothing: true }) }),
    manifest({ id: 'bad.output', load: async () => ({ run: () => ({ wrong: 1 }) }) }),
  );
  const codes = [];
  for (const id of ['bad.throws', 'bad.import', 'bad.noexport', 'bad.output']) codes.push((await kelo.execute(id, { text: 'x' })).error.code);
  assert.deepEqual(codes, ['EXECUTION_FAILED', 'LOAD_FAILED', 'LOAD_FAILED', 'INVALID_OUTPUT']);
  assert.equal(kelo.stats().executing, 0);
});

test('timeout and AbortSignal cancellation', async () => {
  const kelo = createKelo();
  let sawAbort = false;
  kelo.register(manifest({ id: 'slow.task', resources: { timeoutMs: 50 }, idempotent: false, load: async () => ({ run: (_p, ctx) => new Promise(res => { ctx.signal.addEventListener('abort', () => { sawAbort = true; }); setTimeout(() => res({ text: 'late' }), 500); }) }) }));
  const r = await kelo.execute('slow.task', { text: 'x' });
  assert.equal(r.error.code, 'TIMEOUT');
  assert.ok(sawAbort, 'implementation received abort');
  const ac = new AbortController();
  const p = kelo.execute('slow.task', { text: 'x' }, { signal: ac.signal, timeoutMs: 1000 });
  setTimeout(() => ac.abort(), 10);
  assert.equal((await p).error.code, 'ABORTED');
});

test('bounded concurrency and queue backpressure', async () => {
  const kelo = createKelo({ concurrency: 3, maxQueue: 5 });
  let active = 0, peak = 0;
  kelo.register(manifest({ id: 'work.unit', load: async () => ({ run: async (p) => { active++; peak = Math.max(peak, active); await delay(20); active--; return { text: p.text }; } }) }));
  const results = await Promise.all(Array.from({ length: 12 }, (_, i) => kelo.execute('work.unit', { text: String(i) })));
  assert.equal(peak, 3);
  assert.equal(results.filter(r => r.ok).length, 8);
  assert.equal(results.filter(r => !r.ok && r.error.code === 'QUEUE_FULL').length, 4);
});

test('retries only idempotent capabilities', async () => {
  const kelo = createKelo();
  let a = 0, b = 0;
  kelo.register(
    manifest({ id: 'flaky.read', idempotent: true, retry: { attempts: 2, backoffMs: 1 }, load: async () => ({ run: (p) => { if (++a < 3) throw new Error('transient'); return { text: p.text }; } }) }),
    manifest({ id: 'flaky.write', idempotent: false, load: async () => ({ run: () => { b++; throw new Error('transient'); } }) }),
  );
  const ok = await kelo.execute('flaky.read', { text: 'x' });
  assert.equal(ok.ok, true); assert.equal(ok.attempts, 3);
  const no = await kelo.execute('flaky.write', { text: 'x' });
  assert.equal(no.ok, false); assert.equal(b, 1);
});

test('external effects require idempotency key and replay the same result', async () => {
  const kelo = createKelo();
  let sends = 0;
  kelo.register(manifest({ id: 'msg.send', effects: 'external', idempotent: false, load: async () => ({ run: async (p) => { sends++; await delay(5); return { text: `sent ${p.text} #${sends}` }; } }) }));
  assert.equal((await kelo.execute('msg.send', { text: 'a' })).error.code, 'IDEMPOTENCY_KEY_REQUIRED');
  const [r1, r2] = await Promise.all([kelo.execute('msg.send', { text: 'a' }, { idempotencyKey: 'k1' }), kelo.execute('msg.send', { text: 'a' }, { idempotencyKey: 'k1' })]);
  const r3 = await kelo.execute('msg.send', { text: 'a' }, { idempotencyKey: 'k1' });
  assert.equal(sends, 1);
  assert.equal(r1.data.text, r3.data.text);
  assert.ok(r2.replayed && r3.replayed);
});

test('circuit breaker opens after repeated failures and recovers after cooldown', async () => {
  const kelo = createKelo({ breaker: { failureThreshold: 2, cooldownMs: 30 } });
  let fail = true;
  kelo.register(manifest({ id: 'ext.api', load: async () => ({ run: (p) => { if (fail) throw new Error('down'); return { text: p.text }; } }) }));
  await kelo.execute('ext.api', { text: 'x' }); await kelo.execute('ext.api', { text: 'x' });
  assert.equal((await kelo.execute('ext.api', { text: 'x' })).error.code, 'CIRCUIT_OPEN');
  fail = false;
  await delay(40);
  assert.equal((await kelo.execute('ext.api', { text: 'x' })).ok, true);
  assert.equal(kelo.engine.breakerState('ext.api@1.0.0').state, 'closed');
});

test('LRU evicts implementations and calls release when idle', async () => {
  const kelo = createKelo({ moduleCacheSize: 2 });
  const released = [];
  for (const id of ['m.one', 'm.two', 'm.three']) kelo.register(manifest({ id, load: async () => ({ run: (p) => ({ text: p.text }), release: () => released.push(id) }) }));
  for (const id of ['m.one', 'm.two', 'm.three']) await kelo.execute(id, { text: 'x' });
  await delay(1);
  assert.equal(kelo.stats().loaded, 2);
  assert.deepEqual(released, ['m.one']);
});

test('nested execute inherits permissions and is depth-limited', async () => {
  const kelo = createKelo({ maxDepth: 3 });
  kelo.register(manifest({ id: 'rec.self', load: async () => ({ run: async (p, ctx) => { const r = await ctx.execute('rec.self', p); if (!r.ok) return { text: r.error.message }; return r.data; } }) }));
  const r = await kelo.execute('rec.self', { text: 'x' });
  assert.equal(r.ok, true);
  assert.match(r.data.text, /deeper than 3/);
});
