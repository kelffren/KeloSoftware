import assert from 'node:assert/strict';
import {
  chooseCorner, clampPos, computeBounds, createMeetFloatSession, expandedBox,
  frameStats, miniSize, readMeetState, readStoredCorner, shouldPreferTop, avoidCorner, stepAxis
} from '../site/core/meet-float.js';

const bounds = computeBounds({ vw: 390, vh: 800, size: { w: 120, h: 180 }, safe: { top: 47, right: 0, bottom: 34, left: 0 }, chromeTop: 54 });
assert.equal(bounds.minX, 8);
assert.equal(bounds.minY, 47 + 54 + 8);
assert.ok(bounds.maxX > bounds.minX);
assert.ok(bounds.maxY < 800 - 180);

const size = miniSize(390);
assert.ok(size.h > size.w, 'portrait mini window');
assert.ok(size.w <= 150 && size.w >= 112);

const phone = expandedBox({ vw: 390, vh: 800, safe: { top: 47, bottom: 34 } });
assert.ok(phone.w > 300 && phone.h > 600);
const desk = expandedBox({ vw: 1280, vh: 800 });
assert.ok(desk.w <= 420 && desk.x > 700);

assert.deepEqual(clampPos(-20, 900, bounds), { x: bounds.minX, y: bounds.maxY });
assert.equal(readStoredCorner('tl'), 'tl');
assert.equal(readStoredCorner('12,44'), 'br');
assert.equal(readStoredCorner(null), 'br');
assert.equal(shouldPreferTop({ keyboard: true }), true);
assert.equal(shouldPreferTop({ inputTop: 500, viewTop: 0, viewHeight: 700 }), true);
assert.equal(shouldPreferTop({ inputTop: 80, viewTop: 0, viewHeight: 700 }), false);
assert.equal(avoidCorner('br', { preferTop: true, modal: 'right' }), 'tl');
assert.equal(avoidCorner('tl', { modal: 'left' }), 'tr');

const state = readMeetState({ type: 'kelo-meet-state', v: 1, mic: false, cam: true, joined: true, connected: true, peers: 2, name: 'Ana\u0000' });
assert.equal(state.name, 'Ana');
assert.equal(state.mic, false);
assert.equal(readMeetState({ type: 'kelo-meet-state', v: 1, mic: true, cam: true, joined: true, connected: true, peers: 9 }), null);
assert.equal(readMeetState({ type: 'other' }), null);
assert.equal(readMeetState(null), null);

function sessionAt(corner = 'br') {
  return createMeetFloatSession({ corner, bounds, size: { w: 120, h: 180 } });
}
function open(s) {
  assert.equal(s.open('https://kelo-software-inbox.onrender.com/meet-mesh.html#room'), true);
  assert.equal(s.open('https://evil.example/other'), false);
  assert.equal(s.src.includes('meet-mesh.html#room'), true);
}

const follow = sessionAt();
open(follow);
follow.minimize();
const origin = follow.pos;
follow.down({ id: 1, x: origin.x + 20, y: origin.y + 30, t: 0 });
assert.equal(follow.phase, 'PRESSING');
follow.move({ id: 1, x: origin.x + 24, y: origin.y + 33, t: 100 });
assert.equal(follow.phase, 'PRESSING');
assert.deepEqual(follow.pos, origin, 'a tiny slip does not start the drag');
follow.tick(180);
assert.equal(follow.phase, 'DRAGGING');
assert.equal(follow.lifted, true);
follow.move({ id: 1, x: origin.x - 50, y: origin.y - 10, t: 220 });
assert.equal(follow.pos.x, origin.x - 70, 'keeps the point where the finger landed');
assert.equal(follow.pos.y, origin.y - 40);
follow.move({ id: 2, x: 0, y: 0, t: 230 });
assert.equal(follow.pos.x, origin.x - 70, 'second finger is ignored');
const held = follow.up({ id: 1, x: origin.x - 50, y: origin.y - 10, t: 260 });
assert.equal(held.action, 'drag-end');
assert.equal(follow.phase, 'SNAPPING');
let settledAt = 0;
for (let t = 276; t < 900; t += 16) {
  follow.tick(t);
  if (follow.phase === 'IDLE') { settledAt = t; break; }
}
assert.ok(settledAt >= 260 + 160 && settledAt <= 260 + 370, 'snap settled at ' + (settledAt - 260) + 'ms');
assert.ok(['tl', 'tr', 'bl', 'br'].includes(follow.corner));
const parked = follow.pos;
assert.ok(parked.x === bounds.minX || parked.x === bounds.maxX);
assert.ok(parked.y === bounds.minY || parked.y === bounds.maxY);

