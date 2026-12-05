// One scale run in an isolated process: node --expose-gc bench/scale-run.mjs <N> <memory|index>
import { createKelo, toIndexEntry } from '../src/index.js';
import { syntheticManifest, vocabulary, rng, CATEGORIES } from './synthetic.mjs';

const N = Number(process.argv[2]);
const mode = process.argv[3] ?? 'memory';
const gc = () => { globalThis.gc?.(); globalThis.gc?.(); };
const heapMb = () => { gc(); return +(process.memoryUsage().heapUsed / 1048576).toFixed(1); };
const rssMb = () => +(process.memoryUsage().rss / 1048576).toFixed(1);
const pct = (arr, p) => { const s = [...arr].sort((a, b) => a - b); return +s[Math.min(s.length - 1, Math.floor(s.length * p))].toFixed(3); };
const now = () => performance.now();

let loads = 0;
// simulated async I/O: yields to the event loop once, so concurrency and queueing are real
const tinyModule = { run: async (p) => { await new Promise(r => setImmediate(r)); return { text: p.text }; } };
const load = async () => { loads++; await Promise.resolve(); return tinyModule; };
const words = vocabulary();

const heap0 = heapMb();
let peakExecuting = 0, peakQueued = 0;
let kelo = null;
kelo = createKelo({ concurrency: 64, maxQueue: 100000, moduleCacheSize: 256, logger: (e) => { if (e.type === 'capability.start' && kelo) { const s = kelo.stats(); if (s.executing > peakExecuting) peakExecuting = s.executing; if (s.queued > peakQueued) peakQueued = s.queued; } } });
const tStart = now();
if (mode === 'memory') {
  for (let i = 0; i < N; i++) { const r = kelo.registry.register(syntheticManifest(i, words, load)); if (!r.ok) throw new Error(JSON.stringify(r.error)); }
} else {
  // index mode: only compact records are registered; manifests are produced lazily (stands in for shard reads)
  const lazy = async (key) => { const i = Number.parseInt(key.split('-').pop().split('@')[0], 36); return syntheticManifest(i, words, load); };
  for (let i = 0; i < N; i++) { const r = kelo.registry.registerIndexEntry(toIndexEntry(syntheticManifest(i, words, load)), lazy); if (!r.ok) throw new Error('index'); }
}
const startupMs = now() - tStart;
const heapAfterRegister = heapMb();

// search: 200 random 2-word queries (text), plus category browse and id-prefix browse
const r = rng(42);
const q = () => `${words[Math.floor(r() * 80)]} ${words[Math.floor(r() * words.length)]}`;
const searchMs = [];
let totalHits = 0;
for (let i = 0; i < 200; i++) { const t = now(); const res = kelo.search({ text: q(), limit: 20 }); searchMs.push(now() - t); totalHits += res.total; }
const catMs = [];
for (let i = 0; i < 20; i++) { const t = now(); kelo.search({ category: CATEGORIES[i % CATEGORIES.length], limit: 20 }); catMs.push(now() - t); }
const t1 = now(); kelo.search({ idPrefix: 'media.radio', limit: 20 }); const prefixFirstMs = now() - t1;
const t2 = now(); kelo.search({ idPrefix: 'media.video', limit: 20 }); const prefixWarmMs = now() - t2;

// resolution latency (versioned refs)
const resolveUs = [];
const sample = Array.from({ length: 5000 }, () => syntheticManifest(Math.floor(r() * N), words, load).id);
for (const id of sample) { const t = now(); const res = kelo.registry.resolve(`${id}@^1`); resolveUs.push((now() - t) * 1000); if (!res.ok) throw new Error('resolve ' + id); }

// discovery top-5
const discMs = [];
for (let i = 0; i < 20; i++) { const t = now(); await kelo.discover(q(), { k: 5 }); discMs.push(now() - t); }

// concurrency: 20k executions over min(N, 2000) distinct capabilities, concurrency 64, module LRU 256
const distinct = Math.min(N, 2000);
const ids = Array.from({ length: distinct }, (_, i) => syntheticManifest(Math.floor((i * N) / distinct), words, load).id);
let failed = 0;
const calls = 20000;
const t3 = now();
const results = await Promise.all(Array.from({ length: calls }, (_, i) => kelo.execute(`${ids[i % distinct]}@^1`, { text: 'x' })));
const execWallMs = now() - t3;
for (const res of results) if (!res.ok) failed++;
const execTotals = results.map(x => x.timings.totalMs);
// realistic skewed access: 80% of 20k calls hit 100 "hot" tools, 20% spread over the rest (LRU of 256 implementations)
const loadsBeforeHot = loads;
const hotIds = ids.slice(0, Math.min(100, distinct));
const t4 = now();
const hot = await Promise.all(Array.from({ length: calls }, (_, i) => kelo.execute(`${(r() < 0.8 ? hotIds[i % hotIds.length] : ids[Math.floor(r() * distinct)])}@^1`, { text: 'x' })));
const hotWallMs = now() - t4;
const hotFailed = hot.filter(x => !x.ok).length;
const hotImports = loads - loadsBeforeHot;
const stats = kelo.stats();

console.log(JSON.stringify({
  N, mode, node: process.version,
  startupMs: +startupMs.toFixed(1), heapBaselineMb: heap0, heapAfterRegisterMb: heapAfterRegister, heapPerCapabilityBytes: Math.round(((heapAfterRegister - heap0) * 1048576) / N),
  search: { queries: 200, p50Ms: pct(searchMs, 0.5), p95Ms: pct(searchMs, 0.95), maxMs: pct(searchMs, 1), avgHits: Math.round(totalHits / 200) },
  categoryBrowse: { p50Ms: pct(catMs, 0.5), p95Ms: pct(catMs, 0.95) },
  idPrefix: { firstMs: +prefixFirstMs.toFixed(2), warmMs: +prefixWarmMs.toFixed(3) },
  resolve: { samples: 5000, p50Us: pct(resolveUs, 0.5), p95Us: pct(resolveUs, 0.95) },
  discoverTop5: { p50Ms: pct(discMs, 0.5), p95Ms: pct(discMs, 0.95) },
  concurrency: { calls, distinct, concurrencyLimit: 64, wallMs: +execWallMs.toFixed(1), throughputPerSec: Math.round(calls / (execWallMs / 1000)), failed, peakExecuting, peakQueued, p95TotalMs: pct(execTotals, 0.95), implementationsImported: loadsBeforeHot },
  skewed: { calls, hotSet: hotIds.length, wallMs: +hotWallMs.toFixed(1), throughputPerSec: Math.round(calls / (hotWallMs / 1000)), failed: hotFailed, implementationsImported: hotImports },
  final: { registered: stats.registered, loaded: stats.loaded, executing: stats.executing, lazyManifestsCached: kelo.registry.stats().lazyManifestsCached },
  heapEndMb: heapMb(), rssEndMb: rssMb(),
}));
