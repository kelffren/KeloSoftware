// Guardian: quick performance gate. 10k capabilities in a child process; thresholds are generous (CI runners vary)
// and only catch order-of-magnitude regressions. Full 100..1M table: `npm run bench` in packages/kelo-core.
import { execFileSync } from 'node:child_process';
const out = execFileSync(process.execPath, ['--expose-gc', 'packages/kelo-core/bench/scale-run.mjs', '10000', 'memory'], { encoding: 'utf8', timeout: 120000 });
const r = JSON.parse(out.trim().split('\n').pop());
const LIMITS = { startupMs: 3000, searchP95Ms: 50, resolveP95Us: 2000, heapAfterRegisterMb: 200 };
const problems = [];
if (r.startupMs > LIMITS.startupMs) problems.push(`startup ${r.startupMs} ms > ${LIMITS.startupMs}`);
if (r.search.p95Ms > LIMITS.searchP95Ms) problems.push(`search p95 ${r.search.p95Ms} ms > ${LIMITS.searchP95Ms}`);
if (r.resolve.p95Us > LIMITS.resolveP95Us) problems.push(`resolve p95 ${r.resolve.p95Us} us > ${LIMITS.resolveP95Us}`);
if (r.heapAfterRegisterMb > LIMITS.heapAfterRegisterMb) problems.push(`heap ${r.heapAfterRegisterMb} MB > ${LIMITS.heapAfterRegisterMb}`);
if (r.concurrency.failed || r.skewed.failed) problems.push('executions failed');
if (r.final.loaded > 256) problems.push(`loaded ${r.final.loaded} > module cache 256`);
if (r.concurrency.peakExecuting > 64) problems.push(`peak executing ${r.concurrency.peakExecuting} > limit 64`);
console.log(`scale quick: N=${r.N} startup ${r.startupMs} ms, search p95 ${r.search.p95Ms} ms, resolve p95 ${r.resolve.p95Us} us, heap ${r.heapAfterRegisterMb} MB, registered/loaded/executing ${r.final.registered}/${r.final.loaded}/${r.final.executing}`);
if (problems.length) { console.error('SCALE CHECK FAILED\n' + problems.map(p => ' - ' + p).join('\n')); process.exit(1); }
console.log('scale check OK');
