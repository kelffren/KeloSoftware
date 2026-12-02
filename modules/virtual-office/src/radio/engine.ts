// Floating radio engine: one module-level player so music survives the window being minimized, moved or re-rendered.
// Howler.js (html5: true, streaming) is the primary player; a plain <audio> element is the fallback.
// Everything runs in the browser: no audio proxy on the server.
import { Howl, Howler } from 'howler';
import { registerClick, type Station } from './radioApi.js';
import { readNowPlaying, parseIcyMetadata, splitTitle, artworkFrom } from './icy.js';

export type RadioStatus = 'idle' | 'loading' | 'live' | 'paused' | 'error';
export type NowPlayingInfo = { title: string; artist: string; song: string; artwork: string; source: 'icy' | 'icecast' | 'none' | 'pending'; reason: string };
export type RadioSnapshot = {
  station: Station | null;
  status: RadioStatus;
  error: '' | 'mixed' | 'stream' | 'autoplay';
  attempt: number;
  volume: number;
  engine: 'howler' | 'audio' | null;
  /** 'analyser' = real Web Audio spectrum (stream allows CORS); 'simulated' = decorative bars, audio is untouched. */
  visual: 'analyser' | 'simulated';
  nowPlaying: NowPlayingInfo;
};

const VOLUME_KEY = 'kelo.radio.volume';
const NOW_EMPTY: NowPlayingInfo = { title: '', artist: '', song: '', artwork: '', source: 'pending', reason: '' };
const POLL_MS = 30_000;
const RETRY_DELAYS = [0, 800, 2000];
const ENGINE_ORDER: Array<'howler' | 'audio'> = ['howler', 'audio', 'howler'];

function loadVolume() {
  try { const v = Number(localStorage.getItem(VOLUME_KEY)); if (Number.isFinite(v) && localStorage.getItem(VOLUME_KEY) !== null) return Math.min(1, Math.max(0, v)); } catch { /* storage unavailable */ }
  return 0.7;
}

let snap: RadioSnapshot = { station: null, status: 'idle', error: '', attempt: 0, volume: loadVolume(), engine: null, visual: 'simulated', nowPlaying: NOW_EMPTY };
const listeners = new Set<() => void>();
function set(patch: Partial<RadioSnapshot>) { snap = { ...snap, ...patch }; listeners.forEach((fn) => fn()); }
export const subscribeRadio = (fn: () => void) => { listeners.add(fn); return () => { listeners.delete(fn); }; };
export const getRadioSnapshot = () => snap;

type Player = { engine: 'howler' | 'audio'; node: HTMLAudioElement | null; destroy(): void; setVolume(v: number): void };
let player: Player | null = null;
let token = 0;
let retryTimer = 0;
let pollAbort: AbortController | null = null;
let pollTimer = 0;
let detach: (() => void) | null = null;
const failLog: string[] = [];

// ---- Web Audio visualizer: only for elements that loaded with crossOrigin="anonymous" (the stream sent CORS headers). ----
let ctx: AudioContext | null = null;
let analyser: AnalyserNode | null = null;
const wrapped = new WeakMap<HTMLMediaElement, MediaElementAudioSourceNode>();
export const getAnalyser = () => analyser;

function ensureContext(): AudioContext | null {
  if (ctx) return ctx;
  const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  try { ctx = new Ctor(); analyser = ctx.createAnalyser(); analyser.fftSize = 256; analyser.smoothingTimeConstant = 0.8; analyser.connect(ctx.destination); } catch { ctx = null; analyser = null; }
  return ctx;
}

/** Routes the element through the analyser. Never called for non-CORS streams (that would mute them). */
async function connectAnalyser(node: HTMLAudioElement, mine: number) {
  if (node.crossOrigin !== 'anonymous') return;
  const context = ensureContext();
  if (!context || !analyser) return;
  try { if (context.state !== 'running') await context.resume(); } catch { /* not allowed yet */ }
  // After wrapping, the sound goes through the context: if it is not running the radio would be silent, so do not wrap.
  if (mine !== token || context.state !== 'running' || wrapped.has(node)) return;
  try {
    const source = context.createMediaElementSource(node);
    wrapped.set(node, source);
    source.connect(analyser);
    set({ visual: 'analyser' });
  } catch { /* leave the element untouched */ }
}

function releaseWrapped(node: HTMLAudioElement | null) {
  const source = node && wrapped.get(node);
  if (source) { try { source.disconnect(); } catch { /* already gone */ } }
}

// ---- CORS probe: decides whether the element may carry crossOrigin="anonymous" ----
const corsCache = new Map<string, boolean>();
async function allowsCors(url: string): Promise<boolean> {
  const cached = corsCache.get(url);
  if (cached !== undefined) return cached;
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 2500);
  let ok = false;
  try { const response = await fetch(url, { mode: 'cors', signal: controller.signal, cache: 'no-store' }); ok = response.ok; controller.abort(); } catch { ok = false; }
  window.clearTimeout(timer);
  corsCache.set(url, ok);
  return ok;
}

