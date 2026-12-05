// office.voice.stop implementation (loaded on demand): silences the office voice.
import { officeVoice } from '../officeVoice.ts';

export function run() {
  const voice = officeVoice();
  const wasSpeaking = voice.speaking;
  voice.stop();
  return { stopped: wasSpeaking };
}
