import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { UNIDADES, DIAS, OFICIOS_CONTENIDO, getDia, getUnidad, getUnidadDeDia } from '../site/academy/ganar-mas-contenido.mjs';
import { OFICIOS } from '../site/academy/ganar-mas-oficios.mjs';

test('UNIDADES: 5 unidades válidas que cubren los 30 días sin huecos ni duplicados', () => {
  assert.equal(UNIDADES.length, 5);
  const seen = new Set();
  for (let i = 0; i < UNIDADES.length; i++) {
    const u = UNIDADES[i];
    assert.equal(u.numero, i + 1);
    assert.equal(u.id, 'unidad-' + (i + 1));
    assert.ok(u.nombre.trim().length > 5, 'nombre vacío en ' + u.id);
    assert.ok(u.objetivo.trim().length > 15, 'objetivo vacío en ' + u.id);
    assert.ok(u.resultado.trim().length > 15, 'resultado vacío en ' + u.id);
    assert.ok(Array.isArray(u.dias) && u.dias.length === 6, 'días inválidos en ' + u.id);
    for (const d of u.dias) {
      assert.ok(!seen.has(d), 'día duplicado en unidades: ' + d);
      seen.add(d);
    }
  }
  assert.equal(seen.size, 30);
  for (let d = 1; d <= 30; d++) assert.ok(seen.has(d), 'falta día ' + d);
});

test('DIAS: los 30 días tienen todos los campos completos, 4–6 frases, 4–6 líneas de diálogo y vocabulario por oficio', () => {
  assert.equal(DIAS.length, 30);
  const requiredTrades = [...new Set([...OFICIOS.map(o => o.id), 'almacen', 'belleza'])];
  for (const t of requiredTrades) assert.ok(OFICIOS_CONTENIDO.includes(t), 'falta oficio en OFICIOS_CONTENIDO: ' + t);

  for (let n = 1; n <= 30; n++) {
    const d = DIAS[n - 1];
    assert.equal(d.dia, n);
    const u = getUnidadDeDia(n);
    assert.ok(u, 'sin unidad para día ' + n);
    assert.equal(d.unidadId, u.id);
    assert.ok(d.titulo.trim().length > 3);
    assert.ok(d.escena?.lugar?.trim().length > 2);
    assert.ok(d.escena?.situacion?.trim().length > 15);
    assert.ok(d.frases.length >= 4 && d.frases.length <= 6, 'día ' + n + ' frases fuera de rango');
    for (const f of d.frases) {
      assert.ok(f.en.trim().length > 2 && f.es.trim().length > 2);
    }
    assert.ok(d.vocabulario.general.length >= 3, 'día ' + n + ' vocabulario general corto');
    for (const v of d.vocabulario.general) {
      assert.ok(v.en.trim().length > 1 && v.es.trim().length > 1);
    }
    for (const trade of requiredTrades) {
      const list = d.vocabulario.porOficio[trade];
      assert.ok(Array.isArray(list) && list.length >= 2, 'día ' + n + ' falta vocabulario para ' + trade);
      for (const v of list) assert.ok(v.en.trim().length > 1 && v.es.trim().length > 1);
    }
    assert.ok(d.consejo?.titulo?.trim().length > 5);
    assert.ok(d.consejo?.texto?.trim().length > 25);
    assert.ok(d.dialogo.length >= 4 && d.dialogo.length <= 6, 'día ' + n + ' diálogo fuera de rango');
    for (const line of d.dialogo) {
      assert.ok(line.quien.trim().length > 0 && line.en.trim().length > 2 && line.es.trim().length > 2);
    }
    assert.ok(d.podras.trim().length > 15);
  }
});

test('ningún texto de UNIDADES o DIAS contiene {placeholders} sin reemplazar', () => {
  const raw = JSON.stringify({ UNIDADES, DIAS });
  assert.doesNotMatch(raw, /{[a-zA-Z0-9_]+}/, 'se encontró un placeholder sin reemplazar');
});

