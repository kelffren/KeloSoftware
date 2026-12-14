// Global Rooms bloque 1: código corto + TURN efímero sobre meet.mjs, malla de 3–6, reconexión.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { mountMeet, normalizeShort } from '../meet.mjs';
import { iceServersFor, turnRestCredentials } from '../src/rooms/meet-ice.mjs';
import { normalizeCode, prettyCode, roomLink, codeFromUrl, apiBaseFrom, backoffDelay, meshMediaPlan, shouldOffer, RoomsApiClient, MESH_MAX } from '../site/academy/rooms/rooms-net.mjs';
import { MeshRoomTransport } from '../site/academy/rooms/mesh-transport.mjs';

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

/* ---------- red WebRTC falsa (sin UDP en Node) ---------- */
function fakeNet() {
  const pcs = new Map(); let n = 0; const net = { blocked: false, pcs };
  class DC { constructor(l) { this.label = l; this.readyState = 'connecting'; this.other = null; this.got = []; } send(d) { if (this.readyState !== 'open') throw new Error('closed'); this.other?.onmessage?.({ data: d }); } close() { this.readyState = 'closed'; } }
  class PC { constructor(cfg) { this.cfg = cfg; this.id = 'pc' + (++n); pcs.set(this.id, this); this.signalingState = 'stable'; this.iceConnectionState = 'new'; this.connectionState = 'new'; this.remoteDescription = null; this.localDescription = null; this.senders = []; this.dc = null; this.offers = 0; }
    addTrack(track) { const s = { track, params: null, async replaceTrack(t) { this.track = t; }, getParameters() { return { encodings: [{}] }; }, setParameters(p) { this.params = p; return Promise.resolve(); } }; this.senders.push(s); return s; }
    getSenders() { return this.senders; }
    createDataChannel(l) { this.dc = new DC(l); return this.dc; }
    async createOffer(o) { this.offers++; return { type: 'offer', sdp: 'v=0 ' + this.id + (o?.iceRestart ? ' restart' : '') }; }
    async createAnswer() { return { type: 'answer', sdp: 'v=0 ' + this.id }; }
    async setLocalDescription(d) { this.localDescription = d; this.signalingState = d.type === 'offer' ? 'have-local-offer' : 'stable'; this.onicecandidate?.({ candidate: { toJSON: () => ({ candidate: 'candidate:1 1 tcp 1 10.0.0.1 9 typ host', sdpMid: '0' }) } }); }
    async setRemoteDescription(d) { this.remoteDescription = d; this.remoteId = d.sdp.split(' ')[1]; if (d.type === 'offer') this.signalingState = 'have-remote-offer'; else { this.signalingState = 'stable'; if (!net.blocked) net.link(this, pcs.get(this.remoteId)); } }
    async addIceCandidate() {}
    close() { this.connectionState = 'closed'; }
    _set(s) { this.connectionState = s; this.iceConnectionState = s; this.onconnectionstatechange?.(); } }
  net.link = (a, b) => { if (!b) return; if (!b.dc) { const dc = new DC(a.dc.label); b.dc = dc; b.ondatachannel?.({ channel: dc }); } a.dc.other = b.dc; b.dc.other = a.dc; for (const dc of [a.dc, b.dc]) if (dc.readyState !== 'open') { dc.readyState = 'open'; dc.onopen?.(); } a._set('connected'); b._set('connected'); b.ontrack?.({ streams: [{ id: 's' + a.id }] }); a.ontrack?.({ streams: [{ id: 's' + b.id }] }); };
  net.Factory = (cfg) => new PC(cfg);
  return net;
}
const until = async (fn, ms = 4000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (fn()) return true; await new Promise((r) => setTimeout(r, 15)); } return false; };
const track = (kind) => ({ kind });
const stream = { getTracks: () => [track('audio'), track('video')] };

function makePeer(app, net, code, name, extra = {}) {
  const log = { msgs: [], states: [], status: null, left: [] };
  const t = new MeshRoomTransport({ api: client(app), code, name, localStream: stream, peerConnectionFactory: net.Factory, pollMs: 15, idlePollMs: 30, restartAfterMs: 60, giveUpMs: 500,
    onMessage: (m, from) => log.msgs.push({ m, from }), onPeerState: (id, s) => log.states.push(s), onStatus: (s) => (log.status = s), onPeerLeft: (id) => log.left.push(id), ...extra });
  t.log = log; return t;
}

