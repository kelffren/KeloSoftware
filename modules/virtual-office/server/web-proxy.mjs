// Copyright 2026 KELO. Forwarder for the office embedded web browser ("KELO Web Proxy").
//
// The browser side (public/kelo-proxy-sw.js, a Service Worker) does the rewriting. This module only FORWARDS:
// it fetches one http(s) page or asset and returns it with the headers that stop embedding removed.
// A forwarder that fetches arbitrary URLs is an OPEN PROXY, so everything below is a mitigation:
//
//   - OFF by default: WEB_PROXY_ENABLED=1 and WEB_PROXY_SECRET (>= 32 chars) are both required.
//   - Short-lived session token (HMAC), minted only to a socket that already joined an office room.
//   - Host policy: WEB_PROXY_ALLOW_HOSTS (patterns) or the explicit WEB_PROXY_ALLOW_ANY=1; WEB_PROXY_DENY_HOSTS always wins.
//   - SSRF: only http(s) on ports 80/443/8080/8443; no credentials in the URL; DNS is resolved HERE, every address must be
//     public, and the connection is pinned to the checked address (no second lookup => no DNS rebinding); redirects are
//     followed manually (max 5) and each hop goes through the same checks.
//   - GET/HEAD only; no cookies, Authorization or Referer are forwarded; Set-Cookie never comes back.
//   - Limits: per-token and per-IP request rates, per-token and daily byte quotas (Render free: 5 GB/month outbound for the
//     whole workspace, and going over suspends the free services), response size cap, content-type allowlist, timeouts,
//     global/per-token concurrency.
//   - Logs: counters and reason codes only, never URLs, tokens or IPs.
import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import dns from 'node:dns';
import http from 'node:http';
import https from 'node:https';
import net from 'node:net';

export const FORWARD_PATH = '/api/web-proxy/f';
export const TOKEN_PREFIX = 'kwp1';
export const ALLOWED_PORTS = [80, 443, 8080, 8443];
const TOKEN_RE = /^kwp1\.(\d{10,13})\.([A-Za-z0-9_-]{16})\.([A-Za-z0-9_-]{43})$/;
const MAX_URL = 2048;
const MAX_REDIRECTS = 5;

const truthy = (value) => value === true || value === '1' || value === 'true' || value === 'on';
const list = (value) => String(value ?? '').split(',').map((part) => part.trim().toLowerCase()).filter(Boolean);

/** Returns null when the forwarder is off. Throws on a half-configured or unsafe-by-omission setup. */
export function resolveWebProxyConfig(options = {}, env = process.env) {
  if (!truthy(options.enabled ?? env.WEB_PROXY_ENABLED)) return null;
  const secret = options.secret ?? env.WEB_PROXY_SECRET ?? '';
  if (secret.length < 32) throw new Error('WEB_PROXY_SECRET must be at least 32 characters when WEB_PROXY_ENABLED=1.');
  const allowHosts = options.allowHosts ?? list(env.WEB_PROXY_ALLOW_HOSTS);
  const allowAny = truthy(options.allowAny ?? env.WEB_PROXY_ALLOW_ANY);
  if (!allowHosts.length && !allowAny) throw new Error('Set WEB_PROXY_ALLOW_HOSTS (comma-separated, e.g. example.com,*.wikipedia.org) or WEB_PROXY_ALLOW_ANY=1 explicitly.');
  const num = (key, fallback) => { const v = Number(options[key] ?? env[`WEB_PROXY_${key.replace(/[A-Z]/g, (c) => `_${c}`).toUpperCase()}`] ?? fallback); return Number.isFinite(v) && v > 0 ? v : fallback; };
  return {
    secret,
    allowHosts,
    allowAny,
    denyHosts: options.denyHosts ?? list(env.WEB_PROXY_DENY_HOSTS),
    ports: options.ports ?? ALLOWED_PORTS,
    tokenTtlMs: num('tokenTtlMs', 20 * 60_000),
    maxBytes: num('maxBytes', 3 * 1024 * 1024),
    tokenBytes: num('tokenBytes', 25 * 1024 * 1024),
    dailyBytes: options.dailyBytes ?? num('dailyMb', 60) * 1024 * 1024,
    tokenPerMinute: num('tokenPerMinute', 90),
    ipPerMinute: num('ipPerMinute', 120),
    mintPerMinute: num('mintPerMinute', 6),
    timeoutMs: num('timeoutMs', 15_000),
    connectMs: num('connectMs', 8_000),
    maxConcurrent: num('maxConcurrent', 6),
    maxConcurrentPerToken: num('maxConcurrentPerToken', 3),
    // Tests only (code option, never read from the environment): replaces the public-address predicate.
    isPublic: options.isPublic ?? isPublicIp,
    resolve: options.resolve ?? ((host) => dns.promises.lookup(host, { all: true, verbatim: true })),
    now: options.now ?? Date.now,
  };
}

