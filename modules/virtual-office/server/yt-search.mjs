// Copyright 2026 KELO. YouTube text search for the office television (plan B).
//
// GET /api/yt/search?q=<2-100 chars>  ->  { items: [{ id, title, channel, duration, thumb }], cached, source }
//
// Providers, in order. Only the first that answers is used:
//   1. YouTube Data API v3 (search.list), only when YOUTUBE_API_KEY is set. The official, terms-compliant route.
//   2. youtubei.js (InnerTube, pinned 18.3.0), imported lazily on the first search so idle servers do not pay its ~100 MB.
// No public Invidious/Piped instance is used. YouTube's Terms forbid automated access except through its API;
// the youtubei.js route is a known exposure (see ../README.es.md, "YouTube en la televisión").
//
// Guards: validated query, per-IP and global rate limits, in-memory cache, at most 10 results, circuit breaker.
export const MAX_RESULTS = 10;
export const MIN_QUERY = 2;
export const MAX_QUERY = 100;
const VIDEO_ID = /^[\w-]{11}$/;

/** Search is off unless YT_SEARCH_ENABLED=1 (or an option) turns it on. */
export function resolveYtSearchConfig(options = {}, env = process.env) {
  const flag = options.enabled ?? env.YT_SEARCH_ENABLED;
  const enabled = flag === true || flag === '1' || flag === 'true' || flag === 'on';
  if (!enabled) return null;
  return {
    apiKey: options.apiKey ?? env.YOUTUBE_API_KEY ?? '',
    perIpPerMinute: options.perIpPerMinute ?? 10,
    globalPerHour: options.globalPerHour ?? 120,
    cacheMs: options.cacheMs ?? 20 * 60_000,
    cacheMax: options.cacheMax ?? 200,
    timeoutMs: options.timeoutMs ?? 6000,
    breakerFailures: options.breakerFailures ?? 3,
    breakerMs: options.breakerMs ?? 10 * 60_000,
    now: options.now ?? Date.now,
    providers: options.providers ?? null,
  };
}

