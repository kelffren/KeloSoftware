'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { DJ, claveCanonica } = require('../src/dj');
const { Station } = require('../src/engine');
const { LiveQueue } = require('../src/queue');
const { fixture, simular } = require('./sim-dj');

const V = (id, dur = 600, extra = {}) => ({ id, museId: id, name: id, durationSec: dur, ...extra });
const EM = (id, videoIds, activa = true) => ({ id, slug: id, name: id, videoIds, activa });

test('clave canónica: sufijos de duplicado son el mismo clip', () => {
  assert.equal(claveCanonica({ museId: 'ep3-ahora-1410' }), 'ep3');
  assert.equal(claveCanonica({ museId: 'ep3-siguiente-1410' }), 'ep3');
  assert.equal(claveCanonica({ museId: 'ep3-v1' }), 'ep3');
  assert.equal(claveCanonica({ museId: 'ep3-v2-ahora-1410' }), 'ep3');
  assert.equal(claveCanonica({ museId: 'ep3' }), 'ep3');
  assert.equal(claveCanonica({ id: 'x1' }), 'x1');
});

test('simultáneo prohibido, también vía duplicado con sufijo', () => {
  const videos = [V('a'), V('a-v2'), V('b'), V('c')];
  const emisoras = [EM('e1', ['a', 'b', 'c']), EM('e2', ['a-v2', 'b', 'c'])];
  const dj = new DJ({ estado: { semilla: 7 }, now: () => 0 });
  const s1 = dj.pedir({ emisoraId: 'e1', videos, emisoras, ahora: 0 });
  const s2 = dj.pedir({ emisoraId: 'e2', videos, emisoras, ahora: 60000 });
  assert.notEqual(s2.clave, s1.clave);
  assert.equal(s2.relajado, false);
});

test('repetición <60 min prohibida si hay alternativa; relajado = mayor separación', () => {
  const videos = [V('a'), V('b'), V('c')];
  const emisoras = [EM('e1', ['a', 'b', 'c']), EM('e2', ['a', 'b', 'c'])];
  const dj = new DJ({ estado: { semilla: 7 }, now: () => 0 });
  const s1 = dj.pedir({ emisoraId: 'e1', videos, emisoras, ahora: 0 });
  // 30 min después e2 no puede repetir el clip de e1 habiendo otros.
  const s2 = dj.pedir({ emisoraId: 'e2', videos, emisoras, ahora: 30 * 60000 });
  assert.notEqual(s2.clave, s1.clave);
  assert.equal(s2.relajado, false);
  // Catálogo agotado en ventana: elige el de mayor separación, sin colisión.
  const dj2 = new DJ({ estado: { semilla: 7 }, now: () => 0 });
  const solo = [V('a'), V('b')];
  const em2 = [EM('e1', ['a', 'b']), EM('e2', ['a', 'b'])];
  dj2.pedir({ emisoraId: 'e1', videos: solo, emisoras: em2, ahora: 0 }); // uno de los dos
  dj2.pedir({ emisoraId: 'e2', videos: solo, emisoras: em2, ahora: 10 * 60000 }); // el otro
  const s3 = dj2.pedir({ emisoraId: 'e1', videos: solo, emisoras: em2, ahora: 20 * 60000 });
  assert.equal(s3.relajado, true);
  assert.equal(s3.separacionMin, 20); // el que sonó en e1 a los 0 min
});

test('reserva forzada «siguiente»: las demás la esquivan y al llegar se registra', () => {
  const videos = [V('a'), V('b'), V('c'), V('d')];
  const emisoras = [EM('e1', ['a', 'b', 'c', 'd']), EM('e2', ['a', 'b', 'c', 'd'])];
  const dj = new DJ({ estado: { semilla: 3 }, now: () => 0 });
  dj.pedir({ emisoraId: 'e1', videos, emisoras, ahora: 0 });
  const reserva = dj.reservar({ emisoraId: 'e1', video: videos[0], videos, emisoras, ahora: 0 });
  assert.equal(reserva.inicio, 600000); // fin previsto del actual
  const s2 = dj.pedir({ emisoraId: 'e2', videos, emisoras, ahora: 60000 });
  assert.notEqual(s2.clave, 'a');
  const prev = dj.prever({ emisoraId: 'e1', videos, emisoras, ahora: 60000 });
  assert.equal(prev.videoId, 'a'); assert.equal(prev.forzado, true);
  dj.registrarInicio({ emisoraId: 'e1', video: videos[0], videos, emisoras, ahora: 600000 });
  assert.equal(dj.estado.actual.e1.clave, 'a');
  assert.equal(dj.estado.reservas.e1, undefined);
});

