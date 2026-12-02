/** Handshake helpers for the shared remote browser. Pure, so they are unit tested without a DOM. */

/** What the office server sends back for `browser:open` (see server/remote-browser.mjs). */
export type BrowserServerMessage =
  | { type: 'browser:session'; token: string; expiresAt: number; subprotocol: string; wsPath: string; assetPath: string }
  | { type: 'browser:error'; code: 'disabled' | 'busy' | 'full' | 'misconfigured' | 'unavailable' };

export type ViewerInit = { type: 'kelo-rb:init'; socketUrl: string; protocols: string[]; assetBase: string };

/** `origin` is the office server origin (http(s)); paths are the server's fixed `/rb/...` mount. */
export function buildViewerInit(session: Extract<BrowserServerMessage, { type: 'browser:session' }>, origin: string): ViewerInit | null {
  let base: URL;
  try { base = new URL(origin); } catch { return null; }
  if (base.protocol !== 'https:' && base.protocol !== 'http:') return null;
  if (!/^\/[A-Za-z0-9/_-]*$/.test(session.wsPath) || !/^\/[A-Za-z0-9/_-]*$/.test(session.assetPath) || session.assetPath.endsWith('/')) return null;
  if (!/^[A-Za-z0-9._-]{1,64}$/.test(session.subprotocol) || !/^[A-Za-z0-9._-]{16,2048}$/.test(session.token)) return null;
  const ws = new URL(session.wsPath, base);
  ws.protocol = base.protocol === 'https:' ? 'wss:' : 'ws:';
  return { type: 'kelo-rb:init', socketUrl: ws.href, protocols: [session.subprotocol, `kelo-rb.token.${session.token}`], assetBase: `${base.origin}${session.assetPath}` };
}

export const BROWSER_ERROR_TEXT: Record<string, string> = {
  disabled: 'El navegador compartido no está activado en este servidor.',
  busy: 'Demasiados intentos seguidos. Espera unos segundos y vuelve a probar.',
  full: 'El navegador compartido está lleno. Inténtalo en unos minutos.',
  misconfigured: 'El servidor de la oficina no puede autenticarse con el navegador compartido.',
  unavailable: 'El navegador compartido no responde ahora mismo.',
};
