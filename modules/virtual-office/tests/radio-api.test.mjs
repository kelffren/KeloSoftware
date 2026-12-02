import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MIRRORS, normalizeStation, buildSearchParams, searchStations, fetchStats, registerClick, parseManualUrl, manualStation, loadFavorites, saveFavorites, toggleFavorite, getJson, FAVORITES_KEY } from '../src/radio/radioApi.js';

const raw = (over = {}) => ({ stationuuid: 'ef07dbb2-1176-4b09-bb87-9e841300c3cf', name: '  Smooth   Jazz ', url: 'https://a.example/s', url_resolved: 'https://a.example/live.mp3', favicon: 'https://a.example/f.png', tags: 'jazz, smooth jazz,,lounge', country: 'Brazil', countrycode: 'br', codec: 'mp3', bitrate: 128, hls: 0, language: 'english', ...over });
const memory = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k), key: (i) => [...m.keys()][i] ?? null, get length() { return m.size; }, m }; };
const ok = (data) => ({ ok: true, status: 200, json: async () => data });

test('normalizeStation keeps url_resolved, cleans fields and flags http/hls', () => {
  const s = normalizeStation(raw());
  assert.equal(s.name, 'Smooth Jazz');
  assert.equal(s.url, 'https://a.example/live.mp3');
  assert.deepEqual(s.tags, ['jazz', 'smooth jazz', 'lounge']);
  assert.equal(s.countrycode, 'BR'); assert.equal(s.codec, 'MP3'); assert.equal(s.https, true);
  assert.equal(normalizeStation(raw({ url_resolved: 'http://a.example/x' })).https, false);
  assert.equal(normalizeStation(raw({ favicon: 'http://insecure/f.png' })).favicon, '');
  assert.equal(normalizeStation(raw({ hls: 1 })).hls, true);
  assert.equal(normalizeStation(raw({ stationuuid: '' })), null);
  assert.equal(normalizeStation(null), null);
});

test('buildSearchParams: hidebroken, clickcount order, https only, country code vs name', () => {
  const p = buildSearchParams({ name: ' jazz ', country: 'MX', language: 'Spanish', tag: 'Lo-Fi' }, { limit: 500 });
  assert.equal(p.get('name'), 'jazz'); assert.equal(p.get('countrycode'), 'MX'); assert.equal(p.get('country'), null);
  assert.equal(p.get('language'), 'spanish'); assert.equal(p.get('tag'), 'lo-fi');
  assert.equal(p.get('hidebroken'), 'true'); assert.equal(p.get('order'), 'clickcount'); assert.equal(p.get('reverse'), 'true');
  assert.equal(p.get('limit'), '100'); assert.equal(p.get('is_https'), 'true');
  assert.equal(buildSearchParams({ country: 'Mexico' }).get('country'), 'Mexico');
  assert.equal(buildSearchParams({}, { allowHttp: true }).get('is_https'), null);
});

test('searchStations falls back across mirrors, filters http/hls/duplicates and caches with a TTL', async () => {
  const calls = []; const storage = memory();
  const fetch = async (url) => {
    calls.push(url);
    if (url.startsWith(MIRRORS[0])) throw new Error('network down');
    if (url.startsWith(MIRRORS[1])) return { ok: false, status: 502 };
    return ok([raw(), raw(), raw({ stationuuid: 'b'.repeat(36), url_resolved: 'http://plain.example/x' }), raw({ stationuuid: 'c'.repeat(36), url_resolved: 'https://h.example/h.m3u8', hls: 1 })]);
  };
  const a = await searchStations({ tag: 'jazz' }, { fetch, storage, now: 1000 });
  assert.equal(a.stations.length, 1); assert.equal(a.cached, false); assert.equal(a.mirror, MIRRORS[2]);
  assert.equal(calls.length, 3);
  const b = await searchStations({ tag: 'jazz' }, { fetch, storage, now: 1000 + 60_000 });
  assert.equal(b.cached, true); assert.equal(calls.length, 3, 'cache hit does not touch the network');
  const failing = async () => { throw new Error('offline'); };
  const c = await searchStations({ tag: 'jazz' }, { fetch: failing, storage, now: 1000 + 3_600_000, mirrors: ['https://x.test'] });
  assert.equal(c.stale, true); assert.equal(c.stations.length, 1);
  await assert.rejects(searchStations({ tag: 'rock' }, { fetch: failing, storage, mirrors: ['https://x.test'] }), /unreachable/);
});