test('persistencia: tras reiniciar, el historial evita resincronizar', () => {
  const videos = [V('a'), V('b'), V('c')];
  const emisoras = [EM('e1', ['a', 'b', 'c']), EM('e2', ['a', 'b', 'c'])];
  const dj = new DJ({ estado: { semilla: 11 }, now: () => 0 });
  const s1 = dj.pedir({ emisoraId: 'e1', videos, emisoras, ahora: 0 });
  // Reinicio: estado va y vuelve de db.json (JSON), DJ nuevo.
  const estado = JSON.parse(JSON.stringify(dj.estado));
  const dj2 = new DJ({ estado, now: () => 5 * 60000 });
  const s2 = dj2.pedir({ emisoraId: 'e2', videos, emisoras, ahora: 5 * 60000 });
  assert.notEqual(s2.clave, s1.clave); // no choca con lo que sonaba en e1
  // Liberar e1 cierra su actual con fin real.
  dj2.liberar('e1', 6 * 60000);
  assert.equal(dj2.estado.actual.e1, undefined);
  assert.equal(dj2.estado.historial.find((h) => h.emisora === 'e1').fin, 6 * 60000);
});

test('prever no registra nada', () => {
  const videos = [V('a'), V('b'), V('c')];
  const emisoras = [EM('e1', ['a', 'b', 'c'])];
  const dj = new DJ({ estado: { semilla: 5 }, now: () => 0 });
  dj.pedir({ emisoraId: 'e1', videos, emisoras, ahora: 0 });
  const n = dj.estado.historial.length;
  const p = dj.prever({ emisoraId: 'e1', videos, emisoras, ahora: 60000 });
  assert.ok(p.videoId);
  assert.equal(dj.estado.historial.length, n);
});

test('integración engine: addVideo siguiente reserva en el DJ y el forzado se registra al sonar', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dj-'));
  fs.mkdirSync(path.join(dir, 'videos'));
  const videos = [V('a'), V('b'), V('c')].map((v) => ({ ...v, file: `${v.id}.mp4` }));
  for (const v of videos) fs.writeFileSync(path.join(dir, 'videos', v.file), 'x');
  const emisoras = [EM('e1', ['a', 'b', 'c'])];
  const dj = new DJ({ estado: { semilla: 9 } });
  const ctx = {
    dataDir: dir, secret: 'x', getDestination: () => null,
    getVideo: (id) => videos.find((v) => v.id === id),
    dj: {
      pedir: (st) => dj.pedir({ emisoraId: st.cfg.id, videos, emisoras })?.videoId || null,
      prever: (st) => dj.prever({ emisoraId: st.cfg.id, videos, emisoras }),
      registrarInicio: (st, id) => dj.registrarInicio({ emisoraId: st.cfg.id, video: ctx.getVideo(id), videos, emisoras }),
      reservar: (st, id) => dj.reservar({ emisoraId: st.cfg.id, video: ctx.getVideo(id), videos, emisoras }),
      liberar: (st) => dj.liberar(st.cfg.id),
    },
  };
  const st = new Station({ id: 'e1', name: 'E1', profile: 'horizontal', loop: true,
    videoIds: ['a', 'b', 'c'], destinationIds: [] }, ctx);
  st.state = 'en-vivo';
  st.queue = new LiveQueue(['a', 'b', 'c'], {});
  const primero = st._primerVideo();
  assert.ok(primero);
  assert.equal(dj.estado.actual.e1.videoId, primero);
  const otro = ['a', 'b', 'c'].find((id) => id !== primero);
  st.addVideo(otro, 'siguiente'); // compatibilidad: sigue funcionando
  assert.equal(st.queue.forcedNext, otro);
  assert.equal(dj.estado.reservas.e1.videoId, otro);
  assert.equal(st._siguienteVideo(), otro); // el forzado manda
  assert.equal(dj.estado.actual.e1.videoId, otro);
  assert.equal(dj.estado.reservas.e1, undefined);
  st.stop();
  assert.equal(dj.estado.actual.e1, undefined);
});

