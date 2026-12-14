// KeloLingo · rpg-api.mjs
// Resuelve a qué servidor RPG habla el cofre. Seguridad: el token del personaje viaja en cada
// petición, así que ?rpgapi= SOLO se acepta si es el servidor oficial o localhost (desarrollo).
// Cualquier otro valor (otro https://, http:// remoto, credenciales en la URL…) se ignora.

export const OFFICIAL_RPG_API = 'https://kelo-software-inbox.onrender.com';
const LOCAL = /^http:\/\/(localhost|127\.0\.0\.1)(:\d{1,5})?$/;

/** Devuelve la base de API segura: el override solo si está en la lista permitida. */
export function resolveRpgApi(search, defaultApi = OFFICIAL_RPG_API) {
  let override = null;
  try { override = new URLSearchParams(search || '').get('rpgapi'); } catch { override = null; }
  if (!override) return defaultApi;
  const clean = String(override).trim().replace(/\/$/, '');
  if (clean === defaultApi || clean === OFFICIAL_RPG_API || LOCAL.test(clean)) return clean;
  return defaultApi;
}
