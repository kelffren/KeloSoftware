// Punto de entrada: node scripts/visual-extract.mjs --source <dir> --out packages/kelo-visual
// Guía rápida: ver packages/kelo-visual/README.md y docs/KELO-VISUAL-ENGINE.md
import { writeFileSync } from 'node:fs';
import { extractVisuals } from './visual/extract.mjs';

const arg = name => {
  const i = process.argv.indexOf(name);
  return i >= 0 ? process.argv[i + 1] : '';
};
const source = arg('--source');
const out = arg('--out') || 'packages/kelo-visual';
if (!source) {
  console.error('Uso: node scripts/visual-extract.mjs --source <escenario> --out packages/kelo-visual');
  process.exit(1);
}
const us = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 40" role="img"><rect width="60" height="40" rx="6" fill="#fff"/><g fill="#d33"><rect y="0" width="60" height="5"/><rect y="10" width="60" height="5"/><rect y="20" width="60" height="5"/><rect y="30" width="60" height="5"/></g><rect width="26" height="20" rx="3" fill="#2a4aa8"/><g fill="#fff"><circle cx="5" cy="6" r="1.6"/><circle cx="5" cy="14" r="1.6"/><circle cx="13" cy="6" r="1.6"/><circle cx="13" cy="14" r="1.6"/><circle cx="21" cy="6" r="1.6"/><circle cx="21" cy="14" r="1.6"/></g></svg>`;
const { createHash } = await import('node:crypto');
const originals = [{
  id: 'lingo.flag.us', name: 'Bandera de Estados Unidos (dibujo KELO)', type: 'illustration', group: 'chrome',
  repository: 'kelo', commit: 'original', originalPath: 'site/lingo/art.mjs#us',
  keloPath: 'packages/kelo-visual/src/groups/chrome.js',
  license: 'UNLICENSED', attribution: 'Dibujo geométrico original de KELO. El snapshot Lingo no contiene us.svg en el SHA fijado; no se copió una bandera de terceros.',
  evidence: 'No hay public/us.svg en sanidhyy/duolingo-clone@d55da958.',
  dependencies: [], hash: createHash('sha256').update(us).digest('hex'), sourceHash: createHash('sha256').update(us).digest('hex'), authorization: 'original',
  modules: ['lingo', 'academy'], duplicateOf: null, markup: us,
}];
const result = extractVisuals({ source, outDir: out, originals });
writeFileSync('/tmp/kelo-visual-extract-result.json', JSON.stringify({ published: result.published.map(a => a.id), rejected: result.rejected.length }));
console.log(`Publicados ${result.published.length}; rechazados ${result.rejected.length}`);
