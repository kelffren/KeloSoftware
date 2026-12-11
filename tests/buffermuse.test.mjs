/**
 * Tests de BufferMuse con fetch mockeado: adaptadores (feliz + error),
 * scheduler (vencidos, reintento con backoff, anti-duplicado, lead de
 * YouTube), health inerte sin env vars y estado OAuth firmado.
 * Ejecutar: node --test tests/buffermuse.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  configFromEnv, createAdapters, createMemoryQueueStore, createPublishEngine,
  signOAuthState, verifyOAuthState, videoHashOf, PublishError,
} from '../src/publish/buffermuse.mjs';

const ENV = {
  ADMIN_KEY: 'secreto-admin-de-prueba-123456',
  INSTAGRAM_ACCESS_TOKEN: 'ig-token', INSTAGRAM_USER_ID: '17841400000000000',
  THREADS_ACCESS_TOKEN: 'th-token', THREADS_USER_ID: '999',
  FACEBOOK_PAGE_ID: '12345', FACEBOOK_PAGE_ACCESS_TOKEN: 'fb-token',
  YOUTUBE_CLIENT_ID: 'cid', YOUTUBE_CLIENT_SECRET: 'csecret', YOUTUBE_REFRESH_TOKEN: 'rtoken',
};
const noSleep = async () => {};
const jsonResponse = (json, { ok = true, status = 200, headers = {} } = {}) => ({
  ok, status,
  headers: { get: (name) => headers[name.toLowerCase()] || null },
  text: async () => JSON.stringify(json),
  arrayBuffer: async () => new TextEncoder().encode('fake-video-bytes').buffer,
});

/** fetch falso que responde según la primera ruta que coincida. */
function fakeFetch(routes, calls = []) {
  return async (url, options = {}) => {
    calls.push({ url: String(url), options });
    for (const [needle, response] of routes) {
      if (String(url).includes(needle)) {
        return typeof response === 'function' ? response(url, options) : response;
      }
    }
    throw new Error(`ruta no mockeada: ${url}`);
  };
}

const item = (overrides = {}) => ({
  id: 'item-1', platform: 'instagram', video_url: 'https://example.com/video.mp4',
  caption: 'Aprende inglés #KELO', title: 'Título Short', description: 'Desc',
  tags: ['ingles'], scheduled_at: new Date().toISOString(), attempts: 0, ...overrides,
});

test('health inerte sin env vars: canales no configurados, sin secretos', () => {
  const config = configFromEnv({});
  const engine = createPublishEngine({
    config, store: createMemoryQueueStore(),
    adapters: createAdapters({ config, fetchImpl: fakeFetch([]), sleep: noSleep }),
  });
  const health = engine.health();
  assert.equal(health.enabled, false);
  for (const channel of Object.values(health.channels)) {
    assert.equal(channel.configured, false);
    assert.ok(channel.missing.length > 0);
  }
  assert.ok(JSON.stringify(health).includes('INSTAGRAM_ACCESS_TOKEN')); // solo nombres, sin valores
});

test('instagram: contenedor REELS → poll FINISHED → publish → permalink', async () => {
  const calls = [];
  let polls = 0;
  const fetchImpl = fakeFetch([
    ['/media_publish', jsonResponse({ id: 'media-1' })],
    ['fields=status_code', () => jsonResponse({ status_code: ++polls < 2 ? 'IN_PROGRESS' : 'FINISHED' })],
    ['fields=permalink', jsonResponse({ permalink: 'https://www.instagram.com/reel/ABC/' })],
    ['/media', jsonResponse({ id: 'container-1' })],
  ], calls);
  const adapters = createAdapters({ config: configFromEnv(ENV), fetchImpl, sleep: noSleep, pollMs: 0 });
  const result = await adapters.instagram(item());
  assert.equal(result.externalId, 'media-1');
  assert.equal(result.permalink, 'https://www.instagram.com/reel/ABC/');
  const create = JSON.parse(calls[0].options.body);
  assert.equal(create.media_type, 'REELS');
  assert.equal(create.video_url, 'https://example.com/video.mp4');
});

test('instagram: contenedor ERROR es fallo no reintentable', async () => {
  const fetchImpl = fakeFetch([
    ['fields=status_code', jsonResponse({ status_code: 'ERROR', status: 'bad codec' })],
    ['/media', jsonResponse({ id: 'container-1' })],
  ]);
  const adapters = createAdapters({ config: configFromEnv(ENV), fetchImpl, sleep: noSleep, pollMs: 0 });
  await assert.rejects(() => adapters.instagram(item()),
    (error) => error instanceof PublishError && error.retryable === false);
});

