/**
 * KELO Universal Language Engine — fachada.
 *
 * Punto de entrada: generateLesson().
 * Flujo: semilla revisada → realize() → lección de kelo-learn.
 * Dependencias: el CSV NGSL derivado y el léxico cerrado. Sin red y sin IA de pago.
 * Lo que no sabe hacer devuelve un estado, no una frase inventada.
 */
export { importNgslCsv, loadNgsl, frequencyRank, originalCsvBytes } from './ngsl.mjs';
export { realize, checkSemantic } from './realize.mjs';
export { validateSentence } from './parse.mjs';
export { generateLesson, listSeedIds } from './lesson.mjs';
export { scoreSentence, generationReport, DEFAULT_WEIGHTS } from './curriculum.mjs';
export { SEEDS } from './seeds.mjs';

import { generateLesson } from './lesson.mjs';
import { realize } from './realize.mjs';
import { validateSentence } from './parse.mjs';
import { scoreSentence, generationReport } from './curriculum.mjs';
import { SEEDS } from './seeds.mjs';

export const KELO = {
  generateLesson,
  generateSentence: spec => realize(spec),
  expandSentence: spec => realize(spec),
  explainWord: (lesson, lemma) => (lesson.tokens || []).find(t => t.lemma === lemma) || null,
  validateSentence,
  scoreSentence,
  generationReport,
  seedCount: () => SEEDS.length,
};
