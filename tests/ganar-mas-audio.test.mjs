import { test } from 'node:test';
import assert from 'node:assert/strict';
import { statSync } from 'node:fs';
import { gmePaso2Data } from '../site/academy/ganar-mas-ui.mjs';
import { DAYS, personalizeDay } from '../site/academy/ganar-mas-days.mjs';
import { DAY_TEACH, explainPhrase } from '../site/academy/ganar-mas-explica.mjs';
import { EPISODES } from '../site/academy/ganar-mas-cine.mjs';
import { clipFor } from '../site/academy/ganar-mas-audio.mjs';
import clips from '../site/academy/ganar-mas-clips.mjs';

test('30 días: explicaciones, diálogos, modelos y piezas se resuelven durante el toque', () => {
  const check = (text, lang = 'en') => assert.ok(clipFor(text,lang), lang + ' ' + text);
  for (const raw of DAYS) {
    const d = personalizeDay(raw);
    const data = gmePaso2Data(d.n);
    check(data.say,'es');
    check(data.phrase);
    for (const [chunk] of data.parts) check(chunk);
    check(d.voice);
    check(d.structure.pattern);
    check(EPISODES[d.n].open + ' Soy Kelffren: te explico todo antes de preguntarte nada.', 'es');
    for (const [en,es] of d.phrases) {
      check(en);
      check(es,'es');
      for (const block of explainPhrase(en,es).blocks) check(block.en);
    }
    for (const [en] of DAY_TEACH[d.n].template.examples) check(en);
  }
});

test('las personalizaciones no leen en su lugar el perfil de ejemplo', () => {
  const data = gmePaso2Data(2, { name: 'Jacinta', country: 'Costa Rica' });
  assert.match(data.phrase,/Jacinta/);
  assert.equal(clipFor(data.phrase), undefined);
});

test('cada ruta del índice existe y corresponde a un MP3', () => {
  for (const path of new Set(Object.values(clips))) {
    assert.match(path,/\.mp3$/);
    assert.ok(statSync(new URL('../site/academy/' + path, import.meta.url)).size > 1000, path);
  }
});
