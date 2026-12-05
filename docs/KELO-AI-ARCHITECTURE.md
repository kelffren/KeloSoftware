# KELO AI — arquitectura propia
2026-12-05 UTC. Decisión del fundador: continuar deconstruyendo OpenCode, conservar Groq real y ofrecer interacción conversacional familiar con identidad visual KELO.

## Diseño implementado
1. Catálogo público de metadatos: https://models.dev/api.json (cache de una hora; no se envían mensajes ni claves). No implica conexión o gratuidad.
2. Autorización: API Center/baúl existente, modelos aprobados, admin, consentimiento por proveedor y límites vigentes.
3. Motor de adaptadores: KELO mantiene integración HTTP propia de siete proveedores privados. Groq verifica su catálogo; modo automático recupera modelos compatibles dentro de Groq. Elección explícita nunca cambia silenciosamente de modelo. AI Horde sigue exclusivamente en laboratorio sintético.
4. Interfaz KELO AI: chats de sesión, consultas, historial temporal, selector, estado, reintento, copia, diseño móvil y escritorio. Sin almacenamiento persistente ni transmisión a terceros distintos del proveedor elegido.
5. El catálogo global cuenta metadatos registrados; solo los modelos autorizados son seleccionables. API keys nunca llegan a navegador. El chat no ejecuta código ni acciones externas.

## Investigación y siguiente arquitectura
- OpenCode https://opencode.ai/docs/providers/ separa catálogo, conexión y elección de modelo; inspiración de arquitectura, no copia de interfaz o activos.
- Models.dev https://models.dev/ aporta datos de capacidades y precios de catálogo. No equivale a saldo ni a acceso gratuito.
- Vercel AI SDK https://ai-sdk.dev/ es candidato para unificar adapters y streaming posterior. En esta versión se conserva el adapter HTTP funcional para evitar regresión; SDK aún no integrado.
- Siguiente: evaluar SDK, streaming y cancelación, chats persistentes opt-in con RLS, herramientas de lectura de proyecto, sandbox aislado, permisos explícitos y revisión antes de ejecutar o modificar archivos. No hay agente autónomo actualmente.

Prueba: motor y pruebas estáticas Node, mocks de proveedor y catálogo. Prueba física y autenticada de la UI nueva pendiente. No se autorizan costes nuevos; no se modifican credenciales, límites, ni roles.

## Evidencia de publicación
Commit d9a06b8b791094dd693ccad9d5e8d6efb6596d3d: 23/23 pruebas Node PASS; Inbox CI y Pages PASS; Render LIVE; health 200 y catálogo sin sesión 401. Prueba visual y autenticada nueva pendiente.

## Evolución: KELO Tool Engine
Se supera la limitación histórica «sin herramientas» para dos acciones nativas y operaciones MCP explícitas. `toolMode` envía al proveedor el contexto autorizado y un contrato de plan JSON; el backend valida y ejecuta exclusivamente poster/document. Los conectores externos son manuales, solo para admin, habilitados por configuración privada del host, sin shell ni comandos proporcionados por el cliente. Se incluyen ocho adaptadores opcionales y ejemplo GitHub MCP; OpenCut no tiene automatización verificada. Evidencia: 18/18 Node, PNG/MP4 reales locales, proveedor simulado para nuevo flujo. No prueba autenticada en producción. Ver [manual](../modules/tool-engine/README.md).

## Puente de herramientas locales fase 2
`tool-bridge.mjs` gestiona trabajos autenticados por propietario y credencial existente del equipo. Worker Python de Windows consulta por HTTPS saliente, ejecuta únicamente poster_png, image_video y render_card con dependencias instaladas; resultados fragmentados con SHA-256, ≤2 MiB, 15 min de retención, máximo 4 activos/pendientes. Modo creación Groq puede encolar trabajos para el propietario, nunca para otro administrador. No shell, no cola durable, no puertos abiertos. 24/24 pruebas locales incluidas PNG/MP4 real vía HTTP, modelo simulado; Windows/Render autenticado pendientes. Ver [manual](../modules/tool-engine/README.md).

## Composición de herramientas y resiliencia fase 3
El plan validado puede encolar `poster_pdf` y `promo_video` además de tres contratos previos. El worker anuncia PDF con Pillow y reel solo con Pillow + FFmpeg; el reel es una ejecución local acotada, no generación de video IA. La transferencia admite repetición idéntica de fragmentos y final, no repetición de la orden. Cancelación propietario solo en cola. 25/25 pruebas, cuatro formatos reales y ACK perdido simulado sobre HTTP real; Huawei física pendiente.

## Agente creativo acotado
`agentMode` explícito sobre `freeChat`: máximo 3 consultas y 2 herramientas nativas, cuota por consulta, sin fallback nuevo ni shell. Resultados parciales y trazabilidad visible; Models.dev añade capacidades, contexto, salida y tarifas indicativas. Helpers MIT adaptados con licencia. 34/34 local; proveedor mock; CI y despliegue pendientes. Ver [auditoría](KELO-OPENCODE-EXTRACTION.md).

## Fase 2 — streaming, memoria y especialistas
Groq conversación por Vercel AI SDK compatible, URL fija y sin nuevos reintentos; API NDJSON, cancelación y texto incremental real. Historial local persistente opt-in, sin credenciales ni sincronización. Equipos de tres especialistas con cuota por consulta, código de un archivo descargable y revisión de modelo, nunca ejecutado. 52/52 Node y smoke modular local PASS; CI y prueba física pendientes. [Auditoría](KELO-OPENCODE-EXTRACTION.md).
