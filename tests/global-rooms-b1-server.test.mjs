// Global Rooms bloque 1: código corto + TURN efímero sobre meet.mjs, malla de 3–6, reconexión.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { mountMeet, normalizeShort } from '../meet.mjs';
import { iceServersFor, turnRestCredentials } from '../src/rooms/meet-ice.mjs';
import { normalizeCode, prettyCode, roomLink, codeFromUrl, apiBaseFrom, backoffDelay, meshMediaPlan, shouldOffer, RoomsApiClient, MESH_MAX } from '../site/academy/rooms/rooms-net.mjs';

/* ---------- mini Express sobre el que se monta el meet.mjs REAL ---------- */
function fakeApp() {
  const regs = [];
  const toRe = (p, prefix) => new RegExp('^' + p.replace(/:([a-z]+)/g, '(?<$1>[^/]+)') + (prefix ? '(?:/|$)' : '$'));
  const app = { get: (p, ...h) => regs.push({ m: 'GET', re: toRe(p), h }), post: (p, ...h) => regs.push({ m: 'POST', re: toRe(p), h }), use: (p, ...h) => regs.push({ m: 'USE', re: toRe(p, true), h }) };
  app.handle = (method, url, headers = {}, body) => new Promise((resolve) => {
    const u = new URL(url, 'http://x'); const lower = Object.fromEntries(Object.entries(headers).map(([k, v]) => [k.toLowerCase(), v]));
    const res = { statusCode: 200, body: undefined, set() { return this; }, status(c) { this.statusCode = c; return this; }, sendStatus(c) { this.statusCode = c; resolve(this); return this; }, json(b) { this.body = b; resolve(this); return this; }, send(b) { this.body = b; resolve(this); return this; }, redirect(c) { this.statusCode = c; resolve(this); return this; } };
    const q = { method, ip: '1.2.3.4', query: Object.fromEntries(u.searchParams), body: body ?? {}, params: {}, get: (n) => lower[n.toLowerCase()] };
    const chain = []; for (const r of regs) { if (r.m !== 'USE' && r.m !== method) continue; const m = u.pathname.match(r.re); if (m) for (const h of r.h) chain.push({ h, params: m.groups || {} }); }
    let i = 0; const next = () => { const c = chain[i++]; if (!c) return res.sendStatus(404); q.params = c.params; c.h(q, res, next); }; next();
  });
  return app;
}
const fetchFor = (app) => async (url, { method = 'GET', headers = {}, body } = {}) => {
  const r = await app.handle(method, url.replace('https://srv', ''), headers, body ? JSON.parse(body) : undefined);
  return { ok: r.statusCode < 400, status: r.statusCode, json: async () => { if (r.body === undefined) throw new Error('no json'); return r.body; } };
};
const newServer = (env = {}) => { const app = fakeApp(); mountMeet(app, 'admin-secret-admin-secret-xx', { env }); return app; };
const client = (app) => new RoomsApiClient({ base: 'https://srv/meet-api', fetchImpl: fetchFor(app) });

test('código corto: normaliza, enlace ?r= y API base', () => {
  assert.equal(normalizeCode(' abc-234 '), 'ABC234'); assert.equal(normalizeCode('ABC23'), null); assert.equal(normalizeCode('ABCO10'), null);
  assert.equal(normalizeShort('abc 234'), 'ABC234'); assert.equal(prettyCode('ABC234'), 'ABC 234');
  assert.equal(roomLink('https://kelffren.github.io/KeloSoftware/academy/rooms/?cb=9#invite=x', 'ABC234'), 'https://kelffren.github.io/KeloSoftware/academy/rooms/?r=ABC234');
  assert.equal(codeFromUrl('https://h/academy/rooms/?r=abc234'), 'ABC234'); assert.equal(codeFromUrl('https://h/?r=zz'), null);
  assert.equal(apiBaseFrom('https://h/?api=https://evil.com/x'), 'https://kelo-software-inbox.onrender.com/meet-api');
  assert.equal(apiBaseFrom('https://h/?api=http://localhost:3000/meet-api'), 'http://localhost:3000/meet-api');
});

