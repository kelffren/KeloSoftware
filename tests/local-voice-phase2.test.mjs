import test from 'node:test'; import assert from 'node:assert/strict';
import { encodeInvite, decodeInvite, validateInvite, inviteLink, DEFAULT_INVITE_TTL_MS } from '../site/shared/engines/local-voice/transport/signaling.mjs';
import { TransportStateMachine, WebRTCRoomTransport, PollingSignalingProvider } from '../site/shared/engines/local-voice/transport/room-transport.mjs';
import { ICE_SERVERS } from '../site/shared/engines/local-voice/transport/ice-config.mjs';
import { PILOT, buildPairs, sessionRoles } from '../site/academy/rooms/pilot-config.mjs';

const SDP = { type: 'offer', sdp: 'v=0\r\no=- 1 2 IN IP4 127.0.0.1\r\ns=-\r\n' };
const now = 1_700_000_000_000;

test('signaling roundtrip offer y answer (código y hash de URL)', () => {
  const code = encodeInvite({ kind: 'offer', roomId: 'beginners-english', sdp: SDP }, { now });
  assert.ok(code.startsWith('KELO1.'));
  const back = decodeInvite(code, { now: now + 1000 });
  assert.equal(back.kind, 'offer'); assert.equal(back.roomId, 'beginners-english'); assert.equal(back.sdp.sdp, SDP.sdp);
  assert.equal(back.expiresAt - back.createdAt, DEFAULT_INVITE_TTL_MS);
  const viaHash = decodeInvite(inviteLink('https://example.test/rooms/', code), { now: now + 1000 });
  assert.deepEqual(viaHash, back);
  const answer = decodeInvite(encodeInvite({ kind: 'answer', roomId: 'beginners-english', sdp: { type: 'answer', sdp: SDP.sdp } }, { now }), { now });
  assert.equal(answer.kind, 'answer');
});

test('signaling rechaza formato inválido, corrupción y caducidad', () => {
  assert.throws(() => decodeInvite('hola', { now }), /KELO1/);
  assert.throws(() => decodeInvite('KELO1.@@@', { now }), /base64url|caracteres/);
  assert.throws(() => decodeInvite('KELO1.AAAA', { now }), /corrupto|SDP|versión/);
  const code = encodeInvite({ kind: 'offer', roomId: 'sala-1', sdp: SDP }, { now, ttlMs: 1000 });
  assert.throws(() => decodeInvite(code, { now: now + 2000 }), /caducada/);
  assert.throws(() => validateInvite({ v: 2, kind: 'offer', roomId: 'sala-1', sdp: SDP, createdAt: now, expiresAt: now + 1000 }, { now }), /versión/);
  assert.throws(() => validateInvite({ v: 1, kind: 'offer', roomId: 'sala-1', sdp: { type: 'answer', sdp: SDP.sdp }, createdAt: now, expiresAt: now + 1000 }, { now }), /SDP/);
});

test('máquina de estados del transporte: flujo válido y transiciones imposibles', () => {
  const seen = []; const sm = new TransportStateMachine((s) => seen.push(s));
  assert.equal(sm.state, 'new');
  sm.transition('connecting'); sm.transition('connected'); sm.transition('disconnected'); sm.transition('connected'); sm.transition('closed');
  assert.deepEqual(sm.history, ['new', 'connecting', 'connected', 'disconnected', 'connected', 'closed']);
  assert.throws(() => sm.transition('connecting'), /no permitida/);
  const sm2 = new TransportStateMachine();
  assert.throws(() => sm2.transition('connected'), /no permitida/); // new -> connected directo es imposible
});

test('transporte: ICE con STUN + TURN 443/TCP, y fallo real sin conexión', () => {
  assert.ok(ICE_SERVERS.some((s) => String(s.urls).includes('stun:')));
  const turn = ICE_SERVERS.find((s) => JSON.stringify(s.urls).includes('openrelay'));
  assert.ok(turn, 'debe existir TURN Open Relay gratuito');
  assert.ok(JSON.stringify(turn.urls).includes('443'), 'TURN debe incluir puerto 443');
  assert.ok(JSON.stringify(turn.urls).includes('transport=tcp'), 'TURN debe incluir TCP');
  const t = new WebRTCRoomTransport({ peerConnectionFactory: () => { throw new Error('sin WebRTC en test'); } });
  assert.equal(t.state, 'new');
  assert.throws(() => t.sendIntervention({ seq: 1 }), /no abierto/); // error real, no envío fingido
});

test('polling signaling: interfaz definida pero NO desplegada', async () => {
  const p = new PollingSignalingProvider();
  await assert.rejects(() => p.createRoom(), /NOT_DEPLOYED|no existe/);
});

test('piloto 10: exactamente 10 alumnos = 5 parejas de 2, roles con intercambio', () => {
  assert.equal(PILOT.students, 10); assert.equal(PILOT.roomSize, 2);
  assert.deepEqual(PILOT.sessionProgressionMinutes, [5, 15, 30]);
  assert.equal(PILOT.paidInfrastructure, 'none-activated');
  const ids = Array.from({ length: 10 }, (_, i) => `alumno-${i + 1}`);
  const pairs = buildPairs(ids);
  assert.equal(pairs.length, 5); assert.ok(pairs.every((p) => p.length === 2));
  assert.throws(() => buildPairs(ids.slice(0, 9)), /exactamente 10/);
  assert.throws(() => buildPairs([...ids.slice(0, 9), ids[0]]), /duplicados/);
  const [r1] = sessionRoles(pairs[0]); assert.equal(r1.speaks, 'es'); assert.equal(r1.listens, 'en');
  const [r2] = sessionRoles(pairs[0], { swap: true }); assert.equal(r2.student, pairs[0][1]);
});
