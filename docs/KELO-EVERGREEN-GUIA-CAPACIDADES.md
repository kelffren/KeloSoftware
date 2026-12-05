# Guía: añadir una capacidad a KELO
Una capacidad es una función con contrato estable que cualquier módulo, automatización o agente puede invocar con `kelo.execute('dominio.accion@^1', params, ctx)`.

## 1. Escribe la implementación (se cargará solo al usarse)
```js
// mi-modulo/src/capabilities/impl/pdfMerge.js
export async function run(params, ctx) {
  // ctx.signal (cancelación/timeout), ctx.log(), ctx.providers.call(...), ctx.execute('otra.capacidad', ...)
  return { pages: 12 };
}
export function release() { /* opcional: libera recursos al salir de la caché */ }
```
## 2. Declara el manifiesto
Usa `defineCapability` de `packages/kelo-core`. Campos obligatorios: `id` (`dominio.accion`), `name`, `description` (10–500 caracteres), `category`, `version` (semver), `input`/`output` (JSON Schema), `dependencies`, `permissions`, `cost`, `resources.timeoutMs`, `status`, `entry` (ruta del archivo), `load: () => import('./impl/pdfMerge.js')`, `tests`, `compat`, `effects` (`none|local|external`) e `idempotent`. Opcionales: `providers`, `retry` (solo si `idempotent: true`), `tags`.
Reglas: efecto `external` exige `ctx.idempotencyKey` al ejecutar; no pongas `import` estático de la implementación en el manifiesto; no uses estado global mutable.
Ejemplo completo: `modules/virtual-office/src/capabilities/manifests.ts`.
## 3. Regístrala
Añade el manifiesto a la lista de su módulo (p. ej. `OFFICE_CAPABILITIES`) y a `scripts/evergreen/capabilities-list.mjs`.
## 4. Prueba, documenta y bloquea el contrato
- Escribe un test (en el archivo listado en `tests`) que mencione el `id` y ejecute la capacidad.
- Añade una fila en `docs/KELO-CAPABILITIES.md` con el id entre acentos graves.
- `node --experimental-strip-types scripts/evergreen/check-contracts.mjs --update` y commitea `packages/kelo-core/contracts.lock.json`.
## 5. Comprueba en local
```
node --experimental-strip-types scripts/evergreen/validate-manifests.mjs
node --experimental-strip-types scripts/evergreen/check-contracts.mjs
npm test --prefix packages/kelo-core && npm test --prefix modules/virtual-office
```
## Cambios incompatibles
Nunca cambies input/output/permisos/efectos de una versión publicada: el Guardian falla. Publica `2.0.0` y conserva la `1.x` (márcala `deprecated`; `disabled` impide resolverla y sirve de rollback).
## Herramientas con ventana en la oficina
Carga el componente con `import()` en `src/tools/lazyTools.ts` y renderízalo con `<ToolSlot toolId=... load=... />` para aislar errores.