test('backoff exponencial con tope y plan de bitrate por tamaño de sala', () => {
  assert.deepEqual([0, 1, 2, 3, 4, 9].map((a) => backoffDelay(a, { rand: () => 0.5 })), [1000, 2000, 4000, 8000, 15000, 15000]);
  const plans = [2, 3, 4, 6].map(meshMediaPlan);
  for (let i = 1; i < plans.length; i++) assert.ok(plans[i].maxBitrate < plans[i - 1].maxBitrate && plans[i].scaleResolutionDownBy >= plans[i - 1].scaleResolutionDownBy);
  assert.equal(meshMediaPlan(99).n, MESH_MAX); assert.ok(shouldOffer('a1', 'b2') && !shouldOffer('b2', 'a1'));
});

test('TURN efímero: HMAC-SHA1 de coturn REST API; sin secreto cae a relay público', () => {
  const c = turnRestCredentials('s3cr3t-s3cr3t-s3cr3t', { ttlSeconds: 600, id: 'x', now: 1_000_000_000_000 });
  assert.equal(c.username, '1000000600:x');
  assert.equal(c.credential, createHmac('sha1', 's3cr3t-s3cr3t-s3cr3t').update('1000000600:x').digest('base64'));
  const own = iceServersFor({ TURN_URLS: 'turn:api.keloacademy.com:3478?transport=udp,turn:api.keloacademy.com:3478?transport=tcp', TURN_SECRET: 's3cr3t-s3cr3t-s3cr3t' });
  assert.equal(own.source, 'own-turn-ephemeral'); assert.equal(own.iceServers.at(-1).urls.length, 2); assert.ok(!JSON.stringify(own).includes('s3cr3t'));
  assert.equal(iceServersFor({}).source, 'public-relay'); assert.equal(iceServersFor({ TURN_URLS: 'turn:a', TURN_SECRET: 'short' }).source, 'public-relay');
});

test('meet.mjs: /short crea código de 6, /short/:code da llave, mesh admite 6 y rechaza al 7.º; restart solo en salas cortas', async () => {
  const app = newServer();
  const code = (await app.handle('POST', '/meet-api/short')).body.code; assert.match(code, /^[A-HJKMNP-Z2-9]{6}$/);
  const room = (await app.handle('POST', '/meet-api/short/' + code.toLowerCase())).body; assert.ok(room.id && room.key && room.max === 6 && Array.isArray(room.iceServers));
  assert.equal((await app.handle('POST', '/meet-api/short/' + code)).body.id, room.id, 'mismo código = misma sala');
  assert.equal((await app.handle('POST', '/meet-api/short/XX')).statusCode, 400);
  const joins = []; for (let i = 0; i < 7; i++) joins.push(await app.handle('POST', '/meet-api/' + room.id + '/mesh/join', { authorization: 'Bearer ' + room.key }));
  assert.deepEqual(joins.map((j) => j.statusCode), [200, 200, 200, 200, 200, 200, 409]);
  const [a, b] = joins.map((j) => j.body); const h = (p) => ({ authorization: 'Bearer ' + room.key, 'x-meet-participant': p.participant, 'x-meet-session': p.session });
  assert.equal((await app.handle('POST', '/meet-api/' + room.id + '/mesh', h(a), { to: b.participant, type: 'restart' })).statusCode, 200);
  // sala clásica de Meet (creada por admin): sigue con su tope de 5 y sin 'restart'
  const classic = (await app.handle('POST', '/meet-api/create', { authorization: 'Bearer admin-secret-admin-secret-xx' })).body;
  const ch = (await app.handle('POST', '/meet-api/' + classic.id + '/mesh/join', { authorization: 'Bearer ' + classic.host })).body;
  const cg = (await app.handle('POST', '/meet-api/' + classic.id + '/mesh/join', { authorization: 'Bearer ' + classic.guest })).body;
  assert.equal((await app.handle('POST', '/meet-api/' + classic.id + '/mesh', { authorization: 'Bearer ' + classic.host, 'x-meet-participant': ch.participant, 'x-meet-session': ch.session }, { to: cg.participant, type: 'restart' })).statusCode, 400);
  assert.equal((await app.handle('GET', '/meet-api/ice')).body.source, 'public-relay');
});

