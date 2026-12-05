/**
 * Extrae recursos visuales ya descargados en un escenario local.
 * No baja nada de la red: el llamador prepara las carpetas. Copia solo lo que decide() publica,
 * calcula SHA-256, deduplica por hash y emite catálogo + grupos perezosos.
 *
 * Escenario esperado:
 *   <source>/sanidhyy-duolingo-clone/  (repo sanidhyy/duolingo-clone)
 *   <source>/game-icons/               (repo game-icons/icons)
 */
import { createHash } from 'node:crypto';
import { mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { decide } from './policy.mjs';

const REPOS = {
  'sanidhyy-duolingo-clone': { repo: 'sanidhyy/duolingo-clone', sha: 'd55da9588f92f08b3c704bd7efbf0bf131c0e5ca' },
  'game-icons': { repo: 'game-icons/icons', sha: '82d948812bfe3f269ef8f731dcdb07b08160edc4' },
};

const GROUP = id => id.startsWith('vocab.') ? 'vocab' : id.startsWith('lingo.character.') || id.startsWith('lingo.mascot') ? 'characters' : 'chrome';

/** @param {string} repo @param {string} rel */
export function assetId(repo, rel) {
  const name = rel.split('/').pop().replace(/\.svg$/i, '');
  if (repo === 'game-icons/icons') {
    const map = {
      'shiny-apple': 'vocab.apple', 'sliced-bread': 'vocab.bread', 'water-drop': 'vocab.water',
      'sniffing-dog': 'vocab.dog', cat: 'vocab.cat', 'claw-hammer': 'vocab.hammer',
      house: 'vocab.house', 'school-bag': 'vocab.school', 'city-car': 'vocab.car',
      'book-cover': 'vocab.book', run: 'vocab.action.run', 'fork-knife-spoon': 'vocab.meal',
    };
    return map[name] || null;
  }
  const map = {
    mascot: 'lingo.mascot', mascot_sad: 'lingo.mascot.sad', mascot_bad: 'lingo.mascot.bad',
    man: 'lingo.character.man', woman: 'lingo.character.woman', boy: 'lingo.character.boy',
    girl: 'lingo.character.girl', robot: 'lingo.character.robot', zombie: 'lingo.character.zombie',
    heart: 'lingo.ui.heart', points: 'lingo.ui.points', quests: 'lingo.ui.quests', shop: 'lingo.ui.shop',
    learn: 'lingo.ui.learn', leaderboard: 'lingo.ui.leaderboard', unlimited: 'lingo.ui.unlimited',
    finish: 'lingo.ui.finish', hero: 'lingo.ui.hero',
    es: 'lingo.flag.es', fr: 'lingo.flag.fr', it: 'lingo.flag.it', jp: 'lingo.flag.jp', hr: 'lingo.flag.hr',
  };
  return map[name] || null;
}

export function sniffUnsafe(text) {
  return /<script|foreignobject|javascript:|onload\s*=/i.test(text);
}

/** Prefija los id internos para que varias ilustraciones convivan en la misma página. */
export function namespaceIds(svg, prefix) {
  const ids = [...new Set([...svg.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]))].sort((a, b) => b.length - a.length);
  let out = svg;
  for (const id of ids) {
    const next = `${prefix}_${id}`;
    out = out.replaceAll(`id="${id}"`, `id="${next}"`);
    out = out.replaceAll(`url(#${id})`, `url(#${next})`);
    out = out.replaceAll(`href="#${id}"`, `href="#${next}"`);
  }
  return out;
}

/** Quita el fondo negro a pantalla completa de game-icons y deja el dibujo en currentColor. */
export function adaptGameIcon(svg) {
  return svg
    .replace(/<path d="M0 0h512v512H0z"\/>/, '')
    .replace(/fill="#fff(?:fff)?"/gi, 'fill="currentColor"')
    .replace('<svg ', '<svg role="img" ');
}

function walk(dir) {
  return readdirSync(dir).flatMap(name => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : [path];
  });
}

/**
 * @param {{source: string, outDir: string, originals?: object[]}} opts
 * @returns {{published: object[], rejected: object[]}}
 */
