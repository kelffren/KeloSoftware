# Instrucciones obligatorias para agentes de IA y colaboradores

## ⚠️ RETENCIÓN PRIMERO — regla de construcción (orden del fundador, 2026-12-11)
Antes de crear o modificar cualquier cosa que el alumno toque, leer
[KELO — RETENCIÓN PRIMERO](docs/KELO-RETENCION-PRIMERO.md). En una frase:
usar las mecánicas adictivas de juegos y plataformas para hacer a la gente
adicta a estudiar, para su propio bien. **Primero retener** (si no retenemos
un minuto, el curso bonito no sirve), **después densidad académica** dentro
de los motores que retienen. Toda mecánica pasa el protocolo de emoción:
se prueba → si al fundador le produce emoción, se confirma con su hermana →
si a ella también, producción directa; si no, se descarta y se quita.
Adictiva pero funcional: cada minuto deja conocimiento. Guardarraíles: sin
apuestas, sin pagar por ventaja, sin humillar, sin retener con culpa o
vergüenza.

## Antes de trabajar
- Leer la [Constitución fundacional de KELO](docs/KELO-CONSTITUTION.md); es vinculante para decisiones de producto, acceso y monetización.
- Leer el [análisis técnico y traspaso entre modelos](docs/KELO-CODEBASE-ANALYSIS.md): resume arquitectura, flujos, estado verificado, riesgos y checklist de arranque. No sustituye a los documentos canónicos.
0. Leer primero [KELO MASTER ENGINEERING MAP](docs/KELO-MASTER-ENGINEERING-MAP.md). Localizar archivo y símbolo; distinguir oficina virtual, comercial y salida generada. Actualizar el mapa en el mismo cambio si se modifica la estructura o responsabilidad de módulos.
1. Leer [memoria operativa](docs/PROJECT_MEMORY.md), [roadmap](docs/ROADMAP.md) y [especificación](docs/ESPECIFICACION-DE-SOFTWARE.md).
2. Consultar secciones aplicables de ambos documentos maestros y comprobar código, commits y estado real. Identificar tarea, alcance, dependencias y posibles conflictos con otros agentes.
3. No sobrescribir trabajo ajeno: releer SHA antes de editar, usar ramas/PR cuando haya trabajo concurrente, reconciliar conflictos sin descartar cambios.
## Durante
Aplicar el flujo demo → real de [ROADMAP.md](docs/ROADMAP.md). Registrar por separado la prueba de experiencia y la evidencia de integración. Conectar las partes disponibles aunque otra dependa de permisos externos.
Preservar originales, usar APIs oficiales, secretos fuera del repositorio, pruebas verificables y estados reales. No sustituir requisitos por simulaciones. No activar gasto ni producción sin autorización. No exponer datos de clientes.
## Antes de terminar (incluso si falla)
- Registrar fecha UTC, agente, tarea, qué cambió, por qué, commit/migración, prueba, resultado y próximo paso en docs/PROJECT_MEMORY.md.
- Actualizar roadmap si cambian estados o prioridades. No marcar integración verificada sin prueba real.
- Releer memoria antes de escribir para preservar aportes concurrentes. Compactar según sus reglas.
- Informar bloqueos y distinguir implementado de probado. La tarea no se considera cerrada sin registro.
Aplica a ChatGPT, Grok, otros agentes y humanos. Estas instrucciones requieren que el agente las lea; no constituyen por sí mismas un control técnico de CI.

## Memoria empresarial y monetización (obligatorio)
- Antes de trabajar, leer también [plan maestro de monetización](docs/KELO-MONETIZATION-PLAN.md) y [registro de ideas](docs/KELO-IDEA-LEDGER.md).
- Cada función nueva o modificada: documentar en el mismo cambio comprador, valor, hipótesis de ingresos o valor indirecto, costes, riesgos, dependencias, KPI, evidencia y estado. Si es gratuita, justificar su papel. No inventar ingresos ni activar cobros/gastos sin autorización.
- Cuando haya tiempo de trabajo autorizado, investigar cómo rentabilizar funciones existentes y nuevas: casos reales, modelos comerciales, precios, licencias y fuentes oficiales fechadas. Registrar hipótesis y próximos experimentos; no desviar una tarea urgente sin motivo.
- Al terminar cada intervención o conversación relevante accesible: preservar ideas, alternativas, decisiones, planes, cambios, bloqueos y resultados en el registro de ideas, memoria operativa y documentos canónicos según corresponda. Si no hay acceso al repo, indicar qué queda por publicar; no afirmar haber guardado lo que no se guardó. No copiar secretos o datos personales.
- Distinguir propuesta, decisión, investigación, implementación, verificación, descarte y bloqueo. Conservar identificadores y enlaces; verificar antes de afirmar que funciona.
- Revisión semestral objetivo 2027-06-04: consolidar duplicados y archivar con motivo e historial, sin destruir evidencia. Esta fecha no constituye por sí sola una tarea programada.

