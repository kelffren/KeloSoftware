// CLI de la política visual. Sin dependencias.
//   node scripts/visual/decide.mjs --rules
//   node scripts/visual/decide.mjs            lee JSON {repo, files:[{path,size}]} por stdin y escribe decisiones
import { decide, rulesExport } from './policy.mjs';

if (process.argv.includes('--rules')) {
  process.stdout.write(JSON.stringify(rulesExport()));
} else {
  const raw = await new Response(process.stdin).text();
  const body = raw.trim() ? JSON.parse(raw) : { files: [] };
  const repo = body.repo || '';
  const out = (body.files || []).map(file => ({ path: file.path, ...decide({ ...file, repo }) }));
  process.stdout.write(JSON.stringify(out));
}