export function extractVisuals({ source, outDir, originals = [] }) {
  const published = [];
  const rejected = [];
  const byHash = new Map();
  for (const folder of readdirSync(source)) {
    const meta = REPOS[folder];
    if (!meta) continue;
    const root = join(source, folder);
    if (!statSync(root).isDirectory()) continue;
    for (const file of walk(root)) {
      const rel = relative(root, file).split(sep).join('/');
      const decision = decide({ repo: meta.repo, path: rel, size: statSync(file).size });
      const id = assetId(meta.repo, rel);
      if (!decision.publish || !id) {
        rejected.push({ path: rel, repo: meta.repo, reason: decision.reason || 'unmapped-id', status: decision.status });
        continue;
      }
      let text = readFileSync(file, 'utf8');
      const sourceHash = createHash('sha256').update(text).digest('hex');
      if (sniffUnsafe(text)) {
        rejected.push({ path: rel, repo: meta.repo, reason: 'active-content', status: 'denied' });
        continue;
      }
      if (/href="https?:/i.test(text)) {
        rejected.push({ path: rel, repo: meta.repo, reason: 'external-reference', status: 'denied' });
        continue;
      }
      if (meta.repo === 'game-icons/icons') text = adaptGameIcon(text);
      text = namespaceIds(text, id.replaceAll('.', '_'));
      const hash = createHash('sha256').update(text).digest('hex');
      const dup = byHash.get(hash);
      const asset = baseAsset({ id, rel, meta, decision, hash, sourceHash, text, duplicateOf: dup || null });
      if (!dup) byHash.set(hash, id);
      published.push(asset);
    }
  }
  for (const extra of originals) published.push(extra);
  writePackage(outDir, published, rejected);
  return { published, rejected };
}

function baseAsset({ id, rel, meta, decision, hash, sourceHash, text, duplicateOf }) {
  const type = id.includes('.flag.') ? 'illustration' : id.startsWith('vocab.') ? 'illustration' : id.startsWith('lingo.ui.') ? 'icon' : 'illustration';
  return {
    id, name: id, type, group: GROUP(id),
    repository: meta.repo, commit: meta.sha, originalPath: rel,
    keloPath: `packages/kelo-visual/src/groups/${GROUP(id)}.js`,
    license: decision.license, attribution: decision.attribution, evidence: decision.evidence,
    dependencies: [], hash, sourceHash, authorization: decision.status,
    modules: id.startsWith('vocab.') ? ['academy', 'lingo'] : ['lingo', 'academy'],
    duplicateOf, markup: text,
  };
}

function writePackage(outDir, published, rejected) {
  const src = join(outDir, 'src');
  mkdirSync(join(src, 'groups'), { recursive: true });
  const meta = published.map(({ markup, ...rest }) => rest);
  const catalog = {
    generatedBy: 'scripts/visual/extract.mjs',
    note: 'Los binarios de audio del snapshot Lingo no están aquí: licencia por archivo desconocida (Freesound / ElevenLabs).',
    assets: Object.fromEntries(meta.map(a => [a.id, a])),
    rejectedCount: rejected.length,
  };
  writeFileSync(join(src, 'catalog.js'), '/** Catálogo generado. No editar a mano: volver a extraer. */\nexport const CATALOG = ' + JSON.stringify(catalog, null, 2) + ';\n');
  const groups = new Map();
  for (const asset of published) {
    if (asset.duplicateOf) continue;
    const list = groups.get(asset.group) || [];
    list.push(asset);
    groups.set(asset.group, list);
  }
  for (const [group, list] of groups) {
    const body = list.map(a => `  ${JSON.stringify(a.id)}: ${JSON.stringify(strip(a))}`).join(',\n');
    writeFileSync(join(src, 'groups', group + '.js'), `/** Grupo perezoso «${group}». Markup autorizado; se carga solo con preload. */\nexport const assets = {\n${body}\n};\n`);
  }
  writeFileSync(join(outDir, 'ATTRIBUTIONS.md'), attributions(published, rejected));
}

function strip(asset) {
  const { markup, ...rest } = asset;
  return { ...rest, markup };
}

function attributions(published, rejected) {
  const lines = ['# Atribuciones — KELO Visual Library', '', 'Generado por el motor de extracción. No publicar filas `unknown` o `denied`.', ''];
  for (const asset of published) {
    lines.push(`- \`${asset.id}\` · ${asset.authorization} · ${asset.license} · ${asset.repository}@${asset.commit} · \`${asset.originalPath}\` · ${asset.hash.slice(0, 12)}`);
    lines.push(`  ${asset.attribution}`);
  }
  lines.push('', `## Rechazados en este escenario (${rejected.length})`, '');
  const counts = {};
  for (const row of rejected) counts[row.reason] = (counts[row.reason] || 0) + 1;
  for (const [reason, n] of Object.entries(counts)) lines.push(`- ${reason}: ${n}`);
  lines.push('');
  return lines.join('\n');
}
