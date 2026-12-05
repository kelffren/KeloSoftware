import test from 'node:test';
import assert from 'node:assert/strict';
import {Transfer, BLOCK, MAX_BLOCK} from '../site/core/p2p-transfer.js';
import {P2PEngine, selectedRoute} from '../site/core/p2p-engine.js';
import {createBroker} from '../modules/remote-engine/signaling-dev/broker.ts';
import {signDescription, verifyDescription} from '../site/core/p2p-identity.js';

class Channel extends EventTarget {
  readyState = 'open'; bufferedAmount = 0;
  send(data) { this.sent?.(data); if (!this.drop?.(data)) setTimeout(() => this.other.dispatchEvent(new MessageEvent('message', {data})), 0); }
}
function pair() { const a = new Channel(), b = new Channel(); a.other = b; b.other = a; return [a, b]; }
async function until(fn, timeout = 10000) {
  const start = Date.now(); while (!fn()) { if (Date.now() - start > timeout) throw Error('timeout'); await new Promise(r => setTimeout(r, 5)); }
}
function setup() {
  const [a, b] = pair(); const received = [], events = [];
  const left = new Transfer(a, {onChange: i => events.push(i)});
  const right = new Transfer(b);
  const sink = {async write(data) { received.push(new Uint8Array(data)); }, async close() {}, async abort() { received.length = 0; }};
  return {a, b, left, right, received, events, sink, close() { left.close(); right.close(); }};
}
test('one-use pairing remains atomic with 30 concurrent redemptions', async () => {
  const broker = createBroker(), session = await broker.createSession({mode: 'demo'});
  const results = await Promise.all(Array.from({length: 30}, () => broker.authorizeViewer({sessionId: session.sessionId, code: session.code})));
  assert.equal(results.filter(Boolean).length, 1);
  assert.equal((await broker.pull({token: session.hostToken, since: 0})).state, 'authorized');
  await broker.revoke({hostToken: session.hostToken});
  assert.equal((await broker.pull({token: results.find(Boolean).viewerToken, since: 0})).state, 'revoked');
});
test('logout while pairing cannot revive a connection; duplicate clicks rejected', async () => {
  let resolve;
  const engine = new P2PEngine({request: () => new Promise(r => { resolve = r; })});
  const pending = engine.pairDevice();
  await assert.rejects(engine.pairDevice(), /disconnect-first/);
  await engine.disconnectDevice('logout');
  resolve({sessionId: 'id', hostToken: 'token'});
  await assert.rejects(pending, /connection-cancelled/);
  assert.equal(engine.closed, true); assert.equal(engine.pc, undefined);
});
test('broker capacity cannot be exceeded by concurrent creation', async () => {
  const broker = createBroker({maxSessions: 2});
  const results = await Promise.all(Array.from({length: 12}, (_, i) => broker.createSession({mode: 'demo', ownerKey: String(i)})));
  assert.equal(results.filter(r => !r.error).length, 2);
});
test('device signature binds identity, session, role, SDP and increasing counter', async () => {
  const keys = await crypto.subtle.generateKey({name: 'ECDSA', namedCurve: 'P-256'}, false, ['sign', 'verify']);
  const payload = await signDescription(keys, {type: 'offer', sdp: 'v=0\r\n'}, 'session:host', 1);
  const first = await verifyDescription(payload, 'session:host'); assert.match(first.id, /^[a-f0-9]{64}$/);
  await assert.rejects(verifyDescription({...payload, sdp: 'modified'}, 'session:host'), /invalid/);
  await assert.rejects(verifyDescription(payload, 'other:host'), /replay/);
  await assert.rejects(verifyDescription(payload, 'session:viewer'), /replay/);
  await assert.rejects(verifyDescription(payload, 'session:host', 1), /replay/);
  await assert.rejects(crypto.subtle.exportKey('jwk', keys.privateKey));
  const second = await signDescription(keys, {type: 'offer', sdp: 'v=0\r\n'}, 'session:host', 2);
  assert.equal((await verifyDescription(second, 'session:host', 1)).id, first.id);
});
test('1 MiB streams bounded blocks, waits for consent and verifies both ends', async t => {
  const x = setup(); t.after(() => x.close());
  const data = Uint8Array.from({length: 1024 * 1024}, (_, i) => i % 251);
  const file = new File([data], 'test.bin');
  let largest = 0; x.a.sent = d => { if (d instanceof ArrayBuffer) largest = Math.max(largest, d.byteLength); };
  const id = await x.left.sendFile(file); await until(() => x.right.items.has(id));
  assert.equal(x.received.length, 0); assert.equal(x.left.items.get(id).offset, 0);
  await x.right.accept(id, x.sink);
  await until(() => x.left.items.get(id).state === 'complete');
  assert.equal(x.right.items.get(id).state, 'complete'); assert.ok(largest <= BLOCK + 512);
  assert.deepEqual(Buffer.concat(x.received), Buffer.from(data));
  assert.equal(x.left.items.get(id).chain, x.right.items.get(id).chain);
});
test('bidirectional files and zero-byte files', async t => {
  const x = setup(); t.after(() => x.close());
  const first = await x.left.sendFile(new File(['hello'], 'left.txt'));
  const second = await x.right.sendFile(new File([], 'empty.txt'));
  await until(() => x.right.items.has(first) && x.left.items.has(second));
  await x.right.accept(first, x.sink); await x.left.accept(second, {async write() { assert.fail(); }, async close() {}, async abort() {}});
  await until(() => x.left.items.get(first).state === 'complete' && x.right.items.get(second).state === 'complete');
});
test('block size respects negotiated SCTP maximum with bounded 48 KiB cap', async t => {
  const x = setup(); t.after(() => x.close());
  x.left.maxMessageSize = () => 65536;
  let largest = 0;
  x.a.sent = data => { if (data instanceof ArrayBuffer) largest = Math.max(largest, data.byteLength); };
  const id = await x.left.sendFile(new File([new Uint8Array(MAX_BLOCK * 2 + 19)], 'negotiated.bin'));
  await until(() => x.right.items.has(id)); await x.right.accept(id, x.sink);
  await until(() => x.left.items.get(id).state === 'complete');
  assert.equal(x.left.items.get(id).blockSize, MAX_BLOCK);
  assert.ok(largest <= 65536); assert.equal(x.received.length, 3);
  x.left.maxMessageSize = () => 800;
  await assert.rejects(x.left.sendFile(new File(['x'], 'small.bin')), /message-size-too-small/);
});
test('pause and resume commits each block once', async t => {
  const x = setup(); t.after(() => x.close());
  const id = await x.left.sendFile(new File([new Uint8Array(BLOCK * 10)], 'pause.bin'));
  await until(() => x.right.items.has(id));
  let paused = false;
  x.right.onChange = item => { if (item.offset === BLOCK && !paused) { paused = true; x.right.pause(id); } };
  await x.right.accept(id, x.sink); await until(() => x.left.items.get(id).state === 'paused');
  await new Promise(r => setTimeout(r, 30));
  x.right.resume(id); await until(() => x.left.items.get(id).state === 'complete');
  assert.equal(x.received.length, 10);
});
test('receiver limit rejects before writing; cancellation aborts sink', async t => {
  const x = setup(); t.after(() => x.close()); x.right.limit = 1;
  const id = await x.left.sendFile(new File(['too big'], 'limit.txt'));
  await until(() => x.left.items.get(id).state === 'cancelled'); assert.equal(x.received.length, 0);
  x.right.limit = 100000;
  const next = await x.left.sendFile(new File([new Uint8Array(50000)], 'cancel.bin'));
  await until(() => x.right.items.has(next)); await x.right.accept(next, x.sink); await x.right.cancel(next);
  await until(() => x.left.items.get(next).state === 'cancelled');
});
test('corrupt block is rejected without ACK or persisted data', async t => {
  const x = setup(); t.after(() => x.close());
  x.a.sent = d => { if (d instanceof ArrayBuffer) { const bytes = new Uint8Array(d); bytes[bytes.length - 1] ^= 1; } };
  const id = await x.left.sendFile(new File(['payload'], 'bad.bin'));
  await until(() => x.right.items.has(id)); await x.right.accept(id, x.sink); await until(() => x.right.closed);
  assert.equal(x.received.length, 0); assert.equal(x.right.items.get(id).error, 'block-integrity');
});
test('sink failure cannot acknowledge unwritten bytes', async t => {
  const x = setup(); t.after(() => x.close()); const id = await x.left.sendFile(new File(['payload'], 'quota.bin'));
  await until(() => x.right.items.has(id));
  await x.right.accept(id, {async write() { throw Error('quota'); }, async close() {}, async abort() {}});
  await until(() => x.right.closed); assert.equal(x.left.items.get(id).offset, 0);
});
test('interruption after committed block resumes from receiver ACK without duplicating bytes', async t => {
  const x = setup(); t.after(() => x.close()); x.left.ackTimeout = 100;
  let dropped = false;
  x.b.drop = data => { if (!dropped && typeof data === 'string' && JSON.parse(data).t === 'ack') { dropped = true; return true; } return false; };
  const id = await x.left.sendFile(new File([new Uint8Array(BLOCK * 3)], 'recover.bin'));
  await until(() => x.right.items.has(id)); await x.right.accept(id, x.sink);
  await until(() => x.left.items.get(id).state === 'interrupted');
  assert.equal(x.right.items.get(id).offset, BLOCK); assert.equal(x.left.items.get(id).offset, 0);
  x.left.resume(id); await until(() => x.left.items.get(id).state === 'complete');
  assert.equal(x.received.length, 3);
});
test('lost completion acknowledgement is recoverable', async t => {
  const x = setup(); t.after(() => x.close()); x.left.ackTimeout = 100;
  let dropped = false;
  x.b.drop = data => { if (!dropped && typeof data === 'string' && JSON.parse(data).t === 'done') { dropped = true; return true; } return false; };
  const id = await x.left.sendFile(new File(['done'], 'done.txt'));
  await until(() => x.right.items.has(id)); await x.right.accept(id, x.sink);
  await until(() => x.left.items.get(id).state === 'interrupted');
  x.left.resume(id); await until(() => x.left.items.get(id).state === 'complete');
  assert.equal(x.received.length, 1);
});
test('selected ICE pair only: old nominated pair cannot invent a direct route', () => {
  const report = new Map([
    ['transport', {type: 'transport', selectedCandidatePairId: 'p'}],
    ['old', {type: 'candidate-pair', nominated: true, state: 'succeeded'}],
    ['p', {id: 'p', type: 'candidate-pair', state: 'succeeded', localCandidateId: 'l', remoteCandidateId: 'r', bytesSent: 100, currentRoundTripTime: .03}],
    ['l', {type: 'local-candidate', candidateType: 'relay', protocol: 'udp'}],
    ['r', {type: 'remote-candidate', candidateType: 'srflx'}]
  ]);
  assert.equal(selectedRoute(report).route, 'relay'); assert.equal(selectedRoute(report).rttMs, 30);
  report.get('l').candidateType = 'host'; assert.equal(selectedRoute(report).route, 'direct-internet');
  report.delete('transport'); assert.equal(selectedRoute(report).route, 'unknown');
});