// ---- Howler pool handling. A node that was wrapped by createMediaElementSource must never play a non-CORS stream. ----
type HowlerPool = { _html5AudioPool?: HTMLAudioElement[] };
function prepareNextNode(cors: boolean) {
  const pool = (Howler as unknown as HowlerPool)._html5AudioPool;
  if (!pool) return; // unknown Howler internals: Howler makes its own element (no crossOrigin) => simulated visual, audio safe
  // Howler pops the last element. Its pool is empty until its first unlock gesture, so seed it with our own element then.
  if (!pool.length || wrapped.has(pool[pool.length - 1])) { pool.length ? (pool[pool.length - 1] = new Audio()) : pool.push(new Audio()); }
  const next = pool[pool.length - 1];
  if (cors) next.crossOrigin = 'anonymous'; else next.removeAttribute('crossorigin');
}
function purgeWrappedFromPool() {
  const pool = (Howler as unknown as HowlerPool)._html5AudioPool;
  if (pool) for (let i = pool.length - 1; i >= 0; i--) if (wrapped.has(pool[i])) pool.splice(i, 1);
}

function codecHint(station: Station): string {
  const codec = station.codec.toLowerCase();
  if (codec.includes('aac')) return 'aac';
  if (codec.includes('ogg') || codec.includes('vorbis') || codec.includes('opus')) return 'ogg';
  return 'mp3';
}

function teardownPlayer() {
  detach?.(); detach = null;
  const old = player; player = null;
  if (old) { releaseWrapped(old.node); old.destroy(); }
  purgeWrappedFromPool();
}
function cancelTimers() {
  window.clearTimeout(retryTimer); window.clearTimeout(pollTimer);
  pollAbort?.abort(); pollAbort = null;
}

function updateMediaSession() {
  if (!('mediaSession' in navigator)) return;
  const { station, nowPlaying, status } = snap;
  if (!station || status === 'idle') { navigator.mediaSession.metadata = null; return; }
  const art = nowPlaying.artwork || station.favicon;
  try {
    navigator.mediaSession.metadata = new MediaMetadata({ title: nowPlaying.song || nowPlaying.title || station.name, artist: nowPlaying.artist || station.name, album: 'KELO Radio', artwork: art ? [{ src: art }] : [] });
    navigator.mediaSession.playbackState = status === 'live' ? 'playing' : 'paused';
  } catch { /* unsupported artwork */ }
}

function setNow(info: Partial<NowPlayingInfo>) { set({ nowPlaying: { ...snap.nowPlaying, ...info } }); updateMediaSession(); }

async function pollNowPlaying(mine: number, station: Station, first: boolean) {
  if (mine !== token) return;
  pollAbort = new AbortController();
  try {
    const result = await readNowPlaying(station.url, { signal: pollAbort.signal });
    if (mine !== token) return;
    if (result.source === 'none') { setNow({ source: 'none', reason: result.reason ?? '' }); return; } // browser cannot read it: do not hammer the server
    const { artist, song } = splitTitle(result.title);
    setNow({ title: result.title, artist, song, artwork: artworkFrom(result.url), source: result.source, reason: '' });
  } catch { if (mine !== token) return; }
  pollTimer = window.setTimeout(() => void pollNowPlaying(mine, station, false), POLL_MS);
  void first;
}

function fail(mine: number, kind: 'mixed' | 'stream' | 'autoplay', station: Station) {
  if (mine !== token) return;
  teardownPlayer();
  if (kind === 'autoplay') { set({ status: 'error', error: 'autoplay' }); return; }
  const next = snap.attempt + 1;
  if (kind === 'stream' && next < ENGINE_ORDER.length) {
    set({ status: 'loading', attempt: next, error: '' });
    retryTimer = window.setTimeout(() => void start(station, mine, next), RETRY_DELAYS[next]);
    return;
  }
  set({ status: 'error', error: kind });
}

