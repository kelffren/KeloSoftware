// Pruebas del lote P0 de fiabilidad de KeloLingo: node --test tests/kelolingo-p0.test.mjs
// 1) «Ordena la frase» muestra palabras y se valida  2) sin corazones no se completa la lección
// 3) ?rpgapi= con lista permitida  4) enlaces RPG/aviso/dock en móvil  5) audio de la biblioteca (manifiesto real)
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import * as E from '../site/lingo/engine.mjs';
import * as R from '../site/lingo/render.mjs';
import { ALL_EXERCISES, ALL_LESSONS, checkAnswer } from '../site/lingo/content.mjs';
import { resolveRpgApi, OFFICIAL_RPG_API } from '../site/lingo/rpg-api.mjs';
import { parseManifest, lookupAudio, speak } from '../site/lingo/audio.mjs';

const read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const ORDERS = ALL_EXERCISES.filter(e => e.type === 'ORDER');

test('ORDER: las frases de cada lección muestran el texto de cada palabra y se pueden resolver', () => {
  assert.equal(ORDERS.length, await_course().units.flatMap(u => u.lessons).length);
  for (const ex of ORDERS) {
    const html = R.exerciseHTML(ex, {});
    const pool = [...html.matchAll(/data-action="pick-token" data-token="(\d+)">([^<]+)<\/button>/g)];
    assert.equal(pool.length, ex.tokens.length, ex.id + ': una ficha por palabra');
    for (const [, i, text] of pool) assert.equal(text, R.esc(ex.tokens[Number(i)]), ex.id + ': ficha con su palabra');
    // Resolver en orden: tomar cada palabra de la respuesta
    const words = ex.answer.replace(/[?.!,]/g, '').split(' ');
    const used = []; 
    for (const w of words) { const i = ex.tokens.findIndex((t, k) => t === w && !used.includes(k)); assert.ok(i >= 0, ex.id + ' falta ' + w); used.push(i); }
    assert.ok(checkAnswer(ex, used), ex.id + ': orden correcto acepta');
    assert.ok(!checkAnswer(ex, [...used].reverse()) || words.join(' ') === [...words].reverse().join(' '), ex.id + ': orden inverso rechaza');
    // Tras colocar la primera ficha: sale del pool y aparece en la respuesta con su texto
    const html2 = R.exerciseHTML(ex, { order: [used[0]] });
    assert.equal([...html2.matchAll(/data-action="pick-token"/g)].length, ex.tokens.length - 1);
    assert.match(html2, new RegExp('data-action="unpick-token" data-token="' + used[0] + '">' + R.esc(ex.tokens[used[0]]) + '<'));
  }
});

test('sin corazones la sesión NO completa la lección (motor + main.mjs)', () => {
  assert.equal(E.sessionOutcome({ outOfHearts: true, errors: 0 }).complete, false);
  assert.equal(E.sessionOutcome({ outOfHearts: false, errors: 2 }).complete, true);
  assert.equal(E.sessionOutcome({ outOfHearts: false, errors: 0 }).perfect, true);
  const main = read('site/lingo/main.mjs');
  const finish = main.slice(main.indexOf('function finishSession'));
  assert.ok(finish.indexOf('sessionOutcome') > 0 && finish.indexOf('sessionOutcome') < finish.indexOf('E.completeLesson'), 'la guarda va antes de completeLesson');
  // Estado: perder todos los corazones en la lección 1 no la marca hecha
  const s = E.freshState();
  for (let i = 0; i < 5; i++) E.recordAnswer(s, ALL_EXERCISES[5], false, { practice: false, now: new Date() });
  assert.equal(s.hearts, 0);
  assert.ok(!s.lessonsDone[ALL_LESSONS[0].id]);
});

