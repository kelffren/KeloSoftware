# KELO Agent Ledger — registro obligatorio de ingeniería
Decisión del fundador · 2026-12-05 · Aplicable a ChatGPT, Grok, DeepSeek, OpenCode, otros agentes y humanos.
**Fuente canónica:** los registros JSON de [entries/](entries/), el historial de Git y los PR. Este documento es el punto de entrada, no un archivo de auditoría que se reescribe.

## Principio
Sin registro no hay tarea terminada. Registrar inicio, cambios, correcciones, reversiones, pruebas, bloqueos y entrega. Se añade un archivo por evento bajo `docs/agent-ledger/entries/<task>/0001.json`, `0002.json`, etc. Cada evento contiene el SHA-256 de los bytes exactos del anterior; el primero usa null. Git enlaza los commits y conserva los diffs. No es una blockchain pública, no tiene minería y no proporciona inmutabilidad contra un administrador que pueda reescribir todo Git. No almacenar secretos, llaves, datos personales ni texto privado del cliente.

## Cómo colaborar en paralelo
1. Leer AGENTS.md, mapa maestro, manual universal, PR abiertos y los últimos eventos del módulo. Localizar archivos/símbolos; consultar al coordinador si dos tareas pisan el mismo archivo.
2. Crear rama única (por ejemplo `agent/deepseek/<task>`) desde main actualizado. ID único: `yyyymmdd-agente-modulo-sufijo` (minúsculas, números y guiones; sufijo aleatorio). Un responsable por task; otros agentes crean su propio task y enlazan el anterior mediante related.
3. Antes de editar código, escribir START, guardar y publicar commit en la rama. Abrir PR borrador si se dispone de permisos, indicando el ID y alcance. Así se puede ver trabajo activo incluso sin fusionarlo. Si solo se publica START en main mediante PR documental, usar la misma rama de trabajo para el próximo evento. No declarar que un agente está activo si solo se le asignó una tarea.
4. Hacer commits pequeños. Añadir UPDATE ante cambio de alcance, hallazgo, transferencia o retirada parcial; incluir archivos, síntomas, cambios, commit(s) reales, evidencia y siguiente paso. Nunca editar eventos ya publicados. Un error en el registro se corrige añadiendo una nueva tarea/evento referenciado; no borrar el evento equivocado.
5. Antes de entregar, releer main y resolver conflictos. Registrar FINISH, BLOCKED, CANCELLED o REVERT. FINISH exige evidencia de al menos una prueba satisfactoria y ningún fallo pendiente ni bloqueo de aceptación; si no se cumple, BLOCKED. REVERT es una nueva tarea terminal que referencia el evento original y explica qué se deshizo, por qué y cómo se verificó. No se reabre una cadena terminal: crear otra tarea y referenciar la anterior.
6. Publicar el registro con el cambio, completar memoria y mapa si corresponden, enlazar PR/commits y verificar CI. Si se descubre un fallo posterior, documentar en una tarea nueva, con referencia al evento y pasos de reproducción. Usar git revert cuando sea apropiado, nunca reset/force-push para esconder trabajo.
7. Si no se puede registrar por permisos o conectividad, estado NO CERRADO. Informar el evento preparado, causa y qué falta publicar.

## Contrato de cada evento (v1)
| Campo | Obligación |
|---|---|
| version, task, seq | 1, ID de tarea, secuencia desde 1 |
| time | UTC ISO 8601 |
| agent, model | Identidad declarada por quien trabajó, modelo/versión si se conoce, si no "unknown" |
| type | START, UPDATE, FINISH, BLOCKED, CANCELLED, REVERT |
| previous | null para START; SHA-256 exacto del archivo anterior en la cadena |
| branch, base | Rama de trabajo y SHA leído al empezar; no cambiar durante la tarea |
| summary, paths | Objetivo y rutas relativas reales (directorio terminado en / solo para un conjunto justificado) |
| changes | Lista de qué hizo, razón y pruebas/commits disponibles; vacío permitido al iniciar |
| undone | Lista de modificaciones eliminadas, sustituidas o revertidas (o []) |
| tests | Objetos command/result/evidence; result PASS, FAIL, SKIP o NOT_RUN. No inventar resultados |
| blockers | Bloqueos concretos o [] |
| related | IDs de eventos existentes en formato task/0001; obligatorio para REVERT |
| next | Siguiente paso, pendiente de despliegue o entrega; no confundir CI con prueba física |

La identidad y hora son declaraciones del agente, contrastables con el autor/fecha del commit y PR; no constituyen firma de una identidad de proveedor. La cadena por tarea evita conflictos de escritura globales. Para listar actividad, consultar ramas/PR activos y los eventos, no solo main, donde se ven los entregables integrados. Estado último START/UPDATE = en curso; BLOCKED = no cerrado con éxito; CANCELLED = cancelado; FINISH = entrega comprobada en alcance declarado; REVERT = reversión comprobada.

## CLI (Node >=22.13, sin dependencias nuevas)
Desde raíz del repo:
- `node scripts/agent-ledger.mjs status`: vista por tarea del último evento.
- `node scripts/agent-ledger.mjs verify`: valida formato, transiciones, referencias, secuencia y hashes.
- `node scripts/agent-ledger.mjs append /tmp/event.json`: agrega evento con version/seq/time/previous generados; preparar JSON con task,agent,model,type,branch,base,summary,paths,changes,undone,tests,blockers,related,next. Reutilizar esos datos en el siguiente evento, actualizar resultados. No requiere claves.
- `node scripts/agent-ledger.mjs check <SHA-base-de-comparación>`: comprueba que no se modificó/eliminó ningún evento existente, hay nuevos eventos, las rutas modificadas están registradas y las tareas con código están cerradas o bloqueadas explícitamente. Usar --allow-open solo para PR borrador.
- `node --test tests/agent-ledger.test.mjs`: pruebas de integridad.

Si el agente solo dispone del API de GitHub, puede crear directamente los JSON con los mismos campos, usando la secuencia y el SHA-256 de los bytes exactos del evento anterior; no realizar escrituras sobre archivos de eventos anteriores. Un cambio sin registro tiene que fallar el nuevo check; para que además impida fusionar un PR, el dueño debe exigir el check "Agent Ledger" mediante protección de main (no activar cambios de permisos automáticamente). Las fusiones/direct pushes que eludan protección solo se detectan a posteriori por el workflow de push. El código del validador y workflow son parte de la frontera de confianza y deben revisarse especialmente. Git sin force-push y protección de rama, cuentas diferenciadas y commits firmados mejorarían la garantía, no se asume que estén configurados.

## Compatibilidad y despliegue
Las tareas y PR anteriores a esta fecha no se inventan retroactivamente: al continuar uno, registrar una tarea de continuación, referencias a commits/PR históricos y estado real. El próximo cambio de cualquier agente debe adoptar este protocolo. La memoria operativa sigue siendo el resumen y el roadmap conserva prioridades; el Ledger es la evidencia técnica granular, no sustituye a ninguno.
Coste: sin nuevo servicio ni dependencia ni cobro; valor indirecto: reducir retrabajo, tiempos de investigación y regresiones. KPI: cambios con evento válido, reversiones trazables, tiempo para identificar regresión, tareas abiertas/bloqueadas. Riesgos: falsedad de declaraciones, ramas divergentes, bypass de CI o reescritura por administrador. Compatible con edición gratuita y adaptable; sin impacto en acceso o cobros.