test('threads: contenedor VIDEO → publish → permalink, texto recortado a 500', async () => {
  const calls = [];
  const fetchImpl = fakeFetch([
    ['/threads_publish', jsonResponse({ id: 'post-1' })],
    ['fields=permalink', jsonResponse({ permalink: 'https://www.threads.net/@kelo/post/1' })],
    ['/threads', jsonResponse({ id: 'container-2' })],
  ], calls);
  const adapters = createAdapters({ config: configFromEnv(ENV), fetchImpl, sleep: noSleep, pollMs: 0 });
  const result = await adapters.threads(item({ platform: 'threads', caption: 'x'.repeat(600) }));
  assert.equal(result.permalink, 'https://www.threads.net/@kelo/post/1');
  assert.equal(JSON.parse(calls[0].options.body).text.length, 500);
});

test('facebook: Reels start → rupload con OAuth+file_url → finish', async () => {
  const calls = [];
  const fetchImpl = fakeFetch([
    ['rupload.facebook.com', jsonResponse({ success: true })],
    ['fields=status,permalink_url', jsonResponse({ permalink_url: '/reel/777' })],
    ['/video_reels', (url, options) => {
      const body = JSON.parse(options.body);
      return body.upload_phase === 'start'
        ? jsonResponse({ video_id: '777', upload_url: 'https://rupload.facebook.com/video-upload/v27.0/777' })
        : jsonResponse({ success: true });
    }],
  ], calls);
  const adapters = createAdapters({ config: configFromEnv(ENV), fetchImpl, sleep: noSleep });
  const result = await adapters.facebook(item({ platform: 'facebook' }));
  assert.equal(result.externalId, '777');
  assert.equal(result.permalink, 'https://www.facebook.com/reel/777');
  const upload = calls.find((call) => call.url.includes('rupload'));
  assert.equal(upload.options.headers.Authorization, 'OAuth fb-token');
  assert.equal(upload.options.headers.file_url, 'https://example.com/video.mp4');
});

test('youtube: refresh → descarga → resumable con publishAt privado', async () => {
  const calls = [];
  const future = new Date(Date.now() + 3600_000).toISOString();
  const fetchImpl = fakeFetch([
    ['oauth2.googleapis.com/token', jsonResponse({ access_token: 'access-1' })],
    ['upload/youtube/v3/videos', jsonResponse({}, { headers: { location: 'https://upload.example/session' } })],
    ['upload.example/session', jsonResponse({ id: 'short-1' })],
    ['example.com/video.mp4', jsonResponse({})],
  ], calls);
  const adapters = createAdapters({ config: configFromEnv(ENV), fetchImpl, sleep: noSleep });
  const result = await adapters.youtube(item({ platform: 'youtube', scheduled_at: future }));
  assert.equal(result.permalink, 'https://www.youtube.com/shorts/short-1');
  const init = calls.find((call) => call.url.includes('upload/youtube'));
  const metadata = JSON.parse(init.options.body);
  assert.equal(metadata.status.privacyStatus, 'private');
  assert.equal(metadata.status.publishAt, future);
  assert.equal(metadata.snippet.categoryId, '27');
});

test('youtube: error 403 de Google no se reintenta igual', async () => {
  const fetchImpl = fakeFetch([
    ['oauth2.googleapis.com/token', jsonResponse({ error: { message: 'invalid_grant' } }, { ok: false, status: 400 })],
  ]);
  const adapters = createAdapters({ config: configFromEnv(ENV), fetchImpl, sleep: noSleep });
  await assert.rejects(() => adapters.youtube(item({ platform: 'youtube' })),
    (error) => error instanceof PublishError && error.retryable === false);
});

test('scheduler: publica vencidos, anti-duplicado y reintento con backoff', async () => {
  const store = createMemoryQueueStore();
  let instagramCalls = 0;
  const adapters = {
    instagram: async () => {
      instagramCalls++;
      if (instagramCalls === 1) throw new PublishError('instagram: HTTP 500', { retryable: true, status: 500 });
      return { externalId: 'm1', permalink: 'https://www.instagram.com/reel/ABC/' };
    },
    threads: async () => ({ externalId: 't1', permalink: 'https://www.threads.net/p/1' }),
    facebook: async () => ({ externalId: 'f1', permalink: '' }),
    youtube: async () => ({ externalId: 'y1', permalink: '' }),
  };
  const engine = createPublishEngine({ config: configFromEnv(ENV), store, adapters });
  const past = new Date(Date.now() - 60_000).toISOString();
  const queued = await engine.enqueue({
    videoUrl: 'https://example.com/video.mp4', scheduledAt: past,
    channels: { instagram: { caption: 'hola' }, threads: { caption: 'hola' } },
  });
  assert.equal(queued.length, 2);
  // Mismo video + canal otra vez = duplicado, no segunda fila.
  const again = await engine.enqueue({
    videoUrl: 'https://example.com/video.mp4', scheduledAt: past,
    channels: { instagram: { caption: 'hola' } },
  });
  assert.equal(again[0].duplicate, true);
  assert.equal((await engine.list({})).length, 2);

  const first = await engine.tick(new Date());
  assert.equal(first.published.length, 1); // threads
  assert.equal(first.retried.length, 1); // instagram 500
  const rows = await engine.list({});
  const igRow = rows.find((row) => row.platform === 'instagram');
  assert.equal(igRow.status, 'queued');
  assert.equal(igRow.attempts, 1);
  assert.ok(Date.parse(igRow.next_attempt_at) > Date.now());

  const second = await engine.tick(new Date(Date.now() + 120_000));
  assert.equal(second.published.length, 1);
  assert.equal((await engine.list({ status: 'published' })).length, 2);
});

