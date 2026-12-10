// KELO Meet × Global Rooms: lógica pura de la interfaz del intérprete.
// Cubre la máquina de estados de modo (exclusividad natural/traducida), la
// cola de subtítulos, las insignias nacidas solo de eventos reales, la
// tarjeta de Assisted English, el protocolo del DataChannel y los marcadores
// de integración en las tres páginas de llamada de Meet.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  ModeStateMachine, SubtitleQueue, BadgeStore, AssistedCard, SeqCounter,
  resolveRoomMode, buildModeMessage, buildInterventionMessage,
  encodeMessage, decodeMessage, modelDownloadNotice, savePhrase, loadPhrases,
  INTERVENTIONS_CHANNEL, ENGINE_STATES, MODEL_DOWNLOAD_MB,
} from '../site/meet-interpreter.mjs';

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');

test('exclusividad: natural y traducida nunca coexisten; micPathLive deriva del modo', () => {
  const m = new ModeStateMachine({});
  assert.equal(m.audioMode, 'natural');
  assert.equal(m.micPathLive, true);
  m.toggleAudio();
  assert.equal(m.audioMode, 'translated');
  assert.equal(m.micPathLive, false);
  m.toggleAudio();
  assert.equal(m.audioMode, 'natural');
  assert.equal(m.micPathLive, true);
  assert.throws(() => m.setAudioMode('both'));
  assert.throws(() => m.setRoomMode('fiesta'));
});

test('modos de sala: english-only fuerza destino EN, universal usa el idioma del par, assisted es natural + botón', () => {
  assert.deepEqual(resolveRoomMode('english-only'), { audioMode: 'translated', target: 'fixed', fixedTarget: 'en', assisted: false });
  const en = new ModeStateMachine({ roomMode: 'english-only', speakLang: 'es' });
  assert.equal(en.audioMode, 'translated');
  assert.equal(en.targetFor('es'), 'en');
  const uni = new ModeStateMachine({ roomMode: 'universal', speakLang: 'es' });
  assert.equal(uni.targetFor('en'), 'en');
  assert.equal(uni.targetFor(null), 'en');
  const as = new ModeStateMachine({ roomMode: 'assisted' });
  assert.equal(as.audioMode, 'natural');
  assert.equal(as.micPathLive, true);
  assert.equal(as.assistedAvailable, true);
  assert.equal(as.engineNeeded, true);
  const nat = new ModeStateMachine({ roomMode: 'natural' });
  assert.equal(nat.engineNeeded, false);
});

test('cola de subtítulos: el final sustituye al parcial, máximo acotado y caducidad', () => {
  const q = new SubtitleQueue({ maxFinal: 2, ttlMs: 1000 });
  q.setPartial({ speaker: 'Tú', text: 'hola…', at: 100 });
  assert.equal(q.list(150).partial.text, 'hola…');
  q.addFinal({ speaker: 'Tú', text: 'hola', at: 200 });
  assert.equal(q.list(250).partial, null);
  q.addFinal({ speaker: 'Ana', text: 'hello', at: 300 });
  q.addFinal({ speaker: 'Ana', text: 'hi again', at: 400 });
  const l = q.list(450);
  assert.equal(l.finals.length, 2);
  assert.equal(l.finals[0].text, 'hello');
  assert.equal(q.list(5000).finals.length, 0, 'los finales caducan');
});

test('insignias: solo nacen de eventos reales; sin evento no hay insignia', () => {
  const b = new BadgeStore();
  assert.equal(b.badgeFor('peer1'), null);
  b.setMode('peer1', 'translated');
  assert.equal(b.badgeFor('peer1'), 'VOZ TRADUCIDA');
  b.setMode('peer1', 'natural');
  assert.equal(b.badgeFor('peer1'), 'VOZ NATURAL');
  assert.equal(b.setMode('peer1', 'inventado'), null);
  assert.equal(b.badgeFor('peer1'), 'VOZ NATURAL', 'un modo inválido no pisa el real');
  b.fromIntervention('peer2', { mode: 'translated' });
  assert.equal(b.badgeFor('peer2'), 'VOZ TRADUCIDA');
  b.clear('peer1');
  assert.equal(b.badgeFor('peer1'), null);
});

