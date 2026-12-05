import express from 'express';
import {createHash} from 'node:crypto';
import {createBroker} from '../modules/remote-engine/signaling-dev/broker.ts';
import {buildIceServers} from '../modules/remote-engine/protocol/ice.ts';

// Same broker as Remote. Only bounded signaling is accepted; never file uploads.
export function mountP2P(app, {lookupUser, ownerId, now = Date.now}) {
  const broker = createBroker({now, assertRealOwner: id => Boolean(ownerId) && id === ownerId});
  const sessions = new Map(), credentials = new Map(), authCache = new Map();
  const hash = value => createHash('sha256').update(value).digest('hex');
  const router = express.Router();
  let windowStart = now(), requests = 0;
  router.use((_req, res, next) => {
    if (now() - windowStart >= 60000) { windowStart = now(); requests = 0; }
    // Single-owner pilot: bound identity lookups as well as authenticated signals.
    if (++requests > 1200) return res.status(429).json({error: 'signaling-rate-limit'});
    next();
  });
  router.use(express.json({limit: '64kb'}));
  router.use(async (req, res, next) => {
    res.set('Cache-Control', 'no-store');
    try {
      const token = req.get('authorization')?.match(/^Bearer (\S+)$/)?.[1];
      if (!token) return res.status(401).json({error: 'authentication-required'});
      for (const [key, value] of authCache) if (value.until < now()) authCache.delete(key);
      for (const [id, value] of sessions) if (value.until < now()) sessions.delete(id);
      for (const [key, value] of credentials) if (!sessions.has(value.id)) credentials.delete(key);
      const key = hash(token);
      let user = authCache.get(key)?.user;
      if (!user) {
        user = await lookupUser(token);
        if (user?.id === ownerId && user.app_metadata?.kelo_admin === true) {
          if (authCache.size >= 100) authCache.clear();
          authCache.set(key, {user, until: now() + 15000});
        }
      }
      if (!ownerId || user?.id !== ownerId || user?.app_metadata?.kelo_admin !== true)
        return res.status(403).json({error: 'owner-required'});
      req.p2pOwner = user.id;
      next();
    } catch { res.status(503).json({error: 'identity-unavailable'}); }
  });
  const wrap = fn => (req, res) => Promise.resolve().then(() => fn(req, res)).catch(() => res.status(400).json({error: 'invalid-request'}));
  const credential = (req, host = false) => {
    const token = host ? req.body?.hostToken : req.body?.token;
    if (typeof token !== 'string') return null;
    const record = credentials.get(hash(token));
    return record && (!host || record.role === 'host') && sessions.get(record.id)?.owner === req.p2pOwner ? record : null;
  };
  router.post('/sessions', wrap(async (req, res) => {
    const result = await broker.createSession({mode: 'real', ownerKey: req.p2pOwner});
    if ('error' in result) return res.status(429).json(result);
    sessions.set(result.sessionId, {owner: req.p2pOwner, until: now() + 7200000});
    credentials.set(hash(result.hostToken), {id: result.sessionId, role: 'host'});
    res.status(201).json({...result, iceServers: buildIceServers()});
  }));
  router.post('/sessions/authorize', wrap(async (req, res) => {
    if (sessions.get(req.body?.sessionId)?.owner !== req.p2pOwner || typeof req.body?.code !== 'string')
      return res.status(403).json({error: 'pairing-denied'});
    const result = await broker.authorizeViewer(req.body);
    if (!result) return res.status(403).json({error: 'code-invalid-used-or-expired'});
    credentials.set(hash(result.viewerToken), {id: result.sessionId, role: 'viewer'});
    res.json({...result, iceServers: buildIceServers()});
  }));
  router.post('/signals', wrap(async (req, res) => {
    if (!credential(req)) return res.status(403).json({error: 'session-denied'});
    // No arbitrary application messages on Render, including hello/quality payloads.
    if (!['offer', 'answer', 'ice', 'bye'].includes(req.body.type)) return res.status(400).json({error: 'signaling-only'});
    const result = await broker.postSignal(req.body);
    res.status(result.ok ? 202 : 409).json(result);
  }));
  router.post('/signals/pull', wrap(async (req, res) => {
    if (!credential(req) || !Number.isSafeInteger(req.body.since) || req.body.since < 0)
      return res.status(403).json({error: 'session-denied'});
    const result = await broker.pull(req.body);
    res.status(result.ok ? 200 : 403).json(result);
  }));
  for (const action of ['revoke', 'end']) router.post('/' + action, wrap(async (req, res) => {
    const record = credential(req, action === 'revoke');
    if (!record) return res.status(403).json({error: 'session-denied'});
    const ok = await broker[action](req.body);
    res.json({ok});
  }));
  router.use((_req, res) => res.status(404).json({error: 'signaling-only'}));
  router.use((error, _req, res, _next) => res.status(error.type === 'entity.too.large' ? 413 : 400).json({error: 'invalid-signaling-body'}));
  app.use('/p2p-api/v1', router);
  return broker;
}
