/* Copyright 2026 KELO. Service Worker of the office web browser ("KELO Web Proxy").
   Registered with scope <office>/~kp/ ONLY, so it never controls the office page or the rest of the site
   (Pages cannot send Service-Worker-Allowed, so the scope must stay inside this script's directory anyway).
   It controls just the iframe of the browser window, whose documents live at <scope>u/<base64url(real URL)>.
   Every request of that iframe (the page, and its images/styles/fonts, even cross-origin ones) reaches this worker,
   which asks the office forwarder (or, in demo mode, its own built-in demo site) and rewrites the answer. */
importScripts('kelo-proxy-core.js');
const core = self.KeloProxyCore;
const SCOPE = self.registration.scope;            // https://host/…/~kp/
const PREFIX = SCOPE + 'u/';
const VERSION = 'kelo-web-proxy-1';
const NO_BODY_DESTINATIONS = new Set(['script', 'worker', 'sharedworker', 'serviceworker', 'audio', 'video', 'track', 'object', 'embed', 'iframe', 'frame', 'manifest', 'report', 'xslt', 'audioworklet', 'paintworklet']);
const FORWARD_TIMEOUT_MS = 20000;

let config = null; // { mode: 'demo' } | { mode: 'forward', forwardUrl, token, expiresAt }

const validConfig = (c) => c && ((c.mode === 'demo') || (c.mode === 'forward' && typeof c.forwardUrl === 'string' && /^https?:\/\//.test(c.forwardUrl) && typeof c.token === 'string' && Number.isFinite(c.expiresAt)));

self.addEventListener('install', (event) => event.waitUntil(self.skipWaiting()));
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));
self.addEventListener('message', (event) => {
  const data = event.data || {};
  if (data.type === 'kelo-proxy:config' && validConfig(data.config)) { config = data.config; event.ports && event.ports[0] && event.ports[0].postMessage({ ok: true, version: VERSION }); }
  else if (data.type === 'kelo-proxy:ping') event.ports && event.ports[0] && event.ports[0].postMessage({ ok: true, version: VERSION, scope: SCOPE, mode: config ? config.mode : null });
});

/** The office page holds the session; when this worker was restarted it asks the page again. */
async function pullConfig() {
  const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
  for (const client of windows) {
    if (client.url.indexOf(PREFIX) === 0) continue; // a proxied frame, not the office page
    const answer = await new Promise((resolve) => {
      const channel = new MessageChannel();
      const timer = setTimeout(() => resolve(null), 1500);
      channel.port1.onmessage = (event) => { clearTimeout(timer); resolve(event.data); };
      try { client.postMessage({ type: 'kelo-proxy:need-config' }, [channel.port2]); } catch (e) { clearTimeout(timer); resolve(null); }
    });
    if (answer && validConfig(answer.config)) return answer.config;
  }
  return null;
}
async function currentConfig(force) {
  if (!force && config && (config.mode === 'demo' || config.expiresAt > Date.now() + 5000)) return config;
  const pulled = await pullConfig();
  if (pulled) config = pulled;
  return pulled && (pulled.mode === 'demo' || pulled.expiresAt > Date.now()) ? pulled : null;
}

const respond = (status, contentType, body, cache) => new Response(body, { status, headers: core.safetyHeaders(contentType, cache) });
const errorResponse = (code, navigate, finalUrl, status) => navigate
  ? respond(status || 502, 'text/html; charset=utf-8', core.errorHtml(code, finalUrl))
  : new Response(null, { status: status || 502, headers: { 'X-Kelo-Error': code, 'Cross-Origin-Resource-Policy': 'same-origin' } });
const bytesOf = (text) => new TextEncoder().encode(text);

