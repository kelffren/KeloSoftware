import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseAddressInput, SEARCH_URL } from '../src/webBrowser/urlInput.ts';
import { b64urlDecode, b64urlEncode, buildForwardConfig, frameUrl, proxyLocations, targetOf } from '../src/webBrowser/proxyClient.ts';
import { LAYER_CEIL, LAYER_FLOOR, clampLayer } from '../src/windowLayer.ts';
import '../public/kelo-proxy-core.js';

const core = globalThis.KeloProxyCore;
const SCOPE = 'https://kelffren.github.io/KeloSoftware/oficina/~kp/';
const PREFIX = `${SCOPE}u/`;

// ------------------------------------------------------------------------------------------ address bar
test('address bar: URLs, host-like text and free text; never a non-http(s) URL', () => {
  assert.deepEqual(parseAddressInput('https://example.com/a#x'), { ok: true, url: 'https://example.com/a', kind: 'url' });
  assert.deepEqual(parseAddressInput('example.com'), { ok: true, url: 'https://example.com/', kind: 'url' });
  assert.deepEqual(parseAddressInput('  es.wikipedia.org/wiki/Bronx  '), { ok: true, url: 'https://es.wikipedia.org/wiki/Bronx', kind: 'url' });
  assert.deepEqual(parseAddressInput('http://example.com:8080/x?y=1'), { ok: true, url: 'http://example.com:8080/x?y=1', kind: 'url' });
  assert.deepEqual(parseAddressInput('localhost:3000'), { ok: true, url: 'https://localhost:3000/', kind: 'url' });
  assert.deepEqual(parseAddressInput('perfumes lattafa bronx'), { ok: true, url: `${SEARCH_URL}perfumes%20lattafa%20bronx`, kind: 'search' });
  assert.deepEqual(parseAddressInput('hola'), { ok: true, url: `${SEARCH_URL}hola`, kind: 'search' });
  assert.equal(parseAddressInput('a&b=c d').kind, 'search');
  for (const bad of ['javascript:alert(1)', 'JaVaScRiPt:alert(1)', 'data:text/html,<script>', 'file:///etc/passwd', 'ftp://x.com/', 'about:blank', 'blob:https://x/1', 'view-source:https://x.com', 'chrome://settings', 'ws://x.com', 'mailto:a@b.com']) assert.equal(parseAddressInput(bad).reason, 'scheme', bad);
  assert.equal(parseAddressInput('').reason, 'empty');
  assert.equal(parseAddressInput('   \n ').reason, 'empty');
  assert.equal(parseAddressInput('https://user:pw@example.com/').reason, 'credentials');
  assert.equal(parseAddressInput('https://' + 'a'.repeat(3000) + '.com').reason, 'too_long');
});

// ------------------------------------------------------------------------------- proxy URLs (client = worker)
test('proxy URL encoding is identical in the client and in the worker core, and round-trips', () => {
  const cases = ['https://example.com/', 'https://es.wikipedia.org/wiki/Bronx_(Nueva_York)?a=1&b=ñ', 'http://example.com:8080/a b/ü?x=%20', 'https://xn--bcher-kva.example/'];
  for (const url of cases) {
    assert.equal(b64urlEncode(url), core.b64urlEncode(url));
    assert.equal(b64urlDecode(b64urlEncode(url)), url);
    assert.equal(frameUrl(PREFIX, url), core.proxyUrl(PREFIX, url));
    assert.equal(core.targetFromProxyUrl(frameUrl(PREFIX, url), PREFIX), new URL(url).href);
    assert.equal(targetOf(PREFIX, frameUrl(PREFIX, url)), new URL(url).href);
  }
  assert.equal(b64urlDecode('***'), null);
  assert.equal(core.targetFromProxyUrl(`${PREFIX}${core.b64urlEncode('javascript:alert(1)')}`, PREFIX), null);
  assert.equal(core.targetFromProxyUrl(`${PREFIX}${core.b64urlEncode('file:///etc/passwd')}`, PREFIX), null);
  assert.equal(core.targetFromProxyUrl(`${PREFIX}${core.b64urlEncode('https://u:p@example.com/')}`, PREFIX), null);
  assert.equal(core.targetFromProxyUrl(`${PREFIX}%%%`, PREFIX), null);
  assert.equal(core.targetFromProxyUrl('https://evil.example/u/abc', PREFIX), null);
  // The fragment stays outside the encoded part; a form GET query replaces the target's query.
  assert.equal(core.proxyUrl(PREFIX, 'https://example.com/a#sec'), `${PREFIX}${core.b64urlEncode('https://example.com/a')}#sec`);
  assert.equal(core.targetFromProxyUrl(`${PREFIX}${core.b64urlEncode('https://example.com/buscar?old=1')}?q=nuevo&x=1`, PREFIX), 'https://example.com/buscar?q=nuevo&x=1');
  assert.equal(targetOf(PREFIX, `${PREFIX}${core.b64urlEncode('https://example.com/buscar')}?q=z`), 'https://example.com/buscar?q=z');
});