async function start(station: Station, mine: number, attempt: number) {
  if (mine !== token) return;
  const engine = ENGINE_ORDER[attempt];
  set({ station, status: 'loading', engine, attempt, error: '' });
  const cors = attempt === 0 ? await allowsCors(station.url) : false; // retries go without CORS: the plainest request that can work
  if (mine !== token) return;
  prepareNextNode(cors && engine === 'howler');
  let playing = false, failed = false;
  const failOnce = (kind: 'mixed' | 'stream' | 'autoplay') => { if (failed || mine !== token) return; failed = true; failLog.push(`${engine}#${attempt}:${kind}:${player?.node?.error?.code ?? '-'}:${player?.node?.crossOrigin ?? '-'}`); if (failLog.length > 12) failLog.shift(); fail(mine, kind, station); };
  const onPlaying = (node: HTMLAudioElement | null) => {
    if (mine !== token) return;
    set({ status: 'live', error: '' });
    updateMediaSession();
    if (!playing) {
      playing = true;
      if (!station.manual) void registerClick(station.id);
      void pollNowPlaying(mine, station, true);
    }
    if (node && cors && engine === 'howler') void connectAnalyser(node, mine);
  };
  const bindNode = (node: HTMLAudioElement) => {
    const onP = () => onPlaying(node);
    const onWait = () => { if (mine === token && playing) set({ status: 'loading' }); };
    const onErr = () => failOnce('stream');
    const onEnd = () => failOnce('stream');
    node.addEventListener('playing', onP); node.addEventListener('waiting', onWait); node.addEventListener('stalled', onWait);
    node.addEventListener('error', onErr); node.addEventListener('ended', onEnd);
    detach = () => { node.removeEventListener('playing', onP); node.removeEventListener('waiting', onWait); node.removeEventListener('stalled', onWait); node.removeEventListener('error', onErr); node.removeEventListener('ended', onEnd); };
    if (!node.paused && node.readyState >= 3) onP();
  };
  try {
    if (engine === 'howler') {
      const howl = new Howl({ src: [station.url], html5: true, format: [codecHint(station)], volume: snap.volume, preload: true,
        onloaderror: () => failOnce('stream'),
        onplayerror: (_id, error) => failOnce(/NotAllowed/i.test(String(error)) ? 'autoplay' : 'stream') });
      const current: Player = { engine: 'howler', node: null, setVolume: (v) => { howl.volume(v); }, destroy: () => { try { howl.unload(); } catch { /* ignore */ } } };
      player = current;
      howl.play();
      const sounds = (howl as unknown as { _sounds: Array<{ _node: HTMLAudioElement }> })._sounds;
      const node = sounds?.[0]?._node;
      if (node instanceof HTMLMediaElement) { current.node = node; bindNode(node); }
      else if (mine === token) howl.once('play', () => onPlaying(null));
    } else {
      const node = new Audio();
      node.preload = 'none'; node.volume = snap.volume; node.src = station.url;
      player = { engine: 'audio', node, setVolume: (v) => { node.volume = v; }, destroy: () => { node.pause(); node.removeAttribute('src'); node.load(); } };
      bindNode(node);
      node.play().catch((error: unknown) => { if ((error as DOMException)?.name === 'NotAllowedError') failOnce('autoplay'); else if ((error as DOMException)?.name !== 'AbortError') failOnce('stream'); });
    }
  } catch { failOnce('stream'); }
}

export function playStation(station: Station) {
  token += 1; cancelTimers(); teardownPlayer();
  set({ visual: 'simulated', nowPlaying: { ...NOW_EMPTY }, attempt: 0, station, error: '' });
  if (!station.https && location.protocol === 'https:') { set({ status: 'error', error: 'mixed' }); return; } // browsers block http audio on https pages
  void start(station, token, 0);
}
export function retryStation() { if (snap.station) playStation(snap.station); }
/** Live streams are stopped (not paused) so resuming joins the live edge instead of replaying a stale buffer. */
export function pauseRadio() {
  if (snap.status === 'idle' || snap.status === 'paused') return;
  token += 1; cancelTimers(); teardownPlayer();
  set({ status: 'paused', visual: 'simulated', error: '' }); updateMediaSession();
}
export function toggleRadio() { if (snap.status === 'live' || snap.status === 'loading') pauseRadio(); else retryStation(); }
export function stopRadio() {
  token += 1; cancelTimers(); teardownPlayer();
  set({ station: null, status: 'idle', error: '', attempt: 0, engine: null, visual: 'simulated', nowPlaying: { ...NOW_EMPTY } }); updateMediaSession();
}
export function setRadioVolume(volume: number) {
  const v = Math.min(1, Math.max(0, volume));
  try { localStorage.setItem(VOLUME_KEY, String(v)); } catch { /* storage unavailable */ }
  player?.setVolume(v);
  set({ volume: v });
}

// Lock-screen / headset keys.
if (typeof navigator !== 'undefined' && 'mediaSession' in navigator) {
  try {
    navigator.mediaSession.setActionHandler('play', () => { if (snap.status === 'paused' || snap.status === 'error') retryStation(); });
    navigator.mediaSession.setActionHandler('pause', () => pauseRadio());
    navigator.mediaSession.setActionHandler('stop', () => stopRadio());
  } catch { /* some actions unsupported */ }
}
// Test hook for the e2e (read-only): the live <audio> node and its state.
if (typeof window !== 'undefined') (window as unknown as { __keloRadio?: () => unknown }).__keloRadio = () => ({ snapshot: snap, node: player?.node ?? null, analyser: !!analyser, ctxState: ctx?.state ?? null, failLog });