## Control constitucional obligatorio
- Preservar edición funcional gratuita con código accesible bajo licencia que permita copiar y adaptar; no sustituir por demo. Verificar derechos de terceros; licencia concreta pendiente de aprobación.
- Academy: mínimo 80% gratuito sin suscripción, máximo 20% de pago/personalizado. No exigir trabajo voluntario; remunerar docentes contratados, facilitar conferencias gratuitas voluntarias de vendedores en salón de estudio.
- Cada nueva función o cambio de precio/acceso debe documentar compatibilidad constitucional y evidencia. Si hay conflicto, bloquear o reformular; no modificar artículos ni inventar excepciones sin autorización explícita del fundador registrada en Git.

## Catálogo de oportunidades de producto
- Consultar [catálogo maestro de 100 funcionalidades](docs/KELO-FEATURE-CATALOG.md) para planificación y nuevas propuestas. Mantener IDs F001–F100; ampliar con IDs nuevos, sin renumerar. Antes de desarrollar, comprobar selección del fundador, código existente, dependencias, hipótesis comercial y constitución. Actualizar estado y evidencia en el mismo cambio; no tratar el catálogo como autorización de ejecución.

## La Escalera y eliminación de esfuerzo humano
- Leer [KELO Business Ladder](docs/KELO-BUSINESS-LADDER.md). Diseñar primero para el fundador como usuario real; identificar etapa empresarial, problema y esfuerzo eliminado. One Button First, fluidez, configuración automática segura y accesibilidad sin conocimientos técnicos.
- Investigar flujos públicos de competidores y licencias compatibles; medir tiempo, clics, decisiones, errores y éxito antes/después. No confundir automatización con omitir consentimiento o seguridad. Facilitar independencia y portabilidad; no prometer ingresos. Pagos de terceros sin custodia propia como dirección de diseño, sujetos a validación y autorización.

## Mandato del fundador: clonar tecnologías
Cuando el fundador diga «clona», importar código fuente mediante GitHub Actions a `Tecnologías para Despiezar/<proyecto>/` en main, conservando licencia, URL y SHA upstream. No ejecutar código externo ni descargar pesos automáticamente. Si la licencia no permite redistribución, registrar referencia sin copiar. Verificar resultado de Actions antes de afirmar importación completada.

## Incorporación universal de agentes
Leer [manual universal de ingeniería](docs/KELO-AGENT-ONBOARDING.md) antes de trabajar. Aplicar auditoría remota por defecto; clonación solo según mandato explícito. El manual complementa, no sustituye, estas reglas.

## KELO Agent Ledger — obligación transversal del fundador
- **Antes de cualquier cambio**, leer [KELO Agent Ledger](docs/agent-ledger/README.md), revisar tareas activas y PR y publicar un evento START con agente/modelo, UTC, tarea, rama, SHA base y alcance. Usar rama propia y PR borrador cuando se pueda.
- Registrar UPDATE durante el trabajo y cada retirada parcial; al entregar, añadir FINISH (pruebas satisfactorias y sin bloqueos), BLOCKED, CANCELLED o REVERT con referencia al evento original. No modificar/borrar eventos ni inventar evidencia.
- Sin registro publicado, la tarea no está terminada. Ejecutar `node scripts/agent-ledger.mjs verify` y `node scripts/agent-ledger.mjs check <SHA-base>`; preservar la memoria operativa y demás documentos. Un mismo procedimiento para ChatGPT, Grok, DeepSeek, OpenCode y humanos.

## Regla número uno de experiencia
Mantener el flujo dentro de KELO según la regla de experiencia interna de la Constitución. Priorizar integración nativa y autorizada; no sustituir un módulo por un directorio de enlaces ni eludir restricciones de terceros.

## Regla del fundador: comprensión en 60 segundos
- Toda funcionalidad, módulo, capacidad, API, configuración, migración y cambio debe quedar documentado en el mismo PR. Un desarrollador junior debe poder comprender su propósito, punto de entrada, flujo principal y forma de reutilización en menos de 60 segundos de lectura inicial.
- Comentar íntegramente el código propio a nivel de archivos, funciones, clases, contratos y bloques lógicos: explicar qué hacen, por qué existen, entradas, salidas, dependencias, efectos secundarios, permisos, errores y decisiones no obvias. Usar JSDoc, docstrings o el formato idiomático del lenguaje. No sustituir claridad por comentarios redundantes línea a línea.
- Cada módulo debe incluir una guía rápida con ejemplo ejecutable, ubicación, dependencias, instrucciones de prueba y solución de errores frecuentes. Mantener actualizado el mapa maestro y el registro de agentes; no documentar secretos ni afirmar pruebas no realizadas.
- Usar nombres descriptivos, formato legible y funciones pequeñas. No minificar código fuente propio; minificar únicamente artefactos generados. Preservar licencias y fuentes de terceros; documentar sus adaptadores sin alterar copias upstream innecesariamente.
- Antes de entregar, revisar documentación y comentarios junto al código; si faltan o están desactualizados, la tarea no está terminada. Aplicar a todo código nuevo o modificado y corregir deuda histórica progresivamente. La meta de 60 segundos requiere validación humana, no una afirmación automática.
