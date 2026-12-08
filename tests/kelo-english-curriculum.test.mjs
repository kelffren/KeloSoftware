/**
 * Valida content/kelo-english/curriculum.json (esquema kelo-english/curriculum@1).
 * Qué comprueba: 100 capítulos en orden, 3–6 lecciones cada uno, tipos de ejercicio del catálogo,
 * que los tipos «disponible» existan de verdad en @kelo/learn, cadencia de 3 s por lección,
 * horas acumuladas crecientes, que el contenido existente citado exista en el repo y que el JSON
 * esté sincronizado con su fuente (content/kelo-english/chapters.txt + scripts/build-kelo-english-curriculum.py).
 * Ejecutar: node --test tests/kelo-english-curriculum.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, mkdtempSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { hasExercise } from '../packages/kelo-learn/src/index.js';

const FILE = 'content/kelo-english/curriculum.json';
const data = JSON.parse(readFileSync(FILE, 'utf8'));
const catalog = new Map(data.exerciseCatalog.map(e => [e.type, e.status]));

test('cabecera y reglas de cadencia', () => {
  assert.equal(data.schema, 'kelo-english/curriculum@1');
  assert.equal(data.decisionCadenceSec, 3);
  assert.equal(data.cadenceRules.feedbackMaxSec, 0.5);
  assert.ok(data.cadenceRules.maxAudioBeforeActionSec <= 3);
  assert.ok(data.cadenceRules.exceptions.length >= 2);
  assert.equal(data.levels.length, 10);
  assert.ok(data.userEvidence.helped.length && data.userEvidence.didNotHelp.length);
  assert.equal(data.retentionSystem.dailyHabit.minimumMinutes, 10);
});

test('100 capítulos completos y en orden', () => {
  assert.equal(data.chapters.length, 100);
  let prevHours = 0; const ids = new Set();
  data.chapters.forEach((c, i) => {
    assert.equal(c.n, i + 1);
    assert.equal(c.unit, Math.floor(i / 10) + 1);
    for (const f of ['title', 'situation', 'canDo', 'grammar', 'pronunciation', 'speakingTask', 'cliffhanger']) assert.ok(c[f], `${c.id}: falta ${f}`);
    assert.ok(c.corePhrases.length >= 1, `${c.id}: sin frases`);
    assert.ok(c.inputClip.subtitles && c.inputClip.actionAfterEachCut, `${c.id}: sin clip subtitulado`);
    assert.equal(c.vocabulary.count, c.vocabulary.words.length);
    if (c.kind === 'contenido') assert.ok(c.vocabulary.count >= 5, `${c.id}: vocabulario corto`);
    assert.ok(c.lessons.length >= 3 && c.lessons.length <= 6, `${c.id}: ${c.lessons.length} lecciones`);
    assert.ok(c.cumulativeHours > prevHours); prevHours = c.cumulativeHours;
    assert.equal(c.kind === 'jefe', c.n % 10 === 0);
    for (const l of c.lessons) {
      assert.ok(!ids.has(l.id), `id repetido ${l.id}`); ids.add(l.id);
      assert.ok(l.minutes > 0 && l.minutes <= 15);
      assert.equal(l.cadencia.targetSecPerDecision, 3);
      assert.ok(l.cadencia.estimatedDecisions > 0 && l.cadencia.pattern);
      assert.ok(l.talkAloud.steps >= 1, `${l.id}: sin paso en voz alta`);
      for (const t of l.exerciseTypes) assert.ok(catalog.has(t), `${l.id}: tipo desconocido ${t}`);
      for (const t of l.fallbackTypes) assert.equal(catalog.get(t), 'disponible', `${l.id}: respaldo no disponible ${t}`);
    }
    for (const ref of c.existingContent) assert.ok(existsSync(ref.split(' ')[0]), `${c.id}: no existe ${ref}`);
  });
  assert.equal(data.totals.lessons, ids.size);
});

test('el capítulo 1 da una victoria en 2 minutos', () => {
  const first = data.chapters[0].lessons[0];
  assert.equal(first.role, 'primera-victoria');
  assert.ok(first.minutes <= 2);
});

test('los tipos marcados como disponibles existen en @kelo/learn', () => {
  for (const [type, status] of catalog) if (status === 'disponible') assert.ok(hasExercise(type), `${type} no está registrado en kelo-learn`);
});

test('curriculum.json está sincronizado con chapters.txt', () => {
  const out = join(mkdtempSync(join(tmpdir(), 'kec-')), 'c.json');
  execFileSync('python3', ['scripts/build-kelo-english-curriculum.py', 'content/kelo-english/chapters.txt', out]);
  assert.deepEqual(JSON.parse(readFileSync(out, 'utf8')), data, 'Regenera: python3 scripts/build-kelo-english-curriculum.py content/kelo-english/chapters.txt ' + FILE);
});
