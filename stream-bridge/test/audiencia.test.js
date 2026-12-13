'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { Audiencia, RETOS, limpiarNombre, moderarTexto } = require('../src/audiencia');
const { parseManifest } = require('../src/muse-bridge');
const { filtroOverlay } = require('../src/overlay');
const { feederAudioArgs } = require('../src/lib');

function montar(extra = {}) {
  let t = Date.parse('2026-12-13T20:00:00Z');
  const guardado = [];
  const a = new Audiencia({
    now: () => t, rng: () => 0,
    persistir: (e) => guardado.push(e),
    contexto: () => ({
      enlaceNuevo: 'https://youtu.be/abc',
      opcionesVotacion: [{ id: 'v1', titulo: 'El banco' }, { id: 'v2', titulo: 'El doctor' }],
      ponerSiguiente: (id) => { a._siguiente = id; },
    }),
    voz: async () => ({ ok: false, motivo: 'sin voz en test' }),
    ...extra,
  });
  return { a, avanzar: (ms) => { t += ms; }, guardado };
}

test('banco de retos: mínimo 30, sin repetir hasta agotarlos', () => {
  assert.ok(RETOS.length >= 30);
  const { a } = montar();
  a.activar({});
  const vistos = new Set();
  for (let i = 0; i < RETOS.length; i++) { a.retoAhora({}); vistos.add(a.ronda.reto.id); }
  assert.equal(vistos.size, RETOS.length);
});

test('ronda completa: pregunta, respuestas, ganador, puntos y ranking', async () => {
  const { a, avanzar } = montar();
  assert.equal(a.estado().estado, 'apagado'); // por defecto apagado
  a.activar({ duracionMin: 60 });
  a.retoAhora({});
  const ok = a.ronda.reto.ok, mal = ok === 'a' ? 'b' : 'a';
  assert.equal((await a.mensajeChat({ usuario: 'Luis', texto: mal })).correcta, false);
  avanzar(5000);
  const r = await a.mensajeChat({ usuario: 'MariaNYC', texto: ok.toUpperCase() });
  assert.equal(r.correcta, true);
  assert.ok(r.puntos >= 100);
  // anti-spam: una respuesta por usuario y ronda
  assert.equal((await a.mensajeChat({ usuario: 'MariaNYC', texto: ok })).ok, false);
  avanzar(46000); a.tick();
  assert.equal(a.fase, 'resultado');
  assert.equal(a.ronda.ganador.nombre, 'MariaNYC');
  assert.equal(a.ranking(5)[0].nombre, 'MariaNYC');
  const spec = a.overlaySpec();
  assert.match(spec.tarjeta.lineas[0], /La frase que salva/);
  avanzar(13000); a.tick();
  assert.equal(a.fase, 'idle');
});

test('votación: el chat elige y la ganadora va de siguiente', async () => {
  const { a, avanzar } = montar();
  a.activar({}); a.votacionAhora();
  await a.mensajeChat({ usuario: 'Ana', texto: '2' });
  await a.mensajeChat({ usuario: 'Luis', texto: '2' });
  await a.mensajeChat({ usuario: 'Ana', texto: '1' }); // ya votó
  avanzar(46000); a.tick();
  assert.equal(a._siguiente, 'v2');
  assert.match(a.overlaySpec().tarjeta.titulo, /GANÓ/);
});

test('comandos: respuesta en overlay, sin Kick no escribe en chat, anti-spam', async () => {
  const { a } = montar();
  a.activar({});
  const r = await a.mensajeChat({ usuario: 'Ana', texto: '!nuevo' });
  assert.equal(r.ok, true); assert.equal(r.enChat, false);
  assert.match(r.respuesta, /youtu\.be/);
  assert.equal((await a.mensajeChat({ usuario: 'Ana', texto: '!puntos' })).ok, false); // rate-limit
  const apoyo = await a.mensajeChat({ usuario: 'Luis', texto: '!apoyo' });
  assert.match(apoyo.respuesta, /saludo con voz/);
});

