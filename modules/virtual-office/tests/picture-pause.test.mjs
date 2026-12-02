import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createPicturePause } from '../src/keloTv/picturePause.js';

/** A <video> stand-in: play() stays pending (as on a slow live stream) and pause() rejects it, like a browser. */
function fakeVideo({ src = 'https://tv.example/live.m3u8', paused = true, muted = false } = {}) {
  let pending = null;
  const node = {
    paused, muted, plays: 0,
    getAttribute: (name) => (name === 'src' ? src : null),
    play() { node.plays += 1; node.paused = false; return new Promise((resolve, reject) => { pending = { resolve, reject }; }); },
    pause() { node.paused = true; if (pending) { pending.reject(new DOMException('interrupted', 'AbortError')); pending = null; } },
    settle() { pending?.resolve(); pending = null; },
  };
  return node;
}

test('suspend pauses and silences a node that is playing, and keeps the node', () => {
  const pause = createPicturePause();
  const node = fakeVideo({ paused: false, muted: false });
  pause.suspend(node);
  assert.equal(node.paused, true);
  assert.equal(node.muted, true);
  assert.equal(pause.suspended, true);
});

test('a play() that is still pending when suspended counts as playing and is paused', () => {
  const pause = createPicturePause();
  const node = fakeVideo();
  void node.play().catch(() => {});
  assert.equal(node.paused, false);
  pause.suspend(node);
  assert.equal(node.paused, true);
  assert.equal(pause.release(node), true, 'it was starting, so it starts again on return');
  assert.equal(node.plays, 2);
});

test('while suspended, a late play/playing event pauses the node again', () => {
  const pause = createPicturePause();
  const node = fakeVideo({ paused: false });
  pause.suspend(node);
  node.paused = false; // the stream starts anyway (retry timer, canplay, autoplay attribute)
  assert.equal(pause.guard(node), true);
  assert.equal(node.paused, true);
  assert.equal(node.muted, true);
});

test('guard does nothing when not suspended', () => {
  const pause = createPicturePause();
  const node = fakeVideo({ paused: false });
  assert.equal(pause.guard(node), false);
  assert.equal(node.paused, false);
});

test('release resumes only if it was playing, and restores the sound', () => {
  const playing = createPicturePause();
  const a = fakeVideo({ paused: false, muted: false });
  playing.suspend(a);
  assert.equal(playing.release(a), true);
  assert.equal(a.muted, false, 'sound is back');
  assert.equal(a.paused, false);

  const idle = createPicturePause();
  const b = fakeVideo({ paused: true, muted: false });
  idle.suspend(b);
  assert.equal(idle.release(b), false, 'a paused channel stays paused');
  assert.equal(b.paused, true);
  assert.equal(b.plays, 0);
});

test('keeps a user-muted node muted after returning', () => {
  const pause = createPicturePause();
  const node = fakeVideo({ paused: false, muted: true });
  pause.suspend(node);
  pause.release(node);
  assert.equal(node.muted, true);
});

test('a channel started while suspended plays when the tab returns; a node with no source never plays', () => {
  const pause = createPicturePause();
  const node = fakeVideo({ paused: true });
  pause.suspend(node);
  pause.wantResume();
  assert.equal(pause.release(node), true);
  const empty = createPicturePause();
  const bare = fakeVideo({ src: null, paused: false });
  empty.suspend(bare);
  assert.equal(empty.release(bare), false);
});

test('suspend and release are idempotent; reset clears the state', () => {
  const pause = createPicturePause();
  const node = fakeVideo({ paused: false });
  pause.suspend(node); pause.suspend(node);
  assert.equal(pause.release(node), true);
  assert.equal(pause.release(node), false);
  pause.suspend(node); pause.reset();
  assert.equal(pause.suspended, false);
});
