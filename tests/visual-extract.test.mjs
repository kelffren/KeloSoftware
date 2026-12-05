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

test('la MIT del repo no autoriza la marca de GitHub; el audio de Lingo es owner-approved', () => {
  const repo = 'sanidhyy/duolingo-clone';
  assert.equal(decide({ repo, path: 'public/mascot.svg' }).authorization ?? decide({ repo, path: 'public/mascot.svg' }).status, 'commercial');
  assert.equal(decide({ repo, path: 'public/github.svg' }).publish, false);
  assert.equal(decide({ repo, path: 'public/correct.wav' }).status, 'owner-approved');
  assert.equal(decide({ repo, path: 'public/correct.wav' }).publish, true);
  assert.equal(decide({ repo, path: 'public/mystery.wav' }).reason, 'audio-license-unknown');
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
  writeFileSync(join(src, 'mystery.wav'), 'RIFF');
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

// t56u: audio autorizado, cuarentena honesta, nada no autorizado bajo site/
import { AUDIO, audioIds, getAudioUrl, getAudioLicense } from '../packages/kelo-visual/src/index.js';
import { classifyQuarantine } from '../scripts/visual/policy.mjs';
import { createHash as hashOf } from 'node:crypto';
import { readFileSync as rf, existsSync as ex, readdirSync as rd, statSync as st } from 'node:fs';
test('audio del motor: Kenney CC0 y 9 Lingo owner-approved, hash y cabecera MP3, publicados en site/shared', () => {
  const ids = audioIds().sort();
  assert.deepEqual(ids.filter(i => i.startsWith('kelo.')), ['kelo.sfx.correct', 'kelo.sfx.finish', 'kelo.sfx.heart-lost', 'kelo.sfx.tap', 'kelo.sfx.wrong']);
  assert.deepEqual(ids.filter(i => i.startsWith('lingo.')), ['lingo.sfx.correct', 'lingo.sfx.finish', 'lingo.sfx.wrong', 'lingo.voice.boy', 'lingo.voice.girl', 'lingo.voice.man', 'lingo.voice.robot', 'lingo.voice.woman', 'lingo.voice.zombie']);
  for (const id of ids) {
    const lic = getAudioLicense(id);
    const expect = id.startsWith('lingo.') ? { license: 'MIT', authorization: 'owner-approved' } : { license: 'CC0-1.0', authorization: 'commercial' };
    assert.equal(lic.license, expect.license, id);
    assert.equal(lic.authorization, expect.authorization, id);
    assert.ok(lic.originalPath && lic.repository && lic.attribution);
    const bytes = rf(new URL(getAudioUrl(id)));
    assert.equal(hashOf('sha256').update(bytes).digest('hex'), AUDIO[id].hash, id);
    assert.ok(bytes[0] === 0xff && (bytes[1] & 0xe0) === 0xe0 || bytes.subarray(0, 3).toString() === 'ID3', id + ' no es MP3');
    assert.ok(bytes.length > 300 && bytes.length < 120_000, id + ' size ' + bytes.length);
    const shared = new URL('../site/shared/kelo-visual/src/audio/' + AUDIO[id].file, import.meta.url);
    assert.ok(ex(shared), 'publicado en site/shared: ' + id);
  }
});
test('cuarentena: los 9 audios de Lingo son owner-approved y publicables; github.svg sigue denegado', () => {
  const m = JSON.parse(rf(new URL('../quarantine/visual/MANIFEST.json', import.meta.url), 'utf8'));
  assert.equal(m.published, false);
  const lingoAudio = m.entries.filter(e => e.repository === 'sanidhyy/duolingo-clone' && /\.(wav|mp3)$/.test(e.originalPath));
  assert.equal(lingoAudio.length, 9);
  for (const e of lingoAudio) {
    const fresh = classifyQuarantine({ repo: e.repository, path: e.originalPath, reason: e.importReason });
    assert.equal(fresh.status, 'owner-approved', e.originalPath);
    assert.equal(fresh.license, 'MIT');
    assert.ok(e.quarantinePath); // copia de referencia (originales wav/mp3)
  }
  assert.equal(m.entries.find(e => e.originalPath === 'public/github.svg').status, 'denied');
  assert.equal(classifyQuarantine({ repo: 'sanidhyy/duolingo-clone', path: 'public/github.svg' }).status, 'denied');
  assert.equal(classifyQuarantine({ repo: 'x/y', path: 'public/instagram.svg' }).status, 'denied');
  assert.equal(classifyQuarantine({ repo: 'sanidhyy/duolingo-clone', path: 'public/mascot.svg' }).status, 'commercial');
  for (const e of m.entries.filter(e => e.quarantinePath).slice(0, 400)) {
    const b = rf(new URL('../' + e.quarantinePath, import.meta.url));
    assert.equal(hashOf('sha256').update(b).digest('hex'), e.hash, e.quarantinePath);
  }
});
test('site/ no contiene audio ni imágenes de cuarentena, salvo los 9 audios de Lingo owner-approved', () => {
  const quarantined = new Set(JSON.parse(rf(new URL('../quarantine/visual/MANIFEST.json', import.meta.url), 'utf8')).entries.filter(e => e.status === 'unknown' || e.status === 'denied').map(e => e.hash).filter(Boolean));
  const walk = d => rd(d).flatMap(n => { const p = d + '/' + n; return st(p).isDirectory() ? walk(p) : [p]; });
  const root = new URL('../site', import.meta.url).pathname;
  for (const f of walk(root).filter(f => /\.(wav|mp3|ogg|svg|png|jpe?g|webp|gif|ico)$/i.test(f))) {
    assert.ok(!quarantined.has(hashOf('sha256').update(rf(f)).digest('hex')), 'publicado sin autorización: ' + f);
  }
});

import { SPEECH, getSpeechClip, getSpeechUrl, listSpeechClips } from '../packages/kelo-visual/src/index.js';
import { collectSpeech } from '../scripts/visual/collect-speech.mjs';
import { createHash as sha } from 'node:crypto';
test('cada frase con botón de oír tiene un MP3 en el motor, incluido Hello', () => {
  const needed = collectSpeech();
  assert.ok(needed.some(p => p.text.startsWith('Hello! How can I help you today?')));
  assert.ok(needed.length >= 80);
  const listed = listSpeechClips();
  assert.equal(listed.length, needed.length);
  for (const p of needed) {
    const clip = getSpeechClip(p.text, p.lang);
    assert.ok(clip, 'falta clip para ' + p.lang + ' ' + p.text);
    const bytes = rf(new URL(getSpeechUrl(p.text, p.lang)));
    assert.equal(sha('sha256').update(bytes).digest('hex'), clip.sha256, p.text);
    assert.ok(bytes[0] === 0xff && (bytes[1] & 0xe0) === 0xe0 || bytes.subarray(0, 3).toString() === 'ID3');
    assert.ok(bytes.length > 400, p.text);
    assert.ok(ex(new URL('../site/shared/kelo-visual/src/speech/' + clip.file, import.meta.url)), clip.file);
  }
  const hello = getSpeechClip('Hello! How can I help you today?', 'en-US');
  assert.equal(hello.lang, 'en-US');
  assert.ok(hello.voice);
});
