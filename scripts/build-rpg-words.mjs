// Regenera src/rpg/words.json desde el mazo editable de las 721 palabras.
// Uso: node scripts/build-rpg-words.mjs
// Fuente única: site/kelo-audio/words-data.js (NGSL-Spoken 1.2, CC BY-SA 4.0).
// El servidor RPG necesita la lista sin cargar el archivo del navegador.
import { readFileSync, writeFileSync } from 'node:fs';

const src = readFileSync(new URL('../site/kelo-audio/words-data.js', import.meta.url), 'utf8');
const rows = [];
for (const line of src.split('\n')) {
  const clean = line.trim().replace(/,$/, '');
  if (!clean.startsWith('{"rank"')) continue;
  const d = JSON.parse(clean);
  rows.push({
    rank: d.rank, word: d.word, phonetic: d.phonetic, meaning: d.meaning,
    zone: d.zone, phrase: d.phrase, phraseEs: d.phraseEs,
  });
}
if (rows.length !== 721) throw new Error(`Se esperaban 721 palabras, hay ${rows.length}`);
writeFileSync(new URL('../src/rpg/words.json', import.meta.url), JSON.stringify(rows));
console.log(`words.json regenerado: ${rows.length} palabras`);
