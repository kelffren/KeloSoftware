import { test } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { WebSocket } from 'ws';
import { startServer } from '../server/index.mjs';
import { FORWARD_PATH, createWebProxy, isPublicIp, parseTarget, resolvePublic, resolveWebProxyConfig, signToken, typeAllowed, verifyToken } from '../server/web-proxy.mjs';

const SECRET = 's'.repeat(40);
const base = (extra = {}) => resolveWebProxyConfig({ enabled: true, secret: SECRET, allowAny: true, ...extra }, {});

// ------------------------------------------------------------------------------------------- configuration
test('the forwarder is off unless explicitly enabled, and refuses to start half configured', () => {
  assert.equal(resolveWebProxyConfig({}, {}), null);
  assert.equal(resolveWebProxyConfig({}, { WEB_PROXY_SECRET: SECRET, WEB_PROXY_ALLOW_ANY: '1' }), null);
  assert.throws(() => resolveWebProxyConfig({}, { WEB_PROXY_ENABLED: '1' }), /WEB_PROXY_SECRET/);
  assert.throws(() => resolveWebProxyConfig({}, { WEB_PROXY_ENABLED: '1', WEB_PROXY_SECRET: 'short' }), /32/);
  assert.throws(() => resolveWebProxyConfig({}, { WEB_PROXY_ENABLED: '1', WEB_PROXY_SECRET: SECRET }), /ALLOW_HOSTS|ALLOW_ANY/);
  const config = resolveWebProxyConfig({}, { WEB_PROXY_ENABLED: '1', WEB_PROXY_SECRET: SECRET, WEB_PROXY_ALLOW_HOSTS: 'Example.com, *.wikipedia.org', WEB_PROXY_DENY_HOSTS: 'bad.wikipedia.org', WEB_PROXY_DAILY_MB: '10' });
  assert.deepEqual(config.allowHosts, ['example.com', '*.wikipedia.org']);
  assert.equal(config.allowAny, false);
  assert.equal(config.dailyBytes, 10 * 1024 * 1024);
});

// -------------------------------------------------------------------------------------------------- SSRF
test('isPublicIp rejects loopback, private, link-local, metadata, CGNAT, multicast and mapped/embedded IPv4', () => {
  for (const ip of ['127.0.0.1', '127.1.2.3', '10.0.0.1', '172.16.5.5', '172.31.255.255', '192.168.1.1', '169.254.169.254', '169.254.0.1', '100.64.0.1', '0.0.0.0', '224.0.0.1', '255.255.255.255', '192.0.0.8', '198.18.0.1',
    '::1', '::', 'fe80::1', 'fc00::1', 'fd12:3456::1', 'ff02::1', '::ffff:127.0.0.1', '::ffff:10.0.0.1', '::ffff:a9fe:a9fe', '::ffff:7f00:1', '64:ff9b::7f00:1', '2002:7f00:1::1', '2001:db8::1', 'fe80::1%eth0', 'not-an-ip', '', undefined]) {
    assert.equal(isPublicIp(ip), false, String(ip));
  }
  for (const ip of ['93.184.216.34', '8.8.8.8', '1.1.1.1', '172.15.0.1', '172.32.0.1', '2606:4700:4700::1111', '::ffff:8.8.8.8']) assert.equal(isPublicIp(ip), true, ip);
});

