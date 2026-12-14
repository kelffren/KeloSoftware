// Pruebas en seco del botón «Subir video a todos lados»: sin red real,
// sin publicar nada. Correr: node --test tests/subir-video.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { mountSubirVideo, validarMeta, descripcionDe, huella } from '../src/publish/subir-video.mjs';

function fakeApp() {
  const routes = {};
  return {
    routes,
    post: (path, _mw, handler) => { routes['POST ' + path] = handler; },
    get: (path, handler) => { routes['GET ' + path] = handler; },
  };
}
const fakeRes = () => ({
  code: 0, body: null,
  status(c) { this.code = c; return this; },
  json(b) { this.body = b; return this; },
});
const meta64 = (m) => Buffer.from(JSON.stringify(m)).toString('base64url');

test('validarMeta exige título y plataforma válida', () => {
  assert.throws(() => validarMeta({ plataformas: ['youtube'] }), /título/);
  assert.throws(() => validarMeta({ titulo: 'X', plataformas: ['myspace'] }), /plataforma/);
  const m = validarMeta({ titulo: 'Hola', plataformas: ['YouTube', 'tiktok', 'youtube'] });
  assert.deepEqual(m.plataformas, ['youtube', 'tiktok']);
});

test('TikTok sin descripción solo afecta a TikTok', () => {
  const m = validarMeta({ titulo: 'X', plataformas: ['tiktok', 'instagram'], descripcion: 'hola', tiktokSinDescripcion: true });
  assert.equal(descripcionDe(m, 'tiktok'), '');
  assert.equal(descripcionDe(m, 'instagram'), 'hola');
});

test('POST encola BufferMuse + extras con huella y sin publicar', async () => {
  const app = fakeApp();
  const calls = [];
  const fetchImpl = async (url, opts = {}) => {
    calls.push({ url, method: opts.method || 'GET' });
    if (url.includes('/storage/v1/bucket')) return { ok: false, status: 409, json: async () => ({}) };
    if (url.includes('/storage/v1/object/')) return { ok: true, status: 200, json: async () => ({}) };
    if (url.includes('kelo_publish_queue')) return { ok: true, status: 201, json: async () => [{ id: 1 }] };
    throw Error('fetch inesperado ' + url);
  };
  let enqueued = null;
  mountSubirVideo(app, {
    lookupUser: async () => ({ id: 'owner-1', app_metadata: {} }),
    ownerId: 'owner-1',
    enqueue: async (body) => { enqueued = body; return [{ platform: 'instagram', status: 'queued', duplicate: false }]; },
    supabase: { url: 'https://sb.example', key: 'sb_secret_test' },
    fetchImpl,
  });
  const video = Buffer.from('video-de-prueba');
  const req = {
    body: video, query: {},
    get: (h) => ({
      authorization: 'Bearer token-del-dueno',
      'x-kelo-meta': meta64({ titulo: 'El banco te estafa', frase: 'I need help', plataformas: ['instagram', 'tiktok', 'kelotok'], descripcion: 'Comenta 100', tiktokSinDescripcion: true }),
      'content-type': 'video/mp4',
    })[h.toLowerCase()],
  };
  const res = fakeRes();
  await app.routes['POST /subir-video/queue'](req, res);
  assert.equal(res.code, 201);
  assert.equal(res.body.hash, huella(video));
  assert.match(res.body.videoUrl, /kelo-videos\//);
  assert.deepEqual(Object.keys(enqueued.channels), ['instagram']);
  assert.equal(enqueued.videoHash, res.body.hash);
  assert.deepEqual(res.body.extras.map((e) => e.platform), ['tiktok', 'kelotok']);
});

test('POST sin sesión del propietario se rechaza', async () => {
  const app = fakeApp();
  mountSubirVideo(app, {
    lookupUser: async () => ({ id: 'otro', app_metadata: {} }),
    ownerId: 'owner-1',
    enqueue: async () => { throw Error('no debe encolar'); },
    supabase: { url: 'https://sb.example', key: 'sb_secret_test' },
    fetchImpl: async () => { throw Error('no debe llamar red'); },
  });
  const res = fakeRes();
  await app.routes['POST /subir-video/queue'](
    { body: Buffer.from('x'), query: {}, get: () => 'Bearer ajeno' }, res);
  assert.equal(res.code, 401);
});