test('malla de 3 por código corto: todos conectados, DataChannel llega a todos, bitrate adaptado; ICE restart y salida', async () => {
  const app = newServer(); const net = fakeNet();
  const code = await client(app).create();
  const [a, b, c] = ['Ana', 'Beto', 'Caro'].map((n) => makePeer(app, net, code, n));
  for (const p of [a, b, c]) await p.start();
  assert.ok(await until(() => [a, b, c].every((p) => p.status().connected === 2)), 'cada uno con 2 pares conectados');
  assert.equal(a.sendAll({ type: 'chat', name: 'Ana', text: 'hola' }), 2);
  assert.ok(await until(() => b.log.msgs.length && c.log.msgs.length)); assert.equal(b.log.msgs[0].m.text, 'hola');
  a.sendIntervention({ mode: 'translated', translatedText: 'hello' }); assert.ok(await until(() => c.log.msgs.some((x) => x.m.type === 'intervention')));
  const v = [...a.peers.values()][0].pc.getSenders().find((s) => s.track.kind === 'video'); assert.equal(v.params.encodings[0].maxBitrate, meshMediaPlan(3).maxBitrate);
  // caída de un par: reconnecting → ICE restart (offer con restart) → recovered
  const pab = [...a.peers.values()].find((p) => p.id === b.me) || [...b.peers.values()].find((p) => p.id === a.me);
  const offererT = pab.offerer ? (a.peers.has(pab.id) ? a : b) : (a.peers.has(pab.id) ? a : b);
  const pcX = pab.pc; const pcY = net.pcs.get(pcX.remoteId || [...net.pcs.values()].find((q) => q.remoteId === pcX.id)?.id);
  pcX._set('disconnected'); pcY?._set('disconnected');
  assert.ok(await until(() => [a, b].some((p) => p.status().showBanner)), 'banner Reconectando');
  assert.ok(await until(() => [...a.log.states, ...b.log.states].includes('recovered')), 'recuperado tras ICE restart');
  assert.ok([...net.pcs.values()].some((q) => q.localDescription?.sdp.includes('restart')), 'se envió offer con iceRestart');
  assert.ok(offererT);
  c.close(); assert.ok(await until(() => a.status().total === 2 && b.status().total === 2), 'los demás ven salir a Caro');
  a.close(); b.close();
});

test('si el par no vuelve en ~30 s (aquí 0,5 s) se ofrece «Volver a entrar»; 403 de sesión → re-entra solo', async () => {
  const app = newServer(); const net = fakeNet();
  const code = await client(app).create();
  const a = makePeer(app, net, code, 'Ana'), b = makePeer(app, net, code, 'Beto');
  await a.start(); await b.start(); assert.ok(await until(() => a.status().connected === 1 && b.status().connected === 1));
  net.blocked = true; for (const pc of net.pcs.values()) pc._set('failed');
  assert.ok(await until(() => a.status().offerRejoin && b.status().offerRejoin, 3000), 'abandono → Volver a entrar');
  // sesión caducada en el servidor: el poll recibe 403 y el cliente vuelve a entrar al mesh con la misma llave
  const oldMe = a.me; a.api.session = 'x'.repeat(64);
  assert.ok(await until(() => a.me && a.me !== oldMe), 're-entrada automática con nuevo participante');
  a.close(); b.close();
});

test('UI: la sala usa el transporte mesh, código corto, banner y Volver a entrar', async () => {
  const { readFileSync } = await import('node:fs');
  const html = readFileSync(new URL('../site/academy/rooms/index.html', import.meta.url), 'utf8');
  const ui = readFileSync(new URL('../site/academy/rooms/rooms-ui.mjs', import.meta.url), 'utf8');
  for (const id of ['netBanner', 'rejoinBtn', 'codeInput', 'shortCode', 'copyShortLink', 'hostBtn', 'joinBtn', 'acceptBtn']) assert.match(html, new RegExp('id="' + id + '"'), id);
  assert.match(html, /Reconectando/); assert.match(html, /Volver a entrar/);
  assert.match(ui, /MeshRoomTransport/); assert.match(ui, /RoomsApiClient/); assert.match(ui, /WebRTCRoomTransport/, 'respaldo manual P2P conservado');
});
