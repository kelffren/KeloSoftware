import test from 'node:test';
import assert from 'node:assert/strict';
import { satisfies, maxSatisfying, compareVersions, parseRef } from '../src/semver.js';

test('ranges', () => {
  assert.ok(satisfies('1.4.2', '^1'));
  assert.ok(satisfies('1.4.2', '^1.2.0'));
  assert.ok(!satisfies('2.0.0', '^1'));
  assert.ok(satisfies('0.2.5', '^0.2'));
  assert.ok(!satisfies('0.3.0', '^0.2.1'));
  assert.ok(satisfies('1.2.9', '~1.2'));
  assert.ok(!satisfies('1.3.0', '~1.2.0'));
  assert.ok(satisfies('1.2.3', '1.2.3'));
  assert.ok(satisfies('3.0.0', '>=2 <4'));
  assert.ok(!satisfies('2.0.0-beta', '^2'));
  assert.ok(satisfies('9.9.9', '*'));
});
test('max and compare', () => {
  assert.equal(maxSatisfying(['1.0.0', '1.5.0', '2.0.0'], '^1'), '1.5.0');
  assert.equal(maxSatisfying(['1.0.0'], '^3'), null);
  assert.ok(compareVersions('1.0.0', '1.0.0-rc') > 0);
  assert.deepEqual(parseRef('pdf.edit@^1'), { id: 'pdf.edit', range: '^1' });
  assert.deepEqual(parseRef('pdf.edit'), { id: 'pdf.edit', range: '*' });
});
