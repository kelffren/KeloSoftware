// Radio Browser (https://www.radio-browser.info) client. Runs in the browser only: no API key, open CORS, no server proxy.
// Pure functions + injected fetch/storage so it is unit-testable without a DOM.
export const MIRRORS = [
  'https://all.api.radio-browser.info',
  'https://de1.api.radio-browser.info',
  'https://de2.api.radio-browser.info',
  'https://at1.api.radio-browser.info',
  'https://nl1.api.radio-browser.info',
];
export const CACHE_TTL_MS = 10 * 60 * 1000;
export const CACHE_PREFIX = 'kelo.radio.cache.';
export const FAVORITES_KEY = 'kelo.radio.favorites.v1';
export const MAX_FAVORITES = 100;
export const QUICK_FILTERS = [
  { id: 'top', label: 'Top', filters: {} },
  { id: 'jazz', label: 'Jazz', filters: { tag: 'jazz' } },
  { id: 'rock', label: 'Rock', filters: { tag: 'rock' } },
  { id: 'lofi', label: 'Lo-fi', filters: { tag: 'lofi' } },
  { id: 'spanish', label: 'Español', filters: { language: 'spanish' } },
];

const clean = (value) => (typeof value === 'string' ? value.trim() : '');

/** Turns one Radio Browser record into the small station object the UI stores. */
export function normalizeStation(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const url = clean(raw.url_resolved) || clean(raw.url);
  const id = clean(raw.stationuuid);
  const name = clean(raw.name).replace(/\s+/g, ' ');
  if (!url || !id || !name) return null;
  return {
    id,
    name,
    url,
    favicon: /^https:\/\//i.test(clean(raw.favicon)) ? clean(raw.favicon) : '',
    bitrate: Number.isFinite(Number(raw.bitrate)) ? Number(raw.bitrate) : 0,
    country: clean(raw.country),
    countrycode: clean(raw.countrycode).toUpperCase(),
    codec: clean(raw.codec).toUpperCase(),
    language: clean(raw.language),
    tags: clean(raw.tags).split(',').map((tag) => tag.trim()).filter(Boolean).slice(0, 6),
    https: /^https:\/\//i.test(url),
    hls: Number(raw.hls) === 1,
    homepage: clean(raw.homepage),
  };
}

/** Query string for `stations/search`. Only https streams (the office runs on https) unless allowHttp is set. */
export function buildSearchParams(filters = {}, { limit = 40, allowHttp = false } = {}) {
  const params = new URLSearchParams();
  const name = clean(filters.name), country = clean(filters.country), language = clean(filters.language), tag = clean(filters.tag);
  if (name) params.set('name', name);
  if (country) params.set(/^[a-z]{2}$/i.test(country) ? 'countrycode' : 'country', country);
  if (language) params.set('language', language.toLowerCase());
  if (tag) params.set('tag', tag.toLowerCase());
  params.set('hidebroken', 'true');
  params.set('order', 'clickcount');
  params.set('reverse', 'true');
  params.set('limit', String(Math.max(1, Math.min(100, Math.floor(limit)))));
  if (!allowHttp) params.set('is_https', 'true');
  return params;
}

export function cacheKey(filters, options) {
  return CACHE_PREFIX + buildSearchParams(filters, options).toString();
}

function readCache(storage, key, now, ttl) {
  try {
    const entry = JSON.parse(storage?.getItem(key) || 'null');
    if (entry && Array.isArray(entry.stations) && now - entry.at < ttl) return entry;
  } catch { /* corrupt entry: ignore */ }
  return null;
}
function writeCache(storage, key, entry) {
  if (!storage) return;
  try {
    storage.setItem(key, JSON.stringify(entry));
  } catch {
    // Storage full: drop old radio cache entries and try once more.
    try {
      for (let i = storage.length - 1; i >= 0; i--) { const k = storage.key(i); if (k && k.startsWith(CACHE_PREFIX)) storage.removeItem(k); }
      storage.setItem(key, JSON.stringify(entry));
    } catch { /* give up silently: caching is optional */ }
  }
}

let preferred = 0;
/** GET <path> on the mirrors in turn (starting with the last one that worked). Throws when all fail. */
export async function getJson(path, { fetch: doFetch = globalThis.fetch, mirrors = MIRRORS, timeoutMs = 7000, signal } = {}) {
  let lastError = null;
  for (let i = 0; i < mirrors.length; i++) {
    if (signal?.aborted) throw new DOMException('aborted', 'AbortError');
    const index = (preferred + i) % mirrors.length;
    const mirror = mirrors[index];
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    const onAbort = () => controller.abort();
    signal?.addEventListener('abort', onAbort, { once: true });
    try {
      const response = await doFetch(mirror + path, { signal: controller.signal, headers: { Accept: 'application/json' } });
      if (!response.ok) throw new Error('HTTP ' + response.status);
      const data = await response.json();
      preferred = index;
      return { data, mirror };
    } catch (error) {
      if (signal?.aborted) throw error;
      lastError = error;
    } finally {
      clearTimeout(timer);
      signal?.removeEventListener('abort', onAbort);
    }
  }
  throw new Error('radio-browser unreachable: ' + (lastError?.message || 'unknown'));
}

