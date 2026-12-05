import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { createKelo, buildShards, createShardedCatalog } from '../src/index.js';
import { manifest } from './helpers.mjs';

test('sharded catalog: compact index in memory, manifests read from disk on demand', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'kelo-shards-'));
  const all = Array.from({ length: 2500 }, (_, i) => manifest({ id: `shard.tool-${i}`, name: `Tool ${i}`, description: `Herramienta número ${i} del catálogo` }));
  const { index, shards } = buildShards(all, { shardSize: 500 });
  await Promise.all(shards.map((s, n) => fs.writeFile(path.join(dir, `${n}.json`), JSON.stringify(s))));
  const kelo = createKelo();
  const catalog = createShardedCatalog({ readShard: async (n) => JSON.parse(await fs.readFile(path.join(dir, `${n}.json`), 'utf8')), resolveLoader: () => () => import('./fixtures/echo.impl.js'), maxShards: 2 });
  assert.equal(catalog.attach(kelo.registry, index), 2500);
  assert.equal(catalog.stats().shardReads, 0);
  const r = await kelo.execute('shard.tool-1234@^1', { text: 'ok' });
  assert.equal(r.ok, true, JSON.stringify(r.error));
  assert.equal(catalog.stats().shardReads, 1);
  assert.equal(kelo.stats().loaded, 1);
  await fs.rm(dir, { recursive: true, force: true });
});
