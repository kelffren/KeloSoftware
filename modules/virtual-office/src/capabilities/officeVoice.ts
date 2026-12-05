// The office's single voice (loaded only when a voice capability runs). Today it uses the browser's free built-in
// speech; a KELO TS (MeloTTS + OpenVoice) backend plugs in here as another provider via createSynthesisProvider.
import { createBrowserSpeechProvider, createVoice, type Voice } from '../../../../packages/kelo-voice/src/index.js';

let voice: Voice | null = null;

export function officeVoice(): Voice {
  voice ??= createVoice({ providers: [createBrowserSpeechProvider()] });
  return voice;
}
