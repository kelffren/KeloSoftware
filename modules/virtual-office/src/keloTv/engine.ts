import { TV_CHANNELS, channelById, type TvChannel } from "./catalog";
import { clampSeek, readProgress, safeHttps, writeProgress } from "../keloEntertainment/media.js";
import { createPicturePause } from "./picturePause.js";

export type TvMode = "expanded" | "wall" | "float" | "cinema";
export type MediaKind = "video" | "audio" | "embed" | "game";
export type TvSnapshot = {
  televisionId: string | null;
  channelId: string;
  title: string;
  mediaKind: MediaKind;
  embedUrl: string | null;
  mode: TvMode;
  muted: boolean;
  volume: number;
  playing: boolean;
  currentTime: number;
  duration: number;
  error: string;
};

const LAST_KEY = "kelo-tv-channel";
const listeners = new Set<() => void>();
let snapshot: TvSnapshot = {
  televisionId: null,
  channelId: readLast(),
  title: TV_CHANNELS[0].name,
  mediaKind: "video",
  embedUrl: null,
  mode: "expanded",
  muted: false,
  volume: 1,
  playing: false,
  currentTime: 0,
  duration: 0,
  error: "",
};
let video: HTMLVideoElement | null = null;
const picturePause = createPicturePause();
let generation = 0;
let lastTick = 0;

function readLast() {
  try {
    const stored = localStorage.getItem(LAST_KEY);
    if (stored && channelById(stored)) return stored;
  } catch { /* private mode */ }
  return TV_CHANNELS[0].id;
}

function publish(patch: Partial<TvSnapshot>) {
  snapshot = { ...snapshot, ...patch };
  listeners.forEach(listener => listener());
}

