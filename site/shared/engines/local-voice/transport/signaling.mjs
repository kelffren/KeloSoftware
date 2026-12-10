/**
 * Señalización por enlace/código para el piloto (Fase 2) — dependencia de servidor: $0.
 * Por qué existe: dos dispositivos necesitan intercambiar offer/answer SDP una sola vez.
 * En vez de desplegar un backend nuevo, el SDP completo (con candidatos ICE ya reunidos,
 * sin trickle) viaja codificado en el hash de una URL de invitación o en un código
 * copiar/pegar. Nada de esto toca un servidor de KELO: el hash ni siquiera sale del navegador
 * al abrir el enlace, y el código lo mueve el propio usuario (p. ej. por WhatsApp).
 * Formato v1: "KELO1." + base64url(JSON UTF-8). Legible, versionado y validable sin red.
 * Variante comprimida (async, si CompressionStream existe): "KELO1G." + base64url(gzip(JSON)).
 * La ruta síncrona es la canónica del piloto porque es testeable en Node y en cualquier navegador.
 * Alternativa futura (solo interfaz, NO desplegada): PollingSignalingProvider en room-transport.mjs,
 * que seguirá el patrón de KELO Meet sobre kelo-software-inbox (salas en memoria + token + polling).
 */
import { KeloVoiceError } from '../errors.mjs';

export const SIGNAL_PREFIX = 'KELO1.';
export const SIGNAL_PREFIX_GZIP = 'KELO1G.';
export const DEFAULT_INVITE_TTL_MS = 15 * 60 * 1000; // 15 min, igual que las invitaciones PvP de KELO

const b64urlEncode = (bytes) => {
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  const b64 = typeof btoa !== 'undefined' ? btoa(bin) : Buffer.from(bytes).toString('base64');
  return b64.replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
};
const b64urlDecode = (str) => {
  if (!/^[A-Za-z0-9_-]+$/.test(str)) throw new KeloVoiceError('SIGNAL_FORMAT', 'código con caracteres no válidos (se esperaba base64url)');
  const b64 = str.replaceAll('-', '+').replaceAll('_', '/').padEnd(Math.ceil(str.length / 4) * 4, '=');
  if (typeof atob !== 'undefined') return Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
  return new Uint8Array(Buffer.from(b64, 'base64'));
};
const utf8Encode = (s) => new TextEncoder().encode(s);
const utf8Decode = (b) => new TextDecoder().decode(b);

/** Valida la estructura de una invitación ya decodificada. Lanza KeloVoiceError tipado. `now` inyectable para tests. */
export function validateInvite(payload, { now = Date.now() } = {}) {
  if (!payload || typeof payload !== 'object') throw new KeloVoiceError('SIGNAL_FORMAT', 'invitación vacía o no es un objeto');
  if (payload.v !== 1) throw new KeloVoiceError('SIGNAL_VERSION', `versión de invitación no soportada: ${payload.v}`);
  if (payload.kind !== 'offer' && payload.kind !== 'answer') throw new KeloVoiceError('SIGNAL_FORMAT', 'kind debe ser "offer" o "answer"');
  if (typeof payload.roomId !== 'string' || !/^[a-z0-9-]{3,64}$/.test(payload.roomId)) throw new KeloVoiceError('SIGNAL_FORMAT', 'roomId inválido (3-64 caracteres, a-z 0-9 -)');
  if (!payload.sdp || payload.sdp.type !== payload.kind || typeof payload.sdp.sdp !== 'string' || !payload.sdp.sdp.startsWith('v=0'))
    throw new KeloVoiceError('SIGNAL_FORMAT', 'SDP ausente, o su type no coincide con kind, o no empieza por v=0');
  if (!Number.isFinite(payload.createdAt) || !Number.isFinite(payload.expiresAt) || payload.expiresAt <= payload.createdAt)
    throw new KeloVoiceError('SIGNAL_FORMAT', 'createdAt/expiresAt inválidos');
  if (now > payload.expiresAt) throw new KeloVoiceError('SIGNAL_EXPIRED', 'invitación caducada: pide un enlace nuevo al anfitrión');
  return payload;
}