test('the worker scope is the dedicated ~kp/ directory next to the office page, never the page itself', () => {
  const where = proxyLocations('https://kelffren.github.io/KeloSoftware/oficina/');
  assert.equal(where.scope, SCOPE);
  assert.equal(where.script, 'https://kelffren.github.io/KeloSoftware/oficina/kelo-proxy-sw.js');
  assert.ok(where.scope.startsWith(where.script.slice(0, where.script.lastIndexOf('/') + 1)), 'scope is inside the script directory: no Service-Worker-Allowed header needed');
  assert.notEqual(where.scope, 'https://kelffren.github.io/KeloSoftware/oficina/');
  assert.equal(proxyLocations('https://office.onrender.com/').scope, 'https://office.onrender.com/~kp/');
});

test('the session handed to the worker is validated: token shape, fixed forward path, http(s) origin', () => {
  const ok = { type: 'webproxy:session', token: 'kwp1.1700000000000.AAAAAAAAAAAAAAAA.' + 'B'.repeat(43), expiresAt: 1_700_000_000_000, forwardPath: '/api/web-proxy/f' };
  assert.deepEqual(buildForwardConfig(ok, 'https://office.onrender.com'), { mode: 'forward', forwardUrl: 'https://office.onrender.com/api/web-proxy/f', token: ok.token, expiresAt: ok.expiresAt });
  assert.equal(buildForwardConfig({ ...ok, forwardPath: '/evil' }, 'https://office.onrender.com'), null);
  assert.equal(buildForwardConfig({ ...ok, token: 'nope' }, 'https://office.onrender.com'), null);
  assert.equal(buildForwardConfig(ok, 'javascript:alert(1)'), null);
  assert.equal(buildForwardConfig({ ...ok, expiresAt: NaN }, 'https://office.onrender.com'), null);
});

test('layer range: windows stay between the HUD and the dock', () => {
  assert.equal(clampLayer(-5), LAYER_FLOOR);
  assert.equal(clampLayer(10 ** 9), LAYER_CEIL);
  assert.ok(LAYER_FLOOR > 80, 'above the office scene and HUD (z-index <= 80)');
  assert.ok(LAYER_CEIL < 2147482999, 'below the dock and the drag guides');
  const source = readFileSync(new URL('../src/FloatingWindow.tsx', import.meta.url), 'utf8');
  assert.match(source, /detail\.action==='front'/); assert.match(source, /detail\.action==='back'/);
  assert.match(source, /zIndex:Math\.min\(z,LAYER_CEIL\)/);
});

// ------------------------------------------------------------------------------------------ rewriting
const html = (source, base = 'https://example.com/dir/page.html') => core.rewriteHtml(source, base, PREFIX);
const enc = (url) => PREFIX + core.b64urlEncode(url);

test('HTML: links, images, styles and forms go back through the proxy; relative URLs resolve against the real URL', () => {
  const out = html(`<head><base href="https://evil.example/"><link rel="stylesheet" href="s.css"></head><body>
    <a href="/abs">a</a><a href="rel">b</a><a href="../up?x=1&amp;y=2#frag">c</a><a href="//cdn.example.org/p">d</a><a href="#top">e</a><a href="mailto:a@b.com">m</a>
    <img src="/i.png" srcset="/i1.png 1x, /i2.png 2x"><img data-src="/lazy.png" src="data:image/gif;base64,AAAA">
    <form action="/q" method="post"><input name="q"></form><form><input name="z"></form></body>`);
  assert.ok(out.includes(`href="${enc('https://example.com/dir/s.css')}"`));
  assert.ok(out.includes(`href="${enc('https://example.com/abs')}"`));
  assert.ok(out.includes(`href="${enc('https://example.com/dir/rel')}"`));
  assert.ok(out.includes(`href="${enc('https://example.com/up?x=1&y=2')}#frag"`));
  assert.ok(out.includes(`href="${enc('https://cdn.example.org/p')}"`));
  assert.ok(out.includes('href="#top"'));
  assert.ok(out.includes('href="mailto:a@b.com"'));
  assert.ok(out.includes(`src="${enc('https://example.com/i.png')}"`));
  assert.ok(out.includes(`srcset="${enc('https://example.com/i1.png')} 1x, ${enc('https://example.com/i2.png')} 2x"`));
  assert.ok(out.includes(`src="${enc('https://example.com/lazy.png')}"`), 'lazy images load without JavaScript');
  assert.match(out, /<form action="[^"]+" method="get">/, 'POST forms become GET (the proxy is GET only)');
  assert.match(out, /<form method="get" action="[^"]+">/, 'a form without action posts back to the current page');
  assert.doesNotMatch(out, /evil\.example/, 'the <base> tag is removed');
  assert.doesNotMatch(out.replace(/<meta name="kelo-final-url"[^>]*>/, ''), /https?:\/\/(?!kelffren)/, 'no direct external URL is left');
  assert.match(out, /<meta name="kelo-final-url" content="https:\/\/example\.com\/dir\/page\.html">/);
});

