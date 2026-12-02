import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DEMO_LABEL, DEMO_PAGES, buildDemoDoc, requestMockSession, shouldFallbackToDemo } from '../src/remoteBrowser/mockGateway.ts';
import { buildViewerInit } from '../src/remoteBrowser/session.ts';

test('the simulated gateway answers the handshake with a local, short-lived demo token', async () => {
  const a = await requestMockSession(0, () => 1000);
  const b = await requestMockSession(0, () => 1000);
  assert.equal(a.demo, true);
  assert.equal(a.expiresAt, 601000);
  assert.match(a.token, /^demo\.[0-9a-f]{24}$/);
  assert.notEqual(a.token, b.token);
  // A demo token can never be mistaken for a real session: it has no ws/asset paths and the viewer init refuses it.
  assert.equal(buildViewerInit({ type: 'browser:session', token: a.token, expiresAt: 1, subprotocol: 'kelo-rb.v1', wsPath: '/rb/ws', assetPath: '/rb' }, 'javascript:alert(1)'), null);
});

test('only "no usable gateway" errors switch to demo mode; busy/full stay real errors', () => {
  for (const code of ['disabled', 'misconfigured', 'unavailable']) assert.equal(shouldFallbackToDemo(code), true, code);
  for (const code of ['busy', 'full', 'whatever']) assert.equal(shouldFallbackToDemo(code), false, code);
});

test('the demo label is the visible Spanish "modo demo"', () => assert.equal(DEMO_LABEL, 'modo demo'));

test('demo pages are self-contained: CSP blocks network and nothing external is referenced', () => {
  for (const id of Object.keys(DEMO_PAGES)) {
    const doc = buildDemoDoc(id);
    assert.match(doc, /Content-Security-Policy[^>]*default-src 'none'/);
    assert.doesNotMatch(doc, /https?:\/\//);
    assert.doesNotMatch(doc, /<(script|img|iframe|link)[^>]+src=/i);
  }
  assert.match(buildDemoDoc('inicio'), /id="demo-title"/);
  assert.match(buildDemoDoc('video'), /<canvas/);
});

test('the office UI has a visible, labelled button that toggles the browser window', () => {
  const app = readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8');
  assert.match(app, /<IconButton label="Abrir navegador KELO" className="kelo-browser-button" active=\{browserOpen\} onClick=\{\(\) => setBrowserOpen\(v => !v\)\}>/);
  const win = readFileSync(new URL('../src/remoteBrowser/RemoteBrowserWindow.tsx', import.meta.url), 'utf8');
  assert.match(win, /data-testid="remote-browser-demo-label"/);
  assert.match(win, /requestMockSession/);
});
