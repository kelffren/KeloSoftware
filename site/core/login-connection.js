// Real connection facts for the Dark Connect login — nothing here is decorative or invented.
//  • readAuthSettings(): GET {base}/auth/v1/settings with the publishable key. HTTP 200 → 'online' (Supabase Auth
//    answered), network error / non-2xx / timeout → 'offline'. The same response lists which OAuth providers are on.
//  • socialToShow(): Apple / Google / Microsoft (Supabase id 'azure') only when Supabase reports them enabled AND the
//    app can finish an OAuth return. app.js does not parse OAuth redirects yet (it would also have to run the same
//    seller/admin `authorized()` check as the password login), so OAUTH_RETURN_READY is false and the buttons stay
//    hidden even if a provider gets enabled. Flip it only together with that return handler.
import { base, pub } from './seller-config.js';

export const SOCIAL_PROVIDERS = Object.freeze(['apple', 'google', 'azure']);
export const OAUTH_RETURN_READY = false;

/** Labels for the connection pill, keyed by state. */
export const CONNECTION_TEXT = Object.freeze({ checking: 'Comprobando…', online: 'Acceso privado', offline: 'Sin conexión' });

export async function readAuthSettings({ fetchImpl = globalThis.fetch, timeoutMs = 6000 } = {}) {
  const ctrl = typeof AbortController === 'function' ? new AbortController() : null;
  const timer = ctrl ? setTimeout(() => ctrl.abort(), timeoutMs) : 0;
  try {
    const r = await fetchImpl(base + '/auth/v1/settings', { headers: { apikey: pub }, cache: 'no-store', signal: ctrl?.signal });
    if (!r.ok) return { state: 'offline', external: {} };
    let body = {};
    try { body = await r.json(); } catch {}
    const external = body && typeof body.external === 'object' && !Array.isArray(body.external) ? body.external : {};
    return { state: 'online', external };
  } catch {
    return { state: 'offline', external: {} };
  } finally { clearTimeout(timer); }
}

/** Provider ids to render. Pure. */
export function socialToShow(external, ready = OAUTH_RETURN_READY) {
  if (!ready) return [];
  return SOCIAL_PROVIDERS.filter(id => external?.[id] === true);
}

/** Supabase OAuth start URL for a provider (used only when socialToShow returns it). */
export const oauthUrl = (provider, redirectTo) => base + '/auth/v1/authorize?provider=' + encodeURIComponent(provider) + '&redirect_to=' + encodeURIComponent(redirectTo);
