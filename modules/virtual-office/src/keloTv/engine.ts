import { TV_CHANNELS, channelById, type TvChannel } from "./catalog";

export type TvMode = "expanded" | "wall" | "float";
export type TvSnapshot = {
  televisionId: string | null;
  channelId: string;
  mode: TvMode;
  muted: boolean;
  volume: number;
  playing: boolean;
  error: string;
};

const LAST_KEY = "kelo-tv-channel";
const listeners = new Set<() => void>();
let snapshot: TvSnapshot = {
  televisionId: null,
  channelId: readLast(),
  mode: "expanded",
  muted: false,
  volume: 1,
  playing: false,
  error: "",
};
let video: HTMLVideoElement | null = null;
let generation = 0;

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
  node.addEventListener("playing", () => publish({ playing: true, error: "" }));
  node.addEventListener("waiting", () => publish({ playing: snapshot.playing }));
  node.addEventListener("error", () => publish({ playing: false, error: "La señal no respondió. Prueba otro canal." }));
  video = node;
  return node;
}

function start(channel: TvChannel, gesture: boolean) {
  const node = ensureVideo();
  const ticket = ++generation;
  node.src = channel.url;
  node.volume = snapshot.volume;
  node.muted = snapshot.muted || !gesture;
  const finish = (muted: boolean) => {
    if (ticket !== generation) return;
    publish({ channelId: channel.id, muted, playing: !node.paused, error: "" });
    try { localStorage.setItem(LAST_KEY, channel.id); } catch { /* ignore */ }
  };
  node.play().then(() => finish(node.muted)).catch(() => {
    node.muted = true;
    node.play().then(() => finish(true)).catch(() => {
      if (ticket === generation) publish({ playing: false, error: "Toca el canal otra vez para iniciar la señal." });
    });
  });
}

/** Call from the click or tap that opens the television, so the browser allows playback. */
export function openTelevision(televisionId: string) {
  const channel = channelById(snapshot.channelId) ?? TV_CHANNELS[0];
  publish({ televisionId, channelId: channel.id, mode: "expanded", error: "" });
  start(channel, true);
}

export function playChannel(channelId: string) {
  const channel = channelById(channelId);
  if (!channel || !snapshot.televisionId) return;
  publish({ channelId, error: "" });
  start(channel, true);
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

export function closeTelevision() {
  generation += 1;
  if (video) {
    video.pause();
    video.removeAttribute("src");
    video.load();
    video.remove();
    video = null;
  }
  publish({ televisionId: null, playing: false, error: "", mode: "expanded" });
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
