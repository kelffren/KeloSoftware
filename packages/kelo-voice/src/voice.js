// createVoice: one entry point for "say this text", whatever engine is behind it.
import { splitSentences } from './split.js';

/**
 * @param {{ providers: Array<{ id: string; isAvailable: () => boolean | Promise<boolean>; speakChunk: Function }>; split?: (text: string) => string[] }} options
 */
export function createVoice({ providers, split = splitSentences }) {
  if (!Array.isArray(providers) || !providers.length) throw new TypeError('createVoice needs at least one provider');
  let current = null;

  async function availableProviders() {
    const result = [];
    for (const provider of providers) {
      try { if (await provider.isAvailable()) result.push(provider); } catch { /* an unavailable provider is skipped */ }
    }
    return result;
  }

  function stop() {
    current?.abort();
    current = null;
  }

  /**
   * Speaks `text` (stopping anything already playing). Falls back to the next provider if one fails
   * before saying anything. Resolves with what was spoken; `completed` is false when stopped early.
   * @param {string} text
   * @param {{ lang?: string; rate?: number; provider?: string; signal?: AbortSignal }} [options]
   */
  async function speak(text, { lang, rate, provider: preferred, signal } = {}) {
    stop();
    const chunks = split(String(text ?? ''));
    if (!chunks.length) return { provider: null, chunks: 0, completed: true };
    const controller = new AbortController();
    current = controller;
    const onOuterAbort = () => controller.abort();
    signal?.addEventListener('abort', onOuterAbort, { once: true });
    try {
      const candidates = (await availableProviders()).sort((a, b) => Number(b.id === preferred) - Number(a.id === preferred));
      if (!candidates.length) throw Object.assign(new Error('No voice provider is available on this device'), { code: 'NO_PROVIDER' });
      let lastError = null;
      for (const provider of candidates) {
        let spoken = 0;
        try {
          for (const chunk of chunks) {
            if (controller.signal.aborted) return { provider: provider.id, chunks: spoken, completed: false };
            await provider.speakChunk(chunk, { lang, rate, signal: controller.signal });
            spoken += 1;
          }
          return { provider: provider.id, chunks: spoken, completed: !controller.signal.aborted };
        } catch (error) {
          if (spoken > 0) throw error; // never restart a half-read text with another voice
          lastError = error;
        }
      }
      throw lastError;
    } finally {
      signal?.removeEventListener('abort', onOuterAbort);
      if (current === controller) current = null;
    }
  }

  return { speak, stop, get speaking() { return current !== null; }, availableProviders };
}
