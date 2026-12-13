'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { Station } = require('../src/engine');

// Regresión 2026-12-12: start() lanzaba «awake is not defined» al registrar
// el arranque, y la emisora nunca salía en vivo (visto en la PC del fundador
// probando Kick). Arrancar en modo teléfono no necesita videos ni destinos.
test('start() no lanza y deja la emisora en vivo', () => {
  const st = new Station(
    { id: 't1', name: 'Prueba', profile: 'horizontal', loop: true, maxMinutes: 0,
      source: 'telefono', videoIds: [], destinationIds: [] },
    { dataDir: '/tmp', secret: 'x', getDestination: () => null, getVideo: () => null },
  );
  st.start();
  assert.equal(st.state, 'en-vivo');
  assert.ok(st.logs.some((l) => l.includes('en vivo')));
  st.stop();
});
