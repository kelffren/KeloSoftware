import test from 'node:test';
import assert from 'node:assert/strict';
import { ICONS, iconMarkup, iconNames, iconOrigin, illustration, illustrationNames, svgIcon } from '../src/index.js';

const SAFE = /^(?:<(?:path|circle|rect|line|polyline|ellipse)(?: (?:d|cx|cy|r|rx|ry|x|y|x1|y1|x2|y2|width|height|points)="[^"<>]*")+\/>)+$/;

test('every icon is whitelisted geometry only (no scripts, handlers or references)', () => {
  assert.ok(Object.keys(ICONS).length >= 80);
  for (const [name, markup] of Object.entries(ICONS)) assert.match(markup, SAFE, name);
});

test('origins are tracked and aliases resolve', () => {
  assert.equal(iconOrigin('book-open'), 'lucide');
  assert.equal(iconOrigin('t-book2'), 'tabler/embedpdf');
  assert.equal(iconOrigin('trophy'), 'kelo');
  assert.equal(iconOrigin('achievements'), 'kelo');
  assert.equal(iconOrigin('done'), 'tabler/embedpdf');
  assert.equal(iconOrigin('nope'), null);
  assert.equal(iconMarkup('nope'), null);
  for (const alias of ['explore', 'learning', 'review', 'achievements', 'author', 'media', 'tutor', 'done', 'locked', 'next', 'search', 'user']) assert.ok(iconMarkup(alias), alias);
  assert.ok(iconNames().includes('explore'));
});

test('illustrations are static, labelled SVG', () => {
  assert.deepEqual(illustrationNames().sort(), ['empty-library', 'lesson-done', 'mascot', 'mascot-cheer', 'mascot-sad', 'trophy', 'tutor']);
  for (const name of illustrationNames()) {
    const svg = illustration(name);
    assert.match(svg, /^<svg [^>]*viewBox="0 0 160 120"[^>]*role="img" aria-label="[^"]+"/, name);
    assert.doesNotMatch(svg, /<script|on\w+=|href=|url\(http|<image|<foreignObject/i, name);
  }
  assert.throws(() => illustration('explode'), RangeError);
});

test('svgIcon builds an aria-hidden currentColor SVG and falls back safely', () => {
  const attrs = {}; const created = [];
  const doc = { createElementNS: (ns, tag) => { const n = { ns, tag, setAttribute: (k, v) => { attrs[k] = v; }, innerHTML: '' }; created.push(n); return n; } };
  const svg = svgIcon('trophy', { size: 20, doc });
  assert.equal(attrs.stroke, 'currentColor');
  assert.equal(attrs['aria-hidden'], 'true');
  assert.equal(attrs.width, '20');
  assert.equal(svg.innerHTML, iconMarkup('trophy'));
  assert.match(svgIcon('unknown-icon', { doc }).innerHTML, /^<path d="M12 12h\.01"\/>$/);
});

test('raster art: own transparent WebP files, lazy URLs, small', async () => {
  const { readFile } = await import('node:fs/promises');
  const { ART, artNames, artUrl } = await import('../src/index.js');
  assert.deepEqual(artNames().sort(), ['code', 'data', 'economy', 'headset', 'marketing', 'megaphone', 'robot']);
  for (const name of artNames()) {
    assert.ok(ART[name].length > 5);
    const url = artUrl(name);
    assert.match(url, new RegExp(`/art/${name}\\.webp$`));
    const bytes = await readFile(new URL(url));
    assert.equal(bytes.subarray(0, 4).toString(), 'RIFF');
    assert.equal(bytes.subarray(8, 12).toString(), 'WEBP');
    assert.ok(bytes.length < 40_000, `${name} is ${bytes.length} bytes`);
  }
  assert.throws(() => artUrl('nope'), RangeError);
  assert.equal(artUrl('robot', 'https://example.invalid/x/'), 'https://example.invalid/x/robot.webp');
});