test('parseTarget accepts only plain http(s) on web ports without credentials, and applies allow/deny lists', () => {
  const open = base();
  for (const bad of ['', 'javascript:alert(1)', 'file:///etc/passwd', 'ftp://example.com/', 'gopher://example.com/', 'data:text/html,hi', 'http://', 'example.com', 'http://user:pw@example.com/', 'https://example.com:22/', 'https://example.com:6379/', 'http://example.com:25/', 'http://a b.com/', 'https://exa\nmple.com/', 'x'.repeat(3000)]) {
    assert.ok(parseTarget(bad, open).error, `should refuse ${JSON.stringify(bad).slice(0, 40)}`);
  }
  for (const internal of ['http://localhost/', 'http://foo.localhost/', 'http://intranet/', 'http://printer.local/', 'http://metadata.google.internal/', 'http://db.lan/', 'http://x.internal:8080/']) assert.equal(parseTarget(internal, open).error, 'host_not_allowed', internal);
  // Exotic IP spellings are normalized by the URL parser into dotted form; the IP policy then refuses them.
  for (const [spelling, normalized] of [['http://2130706433/', '127.0.0.1'], ['http://0x7f.1/', '127.0.0.1'], ['http://017700000001/', '127.0.0.1'], ['http://127.1/', '127.0.0.1'], ['http://[::1]/', '[::1]'], ['http://[::ffff:7f00:1]/', '[::ffff:7f00:1]']]) {
    const parsed = parseTarget(spelling, open);
    assert.equal(parsed.host, normalized, spelling);
    assert.equal(isPublicIp(parsed.host), false, spelling);
  }
  assert.equal(parseTarget('https://example.com/a?b=1#c', open).url.href, 'https://example.com/a?b=1#c');
  assert.equal(parseTarget('https://example.com:8443/', open).port, 8443);
  const listed = base({ allowAny: false, allowHosts: ['example.com', '*.wikipedia.org'], denyHosts: ['evil.wikipedia.org'] });
  assert.ok(parseTarget('https://example.com/', listed).url);
  assert.ok(parseTarget('https://es.wikipedia.org/', listed).url);
  assert.equal(parseTarget('https://wikipedia.org/', listed).error, 'host_not_allowed');
  assert.equal(parseTarget('https://evil.wikipedia.org/', listed).error, 'host_denied');
  assert.equal(parseTarget('https://notexample.com/', listed).error, 'host_not_allowed');
  assert.equal(parseTarget('https://example.com.evil.net/', listed).error, 'host_not_allowed');
});

test('resolvePublic fails closed: one private answer among public ones blocks the host (DNS rebinding shape)', async () => {
  const answers = { good: [{ address: '93.184.216.34', family: 4 }], mixed: [{ address: '93.184.216.34', family: 4 }, { address: '10.0.0.5', family: 4 }], v6: [{ address: '::ffff:169.254.169.254', family: 6 }], none: [] };
  const config = base({ resolve: async (host) => answers[host] ?? [] });
  assert.deepEqual(await resolvePublic('good', config), { address: '93.184.216.34', family: 4 });
  assert.equal((await resolvePublic('mixed', config)).error, 'private_address');
  assert.equal((await resolvePublic('v6', config)).error, 'private_address');
  assert.equal((await resolvePublic('none', config)).error, 'dns_failed');
  assert.equal((await resolvePublic('127.0.0.1', config)).error, 'private_address');
  assert.equal((await resolvePublic('[::1]', config)).error, 'private_address');
});

test('content types: pages, styles, images and fonts pass; media, archives and executables do not', () => {
  for (const ok of ['text/html; charset=utf-8', 'text/css', 'image/png', 'image/svg+xml', 'font/woff2', 'application/xhtml+xml', 'text/plain', '']) assert.equal(typeAllowed(ok), true, ok);
  for (const bad of ['video/mp4', 'audio/mpeg', 'application/zip', 'application/octet-stream', 'application/pdf', 'application/javascript', 'text/javascript', 'application/x-msdownload']) assert.equal(typeAllowed(bad), false, bad);
});

// -------------------------------------------------------------------------------------------------- tokens
test('session tokens are HMAC-signed, expire, and cannot be forged or altered', () => {
  const config = base({ tokenTtlMs: 60_000 });
  const { token, expiresAt } = signToken(config, undefined, 1_700_000_000_000);
  assert.match(token, /^kwp1\.\d+\.[A-Za-z0-9_-]{16}\.[A-Za-z0-9_-]{43}$/);
  assert.equal(expiresAt, 1_700_000_060_000);
  assert.deepEqual(Object.keys(verifyToken(config, token, 1_700_000_000_001)), ['nonce', 'expiresAt']);
  assert.equal(verifyToken(config, token, 1_700_000_060_000), null, 'expired');
  const parts = token.split('.');
  assert.equal(verifyToken(config, [parts[0], Number(parts[1]) + 999999, parts[2], parts[3]].join('.'), 1_700_000_000_001), null, 'extended expiry');
  assert.equal(verifyToken(config, [parts[0], parts[1], 'AAAAAAAAAAAAAAAA', parts[3]].join('.'), 1_700_000_000_001), null, 'other nonce');
  assert.equal(verifyToken(base({ secret: 'z'.repeat(40) }), token, 1_700_000_000_001), null, 'other secret');
  for (const junk of ['', 'kwp1', null, undefined, 'Bearer x', `${token}x`, `x${token}`]) assert.equal(verifyToken(config, junk, 1_700_000_000_001), null);
});