/** Codifica una invitación. Entrada: {kind, roomId, sdp:{type,sdp}}. Salida: código copiar/pegar. */
export function encodeInvite({ kind, roomId, sdp }, { now = Date.now(), ttlMs = DEFAULT_INVITE_TTL_MS } = {}) {
  const payload = validateInvite({ v: 1, kind, roomId, sdp, createdAt: now, expiresAt: now + ttlMs }, { now });
  return SIGNAL_PREFIX + b64urlEncode(utf8Encode(JSON.stringify(payload)));
}

/** Decodifica un código o un hash de URL ("#invite=KELO1.…"). Acepta espacios/saltos del copiar/pegar. */
export function decodeInvite(input, { now = Date.now() } = {}) {
  if (typeof input !== 'string') throw new KeloVoiceError('SIGNAL_FORMAT', 'código no es texto');
  let code = input.trim().replace(/\s+/g, '');
  const hashMatch = code.match(/invite=([^&]+)/);
  if (hashMatch) code = decodeURIComponent(hashMatch[1]);
  if (code.startsWith(SIGNAL_PREFIX_GZIP)) throw new KeloVoiceError('SIGNAL_FORMAT', 'código comprimido (KELO1G): usa decodeInviteCompressed()');
  if (!code.startsWith(SIGNAL_PREFIX)) throw new KeloVoiceError('SIGNAL_FORMAT', 'el código no empieza por KELO1.');
  let payload;
  try { payload = JSON.parse(utf8Decode(b64urlDecode(code.slice(SIGNAL_PREFIX.length)))); }
  catch (e) { if (e instanceof KeloVoiceError) throw e; throw new KeloVoiceError('SIGNAL_FORMAT', 'código corrupto: no se pudo decodificar', e); }
  return validateInvite(payload, { now });
}

/** Variante comprimida (gzip) para enlaces más cortos cuando el SDP es grande. Requiere CompressionStream. */
export async function encodeInviteCompressed(input, opts = {}) {
  if (typeof CompressionStream === 'undefined') throw new KeloVoiceError('UNSUPPORTED', 'CompressionStream no disponible: usa encodeInvite()');
  const plain = encodeInvite(input, opts).slice(SIGNAL_PREFIX.length);
  const gz = await new Response(new Blob([b64urlDecode(plain)]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer();
  return SIGNAL_PREFIX_GZIP + b64urlEncode(new Uint8Array(gz));
}
export async function decodeInviteCompressed(input, { now = Date.now() } = {}) {
  if (typeof DecompressionStream === 'undefined') throw new KeloVoiceError('UNSUPPORTED', 'DecompressionStream no disponible');
  const code = String(input).trim().replace(/\s+/g, '');
  if (!code.startsWith(SIGNAL_PREFIX_GZIP)) throw new KeloVoiceError('SIGNAL_FORMAT', 'el código no empieza por KELO1G.');
  const plain = await new Response(new Blob([b64urlDecode(code.slice(SIGNAL_PREFIX_GZIP.length))]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  return validateInvite(JSON.parse(utf8Decode(new Uint8Array(plain))), { now });
}

/** Construye la URL de invitación: el código va en el hash, que el navegador NO envía al servidor. */
export function inviteLink(baseUrl, code) {
  const u = new URL(baseUrl);
  u.hash = `invite=${encodeURIComponent(code)}`;
  return u.toString();
}

/** Proveedor de señalización por enlace: implementa el contrato que consume WebRTCRoomTransport. Sin red, sin servidor. */
export class LinkSignalingProvider {
  encode(payload, opts) { return encodeInvite(payload, opts); }
  decode(code, opts) { return decodeInvite(code, opts); }
  link(baseUrl, code) { return inviteLink(baseUrl, code); }
}
