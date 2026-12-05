import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createKelo, aiGenerate, localTemplateAdapter, openAiCompatibleAdapter } from '../src/index.js';

test('ai.generate falls back across adapters and honours preference', async () => {
  const kelo = createKelo();
  kelo.register(aiGenerate);
  kelo.providers.register('ai.generate', { id: 'broken', priority: 100, run: async () => { throw new Error('offline'); } });
  kelo.providers.register('ai.generate', localTemplateAdapter());
  const ctx = { permissions: ['ai:generate'] };
  const r = await kelo.execute('ai.generate@^1', { prompt: 'Perfume Lattafa para regalo en el Bronx' }, ctx);
  assert.equal(r.ok, true, JSON.stringify(r.error));
  assert.equal(r.data.provider, 'local-template');
  const p = await kelo.execute('ai.generate@^1', { prompt: 'hola', provider: 'local-template' }, ctx);
  assert.equal(p.data.provider, 'local-template');
  assert.equal((await kelo.execute('ai.generate', { prompt: 'x' })).error.code, 'PERMISSION_DENIED');
});

test('no provider gives a structured error', async () => {
  const kelo = createKelo();
  kelo.register(aiGenerate);
  const r = await kelo.execute('ai.generate', { prompt: 'x' }, { permissions: '*' });
  assert.equal(r.error.code, 'NO_PROVIDER');
});

test('openai-compatible adapter against a local HTTP server (no network, no key)', async () => {
  const server = http.createServer((req, res) => {
    let body = '';
    req.on('data', c => { body += c; });
    req.on('end', () => {
      const parsed = JSON.parse(body);
      res.setHeader('content-type', 'application/json');
      res.end(JSON.stringify({ model: parsed.model, choices: [{ message: { content: `eco: ${parsed.messages.at(-1).content}` } }] }));
    });
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  try {
    const kelo = createKelo();
    kelo.register(aiGenerate);
    kelo.providers.register('ai.generate', openAiCompatibleAdapter({ baseUrl: `http://127.0.0.1:${server.address().port}`, model: 'local-test' }));
    const r = await kelo.execute('ai.generate', { prompt: 'hola' }, { permissions: ['ai:*'] });
    assert.equal(r.ok, true, JSON.stringify(r.error));
    assert.deepEqual([r.data.text, r.data.model, r.data.provider], ['eco: hola', 'local-test', 'openai-compatible']);
  } finally { server.close(); }
});
