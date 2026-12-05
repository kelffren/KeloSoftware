// Guardian: every capability is valid, unique, has an existing implementation file, existing tests that mention it,
// and is documented in docs/KELO-CAPABILITIES.md. Run: node --experimental-strip-types scripts/evergreen/validate-manifests.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateManifest } from '../../packages/kelo-core/src/index.js';
import { ALL_CAPABILITIES } from './capabilities-list.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const docs = fs.readFileSync(path.join(root, 'docs/KELO-CAPABILITIES.md'), 'utf8');
const problems = [];
const seen = new Set();
for (const m of ALL_CAPABILITIES) {
  const key = `${m.id}@${m.version}`;
  for (const p of validateManifest(m)) problems.push(`${key}: ${p}`);
  if (seen.has(key)) problems.push(`${key}: duplicated`);
  seen.add(key);
  if (!fs.existsSync(path.join(root, m.entry))) problems.push(`${key}: entry file missing (${m.entry})`);
  if (!m.tests.length) problems.push(`${key}: no tests`);
  for (const t of m.tests) {
    const file = path.join(root, t);
    if (!fs.existsSync(file)) { problems.push(`${key}: test file missing (${t})`); continue; }
    if (!fs.readFileSync(file, 'utf8').includes(m.id)) problems.push(`${key}: test file ${t} never mentions ${m.id}`);
  }
  if (!docs.includes(`\`${m.id}\``)) problems.push(`${key}: not documented in docs/KELO-CAPABILITIES.md`);
}
if (problems.length) { console.error('MANIFEST CHECK FAILED\n' + problems.map(p => ' - ' + p).join('\n')); process.exit(1); }
console.log(`manifest check OK: ${ALL_CAPABILITIES.length} capabilities valid, tested and documented`);
