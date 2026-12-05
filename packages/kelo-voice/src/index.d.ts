// Type declarations for @kelo/voice (implementation is plain ESM JavaScript).
export interface SpeakOptions { lang?: string; rate?: number; signal?: AbortSignal }
export interface VoiceProvider {
  id: string;
  isAvailable(): boolean | Promise<boolean>;
  speakChunk(chunk: string, options?: SpeakOptions): Promise<void>;
}
export interface SpeakResult { provider: string | null; chunks: number; completed: boolean }
export interface Voice {
  speak(text: string, options?: SpeakOptions & { provider?: string }): Promise<SpeakResult>;
  stop(): void;
  readonly speaking: boolean;
  availableProviders(): Promise<VoiceProvider[]>;
}
export declare function txtsplit(text: string, desiredLength?: number, maxLength?: number): string[];
export declare function splitSentences(text: string, options?: { desiredLength?: number; maxLength?: number }): string[];
export declare function pickVoice<V extends { lang?: string }>(voices: V[], lang?: string): V | null;
export declare function createBrowserSpeechProvider(deps?: { synth?: SpeechSynthesis; Utterance?: typeof SpeechSynthesisUtterance }): VoiceProvider;
export declare function createSynthesisProvider<A = unknown>(options: {
  id: string;
  synthesize: (chunk: string, options: SpeakOptions) => Promise<A>;
  play: (audio: A, options: { signal?: AbortSignal }) => Promise<void>;
  isAvailable?: () => boolean | Promise<boolean>;
}): VoiceProvider;
export declare function createVoice(options: { providers: VoiceProvider[]; split?: (text: string) => string[] }): Voice;
export declare function plainTextForSpeech(markdown: string): string;
