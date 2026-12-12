# Cobros · Registro Diario Rápido (guía 60 segundos)

**Qué es:** la contabilidad diaria del fundador sin Excel. Botón
«Contabilidad» en Inicio (donde estaba «Cobrar», oculto desde el commit
`7ffffe0` por la regla `data-crm-checkout`; restaurado 2026-12-12).

**Flujo (pocos toques):** tocar categorías (Venta, Cajas, Publicidad,
Gasolina, Comida, Peajes, Préstamo) → tocar importes en chips o escribir
otro → cantidad con +/− → **Guardar registro** (fijo abajo). Solo aparecen
los campos de las categorías tocadas. Sin listas desplegables.

**Memoria:** últimos precios de venta/compra por producto (productos
creados por el fundador, sin catálogo inventado) e importes frecuentes de
gasto aparecen primero en los chips.

**Cuentas sin doble conteo:** bruta = (venta − costo) × relojes;
operativa = bruta − publicidad/gasolina/comida/peajes; préstamo = deuda
(no gasto); cajas = inventario (solo flujo). Flujo = ventas − gastos −
deuda − compra de cajas. Varios registros el mismo día se suman, nunca se
sobrescriben. Historial editable/borrable tocando el registro; resúmenes
Hoy/Semana/Mes/Año.

**Persistencia:** `localStorage` `kelo.cobros.registro.v1` siempre +
sincronización Supabase por RPC `kelo_registro_diario_*` cuando se aplique
`docs/sql/kelo_registro_diario.sql` (manual, una vez). La UI declara
«Sincronizado» o «Guardado en este teléfono». Reutiliza `base/pub` de
`core/seller-config.js` y el token de sesión del dashboard.

**Conexión con módulos:** al guardar emite `kelo:cobros-registro`
(detail: entry + totales del día) y expone `cobrosTotals(periodo)` para
métricas/inventario/ventas sin abrir la UI.

**Archivos:** `registro-diario.mjs` (cálculo puro + UI), `registro-diario.css`.
**Pruebas:** `node --test tests/registro-diario.test.mjs`.