// ---------------------------------------------------------------------------------------------------- IP policy
const blocked = new net.BlockList();
for (const [net4, bits] of [['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8], ['169.254.0.0', 16], ['172.16.0.0', 12], ['192.0.0.0', 24], ['192.0.2.0', 24], ['192.88.99.0', 24], ['192.168.0.0', 16], ['198.18.0.0', 15], ['198.51.100.0', 24], ['203.0.113.0', 24], ['224.0.0.0', 4], ['240.0.0.0', 4]]) blocked.addSubnet(net4, bits, 'ipv4');
for (const [net6, bits] of [['::', 128], ['::1', 128], ['64:ff9b::', 96], ['64:ff9b:1::', 48], ['100::', 64], ['2001::', 32], ['2001:db8::', 32], ['2002::', 16], ['fc00::', 7], ['fe80::', 10], ['fec0::', 10], ['ff00::', 8]]) blocked.addSubnet(net6, bits, 'ipv6');

/** IPv4-mapped IPv6 (::ffff:a.b.c.d or ::ffff:aabb:ccdd) -> the IPv4 address; anything else unchanged. */
function unmap(ip) {
  const lower = ip.toLowerCase();
  const dotted = /^(?:0{0,4}:){0,5}ffff:(\d+\.\d+\.\d+\.\d+)$/.exec(lower) ?? /^::ffff:(\d+\.\d+\.\d+\.\d+)$/.exec(lower);
  if (dotted) return dotted[1];
  const hex = /^(?:0{0,4}:){0,5}ffff:([0-9a-f]{1,4}):([0-9a-f]{1,4})$/.exec(lower);
  if (hex) { const hi = parseInt(hex[1], 16), lo = parseInt(hex[2], 16); return `${hi >> 8}.${hi & 255}.${lo >> 8}.${lo & 255}`; }
  return ip;
}

/** True only for a globally routable unicast address. Anything unparseable is NOT public. */
export function isPublicIp(address) {
  const ip = unmap(String(address ?? '').replace(/^\[|\]$/g, '').replace(/%.*$/, ''));
  const family = net.isIP(ip);
  if (!family) return false;
  return !blocked.check(ip, family === 4 ? 'ipv4' : 'ipv6');
}

// --------------------------------------------------------------------------------------------------- host policy
const INTERNAL_SUFFIXES = ['.localhost', '.local', '.internal', '.lan', '.home', '.corp', '.intranet', '.private', '.invalid', '.test', '.example', '.onion', '.arpa'];
function hostMatches(host, pattern) {
  if (pattern.startsWith('*.')) return host.endsWith(pattern.slice(1)) && host.length > pattern.length - 1;
  return host === pattern;
}

/** Parses and validates a target. Returns { url } or { error, status }. Does no network access. */
export function parseTarget(raw, config) {
  const text = String(raw ?? '');
  if (!text || text.length > MAX_URL || /[\u0000-\u001f\u007f\s]/.test(text)) return { error: 'bad_url', status: 400 };
  let url;
  try { url = new URL(text); } catch { return { error: 'bad_url', status: 400 }; }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return { error: 'bad_scheme', status: 400 };
  if (url.username || url.password) return { error: 'credentials_in_url', status: 400 };
  const port = Number(url.port || (url.protocol === 'https:' ? 443 : 80));
  if (!config.ports.includes(port)) return { error: 'port_not_allowed', status: 403 };
  const host = url.hostname.toLowerCase().replace(/\.$/, '');
  if (!host) return { error: 'bad_url', status: 400 };
  const literal = net.isIP(host.replace(/^\[|\]$/g, ''));
  if (!literal) {
    if (!host.includes('.') || INTERNAL_SUFFIXES.some((suffix) => host.endsWith(suffix))) return { error: 'host_not_allowed', status: 403 };
  }
  if (config.denyHosts.some((pattern) => hostMatches(host, pattern))) return { error: 'host_denied', status: 403 };
  if (config.allowHosts.length) { if (!config.allowHosts.some((pattern) => hostMatches(host, pattern))) return { error: 'host_not_allowed', status: 403 }; } else if (!config.allowAny) return { error: 'host_not_allowed', status: 403 };
  return { url, host, port };
}

/** Resolves the host and returns one checked address. EVERY resolved address must be public. */
export async function resolvePublic(host, config) {
  const bare = host.replace(/^\[|\]$/g, '');
  const rows = net.isIP(bare) ? [{ address: bare, family: net.isIP(bare) }] : await config.resolve(bare);
  if (!rows?.length) return { error: 'dns_failed', status: 502 };
  if (!rows.every((row) => config.isPublic(row.address))) return { error: 'private_address', status: 403 };
  return { address: rows[0].address, family: rows[0].family ?? net.isIP(rows[0].address) };
}

// ------------------------------------------------------------------------------------------------------ tokens
const b64url = (buffer) => buffer.toString('base64url');
export function signToken(config, nonce = b64url(randomBytes(12)).slice(0, 16), now = config.now()) {
  const expiresAt = now + config.tokenTtlMs;
  const body = `${TOKEN_PREFIX}.${expiresAt}.${nonce}`;
  return { token: `${body}.${b64url(createHmac('sha256', config.secret).update(body).digest())}`, expiresAt };
}
/** Returns { nonce, expiresAt } for a valid, unexpired token; otherwise null. */
export function verifyToken(config, token, now = config.now()) {
  const match = TOKEN_RE.exec(String(token ?? ''));
  if (!match) return null;
  const body = `${TOKEN_PREFIX}.${match[1]}.${match[2]}`;
  const expected = createHmac('sha256', config.secret).update(body).digest();
  let given; try { given = Buffer.from(match[3], 'base64url'); } catch { return null; }
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;
  const expiresAt = Number(match[1]);
  if (!(expiresAt > now)) return null;
  return { nonce: match[2], expiresAt };
}

// ------------------------------------------------------------------------------------------------ content policy
const TYPE_ALLOW = [/^text\/(html|css|plain|xml)$/, /^application\/(xhtml\+xml|xml)$/, /^image\/(png|jpe?g|gif|webp|avif|bmp|svg\+xml|x-icon|vnd\.microsoft\.icon)$/, /^font\//, /^application\/(font-woff2?|vnd\.ms-fontobject|x-font-[\w-]+)$/];
export const typeAllowed = (contentType) => { const base = String(contentType ?? '').split(';')[0].trim().toLowerCase(); return !base || TYPE_ALLOW.some((rule) => rule.test(base)); };
const PASS = ['content-type', 'content-encoding', 'content-language', 'last-modified', 'etag'];
const FORWARD_HEADERS = { 'user-agent': 'Mozilla/5.0 (compatible; KELO-WebProxy/1; +https://github.com/kelffren/KeloSoftware)', 'accept-language': 'es,en;q=0.8', 'accept-encoding': 'gzip, deflate, br' };

export function createWebProxy(config) {
  const tokens = new Map(); // nonce -> { start, count, bytes, active }
  const ips = new Map(); // ip -> { start, count }
  const mints = new Map(); // key -> { start, count }
  let day = { id: Math.floor(config.now() / 86_400_000), bytes: 0 };
  let active = 0;
  const stats = { ok: 0, blocked: 0, errors: 0 };

  const dailyOpen = () => { const id = Math.floor(config.now() / 86_400_000); if (id !== day.id) day = { id, bytes: 0 }; return day.bytes < config.dailyBytes; };
  function bump(map, key, limit, windowMs = 60_000) {
    const now = config.now();
    let bucket = map.get(key);
    if (!bucket || now - bucket.start >= windowMs) { bucket = { start: now, count: 0 }; map.set(key, bucket); }
    if (map.size > 5000) for (const [k, v] of map) if (now - v.start >= windowMs) map.delete(k);
    if (bucket.count >= limit) return false;
    bucket.count += 1; return true;
  }

  /** Mint a session token for an office member. Returns { token, expiresAt } or { error }. */
  function openSession(key = 'anon') {
    if (!bump(mints, key, config.mintPerMinute)) return { error: 'busy' };
    if (!dailyOpen()) return { error: 'quota' };
    return signToken(config);
  }

  async function fetchOnce(url, address, family, signal) {
    const lib = url.protocol === 'https:' ? https : http;
    return new Promise((resolve, reject) => {
      const request = lib.request({
        protocol: url.protocol, hostname: url.hostname.replace(/^\[|\]$/g, ''), port: url.port || undefined, path: `${url.pathname}${url.search}`, method: 'GET',
        headers: { host: url.host, accept: '*/*', ...FORWARD_HEADERS },
        // Pin the connection to the address that passed the public-address check.
        lookup: (_host, _options, callback) => (_options?.all ? callback(null, [{ address, family }]) : callback(null, address, family)),
        servername: net.isIP(url.hostname.replace(/^\[|\]$/g, '')) ? undefined : url.hostname,
        timeout: config.connectMs, signal, agent: false,
      }, resolve);
      request.on('timeout', () => request.destroy(Object.assign(new Error('timeout'), { code: 'ETIMEDOUT' })));
      request.on('error', reject);
      request.end();
    });
  }

  /** Core: validate, fetch with redirect handling, buffer within limits. Never throws. */
  async function forward(rawUrl, method = 'GET') {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), config.timeoutMs);
    try {
      let target = rawUrl;
      for (let hop = 0; hop <= MAX_REDIRECTS; hop += 1) {
        const parsed = parseTarget(target, config);
        if (parsed.error) return { error: parsed.error, status: parsed.status };
        const resolved = await resolvePublic(parsed.host, config);
        if (resolved.error) return { error: resolved.error, status: resolved.status };
        const reply = await fetchOnce(parsed.url, resolved.address, resolved.family, controller.signal);
        const code = reply.statusCode ?? 0;
        if ([301, 302, 303, 307, 308].includes(code) && reply.headers.location) {
          reply.resume();
          try { target = new URL(reply.headers.location, parsed.url).href; } catch { return { error: 'bad_redirect', status: 502 }; }
          continue;
        }
        if (!typeAllowed(reply.headers['content-type'])) { reply.resume(); return { error: 'unsupported_type', status: 415 }; }
        const declared = Number(reply.headers['content-length'] ?? 0);
        if (declared > config.maxBytes) { reply.resume(); return { error: 'too_large', status: 413 }; }
        if (method === 'HEAD') { reply.resume(); return { status: 200, upstream: code, finalUrl: parsed.url.href, headers: pick(reply.headers), body: Buffer.alloc(0) }; }
        const chunks = []; let size = 0;
        for await (const chunk of reply) {
          size += chunk.length;
          if (size > config.maxBytes) { reply.destroy(); return { error: 'too_large', status: 413 }; }
          chunks.push(chunk);
        }
        return { status: 200, upstream: code, finalUrl: parsed.url.href, headers: pick(reply.headers), body: Buffer.concat(chunks) };
      }
      return { error: 'too_many_redirects', status: 508 };
    } catch (cause) {
      if (controller.signal.aborted || cause?.code === 'ETIMEDOUT') return { error: 'timeout', status: 504 };
      return { error: 'fetch_failed', status: 502 };
    } finally { clearTimeout(timer); }
  }
  const pick = (headers) => { const out = {}; for (const name of PASS) if (headers[name]) out[name] = headers[name]; return out; };

  /** Client IP: the last X-Forwarded-For entry is the one Render's proxy appended. */
  function clientIp(request) {
    const forwarded = String(request.headers['x-forwarded-for'] ?? '').split(',').map((part) => part.trim()).filter(Boolean);
    return forwarded.at(-1) ?? request.socket.remoteAddress ?? 'unknown';
  }

  /** Handles GET|HEAD /api/web-proxy/f?u=<url>. Returns true when the request was for this module. */
  function handleHttp(request, response, { validOrigin = () => true, security = {} } = {}) {
    const url = new URL(request.url ?? '/', 'http://localhost');
    if (url.pathname !== FORWARD_PATH) return false;
    const origin = request.headers.origin;
    const base = { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'Access-Control-Expose-Headers': 'X-Kelo-Final-Url, X-Kelo-Status, X-Kelo-Error', ...security };
    if (origin) { base['Access-Control-Allow-Origin'] = origin; base.Vary = 'Origin'; }
    const fail = (status, code) => { stats[status === 403 || status === 400 || status === 415 ? 'blocked' : 'errors'] += 1; response.writeHead(status, { ...base, 'Content-Type': 'application/json', 'X-Kelo-Error': code }); response.end(JSON.stringify({ error: code })); };
    if (request.method === 'OPTIONS') { response.writeHead(204, { ...base, 'Access-Control-Allow-Methods': 'GET, HEAD, OPTIONS', 'Access-Control-Allow-Headers': 'Authorization', 'Access-Control-Max-Age': '600' }); response.end(); return true; }
    if (request.method !== 'GET' && request.method !== 'HEAD') { fail(405, 'method_not_allowed'); return true; }
    // The token is a bearer secret; it must come from a browser page of an allowed origin.
    if (!validOrigin(request)) { fail(403, 'forbidden_origin'); return true; }
    const auth = verifyToken(config, String(request.headers.authorization ?? '').replace(/^Bearer /i, ''));
    if (!auth) { fail(401, 'invalid_token'); return true; }
    if (!bump(ips, clientIp(request), config.ipPerMinute)) { fail(429, 'rate_limited'); return true; }
    let bucket = tokens.get(auth.nonce);
    if (!bucket) { bucket = { start: config.now(), count: 0, bytes: 0, active: 0 }; tokens.set(auth.nonce, bucket); if (tokens.size > 2000) for (const [k] of tokens) { tokens.delete(k); if (tokens.size <= 1500) break; } }
    if (config.now() - bucket.start >= 60_000) { bucket.start = config.now(); bucket.count = 0; }
    if (bucket.count >= config.tokenPerMinute) { fail(429, 'rate_limited'); return true; }
    if (bucket.bytes >= config.tokenBytes || !dailyOpen()) { fail(429, 'quota_exceeded'); return true; }
    if (active >= config.maxConcurrent || bucket.active >= config.maxConcurrentPerToken) { fail(429, 'busy'); return true; }
    bucket.count += 1; bucket.active += 1; active += 1;
    void forward(url.searchParams.get('u'), request.method).then((result) => {
      if (result.error) { fail(result.status, result.error); return; }
      stats.ok += 1; bucket.bytes += result.body.length; day.bytes += result.body.length;
      response.writeHead(200, { ...base, ...result.headers, 'X-Kelo-Final-Url': result.finalUrl, 'X-Kelo-Status': String(result.upstream), 'Content-Length': result.body.length });
      response.end(request.method === 'HEAD' ? undefined : result.body);
    }, () => fail(500, 'internal')).finally(() => { bucket.active -= 1; active -= 1; });
    return true;
  }

  return { openSession, handleHttp, forward, stats, get activeRequests() { return active; } };
}
