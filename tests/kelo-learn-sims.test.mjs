// Phase 4: conversation simulators (WhatsApp, call, customer service, negotiation): validation and grading.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { getExercise, validateLesson, simulate, checkSim, matchTurn, createRunner } from '../packages/kelo-learn/src/index.js';

const read = id => JSON.parse(readFileSync(new URL('../site/academy/learn/lessons/' + id + '.json', import.meta.url), 'utf8'));
const hotel = read('hotel-llamada-whatsapp'), ventas = read('ventas-cierre-whatsapp');
const byQuality = (ex, q) => ex.turns.map(t => t.replies.findIndex(r => r.quality === q));
const SIMS = ['chat-sim', 'call-sim', 'service-sim', 'negotiation-sim'];

test('both lessons validate and use all 4 simulators (English and Ventas)', () => {
  for (const l of [hotel, ventas]) {
    assert.deepEqual(validateLesson(l), [], l.id);
    for (const t of SIMS) assert.ok(l.exercises.some(e => e.type === t), l.id + ' ' + t);
  }
  assert.equal(hotel.lang, 'en-US'); assert.equal(ventas.course, 'Ventas prácticas');
});

test('meter sims: only the best path reaches every target', () => {
  for (const ex of [...hotel.exercises, ...ventas.exercises].filter(e => e.meters)) {
    assert.equal(checkSim(ex, byQuality(ex, 'best')).correct, true, ex.id + ' best');
    assert.equal(checkSim(ex, byQuality(ex, 'ok')).correct, false, ex.id + ' ok');
    assert.equal(checkSim(ex, byQuality(ex, 'bad')).correct, false, ex.id + ' bad');
    assert.equal(checkSim(ex, [0]).correct, false, 'unfinished conversation');
  }
  const neg = hotel.exercises.find(e => e.id === 'salida-tarde');
  assert.deepEqual(simulate(neg, byQuality(neg, 'best')).values, { price: 20, rel: 70 });
  assert.match(checkSim(neg, byQuality(neg, 'best')).feedback, /meta ≤ 20/);
});

test('chat sim without meters needs the best reply each turn', () => {
  const chat = hotel.exercises.find(e => e.type === 'chat-sim');
  assert.equal(getExercise('chat-sim').check(chat, byQuality(chat, 'best')).correct, true);
  assert.equal(getExercise('chat-sim').check(chat, [0, 1]).correct, false);
});

test('call sim accepts spoken or typed answers by keywords or similarity', () => {
  const call = hotel.exercises.find(e => e.type === 'call-sim');
  assert.equal(matchTurn(call.turns[0], "Hi, I'd like a room for two nights please"), true);
  assert.equal(matchTurn(call.turns[0], 'I would like to book a room for 2 nights'), true);
  assert.equal(matchTurn(call.turns[0], 'Hello'), false);
  assert.equal(matchTurn(call.turns[2], 'I will arrive at 6'), true);
  const es = ventas.exercises.find(e => e.type === 'call-sim');
  assert.equal(matchTurn(es.turns[1], '¿Cuántas citas perdéis a la semana?'), true, 'accents ignored');
  const r = getExercise('call-sim').check(call, ['Hello', 'My name is Ana', 'six']);
  assert.equal(r.correct, false); assert.match(r.feedback, /dos noches/);
});

test('validation catches broken simulations', () => {
  const v = ex => getExercise(ex.type).validate(ex).join('\n');
  assert.match(v({ type: 'service-sim', turns: [] }), /meters/);
  assert.match(v({ type: 'chat-sim', turns: [{ them: 'a', replies: [{ text: 'x', quality: 'ok', reply: 'r' }, { text: 'y', quality: 'bad', reply: 'r' }] }, { them: 'b', replies: [{ text: 'x', quality: 'best', reply: 'r', effects: { ghost: 1 } }, { text: 'y', quality: 'bad', reply: 'r' }] }] }), /best[\s\S]*efecto desconocido/);
  assert.match(v({ type: 'call-sim', turns: [{ say: 'a', task: 't', model: 'hello', accept: [['bye']] }, { say: 'a', task: 't', model: 'm', accept: [['m']] }] }), /no cumple/);
});

test('runner plays a simulation lesson end to end', () => {
  const r = createRunner(ventas);
  while (!r.state().finished) {
    const ex = r.state().exercise;
    const a = ex.type === 'call-sim' ? ex.turns.map(t => t.model) : ex.turns ? byQuality(ex, 'best') : ex.type === 'flashcard' ? 'good' : { value: ex.answer, reason: ex.reason };
    assert.equal(r.submit(a).correct, true, ex.id); r.next();
  }
  assert.equal(r.summary().passed, true);
});