test('simulación 12 h fixture (31 únicos, 306,6 min): 5 núcleo sin repetición cruzada <60 ni colisión', () => {
  const { videos, emisoras } = fixture();
  const r = simular({ videos, emisoras: emisoras.slice(0, 5), horas: 12 });
  assert.equal(r.entradas, 37);
  assert.equal(r.clipsUnicos, 31);
  assert.equal(r.minutosUnicos, 306.6);
  assert.equal(r.necesarios60, 300);
  assert.equal(r.faltanMin, 0);
  assert.equal(r.colisionesSimultaneas, 0);
  assert.equal(r.cruzadasMenor60, 0);
  assert.equal(r.propiasMenor60, 0);
  assert.equal(r.relajados, 0);
  assert.ok(r.separacionMinCruzadaMin === null || r.separacionMinCruzadaMin >= 60); // null = cero repeticiones cruzadas (mejoras DJ r1-r7)
});

test('simulación 12 h fixture: 10 emisoras, 0 colisiones y faltan 293,4 min para 60 sin repetir', () => {
  const { videos, emisoras } = fixture();
  const r = simular({ videos, emisoras, horas: 12 });
  assert.equal(r.necesarios60, 600);
  assert.equal(r.faltanMin, 293.4);
  assert.equal(r.colisionesSimultaneas, 0); // simultáneo nunca, ni relajando
  assert.ok(r.cruzadasMenor60 > 0); // imposible con 306,6 min: se minimiza
  assert.ok(r.separacionMinCruzadaMin >= 25); // separación maximizada (~30 = 306,6/10)
});

test('ronda 49: prever de todas no predice el mismo clip (previsión blanda)', () => {
  const videos = [V('estrella'), ...Array.from({ length: 20 }, (_, i) => V('c' + i))];
  const emisoras = Array.from({ length: 10 }, (_, i) =>
    EM('e' + i, videos.map((v) => v.id)));
  const historial = videos.slice(1).map((v, i) => ({ clave: v.id, videoId: v.id,
    emisora: 'e' + (i % 10), inicio: -1800000 + i * 60000, fin: -1200000 + i * 60000 }));
  const dj = new DJ({ estado: { semilla: 7, historial }, now: () => 0 });
  emisoras.forEach((e, i) => dj.registrarInicio(
    { emisoraId: e.id, video: videos[1 + i], videos, emisoras, ahora: i * 30000 }));
  const prev = emisoras.map((e) => dj.prever({ emisoraId: e.id, videos, emisoras, ahora: 60000 }));
  assert.equal(new Set(prev.map((p) => p.clave)).size, 10);
  // La previsión no se persiste: el estado guardado no la lleva.
  assert.equal(JSON.stringify(dj.estado).includes('prevision'), false);
});

test('ronda 51: mi fin no cae encima del fin de la previsión ajena', () => {
  const videos = [V('x0', 600), V('y0', 1200), V('z0', 900)];
  const emisoras = [EM('e1', ['y0', 'z0']), EM('e2', ['x0'])];
  const T = 1e12;
  const dj = new DJ({ estado: { semilla: 7 }, now: () => T });
  dj.sincronizar(videos, emisoras);
  dj.estado.duenos = {}; // aislar la desincronización del reparto (+500)
  dj.estado.actual.e2 = { clave: 'x0', videoId: 'x0', emisora: 'e2', inicio: T, fin: T + 600e3 };
  dj._previsiones.e2 = { clave: 'x0', videoId: 'x0', emisora: 'e2', inicio: T + 600e3, fin: T + 1200e3 };
  // Sin r51 elegía y0 (fin T+20 min = fin de la previsión de e2).
  assert.equal(dj._elegir('e1', T).clave, 'z0');
});