/** Searches stations. Results are cached in localStorage for CACHE_TTL_MS; `stale` is true when an old copy answers because the network failed. */
export async function searchStations(filters = {}, { fetch: doFetch, storage = globalThis.localStorage, now = Date.now(), ttlMs = CACHE_TTL_MS, limit = 40, allowHttp = false, mirrors, timeoutMs, signal } = {}) {
  const key = cacheKey(filters, { limit, allowHttp });
  const fresh = readCache(storage, key, now, ttlMs);
  if (fresh) return { stations: fresh.stations, cached: true, stale: false, mirror: fresh.mirror };
  try {
    const { data, mirror } = await getJson('/json/stations/search?' + buildSearchParams(filters, { limit, allowHttp }), { fetch: doFetch, mirrors, timeoutMs, signal });
    const seen = new Set();
    const stations = (Array.isArray(data) ? data : []).map(normalizeStation).filter((s) => {
      if (!s || s.hls || (!allowHttp && !s.https) || seen.has(s.url)) return false;
      seen.add(s.url);
      return true;
    });
    writeCache(storage, key, { at: now, stations, mirror });
    return { stations, cached: false, stale: false, mirror };
  } catch (error) {
    if (error?.name === 'AbortError') throw error;
    const old = readCache(storage, key, now, Infinity);
    if (old) return { stations: old.stations, cached: true, stale: true, mirror: old.mirror };
    throw error;
  }
}

/** Real catalogue size from `/json/stats` (never hardcode it). */
export async function fetchStats(options = {}) {
  const { data, mirror } = await getJson('/json/stats', options);
  return { stations: Number(data.stations) || 0, broken: Number(data.stations_broken) || 0, countries: Number(data.countries) || 0, languages: Number(data.languages) || 0, tags: Number(data.tags) || 0, mirror };
}

/** Counts one listen. Call only when a station really starts playing. Failures are ignored. */
export async function registerClick(stationId, options = {}) {
  if (!/^[0-9a-f-]{16,64}$/i.test(String(stationId))) return false;
  try { await getJson('/json/url/' + stationId, { ...options, timeoutMs: options.timeoutMs ?? 5000 }); return true; } catch { return false; }
}

/** Validates a pasted stream URL. Never throws. */
export function parseManualUrl(input, pageProtocol = 'https:') {
  const text = clean(input);
  if (!text) return { ok: false, error: 'empty' };
  let url;
  try { url = new URL(text); } catch { return { ok: false, error: 'invalid' }; }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return { ok: false, error: 'protocol' };
  if (!url.hostname) return { ok: false, error: 'invalid' };
  const mixedContent = url.protocol === 'http:' && pageProtocol === 'https:';
  return { ok: true, url: url.href, mixedContent };
}

export function manualStation(url, name) {
  const host = new URL(url).hostname.replace(/^www\./, '');
  let id = 'manual-' + Array.from(url).reduce((h, c) => ((h * 31 + c.charCodeAt(0)) >>> 0), 7).toString(16);
  return { id, name: clean(name) || host, url, favicon: '', bitrate: 0, country: '', countrycode: '', codec: '', language: '', tags: [], https: url.startsWith('https://'), hls: false, homepage: '', manual: true };
}

export function loadFavorites(storage = globalThis.localStorage) {
  try {
    const list = JSON.parse(storage?.getItem(FAVORITES_KEY) || '[]');
    return Array.isArray(list) ? list.filter((s) => s && typeof s.id === 'string' && typeof s.url === 'string' && typeof s.name === 'string').slice(0, MAX_FAVORITES) : [];
  } catch { return []; }
}
export function saveFavorites(list, storage = globalThis.localStorage) {
  try { storage?.setItem(FAVORITES_KEY, JSON.stringify(list.slice(0, MAX_FAVORITES))); return true; } catch { return false; }
}
/** Adds or removes a station; returns the new list (newest first). */
export function toggleFavorite(list, station) {
  return list.some((s) => s.id === station.id) ? list.filter((s) => s.id !== station.id) : [station, ...list].slice(0, MAX_FAVORITES);
}
