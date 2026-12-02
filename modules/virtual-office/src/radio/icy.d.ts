type Fetch = typeof fetch;
export type NowPlaying = { title: string; url: string; source: 'icy' | 'icecast' | 'none'; metaint?: number; reason?: string };
export function decodeIcy(bytes: Uint8Array): string;
export function parseIcyMetadata(text: string): { title: string; url: string };
export function splitTitle(title: string): { artist: string; song: string };
export function artworkFrom(url: string): string;
export function createIcyParser(metaint: number, onMetadata: (text: string) => void): { push(chunk: Uint8Array): void };
export class IcyUnavailable extends Error { reason: string; constructor(reason: string, detail?: string); }
type Opts = { fetch?: Fetch; signal?: AbortSignal; timeoutMs?: number; maxAudioBytes?: number };
export function readIcyOnce(url: string, options?: Opts): Promise<NowPlaying & { metaint: number }>;
export function statusJsonUrl(streamUrl: string): string;
export function parseIcecastStatus(json: unknown, streamUrl: string): NowPlaying | null;
export function readIcecastStatus(streamUrl: string, options?: Opts): Promise<NowPlaying>;
export function readNowPlaying(streamUrl: string, options?: Opts): Promise<NowPlaying>;
