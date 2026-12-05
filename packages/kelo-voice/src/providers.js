// Speech providers. A provider is a plain object:
//   { id, isAvailable(): boolean | Promise<boolean>, speakChunk(chunk, { lang, rate, signal }): Promise<void> }
// Providers never split text (createVoice does) and must resolve, not reject, when `signal` aborts.

const aborted = signal => Boolean(signal?.aborted);

/** Picks the installed voice that best matches a BCP-47 language ("es", "es-DO"…), or null. */
export function pickVoice(voices, lang) {
  if (!lang || !Array.isArray(voices) || !voices.length) return null;
  const wanted = lang.toLowerCase();
  const base = wanted.split('-')[0];
  return voices.find(voice => voice.lang?.toLowerCase() === wanted)
    ?? voices.find(voice => voice.lang?.toLowerCase().split(/[-_]/)[0] === base)
    ?? null;
}

/**
 * The browser's built-in Web Speech synthesis: free, offline-capable, no keys. Dependencies are injectable for tests.
 * @param {{ synth?: SpeechSynthesis; Utterance?: typeof SpeechSynthesisUtterance }} [deps]
 */
export function createBrowserSpeechProvider({ synth = globalThis.speechSynthesis, Utterance = globalThis.SpeechSynthesisUtterance } = {}) {
  return {
    id: 'browser-speech',
    isAvailable: () => Boolean(synth && typeof synth.speak === 'function' && typeof Utterance === 'function'),
    speakChunk(chunk, { lang, rate, signal } = {}) {
      if (aborted(signal)) return Promise.resolve();
      return new Promise((resolve, reject) => {
        const utterance = new Utterance(chunk);
        if (lang) utterance.lang = lang;
        if (rate) utterance.rate = rate;
        const voice = pickVoice(synth.getVoices?.() ?? [], lang);
        if (voice) utterance.voice = voice;
        const onAbort = () => synth.cancel();
        const done = () => { signal?.removeEventListener?.('abort', onAbort); };
        utterance.onend = () => { done(); resolve(); };
        utterance.onerror = event => {
          done();
          if (aborted(signal) || event?.error === 'interrupted' || event?.error === 'canceled') resolve();
          else reject(Object.assign(new Error(`speech synthesis failed: ${event?.error ?? 'unknown'}`), { code: 'SPEECH_FAILED' }));
        };
        signal?.addEventListener?.('abort', onAbort, { once: true });
        synth.speak(utterance);
      });
    },
  };
}

/**
 * Adapter for synthesis engines that return audio (KELO TS with MeloTTS + OpenVoice, a cloud TTS, a recorded voice…).
 * The engine stays behind `synthesize`; playback stays behind `play`. Nothing here knows about Python, models or keys.
 * @param {{
 *   id: string;
 *   synthesize: (chunk: string, options: { lang?: string; rate?: number; signal?: AbortSignal }) => Promise<unknown>;
 *   play: (audio: unknown, options: { signal?: AbortSignal }) => Promise<void>;
 *   isAvailable?: () => boolean | Promise<boolean>;
 * }} options
 */
export function createSynthesisProvider({ id, synthesize, play, isAvailable = () => true }) {
  if (!id || typeof synthesize !== 'function' || typeof play !== 'function') throw new TypeError('createSynthesisProvider needs id, synthesize and play');
  return {
    id,
    isAvailable,
    async speakChunk(chunk, { lang, rate, signal } = {}) {
      if (aborted(signal)) return;
      const audio = await synthesize(chunk, { lang, rate, signal });
      if (aborted(signal)) return;
      await play(audio, { signal });
    },
  };
}