test('searchStations propagates abort and getJson times out slow mirrors', async () => {
  const controller = new AbortController(); controller.abort();
  await assert.rejects(searchStations({}, { fetch: async () => ok([]), storage: memory(), signal: controller.signal }), { name: 'AbortError' });
  const hang = (url, { signal }) => new Promise((_, reject) => signal.addEventListener('abort', () => reject(new Error('aborted'))));
  await assert.rejects(getJson('/json/stats', { fetch: hang, mirrors: ['https://slow.test'], timeoutMs: 20 }), /unreachable/);
});

test('fetchStats reports the numbers the API returns and registerClick hits url/{uuid}', async () => {
  const seen = [];
  const fetch = async (url) => { seen.push(url); return ok({ stations: 62122, stations_broken: 1900, countries: 226, languages: 611, tags: 11711 }); };
  const s = await fetchStats({ fetch, mirrors: ['https://m.test'] });
  assert.deepEqual([s.stations, s.broken, s.countries], [62122, 1900, 226]);
  assert.equal(await registerClick('ef07dbb2-1176-4b09-bb87-9e841300c3cf', { fetch, mirrors: ['https://m.test'] }), true);
  assert.equal(seen[1], 'https://m.test/json/url/ef07dbb2-1176-4b09-bb87-9e841300c3cf');
  assert.equal(await registerClick('../../etc', { fetch }), false);
  assert.equal(await registerClick('ef07dbb2-1176-4b09-bb87-9e841300c3cf', { fetch: async () => { throw new Error('x'); }, mirrors: ['https://m.test'] }), false);
});

test('parseManualUrl validates http(s) and flags mixed content on https pages', () => {
  assert.deepEqual(parseManualUrl('https://s.example/live', 'https:'), { ok: true, url: 'https://s.example/live', mixedContent: false });
  assert.equal(parseManualUrl('http://s.example:8000/live', 'https:').mixedContent, true);
  assert.equal(parseManualUrl('http://s.example/live', 'http:').mixedContent, false);
  assert.equal(parseManualUrl('', 'https:').error, 'empty');
  assert.equal(parseManualUrl('ftp://s.example/x', 'https:').error, 'protocol');
  assert.equal(parseManualUrl('javascript:alert(1)', 'https:').error, 'protocol');
  assert.equal(parseManualUrl('not a url', 'https:').error, 'invalid');
  const m = manualStation('https://www.s.example/live', '');
  assert.equal(m.name, 's.example'); assert.equal(m.manual, true); assert.equal(m.https, true);
  assert.equal(manualStation('https://www.s.example/live').id, m.id);
});

test('favorites persist, toggle, ignore corrupt data and cap the list', () => {
  const storage = memory();
  const a = normalizeStation(raw()), b = normalizeStation(raw({ stationuuid: 'b'.repeat(36), name: 'Rock' }));
  let list = toggleFavorite([], a); list = toggleFavorite(list, b);
  assert.deepEqual(list.map((s) => s.name), ['Rock', 'Smooth Jazz']);
  assert.equal(saveFavorites(list, storage), true);
  assert.deepEqual(loadFavorites(storage), list);
  assert.deepEqual(toggleFavorite(list, a).map((s) => s.name), ['Rock']);
  storage.setItem(FAVORITES_KEY, '{oops'); assert.deepEqual(loadFavorites(storage), []);
  storage.setItem(FAVORITES_KEY, JSON.stringify([{ id: 1 }, a])); assert.equal(loadFavorites(storage).length, 1);
  let many = []; for (let i = 0; i < 130; i++) many = toggleFavorite(many, { ...a, id: 'id' + i });
  assert.equal(many.length, 100);
});
