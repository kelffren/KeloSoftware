// Copyright 2026 KELO. Licensed under the Apache License, Version 2.0 (see ../remote-browser/LICENSE).
// Bridge between the office and the remote-browser gateway (modules/virtual-office/remote-browser).
//
//  - openSession(): the office server asks the gateway for a short-lived session token
//    (POST /kelo/v1/session with the broker secret). The token goes to the requesting office
//    socket only and is never logged.
//  - handleHttp(): narrow reverse proxy for sealed page assets (GET /rb/s/<sid>/a/<token>).
//  - handleUpgrade(): byte tunnel for the viewer WebSocket (/rb/ws) to the gateway's /ws.
// Nothing else of the gateway is reachable through the office: no broker route, no /healthz,
// no uploads or downloads, no e2e routes.
import http from 'node:http';
import https from 'node:https';
import net from 'node:net';
import tls from 'node:tls';

export const PROXY_PREFIX = '/rb';
const ASSET_PATH = /^\/rb\/s\/([A-Za-z0-9_-]{1,64})\/a\/([A-Za-z0-9_-]{16,8192})$/;
const HOP = new Set(['connection', 'keep-alive', 'proxy-authenticate', 'proxy-authorization', 'te', 'trailer', 'transfer-encoding', 'upgrade', 'set-cookie', 'set-cookie2']);

/** Returns null when the feature is not configured. Throws on a malformed configuration. */
export function resolveRemoteBrowserConfig(options = {}, env = process.env) {
  const gatewayUrl = options.gatewayUrl ?? env.REMOTE_BROWSER_GATEWAY_URL ?? '';
  const brokerSecret = options.brokerSecret ?? env.REMOTE_BROWSER_BROKER_SECRET ?? '';
  if (!gatewayUrl && !brokerSecret) return null;
  if (!gatewayUrl || !brokerSecret) throw new Error('REMOTE_BROWSER_GATEWAY_URL and REMOTE_BROWSER_BROKER_SECRET must be set together.');
  const url = new URL(gatewayUrl);
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.pathname !== '/' || url.search || url.hash) {
    throw new Error('REMOTE_BROWSER_GATEWAY_URL must be an http(s) origin without credentials or path.');
  }
  if (brokerSecret.length < 32) throw new Error('REMOTE_BROWSER_BROKER_SECRET must be at least 32 characters.');
  return { gateway: url, brokerSecret, maxTunnels: options.maxTunnels ?? 12, timeoutMs: options.timeoutMs ?? 8000 };
}

