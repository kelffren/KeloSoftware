'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { PassThrough } = require('node:stream');
const { Station } = require('../src/engine');
const L = require('../src/lib');

// Regresión 2026-12-13 (directo Kick en mosaico verde/amarillo): el maestro
// lee video crudo yuv420p de tamaño fijo sin framing. refreshOverlay() y
// addVideo('ahora') matan el alimentador a mitad de frame; los bytes
// parciales ya escritos desplazaban TODOS los frames siguientes para
// siempre, y los datos tardíos del alimentador viejo se entrelazaban con
// el nuevo. El pipe ahora solo entrega unidades completas y un
// alimentador que ya no es el vigente no escribe ni un byte.
const tick = () => new Promise((r) => setImmediate(r));
function emisora() {
  return new Station(
    { id: 't1', name: 'Prueba', profile: 'horizontal720', loop: true, maxMinutes: 0,
      videoIds: [], destinationIds: [] },
    { dataDir: '/tmp', secret: 'x', getDestination: () => null, getVideo: () => null },
  );
}
const frame = (byte, unit) => Buffer.alloc(unit, byte);

test('alimentador matado a mitad de frame: al maestro solo llegan frames completos alineados', async () => {
  const st = emisora();
  const unit = 10; // frame de juguete: la lógica es la misma que w*h*3/2
  const recibido = [];
  const dst = new PassThrough();
  dst.on('data', (c) => recibido.push(c));

  // Alimentador viejo: 2 frames completos + medio frame, y lo matan.
  const viejo = new PassThrough();
  st.feederV = viejo;
  st._pipe(viejo, () => dst, { unit, vigente: () => st.feederV === viejo });
  viejo.write(Buffer.concat([frame(1, unit), frame(2, unit), frame(3, 5)]));
  await tick();

  // Cambio de alimentador (refreshOverlay / «ahora»): el viejo ya no es
  // vigente; su medio frame se descarta y sus datos tardíos no entran.
  const nuevo = new PassThrough();
  st.feederV = nuevo;
  st._pipe(nuevo, () => dst, { unit, vigente: () => st.feederV === nuevo });
  viejo.write(frame(9, unit * 3)); // tardío del muerto: ni un byte
  // El nuevo manda sus frames en chunks partidos como hace ffmpeg.
  const f4 = frame(4, unit), f5 = frame(5, unit);
  nuevo.write(f4.subarray(0, 3));
  nuevo.write(Buffer.concat([f4.subarray(3), f5.subarray(0, 7)]));
  nuevo.write(f5.subarray(7));
  await tick();

  const todo = Buffer.concat(recibido);
  assert.equal(todo.length % unit, 0, 'el total es múltiplo exacto del frame');
  assert.deepEqual(todo, Buffer.concat([frame(1, unit), frame(2, unit), f4, f5]),
    'sin el parcial del viejo, sin bytes tardíos, frames del nuevo intactos y en orden');
});

test('audio alineado a 4 bytes (s16le estéreo) con la misma guardia', async () => {
  const st = emisora();
  const recibido = [];
  const dst = new PassThrough();
  dst.on('data', (c) => recibido.push(c));
  const viejo = new PassThrough();
  st.feederA = viejo;
  st._pipe(viejo, () => dst, { unit: 4, vigente: () => st.feederA === viejo });
  viejo.write(Buffer.from([1, 1, 1, 1, 2, 2])); // 1 muestra completa + media
  await tick();
  const nuevo = new PassThrough();
  st.feederA = nuevo;
  st._pipe(nuevo, () => dst, { unit: 4, vigente: () => st.feederA === nuevo });
  viejo.write(Buffer.from([9, 9, 9, 9])); // tardío: fuera
  nuevo.write(Buffer.from([3, 3, 3, 3, 4, 4, 4, 4]));
  await tick();
  assert.deepEqual(Buffer.concat(recibido),
    Buffer.from([1, 1, 1, 1, 3, 3, 3, 3, 4, 4, 4, 4]));
});

test('perfil ausente: maestro, alimentador y teléfono caen todos a 720p', () => {
  assert.equal(L.resolveProfile(undefined), L.PROFILES.horizontal720);
  assert.equal(L.resolveProfile('no-existe'), L.PROFILES.horizontal720);
  assert.equal(L.frameBytes(undefined), 1280 * 720 * 3 / 2);
  assert.match(L.liveMasterArgs(undefined).join(' '), /-s 1280x720/);
  assert.match(L.feederVideoArgs('/v/x.mp4', undefined).join(' '), /scale=1280:720/);
  assert.match(L.phoneMasterArgs(undefined).join(' '), /scale=1280:720/);
  // Y un perfil válido sigue mandando.
  assert.match(L.liveMasterArgs('horizontal').join(' '), /-s 1920x1080/);
  assert.equal(L.frameBytes('horizontal'), 1920 * 1080 * 3 / 2);
});
