import test from 'node:test';
import assert from 'node:assert/strict';
import { createRegistry } from '../src/registry/registry.js';
import { manifest } from './helpers.mjs';

test('register validates and never loads implementations', () => {
  const reg = createRegistry();
  let loads = 0;
  const r = reg.register(manifest({ load: () => { loads++; return import('./fixtures/echo.impl.js'); } }));
  assert.ok(r.ok);
  assert.equal(reg.register(manifest()).ok, false, 'duplicate id@version rejected');
  const bad = reg.register({ id: 'Bad Id' });
  assert.equal(bad.ok, false);
  assert.ok(bad.error.details.length > 5);
  reg.search({ text: 'echo' });
  reg.resolve('test.echo@^1');
  assert.equal(loads, 0);
});

test('versioned resolution skips disabled and prereleases', () => {
  const reg = createRegistry();
  for (const [v, status] of [['1.0.0', 'stable'], ['1.4.0', 'stable'], ['1.5.0', 'disabled'], ['2.0.0-rc.1', 'beta'], ['2.1.0', 'stable']]) reg.register(manifest({ version: v, status }));
  assert.equal(reg.resolve('test.echo@^1').version, '1.4.0');
  assert.equal(reg.resolve('test.echo').version, '2.1.0');
  assert.equal(reg.resolve('test.echo@1.5.0').error.code, 'NO_MATCHING_VERSION');
  assert.equal(reg.resolve('nope.nope').error.code, 'NOT_FOUND');
  assert.equal(reg.resolve('BAD').error.code, 'INVALID_REF');
  assert.deepEqual(reg.versions('test.echo'), ['1.0.0', '1.4.0', '1.5.0', '2.0.0-rc.1', '2.1.0']);
});

test('search by text, category, id prefix, with pagination and latest-only', () => {
  const reg = createRegistry();
  for (let i = 0; i < 45; i++) reg.register(manifest({ id: `radio.tool-${String(i).padStart(2, '0')}`, name: `Radio ${i}`, category: 'media', description: 'Buscar emisoras de radio por país y género.' }));
  reg.register(manifest({ id: 'pdf.edit', name: 'Editar PDF', category: 'documents', description: 'Edita documentos PDF localmente.' }));
  reg.register(manifest({ id: 'pdf.edit', version: '1.1.0', name: 'Editar PDF', category: 'documents', description: 'Edita documentos PDF localmente.' }));
  const p1 = reg.search({ text: 'emisoras radio', limit: 20 });
  assert.equal(p1.total, 45);
  assert.equal(p1.items.length, 20);
  const p3 = reg.search({ text: 'emisoras radio', limit: 20, cursor: reg.search({ text: 'emisoras radio', limit: 20, cursor: p1.nextCursor }).nextCursor });
  assert.equal(p3.items.length, 5);
  assert.equal(p3.nextCursor, null);
  const pdf = reg.search({ text: 'editar pdf' });
  assert.equal(pdf.items.length, 1);
  assert.equal(pdf.items[0].version, '1.1.0');
  assert.equal(reg.search({ text: 'pdf', allVersions: true }).total, 2);
  assert.equal(reg.search({ category: 'Documents' }).total, 1);
  assert.equal(reg.search({ idPrefix: 'radio.tool-1' }).total, 10);
  assert.ok(reg.unregister('pdf.edit', '1.1.0'));
  assert.equal(reg.search({ text: 'pdf' }).items[0].version, '1.0.0');
});

test('index-only entries load their manifest lazily and validate it', async () => {
  const reg = createRegistry();
  let fetched = 0;
  reg.registerIndexEntry({ id: 'big.tool', version: '1.0.0', name: 'Big', category: 'x', description: 'Herramienta de un catálogo grande.' }, async () => { fetched++; return manifest({ id: 'big.tool' }); });
  reg.registerIndexEntry({ id: 'big.broken', version: '1.0.0', name: 'Broken', category: 'x', description: 'Manifiesto inválido.' }, async () => ({ id: 'big.broken' }));
  assert.equal(fetched, 0);
  assert.equal((await reg.getManifest('big.tool@1.0.0')).id, 'big.tool');
  await reg.getManifest('big.tool@1.0.0');
  assert.equal(fetched, 1, 'cached');
  await assert.rejects(reg.getManifest('big.broken@1.0.0'));
});