test('ronda 57: previsión blanda huérfana no bloquea (emisora borrada, reserva, sin catálogo)', () => {
  const videos = [V('a'), V('b'), V('c')];
  const emisoras = [EM('e1', ['a', 'b', 'c']), EM('e2', ['a', 'b', 'c'])];
  // Emisora borrada: su previsión se poda al sincronizar sin ella.
  let dj = new DJ({ estado: { semilla: 7 }, now: () => 0 });
  dj.prever({ emisoraId: 'e1', videos, emisoras, ahora: 0 });
  assert.ok(dj._previsiones.e1);
  dj.sincronizar(videos, [emisoras[1]]);
  assert.equal(dj._previsiones.e1, undefined);
  // Reserva forzada sustituye a la previsión blanda previa.
  dj = new DJ({ estado: { semilla: 7 }, now: () => 0 });
  const p = dj.prever({ emisoraId: 'e1', videos, emisoras, ahora: 0 });
  dj.reservar({ emisoraId: 'e1', video: videos.find((v) => v.id !== p.clave), videos, emisoras, ahora: 0 });
  assert.equal(dj._previsiones.e1, undefined);
  // Prever con reserva y prever sin catálogo tampoco dejan previsión vieja.
  dj = new DJ({ estado: { semilla: 7 }, now: () => 0 });
  dj.prever({ emisoraId: 'e1', videos, emisoras, ahora: 0 });
  dj.estado.reservas.e1 = { clave: 'c', videoId: 'c', emisora: 'e1', inicio: 0, fin: 600000, forzado: true };
  assert.equal(dj.prever({ emisoraId: 'e1', videos, emisoras, ahora: 0 }).clave, 'c');
  assert.equal(dj._previsiones.e1, undefined);
  dj = new DJ({ estado: { semilla: 7 }, now: () => 0 });
  dj.prever({ emisoraId: 'e1', videos, emisoras, ahora: 0 });
  assert.equal(dj.prever({ emisoraId: 'e1', videos: [], emisoras, ahora: 0 }), null);
  assert.equal(dj._previsiones.e1, undefined);
});

test('ronda 58: actual de emisora borrada no bloquea; el de la viva intacto', () => {
  const videos = [V('a', 3600)];
  const emisoras = [EM('e1', ['a']), EM('e2', ['a'])];
  let reloj = 0;
  const dj = new DJ({ estado: { semilla: 7 }, now: () => reloj });
  dj.pedir({ emisoraId: 'e1', videos, emisoras, ahora: 0 });
  reloj = 60000;
  dj.sincronizar(videos, [emisoras[1]]); // e1 borrada de db sin liberar
  assert.equal(dj.estado.actual.e1, undefined);
  const gemelo = dj.estado.historial.find((h) => h.emisora === 'e1');
  assert.equal(gemelo.fin, 60000); // cierre real, memoria de separación queda
  // Lista vacía (emisoras sin cargar) no cierra actuales reales.
  const dj2 = new DJ({ estado: { semilla: 7 }, now: () => 0 });
  dj2.pedir({ emisoraId: 'e1', videos, emisoras, ahora: 0 });
  dj2.sincronizar(videos, []);
  assert.ok(dj2.estado.actual.e1);
  // Emisora inactiva sigue en la lista: su actual se respeta.
  dj2.sincronizar(videos, [EM('e1', ['a'], false), emisoras[1]]);
  assert.ok(dj2.estado.actual.e1);
});

test('ronda 59: id de emisora numérico no se poda como borrada', () => {
  const videos = Array.from({ length: 10 }, (_, i) => V('c' + i, 600));
  const ids = videos.map((v) => v.id);
  const emisoras = [EM(5, ids), EM(6, ids)];
  const dj = new DJ({ estado: { semilla: 7 }, now: () => 0 });
  const sel = dj.pedir({ emisoraId: 5, videos, emisoras, ahora: 0 });
  assert.ok(sel);
  dj.reservar({ emisoraId: 6, video: videos[9], videos, emisoras, ahora: 0 });
  dj.sincronizar(videos, emisoras); // antes: cerraba actual['5'] y borraba reserva['6']
  assert.ok(dj.estado.actual['5'], 'actual de emisora viva con id numérico intacto');
  assert.ok(dj.estado.reservas['6'], 'reserva de emisora viva con id numérico intacta');
  assert.equal(dj.prever({ emisoraId: 6, videos, emisoras, ahora: 0 }).forzado, true);
  // La previsión propia no cuenta como ajena en _intervalos.
  const dj2 = new DJ({ estado: { semilla: 7 }, now: () => 0 });
  dj2.prever({ emisoraId: 5, videos, emisoras, ahora: 0 });
  assert.ok(dj2._previsiones['5']);
  dj2.sincronizar(videos, emisoras);
  assert.ok(dj2._previsiones['5'], 'previsión de emisora viva con id numérico intacta');
  assert.equal(dj2._intervalos(5, 0).filter((i) => String(i.emisora) === '5').length, 0);
  // Y una borrada de verdad (id numérico) sigue podándose.
  dj.sincronizar(videos, [emisoras[1]]);
  assert.equal(dj.estado.actual['5'], undefined);
});

