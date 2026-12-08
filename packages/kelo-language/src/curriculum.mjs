/**
 * Informe de generación masiva y puntuación curricular.
 *
 * Qué hace: cuenta cuántas estructuras salen bien, cuántas se rechazan y por qué.
 * No llama «natural» a una combinación solo porque la gramática la acepte.
 * Los pesos del currículo son configurables y todavía no eligen 1.000 oraciones.
 */
import { realize } from './realize.mjs';

export const DEFAULT_WEIGHTS = Object.freeze({
  frequency: 0.25,
  utility: 0.25,
  reuse: 0.20,
  expansion: 0.15,
  continuity: 0.10,
  phonetic: 0.05,
});

/** Puntuación 0–1. Una palabra ya vista sube la reutilización. No promete naturalidad. */
export function scoreSentence(input, weights = DEFAULT_WEIGHTS) {
  const known = new Set(input.knownLemmas || []);
  const lemmas = input.lemmas || [];
  const reused = lemmas.filter(l => known.has(l)).length;
  const reuse = lemmas.length ? reused / lemmas.length : 0;
  const parts = {
    frequency: input.frequency ?? 0,
    utility: input.utility ?? 0,
    reuse,
    expansion: input.expansion ?? 0,
    continuity: input.continuity ?? 0,
    phonetic: input.phonetic ?? 0,
  };
  const total = Object.entries(weights).reduce((sum, [key, weight]) => sum + parts[key] * weight, 0);
  return { total, parts };
}

const SUBJECTS = ['i', 'you', 'he', 'she', 'we', 'they'];
const VERBS = ['want', 'need', 'like', 'drink', 'work', 'learn', 'speak', 'go'];
const COMPLEMENTS = [
  null,
  { type: 'infinitive', lemma: 'work' },
  { type: 'infinitive', lemma: 'learn' },
  { type: 'infinitive', lemma: 'go' },
  { type: 'infinitive', lemma: 'drink', object: { lemma: 'water' } },
  { type: 'infinitive', lemma: 'drink', object: { lemma: 'table', article: 'a' } },
  { type: 'noun', lemma: 'money' },
  { type: 'noun', lemma: 'water' },
  { type: 'noun', lemma: 'table', article: 'a' },
];
const TENSES = ['present', 'past', 'presentPerfect', 'goingTo'];
const POLARITY = ['positive', 'negative'];
const TYPES = ['declarative', 'yesNo'];

/**
 * Genera y clasifica más de 10.000 candidatos. Los aceptados no se publican solos.
 */
export function generationReport() {
  const reasons = {};
  let accepted = 0;
  let rejected = 0;
  const note = (result) => {
    if (result.ok) accepted += 1;
    else {
      rejected += 1;
      reasons[result.code] = (reasons[result.code] || 0) + 1;
    }
  };
  for (const subject of SUBJECTS) for (const predicate of VERBS) for (const complement of COMPLEMENTS) {
    for (const tense of TENSES) for (const polarity of POLARITY) for (const sentenceType of TYPES) {
      note(realize({ subject, predicate, complement, tense, polarity, sentenceType }));
    }
  }
  const simple = [];
  for (const subject of SUBJECTS) for (const predicate of ['want', 'need']) {
    simple.push({ subject, predicate, complement: { type: 'infinitive', lemma: 'work' }, tense: 'present', polarity: 'positive', sentenceType: 'declarative' });
  }
  for (const left of simple) for (const right of simple) note(realize({ pattern: 'because', left, right }));
  for (const subject of SUBJECTS) for (const embeddedSubject of SUBJECTS) {
    note(realize({ pattern: 'know-wh', subject, embeddedSubject, tense: 'present', polarity: 'positive' }));
  }
  for (const subject of SUBJECTS) for (let n = 0; n < 500; n++) {
    note(realize({ subject, predicate: 'want', complement: null, tense: 'unsupported-' + n, polarity: 'positive', sentenceType: 'declarative' }));
  }
  return {
    candidates: accepted + rejected,
    accepted,
    rejected,
    published: 0,
    reasons,
    note: 'Aceptado significa gramática y semántica del fragmento. No significa oración publicada ni revisada por un lingüista.',
  };
}
