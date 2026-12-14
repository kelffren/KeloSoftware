// Pruebas del menú compartido (site/kelo-micro.js) y del desplegable de métricas de correo (dashboard.js).
// Ejecutar: node --test tests/kelo-menu-dropdown.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { leerEstadoCorreos, guardarEstadoCorreos, CORREOS_CLAVE } from '../site/dashboard/dashboard.js';

// Carga kelo-micro.js con un DOM mínimo para llegar a sus funciones puras (window.KeloMicro.menu._*).
const noop = () => {};
const win = { matchMedia: () => ({ matches: false }), addEventListener: noop };
const doc = { readyState: 'complete', addEventListener: noop, querySelectorAll: () => [], dispatchEvent: noop };
vm.runInNewContext(readFileSync(new URL('../site/kelo-micro.js', import.meta.url), 'utf8'),
  { window: win, matchMedia: win.matchMedia, document: doc, navigator: {}, CustomEvent: class {}, localStorage: {}, setTimeout, clearTimeout, requestAnimationFrame: noop, Node: {}, innerWidth: 390, innerHeight: 844 });
const { _calcularPosicion: pos, _parseAcciones: parse } = win.KeloMicro.menu;
const dentro = (p, v) => p.left >= 8 && p.left + p.ancho <= v.w - 8 && p.top >= 0 && p.top + p.alto <= v.h;

test('abre hacia abajo si cabe', () => {
  const p = pos({ left: 20, right: 120, top: 100, bottom: 144, width: 100 }, { w: 200, h: 180 }, { w: 390, h: 844 });
  assert.equal(p.lado, 'abajo'); assert.ok(dentro(p, { w: 390, h: 844 }));
});
test('se voltea hacia arriba si abajo no cabe y arriba hay más espacio', () => {
  const p = pos({ left: 20, right: 120, top: 700, bottom: 744, width: 100 }, { w: 200, h: 300 }, { w: 390, h: 800 });
  assert.equal(p.lado, 'arriba'); assert.ok(p.top + p.alto <= 700);
});
test('no se sale por la derecha: se alinea al borde derecho del disparador', () => {
  const v = { w: 390, h: 844 };
  const p = pos({ left: 300, right: 380, top: 100, bottom: 144, width: 80 }, { w: 240, h: 150 }, v);
  assert.ok(dentro(p, v)); assert.equal(Math.round(p.left + p.ancho), 380);
});
test('si no cabe entero limita la altura (el menú se desplaza por dentro)', () => {
  const v = { w: 820, h: 300 };
  const p = pos({ left: 500, right: 700, top: 120, bottom: 160, width: 200 }, { w: 210, h: 400 }, v);
  assert.ok(dentro(p, v)); assert.ok(p.alto < 400);
});
test('parseAcciones: texto con | y JSON con icono/detalle', () => {
  assert.equal(JSON.stringify(parse('Abrir:abrir|Ver agenda:click:#a')), JSON.stringify([{ label: 'Abrir', accion: 'abrir' }, { label: 'Ver agenda', accion: 'click:#a' }]));
  assert.equal(parse('[{"label":"X","accion":"abrir","icono":"mas"}]')[0].icono, 'mas');
});
test('métricas de correo: cerrado por defecto y recuerda el estado', () => {
  const mem = new Map(); const st = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v) };
  assert.equal(leerEstadoCorreos(st), false);
  guardarEstadoCorreos(st, true); assert.equal(mem.get(CORREOS_CLAVE), '1'); assert.equal(leerEstadoCorreos(st), true);
  guardarEstadoCorreos(st, false); assert.equal(leerEstadoCorreos(st), false);
  assert.equal(leerEstadoCorreos({ getItem() { throw new Error('x'); } }), false);
});
