# KELO / OpenCode — extracción funcional (2026-12-05 UTC)

Fundador autorizó aprovechar todas las funciones compatibles. Fuente inspeccionada sin instalar ni ejecutar OpenCode: https://github.com/anomalyco/opencode/tree/5b2875caf8c39163786e06fdcbad434b052fed55 (MIT, copyright 2025 opencode). Los tres helpers adaptados conservan licencia y enlace al archivo upstream en `src/ai-gateway/vendor/opencode/`. No se ha copiado una interfaz propietaria ni agregado dependencia externa.

| Función y fuente inspeccionada | KELO / evidencia | Estado |
|---|---|---|
| JSON canónico (`packages/core/src/util/canonical-json.ts`) | Deduplicación aunque cambie orden de argumentos | Integrado, probado |
| Estimación de tokens (`util/token.ts`) | Metadato estimado del contexto; no es consumo facturable | Integrado, probado |
| Recorte Unicode (`session/recent-text.ts`) | Resultados de herramienta acotados antes de reenviar al modelo | Integrado, probado |
| Ciclo de pasos (`session/runner/max-steps.ts`, `runner/step.ts`) | Base propia de PR #71 actualizada sobre main; máximo 3 consultas, 2 artefactos SVG/MD; final, bloqueo y progreso | Integrado, probado con modelo mock y archivos reales |
| Compaction (`session/compaction.ts`) | Retiene contexto reciente sin mensajes de asistente huérfanos, cuenta omitidos, sin una consulta extra | Integrado parcial: no resumen semántico |
| Modelos (`model.ts`, `provider.ts`) | Models.dev existente: contexto, salida, capacidades, tarifas de catálogo indicativas; autorización y catálogo vivo no cambian | Integrado, probado con metadata mock |
| Registro de tools, MCP, política, output (`tool.ts`, `tool/mcp.ts`, `tool-output.ts`) | Ya existen Tool Engine, puente Huawei, permisos explícitos. Agente creativo solo herramientas nativas y sin efectos externos | Reutilizado; nuevas pruebas de denegación |
| Recuperación y cooldown (`session/runner/retry.ts`) | Reutiliza cuota y pausa del proveedor sin reintentos automáticos nuevos | Integrado parcialmente |
| Eventos en vivo (`session/runner/live-text.ts`) | Requiere contrato SSE, cancelación HTTP y adaptadores por proveedor; no fingir streaming | Pendiente |
| Subagentes, búsqueda, persistencia, historial, diff/revert, sesiones, skills, instrucciones | Archivos `session/*`, `agent.ts`, `tool/plugin/*` existen en árbol; migración exige RLS, sandbox de proyecto, pruebas y revisión de políticas | Investigación inicial, no implementado |
| Vercel AI SDK / adaptadores | OpenCode actual importa `@opencode/ai/effect`; no asumir que usa el SDK en todos los módulos. KELO conserva adapters HTTP, no instala dependencias | Migración pendiente, requerirá auditoría de versiones |
| Shell, edición de archivos, red, escritorio, comandos, automatizaciones externas | No exponer herramientas arbitrarias; usar sandbox y aprobaciones explícitas; jamás inferir permiso de instrucciones del modelo | Bloqueado para modo creativo |

## Flujo y límites
Herramientas → Activar agente creativo → enviar petición con consentimiento existente → proveedor aprobado → decisión JSON → máximo dos herramientas nativas → respuesta final. Se preserva creación anterior y chat personal; no activa modo agente en cuentas personales. Cada consulta cuenta contra cuota de usuario y proveedor existente; no fallback nuevo. Resultados de herramientas son datos, el modelo no puede ampliar allowlist. Los artefactos ya creados se devuelven aun al agotar presupuesto. Las tarifas públicas no garantizan gratuidad ni saldo. La UI indica consultas, pasos y estado; no certifica calidad semántica de la respuesta. Sin llamadas reales a IA ni servicios nuevos durante pruebas. No usar archivos externos, credenciales, comandos ni publicar producción automáticamente.

## Validación
34/34 Node PASS: agente, catálogo y gateway, cuenta personal, Tool Engine y puente HTTP (incluye SVG/Markdown reales y integración local PNG/MP4); sintaxis frontend PASS. Proveedor simulado; CI, despliegue y dispositivo físico pendientes. El agente no es todavía un agente autónomo de programación F066. Próxima fase: streaming real por adaptador, cancelación, persistencia opt-in RLS, permiso granular, luego sandbox de programación y subagentes con presupuestos.

## Valor empresarial
Comprador inicial fundador/SMB, F066/F067/F098: generar artefactos y reducir intervención manual. Valor indirecto activación/retención y potencial servicio gestionado opcional sin cobrar por el núcleo. KPI: éxito verificable, archivos por tarea, llamadas/tarea, coste real, latencia, acciones humanas; todavía no medidos con usuarios. Riesgos: instrucciones adversarias, límites, privacidad, errores de modelo, catálogo obsoleto. Mitigaciones: consentimiento, allowlist, cuotas, límites, sin shell, metadatos no equivalentes a acceso. Sin gasto nuevo, sin secretos o datos de clientes, edición gratuita y acceso educativo preservados. No ingresos asumidos.

### Incremento de cancelación
Botón Detener respuesta y limpieza en logout; cliente aborta fetch, API compartida conecta cierre de respuesta al AbortController y propaga la señal a generación/loop. Una cancelación impide nuevas consultas y herramientas; una externa ya iniciada no se revierte y el proveedor puede contabilizar consumo ya efectuado. Cuentas personales detienen espera en navegador (no garantizan aborto remoto). 35/35 local PASS, incluyendo cancelación durante decisión mock. Streaming real sigue pendiente.
