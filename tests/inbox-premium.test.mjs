// Conversaciones premium: hero, filtros reales y lista con último mensaje.
// Verifica el contrato de ids que app.js espera y que no vuelva el diseño viejo.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');

test('inbox keeps every id app.js binds, with premium hero and filters', () => {
  const html = read('site/index.html');
  for (const id of ['inboxView', 'tabs', 'add', 'search', 'peers', 'peersEmpty',
    'ibMineCount', 'ibBack', 'ibAvatar', 'contact',
    'openBuyerProfile', 'chat', 'reply', 'body', 'detailPeer', 'detailStats']) {
    assert.equal(html.split(`id="${id}"`).length - 1, 1, id);
  }
  assert.match(html, /inbox\.css\?v=conversaciones-2/);
  assert.match(html, /data-filter="internal">Chat interno/);
  assert.match(html, /data-filter="mine">Tus Chat/);
  assert.match(html, /id="ibAccountName">Kelo Software</);
  assert.doesNotMatch(html, /Guía de ventas IA/); // quitado por orden del fundador 2026-12-13
  assert.match(html, /placeholder="Buscar nombre o número"/);
  // Lo que no servía: botones gigantes y título duplicado fuera.
  assert.doesNotMatch(html, /WhatsApp Cloud API<\/button>/);
  assert.equal(html.split('<h2>Conversaciones</h2>').length - 1, 0);
});

test('app renders last message, short time and real pending count', () => {
  const app = read('site/app.js');
  assert.match(app, /function ibSummary\(\)/);
  assert.match(app, /x\.pending\+\+/);
  assert.match(app, /ib-open/);
  assert.match(app, /kelo_assignments/);
  assert.match(app, /seller_id===auth\.userId\(\)/);
  const thread = read('site/core/turbo-thread.js');
  assert.doesNotMatch(thread, /toLocaleString\(\)/);
});

test('exact image B assets exist and dock is untouched by inbox css', () => {
  const css = read('site/inbox.css');
  assert.match(css, /assets\/inbox\/hero-art\.webp/);
  assert.match(css, /assets\/inbox\/marble\.webp/);
  assert.doesNotMatch(css, /bos-dock|knw-/);
});