test('scheduler: YouTube se adelanta (lead) y el resto espera su hora', async () => {
  const store = createMemoryQueueStore();
  const adapters = {
    instagram: async () => ({ externalId: 'm', permalink: '' }),
    threads: async () => ({ externalId: 't', permalink: '' }),
    facebook: async () => ({ externalId: 'f', permalink: '' }),
    youtube: async () => ({ externalId: 'y', permalink: 'https://www.youtube.com/shorts/y' }),
  };
  const engine = createPublishEngine({ config: configFromEnv(ENV), store, adapters });
  const inTwoHours = new Date(Date.now() + 2 * 3600_000).toISOString();
  await engine.enqueue({
    videoUrl: 'https://example.com/otro.mp4', scheduledAt: inTwoHours,
    channels: { instagram: { caption: 'x' }, youtube: { title: 'Short' } },
  });
  const summary = await engine.tick(new Date());
  assert.deepEqual(summary.published.map((row) => row.platform), ['youtube']);
  assert.equal(summary.skipped.length, 1);
});

test('enqueue valida canales, URL https y título de YouTube', async () => {
  const engine = createPublishEngine({
    config: configFromEnv(ENV), store: createMemoryQueueStore(),
    adapters: createAdapters({ config: configFromEnv(ENV), fetchImpl: fakeFetch([]), sleep: noSleep }),
  });
  await assert.rejects(() => engine.enqueue({ videoUrl: 'http://x.mp4', channels: { instagram: {} } }), /https/);
  await assert.rejects(() => engine.enqueue({ videoUrl: 'https://x.mp4', channels: { tiktok: {} } }), /no soportado/);
  await assert.rejects(() => engine.enqueue({ videoUrl: 'https://x.mp4', channels: { youtube: {} } }), /title/);
});

test('hash anti-duplicado estable y estado OAuth firmado con caducidad', () => {
  assert.equal(videoHashOf({ videoUrl: 'https://a.mp4' }), videoHashOf({ videoUrl: 'https://a.mp4' }));
  assert.notEqual(videoHashOf({ videoUrl: 'https://a.mp4' }), videoHashOf({ videoUrl: 'https://b.mp4' }));
  const state = signOAuthState('secreto', 1_000_000);
  assert.equal(verifyOAuthState('secreto', state, 1_060_000), true);
  assert.equal(verifyOAuthState('otro', state, 1_060_000), false);
  assert.equal(verifyOAuthState('secreto', state, 1_000_000 + 16 * 60_000), false);
});

test('HTTP: health público, cola exige secreto, tick publica', async () => {
  const express = (await import('express')).default;
  const { mountBufferMuse } = await import('../src/publish/buffermuse.mjs');
  const app = express();
  mountBufferMuse(app, {
    env: ENV, sleep: noSleep, pollMs: 0,
    fetchImpl: fakeFetch([
      ['/threads_publish', jsonResponse({ id: 'post-9' })],
      ['fields=permalink', jsonResponse({ permalink: 'https://www.threads.net/p/9' })],
      ['/threads', jsonResponse({ id: 'container-9' })],
    ]),
  });
  const server = app.listen(0);
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    const health = await (await fetch(`${base}/publish/health`)).json();
    assert.equal(health.channels.threads.configured, true);
    assert.equal((await fetch(`${base}/publish/queue`)).status, 401);
    const headers = { 'Content-Type': 'application/json', 'x-publish-secret': ENV.ADMIN_KEY };
    const queued = await fetch(`${base}/publish/queue`, {
      method: 'POST', headers,
      body: JSON.stringify({
        videoUrl: 'https://example.com/v.mp4',
        scheduledAt: new Date(Date.now() - 1000).toISOString(),
        channels: { threads: { caption: 'hola' } },
      }),
    });
    assert.equal(queued.status, 201);
    const tick = await (await fetch(`${base}/publish/tick`, { method: 'POST', headers })).json();
    assert.equal(tick.published.length, 1);
    const rows = await (await fetch(`${base}/publish/queue`, { headers })).json();
    assert.equal(rows[0].status, 'published');
    assert.equal(rows[0].permalink, 'https://www.threads.net/p/9');
  } finally {
    server.close();
  }
});