export function subscribeTv(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
export function getTvSnapshot() {
  return snapshot;
}

export function ensureVideo() {
  if (video) return video;
  const node = document.createElement("video");
  node.playsInline = true;
  node.setAttribute("playsinline", "true");
  node.autoplay = true;
  node.preload = "auto";
  node.dataset.keloVideo = "1";
  node.style.objectFit = "cover";
  node.style.background = "#000";
  node.style.pointerEvents = "none";
  node.addEventListener("play", () => { picturePause.guard(node); });
  node.addEventListener("playing", () => { if (picturePause.guard(node)) return; publish({ playing: true, error: "" }); });
  node.addEventListener("pause", () => publish({ playing: false }));
  node.addEventListener("timeupdate", () => {
    if (!snapshot.televisionId) return;
    const now = Date.now();
    if (now - lastTick < 900) return;
    lastTick = now;
    const duration = Number.isFinite(node.duration) ? node.duration : 0;
    publish({ currentTime: node.currentTime, duration });
    if (snapshot.channelId.startsWith("archive:") && node.currentTime > 8) writeProgress(snapshot.channelId, node.currentTime, duration);
  });
  node.addEventListener("waiting", () => publish({ playing: snapshot.playing }));
  node.addEventListener("error", () => publish({ playing: false, error: "La señal no respondió. Prueba otro canal." }));
  video = node;
  return node;
}

function start(channel: TvChannel, gesture: boolean) {
  startUrl(channel.url, channel.id, channel.name, "video", gesture);
}

function startUrl(url: string, id: string, title: string, kind: "video" | "audio", gesture: boolean) {
  const safe = safeHttps(url);
  if (!safe) {
    publish({ playing: false, error: "Ese enlace no es una señal https autorizada." });
    return;
  }
  const node = ensureVideo();
  const ticket = ++generation;
  picturePause.wantResume();
  node.src = safe;
  node.volume = snapshot.volume;
  node.muted = snapshot.muted || !gesture;
  const resumeAt = id.startsWith("archive:") ? readProgress(id) : 0;
  const onReady = () => {
    if (ticket !== generation) return;
    if (resumeAt > 8 && Number.isFinite(node.duration) && resumeAt < node.duration - 12) node.currentTime = resumeAt;
  };
  node.addEventListener("loadedmetadata", onReady, { once: true });
  const finish = (muted: boolean) => {
    if (ticket !== generation) return;
    publish({ channelId: id, title, mediaKind: kind, embedUrl: null, muted, playing: !node.paused, currentTime: node.currentTime || 0, duration: Number.isFinite(node.duration) ? node.duration : 0, error: "" });
    try { localStorage.setItem(LAST_KEY, channelIdFor(id)); } catch { /* ignore */ }
  };
  node.play().then(() => finish(node.muted)).catch(() => {
    // A pause for the YouTube tab rejects the pending play(); do not start it again behind the YouTube player.
    if (picturePause.suspended || ticket !== generation) return;
    node.muted = true;
    node.play().then(() => finish(true)).catch(() => {
      if (ticket === generation) publish({ playing: false, error: "Toca el canal otra vez para iniciar la señal." });
    });
  });
}

function channelIdFor(id: string) {
  return id.startsWith("live:") ? id.slice(5) : id;
}

function stopPicture() {
  generation += 1;
  if (video) {
    video.pause();
    video.removeAttribute("src");
    video.load();
  }
}

export function playMedia(input: { id: string; title: string; url?: string; kind: MediaKind }) {
  if (!snapshot.televisionId) return;
  if (input.kind === "embed") {
    const url = input.url ? safeHttps(input.url) : null;
    if (!url || !url.startsWith("https://www.youtube-nocookie.com/embed/")) {
      publish({ playing: false, error: "Solo se acepta el reproductor oficial de YouTube." });
      return;
    }
    stopPicture();
    publish({ channelId: input.id, title: input.title, mediaKind: "embed", embedUrl: url, playing: true, error: "" });
    return;
  }
  if (input.kind === "game") {
    stopPicture();
    publish({ channelId: input.id, title: input.title, mediaKind: "game", embedUrl: null, playing: true, error: "" });
    return;
  }
  publish({ channelId: input.id, title: input.title, error: "" });
  startUrl(input.url || "", input.id, input.title, input.kind, true);
}

/** Call from the click or tap that opens the television, so the browser allows playback. */
export function openTelevision(televisionId: string) {
  const channel = channelById(snapshot.channelId) ?? TV_CHANNELS[0];
  publish({ televisionId, channelId: channel.id, title: channel.name, mediaKind: "video", embedUrl: null, mode: "expanded", error: "" });
  start(channel, true);
}

export function playChannel(channelId: string) {
  const channel = channelById(channelId);
  if (!channel || !snapshot.televisionId) return;
  publish({ channelId, title: channel.name, error: "" });
  start(channel, true);
}

export function toggleTvPlayback() {
  const node = video;
  if (!node || snapshot.mediaKind === "embed" || snapshot.mediaKind === "game") return;
  if (node.paused) node.play().catch(() => { node.muted = true; void node.play().catch(() => undefined); });
  else node.pause();
}

export function seekTv(delta: number) {
  const node = video;
  if (!node) return;
  const next = clampSeek(node.currentTime, node.duration, delta);
  if (next == null) return;
  node.currentTime = next;
  publish({ currentTime: next, duration: node.duration });
}

export function setTvMode(mode: TvMode) {
  if (snapshot.televisionId) publish({ mode });
}

export function setTvMuted(muted: boolean) {
  if (video) video.muted = muted;
  publish({ muted });
}

export function setTvVolume(volume: number) {
  const next = Math.max(0, Math.min(1, volume));
  if (video) { video.volume = next; video.muted = next === 0; }
  publish({ volume: next, muted: next === 0 });
}

/** The YouTube tab is on screen: pause and silence the IPTV picture (keeping the node), and keep it paused. Resumes on false if it was playing. */
export function setPictureSuspended(on: boolean) {
  if (on) picturePause.suspend(video);
  else picturePause.release(video);
}

export function closeTelevision() {
  generation += 1;
  picturePause.reset();
  if (video) {
    video.pause();
    video.removeAttribute("src");
    video.load();
    video.remove();
    video = null;
  }
  publish({ televisionId: null, title: "", mediaKind: "video", embedUrl: null, playing: false, error: "", mode: "expanded" });
}

export function placeVideo(parent: HTMLElement | null, fixed?: { left: number; top: number; width: number; height: number } | null) {
  const node = video;
  if (!node) return;
  if (fixed && fixed.width > 4 && fixed.height > 4) {
    node.style.position = "fixed";
    node.style.left = `${fixed.left}px`;
    node.style.top = `${fixed.top}px`;
    node.style.width = `${fixed.width}px`;
    node.style.height = `${fixed.height}px`;
    node.style.zIndex = "24";
    node.style.display = "block";
    if (node.parentElement !== document.body) document.body.appendChild(node);
    return;
  }
  if (!parent) return;
  node.style.position = "absolute";
  node.style.left = "0";
  node.style.top = "0";
  node.style.width = "100%";
  node.style.height = "100%";
  node.style.zIndex = "1";
  node.style.display = "block";
  if (node.parentElement !== parent) parent.appendChild(node);
}