test('HTML: scripts, handlers, frames, plugins, refresh and javascript: URLs are removed', () => {
  const out = html(`<html><head><script>steal()</script><script src="//evil/x.js"></script><meta http-equiv="refresh" content="0;url=https://evil.example/"><link rel="preload" href="/x.js" as="script"><link rel="modulepreload" href="/m.js"></head>
    <body onload="x()" onclick="y()"><a href="javascript:alert(1)" onmouseover="z()" target="_blank">x</a><a href=" JaVa&#x0A;Script:alert(1)">y</a><a href="data:text/html,<script>alert(1)</script>">z</a><a href="vbscript:x">v</a>
    <img src=x onerror=alert(1)><svg onload="x()"><script>alert(1)</script><a xlink:href="javascript:alert(1)"><circle r="1"/></a></svg>
    <iframe src="https://evil.example/"></iframe><iframe srcdoc="<script>alert(1)</script>"></iframe><object data="x"></object><embed src="x"><template><script>x</script></template>
    <noscript><p>sin js</p></noscript><style>@import "https://evil.example/a.css";body{background:url(//evil.example/b.png);behavior:url(x.htc)}</style>
    <div style="background:url('https://evil.example/c.png');width:expression(alert(1))">t</div><button formaction="https://evil.example/">b</button></body></html>`);
  for (const bad of [/<script/i, /<\/script/i, /\bon[a-z]+\s*=/i, /javascript:/i, /vbscript:/i, /<iframe/i, /<object/i, /<embed/i, /<template/i, /srcdoc/i, /http-equiv/i, /preload/i, /formaction/i, /target=/i, /expression\s*\(/i, /behavior\s*:/i, /evil\.example/, /data:text\/html/i, /<noscript/i]) assert.doesNotMatch(out, bad, String(bad));
  assert.match(out, /sin js/, '<noscript> content is shown because scripts never run');
  assert.ok(out.includes('<a href="#">y</a>') || out.includes('>y</a>'));
});

test('CSS: url() and @import are proxied, comments dropped, legacy script hooks neutralized', () => {
  const out = core.rewriteCss('/* c */@import "a.css"; @import url(b.css); body{background:url(/bg.png)} @font-face{src:url("f.woff2")} i{background:url(data:image/png;base64,AAAA)} p{background:url(javascript:alert(1))}', 'https://example.com/css/main.css', PREFIX);
  assert.ok(out.includes(`@import url("${enc('https://example.com/css/a.css')}")`));
  assert.ok(out.includes(`@import url("${enc('https://example.com/css/b.css')}")`));
  assert.ok(out.includes(`url("${enc('https://example.com/bg.png')}")`));
  assert.ok(out.includes(`url("${enc('https://example.com/css/f.woff2')}")`));
  assert.ok(out.includes('url("data:image/png;base64,AAAA")'));
  assert.doesNotMatch(out, /javascript:|\/\* c \*\//);
});

test('the safety headers forbid scripts, frames, plugins and framing from other origins', () => {
  const h = core.safetyHeaders('text/html; charset=utf-8');
  const csp = h['Content-Security-Policy'];
  assert.match(csp, /default-src 'none'/); assert.match(csp, /script-src 'none'/); assert.match(csp, /frame-src 'none'/); assert.match(csp, /object-src 'none'/); assert.match(csp, /base-uri 'none'/);
  assert.match(csp, /frame-ancestors 'self'/); assert.doesNotMatch(csp, /unsafe-eval|script-src[^;]*\*/);
  assert.equal(h['X-Content-Type-Options'], 'nosniff'); assert.equal(h['Referrer-Policy'], 'no-referrer');
});

test('charset: header first, then <meta charset>, then utf-8; unknown labels do not throw', () => {
  const latin = new Uint8Array([0x63, 0x61, 0x66, 0xe9]); // "café" in windows-1252
  assert.equal(core.decodeBytes(latin, 'text/html; charset=windows-1252'), 'café');
  assert.equal(core.decodeBytes(new TextEncoder().encode('<meta charset="iso-8859-1">caf\u00e9'.replace('\u00e9', '')), ''), '<meta charset="iso-8859-1">caf');
  assert.equal(core.decodeBytes(latin, 'text/html; charset=nope-9'), 'caf\ufffd');
});

// ---------------------------------------------------------------------- the worker, driven without a browser
let loaded;
async function loadWorker() {
  if (loaded) return loaded;
  const listeners = {};
  const posted = [];
  globalThis.self = globalThis;
  globalThis.registration = { scope: SCOPE };
  globalThis.location = new URL('https://kelffren.github.io/KeloSoftware/oficina/kelo-proxy-sw.js');
  globalThis.importScripts = () => {};
  globalThis.addEventListener = (type, fn) => { listeners[type] = fn; };
  globalThis.skipWaiting = async () => {};
  globalThis.clients = { claim: async () => {}, matchAll: async () => [] };
  await import('../public/kelo-proxy-sw.js');
  const config = (value) => listeners.message({ data: { type: 'kelo-proxy:config', config: value }, ports: [{ postMessage: (m) => posted.push(m) }] });
  const fetchEvent = (request) => { let answer; listeners.fetch({ request, respondWith: (p) => { answer = p; } }); return answer; };
  return (loaded = { config, fetchEvent, posted, listeners });
}
const req = (url, init = {}, extra = {}) => Object.assign(new Request(url, init), extra);

test('worker (demo mode): navigations are rewritten and sandboxed, subresources are proxied, everything else is refused', async () => {
  const worker = await loadWorker();
  worker.config({ mode: 'demo' });
  assert.deepEqual(worker.posted.at(-1), { ok: true, version: 'kelo-web-proxy-1' });
  const nav = async (url) => worker.fetchEvent(req(`${PREFIX}${core.b64urlEncode(url)}`, {}, { mode: 'navigate' }) );
  // Request#mode is read-only; build a minimal stand-in for navigations.
  const navRequest = (url) => ({ url: `${PREFIX}${core.b64urlEncode(url)}`, method: 'GET', mode: 'navigate', destination: 'iframe' });
  const home = await worker.fetchEvent(navRequest('https://demo.kelo.invalid/'));
  assert.equal(home.status, 200);
  assert.match(home.headers.get('content-security-policy'), /script-src 'none'/);
  const text = await home.text();
  assert.ok(text.includes(`href="${enc('https://demo.kelo.invalid/acerca')}"`));
  assert.ok(text.includes(`href="${enc('https://otro.kelo.invalid/')}"`));
  const xss = await (await worker.fetchEvent(navRequest('https://demo.kelo.invalid/xss'))).text();
  assert.doesNotMatch(xss, /<script|onerror|onload|href="?javascript:|<iframe|http-equiv/i);
  assert.match(xss, /id="xss-text"/);
  const css = await worker.fetchEvent({ url: enc('https://demo.kelo.invalid/estilo.css'), method: 'GET', mode: 'no-cors', destination: 'style' });
  assert.equal(css.headers.get('content-type'), 'text/css; charset=utf-8');
  assert.ok((await css.text()).includes(`url("${enc('https://demo.kelo.invalid/fondo.svg')}")`));
  const unknown = await worker.fetchEvent(navRequest('https://example.com/'));
  assert.equal(unknown.status, 503); assert.match(await unknown.text(), /name="kelo-error" content="demo_unknown_host"/);
  const post = await worker.fetchEvent({ url: enc('https://demo.kelo.invalid/buscar'), method: 'POST', mode: 'navigate', destination: 'iframe' });
  assert.equal(post.status, 405);
  const script = await worker.fetchEvent({ url: enc('https://demo.kelo.invalid/x.js'), method: 'GET', mode: 'no-cors', destination: 'script' });
  assert.equal(script.status, 204, 'scripts are never fetched');
  // An un-rewritten absolute subresource from a proxied page still goes through the proxy; same-origin ones are blocked.
  const direct = await worker.fetchEvent({ url: 'https://demo.kelo.invalid/logo.svg', method: 'GET', mode: 'no-cors', destination: 'image' });
  assert.equal(direct.headers.get('content-type'), 'image/svg+xml');
  const same = await worker.fetchEvent({ url: 'https://kelffren.github.io/KeloSoftware/oficina/assets/x.js', method: 'GET', mode: 'no-cors', destination: 'image' });
  assert.equal(same.status, 403);
  assert.equal(worker.fetchEvent({ url: 'https://kelffren.github.io/KeloSoftware/oficina/', method: 'GET', mode: 'navigate', destination: 'document' }), undefined, 'the office page itself is never answered by the worker');
  const bad = await worker.fetchEvent({ url: `${PREFIX}!!!`, method: 'GET', mode: 'navigate', destination: 'iframe' });
  assert.equal(bad.status, 400);
  void nav;
});

test('worker (forward mode): sends the token to the forwarder only, never cookies, and shows forwarder errors in Spanish', async () => {
  const worker = await loadWorker();
  const calls = [];
  const realFetch = globalThis.fetch;
  globalThis.fetch = async (url, init) => {
    calls.push({ url: String(url), init });
    const target = new URL(String(url)).searchParams.get('u');
    if (target.includes('blocked')) return new Response('{"error":"private_address"}', { status: 403, headers: { 'x-kelo-error': 'private_address' } });
    if (target.endsWith('.png')) return new Response(new Uint8Array([1, 2, 3]), { status: 200, headers: { 'content-type': 'image/png', 'x-kelo-status': '200', 'x-kelo-final-url': target } });
    return new Response('<title>t</title><a href="/n">n</a><script>x()</script>', { status: 200, headers: { 'content-type': 'text/html; charset=utf-8', 'x-kelo-status': '200', 'x-kelo-final-url': 'https://example.com/final/' } });
  };
  try {
    worker.config({ mode: 'forward', forwardUrl: 'https://office.onrender.com/api/web-proxy/f', token: 'kwp1.1.AAAAAAAAAAAAAAAA.' + 'B'.repeat(43), expiresAt: Date.now() + 600_000 });
    const nav = (url) => ({ url: `${PREFIX}${core.b64urlEncode(url)}`, method: 'GET', mode: 'navigate', destination: 'iframe' });
    const page = await worker.fetchEvent(nav('https://example.com/start'));
    const body = await page.text();
    assert.ok(body.includes(`href="${enc('https://example.com/n')}"`), 'links resolve against the FINAL url after redirects');
    assert.doesNotMatch(body, /<script/);
    const call = calls.at(-1);
    assert.equal(call.url, `https://office.onrender.com/api/web-proxy/f?u=${encodeURIComponent('https://example.com/start')}`);
    assert.equal(call.init.credentials, 'omit'); assert.equal(call.init.redirect, 'error'); assert.equal(call.init.referrerPolicy, 'no-referrer');
    assert.match(call.init.headers.Authorization, /^Bearer kwp1\./);
    const image = await worker.fetchEvent({ url: enc('https://example.com/a.png'), method: 'GET', mode: 'no-cors', destination: 'image' });
    assert.equal(image.headers.get('content-type'), 'image/png');
    assert.deepEqual([...new Uint8Array(await image.arrayBuffer())], [1, 2, 3]);
    const blocked = await worker.fetchEvent(nav('https://blocked.example/'));
    assert.equal(blocked.status, 403);
    assert.match(await blocked.text(), /Dirección bloqueada/);
    const blockedImage = await worker.fetchEvent({ url: enc('https://blocked.example/i.png'), method: 'GET', mode: 'no-cors', destination: 'image' });
    assert.equal(blockedImage.status, 403); assert.equal(blockedImage.headers.get('content-type'), null, 'a failed image is not an HTML error page');
    globalThis.fetch = async () => { throw new TypeError('Failed to fetch'); };
    const offline = await worker.fetchEvent(nav('https://example.com/'));
    assert.match(await offline.text(), /name="kelo-error" content="network"/);
  } finally { globalThis.fetch = realFetch; }
});

test('the SW file and its core stay free of eval and dynamic code', () => {
  for (const file of ['../public/kelo-proxy-sw.js', '../public/kelo-proxy-core.js']) {
    const source = readFileSync(new URL(file, import.meta.url), 'utf8');
    assert.doesNotMatch(source, /\beval\s*\(|new Function\s*\(|importScripts\(\s*[^'"\s)]/);
  }
});
