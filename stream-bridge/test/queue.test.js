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

// --- Prioridad de estreno 🔥 (×3 <72 h, ×2 días 4-7, ×1 resto/sin fecha) ---
const { pesoDeFecha } = require('../src/queue');
const AHORA = Date.parse('2026-12-13T15:00:00Z');
const hace = (h) => new Date(AHORA - h * 3600e3).toISOString();
const fijo = { now: () => AHORA };

test('peso: ×3 <72h, ×2 días 4-7, ×1 después y sin fecha', () => {
  assert.equal(pesoDeFecha(hace(1), AHORA), 3);
  assert.equal(pesoDeFecha(hace(71), AHORA), 3);
  assert.equal(pesoDeFecha(hace(73), AHORA), 2);
  assert.equal(pesoDeFecha(hace(6 * 24), AHORA), 2);
  assert.equal(pesoDeFecha(hace(8 * 24), AHORA), 1);
  assert.equal(pesoDeFecha(undefined, AHORA), 1);
  assert.equal(pesoDeFecha('no-es-fecha', AHORA), 1);
});
test('bolsa ponderada: el nuevo sale ×3 por vuelta, los viejos ×1', () => {
  const q = new LiveQueue(['nuevo', 'a', 'b', 'c'],
    { rng: rng(11), fechas: { nuevo: hace(2) }, ...fijo });
  const seq = [q.start()];
  for (let i = 0; i < 5; i++) seq.push(q.advance());
  assert.equal(seq.filter((x) => x === 'nuevo').length, 3);
  for (const id of ['a', 'b', 'c']) assert.equal(seq.filter((x) => x === id).length, 1);
});
test('ponderada: nunca el mismo dos veces seguidas (muchas semillas)', () => {
  for (let seed = 1; seed <= 60; seed++) {
    const q = new LiveQueue(['nuevo', 'a', 'b'],
      { rng: rng(seed), fechas: { nuevo: hace(1), a: hace(100) }, ...fijo });
    let prev = q.start();
    for (let i = 0; i < 60; i++) { const cur = q.advance(); assert.notEqual(cur, prev); prev = cur; }
  }
});
test('estreno: nuevo en cola pasa a siguiente sin cortar el actual', () => {
  const q = new LiveQueue(['a', 'b', 'c'], { rng: rng(5), ...fijo });
  const cur = q.start();
  q.add('estreno', 'cola', hace(1));
  assert.equal(q.peek().current, cur);
  assert.equal(q.peek().next, 'estreno');
  assert.equal(q.advance(), 'estreno');
  assert.equal(q.peek().pesos.estreno, 3);
});
test('estreno: no desplaza a otro ya de siguiente; viejo en cola no salta', () => {
  const q = new LiveQueue(['a', 'b', 'c'], { rng: rng(5), ...fijo });
  q.start(); q.add('primero', 'siguiente');
  q.add('estreno', 'cola', hace(1));
  assert.equal(q.peek().next, 'primero');
  const q2 = new LiveQueue(['a', 'b', 'c'], { rng: rng(5), ...fijo });
  q2.start(); const sig = q2.peek().next;
  q2.add('viejo', 'cola', hace(30 * 24));
  assert.equal(q2.peek().next, sig);
  assert.equal(q2.peek().pesos.viejo, 1);
});
test('sin fecha: bolsa clásica ×1 para todos (compatibilidad)', () => {
  const q = new LiveQueue(['a', 'b', 'c'], { rng: rng(7), ...fijo });
  const seq = [q.start(), q.advance(), q.advance()];
  assert.deepEqual([...seq].sort(), ['a', 'b', 'c']);
  assert.deepEqual(q.peek().pesos, { a: 1, b: 1, c: 1 });
});