// ------------------------------------------------------------------------------------- the HTTP forwarder
async function target(t, handler) {
  const server = http.createServer(handler);
  await new Promise((r) => server.listen(0, '127.0.0.2', r)); // the "public" test site lives on 127.0.0.2; 127.0.0.1 stays blocked
  t.after(() => new Promise((r) => { server.closeAllConnections?.(); server.close(r); }));
  return server.address().port;
}
/** Config whose DNS names resolve to 127.0.0.1 and whose "public" predicate is overridden, so the real HTTP path can be exercised locally. */
function localConfig(port, extra = {}) {
  const map = { 'site.test.com': '127.0.0.2', 'other.test.com': '127.0.0.2', 'inner.test.com': '10.0.0.5', 'meta.test.com': '169.254.169.254' };
  return base({ ports: [port, 80, 443], resolve: async (host) => (map[host] ? [{ address: map[host], family: 4 }] : []), isPublic: (ip) => ip === '127.0.0.2' || isPublicIp(ip), ...extra });
}
async function forwarder(t, config) {
  const proxy = createWebProxy(config);
  const server = http.createServer((req, res) => { if (!proxy.handleHttp(req, res, { validOrigin: (r) => !r.headers.origin || r.headers.origin === 'https://kelffren.github.io' })) { res.writeHead(404); res.end(); } });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  t.after(() => new Promise((r) => { server.closeAllConnections?.(); server.close(r); }));
  const port = server.address().port;
  const { token } = proxy.openSession('tester');
  const get = (url, { headers = {}, method = 'GET', auth = true } = {}) => fetch(`http://127.0.0.1:${port}${FORWARD_PATH}?u=${encodeURIComponent(url)}`, { method, headers: { ...(auth ? { Authorization: `Bearer ${token}` } : {}), ...headers } });
  return { proxy, get, port, token };
}

test('the forwarder returns the page, strips framing/CSP/cookie headers and forwards no credentials', async (t) => {
  let seen;
  const port = await target(t, (req, res) => {
    seen = req.headers;
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'X-Frame-Options': 'DENY', 'Content-Security-Policy': "frame-ancestors 'none'", 'Set-Cookie': 'sid=1', 'Strict-Transport-Security': 'max-age=1', 'Access-Control-Allow-Origin': '*', ETag: '"v1"' });
    res.end('<h1>hola</h1>');
  });
  const { get } = await forwarder(t, localConfig(port));
  const reply = await get(`http://site.test.com:${port}/p?x=1`, { headers: { Cookie: 'office=SECRET', Origin: 'https://kelffren.github.io', Referer: 'https://kelffren.github.io/KeloSoftware/oficina/' } });
  assert.equal(reply.status, 200);
  assert.equal(await reply.text(), '<h1>hola</h1>');
  assert.equal(reply.headers.get('x-kelo-status'), '200');
  assert.equal(reply.headers.get('x-kelo-final-url'), `http://site.test.com:${port}/p?x=1`);
  assert.equal(reply.headers.get('access-control-allow-origin'), 'https://kelffren.github.io');
  assert.equal(reply.headers.get('etag'), '"v1"');
  for (const name of ['x-frame-options', 'content-security-policy', 'set-cookie', 'strict-transport-security']) assert.equal(reply.headers.get(name), null, name);
  assert.equal(seen.cookie, undefined); assert.equal(seen.authorization, undefined); assert.equal(seen.referer, undefined); assert.equal(seen.origin, undefined);
  assert.equal(seen.host, `site.test.com:${port}`);
  assert.match(seen['user-agent'], /KELO-WebProxy/);
});

