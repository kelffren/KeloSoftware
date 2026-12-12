'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { LiveQueue } = require('../src/queue');
const { liveMasterArgs, feederVideoArgs } = require('../src/lib');

// RNG determinista (mulberry32) para tests reproducibles.
function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0;
  let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
  t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
  return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

test('bolsa: pasa todos antes de repetir, en varias rondas', () => {
  const q = new LiveQueue(['a', 'b', 'c'], { rng: rng(7) });
  const seq = [q.start(), q.advance(), q.advance(), q.advance(), q.advance(), q.advance()];
  assert.deepEqual([...seq.slice(0, 3)].sort(), ['a', 'b', 'c']);
  assert.deepEqual([...seq.slice(3)].sort(), ['a', 'b', 'c']);
});
test('bolsa: al remezclar el último no se repite de primero', () => {
  for (let seed = 1; seed <= 50; seed++) {
    const q = new LiveQueue(['a', 'b', 'c'], { rng: rng(seed) });
    let prev = q.start();
    for (let i = 0; i < 30; i++) { const cur = q.advance(); assert.notEqual(cur, prev); prev = cur; }
  }
});
test('sin bucle: se agota y devuelve null', () => {
  const q = new LiveQueue(['a', 'b'], { loop: false, rng: rng(3) });
  q.start(); q.advance(); assert.equal(q.advance(), null);
});
test('siguiente: entra justo tras el actual', () => {
  const q = new LiveQueue(['a', 'b', 'c'], { rng: rng(5) });
  q.start(); q.add('nuevo', 'siguiente');
  assert.equal(q.peek().next, 'nuevo');
  assert.equal(q.advance(), 'nuevo');
});
test('ahora: corta el actual y el cortado vuelve a la bolsa', () => {
  const q = new LiveQueue(['a', 'b', 'c'], { rng: rng(5) });
  const cur = q.start();
  assert.equal(q.add('nuevo', 'ahora'), 'nuevo');
  assert.equal(q.peek().current, 'nuevo');
  const rest = [q.peek().next, ...q.peek().queue];
  assert.ok(rest.includes(cur), 'el cortado sigue en la ronda');
  assert.equal(new Set(rest).size, rest.length, 'sin duplicados en la bolsa');
});
test('cola: entra en esta ronda y en la biblioteca', () => {
  const q = new LiveQueue(['a', 'b', 'c'], { rng: rng(9) });
  q.start(); q.add('nuevo', 'cola');
  const p = q.peek();
  assert.ok([p.next, ...p.queue].includes('nuevo'));
  assert.ok(p.library.includes('nuevo'));
});
test('args cola viva: codificador persistente con audio por pipe:3', () => {
  const a = liveMasterArgs('horizontal720').join(' ');
  assert.match(a, /rawvideo/); assert.match(a, /pipe:3/); assert.doesNotMatch(a, /sc_threshold/);
  assert.match(feederVideoArgs('/v/x.mp4', 'horizontal720').join(' '), /-re -i \/v\/x\.mp4/);
});
