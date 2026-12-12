/** Cobros · Registro Diario Rápido: cálculo sin doble conteo, consolidación
 *  de varios registros del mismo día, periodos y memoria de precios. */
import test from 'node:test'; import assert from 'node:assert/strict';
import { entryTotals, consolidate, periodTotals, chipAmounts, remember, loadStore, saveStore } from '../site/cobros/registro-diario.mjs';

test('bruta/operativa/deuda/flujo sin doble conteo de inventario', () => {
  // Vende 3 relojes $50 (costo $20), compra 2 cajas $300, ads $30, gasolina $20, préstamo $100.
  const t = entryTotals({ sale:50, cost:20, watches:3, boxPrice:300, boxes:2, ads:30, gas:20, loan:100 });
  assert.equal(t.ventas, 150); assert.equal(t.bruta, 90);          // (50-20)*3, costo una sola vez
  assert.equal(t.operativa, 40);                                    // 90-30-20; préstamo no es gasto
  assert.equal(t.deuda, 100); assert.equal(t.inventario, 600);      // cajas no restan de operativa
  assert.equal(t.flujo, 150 - 50 - 100 - 600);                      // caja real del día
});
test('dos registros del mismo día consolidan sin sobrescribir ni duplicar', () => {
  const day = '2026-12-12';
  const a = { id:'a', date:day, sale:50, cost:20, watches:2, gas:20 };
  const b = { id:'b', date:day, sale:50, cost:20, watches:1, ads:10, loan:50 };
  const t = periodTotals([a,b], 'dia', new Date('2026-12-12T15:00:00'));
  assert.equal(t.registros, 2); assert.equal(t.ventas, 150); assert.equal(t.bruta, 90);
  assert.equal(t.operativa, 60); assert.equal(t.deuda, 50); assert.equal(t.flujo, 150-30-50);
  assert.equal(consolidate([a]).gastos, 20); // el gasto de a no se duplica al sumar b
});
test('periodos semana/mes/año', () => {
  const es = [{date:'2026-12-12',sale:10,watches:1},{date:'2026-12-01',sale:10,watches:1},{date:'2025-12-12',sale:10,watches:1}];
  const now = new Date('2026-12-12T15:00:00'); // sábado; semana lun 7 - dom 13
  assert.equal(periodTotals(es,'semana',now).ventas, 10);
  assert.equal(periodTotals(es,'mes',now).ventas, 20);
  assert.equal(periodTotals(es,'ano',now).ventas, 20);
});
test('memoria: últimos precios por producto y gastos frecuentes primero', () => {
  const store = { entries:[], products:{}, freq:{} };
  remember(store, { product:'Reloj X', sale:50, cost:20, gas:25 });
  remember(store, { product:'Reloj X', sale:55, cost:20, gas:40 });
  assert.deepEqual(store.products['Reloj X'], { sale:55, cost:20 });
  assert.deepEqual(chipAmounts(store.freq.gas).slice(0,2), [40,25]);
});
test('persistencia local: guardar y recargar', () => {
  const mem = new Map(); const storage = { getItem:k=>mem.get(k)??null, setItem:(k,v)=>mem.set(k,v) };
  const store = { entries:[{id:'a',date:'2026-12-12',sale:50,watches:1}], products:{}, freq:{} };
  assert.equal(saveStore(store, storage), true);
  assert.equal(loadStore(storage).entries.length, 1);
});
