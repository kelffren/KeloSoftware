'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { crearAutoArranque, estadoDeseado, marcarDeseado, ENCENDIDO, DETENIDO_MANUAL } = require('../src/autostart');

// Auto-apertura 2026-12-14: al arrancar el puente el directo sale solo;
// DETENER a mano se respeta hasta que el fundador prenda de nuevo.

function escenario({ stations, destinations = [{ id: 'd1', name: 'Kick' }] }) {
  const db = { stations, destinations };
  const sts = new Map();
  const logs = [];
  let saves = 0;
  const stationOf = (cfg) => {
    if (!sts.has(cfg.id)) {
      sts.set(cfg.id, {
        cfg, state: 'detenida', starts: 0,
        start() {
          if (this.state === 'en-vivo') return;
          if (!this.cfg.videoIds?.length) throw new Error('la emisora no tiene videos');
          this.starts += 1; this.state = 'en-vivo';
        },
        stop() { this.state = 'detenida'; },
      });
    }
    return sts.get(cfg.id);
  };
  const auto = crearAutoArranque({
    db, stationOf, save: () => { saves += 1; },
    log: (l) => logs.push(l), delays: [1, 1, 1],
  });
  return { db, sts, logs, auto, saves: () => saves };
}
const emisora = (extra = {}) => ({
  id: 's1', name: 'Mi directo', source: 'video',
  videoIds: ['v1'], destinationIds: ['d1'], ...extra,
});

test('por defecto (sin campo) el estado deseado es encendido y arranca sola', () => {
  const { auto, sts, db } = escenario({ stations: [emisora()] });
  assert.equal(estadoDeseado(db.stations[0]), ENCENDIDO);
  const r = auto.intentar();
  assert.deepEqual(r.arrancadas, ['Mi directo']);
  assert.equal(sts.get('s1').state, 'en-vivo');
  assert.equal(db.stations[0].autoStart, ENCENDIDO); // queda guardado
});

test('detenido-manual NO se re-prende solo; al prender vuelve a encendido', () => {
  const cfg = emisora({ autoStart: DETENIDO_MANUAL });
  const { auto, sts, logs } = escenario({ stations: [cfg] });
  const r = auto.intentar();
  assert.deepEqual(r.arrancadas, []);
  assert.deepEqual(r.manuales, ['Mi directo']);
  assert.equal(sts.get('s1').state, 'detenida');
  assert.ok(logs.some((l) => l.includes('detenida a mano')));
  marcarDeseado(cfg, ENCENDIDO); // el fundador pulsa prender
  assert.deepEqual(auto.intentar().arrancadas, ['Mi directo']);
});

test('idempotente: si ya emite no se duplica el arranque', () => {
  const { auto, sts } = escenario({ stations: [emisora()] });
  auto.intentar(); auto.intentar(); auto.intentar();
  assert.equal(sts.get('s1').starts, 1);
});

test('sin destino o sin videos espera y reintenta cuando llegan', () => {
  const cfg = emisora({ destinationIds: [] });
  const { auto, db } = escenario({ stations: [cfg], destinations: [] });
  assert.deepEqual(auto.intentar().esperando, ['Mi directo']);
  db.destinations.push({ id: 'd9', name: 'YouTube' }); // clave pegada luego
  const r = auto.intentar('destino nuevo conectado');
  assert.deepEqual(r.arrancadas, ['Mi directo']);
  assert.deepEqual(cfg.destinationIds, ['d9']); // heredó el destino guardado
});

test('emisora de teléfono nunca se auto-arranca', () => {
  const { auto, sts } = escenario({
    stations: [emisora({ id: 'tel', source: 'telefono', videoIds: [], destinationIds: [] })],
  });
  assert.deepEqual(auto.intentar().arrancadas, []);
  assert.equal(sts.has('tel'), false);
});

test('programar reintenta hasta arrancar y luego se detiene', async () => {
  const cfg = emisora({ videoIds: [] });
  const { auto, sts } = escenario({ stations: [cfg] });
  auto.programar();
  await new Promise((r) => setTimeout(r, 10));
  assert.equal(sts.get('s1').state, 'detenida'); // aún sin videos
  cfg.videoIds = ['v1']; // llega un video del manifiesto
  await new Promise((r) => setTimeout(r, 10));
  assert.equal(sts.get('s1').state, 'en-vivo');
});

test('STREAM_AUTOSTART=0 (enabled:false) no arranca nada', () => {
  const db = { stations: [emisora()], destinations: [{ id: 'd1', name: 'Kick' }] };
  let starts = 0;
  const auto = crearAutoArranque({
    db, stationOf: () => ({ state: 'detenida', start: () => { starts += 1; } }),
    save: () => {}, log: () => {}, enabled: false,
  });
  auto.programar();
  assert.deepEqual(auto.intentar().arrancadas, []);
  assert.equal(starts, 0);
});
