// office.voice.speak implementation (loaded on demand): reads a chat message aloud with the office voice.
import { plainTextForSpeech } from '../../../../../packages/kelo-voice/src/index.js';
import { officeVoice } from '../officeVoice.ts';

export async function run(params: { text: string; lang?: string; rate?: number }, ctx: { signal: AbortSignal }) {
  const text = plainTextForSpeech(params.text);
  if (!text) return { provider: null, chunks: 0, completed: true };
  return officeVoice().speak(text, { lang: params.lang, rate: params.rate, signal: ctx.signal });
}