export function createRemoteBrowser(config, { validOrigin = () => true } = {}) {
  const client = config.gateway.protocol === 'https:' ? https : http;
  const tunnels = new Set();
  const port = Number(config.gateway.port || (config.gateway.protocol === 'https:' ? 443 : 80));

  /** Ask the gateway for a session token. Resolves to { token, expiresAt, subprotocol } or { error }. */
  async function openSession() {
    try {
      const response = await fetch(new URL('/kelo/v1/session', config.gateway), {
        method: 'POST',
        headers: { Authorization: `Bearer ${config.brokerSecret}` },
        signal: AbortSignal.timeout(config.timeoutMs),
        redirect: 'error',
      });
      const body = await response.json().catch(() => ({}));
      if (response.status === 429) return { error: body.error === 'full' ? 'full' : 'busy' };
      if (response.status === 401) return { error: 'misconfigured' };
      if (!response.ok || typeof body.token !== 'string' || typeof body.expiresAt !== 'number' || typeof body.subprotocol !== 'string') return { error: 'unavailable' };
      return { token: body.token, expiresAt: body.expiresAt, subprotocol: body.subprotocol };
    } catch { return { error: 'unavailable' }; }
  }

  /** Handles GET /rb/s/<sid>/a/<token>; returns true when the request was answered here. */
  function handleHttp(request, response) {
    const path = request.url?.split('?')[0] ?? '';
    if (!path.startsWith(`${PROXY_PREFIX}/`)) return false;
    const match = ASSET_PATH.exec(path);
    if (!match || (request.method !== 'GET' && request.method !== 'HEAD')) {
      response.writeHead(404, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
      response.end(JSON.stringify({ error: 'Not found' }));
      return true;
    }
    const headers = { host: config.gateway.host };
    for (const name of ['range', 'accept', 'if-none-match', 'if-modified-since']) if (request.headers[name]) headers[name] = request.headers[name];
    const upstream = client.request({ hostname: config.gateway.hostname, port, method: request.method, path: `/s/${match[1]}/a/${match[2]}`, headers, timeout: 30_000 }, (reply) => {
      const out = {};
      for (const [name, value] of Object.entries(reply.headers)) if (!HOP.has(name)) out[name] = value;
      // Page assets are loaded by an iframe on the office origin, which may differ from this server's.
      out['cross-origin-resource-policy'] = 'cross-origin';
      out['referrer-policy'] = 'no-referrer';
      response.writeHead(reply.statusCode ?? 502, out);
      reply.pipe(response);
      reply.on('error', () => response.destroy());
    });
    upstream.on('timeout', () => upstream.destroy());
    upstream.on('error', () => { if (!response.headersSent) { response.writeHead(502, { 'Content-Type': 'application/json' }); response.end(JSON.stringify({ error: 'Bad gateway' })); } else response.destroy(); });
    response.on('close', () => upstream.destroy());
    upstream.end();
    return true;
  }

  /** Handles an upgrade for /rb/ws; returns true when the socket was taken (or refused) here. */
  function handleUpgrade(request, socket, head) {
    let path;
    try { path = new URL(request.url, 'http://localhost').pathname; } catch { return false; }
    if (path !== `${PROXY_PREFIX}/ws`) return false;
    if (!validOrigin(request)) { socket.end('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n'); return true; }
    if (tunnels.size >= config.maxTunnels) { socket.end('HTTP/1.1 503 Service Unavailable\r\nConnection: close\r\n\r\n'); return true; }
    const h = request.headers;
    if (String(h.upgrade).toLowerCase() !== 'websocket' || !h['sec-websocket-key']) { socket.end('HTTP/1.1 400 Bad Request\r\nConnection: close\r\n\r\n'); return true; }
    const lines = ['GET /ws HTTP/1.1', `Host: ${config.gateway.host}`, 'Connection: Upgrade', 'Upgrade: websocket'];
    // Only the handshake headers are forwarded: no cookies, no Authorization, no client Origin.
    for (const [name, header] of [['sec-websocket-key', 'Sec-WebSocket-Key'], ['sec-websocket-version', 'Sec-WebSocket-Version'], ['sec-websocket-protocol', 'Sec-WebSocket-Protocol'], ['sec-websocket-extensions', 'Sec-WebSocket-Extensions']]) {
      const value = h[name];
      if (typeof value === 'string' && !/[\r\n]/.test(value) && value.length < 4096) lines.push(`${header}: ${value}`);
    }
    const upstream = config.gateway.protocol === 'https:'
      ? tls.connect({ host: config.gateway.hostname, port, servername: config.gateway.hostname })
      : net.connect({ host: config.gateway.hostname, port });
    tunnels.add(socket);
    const end = () => { tunnels.delete(socket); socket.destroy(); upstream.destroy(); };
    socket.on('error', end); socket.on('close', end); upstream.on('error', end); upstream.on('close', end);
    upstream.setTimeout(config.timeoutMs, () => { if (!upstream.pipedAlready) end(); });
    upstream.once(config.gateway.protocol === 'https:' ? 'secureConnect' : 'connect', () => {
      upstream.write(`${lines.join('\r\n')}\r\n\r\n`);
      if (head?.length) upstream.write(head);
      upstream.setTimeout(0);
      upstream.pipedAlready = true;
      upstream.pipe(socket); socket.pipe(upstream);
    });
    return true;
  }

  return { openSession, handleHttp, handleUpgrade, closeTunnels() { for (const socket of tunnels) socket.destroy(); tunnels.clear(); } };
}
