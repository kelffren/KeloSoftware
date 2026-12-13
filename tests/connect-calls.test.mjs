// KELO Connect calls: invitation message round-trip and Meet mesh hello.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  callLabel,
  callMessageBody,
  meetCallUrl,
  parseCallMessage,
} from '../site/connect-preview/modules/connect/calls.js';
import { mountMeet } from '../meet.mjs';

const room = 'a'.repeat(64);
const guest = 'b'.repeat(64);
const body = callMessageBody({ kind: 'video', room, guest, host: 'Kelffren', title: 'Chat de empresa' });
const parsed = parseCallMessage(body);
assert.deepEqual(parsed, { kind: 'video', room, guest, host: 'Kelffren', title: 'Chat de empresa' });
assert.equal(parseCallMessage('hola equipo'), null);
assert.equal(parseCallMessage('KELO_CALL::{"v":1,"room":"x","guest":"y"}'), null, 'short keys rejected');
assert.equal(callLabel({ kind: 'video' }, 'channel'), 'Videollamada grupal');
assert.equal(callLabel({ kind: 'voice' }, 'dm'), 'Llamada de voz');
const url = meetCallUrl('https://example.test', { id: room, key: guest, role: 'guest', kind: 'voice', name: 'Rose', title: 'General' });
assert.match(url, /call=1/);
assert.match(url, /audio=1/);
assert.match(url, /role=guest/);

// Connect UI ships the redesign hooks and call buttons.
const connect = readFileSync(new URL('../site/connect-preview/modules/connect/index.js', import.meta.url), 'utf8');
for (const needle of ['kc-hero', 'startCall', 'scanCalls', 'kc-voice', 'kc-file-card', 'Chat de empresa']) {
  assert.ok(connect.includes(needle), 'connect module includes ' + needle);
}
const mesh = readFileSync(new URL('../public/meet-mesh.html', import.meta.url), 'utf8');
for (const needle of ['callBar', 'callEnd', 'callMic', 'callCam', 'callFlip', 'callAdd', 'kelo-meet-hangup']) {
  assert.ok(mesh.includes(needle), 'meet mesh includes ' + needle);
}

// Mesh hello broadcast: names reach the other participants.
const routes = new Map();
const app = {
  post: (path, ...handlers) => routes.set('POST ' + path, handlers),
  get: (path, ...handlers) => routes.set('GET ' + path, handlers),
  use: (path, handler) => routes.set('USE ' + path, handler),
};
function runHandlers(handlers, req) {
  let index = 0;
  const res = {
    statusCode: 200,
    body: undefined,
    set() { return this; },
    sendStatus(code) { this.statusCode = code; return this; },
    status(code) { this.statusCode = code; return this; },
    json(body) { this.body = body; return this; },
    send(body) { this.body = body; return this; },
    redirect(code) { this.statusCode = code; return this; },
  };
  const next = () => { const handler = handlers[index++]; if (handler) handler(req, res, next); };
  next();
  return res;
}
mountMeet(app, 'admin-secret');
function call(handler, req) {
  const res = {
    statusCode: 200,
    body: undefined,
    set() { return this; },
    sendStatus(code) { this.statusCode = code; return this; },
    status(code) { this.statusCode = code; return this; },
    json(body) { this.body = body; return this; },
    send(body) { this.body = body; return this; },
    redirect(code) { this.statusCode = code; return this; },
  };
  const full = { get: (name) => req.headers?.[name.toLowerCase()], params: {}, query: {}, body: {}, ...req };
  if (Array.isArray(handler)) return runHandlers(handler, full);
  handler(full, res, () => {});
  return res;
}
const created = call(routes.get('POST /meet-api/create'), {
  headers: { authorization: 'Bearer ' + 'admin-secret' },
});
assert.equal(created.statusCode, 200);
const { id, host, guest: guestKey } = created.body;
function meshRequest(key, method, path, body = {}, participant, session) {
  const req = {
    headers: {
      authorization: 'Bearer ' + key,
      ...(participant ? { 'x-meet-participant': participant, 'x-meet-session': session } : {}),
    },
    params: { id },
    query: {},
    body,
    get(name) { return this.headers[name.toLowerCase()]; },
  };
  let passed = false;
  const gate = { set() { return this; }, sendStatus(code) { this.statusCode = code; } };
  routes.get('USE /meet-api/:id')(req, gate, () => { passed = true; });
  assert.ok(passed, 'room gate passes');
  return call(routes.get(method + ' ' + path), req);
}
const hostJoin = meshRequest(host, 'POST', '/meet-api/:id/mesh/join');
const guestJoin = meshRequest(guestKey, 'POST', '/meet-api/:id/mesh/join');
assert.equal(hostJoin.statusCode, 200);
assert.equal(guestJoin.statusCode, 200);
const hello = meshRequest(
  host, 'POST', '/meet-api/:id/mesh',
  { type: 'hello', data: { name: 'Kelffren' } },
  hostJoin.body.participant, hostJoin.body.session,
);
assert.equal(hello.statusCode, 200);
const inbox = meshRequest(
  guestKey, 'GET', '/meet-api/:id/mesh', {},
  guestJoin.body.participant, guestJoin.body.session,
);
assert.equal(inbox.body.messages.at(-1).type, 'hello');
assert.equal(inbox.body.messages.at(-1).data.name, 'Kelffren');

console.log('connect-calls PASS');
