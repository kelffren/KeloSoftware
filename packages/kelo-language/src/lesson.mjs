/**
 * Compila una semilla revisada a una lección jugable de kelo-learn.
 *
 * Qué hace: arma la tarjeta (contexto, oración, traducción, palabras) y cinco
 * ejercicios de selección. No llama a ninguna IA. El mismo seed produce la misma lección.
 * La lección entra al reproductor que Academy ya tiene; este archivo no crea otro.
 */
import { realize } from './realize.mjs';
import { SEEDS } from './seeds.mjs';
import { frequencyRank } from './ngsl.mjs';
import { NOUNS } from './lexicon.mjs';

const FALSE_A = 'She want es una frase correcta.';
const FALSE_B = 'Does she wants es una frase correcta.';

function pickSeed(options) {
  if (options.lessonId) return SEEDS.find(s => s.id === options.lessonId);
  if (Number.isInteger(options.seed)) return SEEDS[(options.seed - 1) % SEEDS.length];
  if (options.targetWord) {
    const word = options.targetWord.toLowerCase();
    return SEEDS.find(s => JSON.stringify(s.spec).toLowerCase().includes(word)) || SEEDS[0];
  }
  return SEEDS[0];
}

function choices(correct, wrongA, wrongB, n) {
  const answer = n % 3;
  const options = [];
  let w = 0;
  for (let i = 0; i < 3; i++) options.push(i === answer ? correct : (w++ === 0 ? wrongA : wrongB));
  return { options, answer };
}

function focusToken(made, focus) {
  const key = focus.toLowerCase();
  return made.tokens.find(t => t.text.toLowerCase() === key || t.lemma === key) || made.tokens.find(t => t.role === 'verb') || made.tokens[0];
}

/**
 * @param {object} options targetWord, lessonId, seed, level, nativeLanguage, targetLanguage
 */
export function generateLesson(options = {}) {
  const seed = pickSeed(options);
  if (!seed) throw new Error('No hay semilla');
  const made = realize(seed.spec);
  if (!made.ok) throw new Error(seed.id + ' no se pudo realizar: ' + made.code);
  const focus = focusToken(made, seed.focus);
  const other = SEEDS.find(s => s.id !== seed.id);
  const steps = [
    { ask: '¿Qué significa «' + focus.text + '» aquí?', correct: focus.gloss, wrong: ['hola', 'gracias'] },
    { ask: '¿Cómo se dice «' + focus.gloss + '» en inglés, en esta frase?', correct: focus.text, wrong: ['hello', 'please'] },
    { ask: '¿Qué significa la oración?', correct: seed.naturalEs, wrong: [other.naturalEs, 'Buenas noches.'] },
    { ask: '¿Cuál es la frase correcta?', correct: made.text, wrong: ['She want to work.', 'Does she wants to work?'] },
    { ask: '¿Cuál de estas ideas es cierta?', correct: seed.tip, wrong: [FALSE_A, FALSE_B] },
  ].map((step, i) => {
    const c = choices(step.correct, step.wrong[0], step.wrong[1], i + seed.id.length);
    return {
      id: 'e' + (i + 1),
      type: 'choice',
      difficulty: i === 0 ? 1 : 2,
      prompt: step.ask,
      options: c.options,
      answer: c.answer,
      explain: i === 4 ? seed.tip : '«' + made.text + '» = ' + seed.naturalEs,
    };
  });
  const ranks = {};
  for (const t of made.tokens) {
    if (!ranks[t.lemma]) ranks[t.lemma] = frequencyRank(t.lemma);
  }
  const learnLesson = {
    schema: 'kelo-learn/lesson@1',
    id: seed.id,
    course: 'KELO English',
    section: 'Motor lingüístico · 20 primeras',
    title: seed.title,
    goal: 'Entender y reconocer: ' + made.text,
    lang: 'en-US',
    minutes: seed.minutes,
    hearts: 5,
    passMastery: 0.8,
    pace: 'rapid',
    source: 'kule/lesson@1',
    exercises: steps,
  };
  return {
    lessonId: seed.id,
    schemaVersion: 'kule/lesson@1',
    sourceReferences: ['NGSL-Spoken 1.2', 'kule-seed:' + seed.id],
    context: seed.contextEs,
    mainSentence: made.text,
    translations: { natural: seed.naturalEs, status: 'reviewed-author' },
    tokens: made.tokens,
    frequencyRanks: ranks,
    externalVocabulary: made.tokens.filter(t => NOUNS[t.lemma]?.externalToNgsl).map(t => t.lemma),
    phonetics: { status: 'unavailable', reason: 'CMUdict no está incorporado. No se inventa la pronunciación.' },
    microTips: [{ text: seed.tip, status: 'reviewed-author' }],
    masteryRequirements: { passMastery: 0.8, helpCountsAsMastery: false },
    validation: { status: 'reviewed-author', grammar: true, semantic: true, linguistSigned: false },
    learnLesson,
  };
}

export function listSeedIds() {
  return SEEDS.map(s => s.id);
}