/** One upstream answer: { status, type, bytes, finalUrl } or { error, status }. */
async function upstream(target, retried) {
  const cfg = await currentConfig(!!retried);
  if (!cfg) return { error: 'no_config', status: 503 };
  if (cfg.mode === 'demo') {
    const demo = core.demoResponse(target);
    if (!demo) return { error: 'demo_unknown_host', status: 503 };
    return { status: demo.status, type: demo.type, bytes: bytesOf(demo.body), finalUrl: target };
  }
  let reply;
  try {
    reply = await fetch(cfg.forwardUrl + '?u=' + encodeURIComponent(target), {
      method: 'GET', headers: { Authorization: 'Bearer ' + cfg.token }, credentials: 'omit', cache: 'no-store', redirect: 'error', referrerPolicy: 'no-referrer', mode: 'cors', signal: AbortSignal.timeout(FORWARD_TIMEOUT_MS),
    });
  } catch (e) { return { error: e && e.name === 'TimeoutError' ? 'timeout' : 'network', status: 504 }; }
  const code = reply.headers.get('x-kelo-error');
  if (code || !reply.ok) {
    if (code === 'invalid_token' && !retried) { config = null; return upstream(target, true); }
    return { error: code || 'internal', status: reply.status === 401 ? 401 : reply.status };
  }
  const bytes = new Uint8Array(await reply.arrayBuffer());
  return { status: Number(reply.headers.get('x-kelo-status')) || 200, type: reply.headers.get('content-type') || 'application/octet-stream', bytes, finalUrl: reply.headers.get('x-kelo-final-url') || target };
}

async function serve(request, target, navigate) {
  if (request.method !== 'GET' && request.method !== 'HEAD') return errorResponse('method_not_allowed', navigate, target, 405);
  if (!navigate && NO_BODY_DESTINATIONS.has(request.destination)) return new Response(null, { status: 204, headers: { 'Cross-Origin-Resource-Policy': 'same-origin' } });
  const answer = await upstream(target, false);
  if (answer.error) return errorResponse(answer.error, navigate, target, answer.status);
  const type = (answer.type || '').toLowerCase();
  const safeStatus = [204, 205, 304].includes(answer.status) || answer.status < 200 ? 200 : answer.status;
  const asset = navigate ? 'no-store' : 'private, max-age=300';
  if (/^(text\/html|application\/xhtml\+xml)/.test(type)) {
    const text = core.decodeBytes(answer.bytes, type);
    return new Response(request.method === 'HEAD' ? null : core.rewriteHtml(text, answer.finalUrl, PREFIX), { status: safeStatus, headers: core.safetyHeaders('text/html; charset=utf-8', 'no-store') });
  }
  if (/^text\/css/.test(type)) return respond(safeStatus, 'text/css; charset=utf-8', core.rewriteCss(core.decodeBytes(answer.bytes, type), answer.finalUrl, PREFIX), asset);
  if (navigate && /^image\/svg\+xml/.test(type)) return respond(safeStatus, 'image/svg+xml', answer.bytes, asset); // CSP + sandbox keep it inert
  return respond(safeStatus, answer.type || 'application/octet-stream', request.method === 'HEAD' ? null : answer.bytes, asset);
}

self.addEventListener('fetch', (event) => {
  const request = event.request;
  const navigate = request.mode === 'navigate';
  if (request.url.indexOf(SCOPE) === 0) {
    const target = core.targetFromProxyUrl(request.url, PREFIX);
    event.respondWith(target ? serve(request, target, navigate) : errorResponse('bad_url', navigate, '', 400));
    return;
  }
  if (navigate) return; // not ours
  // A subresource of a proxied page that was not rewritten (e.g. built by CSS): send it through the proxy, never directly.
  let url; try { url = new URL(request.url); } catch (e) { return; }
  if (url.origin === self.location.origin) { event.respondWith(errorResponse('same_origin_blocked', false, '', 403)); return; }
  const target = core.normalizeTarget(request.url);
  event.respondWith(target ? serve(request, target, false) : errorResponse('bad_scheme', false, '', 400));
});
