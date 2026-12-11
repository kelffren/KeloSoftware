// KELO Time Rush · Generador del contenido de combate (fase 2)
// ============================================================================
// GUÍA RÁPIDA: `node scripts/build-combat-content.mjs` regenera
//   src/pvp/combat-content.json            (lo importa el servidor Render)
//   site/academy/time-rush/combat-content.json (lo carga el Combat Lab)
// desde las FUENTES ÚNICAS, sin duplicar datos a mano:
//   · site/kelo-audio/words-data.js  → las 721 palabras NGSL-Spoken + audio
//   · site/academy/time-rush/corpus.json → oraciones de las lecciones
//   · src/pvp/combat-curated.json    → capa curada editable (pasados,
//     sinónimos, antónimos, categorías, expresiones, cadenas, correcciones,
//     construcciones, ortografía). Para corregir un dato, edita la fuente y
//     vuelve a ejecutar este script; tests/pvp-combat.test.mjs exige que las
//     dos copias generadas sean idénticas y que el contenido sea inequívoco.
// `--check` no escribe: sale con error si lo generado difiere de lo guardado.
// ============================================================================
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => readFileSync(path.join(root, rel), 'utf8');

/** Significado corto para tarjeta: primer sentido («el, la, los» → «el»). */
const shortMeaning = (m) => String(m ?? '').split(/[,;]/)[0].trim();

export function buildCombatContent() {
  // words-data.js: una ficha JSON por línea dentro de window.KELO_WORDS.
  const words = read('site/kelo-audio/words-data.js')
    .split('\n')
    .filter((l) => l.startsWith('{"rank"'))
    .map((l) => JSON.parse(l.replace(/,\s*$/, '')))
    .map((w) => ({
      id: `w${w.rank}`,
      en: w.word,
      phonetic: w.phonetic ?? null, // fonética española (Translation Strike)
      es: shortMeaning(w.meaning),
      zone: w.zone,
      phrase: w.phrase,
      phraseEs: w.phraseEs,
      audio: w.audio?.en ?? null,
      audioPhrase: w.audio?.enPhrase ?? null,
    }));
  const corpus = JSON.parse(read('site/academy/time-rush/corpus.json'));
  const sentences = (corpus.items ?? [])
    .filter((i) => i.kind === 'sentence')
    .map((i) => ({ id: i.id, en: i.en, es: i.es }));
  const lessonWords = (corpus.items ?? [])
    .filter((i) => i.kind !== 'sentence')
    .map((i) => ({ id: i.id, en: i.en, es: i.es }));
  const curated = JSON.parse(read('src/pvp/combat-curated.json'));
  return {
    version: 3, // V4.1: + fonética para Translation Strike
    source: '721 palabras NGSL-Spoken 1.2 (Browne & Culligan 2017, CC BY-SA 4.0) + corpus de lecciones + capa curada KELO',
    words,
    sentences,
    lessonWords,
    curated,
  };
}

const outputs = ['src/pvp/combat-content.json', 'site/academy/time-rush/combat-content.json'];
const json = `${JSON.stringify(buildCombatContent())}\n`;
if (process.argv.includes('--check')) {
  let ok = true;
  for (const rel of outputs) {
    if (read(rel) !== json) { console.error(`DESACTUALIZADO: ${rel}`); ok = false; }
  }
  if (!ok) process.exit(1);
  console.log('combat-content al día en src/ y site/');
} else {
  for (const rel of outputs) writeFileSync(path.join(root, rel), json);
  const c = buildCombatContent();
  console.log(`palabras ${c.words.length} · oraciones ${c.sentences.length} · lección ${c.lessonWords.length} · bytes ${json.length}`);
}
