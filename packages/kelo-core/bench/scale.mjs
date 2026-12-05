// Runs scale-run.mjs for each catalog size in its own process and prints a Markdown table.
// Usage: node bench/scale.mjs [sizes=100,1000,10000,100000,1000000] [modes=memory,index] [maxOldSpaceMb=6144]
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';

const sizes = (process.argv[2] ?? '100,1000,10000,100000,1000000').split(',').map(Number);
const modes = (process.argv[3] ?? 'memory,index').split(',');
const maxOld = process.argv[4] ?? '6144';
const script = fileURLToPath(new URL('./scale-run.mjs', import.meta.url));
const rows = [];
for (const mode of modes) for (const n of sizes) {
  try {
    const out = execFileSync(process.execPath, ['--expose-gc', `--max-old-space-size=${maxOld}`, script, String(n), mode], { encoding: 'utf8', timeout: 20 * 60 * 1000, maxBuffer: 1 << 24 });
    const row = JSON.parse(out.trim().split('\n').pop());
    rows.push(row);
    console.error(`ok ${mode} ${n}`);
  } catch (e) {
    rows.push({ N: n, mode, error: String(e.message).split('\n')[0].slice(0, 300) });
    console.error(`FAIL ${mode} ${n}: ${String(e.message).split('\n')[0]}`);
  }
}
fs.mkdirSync(new URL('./results/', import.meta.url), { recursive: true });
fs.writeFileSync(new URL('./results/latest.json', import.meta.url), JSON.stringify(rows, null, 1));
const line = (r) => r.error ? `| ${r.mode} | ${r.N.toLocaleString('en')} | FAILED: ${r.error} ||||||||||` :
  `| ${r.mode} | ${r.N.toLocaleString('en')} | ${r.startupMs} | ${r.heapAfterRegisterMb} | ${r.heapPerCapabilityBytes} | ${r.search.p50Ms} / ${r.search.p95Ms} | ${r.resolve.p50Us} / ${r.resolve.p95Us} | ${r.discoverTop5.p50Ms} | ${r.concurrency.throughputPerSec} / ${r.skewed.throughputPerSec} | ${r.concurrency.implementationsImported} / ${r.skewed.implementationsImported} | ${r.concurrency.peakExecuting} | ${r.final.registered} / ${r.final.loaded} / ${r.final.executing} | ${r.rssEndMb} |`;
console.log('| modo | N | arranque ms | heap MB tras registrar | bytes/capacidad | búsqueda p50/p95 ms | resolución p50/p95 µs | discover top-5 p50 ms | ejecuciones/s (cíclico / 80-20) | imports de implementación (cíclico / 80-20) | pico ejecutando | registradas / cargadas / ejecutando | RSS final MB |');
console.log('|---|---|---|---|---|---|---|---|---|---|---|---|---|');
for (const r of rows) console.log(line(r));
