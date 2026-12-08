// KULE fase 1: el CSV oficial no se altera, la gramática cumple los casos pedidos
// y las 20 semillas salen como lecciones jugables de kelo-learn.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { importNgslCsv, originalCsvBytes, loadNgsl, frequencyRank, realize, validateSentence, generateLesson, listSeedIds, generationReport, scoreSentence, KELO } from '../packages/kelo-language/src/index.mjs';
import { validateLesson } from '../packages/kelo-learn/src/index.js';

test('NGSL-Spoken 1.2: 721 filas, sin duplicados, sin estadísticas inventadas', () => {
  const bytes = originalCsvBytes();
  assert.equal(createHash('sha256').update(bytes).digest('hex'), '07708940c50a07cac4f507fd1e87bdd50081d7b87713a66a99beb3c8c4d11ac8');
  const fresh = importNgslCsv(bytes.toString('utf8'));
  const saved = loadNgsl();
  assert.equal(fresh.dataRows, 721);
  assert.equal(fresh.withStatistics, 720);
  assert.deepEqual(fresh.missingRanks, [337]);
  assert.equal(fresh.defects, 1);
  assert.equal(fresh.entries.at(-1).rawLemma, 'TRUE');
  assert.equal(fresh.entries.at(-1).rank, null);
  assert.equal(fresh.entries[0].lemma, 'be');
  assert.equal(fresh.entries[0].rank, 1);
  assert.equal(JSON.stringify(fresh.entries), JSON.stringify(saved.entries));
  assert.equal(frequencyRank('want'), 59);
  assert.equal(frequencyRank('english'), null);
  assert.equal(frequencyRank('TRUE'), null);
});

test('realiza las transformaciones pedidas y rechaza los errores de forma', () => {
  const spec = { subject: 'she', predicate: 'want', complement: { type: 'infinitive', lemma: 'work' }, tense: 'present', polarity: 'positive', sentenceType: 'declarative' };
  assert.equal(realize(spec).text, 'She wants to work.');
  assert.equal(realize({ ...spec, polarity: 'negative' }).text, "She doesn't want to work.");
  assert.equal(realize({ ...spec, sentenceType: 'yesNo' }).text, 'Does she want to work?');
  assert.equal(realize({ ...spec, tense: 'past' }).text, 'She wanted to work.');
  assert.equal(realize({ ...spec, tense: 'past', sentenceType: 'yesNo' }).text, 'Did she want to work?');
  assert.equal(realize({ ...spec, tense: 'presentPerfect' }).text, 'She has wanted to work.');
  assert.equal(realize({ subject: 'she', predicate: 'work', complement: null, tense: 'goingTo', polarity: 'positive', sentenceType: 'declarative' }).text, 'She is going to work.');
  for (const bad of ['She want to work.', 'Does she wants to work?', "She didn't wanted to work."]) {
    const result = validateSentence(bad);
    assert.equal(result.ok, false, bad);
    assert.ok(result.code === 'agreement' || result.code === 'aux-form', bad + ' ' + result.code);
  }
});

test('rechaza beber una mesa y acepta beber agua', () => {
  const water = realize({ subject: 'i', predicate: 'want', complement: { type: 'infinitive', lemma: 'drink', object: { lemma: 'water' } }, tense: 'present', polarity: 'positive', sentenceType: 'declarative' });
  assert.equal(water.text, 'I want to drink water.');
  const table = validateSentence('I want to drink a table.');
  assert.equal(table.ok, false);
  assert.equal(table.code, 'semantic-mismatch');
});

test('el diccionario contextual no usa una sola traducción para want', () => {
  const she = realize({ subject: 'she', predicate: 'want', complement: { type: 'infinitive', lemma: 'work' }, tense: 'present', polarity: 'positive', sentenceType: 'declarative' });
  const me = realize({ subject: 'i', predicate: 'want', complement: { type: 'infinitive', lemma: 'work' }, tense: 'present', polarity: 'positive', sentenceType: 'declarative' });
  assert.equal(she.tokens.find(t => t.lemma === 'want').gloss, 'quiere');
  assert.equal(me.tokens.find(t => t.lemma === 'want').gloss, 'quiero');
  const lesson = generateLesson({ lessonId: 'kule-11' });
  assert.equal(KELO.explainWord(lesson, 'because').gloss, 'porque');
  assert.equal(lesson.mainSentence, 'I want to work because I need money.');
});

test('20 lecciones revisadas, jugables, sin pronunciación inventada', () => {
  assert.equal(listSeedIds().length, 20);
  const seen = new Set();
  for (const id of listSeedIds()) {
    const lesson = generateLesson({ lessonId: id });
    assert.equal(validateLesson(lesson.learnLesson).length, 0, id);
    assert.equal(lesson.validation.linguistSigned, false);
    assert.equal(lesson.phonetics.status, 'unavailable');
    assert.equal(lesson.learnLesson.course, 'KELO English');
    seen.add(lesson.mainSentence);
  }
  assert.equal(seen.size, 20);
  assert.equal(generateLesson({ seed: 1001 }).lessonId, 'kule-01');
});

test('la reutilización sube la puntuación y el lote masivo supera 10.000 candidatos', () => {
  const reused = scoreSentence({ lemmas: ['want', 'work'], knownLemmas: ['want', 'work'], frequency: 0.5, utility: 0.5 });
  const fresh = scoreSentence({ lemmas: ['want', 'work'], knownLemmas: [], frequency: 0.5, utility: 0.5 });
  assert.ok(reused.total > fresh.total);
  const report = generationReport();
  assert.ok(report.candidates >= 10000, String(report.candidates));
  assert.ok(report.accepted > 0);
  assert.ok(report.rejected > report.accepted);
  assert.equal(report.published, 0);
});
