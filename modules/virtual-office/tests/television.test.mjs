import test from 'node:test';
import assert from 'node:assert/strict';
import { OBJECTS } from '../shared/maps/vivo.js';

test('the office map includes the wall televisions the player can turn on', () => {
  const tvs = OBJECTS.filter(object => object.kind === 'television-screen-wall');
  assert.equal(tvs.length, 2);
  assert.ok(tvs.some(object => object.id === '489f12f9'));
  assert.ok(tvs.every(object => object.family === 'Mounted Display'));
});
