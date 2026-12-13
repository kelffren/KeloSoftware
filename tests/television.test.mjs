/** Run from the repository root with node --test tests/television.test.mjs. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

const home = readFileSync(new URL('../site/index.html', import.meta.url), 'utf8');
const tv = readFileSync(new URL('../site/television/index.html', import.meta.url), 'utf8');

test('Televisión vive en Herramientas como icono reordenable más', () => {
  assert.match(home, /class="tool kh-tool" data-id="television" href="\.\/television\/"/);
  assert.match(home, /icon-television-v1\.webp/);
  assert.match(home, /<span>Televisión<\/span>/);
  assert.ok(existsSync(new URL('../site/dashboard/assets/icon-television-v1.webp', import.meta.url)));
});

test('reproductor propio con embeds oficiales por plataforma', () => {
  assert.match(tv, /player\.kick\.com\//);
  assert.match(tv, /player\.twitch\.tv\/\?channel=/);
  assert.match(tv, /youtube\.com\/embed\/live_stream\?channel=/);
  assert.match(tv, /facebook\.com\/plugins\/video\.php/);
  assert.match(tv, /kelo\.television\.canales\.v1/);
});

test('audiencia real de Kick y honestidad sin credenciales', () => {
  assert.match(tv, /kick\.com\/api\/v2\/channels\//);
  assert.match(tv, /viewer_count/);
  assert.match(tv, /setInterval\(refreshKick,30000\)/);
  assert.match(tv, /Sin dato todavía/);
  assert.match(tv, /Audiencia en vivo/);
  assert.match(tv, /Última actualización/);
});
