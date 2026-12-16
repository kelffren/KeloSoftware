'use strict';
// Ronda 45: puerta «perfecto» de simulación (≥12 h). Sin DJ_DB usa la
// fixture (5 núcleo: la hora perfecta es posible, 306,6 ≥ 300 min; con
// 10 faltan 293,4 min y NO debe pasar como perfecto). En el OVH:
//   DJ_DB=ruta/db.json node --test test/dj-perfecto.test.js
// y exige los mismos criterios con TODAS las emisoras del db real.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const { fixture, desdeDb, simular } = require('./sim-dj');

function exigePerfecto(r, identidadMin) {
  assert.equal(r.faltanMin, 0, `faltan ${r.faltanMin} min únicos`);
  assert.equal(r.colisionesSimultaneas, 0);
  assert.equal(r.cruzadasMenor60, 0);
  assert.ok(r.separacionMinCruzadaMin === null || r.separacionMinCruzadaMin > 60,
    `separación cruzada ${r.separacionMinCruzadaMin}`);
  assert.equal(r.propiasMenor60, 0);
  assert.ok(r.separacionMinPropiaMin > 60, `separación propia ${r.separacionMinPropiaMin}`);
  assert.equal(r.relajados, 0);
  assert.ok(r.transicionesSyncPct <= 5, `transiciones sync ${r.transicionesSyncPct}%`);
  assert.ok(r.maxSolapeSecuenciaPct <= 10, `solape secuencia ${r.maxSolapeSecuenciaPct}%`);
  assert.ok(r.identidadMinMinPct >= identidadMin, `identidad mín ${r.identidadMinMinPct}%`);
}

test('sim 12 h 5 núcleo fixture: criterios perfecto (8 semillas, r47)', () => {
  const d = fixture();
  // Una sola semilla escondía sync máx 6,6% (r46); la puerta exige 8.
  // identidad: techo ~47% (bolsa 28,5 < pool 60); mín 35,2% en 24 semillas.
  for (let i = 1; i <= 8; i++) {
    exigePerfecto(simular({ ...d, emisoras: d.emisoras.slice(0, 5), horas: 12, semilla: i * 7919 }), 30);
  }
});

test('sim 12 h 10 fixture: NO perfecto (faltan 293,4 min, sin maquillaje)', () => {
  const d = fixture();
  const r = simular({ ...d, horas: 12 });
  assert.equal(r.faltanMin, 293.4);
  assert.equal(r.colisionesSimultaneas, 0);
});

test('sim 12 h catálogo real (solo con DJ_DB)', { skip: !process.env.DJ_DB }, () => {
  const d = desdeDb(JSON.parse(fs.readFileSync(process.env.DJ_DB, 'utf8')));
  for (let i = 1; i <= 4; i++) exigePerfecto(simular({ ...d, horas: 12, semilla: i * 7919 }), 0);
});