test('every request needs a valid token, an allowed Origin and GET/HEAD', async (t) => {
  const port = await target(t, (req, res) => { res.writeHead(200, { 'Content-Type': 'text/plain' }); res.end('ok'); });
  const { get, token } = await forwarder(t, localConfig(port));
  const url = `http://site.test.com:${port}/`;
  assert.equal((await get(url, { auth: false })).status, 401);
  assert.equal((await get(url, { headers: { Authorization: 'Bearer kwp1.9999999999999.AAAAAAAAAAAAAAAA.' + 'A'.repeat(43) }, auth: false })).status, 401);
  assert.equal((await get(url, { headers: { Origin: 'https://evil.example' } })).status, 403);
  assert.equal((await get(url, { method: 'POST' })).status, 405);
  assert.equal((await get(url, { method: 'DELETE' })).status, 405);
  assert.equal((await get(url, { method: 'HEAD' })).status, 200);
  assert.equal((await get(url)).status, 200);
  const preflight = await fetch(`http://127.0.0.1:${(await forwarder(t, localConfig(port))).port}${FORWARD_PATH}`, { method: 'OPTIONS', headers: { Origin: 'https://kelffren.github.io', 'Access-Control-Request-Headers': 'authorization' } });
  assert.equal(preflight.status, 204); assert.match(preflight.headers.get('access-control-allow-headers'), /Authorization/i);
  assert.ok(token);
});

test('SSRF: private, loopback and metadata targets are refused, also behind DNS names and redirects', async (t) => {
  let reached = 0;
  const port = await target(t, (req, res) => {
    reached += 1;
    if (req.url === '/to-private') { res.writeHead(302, { Location: `http://inner.test.com:${port}/secret` }); res.end(); return; }
    if (req.url === '/to-meta') { res.writeHead(302, { Location: 'http://169.254.169.254/latest/meta-data/' }); res.end(); return; }
    if (req.url === '/to-file') { res.writeHead(302, { Location: 'file:///etc/passwd' }); res.end(); return; }
    if (req.url === '/to-other') { res.writeHead(302, { Location: `http://other.test.com:${port}/final` }); res.end(); return; }
    if (req.url === '/loop') { res.writeHead(302, { Location: '/loop' }); res.end(); return; }
    res.writeHead(200, { 'Content-Type': 'text/plain' }); res.end('final');
  });
  const { get } = await forwarder(t, localConfig(port));
  const err = async (url) => { const r = await get(url); return [r.status, r.headers.get('x-kelo-error')]; };
  assert.deepEqual(await err('http://127.0.0.1:' + port + '/'), [403, 'private_address']);
  assert.deepEqual(await err('http://localhost/'), [403, 'host_not_allowed']);
  assert.deepEqual(await err('http://[::1]:' + port + '/'), [403, 'private_address']);
  assert.deepEqual(await err(`http://inner.test.com:${port}/`), [403, 'private_address']);
  assert.deepEqual(await err(`http://meta.test.com:${port}/`), [403, 'private_address']);
  assert.deepEqual(await err('http://169.254.169.254/latest/meta-data/'), [403, 'private_address']);
  assert.deepEqual(await err('http://2130706433/'), [403, 'private_address']);
  assert.deepEqual(await err('file:///etc/passwd'), [400, 'bad_scheme']);
  assert.equal(reached, 0, 'no direct request may have reached the private listener');
  assert.deepEqual(await err(`http://site.test.com:${port}/to-private`), [403, 'private_address']);
  assert.deepEqual(await err(`http://site.test.com:${port}/to-meta`), [403, 'private_address']);
  assert.deepEqual(await err(`http://site.test.com:${port}/to-file`), [400, 'bad_scheme']);
  assert.deepEqual(await err(`http://site.test.com:${port}/loop`), [508, 'too_many_redirects']);
  const ok = await get(`http://site.test.com:${port}/to-other`);
  assert.equal(ok.status, 200); assert.equal(await ok.text(), 'final');
  assert.equal(ok.headers.get('x-kelo-final-url'), `http://other.test.com:${port}/final`);
});

