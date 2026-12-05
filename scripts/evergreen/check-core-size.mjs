// Guardian: no giant files in the core (split by domain). Limit per file, in lines.
import fs from 'node:fs';
import path from 'node:path';
const LIMIT = Number(process.env.KELO_CORE_MAX_LINES ?? 300);
const dir = path.resolve('packages/kelo-core/src');
const bad = [];
const walk = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else if (/\.(js|ts)$/.test(e.name)) { const n = fs.readFileSync(p, 'utf8').split('\n').length; if (n > LIMIT) bad.push(`${p}: ${n} lines > ${LIMIT}`); } } };
walk(dir);
if (bad.length) { console.error('CORE SIZE CHECK FAILED\n' + bad.join('\n')); process.exit(1); }
console.log(`core size OK: every file <= ${LIMIT} lines`);