test('seguridad: ?rpgapi= solo acepta el servidor oficial o localhost', () => {
  const D = OFFICIAL_RPG_API;
  assert.equal(resolveRpgApi('', D), D);
  assert.equal(resolveRpgApi('?rpgapi=https://evil.example', D), D);
  assert.equal(resolveRpgApi('?rpgapi=https://kelo-software-inbox.onrender.com.evil.io', D), D);
  assert.equal(resolveRpgApi('?rpgapi=https://kelo-software-inbox.onrender.com@evil.io', D), D);
  assert.equal(resolveRpgApi('?rpgapi=http://evil.example', D), D);
  assert.equal(resolveRpgApi('?rpgapi=http://localhost.evil.io', D), D);
  assert.equal(resolveRpgApi('?rpgapi=//evil.io', D), D);
  assert.equal(resolveRpgApi('?rpgapi=http://localhost:3000', D), 'http://localhost:3000');
  assert.equal(resolveRpgApi('?rpgapi=http://127.0.0.1:8080/', D), 'http://127.0.0.1:8080');
  assert.equal(resolveRpgApi('?rpgapi=' + D + '/', D), D);
  assert.match(read('site/lingo/rpg-chest.mjs'), /resolveRpgApi\(location\.search/);
  assert.doesNotMatch(read('site/lingo/rpg-chest.mjs'), /\^https:/);
});

test('móvil: sin botones fijos RPG en index, aviso del Árbol por encima del pie y dock único en Academy', () => {
  const idx = read('site/lingo/index.html');
  assert.doesNotMatch(idx, /position:fixed/);
  assert.match(R.homeHTML(E.freshState(), (await_course()), new Date()), /kl-rpg-links[\s\S]*rpg\/\?tab=jefes[\s\S]*rpg\/\?tab=maestria/);
  assert.match(read('site/kelo-arbol-bus.js'), /top:var\(--kelo-toast-top,/);
  assert.match(read('site/lingo/juice.css'), /bottom: auto !important/);
  assert.match(read('site/academy/kelo-lingo.mjs'), /lingo\/\?embed=1/);
  assert.match(read('site/lingo/kelolingo.css'), /\.kl-embedded \.kl-nav\{order:1/);
});
function await_course() { return globalThis.__course; }

test('audio: el manifiesto real se interpreta y los archivos existen; sin archivo cae a la voz del dispositivo', async () => {
  const data = JSON.parse(read('site/kelo-audio/manifest.json'));
  const parsed = parseManifest(data);
  assert.ok(parsed.words.size >= 700, 'palabras del manifiesto: ' + parsed.words.size);
  assert.equal(lookupAudio(parsed, 'be'), 'en/be.mp3');
  assert.equal(lookupAudio(parsed, 'Be!'), 'en/be.mp3');
  const first = Object.values(data.words)[0];
  assert.equal(lookupAudio(parsed, first.phrase), first.audio.enPhrase.path, 'frases del manifiesto');
  assert.ok(existsSync(new URL('../site/kelo-audio/' + lookupAudio(parsed, 'be'), import.meta.url)));
  assert.equal(lookupAudio(parsed, 'zzz no existe'), null);
  assert.equal(lookupAudio(null, 'be'), null);
  // formato antiguo en lista sigue funcionando
  assert.equal(lookupAudio(parseManifest([{ slug: 'hola', file: 'en/hola.mp3' }]), 'hola'), 'en/hola.mp3');
  // speak con ventana simulada
  const played = []; let spoke = 0;
  const win = {
    fetch: async () => ({ ok: true, json: async () => data }),
    Audio: class { constructor(u) { this.src = u; } pause() {} async play() { played.push(this.src); } },
    SpeechSynthesisUtterance: class { constructor(t) { this.text = t; } },
    speechSynthesis: { getVoices: () => [], cancel() {}, speak(u) { spoke++; u.onend?.(); }, addEventListener() {} },
    setTimeout,
  };
  assert.equal(await speak(win, 'be'), true);
  assert.match(played[0], /kelo-audio\/en\/be\.mp3$/);
  assert.equal(spoke, 0, 'con archivo no se usa TTS');
  await speak(win, first.phrase); assert.match(played[1], /en\/be-phrase\.mp3$/);
  assert.equal(await speak(win, 'good evening my friend'), true);
  assert.equal(spoke, 1, 'sin archivo se usa TTS');
});

// Datos compartidos para la prueba de home
import { COURSE } from '../site/lingo/content.mjs';
globalThis.__course = COURSE;
