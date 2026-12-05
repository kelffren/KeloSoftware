# ADR 0001 — KELO Evergreen: registro de capacidades y motor de ejecución bajo demanda
- Estado: aceptada (fase 1). Fecha: 2026-12-05. Origen: orden de ingeniería KELO EVERGREEN ENGINE.

## Contexto
KELO crece por acumulación de módulos (oficina virtual, TV, radio, navegador, CRM, herramientas). Cargar todo al inicio y compartir proceso hace que un fallo o el peso de una herramienta afecte a las demás.

## Decisión
1. `packages/kelo-core` (JS ESM sin dependencias, navegador + Node, sin estado global): registro de capacidades por manifiesto versionado, motor `execute(ref, params, ctx)`, proveedores intercambiables, workflows DAG y descubrimiento selectivo para IA.
2. El registro guarda solo metadatos; la implementación es un `import()` dinámico ejecutado al invocar. Caché LRU con `release()`. Para catálogos enormes, índice compacto + manifiestos en shards.
3. El motor nunca lanza: devuelve `{ok, data|error, traceId, timings}`. Timeout, AbortSignal, cola acotada con contrapresión, reintentos solo en capacidades idempotentes, claves de idempotencia obligatorias con efectos externos, circuit breaker por capacidad y por proveedor.
4. En la oficina, cada ventana flotante pesada (tele, radio, navegador web, navegador KELO) va en `React.lazy` + error boundary (`ToolSlot`/`ToolBoundary`). Cuatro capacidades de la oficina se registran como piloto.
5. Guardian (`scripts/evergreen/`): ciclos (madge), duplicación (jscpd), manifiestos válidos/probados/documentados, compatibilidad de contratos (`contracts.lock.json`), límite de líneas del núcleo, presupuesto de bundle y chunks perezosos, compuerta de escala rápida, pruebas.

## Alternativas descartadas
- Reescribir módulos de golpe (la orden exige migración progresiva).
- Dependencias externas (ajv, semver, p-queue): se implementó el subconjunto necesario para mantener el núcleo sin dependencias ni licencias que revisar.
- SQLite/servicio para el índice: no funciona igual en navegador y Node sin dependencias.

## Consecuencias
- Positivas: arranque sin cargar herramientas; un fallo queda aislado en su ventana/capacidad; contratos protegidos en CI.
- Límites conocidos: JSON Schema es un subconjunto; la memoria del índice crece ~1,6 KB por capacidad; arranque de 1M ≈ 19 s sin snapshot; no hay workers ni aislamiento de procesos aún; health checks, feature flags y rollback por capacidad quedan para fases siguientes (el estado `disabled` ya impide resolver una versión).
- Deuda consciente fuera de alcance: rama `fix/virtual-office-security-build` y vulnerabilidad de `ws` no se tocan.
- El workflow del Guardian necesita instalarse manualmente en `.github/workflows/` (el token de la caja no tiene el alcance `workflow`).
