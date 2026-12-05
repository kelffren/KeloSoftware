import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DURATIONS, EASINGS, MOTIONS, ORIGINS, motionClass, motionNames, playMotion, prefersReducedMotion } from '../src/index.js';

const css = readFileSync(new URL('../src/motion.css', import.meta.url), 'utf8');
const ms = value => Number(/^(\d+)ms$/.exec(value)?.[1]);

test('every JS motion has CSS keyframes and a utility class', () => {
  for (const name of motionNames()) {
    assert.match(css, new RegExp(`@keyframes kelo-${name} \\{`), name);
    assert.match(css, new RegExp(`\\.${motionClass(name)} \\{ animation: kelo-${name} `), name);
  }
  const cssNames = [...css.matchAll(/@keyframes kelo-([a-z-]+)/g)].map(m => m[1]).sort();
  assert.deepEqual(cssNames, motionNames().sort());
});

test('CSS duration and easing tokens match the JS tokens', () => {
  for (const [key, value] of Object.entries(DURATIONS)) assert.equal(ms(new RegExp(`--kelo-duration-${key}: ([^;]+);`).exec(css)?.[1]), value, key);
  for (const [key, value] of Object.entries(EASINGS)) assert.equal(new RegExp(`--kelo-ease-${key}: ([^;]+);`).exec(css)?.[1], value, key);
});

test('reduced motion disables every utility class', () => {
  assert.match(css, /@media \(prefers-reduced-motion: reduce\) \{\s*\[class\*="kelo-motion-"\] \{ animation: none !important; \}/);
});

test('motionClass rejects unknown names', () => {
  assert.equal(motionClass('pop-in'), 'kelo-motion-pop-in');
  assert.throws(() => motionClass('explode'), RangeError);
  assert.throws(() => motionClass('constructor'), RangeError);
});

test('playMotion uses the Web Animations API and respects reduced motion', () => {
  const calls = [];
  const element = { animate: (keyframes, timing) => { calls.push({ keyframes, timing }); return { id: 'animation' }; } };
  const calm = { matchMedia: () => ({ matches: false }) };
  const reduced = { matchMedia: () => ({ matches: true }) };
  assert.deepEqual(playMotion(element, 'pop-in', { win: calm }), { id: 'animation' });
  assert.equal(calls[0].timing.duration, MOTIONS['pop-in'].duration);
  assert.equal(calls[0].timing.easing, EASINGS.out);
  assert.deepEqual(calls[0].keyframes.at(-1), { opacity: 1, transform: 'none' });
  playMotion(element, 'shimmer', { win: calm, duration: 900 });
  assert.equal(calls[1].timing.iterations, Infinity);
  assert.equal(calls[1].timing.duration, 900);
  assert.equal(playMotion(element, 'pop-in', { win: reduced }), null);
  assert.equal(playMotion(null, 'pop-in', { win: calm }), null);
  assert.equal(calls.length, 2);
});

test('prefersReducedMotion is safe without a window', () => {
  assert.equal(prefersReducedMotion(undefined), false);
  assert.equal(prefersReducedMotion({ matchMedia: () => { throw new Error('no'); } }), false);
});

test('every motion declares its origin and the origin names a licence', () => {
  assert.deepEqual(Object.keys(ORIGINS).sort(), Object.keys(MOTIONS).sort());
  for (const [name, origin] of Object.entries(ORIGINS)) assert.match(origin, /\(MIT\)/, name);
});
