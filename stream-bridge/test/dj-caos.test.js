'use strict';
// Ronda 44: puerta de despliegue — caos 12 h con 5 núcleo: reinicio a las
// 4 h (estado ida y vuelta JSON), caída de una emisora 6:00–6:47 sin
// liberar y clip nuevo de 15 min que entra a las 8 h. Criterios «perfecto»
// de robustez: 0 colisiones, 0 cruzadas/propias <60, 0 relajados y el
// clip nuevo suena sin romper la mezcla.
const test = require('node:test');
const assert = require('node:assert');
const { DJ } = require('../src/dj');
const { fixture } = require('./sim-dj');

// Ronda 48: una semilla escondía fallos (sync 6,6% en r46); caos x4 semillas.
function caos(semilla) {
  const { videos, emisoras: todas } = fixture();
  const emisoras = todas.slice(0, 5).map((e) => ({ ...e, activa: true, videoIds: [...e.videoIds] }));
  let reloj = 0;
  let dj = new DJ({ estado: { semilla }, now: () => reloj });
  const H = 3600e3; const fin = 12 * H;
  let cola = emisoras.map((e, i) => ({ id: e.id, t: ((i * 137 + 53) % 600) * 1000 }));
  const plays = []; let reiniciado = false; let nuevoEntro = false; let primerNuevo = null;
  while (cola.length) {
    cola.sort((a, b) => a.t - b.t);
    const { id, t } = cola.shift();
    if (t >= fin) continue;
    reloj = t;
    if (!reiniciado && t >= 4 * H) {
      dj = new DJ({ estado: JSON.parse(JSON.stringify(dj.estado)), now: () => reloj });
      reiniciado = true;
    }
    if (!nuevoEntro && t >= 8 * H) {
      videos.push({ id: 'nuevo-1', museId: 'nuevo-1', name: 'nuevo 1', durationSec: 900, fecha: new Date().toISOString() });
      emisoras[0].videoIds.push('nuevo-1'); nuevoEntro = true;
    }
    if (id === emisoras[2].id && t >= 6 * H && t < 6 * H + 47 * 60000) {
      cola.push({ id, t: 6 * H + 47 * 60000 }); continue;
    }
    const sel = dj.pedir({ emisoraId: id, videos, emisoras, ahora: t });
    if (!sel) continue;
    const dur = ((videos.find((v) => v.id === sel.videoId) || {}).durationSec || sel.durSec || 600) * 1000;
    if (sel.clave === 'nuevo-1' && primerNuevo === null) primerNuevo = (t - 8 * H) / 60000;
    plays.push({ e: id, clave: sel.clave, ini: t, fin: t + dur, rel: !!sel.relajado });
    cola.push({ id, t: t + dur });
  }
  let col = 0; let cruz60 = 0; let prop60 = 0;
  const porClave = new Map();
  for (const p of plays) {
    if (!porClave.has(p.clave)) porClave.set(p.clave, []);
    porClave.get(p.clave).push(p);
  }
  for (const l of porClave.values()) {
    l.sort((a, b) => a.ini - b.ini);
    for (let i = 0; i < l.length; i++) {
      for (let j = i + 1; j < l.length && l[j].ini < l[i].fin; j++) if (l[j].e !== l[i].e) col++;
      const prev = l[i - 1]; if (!prev) continue;
      if ((l[i].ini - prev.ini) / 60000 < 60) { if (l[i].e === prev.e) prop60++; else cruz60++; }
    }
  }
  assert.equal(col, 0);
  assert.equal(cruz60, 0);
  assert.equal(prop60, 0);
  assert.equal(plays.filter((p) => p.rel).length, 0);
  assert.ok(primerNuevo !== null && primerNuevo < 60, `semilla ${semilla}: clip nuevo sonó a los ${primerNuevo} min`);
}
test('caos 12 h x4 semillas: reinicio + caída/reentrada + clip nuevo sin colisión ni repetición <60', () => {
  for (const semilla of [14122026, 7919, 15838, 23757]) caos(semilla);
});
