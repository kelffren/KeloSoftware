import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { startServer } from '../server/index.mjs';
import { cleanQuery, createDataApiProvider, createInnertubeProvider, createYtSearch, normalizeItems, resolveYtSearchConfig } from '../server/yt-search.mjs';
import { youtubeErrorText, youtubeId, youtubeParse, youtubeThumb } from '../src/keloEntertainment/media.js';

const row = (id, title = `Video ${id}`) => ({ id, title, channel: 'Canal', duration: '3:21' });
const ID = (n) => String(n).padStart(11, 'a');

function make(overrides = {}, providers) {
  let clock = 1_000_000;
  const config = resolveYtSearchConfig({ enabled: true, now: () => clock, providers, ...overrides });
  return { yt: createYtSearch(config), tick: (ms) => { clock += ms; } };
}

test('YouTube link/ID parser: good inputs', () => {
  const id = 'dQw4w9WgXcQ';
  for (const input of [
    id, ` ${id} `, `https://www.youtube.com/watch?v=${id}`, `https://www.youtube.com/watch?v=${id}&t=42s&list=PL1`, `http://m.youtube.com/watch?v=${id}`,
    `youtube.com/watch?v=${id}`, `https://youtu.be/${id}`, `https://youtu.be/${id}?si=abc`, `youtu.be/${id}`, `https://www.youtube.com/embed/${id}`,
    `https://www.youtube-nocookie.com/embed/${id}?rel=0`, `https://www.youtube.com/shorts/${id}`, `https://www.youtube.com/live/${id}?feature=share`, `https://music.youtube.com/watch?v=${id}`,
  ]) assert.deepEqual(youtubeParse(input), { id }, input);
  assert.equal(youtubeId('https://youtu.be/-_-_-_-_-_-'), '-_-_-_-_-_-');
});

test('YouTube link/ID parser: bad inputs give a code and a Spanish message', () => {
  const cases = [
    ['', 'empty'], ['   ', 'empty'], ['https://evil.example/watch?v=dQw4w9WgXcQ', 'not_youtube'], ['https://youtube.com.evil.example/watch?v=dQw4w9WgXcQ', 'not_youtube'],
    ['https://notyoutube.com/watch?v=dQw4w9WgXcQ', 'not_youtube'], ['javascript:alert(1)', 'invalid'], ['file:///etc/passwd', 'invalid'], ['https://youtube.com/watch?v=short', 'bad_id'],
    ['https://youtube.com/watch?v=dQw4w9WgXcQextra', 'bad_id'], ['https://youtube.com/watch', 'bad_id'], ['https://youtu.be/', 'bad_id'], ['https://youtube.com/embed/<script>', 'bad_id'],
    ['https://youtube.com/playlist?list=PL123', 'playlist'], ['https://youtube.com/@canal', 'no_video'], ['https://youtube.com/', 'no_video'], ['dQw4w9WgXc!', 'not_youtube'],
    ['https://youtube.com/watch?v=dQw4w9WgXcQ and more', 'invalid'], ['x'.repeat(2500), 'invalid'],
  ];
  for (const [input, code] of cases) {
    const result = youtubeParse(input);
    assert.equal(result.id, undefined, input);
    assert.equal(result.error, code, input);
    assert.match(youtubeErrorText(result.error), /YouTube|enlace|ID|vídeo/);
  }
  assert.equal(youtubeId('nope'), null);
  assert.equal(youtubeThumb('dQw4w9WgXcQ'), 'https://i.ytimg.com/vi/dQw4w9WgXcQ/mqdefault.jpg');
  assert.equal(youtubeThumb('../x'), null);
});

test('query validation: 2-100 characters, whitespace collapsed', () => {
  assert.equal(cleanQuery('a'), null);
  assert.equal(cleanQuery('  ab  '), 'ab');
  assert.equal(cleanQuery('lofi\n\thip   hop'), 'lofi hip hop');
  assert.equal(cleanQuery('x'.repeat(100)).length, 100);
  assert.equal(cleanQuery('x'.repeat(101)), null);
  assert.equal(cleanQuery(null), null);
});

