// KELO Time Rush · reading.mjs — resolución de audio por ítem contra el corpus
// y el manifiesto REALES de la KELO Audio Library (site/kelo-audio/manifest.json).
// Regla: biblioteca primero (clip real generated), TTS después; cada elemento
// pulsable dispara SU audio: palabra → en/<slug>.mp3, frase-ejemplo → -phrase,
// significado/lectura en español → es/<slug>.mp3.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { resolveReading, resolveListen, slugifyWord, estimateReadingMs, LIBRARY_BASE } from '../site/academy/time-rush/reading.mjs';

const corpus = JSON.parse(readFileSync(new URL('../site/academy/time-rush/corpus.json', import.meta.url)));
const manifest = JSON.parse(readFileSync(new URL('../site/kelo-audio/manifest.json', import.meta.url)));
const item = en => corpus.items.find(i => i.en === en);

test('slugifyWord: solo palabras sueltas tienen ficha de biblioteca', () => {
  assert.equal(slugifyWord('name'), 'name');
  assert.equal(slugifyWord('Because.'), 'because');
  assert.equal(slugifyWord("What's your name?"), null);
  assert.equal(slugifyWord('day off'), null);
  assert.equal(slugifyWord(''), null);
});

test('resolveListen: palabra con ficha generated → clip natural EN de la biblioteca, y el archivo existe', () => {
  const r = resolveListen(item('name'), manifest);
  assert.equal(r.via, 'library');
  assert.equal(r.url, LIBRARY_BASE + 'en/name.mp3');
  assert.ok(existsSync(new URL('../site/kelo-audio/en/name.mp3', import.meta.url)), 'el MP3 debe existir en el repo');
});

test('resolveListen: oración que es frase-ejemplo de una ficha → clip de frase EN', () => {
  const r = resolveListen(item('I live in the Bronx.'), manifest);
  assert.equal(r.via, 'library');
  assert.match(r.url, /-phrase\.mp3$/);
  assert.ok(existsSync(new URL('../site/' + r.url.replace('../../', ''), import.meta.url)));
});

test('resolveListen: sin ficha ni frase → TTS (url null), nunca una URL inventada', () => {
  const r = resolveListen(item('bye'), manifest);
  assert.equal(r.url, null);
  assert.equal(r.via, 'tts');
  assert.equal(r.lang, 'en');
});

test('resolveListen: sin manifiesto (aún cargando) todo cae a TTS sin romperse', () => {
  const r = resolveListen(item('name'), null);
  assert.equal(r.url, null);
  assert.equal(r.text, 'name');
});

test('resolveReading: modo 1 lee la respuesta en inglés con clip EN; modos 0/2 en español con clip ES', () => {
  const en = resolveReading(item('name'), 1, manifest);
  assert.equal(en.lang, 'en'); assert.equal(en.text, 'name');
  assert.equal(en.url, LIBRARY_BASE + 'en/name.mp3');
  for (const mode of [0, 2]) {
    const es = resolveReading(item('name'), mode, manifest);
    assert.equal(es.lang, 'es'); assert.equal(es.text, 'nombre');
    assert.equal(es.url, LIBRARY_BASE + 'es/name.mp3');
    assert.ok(existsSync(new URL('../site/kelo-audio/es/name.mp3', import.meta.url)));
  }
});

test('cobertura real: cada ítem del corpus resuelve a biblioteca, o queda en TTS declarado', () => {
  let lib = 0, tts = 0;
  for (const it of corpus.items) {
    const r = resolveListen(it, manifest);
    if (r.url) { lib++; assert.ok(existsSync(new URL('../site/' + r.url.replace('../../', ''), import.meta.url)), it.en); }
    else { tts++; assert.equal(r.via, 'tts'); }
  }
  assert.ok(lib >= 60, `se esperaban ≥60 ítems con clip de biblioteca, hay ${lib}`);
  assert.equal(lib + tts, corpus.items.length);
});

test('estimateReadingMs: acotada entre 700 y 2600 ms (compensación sin frenar el Rush)', () => {
  assert.equal(estimateReadingMs('name'), 770);
  assert.ok(estimateReadingMs('') >= 700);
  assert.ok(estimateReadingMs('una frase bastante larga con muchas palabras para leer en voz alta hoy') <= 2600);
});