const early = sessionAt();
open(early);
early.minimize();
const stay = early.pos;
early.down({ id: 1, x: stay.x + 30, y: stay.y + 20, t: 0 });
early.move({ id: 1, x: stay.x - 20, y: stay.y + 20, t: 40 });
assert.equal(early.phase, 'DRAGGING');
assert.equal(early.pos.x, stay.x - 50);
assert.equal(early.up({ id: 1, x: stay.x - 20, y: stay.y + 20, t: 80 }).action, 'drag-end');

const taps = sessionAt();
open(taps);
taps.minimize();
const p = taps.pos;
assert.equal(taps.down({ id: 7, x: p.x + 8, y: p.y + 8, t: 1000, onControl: true }).action, 'ignore');
assert.equal(taps.up({ id: 1, x: p.x, y: p.y, t: 1100 }).action, 'ignore');
taps.down({ id: 1, x: p.x + 4, y: p.y + 4, t: 2000 });
assert.equal(taps.up({ id: 1, x: p.x + 4, y: p.y + 4, t: 2080 }).action, 'tap');
taps.down({ id: 1, x: p.x + 4, y: p.y + 4, t: 2200 });
assert.equal(taps.up({ id: 1, x: p.x + 4, y: p.y + 4, t: 2280 }).action, 'double');
assert.equal(taps.phase, 'EXPANDED');

const fling = sessionAt('bl');
open(fling);
fling.minimize();
const from = fling.pos;
fling.down({ id: 1, x: from.x + 10, y: from.y + 10, t: 0 });
fling.tick(180);
fling.move({ id: 1, x: from.x + 10 + 80, y: from.y + 10 - 30, t: 200 });
fling.move({ id: 1, x: from.x + 10 + 160, y: from.y + 10 - 80, t: 230 });
const flung = fling.up({ id: 1, x: from.x + 10 + 240, y: from.y + 10 - 140, t: 260 });
assert.equal(flung.corner[0], 't');
assert.equal(fling.down({ id: 3, x: 10, y: 10, t: 280 }).action, 'press', 'snap can be interrupted');
assert.equal(fling.phase, 'PRESSING');
fling.cancel({ id: 3, t: 300 });

const keyboard = sessionAt('br');
open(keyboard);
keyboard.minimize();
assert.equal(keyboard.corner, 'br');
keyboard.refit(bounds, { preferTop: true });
assert.equal(keyboard.corner, 'tr');
keyboard.nudge('left');
assert.equal(keyboard.corner, 'tl');
keyboard.end();
assert.equal(keyboard.isLive(), false);
assert.equal(keyboard.phase, 'HIDDEN');
assert.equal(keyboard.src, '');

const quiet = createMeetFloatSession({ corner: 'br', bounds, reducedMotion: true });
open(quiet);
quiet.minimize();
const q = quiet.pos;
quiet.down({ id: 1, x: q.x + 5, y: q.y + 5, t: 0 });
quiet.tick(180);
quiet.move({ id: 1, x: bounds.minX + 5, y: bounds.minY + 5, t: 200 });
assert.equal(quiet.up({ id: 1, x: bounds.minX + 5, y: bounds.minY + 5, t: 220 }).instant, true);
assert.equal(quiet.phase, 'IDLE');

let value = 0, velocity = 0;
let steps = 0;
for (; steps < 40; steps++) {
  const next = stepAxis(value, 180, velocity, 1 / 60);
  value = next.value;
  velocity = next.velocity;
  if (Math.abs(value - 180) < 0.75 && Math.abs(velocity) < 40) break;
}
assert.ok(steps * (1000 / 60) >= 180 && steps * (1000 / 60) <= 360, 'spring steps ' + steps);

const fast = [];
const perf = sessionAt();
open(perf);
perf.minimize();
const start = perf.pos;
perf.down({ id: 1, x: start.x + 12, y: start.y + 12, t: 0 });
perf.tick(180);
const t0 = performance.now();
for (let i = 0; i < 120; i++) perf.move({ id: 1, x: start.x + i, y: start.y + 12, t: 180 + i });
const elapsed = performance.now() - t0;
assert.ok(elapsed < 50, '120 drag updates took ' + elapsed + 'ms');
fast.push(0, 16, 33, 50);
assert.equal(frameStats(fast).n, 3);

console.log('meet-float PASS');
