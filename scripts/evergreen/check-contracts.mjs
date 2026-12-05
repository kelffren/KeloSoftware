// Guardian: contract compatibility. packages/kelo-core/contracts.lock.json pins the public contract of every released
// capability version. Changing input/output/permissions/effects of an existing version, or removing one, fails.
// Breaking change => publish a new version (and keep the old). Refresh the lock after review: --update
import fs from 'node:fs';
import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { toContract } from '../../packages/kelo-core/src/index.js';
import { ALL_CAPABILITIES } from './capabilities-list.mjs';

const lockPath = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../packages/kelo-core/contracts.lock.json');
const canon = (v) => Array.isArray(v) ? v.map(canon) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map(k => [k, canon(v[k])])) : v;
const hash = (m) => { const { status, ...c } = toContract(m); return crypto.createHash('sha256').update(JSON.stringify(canon(c))).digest('hex').slice(0, 16); };
const current = Object.fromEntries(ALL_CAPABILITIES.map(m => [`${m.id}@${m.version}`, { contract: hash(m), status: m.status }]).sort(([a], [b]) => (a < b ? -1 : 1)));

if (process.argv.includes('--update')) { fs.writeFileSync(lockPath, JSON.stringify(current, null, 2) + '\n'); console.log(`lock updated: ${Object.keys(current).length} contracts`); process.exit(0); }
const lock = JSON.parse(fs.readFileSync(lockPath, 'utf8'));
const problems = [];
for (const [key, entry] of Object.entries(lock)) {
  if (!current[key]) problems.push(`${key}: released version removed (deprecate it instead of deleting)`);
  else if (current[key].contract !== entry.contract) problems.push(`${key}: contract changed under the same version (publish a new version)`);
}
const added = Object.keys(current).filter(k => !lock[k]);
if (problems.length) { console.error('CONTRACT CHECK FAILED\n' + problems.map(p => ' - ' + p).join('\n')); process.exit(1); }
if (added.length) { console.error(`CONTRACT CHECK FAILED: new capability versions not in lock (run with --update and commit): ${added.join(', ')}`); process.exit(1); }
console.log(`contract check OK: ${Object.keys(lock).length} locked contracts compatible`);
