/** Pure rules for KELO Entertainment. No media is proxied. */

export const PUBLIC_FILMS = Object.freeze([
  { identifier: "lost_world", title: "The Lost World", year: "1925" },
  { identifier: "iron_mask", title: "The Iron Mask", year: "1929" },
  { identifier: "markofzorro-1920", title: "The Mark of Zorro", year: "1920" },
  { identifier: "The_General_Buster_Keaton", title: "The General", year: "1926" },
]);

export const NOT_CONNECTED = Object.freeze([
  { name: "Spotify", reason: "El catálogo pide sesión o una clave de desarrollador." },
  { name: "Twitch", reason: "La búsqueda pide una aplicación registrada. Sin clave no hay catálogo autorizado." },
  { name: "Vimeo", reason: "La API de catálogo no es gratuita sin una aplicación." },
  { name: "Dailymotion", reason: "La búsqueda integrada pide una clave de API." },
  { name: "SoundCloud", reason: "El catálogo pide una aplicación." },
  { name: "Mixcloud", reason: "La búsqueda pide una aplicación." },
  { name: "PeerTube", reason: "No hay un catálogo único verificado. Cada instancia pone sus reglas." },
  { name: "NASA TV", reason: "La señal pública anterior ya no entrega vídeo reproducible." },
]);

const ID = /^[A-Za-z0-9._-]{1,120}$/;
const MP4 = /^[A-Za-z0-9._-]{1,180}\.mp4$/i;
const YT = /^[A-Za-z0-9_-]{11}$/;

export function safeHttps(raw) {
  const text = String(raw ?? "").trim();
  if (!text || text.length > 2000 || /[\u0000-\u001f\s]/.test(text)) return null;
  let url;
  try { url = new URL(text); } catch { return null; }
  if (url.protocol !== "https:" || url.username || url.password) return null;
  return url.toString();
}

export function youtubeId(raw) {
  const text = String(raw ?? "").trim();
  if (YT.test(text)) return text;
  let url;
  try { url = new URL(text); } catch { return null; }
  const host = url.hostname.replace(/^www\./, "").toLowerCase();
  if (host === "youtu.be") {
    const id = url.pathname.split("/").filter(Boolean)[0] ?? "";
    return YT.test(id) ? id : null;
  }
  if (host === "youtube.com" || host === "m.youtube.com" || host === "youtube-nocookie.com" || host === "music.youtube.com") {
    if (url.pathname === "/watch") {
      const id = url.searchParams.get("v") ?? "";
      return YT.test(id) ? id : null;
    }
    const parts = url.pathname.split("/").filter(Boolean);
    if ((parts[0] === "embed" || parts[0] === "shorts" || parts[0] === "live") && YT.test(parts[1] ?? "")) return parts[1];
  }
  return null;
}

export function youtubeEmbed(id) {
  if (!YT.test(id)) return null;
  return `https://www.youtube-nocookie.com/embed/${id}?rel=0&modestbranding=1`;
}

export function archivePlayable(files) {
  const options = [];
  for (const file of files || []) {
    const name = String(file?.name ?? "");
    if (!MP4.test(name)) continue;
    const size = Number(file.size ?? 0);
    if (!Number.isFinite(size) || size < 100_000) continue;
    const format = String(file.format ?? "");
    options.push({ name, size, rank: /512kb/i.test(name) ? 0 : /h\.?264/i.test(format + name) ? 1 : 2 });
  }
  options.sort((a, b) => a.rank - b.rank || a.size - b.size);
  return options[0] ?? null;
}

export function archiveDownload(identifier, name) {
  if (!ID.test(identifier) || !MP4.test(name)) return null;
  return `https://archive.org/download/${identifier}/${name}`;
}

export function archivePoster(identifier) {
  return ID.test(identifier) ? `https://archive.org/services/img/${identifier}` : "";
}

