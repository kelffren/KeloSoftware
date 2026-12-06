import test from 'node:test';
import assert from 'node:assert/strict';
import {createDeltaSync} from '../site/core/turbo-delta.js';

test('reset invalidates an initial pending read', async () => {
  const sync = createDeltaSync();
  let release;
  const pending = sync.read('a', () => new Promise(resolve => { release = resolve; }));
  sync.reset();
  release([{id:1,ts:1700000000}]);
  await pending;
  await sync.read('a', cursor => { assert.equal(cursor,null); return []; });
});

test('older completion cannot overwrite newer scope', async () => {
  const sync = createDeltaSync();
  let release;
  const pending = sync.read('a', () => new Promise(resolve => { release = resolve; }));
  await sync.read('b', () => [{id:2,ts:1700000000}]);
  release([{id:1,ts:1700000000}]);
  await pending;
  await sync.read('b', cursor => { assert.equal(cursor.id,'2'); return []; });
});
