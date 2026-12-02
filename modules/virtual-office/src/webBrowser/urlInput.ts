/** Address bar parsing for the office web browser. Pure, no DOM. */
export const SEARCH_URL = 'https://html.duckduckgo.com/html/?q=';
export const DEMO_START = 'https://demo.kelo.invalid/';
export const MAX_URL_LENGTH = 2048;

export type ParsedInput =
  | { ok: true; url: string; kind: 'url' | 'search' }
  | { ok: false; reason: 'empty' | 'scheme' | 'credentials' | 'invalid' | 'too_long' };

export const INPUT_ERROR_TEXT: Record<Extract<ParsedInput, { ok: false }>['reason'], string> = {
  empty: 'Escribe una dirección o una búsqueda.',
  scheme: 'Solo se pueden abrir direcciones http:// o https://.',
  credentials: 'No se admiten usuario ni contraseña dentro de la dirección.',
  invalid: 'Esa dirección no es válida.',
  too_long: 'La dirección es demasiado larga.',
};

const BAD_SCHEME = /^(javascript|data|vbscript|blob|file|about|chrome|view-source|ftp|ws|wss|mailto|tel|sms|intent):/i;
const HAS_SCHEME = /^[a-z][a-z0-9+.-]*:\/\//i;
const HOSTLIKE = /^(localhost|\[[0-9a-f:]+\]|(\d{1,3}\.){3}\d{1,3}|([a-z0-9-]+\.)+[a-z0-9-]{2,})(:\d{1,5})?([/?#].*)?$/i;

/** A URL, a host-like text (gets https://), or free text (becomes a search). Never returns a non-http(s) URL. */
export function parseAddressInput(raw: string): ParsedInput {
  const text = String(raw ?? '').replace(/[\u0000-\u001f\u007f]/g, '').trim();
  if (!text) return { ok: false, reason: 'empty' };
  if (text.length > MAX_URL_LENGTH) return { ok: false, reason: 'too_long' };
  if (BAD_SCHEME.test(text)) return { ok: false, reason: 'scheme' };
  let candidate: string | null = null;
  if (HAS_SCHEME.test(text)) {
    if (!/^https?:\/\//i.test(text)) return { ok: false, reason: 'scheme' };
    candidate = text;
  } else if (!/\s/.test(text) && HOSTLIKE.test(text)) candidate = `https://${text}`;
  if (candidate === null) {
    const url = SEARCH_URL + encodeURIComponent(text);
    return url.length > MAX_URL_LENGTH ? { ok: false, reason: 'too_long' } : { ok: true, url, kind: 'search' };
  }
  try {
    const url = new URL(candidate);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return { ok: false, reason: 'scheme' };
    if (url.username || url.password) return { ok: false, reason: 'credentials' };
    if (!url.hostname) return { ok: false, reason: 'invalid' };
    url.hash = '';
    return { ok: true, url: url.href, kind: 'url' };
  } catch { return { ok: false, reason: 'invalid' }; }
}