test('ronda 60: id texto y numérico son la misma emisora al elegir', () => {
  const videos = [{ id: 1, museId: 'a', name: 'A', durationSec: 600 },
    { id: 2, museId: 'b', name: 'B', durationSec: 600 }];
  const emisoras = [EM(5, [1]), EM(6, [2])];
  const dj = new DJ({ estado: { semilla: 1 }, now: () => 0 });
  // Pedir con '5' (como llega de una URL) no pierde bolsa/dueño/afinidad:
  // antes robaba b, el clip de la emisora 6.
  assert.equal(dj.pedir({ emisoraId: '5', videos, emisoras, ahora: 0 }).clave, 'a');
  // Duplicada 5 y '5' en db: una sola emisora, necesarios 60 no 120.
  const dj2 = new DJ({ estado: { semilla: 1 }, now: () => 0 });
  const pub = dj2.estadoPublico({ videos, emisoras: [EM(5, [1]), EM('5', [2])], ahora: 0 });
  assert.equal(pub.emisoras.length, 1);
  assert.equal(pub.catalogo.minutosNecesarios60, 60);
});

test('ronda 61: id de video duplicado no crea clip fantasma', () => {
  const videos = [{ id: 1, museId: 'a', name: 'A', durationSec: 600 },
    { id: 1, museId: 'b', name: 'B', durationSec: 600 },
    { id: 2, museId: 'c', name: 'C', durationSec: 600 }];
  const emisoras = [EM('e1', [1, 2]), EM('e2', [1, 2])];
  // Antes: 3 clips/30 min únicos y 12/19 semillas elegían «b» (videoId 1),
  // pero getVideo(1) devuelve «a»: sonaba otro clip del registrado.
  const dj = new DJ({ estado: { semilla: 7 }, now: () => 0 });
  const pub = dj.estadoPublico({ videos, emisoras, ahora: 0 });
  assert.equal(pub.catalogo.entradas, 2);
  assert.equal(pub.catalogo.clipsUnicos, 2);
  assert.equal(pub.catalogo.minutosUnicos, 20);
  for (let s = 1; s < 20; s++) {
    const d = new DJ({ estado: { semilla: s }, now: () => 0 });
    const sel = d.pedir({ emisoraId: 'e1', videos, emisoras, ahora: 0 });
    assert.equal(videos.find((v) => v.id === sel.videoId).museId, sel.clave);
  }
  // 1 y '1' también son el mismo id; huecos de metadatos se rellenan.
  const dj2 = new DJ({ estado: { semilla: 7 }, now: () => 0 });
  dj2.sincronizar([{ id: 1, museId: 'a' }, { id: '1', museId: 'b', durationSec: 3600 }], emisoras);
  assert.equal(dj2._catalogo.size, 1);
  assert.equal(dj2._catalogo.get('a').durSec, 3600);
});

