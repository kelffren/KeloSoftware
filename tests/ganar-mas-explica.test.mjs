// Auditor pedagógico de «Inglés para Ganar Más» (corrección del fundador 2026-12-10):
// explicar primero, preguntar después. Ningún paso de pregunta puede usar vocabulario no explicado.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DAYS, examQuestions, personalizeDay } from '../site/academy/ganar-mas-days.mjs';
import { DAY_TEACH, GLOSS, JARGON, LESSON_ORDER, auditCourse, explainPhrase } from '../site/academy/ganar-mas-explica.mjs';

test('auditor pedagógico: 0 violaciones en los 30 días (voz, Decide y examen incluidos)', () => {
  assert.deepEqual(auditCourse(DAYS, examQuestions), []);
});

test('el auditor caza una pregunta con vocabulario sin explicar (no es un sello vacío)', () => {
  const broken = DAYS.map(d => d.n === 1
    ? { ...d, decision: { ...d.decision, options: ['It is raining.', d.decision.options[1], d.decision.options[2]] } }
    : d);
  const v = auditCourse(broken, examQuestions);
  assert.ok(v.some(x => x.includes('raining')), v.join('\n'));
});

test('las 150 frases se deconstruyen completas: significado y sonido en cada bloque', () => {
  let phrases = 0;
  for (const d of DAYS) for (const [en, es] of d.phrases) {
    phrases++;
    const x = explainPhrase(en, es);
    assert.ok(x.blocks.length >= 1, `día ${d.n} «${en}»`);
    for (const b of x.blocks) assert.ok(b.es && b.sound, `día ${d.n} bloque «${b.en}»`);
    assert.ok(x.literal && x.soundLine, `día ${d.n} literal/sonido`);
  }
  assert.equal(phrases, 150);
});

test('día 1, el ejemplo del fundador: how/can/help/you explicados pieza por pieza', () => {
  const x = explainPhrase('Hello! How can I help you today?', '¡Hola! ¿Cómo puedo ayudarle hoy?');
  const byWord = Object.fromEntries(x.blocks.map(b => [b.en.toLowerCase(), b]));
  assert.match(byWord.how.es, /cómo/);
  assert.match(byWord.can.es, /puedo/);
  assert.ok(byWord.can.note, 'can explica el por qué (ofrecer ayuda con cortesía)');
  assert.match(byWord.help.es, /ayudar/);
  assert.match(byWord.you.es, /usted|te/);
  assert.equal(byWord.today.sound, 'tu-DÉI');
});

test('cada día: por qué en su vida, plantilla con huecos y ejemplos, cero jerga', () => {
  for (const d of DAYS) {
    const t = DAY_TEACH[d.n];
    assert.ok(t, `día ${d.n} enseñanza`);
    const words = t.why.split(/\s+/).length;
    assert.ok(words >= 25 && words <= 70, `día ${d.n} por qué: ${words} palabras`);
    assert.ok(t.template.hueco.includes('[') || t.template.hueco.length > 12, `día ${d.n} hueco`);
    assert.ok(t.template.examples.length >= 2, `día ${d.n} ejemplos armados`);
    assert.ok(t.orden.length > 40, `día ${d.n} por qué del orden`);
    const screen = JSON.stringify(t).toLowerCase();
    for (const j of JARGON) assert.ok(!screen.includes(j), `día ${d.n} jerga «${j}»`);
  }
});

