// KELO Time Rush · base de la API con lista blanca.
// Antes, ?rpgapi= y ?pvpapi= aceptaban CUALQUIER https://…: un enlace malicioso podía
// hacer que el cliente enviara el token del personaje (Authorization: Bearer) a un
// servidor ajeno. Ahora solo se acepta un override si el host está en esta lista.
// Compartido por site/academy/time-rush/pvp.mjs y site/rpg/rpg.mjs.

export const DEFAULT_API = 'https://kelo-software-inbox.onrender.com';

/** Hosts https permitidos (exactos). keloacademy.com queda preparado para el servidor propio del dueño. */
export const ALLOWED_HTTPS_HOSTS = Object.freeze([
  'kelo-software-inbox.onrender.com',
  'keloacademy.com',
  'api.keloacademy.com',
]);

/** Solo para desarrollo local (http). */
export const ALLOWED_DEV_HOSTS = Object.freeze(['localhost', '127.0.0.1']);

/**
 * Valida un override. Devuelve el origen normalizado (sin barra final) o null si se rechaza.
 * Rechaza: otros hosts, http fuera de localhost, credenciales en la URL, rutas/query/hash.
 */
export function validateApiOverride(value) {
  if (!value || typeof value !== 'string' || value.length > 200) return null;
  let u;
  try { u = new URL(value); } catch { return null; }
  if (u.username || u.password) return null;
  if (u.pathname !== '/' || u.search || u.hash) return null;
  const https = u.protocol === 'https:' && ALLOWED_HTTPS_HOSTS.includes(u.hostname) && (u.port === '' || u.port === '443');
  const dev = u.protocol === 'http:' && ALLOWED_DEV_HOSTS.includes(u.hostname);
  return https || dev ? u.origin : null;
}

/** Lee ?<param>= de la URL; si no está permitido, ignora el override y usa el backend por defecto. */
export function resolveApiBase(search, param, { warn = (m) => console.warn(m) } = {}) {
  const raw = new URLSearchParams(search || '').get(param);
  if (raw == null) return DEFAULT_API;
  const ok = validateApiOverride(raw);
  if (!ok) warn('[KELO] ?' + param + ' rechazado: el host no está en la lista permitida. Se usa el servidor por defecto.');
  return ok || DEFAULT_API;
}
