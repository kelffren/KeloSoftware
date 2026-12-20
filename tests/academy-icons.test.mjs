/** Run from the repository root with node --test tests/academy-icons.test.mjs.
 * Check the actual PNG headers and resolve nested links under a Pages subpath. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const root = new URL('../site/academy/', import.meta.url);
const read = file => readFileSync(new URL(file, root), 'utf8');
const manifest = JSON.parse(read('manifest.webmanifest'));

/** An opaque truecolor PNG works as-is on iOS and under a launcher mask. */
function checkIcon(path, size) {
  const png = readFileSync(new URL(path, root));
  assert.equal(png.subarray(0, 8).toString('hex'), '89504e470d0a1a0a', path);
  assert.equal(png.readUInt32BE(16), size, path);
  assert.equal(png.readUInt32BE(20), size, path);
  assert.equal(png[25], 2, path);
}

test('Academy opens at its own root and ships both standard and maskable icons', () => {
  assert.equal(manifest.name, 'KELO Academy');
  for (const field of ['id', 'start_url', 'scope']) {
    assert.equal(new URL(manifest[field], root).href, root.href);
  }
  assert.equal(manifest.display, 'standalone');
  for (const [size, purpose] of [[192, 'any'], [512, 'any'], [512, 'maskable']]) {
    const icon = manifest.icons.find(i =>
      i.sizes === size + 'x' + size && (i.purpose || 'any') === purpose);
    assert.equal(icon?.type, 'image/png');
    checkIcon(icon.src, size);
  }
  checkIcon('icons/avatar-180.png', 180);
  checkIcon('icons/avatar-48.png', 48);
});

test('Every Academy entry resolves to one shared manifest, favicon and touch icon', () => {
  const pages = readdirSync(root, {recursive: true}).filter(p => p.endsWith('index.html'));
  assert.ok(pages.includes('index.html'));
  for (const page of pages) {
    const links = read(page).match(/<link\b[^>]*>/gi) ?? [];
    for (const [rel, target] of Object.entries({
      manifest: 'manifest.webmanifest', icon: 'icons/avatar-48.png',
      'apple-touch-icon': 'icons/avatar-180.png'
    })) {
      const matches = links.filter(link => link.includes('rel="' + rel + '"'));
      assert.equal(matches.length, 1, page + ' ' + rel);
      const href = matches[0].match(/href="([^"]+)"/)?.[1];
      assert.equal(new URL(href, new URL(page, root)).href, new URL(target, root).href, page);
    }
  }
});

test('Academy keeps its wordmark separate from the account and uses the current launcher icons', () => {
  const home = read('index.html');
  assert.match(home, /<strong class="hm-brand">KELO ACADEMY<\/strong>/);
  assert.match(read('../index.html'), /data-id="academy"[^>]*><span class="tile"><img src="\.\/dashboard\/assets\/icon-academy-v7\.webp"/);
  assert.match(home, /<button[^>]+id="me"[^>]+aria-label="Perfil y herramientas"/);
  for (const path of ['../kelo-phone.js', '../../modules/virtual-office/src/PhoneHome.tsx']) {
    assert.ok(read(path).includes('academy/icons/avatar-192.png'), path);
  }
  assert.equal(JSON.parse(read('../manifest.webmanifest')).name, 'KELO Business OS');
});
