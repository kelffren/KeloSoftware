// Sincronización de la medición — vacía la cola local del embudo (funnel-events.mjs) hacia
// Supabase, SOLO si la tabla existe. Sin tabla o sin red, la cola se queda en el aparato y
// esta función lo dice con un estado honesto; jamás marca como enviado lo que no salió.
//
// Patrón reutilizado: el mismo que la Biblioteca usa para sus leads — configuración pública
// en site/core/seller-config.js (`base`, `pub`) y POST directo a PostgREST con la clave
// pública (la seguridad real la ponen las políticas RLS de la tabla; ver la migración en
// docs/KELO-CHECKOUT-Y-MEDICION.md, pendiente de aplicar por el fundador).
//
// Uso:  import { syncFunnelEvents } from './funnel-sync.mjs';
//       const r = await syncFunnelEvents(localStorage); // { status, sent, kept }

import { readEvents, writeEvents } from './funnel-events.mjs';

const TABLE = 'funnel_events';

/**
 * Intenta enviar los eventos no sincronizados. Estados posibles:
 *  - 'ok'         → todos los pendientes salieron (o no había ninguno).
 *  - 'sin-tabla'  → Supabase respondió que la tabla no existe (migración pendiente).
 *  - 'sin-red'    → no se pudo contactar (sin conexión o sin configuración pública).
 *  - 'error'      → el servidor rechazó los datos; la cola se conserva para reintentar.
 * Nunca lanza: la medición no puede romper la app.
 */
export async function syncFunnelEvents(storage, { fetchFn = globalThis.fetch, config = null } = {}) {
  const items = readEvents(storage);
  const pending = items.filter(e => !e.synced);
  if (!pending.length) return { status: 'ok', sent: 0, kept: 0 };
  let cfg = config;
  if (!cfg) {
    try { cfg = await import('../core/seller-config.js'); }
    catch { return { status: 'sin-red', sent: 0, kept: pending.length }; }
  }
  if (!cfg?.base || !cfg?.pub || typeof fetchFn !== 'function') return { status: 'sin-red', sent: 0, kept: pending.length };
  const rows = pending.map(e => ({
    id: e.id, name: e.name, at: new Date(e.at).toISOString(), session: e.session,
    source: e.source || null, campaign: e.campaign || null, video: e.video || null, utm: e.utm || {},
  }));
  try {
    const r = await fetchFn(`${cfg.base}/rest/v1/${TABLE}`, {
      method: 'POST',
      headers: { apikey: cfg.pub, Authorization: `Bearer ${cfg.pub}`, 'Content-Type': 'application/json', Prefer: 'return=minimal,resolution=ignore-duplicates' },
      body: JSON.stringify(rows),
    });
    if (r.ok || r.status === 409) {
      const done = new Set(pending.map(e => e.id));
      writeEvents(storage, items.map(e => done.has(e.id) ? { ...e, synced: true } : e));
      return { status: 'ok', sent: pending.length, kept: 0 };
    }
    // PostgREST sin la tabla responde 404: es el estado esperado hasta aplicar la migración.
    if (r.status === 404) return { status: 'sin-tabla', sent: 0, kept: pending.length };
    return { status: 'error', sent: 0, kept: pending.length };
  } catch { return { status: 'sin-red', sent: 0, kept: pending.length }; }
}
