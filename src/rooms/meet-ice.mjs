// KELO Global Rooms / Meet — servidores ICE para el cliente (bloque 1, 2026-12-14).
// Reutiliza el patrón ya existente (STUN públicos + Open Relay, commits 3e92b41f… y site/meet.html) y añade
// el TURN propio de keloacademy.com (coturn 4.6.1 ya corriendo en api.keloacademy.com:3478, realm «kelo»)
// con credenciales EFÍMERAS de la «TURN REST API» de coturn. El secreto vive solo en el entorno del servidor.
import { createHmac } from 'node:crypto';

export const PUBLIC_STUN = [
  { urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] },
  { urls: 'stun:stun.cloudflare.com:3478' },
];
// Respaldo sin TURN propio: relay comunitario gratuito (best-effort, credenciales públicas del proyecto).
export const OPEN_RELAY = { urls: ['turn:openrelay.metered.ca:80', 'turn:openrelay.metered.ca:443?transport=tcp', 'turns:openrelay.metered.ca:443?transport=tcp'], username: 'openrelayproject', credential: 'openrelayproject' };


/**
 * Credenciales TURN efímeras según la «TURN REST API» de coturn (use-auth-secret + static-auth-secret):
 * username = "<expira_unix>:<id>", credential = base64(HMAC-SHA1(secreto, username)).
 * El secreto nunca sale del servidor; las credenciales caducan solas.
 */
export function turnRestCredentials(secret, { ttlSeconds = 3600, id = 'kelo', now = Date.now() } = {}) {
  const username = Math.floor(now / 1000 + ttlSeconds) + ':' + String(id).replace(/[^A-Za-z0-9_-]/g, '').slice(0, 32);
  const credential = createHmac('sha1', secret).update(username).digest('base64');
  return { username, credential };
}

/** iceServers para el cliente según el entorno. Orden de preferencia: TURN propio con secreto → TURN propio estático → relay público. */
export function iceServersFor(env = {}, { id, now = Date.now() } = {}) {
  const urls = String(env.TURN_URLS || env.TURN_URL || '').split(',').map((u) => u.trim()).filter((u) => /^turns?:/.test(u));
  const stunOwn = String(env.STUN_URLS || '').split(',').map((u) => u.trim()).filter((u) => /^stun:/.test(u));
  const ttl = Math.max(300, Math.min(86400, Number(env.TURN_TTL_SECONDS) || 3600));
  const stun = stunOwn.length ? [{ urls: stunOwn }, ...PUBLIC_STUN] : PUBLIC_STUN;
  if (urls.length && env.TURN_SECRET && String(env.TURN_SECRET).length >= 16)
    return { source: 'own-turn-ephemeral', ttl, iceServers: [...stun, { urls, ...turnRestCredentials(env.TURN_SECRET, { ttlSeconds: ttl, id, now }) }] };
  if (urls.length && env.TURN_USERNAME && env.TURN_CREDENTIAL)
    return { source: 'own-turn-static', ttl, iceServers: [...stun, { urls, username: env.TURN_USERNAME, credential: env.TURN_CREDENTIAL }] };
  if (env.ICE_PUBLIC_RELAY === 'off') return { source: 'stun-only', ttl, iceServers: stun };
  return { source: 'public-relay', ttl, iceServers: [...stun, OPEN_RELAY] };
}
