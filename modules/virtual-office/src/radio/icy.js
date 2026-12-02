// "Now playing" for Icecast/Shoutcast streams, client side only (no proxy).
// What a browser can really do:
//  1. In-band ICY: fetch the stream with `Icy-MetaData: 1`; the server interleaves a metadata block every `icy-metaint` bytes.
//     It works only if the server answers the CORS preflight AND exposes `icy-metaint` (Access-Control-Expose-Headers). Few do.
//     <audio> itself never exposes ICY metadata.
//  2. Icecast `status-json.xsl` on the same origin: works only when that server sends CORS headers. Best effort.
//  3. Otherwise: the station name (and MediaSession) is all that is known.
const latin1 = new TextDecoder('latin1');
const utf8 = new TextDecoder('utf-8', { fatal: true });

export function decodeIcy(bytes) {
  try { return utf8.decode(bytes); } catch { return latin1.decode(bytes); }
}

/** Parses `StreamTitle='Artist - Song';StreamUrl='http://...';` Quotes inside titles are tolerated. */
export function parseIcyMetadata(text) {
  const out = { title: '', url: '' };
  if (typeof text !== 'string') return out;
  const body = text.replace(/\0+$/g, '');
  const title = /StreamTitle='([\s\S]*?)';?\s*(?=[A-Za-z]+='|$)/.exec(body);
  const url = /StreamUrl='([\s\S]*?)';?\s*(?=[A-Za-z]+='|$)/.exec(body);
  if (title) out.title = title[1].trim();
  if (url) out.url = url[1].trim();
  return out;
}

/** "Artist - Song" -> {artist, song}. Falls back to the whole text as the song. */
export function splitTitle(title) {
  const text = (title || '').trim();
  const at = text.indexOf(' - ');
  if (at > 0 && at < text.length - 3) return { artist: text.slice(0, at).trim(), song: text.slice(at + 3).trim() };
  return { artist: '', song: text };
}

const IMAGE_URL = /^https:\/\/[^\s]+\.(?:jpe?g|png|webp|gif)(?:\?[^\s]*)?$/i;
export const artworkFrom = (url) => (IMAGE_URL.test(url || '') ? url : '');

/** Incremental parser: feed it stream chunks of any size; it calls onMetadata(text) for every non-empty block. */
export function createIcyParser(metaint, onMetadata) {
  if (!Number.isInteger(metaint) || metaint <= 0 || metaint > 1 << 20) throw new RangeError('invalid icy-metaint');
  let audioLeft = metaint; // audio bytes until the next length byte
  let metaLeft = -1; // -1: not inside a metadata block
  let meta = [];
  return {
    push(chunk) {
      let i = 0;
      while (i < chunk.length) {
        if (metaLeft < 0) {
          const take = Math.min(audioLeft, chunk.length - i);
          i += take; audioLeft -= take;
          if (audioLeft === 0) { // the next byte is the length byte
            if (i >= chunk.length) { metaLeft = -2; break; }
            metaLeft = chunk[i++] * 16; meta = [];
            if (metaLeft === 0) { metaLeft = -1; audioLeft = metaint; }
          }
        } else if (metaLeft === -2) {
          metaLeft = chunk[i++] * 16; meta = [];
          if (metaLeft === 0) { metaLeft = -1; audioLeft = metaint; }
        } else {
          const take = Math.min(metaLeft, chunk.length - i);
          for (let k = 0; k < take; k++) meta.push(chunk[i + k]);
          i += take; metaLeft -= take;
          if (metaLeft === 0) {
            metaLeft = -1; audioLeft = metaint;
            const text = decodeIcy(Uint8Array.from(meta));
            if (text.replace(/\0/g, '').trim()) onMetadata(text);
            meta = [];
          }
        }
      }
    },
  };
}

/** Why ICY could not be read, so the UI can explain honestly. */
export class IcyUnavailable extends Error {
  constructor(reason, detail = '') { super(reason + (detail ? ': ' + detail : '')); this.reason = reason; }
}

/** Opens the stream once with Icy-MetaData: 1, waits for the first metadata block and closes the connection (≈ one metaint of audio is downloaded). */
export async function readIcyOnce(url, { fetch: doFetch = globalThis.fetch, signal, timeoutMs = 12000, maxAudioBytes = 256 * 1024 } = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const onAbort = () => controller.abort();
  signal?.addEventListener('abort', onAbort, { once: true });
  try {
    let response;
    try { response = await doFetch(url, { signal: controller.signal, headers: { 'Icy-MetaData': '1' }, cache: 'no-store' }); }
    catch (error) { if (controller.signal.aborted) throw error; throw new IcyUnavailable('cors-or-network', error?.message); }
    if (!response.ok) throw new IcyUnavailable('http-' + response.status);
    const metaint = Number(response.headers.get('icy-metaint'));
    if (!metaint) throw new IcyUnavailable('no-icy-metaint', 'the server does not expose icy-metaint to the page');
    if (metaint > maxAudioBytes) throw new IcyUnavailable('metaint-too-large');
    const reader = response.body?.getReader();
    if (!reader) throw new IcyUnavailable('no-stream-body');
    let found = null, received = 0;
    const parser = createIcyParser(metaint, (text) => { found = parseIcyMetadata(text); });
    while (!found && received <= metaint * 3 + 8192) {
      const { value, done } = await reader.read();
      if (done) break;
      received += value.length;
      parser.push(value);
    }
    controller.abort();
    if (!found) throw new IcyUnavailable('no-metadata-block');
    return { ...found, metaint, source: 'icy' };
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', onAbort);
  }
}

/** Candidate Icecast status URLs for a stream URL (same origin). */
export function statusJsonUrl(streamUrl) {
  try { return new URL('/status-json.xsl', streamUrl).href; } catch { return ''; }
}

/** Picks the mount matching the stream path out of Icecast's status-json.xsl (source may be an object or an array). */
export function parseIcecastStatus(json, streamUrl) {
  const source = json?.icestats?.source;
  const list = Array.isArray(source) ? source : source ? [source] : [];
  if (!list.length) return null;
  let path = '';
  try { path = new URL(streamUrl).pathname; } catch { /* keep empty */ }
  const match = list.find((s) => { try { return new URL(s.listenurl).pathname === path; } catch { return false; } }) ?? (list.length === 1 ? list[0] : null);
  if (!match) return null;
  const title = typeof match.title === 'string' ? match.title.trim() : '';
  const artist = typeof match.artist === 'string' ? match.artist.trim() : '';
  const full = title && artist && !title.startsWith(artist) ? artist + ' - ' + title : title;
  return full ? { title: full, url: '', source: 'icecast' } : null;
}

export async function readIcecastStatus(streamUrl, { fetch: doFetch = globalThis.fetch, signal, timeoutMs = 6000 } = {}) {
  const url = statusJsonUrl(streamUrl);
  if (!url) throw new IcyUnavailable('bad-url');
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const onAbort = () => controller.abort();
  signal?.addEventListener('abort', onAbort, { once: true });
  try {
    let response;
    try { response = await doFetch(url, { signal: controller.signal, cache: 'no-store' }); }
    catch (error) { if (controller.signal.aborted) throw error; throw new IcyUnavailable('cors-or-network', error?.message); }
    if (!response.ok) throw new IcyUnavailable('http-' + response.status);
    const parsed = parseIcecastStatus(await response.json(), streamUrl);
    if (!parsed) throw new IcyUnavailable('no-title');
    return parsed;
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', onAbort);
  }
}

/** Tries ICY, then Icecast status. Resolves {title,url,source} or {title:'',reason}. Never rejects except on abort. */
export async function readNowPlaying(streamUrl, options = {}) {
  let reason = '';
  try { return await readIcyOnce(streamUrl, options); } catch (error) { if (options.signal?.aborted) throw error; reason = error?.reason || error?.message || 'icy'; }
  try { return await readIcecastStatus(streamUrl, options); } catch (error) { if (options.signal?.aborted) throw error; reason += ' / ' + (error?.reason || error?.message || 'status'); }
  return { title: '', url: '', source: 'none', reason };
}
