import test from 'node:test';
import assert from 'node:assert/strict';
import { createKelo, aiGenerate } from '../src/index.js';
import { manifest } from './helpers.mjs';

test('discover returns top-k compact descriptors and loads only k manifests', async () => {
  const kelo = createKelo();
  let loaded = 0;
  for (let i = 0; i < 500; i++) {
    kelo.registry.registerIndexEntry({ id: `cat${i % 10}.tool-${i}`, version: '1.0.0', name: `Tool ${i}`, category: `cat${i % 10}`, description: i % 50 === 0 ? 'Buscar emisoras de radio salsa en vivo' : 'Convierte archivos y documentos' },
      async () => { loaded++; return manifest({ id: `cat${i % 10}.tool-${i}` }); });
  }
  kelo.register(aiGenerate);
  const d = await kelo.discover('quiero escuchar emisoras de radio salsa', { k: 3, permissions: [] });
  assert.equal(d.tools.length, 3);
  assert.ok(d.matched >= 10);
  assert.ok(loaded <= 6, `loaded ${loaded}`);
  assert.ok(d.approxTokens < 400);
  assert.match(d.tools[0].description, /radio/);
  assert.equal(d.tools[0].input, 'text:string*');
  const ai = await kelo.discover('generar texto con ia', { k: 1, permissions: [] });
  assert.equal(ai.tools[0].ref, 'ai.generate@^1');
  assert.equal(ai.tools[0].allowed, false);
  const defs = await kelo.toolDefinitions('generar texto ia', { k: 1, permissions: ['ai:generate'] });
  assert.equal(defs[0].name, 'ai_generate');
  assert.equal(defs[0].parameters.type, 'object');
});