test('tarjeta Assisted: escuchar → procesar → frase lista → guardar una sola vez', () => {
  const c = new AssistedCard();
  assert.equal(c.canSave, false);
  c.begin();
  assert.equal(c.state, 'listening');
  c.processing();
  assert.equal(c.state, 'processing');
  c.setSentence({ source: 'No sé cómo explicar esto', target: "I don't know how to explain this" });
  assert.equal(c.state, 'ready');
  assert.equal(c.canSave, true);
  const saved = c.save(123);
  assert.deepEqual(saved, { source: 'No sé cómo explicar esto', target: "I don't know how to explain this", at: 123 });
  assert.equal(c.save(124), null, 'no se guarda dos veces la misma frase');
  c.fail('sin micrófono');
  assert.equal(c.state, 'error');
});

test('protocolo DataChannel: namespace, versión y validación estricta', () => {
  const m = new ModeStateMachine({ roomMode: 'universal', speakLang: 'es', listenLang: 'en' });
  const modeMsg = decodeMessage(encodeMessage(buildModeMessage(m, { name: 'Tú' })));
  assert.equal(modeMsg.kind, 'mode');
  assert.equal(modeMsg.audioMode, 'translated');
  assert.equal(modeMsg.listenLang, 'en');
  const iv = decodeMessage(encodeMessage(buildInterventionMessage({
    seq: new SeqCounter().issue(), mode: 'translated',
    sourceText: 'hola', translatedText: 'hello', sourceLang: 'es', targetLang: 'en',
  })));
  assert.equal(iv.kind, 'intervention');
  assert.equal(iv.translatedText, 'hello');
  assert.equal(decodeMessage('no es json'), null);
  assert.equal(decodeMessage('{"ns":"otro","v":1,"kind":"mode","audioMode":"natural"}'), null);
  assert.equal(decodeMessage('{"ns":"kelo-interventions","v":99,"kind":"mode","audioMode":"natural"}'), null);
  assert.equal(decodeMessage('{"ns":"kelo-interventions","v":1,"kind":"mode","audioMode":"fiesta"}'), null);
  assert.equal(decodeMessage('{"ns":"kelo-interventions","v":1,"kind":"desconocido"}'), null);
  assert.equal(INTERVENTIONS_CHANNEL, 'kelo-interventions');
});

test('aviso de descarga: informa del tamaño antes de bajar modelos (~178 MB)', () => {
  const notice = modelDownloadNotice();
  assert.match(notice, /178 MB/);
  assert.equal(MODEL_DOWNLOAD_MB, 178);
  for (const s of ['Preparando motor', 'Descargando modelo', 'Escuchando', 'Traduciendo', 'Generando voz', 'Transmitiendo', 'Modo no disponible'])
    assert.ok(ENGINE_STATES.includes(s), 'estado real: ' + s);
});

test('guardar frase para practicar: mismo formato que la página de salas', () => {
  const store = new Map();
  const storage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) };
  savePhrase({ source: 'gracias', target: 'thank you', at: 7 }, storage);
  const phrases = loadPhrases(storage);
  assert.equal(phrases.length, 1);
  assert.equal(phrases[0].target, 'thank you');
  assert.equal(savePhrase({ target: '' }, storage).length, 1, 'frase vacía no se guarda');
});

test('copias del módulo puro idénticas en site/ y public/ (Pages y Render sirven la misma lógica)', () => {
  assert.equal(read('public/meet-interpreter.mjs'), read('site/meet-interpreter.mjs'));
});

test('las tres páginas de Meet llevan la interfaz sin perder sus marcadores históricos', () => {
  for (const path of ['site/meet.html', 'public/meet.html', 'public/meet-mesh.html']) {
    const html = read(path);
    for (const marker of ['interpToggle', 'VOZ NATURAL', 'roomModeSel', 'listenLangSel', 'assistBtn', 'Tu frase', 'keloChip', 'keloSubs',
      "createDataChannel('kelo-interventions')", "from './meet-interpreter.mjs'", 'Fase 3'])
      assert.ok(html.includes(marker), path + ' lleva ' + marker);
    assert.match(html, /Reintentar unirme/, path + ' conserva el reintento de unirse');
  }
  // La descarga perezosa: el motor solo se importa dinámicamente desde el cableado.
  for (const path of ['site/meet.html', 'public/meet.html', 'public/meet-mesh.html']) {
    const html = read(path);
    assert.ok(html.includes("import(KELO_ENGINE_BASE+p)"), path + ' carga el motor de forma perezosa');
    assert.ok(!html.includes("import {LocalVoicePipeline}"), path + ' no carga el motor al entrar');
  }
});
