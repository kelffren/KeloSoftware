# Instrucciones obligatorias para agentes de IA y colaboradores
## Antes de trabajar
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
