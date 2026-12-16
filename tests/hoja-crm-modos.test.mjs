import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const hoja = read('site/dashboard/hoja-crm.mjs');
const commercial = read('site/commercial.js');
const nav = read('site/kelo-nav-atras.js');
const dashboard = read('site/dashboard/dashboard.js');
const app = read('site/app.js');

test('cada hoja abre en su modo: reservar, vender y agenda', () => {
  assert.match(app, /openHojaCrm\('Reservar','[^']+','reservar'\)/);
  assert.match(app, /openHojaCrm\('Vender','[^']+','vender'\)/);
  assert.match(dashboard, /openHojaCrm\('Agenda', '[^']+', 'agenda'\)/);
  assert.match(dashboard, /openHojaCrm\('Vender', '[^']+', 'vender'\)/);
  assert.match(hoja, /root\.dataset\.modo = modo/);
});

test('reservar sin bloques genéricos antes de elegir cliente', () => {
  assert.match(hoja, /\[data-modo="reservar"\] \.kc-actions,\s*\n\s*\.hoja-crm\[data-modo="reservar"\] \.kc-filters\{display:none!important\}/);
  assert.match(commercial, /id='crmSearch'|id = 'crmSearch'|search\.id='crmSearch'/);
  assert.match(commercial, /Elige el cliente/);
});

test('agenda sin botón Ver agenda ni filtros, citas por fecha', () => {
  assert.match(hoja, /\[data-modo="agenda"\] #crmAgenda/);
  assert.match(hoja, /\[data-modo="agenda"\] \.kc-filters/);
  assert.match(commercial, /sort\(\(a,b\)=>Date\.parse\(a\.due_at\)-Date\.parse\(b\.due_at\)\)/);
  assert.match(commercial, /Sin citas ni entregas próximas\./);
});

test('vender con filtro de oportunidades sin botones duplicados', () => {
  assert.match(hoja, /\[data-modo="vender"\] #availableChats/);
  assert.match(hoja, /\[data-modo="vender"\] #activeChats/);
  assert.doesNotMatch(hoja, /\[data-modo="vender"\] \.kc-filters\{display:none/);
});

test('flecha atrás siempre: barra dentro de la hoja, fuera del scroll', () => {
  assert.match(nav, /\.rd-sheet > \.knav-bar\{position:static/);
  assert.match(nav, /sheetInner\.prepend\(bar\)/);
  assert.match(nav, /'← Atrás'/);
  assert.match(nav, /'⌂ Inicio'/);
  // «Sigue por aquí» va dentro del scroll, debajo del contenido real.
  assert.match(nav, /querySelector\('\.rd-scroll'\) \|\| sheet\.querySelector\('\.rd-sheet'\)/);
  // En diálogos la barra interior queda fija al hacer scroll.
  assert.match(nav, /\.knav-inbar\{[^}]*position:sticky/);
});

test('cambiar de filtro dentro de la hoja cambia su modo y título', () => {
  assert.match(commercial, /hoja\.dataset\.modo=modo/);
  assert.match(commercial, /value==='reserve'\?'reservar':value==='agenda'\?'agenda':'vender'/);
});
