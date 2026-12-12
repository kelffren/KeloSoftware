import test from 'node:test';
import assert from 'node:assert/strict';
import { circularOffset, closestPosition, visualForOffset } from '../site/academy/navigation-wheel.mjs';

test('la distancia circular toma el camino corto', () => {
  assert.equal(circularOffset(0, 0, 6), 0);
  assert.equal(circularOffset(1, 0, 6), 1);
  assert.equal(circularOffset(5, 0, 6), -1);
  assert.equal(circularOffset(0, 0.5, 6), -0.5);
});

test('el centro y el lateral coinciden con la escala y la opacidad pedidas', () => {
  const center = visualForOffset(0);
  assert.equal(center.scale, 1);
  assert.equal(center.opacity, 1);
  assert.equal(center.rotate, 0);
  assert.equal(center.hidden, false);
  const side = visualForOffset(1);
  assert.ok(Math.abs(side.scale - 0.86) < 0.001);
  assert.ok(Math.abs(side.opacity - 0.63) < 0.001);
  assert.equal(side.rotate, 28);
  assert.equal(visualForOffset(-1).rotate, -28);
});

test('en reposo solo hay tres iconos visibles, aunque la rueda sea infinita', () => {
  let visible = 0;
  for (let index = 0; index < 6; index += 1) {
    if (!visualForOffset(circularOffset(index, 0, 6)).hidden) visible += 1;
  }
  assert.equal(visible, 3);
  assert.equal(visualForOffset(2).hidden, true);
  assert.equal(visualForOffset(-2).hidden, true);
});

test('ir a una sección lejana gira por el lado más corto', () => {
  assert.equal(closestPosition(0, 5, 6), -1);
  assert.equal(closestPosition(10, 0, 6), 12);
});

test('menos movimiento apaga el giro y deja el foco legible', () => {
  const side = visualForOffset(1, true);
  assert.equal(side.rotate, 0);
  assert.equal(side.z, 0);
  assert.equal(side.hidden, false);
  assert.ok(side.opacity < 1);
});

test('Business: con hideAfter 2.7 los 5 destinos quedan visibles', () => {
  for (const off of [-2,-1,0,1,2]) assert.equal(visualForOffset(off, false, { sideDeg:16, hideAfter:2.7 }).hidden, false);
  assert.equal(visualForOffset(2, false, { sideDeg:16, hideAfter:2.7 }).rotate, 32);
});
