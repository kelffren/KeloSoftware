// Cuarentena del KELO Visual Extraction Engine (t56u).
// Para cada snapshot de «Tecnologías para Despiezar», toma los archivos de audio e imagen que el importador omitió,
// los descarga del commit fijado (raw.githubusercontent.com), calcula sha256 y los guarda en quarantine/visual/<repo>/<ruta>.
// quarantine/ está fuera de site/, así que GitHub Pages nunca lo publica. Incremental: si el archivo existe con el mismo
// hash no se vuelve a descargar; si el hash difiere se registra el conflicto y no se pisa. Dedup por hash en el manifiesto.
// Uso: node scripts/visual/quarantine.mjs [--max-bytes 400000] [--offline]
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync, readdirSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { classifyQuarantine } from './policy.mjs';

const ROOT = new URL('../../', import.meta.url).pathname;
const SRC = join(ROOT, 'Tecnologías para Despiezar');
const OUT = join(ROOT, 'quarantine', 'visual');
const MEDIA = /\.(svg|png|jpe?g|webp|gif|avif|ico|wav|mp3|ogg|m4a|aac|flac)$/i;
const args = process.argv.slice(2);
const maxBytes = Number(args[args.indexOf('--max-bytes') + 1]) || 400_000;
const offline = args.includes('--offline');
const sha256 = b => createHash('sha256').update(b).digest('hex');

async function fetchBytes(url) {
  for (let i = 0; i < 3; i++) {
    try { const r = await fetch(url); if (r.ok) return Buffer.from(await r.arrayBuffer()); if (r.status === 404) return null; } catch {}
    await new Promise(r => setTimeout(r, 500 * (i + 1)));
  }
  return null;
}

const previous = existsSync(join(OUT, 'MANIFEST.json')) ? JSON.parse(readFileSync(join(OUT, 'MANIFEST.json'), 'utf8')) : { entries: [] };
const prevByKey = new Map(previous.entries.map(e => [e.repository + ':' + e.originalPath, e]));
const entries = [], byHash = new Map();
for (const dir of readdirSync(SRC).sort()) {
  const invPath = join(SRC, dir, 'KELO-INVENTORY.json');
  if (!existsSync(invPath)) continue;
  const inv = JSON.parse(readFileSync(invPath, 'utf8'));
  const repo = String(inv.upstream || '').replace('https://github.com/', '');
  for (const o of inv.omitted || []) {
    if (!MEDIA.test(o.path)) continue;
    const key = repo + ':' + o.path, old = prevByKey.get(key);
    const cls = classifyQuarantine({ repo, path: o.path, reason: o.reason });
    const local = join(OUT, dir, o.path);
    let hash = old?.hash || null, size = old?.size ?? null, stored = false, note = '';
    if (existsSync(local) && cls.why.startsWith('Captura')) { const b = readFileSync(local); hash = sha256(b); size = b.length; rmSync(local); note = 'captura de documentación: solo inventario (hash y tamaño)'; }
    else if (existsSync(local)) { const b = readFileSync(local); hash = sha256(b); size = b.length; stored = true; }
    else if (!offline && (old?.size == null || old.size <= maxBytes)) {
      const b = await fetchBytes(`https://raw.githubusercontent.com/${repo}/${inv.sha}/${o.path.split('/').map(encodeURIComponent).join('/')}`);
      if (b) {
        hash = sha256(b); size = b.length;
        if (cls.why.startsWith('Captura')) note = 'captura de documentación: solo inventario (hash y tamaño)';
        else if (b.length <= maxBytes) {
          const dup = byHash.get(hash);
          if (dup) note = 'duplicado de ' + dup;
          else { mkdirSync(dirname(local), { recursive: true }); writeFileSync(local, b); stored = true; }
        } else note = 'mayor que ' + maxBytes + ' bytes: solo inventario (hash y tamaño)';
      } else note = 'no descargable en el commit fijado';
    }
    if (!note && cls.why.startsWith('Captura')) note = 'captura de documentación: solo inventario (hash y tamaño)';
    if (old?.hash && hash && old.hash !== hash) note = 'CONFLICTO: el hash cambió respecto al manifiesto anterior; no se pisa';
    if (hash && stored && !byHash.has(hash)) byHash.set(hash, dir + '/' + o.path);
    entries.push({ repository: repo, commit: inv.sha, originalPath: o.path, importReason: o.reason, quarantinePath: stored ? 'quarantine/visual/' + dir + '/' + o.path : null, hash, size, ...cls, note: note || undefined });
  }
}
const count = (k, v) => entries.filter(e => e[k] === v).length;
const manifest = {
  generatedBy: 'scripts/visual/quarantine.mjs', published: false,
  note: 'Nada de esta carpeta se publica en GitHub Pages (solo site/ se publica). Cada recurso guarda repo, commit, ruta, sha256, estado de licencia y motivo.',
  totals: { files: entries.length, stored: entries.filter(e => e.quarantinePath).length, audio: count('kind', 'audio'), image: count('kind', 'image'), unknown: count('status', 'unknown'), denied: count('status', 'denied') },
  entries,
};
mkdirSync(OUT, { recursive: true });
writeFileSync(join(OUT, 'MANIFEST.json'), JSON.stringify(manifest, null, 1) + '\n');
console.log('quarantine', JSON.stringify(manifest.totals));
