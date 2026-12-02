import { test } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { WebSocket, WebSocketServer } from 'ws';
import { startServer } from '../server/index.mjs';
import { resolveRemoteBrowserConfig } from '../server/remote-browser.mjs';

const SECRET = 'b'.repeat(40);
const TOKEN = 'T0ken_for-tests.signed-by-the-fake-gateway-1234567890';

/** A stand-in for the remote-browser gateway: broker route, one asset route and a /ws that checks the subprotocol. */
async function fakeGateway(t, { status = 200, body } = {}) {
  const hits = [];
  const sockets = [];
  const server = http.createServer((req, res) => {
    hits.push({ method: req.method, url: req.url, auth: req.headers.authorization, cookie: req.headers.cookie, origin: req.headers.origin });
    if (req.method === 'POST' && req.url === '/kelo/v1/session') {
      res.writeHead(status, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(body ?? (req.headers.authorization === `Bearer ${SECRET}` ? { token: TOKEN, role: 'driver', sessionId: 'dev', expiresAt: 1_900_000_000, subprotocol: 'kelo-rb.v1' } : { error: 'unauthorized' })));
      return;
    }
    if (req.method === 'GET' && req.url.startsWith('/s/dev/a/')) {
      res.writeHead(200, { 'Content-Type': 'image/png', 'Cross-Origin-Resource-Policy': 'same-origin', 'Set-Cookie': 'leak=1', 'Content-Security-Policy': "default-src 'self'" });
      res.end('PNGDATA');
      return;
    }
    res.writeHead(404); res.end();
  });
  const wss = new WebSocketServer({ noServer: true, handleProtocols: (set) => (set.has('kelo-rb.v1') ? 'kelo-rb.v1' : false) });
  server.on('upgrade', (req, socket, head) => {
    hits.push({ method: 'UPGRADE', url: req.url, protocol: req.headers['sec-websocket-protocol'], cookie: req.headers.cookie, origin: req.headers.origin });
    const offered = String(req.headers['sec-websocket-protocol'] ?? '');
    if (req.url !== '/ws' || !offered.includes(`kelo-rb.token.${TOKEN}`)) { socket.end('HTTP/1.1 401 Unauthorized\r\nContent-Length: 0\r\n\r\n'); return; }
    wss.handleUpgrade(req, socket, head, (ws) => { sockets.push(ws); ws.send(JSON.stringify({ t: 'hello' })); ws.on('message', (m) => ws.send(m.toString())); });
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  t.after(async () => { for (const s of sockets) s.terminate(); wss.close(); await new Promise((r) => server.close(r)); });
  return { url: `http://127.0.0.1:${server.address().port}`, hits };
}

async function office(t, remoteBrowser, extra = {}) {
  const dataDir = await mkdtemp(join(tmpdir(), 'office-rb-'));
  const server = await startServer({ port: 0, dataDir, staticDir: null, remoteBrowser, ...extra });
  t.after(async () => { await server.close(); await rm(dataDir, { recursive: true, force: true }); });
  return server;
}

async function member(port, name = 'Ana', headers = {}) {
  const socket = new WebSocket(`ws://127.0.0.1:${port}/ws?room=rb`, { headers });
  const inbox = [];
  socket.on('message', (raw) => inbox.push(JSON.parse(raw.toString())));
  await new Promise((resolve, reject) => { socket.once('open', resolve); socket.once('error', reject); });
  socket.send(JSON.stringify({ type: 'join', name }));
  const api = {
    socket, inbox,
    send: (payload) => socket.send(JSON.stringify(payload)),
    async next(type, timeout = 2000) {
      const end = Date.now() + timeout;
      while (Date.now() < end) { const i = inbox.findIndex((m) => m.type === type); if (i >= 0) return inbox.splice(i, 1)[0]; await new Promise((r) => setTimeout(r, 15)); }
      assert.fail(`no ${type}; got ${inbox.map((m) => m.type)}`);
    },
  };
  await api.next('welcome');
  return api;
}

test('without a gateway the computer answers "disabled" and nothing is proxied', async (t) => {
  const server = await office(t, {});
  const ana = await member(server.port);
  ana.send({ type: 'browser:open' });
  assert.deepEqual(await ana.next('browser:error'), { type: 'browser:error', code: 'disabled' });
  assert.equal((await fetch(`http://127.0.0.1:${server.port}/rb/s/dev/a/${'a'.repeat(32)}`)).status, 404);
  ana.socket.close();
});

test('browser:open mints a token at the gateway and delivers it to the requesting socket only', async (t) => {
  const gateway = await fakeGateway(t);
  const server = await office(t, { gatewayUrl: gateway.url, brokerSecret: SECRET });
  const ana = await member(server.port, 'Ana');
  const bob = await member(server.port, 'Bob');
  ana.send({ type: 'browser:open' });
  const session = await ana.next('browser:session');
  assert.deepEqual(session, { type: 'browser:session', token: TOKEN, expiresAt: 1_900_000_000, subprotocol: 'kelo-rb.v1', wsPath: '/rb/ws', assetPath: '/rb' });
  const call = gateway.hits.find((h) => h.url === '/kelo/v1/session');
  assert.equal(call.auth, `Bearer ${SECRET}`);
  await new Promise((r) => setTimeout(r, 150));
  assert.equal(bob.inbox.some((m) => JSON.stringify(m).includes(TOKEN)), false, 'the token must not reach other participants');
  ana.socket.close(); bob.socket.close();
});

test('the viewer WebSocket reaches the gateway through /rb/ws with the token as subprotocol only', async (t) => {
  const gateway = await fakeGateway(t);
  const server = await office(t, { gatewayUrl: gateway.url, brokerSecret: SECRET }, { allowedOrigins: ['https://kelffren.github.io'] });
  const viewer = new WebSocket(`ws://127.0.0.1:${server.port}/rb/ws`, ['kelo-rb.v1', `kelo-rb.token.${TOKEN}`], { headers: { Origin: 'https://kelffren.github.io', Cookie: 'office-session=SECRETCOOKIE' } });
  const hello = await new Promise((resolve, reject) => { viewer.once('message', (m) => resolve(JSON.parse(m.toString()))); viewer.once('error', reject); });
  assert.deepEqual(hello, { t: 'hello' });
  assert.equal(viewer.protocol, 'kelo-rb.v1', 'the token itself is never echoed back as the selected protocol');
  viewer.send('ping'); assert.equal(await new Promise((r) => viewer.once('message', (m) => r(m.toString()))), 'ping');
  const hit = gateway.hits.find((h) => h.method === 'UPGRADE');
  assert.equal(hit.url, '/ws');
  assert.equal(hit.cookie, undefined, 'cookies must not be forwarded');
  assert.equal(hit.origin, undefined, 'the browser Origin is not forwarded');
  viewer.close();
  // A wrong token is refused by the gateway; an untrusted Origin is refused here before any connection is made.
  const bad = new WebSocket(`ws://127.0.0.1:${server.port}/rb/ws`, ['kelo-rb.v1', 'kelo-rb.token.nope']);
  const status = await new Promise((resolve) => { bad.once('unexpected-response', (_q, res) => resolve(res.statusCode)); bad.once('error', () => resolve(0)); });
  assert.ok([0, 401].includes(status));
  const evil = new WebSocket(`ws://127.0.0.1:${server.port}/rb/ws`, ['kelo-rb.v1', `kelo-rb.token.${TOKEN}`], { headers: { Origin: 'https://evil.example' } });
  assert.equal(await new Promise((resolve) => { evil.once('unexpected-response', (_q, res) => resolve(res.statusCode)); evil.once('error', () => resolve(0)); }), 403);
  assert.equal(gateway.hits.filter((h) => h.method === 'UPGRADE').length, 2, 'the evil origin never reached the gateway');
});

test('only sealed asset GETs are proxied, with safe headers', async (t) => {
  const gateway = await fakeGateway(t);
  const server = await office(t, { gatewayUrl: gateway.url, brokerSecret: SECRET });
  const base = `http://127.0.0.1:${server.port}`;
  const ok = await fetch(`${base}/rb/s/dev/a/${'A'.repeat(40)}`);
  assert.equal(ok.status, 200);
  assert.equal(await ok.text(), 'PNGDATA');
  assert.equal(ok.headers.get('cross-origin-resource-policy'), 'cross-origin');
  assert.equal(ok.headers.get('set-cookie'), null);
  for (const path of ['/rb/healthz', '/rb/kelo/v1/session', '/rb/s/dev/u/abc', '/rb/s/dev/d/abc', '/rb/s/dev/a/short', '/rb/__e2e/state', '/rb/s/dev/a/../../kelo/v1/session', '/rb/']) {
    assert.equal((await fetch(`${base}${path}`)).status, 404, path);
  }
  assert.equal((await fetch(`${base}/rb/s/dev/a/${'A'.repeat(40)}`, { method: 'POST' })).status, 404);
  assert.deepEqual(gateway.hits.map((h) => h.url), [`/s/dev/a/${'A'.repeat(40)}`], 'nothing else reached the gateway');
});

test('gateway failures map to stable error codes', async (t) => {
  const cases = [[429, { error: 'full' }, 'full'], [429, { error: 'rate_limited' }, 'busy'], [401, { error: 'unauthorized' }, 'misconfigured'], [503, { error: 'unavailable' }, 'unavailable'], [200, { nope: 1 }, 'unavailable']];
  for (const [status, body, code] of cases) {
    const gateway = await fakeGateway(t, { status, body });
    const server = await office(t, { gatewayUrl: gateway.url, brokerSecret: SECRET });
    const ana = await member(server.port);
    ana.send({ type: 'browser:open' });
    assert.equal((await ana.next('browser:error')).code, code, `${status} ${JSON.stringify(body)}`);
    ana.socket.close();
  }
  const server = await office(t, { gatewayUrl: 'http://127.0.0.1:9', brokerSecret: SECRET });
  const ana = await member(server.port);
  ana.send({ type: 'browser:open' });
  assert.equal((await ana.next('browser:error')).code, 'unavailable');
});

test('requests are rate limited per connection and need a joined participant', async (t) => {
  const gateway = await fakeGateway(t);
  const server = await office(t, { gatewayUrl: gateway.url, brokerSecret: SECRET });
  const ana = await member(server.port);
  for (let i = 0; i < 7; i++) ana.send({ type: 'browser:open' });
  await new Promise((r) => setTimeout(r, 400));
  const answers = ana.inbox.filter((m) => m.type.startsWith('browser:'));
  assert.equal(answers.filter((m) => m.type === 'browser:session').length, 4);
  assert.ok(answers.some((m) => m.type === 'browser:error' && m.code === 'busy'));
  const lurker = new WebSocket(`ws://127.0.0.1:${server.port}/ws?room=rb`);
  const inbox = []; lurker.on('message', (m) => inbox.push(JSON.parse(m.toString())));
  await new Promise((r) => lurker.once('open', r));
  lurker.send(JSON.stringify({ type: 'browser:open' }));
  await new Promise((r) => setTimeout(r, 200));
  assert.equal(inbox[0]?.code, 'join_required');
  assert.equal(gateway.hits.filter((h) => h.url === '/kelo/v1/session').length, 4);
  ana.socket.close(); lurker.close();
});

test('neither the token nor the broker secret is ever logged', async (t) => {
  const lines = [];
  for (const level of ['log', 'info', 'warn', 'error']) { const original = console[level]; console[level] = (...args) => lines.push(args.map(String).join(' ')); t.after(() => { console[level] = original; }); }
  const gateway = await fakeGateway(t);
  const server = await office(t, { gatewayUrl: gateway.url, brokerSecret: SECRET });
  const ana = await member(server.port);
  ana.send({ type: 'browser:open' });
  await ana.next('browser:session');
  const viewer = new WebSocket(`ws://127.0.0.1:${server.port}/rb/ws`, ['kelo-rb.v1', `kelo-rb.token.${TOKEN}`]);
  await new Promise((r) => viewer.once('message', r));
  viewer.close(); ana.socket.close();
  const log = lines.join('\n');
  assert.equal(log.includes(TOKEN), false);
  assert.equal(log.includes(SECRET), false);
});

test('configuration is validated and optional', () => {
  assert.equal(resolveRemoteBrowserConfig({}, {}), null);
  assert.throws(() => resolveRemoteBrowserConfig({ gatewayUrl: 'http://x:1' }, {}), /together/);
  assert.throws(() => resolveRemoteBrowserConfig({ gatewayUrl: 'http://x:1', brokerSecret: 'short' }, {}), /32 characters/);
  assert.throws(() => resolveRemoteBrowserConfig({ gatewayUrl: 'ftp://x', brokerSecret: SECRET }, {}), /http\(s\) origin/);
  assert.throws(() => resolveRemoteBrowserConfig({ gatewayUrl: 'http://u:p@x:1', brokerSecret: SECRET }, {}), /http\(s\) origin/);
  assert.throws(() => resolveRemoteBrowserConfig({ gatewayUrl: 'http://x:1/path', brokerSecret: SECRET }, {}), /http\(s\) origin/);
  assert.equal(resolveRemoteBrowserConfig({}, { REMOTE_BROWSER_GATEWAY_URL: 'https://gw.example', REMOTE_BROWSER_BROKER_SECRET: SECRET }).gateway.origin, 'https://gw.example');
});
