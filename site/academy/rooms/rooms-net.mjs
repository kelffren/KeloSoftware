/**
 * KELO Global Rooms — lógica pura de red del bloque 1 (testeable en Node, sin DOM ni WebRTC):
 * código corto, enlace ?r=, cliente HTTP de la señalización mesh de KELO Meet (meet.mjs), backoff, plan de bitrate por tamaño de sala.
 */
export const CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // igual que meet.mjs (SHORT_ALPHABET)
export const CODE_RE = /^[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{6}$/;
export const MESH_MAX = 6;
export const RECONNECT_GIVE_UP_MS = 30000;
// Backend KELO Meet (meet.mjs de Grok) en nuestro servidor OVH: mismas salas, tokens y protocolo mesh. Render quedó fuera.
export const DEFAULT_ROOMS_API = 'https://vps-cfd0fe04.vps.ovh.us/meet-api'; // backend Grok en nuestro OVH (orden fundador 2026-12-14)

/** «abc-123» / «ABC 123» → «ABC123»; null si no es un código válido. */
export function normalizeCode(input) {
  const c = String(input ?? '').toUpperCase().replace(/[\s\-_.]/g, '');
  return CODE_RE.test(c) ? c : null;
}
/** Código para mostrar/dictar: «ABC 123». */
export const prettyCode = (c) => (c ? c.slice(0, 3) + ' ' + c.slice(3) : '');
/** Enlace corto de la sala: …/academy/rooms/?r=ABC123 (sin hash ni otros parámetros). */
export function roomLink(pageUrl, code) { const u = new URL(pageUrl); u.search = ''; u.hash = ''; u.searchParams.set('r', code); return u.toString(); }
/** Lee ?r= de la URL actual. */
export function codeFromUrl(href) { try { return normalizeCode(new URL(href).searchParams.get('r')); } catch { return null; } }
/** API de salas: ?api= solo se acepta apuntando a localhost (pruebas locales); si no, el backend por defecto. */
export function apiBaseFrom(href, fallback = DEFAULT_ROOMS_API) {
  try { const a = new URL(href).searchParams.get('api'); if (a) { const u = new URL(a); if (/^(localhost|127\.0\.0\.1)$/.test(u.hostname)) return u.toString().replace(/\/$/, ''); } } catch {}
  return fallback;
}

/** Espera exponencial con tope y jitter: 1s, 2s, 4s, 8s… máx 15s. rand inyectable. */
export function backoffDelay(attempt, { base = 1000, max = 15000, rand = Math.random } = {}) {
  const d = Math.min(max, base * 2 ** Math.max(0, attempt));
  return Math.round(d * (0.8 + 0.4 * rand()));
}

/**
 * En malla cada persona sube su video una vez POR CADA otra persona: con 6 en sala son 5 subidas.
 * Este plan baja bitrate, resolución y fps según el total de participantes (incluido yo).
 */
export function meshMediaPlan(total) {
  const n = Math.max(1, Math.min(MESH_MAX, Math.floor(total) || 1));
  if (n <= 2) return { n, maxBitrate: 1_200_000, scaleResolutionDownBy: 1, maxFramerate: 30, audioBitrate: 40_000 };
  if (n === 3) return { n, maxBitrate: 700_000, scaleResolutionDownBy: 1.5, maxFramerate: 24, audioBitrate: 32_000 };
  if (n === 4) return { n, maxBitrate: 450_000, scaleResolutionDownBy: 2, maxFramerate: 20, audioBitrate: 32_000 };
  return { n, maxBitrate: 300_000, scaleResolutionDownBy: 2.5, maxFramerate: 15, audioBitrate: 24_000 };
}

/** Quién hace la offer en cada par (evita «glare»): el id menor. Determinista en ambos lados. */
export const shouldOffer = (myId, peerId) => String(myId) < String(peerId);

/** Error HTTP del API de salas con estado. */
export class RoomsApiError extends Error { constructor(status, code) { super('rooms-api ' + status + (code ? ' ' + code : '')); this.status = status; this.code = code; } }

/**
 * Cliente HTTP sobre la API YA existente de KELO Meet (meet.mjs), sin API nueva:
 *   POST /meet-api/short            → {code}            (añadido en bloque 1: código corto público)
 *   POST /meet-api/short/:code      → {id, key, iceServers, source}
 *   POST /meet-api/:id/mesh/join    → {participant, session, role}   (protocolo mesh existente)
 *   GET  /meet-api/:id/mesh?after=N → {members, roles, messages}
 *   POST /meet-api/:id/mesh         {to, type, data}  offer|answer|ice|restart|hello|leave
 * fetch inyectable para tests.
 */
export class RoomsApiClient {
  constructor({ base = DEFAULT_ROOMS_API, fetchImpl = (...a) => fetch(...a), timeoutMs = 12000 } = {}) { this.base = base.replace(/\/$/, ''); this.f = fetchImpl; this.timeoutMs = timeoutMs; this.code = null; this.id = null; this.key = null; this.me = null; this.session = null; }
  async _req(path, { method = 'GET', body, mesh = false, key = false, timeoutMs = this.timeoutMs, keepalive = false } = {}) {
    const headers = {}; if (body !== undefined) headers['Content-Type'] = 'application/json';
    if (key || mesh) headers.Authorization = 'Bearer ' + this.key;
    if (mesh) { headers['X-Meet-Participant'] = this.me; headers['X-Meet-Session'] = this.session; }
    const ctl = typeof AbortController !== 'undefined' ? new AbortController() : null; const t = ctl && setTimeout(() => ctl.abort(), timeoutMs);
    try {
      const r = await this.f(this.base + path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body), signal: ctl?.signal, keepalive, cache: 'no-store' });
      let j = null; try { j = await r.json(); } catch {}
      if (!r.ok) throw new RoomsApiError(r.status, j?.error);
      return j;
    } finally { t && clearTimeout(t); }
  }
  /** Despierta el servidor (Render gratis duerme) y trae ICE. */
  ice(opts) { return this._req('/ice', opts); }
  async create() { return (await this._req('/short', { method: 'POST', body: {}, timeoutMs: 45000 })).code; }
  /** Resuelve el código a la sala de Meet y entra al mesh. */
  async join(code, name) {
    const room = await this._req('/short/' + code, { method: 'POST', body: {}, timeoutMs: 45000 });
    this.code = room.code; this.id = room.id; this.key = room.key;
    await this.enterMesh();
    this.hello(name).catch(() => {});
    return { ...room, participant: this.me };
  }
  /** (Re)entra al mesh con la misma llave: sirve también para recuperar una sesión caducada. */
  async enterMesh() { const r = await this._req('/' + this.id + '/mesh/join', { method: 'POST', body: {}, key: true }); this.me = r.participant; this.session = r.session; return r; }
  poll(after) { return this._req('/' + this.id + '/mesh?after=' + (after || 0), { mesh: true }); }
  signal(to, type, data) { return this._req('/' + this.id + '/mesh', { method: 'POST', body: { to, type, data }, mesh: true }); }
  hello(name) { return this._req('/' + this.id + '/mesh', { method: 'POST', body: { type: 'hello', data: { name: String(name || 'Invitado').slice(0, 60) } }, mesh: true }); }
  leave() { if (!this.session) return Promise.resolve(); const p = this._req('/' + this.id + '/mesh', { method: 'POST', body: { type: 'leave' }, mesh: true, keepalive: true }).catch(() => {}); this.session = null; return p; }
}
