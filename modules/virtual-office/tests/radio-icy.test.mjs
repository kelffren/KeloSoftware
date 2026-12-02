import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseIcyMetadata, splitTitle, artworkFrom, createIcyParser, readIcyOnce, parseIcecastStatus, statusJsonUrl, readNowPlaying, readIcecastStatus } from '../src/radio/icy.js';

const enc = new TextEncoder();
/** Builds an ICY stream: metaint audio bytes, then a length byte + padded metadata, repeated. */
function icyStream(metaint, blocks) {
  const parts = [];
  for (const block of blocks) {
    parts.push(new Uint8Array(metaint).fill(7));
    if (block === null) { parts.push(Uint8Array.of(0)); continue; }
    const bytes = block instanceof Uint8Array ? block : enc.encode(block);
    const len = Math.ceil(bytes.length / 16);
    const padded = new Uint8Array(len * 16); padded.set(bytes);
    parts.push(Uint8Array.of(len), padded);
  }
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0)); let o = 0; for (const p of parts) { out.set(p, o); o += p.length; }
  return out;
}
const responseFor = (bytes, headers = {}, chunk = 1000) => ({
  ok: true, status: 200, headers: { get: (k) => headers[k.toLowerCase()] ?? null },
  body: { getReader() { let i = 0; return { read: async () => (i >= bytes.length ? { done: true } : { done: false, value: bytes.slice(i, (i += chunk)) }) }; } },
});

test('parseIcyMetadata reads StreamTitle/StreamUrl, quotes and padding', () => {
  assert.deepEqual(parseIcyMetadata("StreamTitle='Daft Punk - One More Time';StreamUrl='https://x/c.jpg';\0\0\0"), { title: 'Daft Punk - One More Time', url: 'https://x/c.jpg' });
  assert.equal(parseIcyMetadata("StreamTitle='Don't Stop Me Now - Queen';").title, "Don't Stop Me Now - Queen");
  assert.equal(parseIcyMetadata("StreamTitle='';").title, '');
  assert.equal(parseIcyMetadata("StreamTitle='no semicolon'").title, 'no semicolon');
  assert.equal(parseIcyMetadata('garbage').title, '');
  assert.equal(parseIcyMetadata(undefined).title, '');
});

test('splitTitle and artworkFrom', () => {
  assert.deepEqual(splitTitle('Queen - Radio Ga Ga'), { artist: 'Queen', song: 'Radio Ga Ga' });
  assert.deepEqual(splitTitle('Just a jingle'), { artist: '', song: 'Just a jingle' });
  assert.equal(artworkFrom('https://cdn.example/cover.JPG?x=1'), 'https://cdn.example/cover.JPG?x=1');
  assert.equal(artworkFrom('http://cdn.example/cover.jpg'), '');
  assert.equal(artworkFrom('https://example.com/page'), '');
});

test('the ICY parser skips audio, handles empty blocks and any chunk split (even byte by byte)', () => {
  const stream = icyStream(64, [null, "StreamTitle='A - One';", null, "StreamTitle='B - Two';StreamUrl='https://x/a.png';"]);
  for (const size of [1, 7, 63, 64, 65, 500, stream.length]) {
    const seen = []; const parser = createIcyParser(64, (t) => seen.push(parseIcyMetadata(t)));
    for (let i = 0; i < stream.length; i += size) parser.push(stream.slice(i, i + size));
    assert.deepEqual(seen.map((s) => s.title), ['A - One', 'B - Two'], 'chunk size ' + size);
    assert.equal(seen[1].url, 'https://x/a.png');
  }
  assert.throws(() => createIcyParser(0, () => {}), RangeError);
});

test('the ICY parser falls back to latin1 when a block is not valid UTF-8', () => {
  const bytes = Uint8Array.from([...enc.encode("StreamTitle='Caf"), 0xe9, ...enc.encode("';")]);
  let title = ''; createIcyParser(16, (t) => { title = parseIcyMetadata(t).title; }).push(icyStream(16, [bytes]));
  assert.equal(title, 'Café');
  let utf = ''; createIcyParser(16, (t) => { utf = parseIcyMetadata(t).title; }).push(icyStream(16, ["StreamTitle='Ñandú - Canción';"]));
  assert.equal(utf, 'Ñandú - Canción');
});

test('readIcyOnce sends Icy-MetaData and returns the first title', async () => {
  let sent;
  const bytes = icyStream(256, [null, "StreamTitle='Artist - Song';"]);
  const fetch = async (url, init) => { sent = init.headers; return responseFor(bytes, { 'icy-metaint': '256' }); };
  const r = await readIcyOnce('https://s.example/live', { fetch });
  assert.equal(sent['Icy-MetaData'], '1');
  assert.deepEqual([r.title, r.source, r.metaint], ['Artist - Song', 'icy', 256]);
});

test('readIcyOnce explains why it cannot read (no CORS expose, CORS error, HTTP error, no block)', async () => {
  await assert.rejects(readIcyOnce('https://s/x', { fetch: async () => responseFor(new Uint8Array(10), {}) }), { reason: 'no-icy-metaint' });
  await assert.rejects(readIcyOnce('https://s/x', { fetch: async () => { throw new TypeError('Failed to fetch'); } }), { reason: 'cors-or-network' });
  await assert.rejects(readIcyOnce('https://s/x', { fetch: async () => ({ ok: false, status: 403 }) }), { reason: 'http-403' });
  await assert.rejects(readIcyOnce('https://s/x', { fetch: async () => responseFor(icyStream(64, [null, null, null, null]), { 'icy-metaint': '64' }) }), { reason: 'no-metadata-block' });
});

test('Icecast status-json: object or array of sources, matched by mount path', () => {
  const single = { icestats: { source: { listenurl: 'https://s.example/live', title: 'Song', artist: 'Band' } } };
  assert.equal(parseIcecastStatus(single, 'https://s.example/live').title, 'Band - Song');
  const many = { icestats: { source: [{ listenurl: 'http://s.example/a', title: 'A' }, { listenurl: 'http://s.example/b', title: 'B' }] } };
  assert.equal(parseIcecastStatus(many, 'https://s.example/b').title, 'B');
  assert.equal(parseIcecastStatus(many, 'https://s.example/zzz'), null);
  assert.equal(parseIcecastStatus({ icestats: {} }, 'https://s.example/b'), null);
  assert.equal(statusJsonUrl('https://s.example:8443/radio/live.mp3'), 'https://s.example:8443/status-json.xsl');
});

test('readNowPlaying falls back from ICY to Icecast and finally to "none" with a reason', async () => {
  const status = { icestats: { source: { listenurl: 'https://s.example/live', title: 'From status' } } };
  const viaStatus = await readNowPlaying('https://s.example/live', { fetch: async (url) => (url.endsWith('status-json.xsl') ? { ok: true, json: async () => status } : responseFor(new Uint8Array(4), {})) });
  assert.deepEqual([viaStatus.title, viaStatus.source], ['From status', 'icecast']);
  const none = await readNowPlaying('https://s.example/live', { fetch: async () => { throw new TypeError('blocked by CORS'); } });
  assert.equal(none.source, 'none'); assert.match(none.reason, /cors-or-network/);
  await assert.rejects(readIcecastStatus('::bad', { fetch: async () => ({}) }), { reason: 'bad-url' });
  const aborted = new AbortController(); aborted.abort();
  await assert.rejects(readNowPlaying('https://s.example/live', { signal: aborted.signal, fetch: async () => { throw new DOMException('x', 'AbortError'); } }));
});
