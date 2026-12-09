// KELO Meet dynamic camera layouts (2026-12-09): duo WhatsApp, grid with
// speaker ring/growth, class mode (teacher big, students strip), manual
// focus that wins over automatic layout, host-only layout sync.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { mountMeet } from '../meet.mjs';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
for (const path of ['public/meet-mesh.html', 'public/meet.html', 'site/meet.html']) {
  const html = read(path);
  const match = html.match(/<script type="module">([\s\S]*)<\/script>/);
  assert.ok(match, path + ' has a module script');
  execFileSync(process.execPath, ['--input-type=module', '--check'], { input: match[1] });
  assert.match(html, /speaking/, path + ' rings the speaker green');
  assert.match(html, /createAnalyser/, path + ' detects speaking by audio level');
  assert.match(html, /pointerdown/, path + ' PiP is draggable');
}
// Group surface carries all four modes.
const mesh = read('public/meet-mesh.html');
for (const marker of ['Modo clase', 'classMode', 'teacherId', 'stageId', 'focusId', 'duoSwap', 'sustainedId', 'broadcastLayout', 'Marcar como profesor'])
  assert.ok(mesh.includes(marker), 'mesh has ' + marker);
// 1:1 surface: swap + screen share takes the stage.
for (const path of ['public/meet.html', 'site/meet.html']) {
  const html = read(path);
  assert.match(html, /setSwap/, path + ' tap PiP swaps who is big');
  assert.match(html, /Tu pantalla/, path + ' screen share takes the stage');
}
// Virtual office reuses the same layout system.
const meetingView = read('modules/virtual-office/src/MeetingView.tsx');
for (const marker of ['layoutRects', 'useSpeaking', 'classMode', 'focusId', 'duoSwap', 'Modo clase'])
  assert.ok(meetingView.includes(marker), 'MeetingView has ' + marker);
const app = read('modules/virtual-office/src/App.tsx');
assert.match(app, /stripFocus/, 'proximity strip tiles can be focused');
assert.match(app, /useSpeaking/, 'proximity strip rings the speaker');

// Server: admission returns role, poll exposes roles, layout sync is
// host-only and broadcast to the rest of the room.
const routes = new Map();
const chain = handlers => (req, res, next) => {
  let i = 0; const step = () => { const h = handlers[i++]; if (h) h(req, res, step); else next?.(); }; step();
};
const appStub = {
  post: (path, ...handlers) => routes.set('POST ' + path, chain(handlers)),
  get: (path, ...handlers) => routes.set('GET ' + path, chain(handlers)),
  use: (path, handler) => routes.set('USE ' + path, handler),
};
mountMeet(appStub, 'admin-secret');
function call(handler, req) {
  const res = { statusCode: 200, body: undefined,
    set() { return this; }, sendStatus(code) { this.statusCode = code; return this; },
    status(code) { this.statusCode = code; return this; }, json(body) { this.body = body; return this; },
    send(body) { this.body = body; return this; }, redirect(code) { this.statusCode = code; return this; } };
  handler({ get: name => req.headers?.[name.toLowerCase()], params: {}, query: {}, body: {}, ...req }, res, () => {});
  return res;
}
const created = call(routes.get('POST /meet-api/create'), { headers: { authorization: 'Bearer admin-secret' } });
const { id, host, guest } = created.body;
function meshReq(key, participant, session, body) {
  const req = { headers: { authorization: 'Bearer ' + key, 'x-meet-participant': participant, 'x-meet-session': session },
    params: { id }, query: {}, body: body ?? {}, get(name) { return this.headers[name.toLowerCase()]; } };
  let passed = false; const gate = { set() { return this; }, sendStatus(code) { this.statusCode = code; } };
  routes.get('USE /meet-api/:id')(req, gate, () => { passed = true; });
  assert.ok(passed, 'room gate passes');
  return req;
}
const hostJoin = call(routes.get('POST /meet-api/:id/mesh/join'), meshReq(host));
assert.equal(hostJoin.body.role, 'host', 'admission tells the host its role');
const guestJoin = call(routes.get('POST /meet-api/:id/mesh/join'), meshReq(guest));
assert.equal(guestJoin.body.role, 'guest', 'admission tells the guest its role');

const layout = { classMode: true, teacherId: hostJoin.body.participant, stageId: guestJoin.body.participant };
const hostPost = call(routes.get('POST /meet-api/:id/mesh'),
  meshReq(host, hostJoin.body.participant, hostJoin.body.session, { type: 'layout', data: layout }));
assert.equal(hostPost.statusCode, 200, 'host may direct the stage');
const guestPost = call(routes.get('POST /meet-api/:id/mesh'),
  meshReq(guest, guestJoin.body.participant, guestJoin.body.session, { type: 'layout', data: layout }));
assert.equal(guestPost.statusCode, 403, 'guest may not direct the stage');

const guestPoll = call(routes.get('GET /meet-api/:id/mesh'),
  meshReq(guest, guestJoin.body.participant, guestJoin.body.session));
assert.equal(guestPoll.body.roles[hostJoin.body.participant], 'host', 'poll exposes member roles');
const layoutMsg = guestPoll.body.messages.find(m => m.type === 'layout');
assert.ok(layoutMsg, 'guest receives the layout sync');
assert.equal(layoutMsg.role, 'host', 'layout message is tagged as host');
assert.deepEqual(layoutMsg.data, layout, 'layout payload round-trips');

console.log('meet-layout PASS');
