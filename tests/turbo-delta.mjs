import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
const { createDeltaSync, stamp } = await import(pathToFileURL('site/core/turbo-delta.js'));
assert.equal(stamp(1_700_000_000), 1_700_000_000_000);
assert.equal(stamp('2026-01-01T00:00:00Z'), Date.parse('2026-01-01T00:00:00Z'));
let time = 0;
const sync = createDeltaSync({ now: () => time, limit: 2 });
const a = { id: 'a', ts: '2026-01-01T00:00:00Z', body: '1' };
const b = { id: 'b', ts: a.ts, body: '2' };
const c = { id: 'c', ts: '2026-01-01T00:00:01Z', body: '3' };
assert.deepEqual(await sync.read('s', async cursor => { assert.equal(cursor, null); return [a]; }), [a]);
let calls = 0;
const page = await sync.read('s', async cursor => {
  calls++;
  if (calls === 1) { assert.equal(cursor.id, 'a'); return [b, c]; }
  assert.equal(cursor, null);
  return [a, b, c];
});
assert.deepEqual(page.map(row => row.id), ['b', 'c']);
assert.equal(calls, 2);
time = 60001;
assert.deepEqual((await sync.read('s', async cursor => { assert.equal(cursor, null); return [a]; })).map(row => row.id), ['a']);
sync.reset();
await sync.read('other', async cursor => { assert.equal(cursor, null); return []; });
console.log('Delta sync PASS');