test('results keep only valid videos, unique, at most 10, with i.ytimg.com thumbnails', () => {
  const rows = [row(ID(1)), row(ID(1)), { id: 'bad id', title: 'x' }, { id: ID(2), title: '' }, null, { title: 'sin id' }, ...Array.from({ length: 20 }, (_, i) => row(ID(i + 10)))];
  const items = normalizeItems(rows);
  assert.equal(items.length, 10);
  assert.equal(items[0].id, ID(1));
  assert.ok(items.every((item) => /^https:\/\/i\.ytimg\.com\/vi\/[\w-]{11}\//.test(item.thumb)));
  assert.deepEqual(Object.keys(items[0]), ['id', 'title', 'channel', 'duration', 'thumb']);
  assert.deepEqual(normalizeItems(undefined), []);
});

test('search is off by default and on with the flag', () => {
  assert.equal(resolveYtSearchConfig({}, {}), null);
  assert.equal(resolveYtSearchConfig({}, { YT_SEARCH_ENABLED: '0' }), null);
  assert.ok(resolveYtSearchConfig({}, { YT_SEARCH_ENABLED: '1' }));
  assert.equal(resolveYtSearchConfig({}, { YT_SEARCH_ENABLED: '1', YOUTUBE_API_KEY: 'k' }).apiKey, 'k');
});

test('cache answers repeated queries without calling the provider again', async () => {
  let calls = 0;
  const { yt, tick } = make({}, [{ name: 'fake', async search() { calls += 1; return [row(ID(1))]; } }]);
  const first = await yt.search('lofi', '1.1.1.1');
  const second = await yt.search('LOFI', '1.1.1.1');
  assert.equal(first.body.cached, false);
  assert.equal(second.body.cached, true);
  assert.equal(calls, 1);
  tick(21 * 60_000);
  assert.equal((await yt.search('lofi', '1.1.1.1')).body.cached, false);
  assert.equal(calls, 2);
});

test('per-IP and global rate limits', async () => {
  const { yt, tick } = make({ perIpPerMinute: 3, globalPerHour: 5 }, [{ name: 'fake', async search(q) { return [row(ID(q.length))]; } }]);
  for (let i = 0; i < 3; i += 1) assert.equal((await yt.search('q'.repeat(i + 2), 'a')).status, 200);
  assert.equal((await yt.search('zz', 'a')).status, 429);
  assert.equal((await yt.search('zz', 'b')).status, 200);
  tick(61_000);
  assert.equal((await yt.search('zzz', 'a')).status, 200);
  assert.equal((await yt.search('zzzz', 'c')).status, 429, 'global hourly limit of 5 reached');
});

test('a failing provider falls through to the next one; the circuit opens after repeated failures and closes later', async () => {
  let bad = 0; let good = 0; let broken = true;
  const providers = [
    { name: 'api', async search() { bad += 1; throw new Error('quota'); } },
    { name: 'innertube', async search() { good += 1; if (broken) throw new Error('parser'); return [row(ID(7))]; } },
  ];
  const { yt, tick } = make({ breakerFailures: 2, breakerMs: 60_000, perIpPerMinute: 100, globalPerHour: 100 }, providers);
  const originalError = console.error; console.error = () => {};
  try {
    assert.equal((await yt.search('uno', 'ip')).status, 503);
    assert.equal((await yt.search('dos', 'ip')).status, 503);
    const calls = [bad, good];
    const open = await yt.search('tres', 'ip');
    assert.equal(open.status, 503);
    assert.ok(open.body.retryAfterMs > 0);
    assert.deepEqual([bad, good], calls, 'no provider is called while the circuit is open');
    broken = false; tick(61_000);
    const ok = await yt.search('cuatro', 'ip');
    assert.equal(ok.status, 200);
    assert.equal(ok.body.source, 'innertube');
  } finally { console.error = originalError; }
});

test('a provider that never answers times out', async () => {
  const { yt } = make({ timeoutMs: 30 }, [{ name: 'slow', search: () => new Promise(() => {}) }]);
  const originalError = console.error; console.error = () => {};
  try { assert.equal((await yt.search('lento', 'ip')).status, 503); } finally { console.error = originalError; }
});

test('Data API provider: parses search.list, never sends the key anywhere else', async () => {
  const seen = [];
  const provider = createDataApiProvider('SECRET', async (url) => {
    seen.push(String(url));
    return { ok: true, json: async () => ({ items: [{ id: { videoId: ID(3) }, snippet: { title: 'Hola', channelTitle: 'Canal' } }, { id: { channelId: 'x' }, snippet: { title: 'canal' } }] }) };
  });
  const items = normalizeItems(await provider.search('hola', undefined));
  assert.deepEqual(items.map((item) => item.id), [ID(3)]);
  assert.match(seen[0], /^https:\/\/www\.googleapis\.com\/youtube\/v3\/search\?/);
  assert.match(seen[0], /maxResults=10/);
  const failing = createDataApiProvider('SECRET', async () => ({ ok: false, status: 403 }));
  await assert.rejects(() => failing.search('x'), /data_api_403/);
});

test('youtubei.js provider is imported lazily, reads each node on its own and keeps only videos', async () => {
  let loads = 0;
  const throwing = { type: 'Video', get video_id() { throw new Error('parser'); } };
  const results = [{ type: 'ShelfView' }, throwing, { type: 'Video', video_id: ID(5), title: { text: 'Uno' }, author: { name: 'Canal' }, length_text: { text: '1:02' } }, { type: 'Playlist', id: ID(6) }];
  const provider = createInnertubeProvider(async () => { loads += 1; return { Innertube: { create: async () => ({ search: async () => ({ results }) }) } }; });
  assert.equal(loads, 0, 'nothing is loaded until the first search');
  const rows = await provider.search('x');
  await provider.search('y');
  assert.equal(loads, 1);
  assert.deepEqual(normalizeItems(rows), [{ id: ID(5), title: 'Uno', channel: 'Canal', duration: '1:02', thumb: `https://i.ytimg.com/vi/${ID(5)}/mqdefault.jpg` }]);
});

async function office(t, ytSearch) {
  const dataDir = await mkdtemp(join(tmpdir(), 'yt-search-test-'));
  const server = await startServer({ port: 0, dataDir, ytSearch });
  t.after(async () => { await server.close(); await rm(dataDir, { recursive: true, force: true }); });
  return `http://127.0.0.1:${server.port}`;
}

test('HTTP endpoint: validation, results, and /config advertises the flag', async (t) => {
  const base = await office(t, { enabled: true, providers: [{ name: 'fake', async search(q) { return [row(ID(1), `Resultado de ${q}`)]; } }], perIpPerMinute: 3 });
  assert.equal((await (await fetch(`${base}/config`)).json()).ytSearch, true);
  assert.equal((await fetch(`${base}/api/yt/search`)).status, 400);
  assert.equal((await fetch(`${base}/api/yt/search?q=a`)).status, 400);
  assert.equal((await fetch(`${base}/api/yt/search?q=${'x'.repeat(101)}`)).status, 400);
  assert.equal((await fetch(`${base}/api/yt/search?q=lofi`, { method: 'POST' })).status, 405);
  assert.equal((await fetch(`${base}/api/yt/search?q=lofi`, { headers: { Origin: 'https://evil.example' } })).status, 403);
  const ok = await fetch(`${base}/api/yt/search?q=lofi%20beats`);
  assert.equal(ok.status, 200);
  assert.equal(ok.headers.get('cache-control'), 'no-store');
  const body = await ok.json();
  assert.equal(body.items[0].title, 'Resultado de lofi beats');
  assert.equal(body.source, 'fake');
  assert.equal(body.items[0].thumb, `https://i.ytimg.com/vi/${ID(1)}/mqdefault.jpg`);
  for (let i = 0; i < 2; i += 1) await fetch(`${base}/api/yt/search?q=otra${i}`);
  assert.equal((await fetch(`${base}/api/yt/search?q=sobra`)).status, 429);
});

test('HTTP endpoint is absent and /config says so when search is not enabled', async (t) => {
  const base = await office(t, {});
  assert.equal((await (await fetch(`${base}/config`)).json()).ytSearch, false);
  assert.notEqual((await fetch(`${base}/api/yt/search?q=lofi`)).status, 200);
});
