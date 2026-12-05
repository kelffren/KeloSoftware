import test from 'node:test';
import assert from 'node:assert/strict';
import { validateSchema, summarizeSchema } from '../src/schema.js';

const schema = { type: 'object', required: ['q'], additionalProperties: false, properties: { q: { type: 'string', minLength: 1 }, n: { type: 'integer', minimum: 1, maximum: 10 }, tags: { type: 'array', items: { type: 'string' }, maxItems: 2 }, mode: { enum: ['a', 'b'] }, url: { type: 'string', format: 'uri' } } };
test('valid and invalid values', () => {
  assert.ok(validateSchema(schema, { q: 'x', n: 3, tags: ['a'], mode: 'a', url: 'https://x.y/' }).valid);
  const r = validateSchema(schema, { n: 0.5, tags: ['a', 'b', 'c'], mode: 'z', extra: 1, url: 'nope' });
  assert.equal(r.valid, false);
  const paths = r.errors.map(e => e.path);
  for (const p of ['$.q', '$.n', '$.tags', '$.mode', '$.extra', '$.url']) assert.ok(paths.includes(p), p);
  assert.equal(validateSchema({ type: 'object' }, 'str').valid, false);
});
test('summary is compact', () => assert.equal(summarizeSchema(schema), 'q:string*, n:integer, tags:array, mode:a|b, url:string'));
