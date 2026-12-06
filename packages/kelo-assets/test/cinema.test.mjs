// KeloVisualAssets (cinema): every referenced file exists, formats/budgets hold, provenance is recorded.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { BACKDROPS, CINEMA_BASE, CINEMA_LAYERS, backdropSources } from '../src/cinema.js';

const path = name => fileURLToPath(new URL(name, CINEMA_BASE));
test('backdrops ship AVIF + WebP + JPG + LQIP, within budget', () => {
  for (const kind of Object.keys(BACKDROPS)) {
    const s = backdropSources(kind);
    for (const url of Object.values(s)) assert.ok(existsSync(fileURLToPath(url)), url);
    assert.ok(statSync(fileURLToPath(s.webp)).size < 160_000);
    assert.ok(statSync(fileURLToPath(s.lqip)).size < 2_000);
    assert.equal(BACKDROPS[kind].spots.k.length, 2, 'hood K + phone K');
  }
  assert.throws(() => backdropSources('nope'), RangeError);
});
test('fog + K layers are transparent WebP under 80 KB each', () => {
  for (const name of CINEMA_LAYERS) {
    const buf = readFileSync(path(name + '.webp'));
    assert.equal(buf.toString('ascii', 8, 12), 'WEBP');
    assert.ok(buf.includes(Buffer.from('ALPH')) || buf.includes(Buffer.from('VP8L')), name + ' has alpha');
    assert.ok(buf.length < 80_000, name);
  }
});
test('provenance covers every file in the folder', () => {
  const prov = JSON.parse(readFileSync(path('PROVENANCE.json'), 'utf8'));
  assert.match(prov.purpose, /no text/i);
  const listed = Object.keys(prov.files).join(' ');
  for (const f of readdirSync(fileURLToPath(CINEMA_BASE))) if (f !== 'PROVENANCE.json') assert.ok(listed.includes(f.replace(/\.(avif|webp|jpg)$/, '').replace(/-lqip$/, '')), f);
});
