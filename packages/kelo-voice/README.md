# @kelo/voice
Lectura en voz alta con proveedores intercambiables y troceado de frases portado de MeloTTS. Sin dependencias; navegador y Node.

## Uso
```js
import { createVoice, createBrowserSpeechProvider, createSynthesisProvider, plainTextForSpeech } from '…/packages/kelo-voice/src/index.js';
const voice = createVoice({ providers: [
  createSynthesisProvider({ id: 'kelo-ts', synthesize: (chunk, { lang }) => myBackend(chunk, lang), play: playAudio, isAvailable: () => backendReady }),
  createBrowserSpeechProvider(),          // voz del navegador, gratis
] });
await voice.speak(plainTextForSpeech(markdown), { lang: 'es' }); voice.stop();
```
Contrato de proveedor: `{ id, isAvailable(), speakChunk(chunk, { lang, rate, signal }) }`. Si un proveedor falla antes de hablar, se usa el siguiente; nunca se reinicia un texto a medio leer con otra voz.

## KELO TS (MeloTTS + OpenVoice)
El motor Python vive en `modules/kelo-ts` (consentimiento explícito, pesos locales). Se conecta aquí con `createSynthesisProvider`; este paquete no conoce Python, modelos ni claves.

## Dónde se usa
Oficina virtual: capacidades `office.voice.speak` / `office.voice.stop` (`modules/virtual-office/src/capabilities/`) y botón «Escuchar» en cada mensaje del chat.

## Procedencia y licencia
`src/split.js` porta `split_sentences_latin` y `txtsplit` de MeloTTS `melo/split_utils.py` @ 209145371cff8fc3bd60d7be902ea69cbdb7965a (MIT, `LICENSE-MELOTTS.txt`). `test/fixtures/melotts-split-golden.json` es la salida del Python original (regenerable con `test/fixtures/generate-golden.py`); la prueba exige igualdad exacta.
