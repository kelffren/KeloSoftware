// Copies the reusable packages into site/shared/ because GitHub Pages publishes only site/.
// packages/ stays the source of truth; `--check` fails when a synced copy drifted (used by tests/academy.test.mjs).
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

export const PACKAGES = ['kelo-motion', 'kelo-assets', 'kelo-ui', 'kelo-visual', 'kelo-cinematic', 'kelo-learn'];
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SKIP = new Set(['index.d.ts']);

function files(dir, base = dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).flatMap(name => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? files(path, base) : SKIP.has(name) ? [] : [relative(base, path)];
  });
}
/** Files that ship for a package: src/, licences, NOTICE and README. */
export function packageFiles(pkg) {
  const root = join(ROOT, 'packages', pkg);
  const top = readdirSync(root).filter(n => /^(LICENSE.*|NOTICE\.md|README\.md)$/.test(n));
  return [...top, ...files(join(root, 'src'), root), ...files(join(root, 'licenses'), root)];
}
export function sync({ check = false } = {}) {
  const drift = [];
  for (const pkg of PACKAGES) {
    const wanted = new Set(packageFiles(pkg));
    const dest = join(ROOT, 'site', 'shared', pkg);
    for (const file of wanted) {
      const from = join(ROOT, 'packages', pkg, file), to = join(dest, file);
      if (check) { if (!existsSync(to) || !readFileSync(from).equals(readFileSync(to))) drift.push(`${pkg}/${file}`); continue; }
      mkdirSync(dirname(to), { recursive: true });
      cpSync(from, to);
    }
    for (const file of files(dest)) if (!wanted.has(file)) { if (check) drift.push(`${pkg}/${file} (extra)`); else rmSync(join(dest, file)); }
  }
  return drift;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const check = process.argv.includes('--check');
  const drift = sync({ check });
  if (check && drift.length) { console.error('site/shared is out of date; run: node scripts/sync-kelo-shared.mjs\n' + drift.join('\n')); process.exit(1); }
  console.log(check ? 'site/shared in sync' : 'site/shared synced');
}
