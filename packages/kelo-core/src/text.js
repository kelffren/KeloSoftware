// Text normalization for search: lowercase, no accents, split on non-alphanumerics, drop stopwords (es/en).
const STOP = new Set('a al and are as at by con de del el en es for from in is la las los o of on or para por que the to un una y with'.split(' '));

export function normalizeText(text) {
  return String(text ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

/** Light stemming so "radios"/"radio", "videos"/"video" meet. */
function stem(token) {
  if (token.length > 4 && token.endsWith('es') && !token.endsWith('ses')) return token.slice(0, -2);
  if (token.length > 3 && token.endsWith('s') && !token.endsWith('ss')) return token.slice(0, -1);
  return token;
}

/** Unique search tokens of a text. */
export function tokenize(text, max = 64) {
  const out = new Set();
  for (const raw of normalizeText(text).split(/[^a-z0-9]+/)) {
    if (raw.length < 2 || STOP.has(raw)) continue;
    out.add(stem(raw));
    if (out.size >= max) break;
  }
  return [...out];
}
