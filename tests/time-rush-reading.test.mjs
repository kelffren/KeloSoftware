// KELO Time Rush · Lectura activa al acierto (reading.mjs): al acertar se lee la respuesta correcta
// en voz alta — audio de la KELO Audio Library por slug si está generado; si no, TTS en el idioma correcto.
// Estos tests prueban la resolución (texto, idioma y URL exactos que se disparan al acertar) contra el
// manifiesto real de site/kelo-audio/ y contra el corpus real del juego.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolveReading, slugifyWord, estimateReadingMs, LIBRARY_BASE } from '../site/academy/time-rush/reading.mjs';

const manifest = JSON.parse(readFileSync(new URL('../site/kelo-audio/manifest.json', import.meta.url)));
const corpus = JSON.parse(readFileSync(new URL('../site/academy/time-rush/corpus.json', import.meta.url)));
const generated = Object.entries(manifest.words).find(([, w]) => w.audio.en.status === 'generated' && w.audio.es.status === 'generated');
const pending = Object.entries(manifest.words).find(([, w]) => w.audio.en.status !== 'generated');
assert.ok(generated, 'el manifiesto debe tener al menos una palabra generated');
assert.ok(pending, 'el manifiesto debe tener al menos una palabra pending');

test('slugifyWord: solo palabras sueltas, frases no', () => {
  assert.equal(slugifyWord('Because.'), 'because');
  assert.equal(slugifyWord('Nice to meet you.'), null);
  assert.equal(slugifyWord(''), null);
});

test('acierto ES→EN (modo 1): lee la respuesta en INGLÉS con el clip natural de la biblioteca', () => {
  const [slug] = generated;
  const r = resolveReading({ en: slug, es: 'significado' }, 1, manifest);
  assert.equal(r.text, slug);
  assert.equal(r.lang, 'en');
  assert.equal(r.via, 'library');
  assert.equal(r.url, `${LIBRARY_BASE}en/${slug}.mp3`);
});

test('acierto EN→ES (modo 0) y escucha (modo 2): lee la respuesta en ESPAÑOL con el clip ES de la biblioteca', () => {
  const [slug, w] = generated;
  for (const mode of [0, 2]) {
    const r = resolveReading({ en: slug, es: w.meaning }, mode, manifest);
    assert.equal(r.lang, 'es');
    assert.equal(r.text, w.meaning);
    assert.equal(r.via, 'library');
    assert.equal(r.url, `${LIBRARY_BASE}es/${slug}.mp3`);
  }
});

test('palabra pending o frase: sin clip de biblioteca → respaldo TTS en el idioma correcto', () => {
  const [slug] = pending;
  const r1 = resolveReading({ en: slug, es: 'x' }, 1, manifest);
  assert.equal(r1.url, null); assert.equal(r1.via, 'tts'); assert.equal(r1.lang, 'en');
  const r2 = resolveReading({ en: 'Nice to meet you.', es: 'Encantado de conocerte.' }, 0, manifest);
  assert.equal(r2.url, null); assert.equal(r2.via, 'tts'); assert.equal(r2.lang, 'es'); assert.equal(r2.text, 'Encantado de conocerte.');
  const r3 = resolveReading({ en: 'because', es: 'porque' }, 1, null); // manifiesto aún no cargó
  assert.equal(r3.via, 'tts'); assert.equal(r3.text, 'because');
});

test('todo el corpus: la lectura al acierto usa el texto e idioma de la opción correcta según el modo', () => {
  for (const item of corpus.items) {
    assert.equal(resolveReading(item, 1, manifest).text, item.en);
    assert.equal(resolveReading(item, 1, manifest).lang, 'en');
    for (const mode of [0, 2]) {
      const r = resolveReading(item, mode, manifest);
      assert.equal(r.text, item.es); assert.equal(r.lang, 'es');
    }
  }
});

test('estimateReadingMs: acotada para compensar el reloj sin frenar el Rush', () => {
  assert.ok(estimateReadingMs('because') >= 700);
  assert.ok(estimateReadingMs('una frase bastante larga con muchas palabras para leer en voz alta hoy') <= 2600);
});
