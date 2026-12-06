// Unit tests for @kelo/cinema pure logic: tokens, performance tiers, entrance steps, responsive helpers, fog maths.
import test from 'node:test';
import assert from 'node:assert/strict';
import { FOG, LIGHT, ENTRANCE, TIERS, applyTokens, deviceTier, frameTier, worstTier, entranceSteps, STAGES, layoutFor, keyboardOpen,
  fogLayerStyle, parallaxOffset, nextFlickerGap, createPerformanceManager, playEntrance } from '../src/index.js';

test('fog: at least 3 texture layers, seamless loops between 15 and 30 s', () => {
  assert.ok(FOG.length >= 3);
  for (const l of FOG) { assert.ok(l.loop >= 15000 && l.loop <= 30000, l.name); assert.ok(l.scale >= 1); assert.ok(l.opacity > 0 && l.opacity < 1); }
  assert.ok(FOG.some(l => l.dx && l.dy), 'one diagonal layer');
  assert.ok(FOG.some(l => l.band === 'full'), 'wisps cross the form');
});
test('fogLayerStyle moves exactly one tile and points at the texture', () => {
  const s = fogLayerStyle(FOG[2], new URL('https://x.test/cinema/'));
  assert.equal(s['--kc-fog-url'], 'url("https://x.test/cinema/fog-wisp.webp")');
  assert.equal(s['--kc-tex-h'], `calc(calc(${FOG[2].scale * FOG[2].aspect} * 100vw) * 3)`);
  assert.equal(fogLayerStyle(FOG[0], new URL('https://x.test/')) ['--kc-y0'], '0px');
});
test('parallax offset is clamped to -1..1', () => {
  assert.deepEqual(parallaxOffset(0, 0, 100, 100), { x: -1, y: -1 });
  assert.deepEqual(parallaxOffset(50, 50, 100, 100), { x: 0, y: 0 });
  assert.deepEqual(parallaxOffset(500, 500, 100, 100), { x: 1, y: 1 });
});
test('flicker is discreet: gaps inside the token range, never a strobe', () => {
  assert.equal(nextFlickerGap(0), LIGHT.flicker.minGap);
  assert.equal(nextFlickerGap(1), LIGHT.flicker.maxGap);
  assert.ok(LIGHT.flicker.minGap >= 2000 && LIGHT.flicker.dip >= 0.7);
});
test('performance tiers: reduced motion → still, weak device → reduced, slow frames → reduced', () => {
  assert.equal(deviceTier({ reducedMotion: true, cores: 16, memory: 16 }), 'still');
  assert.equal(deviceTier({ cores: 2 }), 'reduced');
  assert.equal(deviceTier({ cores: 8, memory: 2 }), 'reduced');
  assert.equal(deviceTier({ cores: 8, memory: 8 }), 'full');
  assert.equal(frameTier(Array(90).fill(16.7)), 'full');
  assert.equal(frameTier([...Array(60).fill(16.7), ...Array(30).fill(40)]), 'reduced');
  assert.equal(worstTier('full', 'still'), 'still');
  assert.equal(TIERS.still, 0);
});
test('entrance order matches the brief and still tier jumps to done', () => {
  assert.deepEqual(STAGES, ['black', 'hacker', 'fog', 'k', 'headline', 'form', 'done']);
  const steps = entranceSteps('full');
  for (let i = 1; i < steps.length; i++) assert.ok(steps[i][1] > steps[i - 1][1]);
  assert.deepEqual(entranceSteps('still'), [['done', 0]]);
  assert.equal(entranceSteps('reduced').at(-1)[1], ENTRANCE.done / 2);
});
test('responsive helpers', () => {
  assert.equal(layoutFor(390, 844), 'phone');
  assert.equal(layoutFor(820, 1180), 'tablet');
  assert.equal(layoutFor(1440, 900), 'desktop');
  assert.ok(keyboardOpen(400, 844));
  assert.ok(!keyboardOpen(800, 844));
});

// Minimal DOM fakes for the stateful parts.
function fakeEnv({ hidden = false, reduced = false } = {}) {
  const docListeners = {}, timers = [];
  const doc = { hidden, addEventListener: (t, f) => { (docListeners[t] ||= []).push(f); }, removeEventListener() {} };
  const win = { matchMedia: () => ({ matches: reduced, addEventListener() {}, removeEventListener() {} }), navigator: { hardwareConcurrency: 8, deviceMemory: 8 },
    setTimeout: (f, ms) => (timers.push([f, ms]), timers.length), clearTimeout() {} };
  const root = { dataset: {}, style: { props: {}, setProperty(k, v) { this.props[k] = v; } } };
  return { doc, win, root, timers, fire: t => (docListeners[t] || []).forEach(f => f()) };
}
test('performance manager pauses when the tab is hidden and resumes when visible', () => {
  const env = fakeEnv();
  const pm = createPerformanceManager(env.root, { win: env.win, doc: env.doc });
  assert.equal(env.root.dataset.kcPaused, '0');
  env.doc.hidden = true; env.fire('visibilitychange');
  assert.equal(env.root.dataset.kcPaused, '1'); assert.ok(pm.paused());
  env.doc.hidden = false; env.fire('visibilitychange');
  assert.equal(env.root.dataset.kcPaused, '0');
});
test('prefers-reduced-motion → still tier, entrance shows the final state at once', () => {
  const env = fakeEnv({ reduced: true });
  const pm = createPerformanceManager(env.root, { win: env.win, doc: env.doc });
  assert.equal(pm.tier(), 'still'); assert.equal(env.root.dataset.kcTier, 'still');
  playEntrance(env.root, { tier: 'still', win: env.win, doc: env.doc });
  assert.equal(env.root.dataset.kcStage, 'done'); assert.equal(env.timers.length, 0);
});
test('entrance schedules every stage and never blocks (no inert / pointer lock attributes)', () => {
  const env = fakeEnv();
  playEntrance(env.root, { tier: 'full', win: env.win, doc: env.doc });
  assert.equal(env.root.dataset.kcStage, 'black');
  assert.equal(env.timers.length, STAGES.length - 1);
  env.timers.forEach(([f]) => f());
  assert.equal(env.root.dataset.kcStage, 'done'); assert.equal(env.root.dataset.kcStep, '6');
  assert.ok(!('inert' in env.root));
});
test('applyTokens writes one CSS variable per token', () => {
  const env = fakeEnv();
  const vars = applyTokens(env.root, { tier: 'reduced' });
  assert.equal(env.root.style.props['--kc-intensity'], '0.5');
  assert.equal(env.root.style.props['--kc-k-pulse'], LIGHT.kPulse + 'ms');
  assert.ok(Object.keys(vars).length >= 20);
});
