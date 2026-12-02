/** Client side of the KELO Web Proxy: Service Worker registration, session hand-off, proxy URL helpers.
    The encoding below must stay identical to public/kelo-proxy-core.js (a unit test checks parity). */
export const SW_FILE = 'kelo-proxy-sw.js';
export const SCOPE_DIR = '~kp/';
export type ProxyConfig =
  | { mode: 'demo' }
  | { mode: 'forward'; forwardUrl: string; token: string; expiresAt: number };

export type WebProxyServerMessage =
  | { type: 'webproxy:session'; token: string; expiresAt: number; forwardPath: string }
  | { type: 'webproxy:error'; code: 'disabled' | 'busy' | 'quota' | 'misconfigured' | 'unavailable' };

export const WEBPROXY_ERROR_TEXT: Record<string, string> = {
  busy: 'Demasiadas sesiones pedidas seguidas. Espera un momento y reintenta.',
  quota: 'Se agotó la cuota diaria de datos del navegador. Prueba mañana.',
  misconfigured: 'El reenvío del servidor está mal configurado.',
  unavailable: 'El reenvío no está disponible ahora.',
};

export function b64urlEncode(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
export function b64urlDecode(text: string): string | null {
  if (!/^[A-Za-z0-9_-]+$/.test(text)) return null;
  try {
    const bin = atob(text.replace(/-/g, '+').replace(/_/g, '/'));
    return new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(bin, c => c.charCodeAt(0)));
  } catch { return null; }
}
export const swSupported = () => typeof navigator !== 'undefined' && 'serviceWorker' in navigator && (typeof isSecureContext === 'boolean' ? isSecureContext : false);

/** <office base>/~kp/ and the SW script next to it. Both resolve under the office page's own directory. */
export function proxyLocations(base: string) {
  const scope = new URL(SCOPE_DIR, base).href;
  return { scope, prefix: `${scope}u/`, script: new URL(SW_FILE, base).href };
}
export function frameUrl(prefix: string, target: string): string {
  const url = new URL(target); const hash = url.hash; url.hash = '';
  return prefix + b64urlEncode(url.href) + hash;
}
/** The real URL behind an iframe URL; null when it is not a proxy URL. */
export function targetOf(prefix: string, href: string): string | null {
  if (!href.startsWith(prefix)) return null;
  const rest = href.slice(prefix.length);
  const cut = rest.search(/[?#]/);
  const decoded = b64urlDecode(cut === -1 ? rest : rest.slice(0, cut));
  if (!decoded) return null;
  try {
    const url = new URL(decoded);
    if (cut !== -1 && rest[cut] === '?') { const query = rest.slice(cut).split('#')[0]; if (query !== '?') url.search = query; }
    return url.href;
  } catch { return null; }
}

/** Registers the worker with a scope limited to <office>/~kp/ and resolves once it is active. */
export async function registerProxy(base: string, timeoutMs = 10000): Promise<{ registration: ServiceWorkerRegistration; scope: string; prefix: string }> {
  const { scope, prefix, script } = proxyLocations(base);
  const registration = await navigator.serviceWorker.register(script, { scope, updateViaCache: 'none' });
  const worker = registration.active ?? registration.waiting ?? registration.installing;
  if (!worker) throw new Error('no_worker');
  if (worker.state !== 'activated') {
    await new Promise<void>((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('sw_timeout')), timeoutMs);
      const check = () => { if (worker.state === 'activated') { clearTimeout(timer); worker.removeEventListener('statechange', check); resolve(); } else if (worker.state === 'redundant') { clearTimeout(timer); reject(new Error('sw_redundant')); } };
      worker.addEventListener('statechange', check); check();
    });
  }
  return { registration, scope, prefix };
}

/** Sends the session to the worker and waits for its acknowledgement. */
export function sendConfig(registration: ServiceWorkerRegistration, config: ProxyConfig, timeoutMs = 3000): Promise<boolean> {
  const worker = registration.active;
  if (!worker) return Promise.resolve(false);
  return new Promise(resolve => {
    const channel = new MessageChannel();
    const timer = setTimeout(() => resolve(false), timeoutMs);
    channel.port1.onmessage = event => { clearTimeout(timer); resolve(!!(event.data as { ok?: boolean })?.ok); };
    worker.postMessage({ type: 'kelo-proxy:config', config }, [channel.port2]);
  });
}

/** Builds the worker config from the office server's `webproxy:session` answer. */
export function buildForwardConfig(message: Extract<WebProxyServerMessage, { type: 'webproxy:session' }>, serverOrigin: string): ProxyConfig | null {
  try {
    if (typeof message.token !== 'string' || !/^kwp1\.\d+\.[\w-]+\.[\w-]+$/.test(message.token) || !Number.isFinite(message.expiresAt)) return null;
    if (message.forwardPath !== '/api/web-proxy/f') return null;
    const origin = new URL(serverOrigin);
    if (origin.protocol !== 'http:' && origin.protocol !== 'https:') return null;
    return { mode: 'forward', forwardUrl: new URL(message.forwardPath, origin).href, token: message.token, expiresAt: message.expiresAt };
  } catch { return null; }
}