test('el glosario cubre todo el vocabulario de las frases (200 palabras)', () => {
  const vocab = new Set();
  for (const d of DAYS) for (const [en] of d.phrases)
    en.toLowerCase().replace(/[^a-z' ]/g, ' ').split(/\s+/).forEach(w => w && vocab.add(w));
  for (const w of vocab) assert.ok(GLOSS[w], `«${w}» sin explicación en el glosario`);
});

test('orden de la lección en el reproductor: explicar antes que preguntar', () => {
  assert.deepEqual(LESSON_ORDER, ['gancho', 'frases', 'deconstruccion', 'estructura', 'comprension', 'voz', 'andamio', 'decide', 'examen', 'listo']);
  const player = readFileSync(new URL('../site/academy/ganar-mas-player.mjs', import.meta.url), 'utf8');
  const flow = ['stepListen()', 'stepDeconstruct(0)', 'stepStructure()', 'stepSoft(0)', 'stepVoice()', 'stepGap()', 'stepDecide()', 'stepExam()'];
  // Cada paso llama al siguiente en ese orden (la cadena de CTA del reproductor).
  for (const call of flow) assert.ok(player.includes(call), `falta ${call}`);
  assert.ok(player.includes("cta(last ? 'Ver la estructura'"), 'deconstrucción → plantilla');
  assert.ok(player.includes("cta('Practicar sin reloj', () => stepSoft(0))"), 'plantilla → comprensión suave');
  assert.ok(player.includes('rescue ? stepExam() : stepGap()'), 'voz → andamio (rescate de examen aparte)');
  assert.ok(player.includes("cta('Entendido · seguir al examen', () => stepExam())"), 'decide → examen');
  assert.ok(!player.includes('a decidir\')') && !player.includes('Ya las escuché: a decidir'), 'nunca más escuchar → decidir directo');
});

test('personalizado: nombre y país se explican como pieza propia, sin llaves en pantalla', () => {
  const d = personalizeDay(DAYS[1], null);
  const x = explainPhrase(d.phrases[0][0], d.phrases[0][1]);
  assert.ok(!JSON.stringify(x).includes('{name}'));
  assert.ok(x.blocks.some(b => b.proper), 'Alex explicado como nombre propio');
});

import { EPISODES, THEMES, STEP_SCENE, KELFFREN, ACTS, actOf } from '../site/academy/ganar-mas-cine.mjs';

test('capa cinematográfica: temporada completa con arco, personajes y anticipación', () => {
  assert.equal(Object.keys(EPISODES).length, 30);
  for (const d of DAYS) {
    const ep = EPISODES[d.n];
    assert.ok(ep.title && ep.open.length > 40 && ep.cliff.length > 30, `ep ${d.n} apertura/anticipación`);
    assert.ok(ep.who && ep.ok && ep.fail, `ep ${d.n} personaje y consecuencias`);
    assert.ok(THEMES[ep.theme]?.slug, `ep ${d.n} escena visual`);
  }
  // Continuidad real: los personajes vuelven, no son decoración de un día.
  const story = Object.values(EPISODES).map(e => e.who + e.open + e.cliff).join(' ') + Object.values(STEP_SCENE).map(x => x.line).join(' ');
  for (const who of ['Mrs. Johnson', 'Mr. Carter', 'Mr. Brooks', 'Ana', 'Kelffren'])
    assert.ok(story.split(who).length > 3, `${who} vuelve en la temporada`);
  assert.deepEqual(ACTS.map(a => a.to), [7, 14, 21, 30], 'finales de acto en los hitos');
  assert.equal(actOf(30).name, 'Acto 4 · Ganar más');
  for (const step of ['escena', 'frases', 'piezas', 'plantilla', 'comprueba', 'habla', 'practica', 'decide', 'examen', 'listo']) {
    assert.ok(STEP_SCENE[step]?.line, `Kelffren reacciona en ${step}`);
    assert.ok(KELFFREN[STEP_SCENE[step].face]?.includes('kelffren-alfa/expresiones-lite/'), `asset real en ${step}`);
  }
});

test('turnos táctiles con dos opciones distintas en las 150 frases y 30 episodios', async () => {
  const {wordTurns, voiceTurns, exampleTurns} = await import('../site/academy/ganar-mas-turnos.mjs');
  for (const day of DAYS) {
    const d = personalizeDay(day, null);
    const examples = DAY_TEACH[d.n].template.examples;
    const rounds = [exampleTurns(examples), voiceTurns(d.voice)];
    for (const [en,es] of d.phrases) {
      const turns = wordTurns(explainPhrase(en, es).blocks);
      rounds.push(turns.length ? turns : voiceTurns(en));
    }
    for (const turns of rounds) {
      assert.ok(turns.length >= 2 && turns.length <= 3, 'Día ' + d.n);
      for (const t of turns) {
        assert.ok(t.prompt.trim() && t.answer.trim() && t.other.trim());
        assert.notEqual(t.answer.toLowerCase(), t.other.toLowerCase());
      }
    }
    for (const t of rounds[0]) assert.ok(examples.some(([en]) => en === t.prompt.replace('____',t.answer)));
    for (const t of rounds[1]) assert.equal(t.prompt.replace('____',t.answer),d.voice);
  }
});