test('the connection is pinned to the address that passed the check (a second DNS answer is never used)', async (t) => {
  const port = await target(t, (req, res) => { res.writeHead(200, { 'Content-Type': 'text/plain' }); res.end('pinned'); });
  let lookups = 0;
  const config = localConfig(port, { resolve: async () => { lookups += 1; return [{ address: '127.0.0.2', family: 4 }]; } });
  const { get } = await forwarder(t, config);
  assert.equal(await (await get(`http://rebind.test.com:${port}/`)).text(), 'pinned');
  assert.equal(lookups, 1, 'exactly one resolution per hop: the request connects to the checked address');
});

test('size, type and time limits are enforced', async (t) => {
  const port = await target(t, (req, res) => {
    if (req.url === '/video') { res.writeHead(200, { 'Content-Type': 'video/mp4' }); res.end('x'); return; }
    if (req.url === '/big-declared') { res.writeHead(200, { 'Content-Type': 'text/html', 'Content-Length': '5000' }); res.end('x'.repeat(5000)); return; }
    if (req.url === '/big-stream') { res.writeHead(200, { 'Content-Type': 'text/html' }); res.write('x'.repeat(3000)); res.end('y'.repeat(3000)); return; }
    if (req.url === '/slow') return; // never answers
    if (req.url === '/notfound') { res.writeHead(404, { 'Content-Type': 'text/html' }); res.end('nope'); return; }
    res.writeHead(200, { 'Content-Type': 'text/html' }); res.end('small');
  });
  const { get } = await forwarder(t, localConfig(port, { maxBytes: 4096, timeoutMs: 400, connectMs: 400 }));
  const s = async (path) => { const r = await get(`http://site.test.com:${port}${path}`); return [r.status, r.headers.get('x-kelo-error')]; };
  assert.deepEqual(await s('/video'), [415, 'unsupported_type']);
  assert.deepEqual(await s('/big-declared'), [413, 'too_large']);
  assert.deepEqual(await s('/big-stream'), [413, 'too_large']);
  assert.deepEqual(await s('/slow'), [504, 'timeout']);
  assert.deepEqual(await s('/small'), [200, null]);
  const missing = await get(`http://site.test.com:${port}/notfound`);
  assert.equal(missing.status, 200, 'upstream errors are passed in X-Kelo-Status, not as forwarder errors');
  assert.equal(missing.headers.get('x-kelo-status'), '404');
});

test('rate limits, per-token quota, daily quota and concurrency protect the free plan', async (t) => {
  const port = await target(t, (req, res) => { if (req.url === '/hold') return setTimeout(() => { res.writeHead(200, { 'Content-Type': 'text/plain' }); res.end('late'); }, 300); res.writeHead(200, { 'Content-Type': 'text/plain' }); res.end('x'.repeat(1000)); });
  const url = (path = '/') => `http://site.test.com:${port}${path}`;
  const code = async (f, path) => (await f.get(url(path))).status;
  const perToken = await forwarder(t, localConfig(port, { tokenPerMinute: 3 }));
  assert.deepEqual([await code(perToken), await code(perToken), await code(perToken), await code(perToken)], [200, 200, 200, 429]);
  const perIp = await forwarder(t, localConfig(port, { ipPerMinute: 2 }));
  assert.deepEqual([await code(perIp), await code(perIp), await code(perIp)], [200, 200, 429]);
  const bytes = await forwarder(t, localConfig(port, { tokenBytes: 1500 }));
  assert.deepEqual([await code(bytes), await code(bytes), await code(bytes)], [200, 200, 429]);
  const daily = await forwarder(t, localConfig(port, { dailyBytes: 1500 }));
  assert.deepEqual([await code(daily), await code(daily), await code(daily)], [200, 200, 429]);
  assert.equal(daily.proxy.openSession('x').error, 'quota', 'no new sessions once the daily budget is gone');
  const busy = await forwarder(t, localConfig(port, { maxConcurrentPerToken: 1 }));
  const slow = busy.get(url('/hold'));
  await new Promise((r) => setTimeout(r, 60));
  assert.equal(await code(busy, '/'), 429);
  assert.equal((await slow).status, 200);
  const mint = createWebProxy(localConfig(port, { mintPerMinute: 2 }));
  assert.deepEqual([!!mint.openSession('a').token, !!mint.openSession('a').token, mint.openSession('a').error, !!mint.openSession('b').token], [true, true, 'busy', true]);
});