test('helpers getDia(n, oficio), getUnidad(n) y getUnidadDeDia(dia)', () => {
  assert.equal(getDia(0), null);
  assert.equal(getDia(31), null);
  const d1 = getDia(1, 'restaurante');
  assert.equal(d1.dia, 1);
  assert.equal(d1.oficioActivo, 'restaurante');
  assert.ok(d1.vocabularioOficio.length >= 2);
  const dFallback = getDia(5, 'oficio-desconocido');
  assert.equal(dFallback.oficioActivo, 'otro');
  assert.deepEqual(dFallback.vocabularioOficio, dFallback.vocabulario.porOficio.otro);

  assert.equal(getUnidad(1)?.id, 'unidad-1');
  assert.equal(getUnidad('unidad-4')?.numero, 4);
  assert.equal(getUnidadDeDia(24)?.id, 'unidad-4');
  assert.equal(getUnidad(24)?.id, 'unidad-4');
  assert.equal(getUnidad(0), null);
});

test('cache-bust contenido-1 conectado en index.html, app.mjs, ganar-mas-ui.mjs, juego y player', () => {
  const html = readFileSync('site/academy/index.html', 'utf8');
  const app = readFileSync('site/academy/app.mjs', 'utf8');
  const ui = readFileSync('site/academy/ganar-mas-ui.mjs', 'utf8');
  const juego = readFileSync('site/academy/ganar-mas-juego.mjs', 'utf8');
  const player = readFileSync('site/academy/ganar-mas-player.mjs', 'utf8');
  assert.match(html, /app\.mjs\?v=(contenido-1|identidad-\d+|dialogos-\d+)/);
  assert.match(app, /ganar-mas-player\.mjs\?v=(contenido-1|identidad-\d+|dialogos-\d+)/);
  assert.match(app, /ganar-mas-ui\.mjs\?v=(contenido-1|identidad-\d+|dialogos-\d+)/);
  assert.match(ui, /ganar-mas-juego\.mjs\?v=(contenido-1|identidad-\d+|dialogos-\d+)/);
  assert.ok(juego.includes('ganar-mas-contenido.mjs?v=dialogos-1'));
  assert.ok(player.includes('ganar-mas-contenido.mjs?v=dialogos-1'));
});

function consecutiveStudentTurns(dialogo) {
  const found = [];
  let previousStudent = false;
  for (const line of dialogo) {
    const student = /^t[uú]$/i.test(String(line.quien || '').trim());
    if (student && previousStudent) found.push(line.en);
    previousStudent = student;
  }
  return found;
}

test('diálogos: ningún día ni oficio tiene dos turnos seguidos del alumno', () => {
  const repeated = [
    { quien: 'Tú', en: 'First line.', es: 'Primera línea.' },
    { quien: 'Tu', en: 'Second line.', es: 'Segunda línea.' },
  ];
  assert.deepEqual(consecutiveStudentTurns(repeated), ['Second line.']);
  for (const oficio of OFICIOS_CONTENIDO) {
    for (const d of DIAS) {
      const data = getDia(d.dia, oficio);
      assert.deepEqual(consecutiveStudentTurns(data.dialogo), [], 'día ' + d.dia + ', oficio ' + oficio);
    }
  }
});

test('diálogos: el pago precede al recibo y el Día 26 responde a una propuesta', () => {
  const d7 = getDia(7).dialogo;
  const total = d7.findIndex(l => l.en === 'The total is twenty-five dollars.');
  const receipt = d7.findIndex(l => l.quien === 'Tú' && l.en.includes('Here is your receipt.'));
  assert.ok(total >= 0 && receipt > total + 1);
  assert.equal(d7[receipt - 1].quien, 'Mrs. Johnson');
  assert.match(d7[receipt - 1].en, /twenty-five dollars in cash/);

  const d26 = getDia(26).dialogo;
  assert.equal(d26[0].quien, 'Mr. Carter');
  assert.match(d26[0].en, /^I think we should move the boxes/);
  assert.match(d26[0].es, /^Creo que deberíamos mover las cajas/);
});
