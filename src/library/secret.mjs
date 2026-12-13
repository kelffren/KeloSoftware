// KELO Library · Secreto HMAC compartido sin copiar claves a mano
// (orden fundador 2026-12-13: Render se cae, esa idea descartada; nadie
// pega claves). El secreto vive en la tabla privada kelo_library_secret
// (RLS sin políticas públicas, generado por SQL). Firmante (motor) y
// verificador (Edge Function) lo leen con service role. El secreto de
// entorno (LIBRARY_SECRET/ADMIN_KEY) queda solo como respaldo para
// verificar tokens viejos ya enviados; los nuevos firman con el de tabla.
export async function fetchTableSecret({url, key, fetchImpl = fetch} = {}) {
  if (!url || !key) return null;
  try {
    const r = await fetchImpl(`${url}/rest/v1/kelo_library_secret?select=secret&limit=1`, {
      headers:{apikey:key, ...(key.startsWith('sb_secret_') ? {} : {Authorization:'Bearer '+key})},
      signal:AbortSignal.timeout(8000)});
    if (!r.ok) return null;
    const rows = await r.json().catch(() => null);
    const s = Array.isArray(rows) ? rows[0]?.secret : null;
    return typeof s === 'string' && s.length >= 16 ? s : null;
  } catch { return null; }
}
/** Prefiere el secreto de tabla; env solo respaldo/legado. Nunca lanza. */
export async function resolveLibrarySecret({envSecret = '', fetchSecret} = {}) {
  const table = fetchSecret ? await fetchSecret().catch(() => null) : null;
  if (table) return {secret:table, source:'tabla',
    legacySecret: envSecret && envSecret !== table ? envSecret : null};
  return {secret:envSecret, source:'entorno', legacySecret:null};
}
