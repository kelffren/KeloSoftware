import {randomBytes} from 'node:crypto';
import express from 'express';

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const JPEG = /^\/9j\/[A-Za-z0-9+/]+={0,2}$/;
const ROLES = new Set(['host', 'viewer']);

function codeOf() {
  const bytes = randomBytes(8);
  let raw = '';
  for (const byte of bytes) raw += ALPHABET[byte % ALPHABET.length];
  return raw.slice(0, 4) + '-' + raw.slice(4);
}

function tokenOf() {
  return randomBytes(32).toString('hex');
}

export function mountRemoteDesk(app, {ownerId, lookupUser, now = Date.now}) {
  const rooms = new Map();
  const tokens = new Map();
  app.use('/remote-api', (_q, s, n) => {
    s.set('Cache-Control', 'no-store');
    n();
  });
  app.use('/remote-api', express.json({limit: '140kb'}));

  async function admin(q, s, n) {
    try {
      const token = q.get('authorization')?.match(/^Bearer (\S+)$/)?.[1];
      if (!token || !ownerId) return s.sendStatus(token ? 503 : 401);
      const user = await lookupUser(token);
      if (!user) return s.sendStatus(401);
      if (user.id !== ownerId || user.app_metadata?.kelo_admin !== true) return s.sendStatus(403);
      n();
    } catch {
      s.status(503).json({error: 'No se pudo verificar tu sesión'});
    }
  }

  function roomOf(token) {
    const found = tokens.get(token);
    if (!found) return null;
    const room = rooms.get(found.roomId);
    if (!room || room.expires < now()) return null;
    return {room, role: found.role};
  }

  function sweep() {
    for (const [id, room] of rooms) {
      if (room.expires >= now()) continue;
      tokens.delete(room.viewerToken);
      if (room.hostToken) tokens.delete(room.hostToken);
      rooms.delete(id);
    }
  }

  app.post('/remote-api/open', admin, (_q, s) => {
    sweep();
    if (rooms.size >= 8) return s.status(429).json({error: 'Demasiadas sesiones'});
    const id = randomBytes(8).toString('hex');
    const code = codeOf();
    const viewerToken = tokenOf();
    const room = {
      id, code, viewerToken, hostToken: null, state: 'waiting',
      expires: now() + 15 * 60 * 1000, signals: [], seq: 0,
      frame: '', frameSeq: 0, frameAt: 0,
    };
    rooms.set(id, room);
    tokens.set(viewerToken, {roomId: id, role: 'viewer'});
    s.json({code, viewerToken});
  });

  app.post('/remote-api/claim', admin, (q, s) => {
    sweep();
    const code = String(q.body?.code || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    const normalized = code.length === 8 ? code.slice(0, 4) + '-' + code.slice(4) : '';
    const room = [...rooms.values()].find(item => item.code === normalized && item.state === 'waiting' && !item.hostToken);
    if (!room) return s.status(404).json({error: 'Ese código no sirve o ya se usó'});
    room.hostToken = tokenOf();
    room.state = 'authorized';
    room.expires = now() + 2 * 60 * 60 * 1000;
    tokens.set(room.hostToken, {roomId: room.id, role: 'host'});
    s.json({hostToken: room.hostToken});
  });

  app.post('/remote-api/signal', admin, (q, s) => {
    const found = roomOf(q.body?.token);
    if (!found || !ROLES.has(found.role)) return s.status(401).json({error: 'unauthorized'});
    const {room, role} = found;
    const type = q.body?.type;
    if (!['cmd', 'bye', 'hello', 'rtc'].includes(type)) return s.status(400).json({error: 'payload'});
    const payload = q.body?.payload;
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) return s.status(400).json({error: 'payload'});
    if (type === 'rtc') {
      // Non-trickle SDP only, restricted to the authenticated pair and its role.
      const expected = role === 'host' ? 'offer' : 'answer';
      if (room.state !== 'authorized' || payload.type !== expected ||
          typeof payload.sdp !== 'string' || !payload.sdp.startsWith('v=0') ||
          payload.sdp.length > 48000 || Object.keys(payload).some(k => !['type', 'sdp'].includes(k))) {
        return s.status(400).json({error: 'rtc_payload'});
      }
      if (room.signals.filter(item => item.from === role && item.type === 'rtc' && item.at > now() - 20000).length >= 3) return s.status(429).json({error: 'rate'});
    } else if (JSON.stringify(payload).length > 2000) return s.status(400).json({error: 'payload'});
    const recent = room.signals.filter(item => item.from === role && item.at > now() - 10000);
    if (recent.length >= 90) return s.status(429).json({error: 'rate'});
    room.seq += 1;
    room.signals.push({seq: room.seq, target: role === 'host' ? 'viewer' : 'host', from: role, type, payload, at: now()});
    room.signals = room.signals.filter(item => item.at > now() - 20000).slice(-160);
    room.expires = Math.max(room.expires, now() + 120000);
    if (type === 'bye') room.state = 'ended';
    s.json({ok: true, seq: room.seq});
  });

  app.post('/remote-api/pull', admin, (q, s) => {
    const found = roomOf(q.body?.token);
    if (!found) return s.status(401).json({error: 'unauthorized'});
    const since = Number(q.body?.since) || 0;
    found.room.expires = Math.max(found.room.expires, now() + 120000);
    const messages = found.room.signals.filter(item => item.target === found.role && item.seq > since).slice(0, 80);
    s.json({ok: true, state: found.room.state, messages});
  });

  app.post('/remote-api/frame', admin, (q, s) => {
    const found = roomOf(q.body?.token);
    if (!found || found.role !== 'host') return s.status(401).json({error: 'unauthorized'});
    const jpeg = q.body?.jpeg;
    if (typeof jpeg !== 'string' || jpeg.length < 800 || jpeg.length > 100000 || !JPEG.test(jpeg)) return s.status(400).json({error: 'payload'});
    if (found.room.frameAt > now() - 140) return s.json({ok: true, seq: found.room.frameSeq, stored: false});
    found.room.frame = jpeg;
    found.room.frameSeq += 1;
    found.room.frameAt = now();
    found.room.expires = Math.max(found.room.expires, now() + 120000);
    s.json({ok: true, seq: found.room.frameSeq, stored: true});
  });

  app.post('/remote-api/frame/pull', admin, (q, s) => {
    const found = roomOf(q.body?.token);
    if (!found || found.role !== 'viewer') return s.status(401).json({error: 'unauthorized'});
    const since = Number(q.body?.since) || 0;
    found.room.expires = Math.max(found.room.expires, now() + 120000);
    const frame = found.room.frameSeq > since ? found.room.frame : '';
    s.json({ok: true, seq: found.room.frameSeq, frame});
  });
}