export function cleanQuery(raw) {
  const text = String(raw ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim();
  if (text.length < MIN_QUERY || text.length > MAX_QUERY) return null;
  return text;
}

const thumbFor = (id) => `https://i.ytimg.com/vi/${id}/mqdefault.jpg`;
const text = (value, max) => String(value ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, max);

/** Keeps only valid videos, one entry per ID, with fixed shape. Anything else (playlists, channels, ads, unknown nodes) is dropped. */
export function normalizeItems(rows) {
  const seen = new Set();
  const items = [];
  for (const row of Array.isArray(rows) ? rows : []) {
    const id = String(row?.id ?? '');
    if (!VIDEO_ID.test(id) || seen.has(id)) continue;
    const title = text(row.title, 140);
    if (!title) continue;
    seen.add(id);
    items.push({ id, title, channel: text(row.channel, 80), duration: text(row.duration, 12), thumb: thumbFor(id) });
    if (items.length >= MAX_RESULTS) break;
  }
  return items;
}

/** Official route: YouTube Data API v3, costs quota (default 100 searches/day). */
export function createDataApiProvider(apiKey, fetchImpl = fetch) {
  return {
    name: 'api',
    async search(query, signal) {
      const url = new URL('https://www.googleapis.com/youtube/v3/search');
      url.search = new URLSearchParams({ part: 'snippet', type: 'video', maxResults: String(MAX_RESULTS), q: query, safeSearch: 'moderate', key: apiKey }).toString();
      const response = await fetchImpl(url, { signal });
      if (!response.ok) throw new Error(`data_api_${response.status}`);
      const data = await response.json();
      return (data.items ?? []).map((item) => ({ id: item?.id?.videoId, title: item?.snippet?.title, channel: item?.snippet?.channelTitle, duration: '' }));
    },
  };
}

/** Unofficial route: InnerTube through youtubei.js, loaded on first use and reused afterwards. */
export function createInnertubeProvider(loader = () => import('youtubei.js')) {
  let client = null;
  return {
    name: 'innertube',
    async search(query) {
      if (!client) {
        const { Innertube } = await loader();
        client = await Innertube.create({ retrieve_player: false, generate_session_locally: true, lang: 'es', location: 'US' });
      }
      const result = await client.search(query, { type: 'video' });
      const rows = [];
      // Each node is read on its own: a renderer YouTube.js does not know yet must not sink the whole search.
      for (const node of result?.results ?? []) {
        try {
          if (node?.type !== 'Video') continue;
          rows.push({ id: node.video_id ?? node.id, title: node.title?.text ?? String(node.title ?? ''), channel: node.author?.name ?? '', duration: node.length_text?.text ?? node.duration?.text ?? '' });
        } catch { /* skip this node */ }
      }
      return rows;
    },
  };
}

export function createYtSearch(config) {
  const providers = config.providers ?? [
    ...(config.apiKey ? [createDataApiProvider(config.apiKey)] : []),
    createInnertubeProvider(),
  ];
  const cache = new Map(); // key -> { at, items, source }
  const ipBuckets = new Map(); // ip -> { start, count }
  let globalWindow = { start: config.now(), count: 0 };
  let failures = 0;
  let openUntil = 0;

  function allow(ip) {
    const now = config.now();
    if (now - globalWindow.start >= 3_600_000) globalWindow = { start: now, count: 0 };
    if (globalWindow.count >= config.globalPerHour) return false;
    let bucket = ipBuckets.get(ip);
    if (!bucket || now - bucket.start >= 60_000) { bucket = { start: now, count: 0 }; ipBuckets.set(ip, bucket); }
    if (ipBuckets.size > 5000) for (const [key, value] of ipBuckets) if (now - value.start >= 60_000) ipBuckets.delete(key);
    if (bucket.count >= config.perIpPerMinute) return false;
    bucket.count += 1;
    globalWindow.count += 1;
    return true;
  }

  async function search(query, ip = 'unknown') {
    const key = query.toLowerCase();
    const now = config.now();
    const hit = cache.get(key);
    if (hit && now - hit.at < config.cacheMs) { cache.delete(key); cache.set(key, hit); return { status: 200, body: { items: hit.items, cached: true, source: hit.source } }; }
    if (!allow(ip)) return { status: 429, body: { error: 'rate_limited' } };
    if (now < openUntil) return { status: 503, body: { error: 'search_unavailable', retryAfterMs: openUntil - now } };
    for (const provider of providers) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), config.timeoutMs);
      try {
        const rows = await Promise.race([
          provider.search(query, controller.signal),
          new Promise((_, reject) => controller.signal.addEventListener('abort', () => reject(new Error('timeout')))),
        ]);
        const items = normalizeItems(rows);
        failures = 0;
        cache.set(key, { at: now, items, source: provider.name });
        while (cache.size > config.cacheMax) cache.delete(cache.keys().next().value);
        return { status: 200, body: { items, cached: false, source: provider.name } };
      } catch (cause) {
        console.error(`yt-search: ${provider.name} failed: ${String(cause?.message ?? cause).slice(0, 200)}`);
      } finally { clearTimeout(timer); }
    }
    failures += 1;
    if (failures >= config.breakerFailures) { openUntil = config.now() + config.breakerMs; failures = 0; }
    return { status: 503, body: { error: 'search_unavailable' } };
  }

  /** Client IP: the last X-Forwarded-For entry is the one Render's proxy appended. Without it, the socket address. */
  function clientIp(request) {
    const forwarded = String(request.headers['x-forwarded-for'] ?? '').split(',').map((part) => part.trim()).filter(Boolean);
    return forwarded.at(-1) ?? request.socket.remoteAddress ?? 'unknown';
  }

  /** Returns true when the request was for this module. */
  function handleHttp(request, response, { validOrigin = () => true, security = {} } = {}) {
    const url = new URL(request.url ?? '/', 'http://localhost');
    if (url.pathname !== '/api/yt/search') return false;
    const reply = (status, body) => { response.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...security }); response.end(JSON.stringify(body)); };
    if (request.method !== 'GET') { reply(405, { error: 'method_not_allowed' }); return true; }
    if (!validOrigin(request)) { reply(403, { error: 'forbidden' }); return true; }
    const query = cleanQuery(url.searchParams.get('q'));
    if (!query) { reply(400, { error: 'invalid_query', min: MIN_QUERY, max: MAX_QUERY }); return true; }
    void search(query, clientIp(request)).then(({ status, body }) => reply(status, body), () => reply(500, { error: 'internal' }));
    return true;
  }

  return { search, handleHttp, get providerNames() { return providers.map((provider) => provider.name); } };
}