// ------------------------------------------------------------------------------------- office integration
async function office(t, webProxy) {
  const dataDir = await mkdtemp(join(tmpdir(), 'office-wp-'));
  const server = await startServer({ port: 0, dataDir, staticDir: null, webProxy });
  t.after(async () => { await server.close(); await rm(dataDir, { recursive: true, force: true }); });
  return server;
}
async function member(port, name) {
  const socket = new WebSocket(`ws://127.0.0.1:${port}/ws?room=wp`);
  const inbox = [];
  socket.on('message', (raw) => inbox.push(JSON.parse(raw.toString())));
  await new Promise((resolve, reject) => { socket.once('open', resolve); socket.once('error', reject); });
  socket.send(JSON.stringify({ type: 'join', name }));
  const next = async (type, timeout = 2000) => { const end = Date.now() + timeout; while (Date.now() < end) { const i = inbox.findIndex((m) => m.type === type); if (i >= 0) return inbox.splice(i, 1)[0]; await new Promise((r) => setTimeout(r, 15)); } assert.fail(`no ${type}`); };
  await next('welcome');
  return { socket, inbox, next, send: (p) => socket.send(JSON.stringify(p)) };
}

test('office server: off by default (disabled answer, 404, /config says false)', async (t) => {
  const server = await office(t, {});
  const ana = await member(server.port, 'Ana');
  ana.send({ type: 'webproxy:open' });
  assert.deepEqual(await ana.next('webproxy:error'), { type: 'webproxy:error', code: 'disabled' });
  assert.equal((await fetch(`http://127.0.0.1:${server.port}${FORWARD_PATH}?u=https%3A%2F%2Fexample.com%2F`)).status, 404);
  assert.equal((await (await fetch(`http://127.0.0.1:${server.port}/config`)).json()).webProxy, false);
  ana.socket.close();
});

test('office server: webproxy:open gives a valid token to the requester only; the token works at the forwarder', async (t) => {
  const port = await target(t, (req, res) => { res.writeHead(200, { 'Content-Type': 'text/plain' }); res.end('through the office'); });
  const config = { enabled: true, secret: SECRET, allowAny: true, ports: [port], resolve: async () => [{ address: '127.0.0.2', family: 4 }], isPublic: () => true };
  const server = await office(t, config);
  const ana = await member(server.port, 'Ana');
  const bob = await member(server.port, 'Bob');
  assert.equal((await (await fetch(`http://127.0.0.1:${server.port}/config`)).json()).webProxy, true);
  ana.send({ type: 'webproxy:open' });
  const session = await ana.next('webproxy:session');
  assert.equal(session.forwardPath, FORWARD_PATH);
  assert.ok(verifyToken(resolveWebProxyConfig(config, {}), session.token));
  await new Promise((r) => setTimeout(r, 120));
  assert.equal(bob.inbox.some((m) => JSON.stringify(m).includes(session.token)), false, 'the token must not reach other participants');
  const reply = await fetch(`http://127.0.0.1:${server.port}${FORWARD_PATH}?u=${encodeURIComponent(`http://site.test.com:${port}/`)}`, { headers: { Authorization: `Bearer ${session.token}` } });
  assert.equal(await reply.text(), 'through the office');
  assert.equal((await fetch(`http://127.0.0.1:${server.port}${FORWARD_PATH}?u=${encodeURIComponent(`http://site.test.com:${port}/`)}`)).status, 401);
  for (let i = 0; i < 6; i += 1) ana.send({ type: 'webproxy:open' });
  await new Promise((r) => setTimeout(r, 150));
  assert.ok(ana.inbox.some((m) => m.type === 'webproxy:error' && m.code === 'busy'), 'opening sessions is rate limited per socket');
  ana.socket.close(); bob.socket.close();
});
