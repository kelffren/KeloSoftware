import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createBrowserSpeechProvider, createSynthesisProvider, createVoice, pickVoice, splitSentences, txtsplit } from '../src/index.js';

const golden = JSON.parse(readFileSync(new URL('./fixtures/melotts-split-golden.json', import.meta.url), 'utf8'));

test('splitSentences/txtsplit match the upstream MeloTTS Python output exactly', () => {
  for (const { input, latin, small } of golden) {
    assert.deepEqual(splitSentences(input), latin, `latin: ${input.slice(0, 40)}`);
    assert.deepEqual(txtsplit(input, 40, 80), small, `txtsplit: ${input.slice(0, 40)}`);
  }
});

test('chunks never exceed the maximum length', () => {
  const long = 'Esta es una oración de prueba para la oficina KELO. '.repeat(60);
  for (const chunk of txtsplit(long, 100, 200)) assert.ok(Array.from(chunk).length <= 200, chunk.length);
});

test('pickVoice prefers exact language, then base language', () => {
  const voices = [{ name: 'en', lang: 'en-US' }, { name: 'es-ES', lang: 'es-ES' }, { name: 'es-DO', lang: 'es-DO' }];
  assert.equal(pickVoice(voices, 'es-DO').name, 'es-DO');
  assert.equal(pickVoice(voices, 'es-MX').name, 'es-ES');
  assert.equal(pickVoice(voices, 'fr'), null);
  assert.equal(pickVoice([], 'es'), null);
});

function fakeSpeech({ fail } = {}) {
  const spoken = [];
  let active = null;
  class Utterance { constructor(text) { this.text = text; } }
  const synth = {
    getVoices: () => [{ lang: 'es-ES', name: 'Lucía' }],
    speak(utterance) {
      active = utterance;
      spoken.push({ text: utterance.text, lang: utterance.lang, voice: utterance.voice?.name });
      queueMicrotask(() => { if (active !== utterance) return; active = null; if (fail) utterance.onerror({ error: 'synthesis-failed' }); else utterance.onend(); });
    },
    cancel() { const u = active; active = null; u?.onerror({ error: 'interrupted' }); },
  };
  return { synth, Utterance, spoken };
}

test('browser provider speaks every chunk with the matching voice', async () => {
  const fake = fakeSpeech();
  const voice = createVoice({ providers: [createBrowserSpeechProvider(fake)] });
  const result = await voice.speak('Hola equipo. ¿Listos para la reunión?', { lang: 'es-DO' });
  assert.deepEqual(result, { provider: 'browser-speech', chunks: 1, completed: true });
  assert.equal(fake.spoken[0].voice, 'Lucía');
  assert.equal(fake.spoken[0].lang, 'es-DO');
  assert.equal(voice.speaking, false);
});

test('browser provider is unavailable without Web Speech', async () => {
  const provider = createBrowserSpeechProvider({ synth: undefined, Utterance: undefined });
  assert.equal(provider.isAvailable(), false);
  await assert.rejects(createVoice({ providers: [provider] }).speak('Hola'), { code: 'NO_PROVIDER' });
});

test('falls back to the next provider when the first fails before speaking', async () => {
  const played = [];
  const backend = createSynthesisProvider({ id: 'kelo-ts', synthesize: async (chunk, { lang }) => ({ chunk, lang }), play: async audio => { played.push(audio); } });
  const voice = createVoice({ providers: [createBrowserSpeechProvider(fakeSpeech({ fail: true })), backend] });
  const result = await voice.speak('Primera frase. Segunda frase.', { lang: 'es' });
  assert.equal(result.provider, 'kelo-ts');
  assert.deepEqual(played, [{ chunk: 'Primera frase. Segunda frase.', lang: 'es' }]);
});

test('a preferred provider goes first', async () => {
  const calls = [];
  const make = id => createSynthesisProvider({ id, synthesize: async () => id, play: async audio => { calls.push(audio); } });
  const result = await createVoice({ providers: [make('a'), make('b')] }).speak('Hola.', { provider: 'b' });
  assert.equal(result.provider, 'b');
  assert.deepEqual(calls, ['b']);
});

test('stop() and a new speak() interrupt the current text', async () => {
  let release;
  const backend = createSynthesisProvider({ id: 'slow', synthesize: async chunk => chunk, play: (_audio, { signal }) => new Promise(resolve => { release = resolve; signal.addEventListener('abort', resolve, { once: true }); }) });
  const voice = createVoice({ providers: [backend], split: text => text.split('|') });
  const first = voice.speak('uno|dos|tres');
  await new Promise(r => setTimeout(r, 0));
  assert.equal(voice.speaking, true);
  voice.stop();
  assert.deepEqual(await first, { provider: 'slow', chunks: 1, completed: false });
  const outer = new AbortController();
  const second = voice.speak('cuatro|cinco', { signal: outer.signal });
  await new Promise(r => setTimeout(r, 0));
  outer.abort();
  assert.equal((await second).completed, false);
  assert.equal(typeof release, 'function');
});

test('empty text speaks nothing and validates inputs', async () => {
  const voice = createVoice({ providers: [createSynthesisProvider({ id: 'x', synthesize: async () => null, play: async () => {} })] });
  assert.deepEqual(await voice.speak('  ...  '), { provider: null, chunks: 0, completed: true });
  assert.throws(() => createVoice({ providers: [] }), TypeError);
  assert.throws(() => createSynthesisProvider({ id: 'x' }), TypeError);
});

test('plainTextForSpeech strips chat Markdown but keeps the words', async () => {
  const { plainTextForSpeech } = await import('../src/index.js');
  assert.equal(plainTextForSpeech('**Hola** _equipo_, mira [el plan](https://kelo.example/plan) ~~viejo~~ y `npm test`.'), 'Hola equipo, mira el plan viejo y npm test.');
  assert.equal(plainTextForSpeech('> cita\n- uno\n2. dos\n# Título\nver https://x.example/a?b=1 ya'), 'cita uno dos Título ver ya');
  assert.equal(plainTextForSpeech('```js\nconst a = 1;\n```'), 'const a = 1;');
  assert.equal(plainTextForSpeech(undefined), '');
});
