import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { initials, firstName, fmtMoney, hoyMoney, reservasLabel, nextAgenda, reservasHoy, sinResponder, pickTeam, sparkPath, correosResumen, panelKelo }
  from '../site/dashboard/dashboard.js';

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const NOW = new Date('2026-12-12T15:00:00');

test('iniciales y nombre salen de la persona real, no KD fijo', () => {
  assert.equal(initials('Kelffren Rosario'), 'KR');
  assert.equal(initials('rose'), 'R');
  assert.equal(initials(''), 'K');
  assert.equal(firstName('Kelffren Rosario'), 'Kelffren');
});

test('cifra sin fuente es — honesto, nunca maqueta', () => {
  assert.equal(fmtMoney(null), '—');
  assert.equal(fmtMoney(undefined), '—');
  assert.equal(fmtMoney(1250), '$1,250');
  assert.equal(fmtMoney(0), '$0');
  assert.equal(hoyMoney(null, 0), '$0');
  assert.equal(hoyMoney(null, null), '—');
  assert.equal(hoyMoney(80, 1), '$80');
  assert.equal(reservasLabel('—', 0), 'Ninguna hoy');
  assert.equal(reservasLabel('—', null), 'Sin próximas');
  assert.equal(reservasLabel('En 15 min', 4), 'En 15 min');
});

test('próxima cita según kind; sin agenda no inventa 15 min', () => {
  assert.equal(nextAgenda([], NOW).text, 'Sin reservas próximas');
  const en15 = nextAgenda([{ kind: 'delivery', due_at: '2026-12-12T15:15:00' }], NOW);
  assert.equal(en15.text, 'Tu próxima entrega es en 15 min');
  assert.equal(en15.sub, 'En 15 min');
  const llamada = nextAgenda([
    { kind: 'delivery', due_at: '2026-12-12T14:00:00' },
    { kind: 'call', due_at: '2026-12-13T09:00:00' },
  ], NOW);
  assert.match(llamada.text, /^Tu próxima llamada es mañana/);
});

test('reservas hoy = entregas de hoy; mensajes = sin responder', () => {
  const agenda = [
    { kind: 'delivery', due_at: '2026-12-12T18:00:00' },
    { kind: 'follow_up', due_at: '2026-12-12T18:00:00' },
    { kind: 'delivery', due_at: '2026-12-13T18:00:00' },
  ];
  assert.equal(reservasHoy(agenda, NOW), 1);
  assert.equal(sinResponder([{ attention: 'answered' }, { attention: 'pending' }, { attention: 'unattended' }]), 2);
  assert.equal(sinResponder(null), null);
});

test('equipo: en línea primero, estado Connect real, sin En conversación inventado', () => {
  const team = pickTeam(
    [{ name: 'Ana', presence: 'away' }, { name: 'Luis', presence: 'online' }], [], 'Kelo');
  assert.deepEqual([team.name, team.estado], ['Luis', 'En línea']);
  assert.equal(pickTeam([], ['Ana'], 'Kelo').estado, 'Equipo KELO');
  assert.equal(pickTeam([], [], '').name, 'Tu equipo');
});

test('sparkline degenera sin serie y escala con serie', () => {
  assert.equal(sparkPath(null).dot[1], 20);
  const s = sparkPath([0, 100, 50]);
  assert.ok(s.line.startsWith('M2.0,22.0'));
  assert.equal(s.dot[0], 137);
});

test('markup: dashboard en homeView con ids reales únicos y destinos', () => {
  const h = read('site/index.html');
  for (const id of ['homeHello', 'homeReserve', 'homeAlerts', 'officeOnlineCount',
    'homeTools', 'homeEdit', 'openKeloAI', 'communityBody', 'homeToolSearch',
    'homeNote', 'homeToolEmpty', 'officeTestActions', 'kdash'])
    assert.equal((h.match(new RegExp('id="' + id + '"', 'g')) || []).length, 1, id);
  assert.match(h, /dashboard\/dashboard\.css/);
  assert.match(h, /dashboard\/dashboard\.js/);
  assert.match(h, /oficina\/\?online=1&amp;room=kelo&amp;play=1/);
  assert.match(h, /href="\.\/kelobiblioteca\/"/);
  assert.match(h, /href="\.\/investments\/"/);
  assert.match(h, /data-soon="Inventario"/);
  assert.doesNotMatch(h, /data-view="home"[^>]*>.*data-view="home"/s);
  const js = read('site/dashboard/dashboard.js');
  assert.match(js, /kelo_dashboard/);
  assert.match(js, /kelo_crm_agenda/);
  assert.match(js, /kelo_crm_queue/);
  assert.match(js, /Reservado hoy/);
  assert.match(js, /demo.*DEMO|DEMO/);
});


test('correos de libros: total y desglose reales, sin dato raya honesta', () => {
  assert.deepEqual(correosResumen({total: 26, porLibro: {'el-codigo-del-ingles': 25, 'el-mapa-completo': 1}}),
    {num: '26', sub: 'Código 25 · Mapa 1'});
  assert.deepEqual(correosResumen(null), {num: '—', sub: 'sin conexión'});
  assert.deepEqual(correosResumen({total: 0, porLibro: {}}), {num: '0', sub: 'guardados'});
});

test('panel KELO en vivo: etiquetas claras y estados honestos', () => {
  const p = panelKelo({total:26},
    {enviadosPorPaso:{1:17}, aperturas:{unicos:9, porcentaje:52.9},
     videoClics:{unicos:3, porcentaje:17.6}, descargas:{unicas:4, total:9}, bajas:1},
    {enVivo:true, espectadores:34, seguidores:12},
    {enVivo:true, espectadores:7, directos:3});
  assert.deepEqual(p, {correos:'26', enviados:'17', abiertos:'9 · ~52.9%',
    clics:'3 · 17.6%', descargas:'4 · 9 descargas totales', bajas:'1', youtube:'7 viendo ahora · 3 directos', kick:'34 viendo ahora'});
  const sin = panelKelo(null, null, {enVivo:false, espectadores:null, seguidores:12});
  assert.equal(sin.correos, '—'); assert.equal(sin.abiertos, '—');
  assert.equal(sin.kick, 'Sin directo ahora · 12 seguidores');
  assert.equal(panelKelo(null, null, null).kick, 'sin dato ahora');
  assert.equal(panelKelo(null, null, null).youtube, 'sin dato ahora');
  assert.equal(panelKelo(null, null, null, {enVivo:false}).youtube, 'Sin directo ahora');
});
