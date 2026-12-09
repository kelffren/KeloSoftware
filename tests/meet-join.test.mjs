// Regression tests for the KELO Meet "Unirme" button.
// Root cause of the 2026-12-09 outage: a missing closing brace in
// public/meet-mesh.html made the whole module script fail to parse, so the
// join button never got a click handler and tapping it did nothing.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { mountMeet } from '../meet.mjs';

// 1) Every Meet page's inline module script must parse.
for (const path of ['public/meet-mesh.html', 'public/meet.html', 'site/meet.html']) {
  const html = readFileSync(new URL('../' + path, import.meta.url), 'utf8');
  const match = html.match(/<script type="module">([\s\S]*)<\/script>/);
  assert.ok(match, path + ' has a module script');
  execFileSync(process.execPath, ['--input-type=module', '--check'], { input: match[1] });
  // 2) A failed join must explain itself in Spanish and offer a retry,
  //    never leave a dead/disabled button.
  assert.match(html, /Reintentar unirme/, path + ' offers retry after a failed join');
  assert.match(html, /NotAllowedError/, path + ' explains camera/mic permission denial');
  assert.match(html, /caducó/, path + ' explains an expired room');
}

// 3) Host reconnect: joining again with the host key replaces the previous
//    host session instead of returning 409 until the stale entry expires.
const routes = new Map();
const app = {
  post: (path, handler) => routes.set('POST ' + path, handler),
  get: (path, handler) => routes.set('GET ' + path, handler),
  use: (path, handler) => routes.set('USE ' + path, handler),
};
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
  handler({ get: (name) => req.headers?.[name.toLowerCase()], params: {}, query: {}, body: {}, ...req }, res, () => {});
  return res;
}

const created = call(routes.get('POST /meet-api/create'), {
  headers: { authorization: 'Bearer admin-secret' },
});
assert.equal(created.statusCode, 200);
const { id, host, guest } = created.body;

function meshJoin(key) {
  const req = {
    headers: { authorization: 'Bearer ' + key },
    params: { id },
    query: {},
    body: {},
    get(name) { return this.headers[name.toLowerCase()]; },
  };
  let passed = false;
  const gate = { set() { return this; }, sendStatus(code) { this.statusCode = code; } };
  routes.get('USE /meet-api/:id')(req, gate, () => { passed = true; });
  if (!passed) return { statusCode: gate.statusCode };
  return call(routes.get('POST /meet-api/:id/mesh/join'), req);
}

assert.equal(meshJoin(host).statusCode, 200, 'host joins');
assert.equal(meshJoin(host).statusCode, 200, 'host rejoin replaces stale session, no 409 lockout');
assert.equal(meshJoin(guest).statusCode, 200, 'guest joins');
assert.equal(meshJoin('wrong-key').statusCode, 403, 'wrong key rejected');

console.log('meet-join PASS');
