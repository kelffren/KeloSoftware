import test from 'node:test';
import assert from 'node:assert/strict';
import { createLocalOffice } from '../src/localOffice.js';

test('closing immediately persists latest movement and furniture', () => {
  const data = new Map();
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
    getItem: key => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, value),
  } });
  try {
    const office = createLocalOffice('flush-test');
    office.receive({ type: 'join', name: 'Test' });
    office.receive({ type: 'move', x: 10, y: 20 });
    office.receive({ type: 'move', x: 30, y: 40 });
    office.receive({ type: 'object:add', kind: 'chair', x: 50, y: 60 });
    const expected = office.debug();
    office.close();
    office.close();
    const reopened = createLocalOffice('flush-test');
    assert.equal(reopened.debug().x, expected.x);
    assert.equal(reopened.debug().y, expected.y);
    assert.deepEqual(reopened.debug().objects, JSON.parse(JSON.stringify(expected.objects)));
    assert.equal(reopened.debug().objects.length, 1);
    reopened.close();
  } finally {
    if (previous) Object.defineProperty(globalThis, 'localStorage', previous);
    else delete globalThis.localStorage;
  }
});
