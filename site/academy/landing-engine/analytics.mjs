// KELO Landing Engine · analytics + A/B. One place for every event (spec §23). Events go to window.dataLayer (ready for
// GTM/Meta Pixel when they are configured WITH consent; none is loaded today) and to a short sessionStorage log that the
// tests read. Never send passwords, card data or personal data. A purchase event is never fired from a click.
const LOG = 'kelo.landing.events', UTM = 'kelo.landing.utm';
export const UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'];
const ss = () => { try { return globalThis.sessionStorage; } catch { return null; } };

export function track(name, data = {}) {
  const clean = {}; for (const [k, v] of Object.entries(data)) if (['string', 'number', 'boolean'].includes(typeof v)) clean[k] = typeof v === 'string' ? v.slice(0, 120) : v;
  const ev = { event: name, ...clean, variant: currentVariant, t: Date.now() };
  (globalThis.dataLayer ||= []).push(ev);
  try { const s = ss(); const log = JSON.parse(s?.getItem(LOG) || '[]'); log.push(ev); s?.setItem(LOG, JSON.stringify(log.slice(-200))); } catch {}
  globalThis.dispatchEvent?.(new CustomEvent('kelo:analytics', { detail: ev }));
  return ev;
}
/** Keeps the allowed campaign parameters for the whole visit (first landing wins). */
export function keepUtm(search = globalThis.location?.search || '') {
  const p = new URLSearchParams(search), found = {};
  for (const k of UTM_KEYS) { const v = p.get(k); if (v && /^[\w.\-~ %+]{1,100}$/.test(v)) found[k] = v; }
  const s = ss();
  try { if (Object.keys(found).length) s?.setItem(UTM, JSON.stringify(found)); return JSON.parse(s?.getItem(UTM) || '{}'); } catch { return found; }
}
/** Adds the kept campaign parameters to an outgoing URL (checkout or course). */
export function withUtm(url, utm = keepUtm()) {
  try { const u = new URL(url, globalThis.location?.href); for (const [k, v] of Object.entries(utm)) if (!u.searchParams.has(k)) u.searchParams.set(k, v); return u.href; } catch { return url; }
}
let currentVariant = 'a';
/** Stable variant per session; ?variant=x forces one (for review). Only copy/layout variants: never prices. */
export function pickVariant(productId, variants = ['a'], search = globalThis.location?.search || '') {
  const forced = new URLSearchParams(search).get('variant'), key = 'kelo.landing.variant.' + productId, s = ss();
  let v = variants.includes(forced) ? forced : null;
  try { v ||= variants.includes(s?.getItem(key)) ? s.getItem(key) : null; } catch {}
  v ||= variants[Math.floor(Math.random() * variants.length)] || 'a';
  try { s?.setItem(key, v); } catch {}
  return (currentVariant = v);
}