test('ronda 62: metadato basura del primer duplicado no tapa el válido', () => {
  const ahora = Date.parse('2026-12-15T12:00:00Z');
  const videos = [{ id: 1, museId: 'a', name: '', durationSec: 'basura', fecha: 'basura' },
    { id: '1', museId: 'b', name: 'Estreno hoy', durationSec: 1800, fecha: new Date(ahora).toISOString() },
    { id: 2, museId: 'c', name: 'C', durationSec: 1800, fecha: '2020-01-01' }];
  const emisoras = [EM('e1', [1, 2])];
  // Antes: 40 min únicos y faltante falso de 20; el estreno de hoy se perdía.
  const dj = new DJ({ estado: { semilla: 7 }, now: () => ahora });
  const pub = dj.estadoPublico({ videos, emisoras, ahora });
  assert.equal(pub.catalogo.minutosUnicos, 60);
  assert.equal(pub.catalogo.faltanMin, 0);
  assert.equal(dj._catalogo.get('a').durSec, 1800);
  assert.equal(dj._catalogo.get('a').nombre, 'Estreno hoy');
  assert.equal(pub.emisoras[0].siguientePrevisto.clave, 'a'); // estreno rescatado
});

test('ronda 63: nombre/slug no textuales y bolsa duplicada no llegan al panel', () => {
  const videos = [{ id: 1, museId: 'a', name: { x: 1 }, durationSec: 600 },
    { id: 2, museId: 'b', name: 'B', durationSec: 600 }];
  const emisoras = [{ id: 'e1', slug: { y: 1 }, name: ['E1'], activa: true,
    videoIds: [1, '1', 1, 2, { z: 1 }, null] }];
  // Antes: nombre/slug/tema objeto en estadoPublico y bolsa 3 en vez de 2.
  const dj = new DJ({ estado: { semilla: 7 }, now: () => 0 });
  const pub = dj.estadoPublico({ videos, emisoras, ahora: 0 });
  assert.equal(pub.emisoras[0].slug, null);
  assert.equal(pub.emisoras[0].nombre, 'e1');
  assert.equal(pub.emisoras[0].tema, 'e1');
  assert.equal(pub.emisoras[0].bolsa, 2);
  assert.equal(typeof pub.emisoras[0].siguientePrevisto.nombre, 'string');
  // Duplicada de emisora con slug/name validos rellena los huecos.
  const dj2 = new DJ({ estado: { semilla: 7 }, now: () => 0 });
  const pub2 = dj2.estadoPublico({ videos, ahora: 0, emisoras: [
    { id: 5, slug: {}, activa: true, videoIds: [1] },
    { id: '5', slug: 'casa', name: 'Casa', activa: false, videoIds: ['1', 2] }] });
  assert.equal(pub2.emisoras.length, 1);
  assert.equal(pub2.emisoras[0].slug, 'casa');
  assert.equal(pub2.emisoras[0].nombre, 'Casa');
  assert.equal(pub2.emisoras[0].bolsa, 2);
});

test('ronda 64: caer a ≤15 s del fin ajeno cuesta doble que a 60 s', () => {
  const videos = [V('a0', 600), V('b0', 660), V('x0', 600)];
  const emisoras = [EM('e1', ['a0', 'b0']), EM('e2', ['x0'])];
  const T = 1e12;
  const dj = new DJ({ estado: { semilla: 7 }, now: () => T });
  dj.sincronizar(videos, emisoras);
  dj.estado.duenos = {}; // aislar desync del reparto (+500)
  dj.estado.actual.e2 = { clave: 'x0', videoId: 'x0', emisora: 'e2', inicio: T, fin: T + 600e3 };
  // a0 acaba exacto con e2 (d=0), b0 a 60 s: antes ambos -120 y ganaba a0.
  assert.equal(dj._elegir('e1', T).clave, 'b0');
});

test('ronda 67: caer a 30 s del fin ajeno cuesta más que a 60 s', () => {
  const videos = [V('a0', 630), V('b0', 660), V('x0', 600)];
  const emisoras = [EM('e1', ['a0', 'b0']), EM('e2', ['x0'])];
  const T = 1e12;
  const dj = new DJ({ estado: { semilla: 3 }, now: () => T });
  dj.sincronizar(videos, emisoras);
  dj.estado.duenos = {}; // aislar desync del reparto (+500)
  dj.estado.actual.e2 = { clave: 'x0', videoId: 'x0', emisora: 'e2', inicio: T, fin: T + 600e3 };
  // a0 acaba a 30 s de e2 (-180), b0 a 60 s (-120): antes ambos -120 y ganaba a0.
  assert.equal(dj._elegir('e1', T).clave, 'b0');
});