export function archiveSearchUrl(query) {
  const clean = String(query ?? "").replace(/["\\]/g, " ").replace(/\s+/g, " ").trim().slice(0, 80);
  const q = clean
    ? `title:("${clean}") AND mediatype:(movies) AND format:(h.264) AND year:[1915 TO 1930]`
    : "collection:(feature_films) AND mediatype:(movies) AND format:(h.264) AND year:[1915 TO 1930]";
  return `https://archive.org/advancedsearch.php?q=${encodeURIComponent(q)}&fl%5B%5D=identifier&fl%5B%5D=title&fl%5B%5D=year&sort%5B%5D=downloads+desc&rows=12&page=1&output=json`;
}

export function radioSearchUrl(query, countrycode = "") {
  const params = new URLSearchParams({ hidebroken: "true", order: "votes", reverse: "true", limit: "30" });
  const clean = String(query ?? "").replace(/[\u0000-\u001f]/g, "").trim().slice(0, 60);
  const country = /^[A-Za-z]{2}$/.test(countrycode) ? countrycode.toUpperCase() : "";
  if (clean) params.set("name", clean);
  else if (country) params.set("countrycode", country);
  return `https://de1.api.radio-browser.info/json/stations/search?${params.toString()}`;
}

export function radioStations(rows) {
  const out = [];
  const seen = new Set();
  for (const row of rows || []) {
    const url = safeHttps(row?.url_resolved || row?.url);
    const name = String(row?.name ?? "").replace(/[\u0000-\u001f<>]/g, "").trim().slice(0, 80);
    const id = String(row?.stationuuid ?? "");
    if (!url || !name || seen.has(url)) continue;
    seen.add(url);
    out.push({ id: id || url, name, country: String(row?.country ?? "").slice(0, 40), url, codec: String(row?.codec ?? "").slice(0, 16) });
    if (out.length >= 18) break;
  }
  return out;
}

const LIST_KEY = "kelo-entertainment-list";
const LAST_KEY = "kelo-entertainment-last";
const PROG_KEY = "kelo-entertainment-progress";

function storage() {
  try { return globalThis.localStorage ?? null; } catch { return null; }
}

export function readList() {
  try {
    const parsed = JSON.parse(storage()?.getItem(LIST_KEY) || "[]");
    return Array.isArray(parsed) ? parsed.filter(item => item && typeof item.id === "string" && typeof item.title === "string").slice(0, 40) : [];
  } catch { return []; }
}

export function toggleSaved(item) {
  const store = storage();
  if (!store || !item?.id) return readList();
  const list = readList();
  const next = list.some(entry => entry.id === item.id) ? list.filter(entry => entry.id !== item.id) : [{ id: item.id, title: item.title, provider: item.provider, kind: item.kind }, ...list].slice(0, 40);
  store.setItem(LIST_KEY, JSON.stringify(next));
  return next;
}

export function rememberPlay(item) {
  const store = storage();
  if (!store || !item?.id) return;
  store.setItem(LAST_KEY, JSON.stringify({ id: item.id, title: item.title, provider: item.provider, kind: item.kind }));
}

export function readLastPlay() {
  try {
    const parsed = JSON.parse(storage()?.getItem(LAST_KEY) || "null");
    return parsed && typeof parsed.id === "string" ? parsed : null;
  } catch { return null; }
}

export function clampSeek(current, duration, delta) {
  const time = Number(current);
  const length = Number(duration);
  const step = Number(delta);
  if (!Number.isFinite(time) || !Number.isFinite(length) || !Number.isFinite(step) || length <= 0 || length === Infinity) return null;
  return Math.max(0, Math.min(length - 0.25, time + step));
}

export function progressRatio(current, duration) {
  const time = Number(current);
  const length = Number(duration);
  if (!Number.isFinite(time) || !Number.isFinite(length) || length <= 0) return 0;
  return Math.max(0, Math.min(1, time / length));
}

export function readProgress(id) {
  const row = progressRow(id);
  return row ? row.t : 0;
}

export function readProgressRatio(id) {
  const row = progressRow(id);
  return row ? progressRatio(row.t, row.d) : 0;
}

function progressRow(id) {
  try {
    const parsed = JSON.parse(storage()?.getItem(PROG_KEY) || "{}");
    const row = parsed?.[id];
    const time = Number(row?.t);
    const duration = Number(row?.d);
    if (!Number.isFinite(time) || time <= 0) return null;
    return { t: time, d: duration };
  } catch { return null; }
}

export function writeProgress(id, seconds, duration) {
  const store = storage();
  const time = Number(seconds);
  const length = Number(duration);
  if (!store || !id || !Number.isFinite(time) || time < 0) return;
  let parsed = {};
  try { parsed = JSON.parse(store.getItem(PROG_KEY) || "{}") || {}; } catch { parsed = {}; }
  parsed[id] = { t: Math.round(time), d: Number.isFinite(length) ? Math.round(length) : 0 };
  store.setItem(PROG_KEY, JSON.stringify(Object.fromEntries(Object.entries(parsed).slice(-30))));
}
