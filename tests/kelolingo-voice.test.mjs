import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { courseAudio, speak, stopVoice } from '../site/lingo/audio.mjs';
import { COURSE, ALL_EXERCISES, ALL_EXAM_EXERCISES, ALL_GATE_EXERCISES, MEMORY_ROUNDS, spokenAnswer } from '../site/lingo/content.mjs';
import { city } from '../site/lingo/city.mjs';

test('voz: todas las explicaciones, frases y escenas tienen MP3', () => {
  const check = path => assert.ok(existsSync(new URL('../site/lingo/' + path, import.meta.url)), path);
  for (const u of COURSE.units) for (const l of u.lessons) check('assets/voz/' + l.id + '.mp3');
  const texts = new Set();
  for (const ex of [...ALL_EXERCISES, ...ALL_EXAM_EXERCISES, ...ALL_GATE_EXERCISES, ...MEMORY_ROUNDS]) {
    texts.add(ex.say);
    texts.add(spokenAnswer(ex));
  }
  for (const c of city) {
    for (const line of c.lines || [c.start, ...c.routes.flat()]) if (line) texts.add(line.prompt);
  }
  for (const text of texts) if (text) {
    const path = courseAudio(text);
    assert.ok(path, text);
    check(path);
  }
});

test('voz: reproduce durante el toque, reutiliza el elemento y descarta errores antiguos', async () => {
  let count = 0, failures = 0;
  const pending = [];
  const win = { Audio: class {
    constructor(url) { this.src = url; count++; }
    pause() {}
    play() { return new Promise((resolve,reject) => pending.push({resolve,reject})); }
  }};
  const options = { onUnavailable: () => failures++ };
  const first = speak(win, 'hi', options);
  assert.equal(pending.length, 1);
  const second = speak(win, 'good evening', options);
  assert.equal(count, 1);
  pending[0].reject(Error('interrumpido'));
  pending[1].resolve();
  assert.deepEqual(await Promise.all([first, second]), [false,true]);
  assert.equal(failures, 0);
  const third = speak(win, 'hi', options);
  pending[2].reject(Error('bloqueado'));
  assert.equal(await third, false);
  assert.equal(failures, 1);
  stopVoice(win);
});
