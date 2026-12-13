// Conversaciones premium: hero, filtros reales y lista con último mensaje.
// Verifica el contrato de ids que app.js espera y que no vuelva el diseño viejo.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');

test('inbox keeps every id app.js binds, with premium hero and filters', () => {
  const html = read('site/index.html');
  for (const id of ['inboxView', 'tabs', 'add', 'search', 'peers', 'peersEmpty',
    'ibPendingCount', 'ibBack', 'ibAvatar', 'contact', 'ibFav',
    'openBuyerProfile', 'chat', 'reply', 'body', 'detailPeer', 'detailStats']) {
    assert.equal(html.split(`id="${id}"`).length - 1, 1, id);
  }
  assert.match(html, /inbox\.css\?v=conversaciones-1/);
  assert.match(html, /data-filter="pending">Sin responder/);
  assert.match(html, /data-filter="fav">Favoritos/);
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
  assert.match(app, /kelo-inbox-favs/);
  const thread = read('site/core/turbo-thread.js');
  assert.doesNotMatch(thread, /toLocaleString\(\)/);
});