test('alertas, meta, top supporter y tren de impulso', async () => {
  const { a, avanzar } = montar();
  a.configurar({ meta: { tipo: 'seguidores', objetivo: 2, actual: 0 } });
  a.evento({ tipo: 'follow', nombre: 'Ana' });
  assert.equal(a.alertaActual.tipo, 'follow');
  a.saltarAlerta();
  a.evento({ tipo: 'follow', nombre: 'Luis' });
  assert.equal(a.meta.actual, 2);
  assert.equal(a.meta.celebrada, true);
  a.saltarAlerta();
  a.evento({ tipo: 'tip', nombre: 'MariaNYC', cantidad: 10, mensaje: '¡Gracias Kelffren!' });
  assert.equal(a.topApoyo(5)[0].nombre, 'MariaNYC');
  assert.ok(a.tren.nivel >= 1);
  // La alerta no pisa el reto: durante la ronda espera en cola.
  a.saltarAlerta(); a.retoAhora({});
  a.evento({ tipo: 'sub', nombre: 'Pedro' });
  assert.equal(a.alertaActual, null);
  assert.equal(a.alertas.length, 1);
  avanzar(1000); a.tick();
  assert.equal(a.alertas.length, 1);
});

test('TTS moderado: insultos y enlaces no se leen ni se muestran', async () => {
  assert.equal(moderarTexto('mira https://spam.example'), null);
  assert.equal(moderarTexto('eres un idiota'), null);
  assert.equal(limpiarNombre('https://spam.example'), 'amigo de KELO');
  const { a } = montar();
  a.evento({ tipo: 'tip', nombre: 'Ana', cantidad: 50, mensaje: 'visita www.spam.com' });
  assert.equal(a.alertaActual.mensaje, null);
});

test('pausar y saltar alertas; autoapagado por duración', () => {
  const { a, avanzar } = montar();
  a.activar({ duracionMin: 1 });
  a.pausarAlertas(true);
  a.evento({ tipo: 'follow', nombre: 'Ana' });
  assert.equal(a.alertaActual, null);
  a.pausarAlertas(false); a.tick();
  assert.equal(a.alertaActual.tipo, 'follow');
  avanzar(61000); a.tick();
  assert.equal(a.activo, false);
  assert.equal(a.overlaySpec(), null);
});

test('manifiesto: tipo audiencia válido, acciones inventadas fuera', () => {
  const { items, invalid } = parseManifest({ version: 1, items: [
    { id: '1', tipo: 'audiencia', accion: 'activar', duracion_min: 60 },
    { id: '2', tipo: 'audiencia', accion: 'reto_ahora' },
    { id: '3', tipo: 'audiencia', accion: 'borrar_todo' },
  ] });
  assert.equal(items.length, 2);
  assert.equal(invalid.length, 1);
});

test('overlay audiencia: tarjeta, meta y cuenta atrás en el filtro', () => {
  const f = filtroOverlay({ w: 1280, h: 720, fps: 30 },
    { banner: { titulo: 'X', linea2: 'Y' }, audiencia: {
      meta: { actual: 3, objetivo: 10, tipo: 'seguidores', pct: 30 },
      tren: { nivel: 2, seg: 200 },
      tarjeta: { tipo: 'reto', titulo: 'RETO', lineas: ['A) uno', 'B) dos'], cuentaAtrasSeg: 45 } } },
    '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf');
  assert.match(f, /META 3\/10/);
  assert.match(f, /TREN IMPULSO/);
  assert.match(f, /max\(0\\,45-t\)/);
});

test('audio de alerta: tono y voz mezclados, sin extra intacto', () => {
  const conTono = feederAudioArgs('v.mp4', 0, { tono: true }).join(' ');
  assert.match(conTono, /amix=inputs=2/);
  const conVoz = feederAudioArgs('v.mp4', 10, { tono: true, archivo: 'voz.wav' }).join(' ');
  assert.match(conVoz, /amix=inputs=3/);
  assert.match(conVoz, /voz\.wav/);
  assert.doesNotMatch(feederAudioArgs('v.mp4', 0).join(' '), /amix/);
});
