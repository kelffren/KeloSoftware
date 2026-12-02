import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isComputerId, isComputerKind } from '../src/remoteBrowser/computers.ts';
import { buildViewerInit, BROWSER_ERROR_TEXT } from '../src/remoteBrowser/session.ts';
import { OBJECTS } from '../shared/vivo-map.js';

const session = { type: 'browser:session', token: 'abc.DEF_ghi-0123456789xyz', expiresAt: 1, subprotocol: 'kelo-rb.v1', wsPath: '/rb/ws', assetPath: '/rb' };

test('every computer in the Vivo map is recognised and nothing else is', () => {
  const computers = OBJECTS.filter((o) => isComputerKind(o.kind));
  assert.deepEqual(computers.map((o) => o.kind).sort(), ['digital-artist-computer', 'hardware-dev-computer', 'hardware-dev-computer', 'laptop-computer', 'laptop-computer']);
  assert.equal(isComputerKind('television-screen-wall'), false);
  assert.equal(isComputerKind(undefined), false);
  assert.equal(isComputerId(computers[0].id, []), true);
  assert.equal(isComputerId('object:placed-1', [{ id: 'object:placed-1', kind: 'laptop-computer' }]), true);
  assert.equal(isComputerId('object:placed-2', [{ id: 'object:placed-2', kind: 'ficus' }]), false);
  assert.equal(isComputerId(null, []), false);
});

test('the handshake answer becomes a viewer init with the token only in the subprotocols', () => {
  const https = buildViewerInit(session, 'https://kelo-office-shared.onrender.com');
  assert.deepEqual(https, { type: 'kelo-rb:init', socketUrl: 'wss://kelo-office-shared.onrender.com/rb/ws', protocols: ['kelo-rb.v1', 'kelo-rb.token.abc.DEF_ghi-0123456789xyz'], assetBase: 'https://kelo-office-shared.onrender.com/rb' });
  assert.equal(https.socketUrl.includes('abc.DEF'), false);
  const http = buildViewerInit(session, 'http://localhost:3001');
  assert.equal(http.socketUrl, 'ws://localhost:3001/rb/ws');
  assert.equal(http.assetBase, 'http://localhost:3001/rb');
});

test('hostile or malformed handshake answers are rejected', () => {
  assert.equal(buildViewerInit({ ...session, wsPath: '//evil.example/ws' }, 'https://o.example'), null);
  assert.equal(buildViewerInit({ ...session, wsPath: '/rb/ws?x=1' }, 'https://o.example'), null);
  assert.equal(buildViewerInit({ ...session, assetPath: '/rb/' }, 'https://o.example'), null);
  assert.equal(buildViewerInit({ ...session, token: 'bad token' }, 'https://o.example'), null);
  assert.equal(buildViewerInit({ ...session, subprotocol: 'a,b' }, 'https://o.example'), null);
  assert.equal(buildViewerInit(session, 'javascript:alert(1)'), null);
  assert.equal(buildViewerInit(session, 'not a url'), null);
});

test('every server error code has a user-facing message', () => {
  for (const code of ['disabled', 'busy', 'full', 'misconfigured', 'unavailable']) assert.ok(BROWSER_ERROR_TEXT[code]);
});
