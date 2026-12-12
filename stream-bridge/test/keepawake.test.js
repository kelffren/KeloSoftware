'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { KeepAwake, FLAGS, SCRIPT } = require('../src/keepawake');

function fakeSpawn() {
  const calls = [];
  const spawnFn = (cmd, args, opts) => {
    const proc = { cmd, args, opts, killed: false, handlers: {},
      on(ev, fn) { this.handlers[ev] = fn; },
      kill() { this.killed = true; } };
    calls.push(proc);
    return proc;
  };
  return { calls, spawnFn };
}

test('pantalla protegida: flags ES_CONTINUOUS|SYSTEM|DISPLAY en el script', () => {
  assert.equal(FLAGS, 0x80000000 + 0x1 + 0x2);
  assert.match(SCRIPT, /SetThreadExecutionState\(2147483651\)/);
});

test('arranca solo en vivo y para al detener el último directo', () => {
  const { calls, spawnFn } = fakeSpawn();
  const ka = new KeepAwake({ platform: 'win32', spawnFn });
  assert.equal(ka.sync(false).active, false);
  assert.equal(calls.length, 0);
  assert.equal(ka.sync(true).active, true);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].cmd, 'powershell.exe');
  assert.ok(calls[0].args.includes('Hidden'));
  ka.sync(true); // sigue en vivo: no duplica procesos
  assert.equal(calls.length, 1);
  assert.equal(ka.sync(false).active, false);
  assert.equal(calls[0].killed, true);
  // segundo directo: vuelve a arrancar
  assert.equal(ka.sync(true).active, true);
  assert.equal(calls.length, 2);
  ka.stop();
  assert.equal(calls[1].killed, true);
});

test('respeta el interruptor apagado y apagarlo en vivo lo detiene', () => {
  const { calls, spawnFn } = fakeSpawn();
  const ka = new KeepAwake({ platform: 'win32', spawnFn, enabled: false });
  assert.equal(ka.sync(true).active, false);
  assert.equal(calls.length, 0);
  ka.setEnabled(true);
  assert.equal(ka.sync(true).active, true);
  ka.setEnabled(false);
  assert.equal(ka.status().active, false);
  assert.equal(calls[0].killed, true);
});

test('en no-Windows no hace nada y no rompe', () => {
  const { calls, spawnFn } = fakeSpawn();
  const ka = new KeepAwake({ platform: 'linux', spawnFn });
  assert.deepEqual(ka.sync(true), { enabled: true, active: false, supported: false });
  assert.equal(calls.length, 0);
  ka.stop();
});
