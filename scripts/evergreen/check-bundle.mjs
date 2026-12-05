// Guardian: bundle budget and lazy chunks. Run after `npm run build` in modules/virtual-office (writes site/oficina).
// The floating tools must be separate chunks, and the main App chunk must stay under budget (gzip bytes).
import fs from 'node:fs';
import zlib from 'node:zlib';
import path from 'node:path';
const dir = path.resolve('site/oficina/assets');
const BUDGET = { appGzipKb: Number(process.env.KELO_APP_GZIP_KB ?? 140), indexGzipKb: Number(process.env.KELO_INDEX_GZIP_KB ?? 100), totalJsGzipKb: Number(process.env.KELO_TOTAL_GZIP_KB ?? 420) };
const files = fs.readdirSync(dir).filter(f => f.endsWith('.js'));
const gz = Object.fromEntries(files.map(f => [f, zlib.gzipSync(fs.readFileSync(path.join(dir, f))).length / 1024]));
const sum = (re) => Object.entries(gz).filter(([f]) => re.test(f)).reduce((a, [, s]) => a + s, 0);
const problems = [];
for (const chunk of ['RadioWindow', 'KeloTv', 'WebBrowserWindow', 'radioSearch', 'normalizeUrl', 'tvChannels', 'openTool', 'voiceSpeak', 'voiceStop']) if (!files.some(f => f.startsWith(chunk + '-'))) problems.push(`lazy chunk missing: ${chunk}`);
const app = Object.entries(gz).filter(([f]) => /^App-/.test(f)).map(([, s]) => s).sort((a, b) => b - a)[0] ?? 0;
const index = Object.entries(gz).filter(([f]) => /^index-/.test(f)).map(([, s]) => s).sort((a, b) => b - a)[0] ?? 0;
const total = sum(/./);
if (app > BUDGET.appGzipKb) problems.push(`App chunk ${app.toFixed(1)} KB gzip > ${BUDGET.appGzipKb}`);
if (index > BUDGET.indexGzipKb) problems.push(`index chunk ${index.toFixed(1)} KB gzip > ${BUDGET.indexGzipKb}`);
if (total > BUDGET.totalJsGzipKb) problems.push(`total JS ${total.toFixed(1)} KB gzip > ${BUDGET.totalJsGzipKb}`);
console.log(`bundle: App ${app.toFixed(1)} KB, index ${index.toFixed(1)} KB, total JS ${total.toFixed(1)} KB (gzip); ${files.length} JS chunks`);
if (problems.length) { console.error('BUNDLE CHECK FAILED\n' + problems.map(p => ' - ' + p).join('\n')); process.exit(1); }
console.log('bundle check OK');
