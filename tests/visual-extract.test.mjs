import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { decide } from '../scripts/visual/policy.mjs';
import { extractVisuals, namespaceIds } from '../scripts/visual/extract.mjs';
import { createKelo } from '../packages/kelo-core/src/index.js';
import { VISUAL_CAPABILITIES } from '../packages/kelo-visual/src/capabilities.mjs';
import { getSoundEffect } from '../packages/kelo-visual/src/theme.js';
import { preloadPractice, getIllustration, getAssetLicense, listVisualAssets } from '../packages/kelo-visual/src/index.js';

test('la MIT del repo no autoriza audio ni la marca de GitHub', () => {
  const repo = 'sanidhyy/duolingo-clone';
  assert.equal(decide({ repo, path: 'public/mascot.svg' }).authorization ?? decide({ repo, path: 'public/mascot.svg' }).status, 'commercial');
  assert.equal(decide({ repo, path: 'public/github.svg' }).publish, false);
  assert.equal(decide({ repo, path: 'public/correct.wav' }).reason, 'audio-license-unknown');
  assert.equal(decide({ repo, path: 'public/es.svg' }).status, 'attribution');
  assert.equal(decide({ repo: 'game-icons/icons', path: 'lorc/shiny-apple.svg' }).publish, true);
  assert.equal(decide({ repo: 'mdwt/headless-lms', path: 'assets/logo.svg' }).publish, false);
});

test('los id de varios SVG no chocan', () => {
  const out = namespaceIds('<svg id="a"><path fill="url(#a)"/></svg>', 'lingo_mascot');
  assert.match(out, /id="lingo_mascot_a"/);
  assert.match(out, /url\(#lingo_mascot_a\)/);
  assert.doesNotMatch(out, /id="a"/);
});

test('el extractor publica solo lo autorizado y es incremental en el sentido de no copiar rechazados', () => {
  const dir = mkdtempSync(join(tmpdir(), 'kelo-visual-'));
  const src = join(dir, 'sanidhyy-duolingo-clone', 'public');
  mkdirSync(src, { recursive: true });
  writeFileSync(join(src, 'mascot.svg'), '<svg id="a" xmlns="http://www.w3.org/2000/svg"><path id="a" d="M0 0"/></svg>');
  writeFileSync(join(src, 'github.svg'), '<svg xmlns="http://www.w3.org/2000/svg"/>');
  writeFileSync(join(src, 'correct.wav'), 'RIFF');
  writeFileSync(join(src, 'heart.svg'), '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>');
  const out = join(dir, 'out');
  const result = extractVisuals({ source: dir, outDir: out });
  assert.deepEqual(result.published.map(a => a.id), ['lingo.mascot']);
  assert.ok(result.rejected.some(row => row.reason === 'trademark'));
  assert.ok(result.rejected.some(row => row.reason === 'audio-license-unknown'));
  assert.ok(result.rejected.some(row => row.reason === 'active-content'));
  rmSync(dir, { recursive: true, force: true });
});

test('el importador Python usa la misma política', () => {
  const script = `
import importlib.util
spec = importlib.util.spec_from_file_location("imp", "scripts/academy-source-import.py")
mod = importlib.util.module_from_spec(spec); spec.loader.exec_module(mod)
repo = "sanidhyy/duolingo-clone"
assert mod.reason("public/mascot.svg", 100, repo) is None
assert mod.reason("public/github.svg", 100, repo) == "trademark"
assert mod.reason("public/correct.wav", 100, repo) == "audio-license-unknown"
assert mod.reason("logo.svg", 100, "mdwt/headless-lms") == "visual-license-unknown"
assert mod.reason("src/app.tsx", 100, repo) is None
print("ok")
`;
  const out = execFileSync('python3', ['-c', script], { encoding: 'utf8' });
  assert.match(out, /ok/);
});

test('la biblioteca carga perezosa y no publica recursos desconocidos', async () => {
  const ids = listVisualAssets();
  assert.ok(ids.includes('lingo.mascot'));
  assert.ok(ids.includes('vocab.apple'));
  assert.ok(ids.includes('lingo.flag.us'));
  assert.equal(getAssetLicense('lingo.mascot').authorization, 'commercial');
  assert.equal(getAssetLicense('vocab.dog').license, 'CC-BY-3.0');
  assert.equal(getSoundEffect('lingo.sfx.correct').authorization, 'original');
  assert.match(getSoundEffect('lingo.sfx.correct').substituteFor, /correct\.wav/);
  await preloadPractice();
  const svg = getIllustration('lingo.character.man');
  assert.match(svg, /<svg/);
  assert.doesNotMatch(svg, /<script/i);
  assert.equal(ids.some(id => getAssetLicense(id).authorization === 'unknown'), false);
});

test('capacidades Evergreen visual.asset.get y visual.license.get', async () => {
  const kelo = createKelo();
  kelo.register(VISUAL_CAPABILITIES);
  const list = await kelo.execute('visual.asset.get', { query: 'vocab.dog' });
  assert.equal(list.ok, true, JSON.stringify(list));
  assert.ok(list.data.items.includes('vocab.dog'));
  const license = await kelo.execute('visual.license.get', { id: 'lingo.mascot' });
  assert.equal(license.ok, true, JSON.stringify(license));
  assert.equal(license.data.authorization, 'commercial');
});
