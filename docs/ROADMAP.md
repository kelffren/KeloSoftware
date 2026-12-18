# Roadmap KELO Software
Actualizado 2026-11-28. Ver [memoria operativa](PROJECT_MEMORY.md) para evidencia y decisiones. Prioridades sujetas a documentos maestros.
| ID | Módulo | Estado | Criterio de cierre |
|---|---|---|---|
| R01 | Seller Zero WhatsApp / HTTPS | Piloto verificado históricamente | Revalidar firma, deduplicación, aislamiento por número, envío, persistencia y despliegue; piloto con un número, después tres bajo misma app. |
| R02 | Identidad multiusuario y cola (E01) | Panel de solicitudes y chats activos implementados; permisos probados en SQL; entrega piloto pendiente | Alta/login, solicitud, aprobación atómica, historial y envío anónimo; pruebas admin y dos vendedores, aislamiento tenant. |
| R03 | Eventos y auditoría (E02) | Acciones comerciales con actor y hora | Eventos durables, actor, hora, trazabilidad, permisos y pruebas. |
| R04 | CRM e Inbox (E06) | Bandeja, siete etapas y ficha implementadas | Pendientes/respondidos, última respuesta, embudo, ficha, prioridades, estados entrega, plantillas, opt-out y medios. |
| R05 | Agenda y seguimiento | Agenda operativa; avisos externos pendientes | Tareas, llamadas, entregas, vencimientos y recordatorios verificables. |
| R06 | Métricas comerciales | Parcial | Datos reales, tiempos de respuesta, conversiones y denominadores auditables. |
| R07 | Meta Ads (E05) | Pendiente | Lectura y atribución; publicación solo con aprobación. |
| R08 | Tienda, pedidos, pagos, ledger y comisiones | Pendiente | Flujo verificable conforme a documentos maestros. |
| R09 | Inventario y productos | Pendiente | Existencias y movimientos verificables. |
| R10 | IA comercial | Aplazada | No iniciar sin autorización; preparar datos y contratos independientes del modelo. |
| R11 | KELO Workspace: oficina virtual | Pendiente | Directorio real, perfiles, presencia en tiempo real, estados, departamentos, salas y chat interno con permisos; voz como subfase posterior, sujeta a infraestructura y coste. |
| R12 | KELO Prestige: reputación y logros | Pendiente | Perfil interno accesible desde nombre/avatar, icono de rango, métricas verificadas con periodo y denominador, cartera de logros y selección de hasta seis destacados. Depende de R02/R03/R06/R08/R11; reglas versionadas, deduplicación, reversión por cancelaciones y auditoría. |
Siguiente: R02, luego presencia y directorio de R11 en paralelo con R03/R04/R05. Chat interno y voz después de validar permisos. No considerar completada ninguna fase sin pruebas. Ver [configuración inicial](INBOX-SETUP.md).

Turbo transversal: cola CRM e historial virtualizados, navegación Connect en la sesión principal y distribución DDD implementadas en rama; medición iOS y validación de operaciones reales pendientes.

## Desarrollo en dos modos · decisión del 1 de diciembre de 2026

**Demo.** Probar primero los flujos nuevos con datos de práctica y efectos simulados. Permitir recorrer los roles y volver a la operación real en cualquier momento. Registrar qué tarea se completó, dónde hubo fricción y qué cambio se decidió. Los mensajes, asignaciones y decisiones de práctica permanecen aislados de clientes y cuentas reales.

**Real.** Conectar por partes el mismo flujo a datos persistentes, permisos del negocio y servicios oficiales. Reutilizar la interfaz y las reglas comunes cuando sea posible. Una dependencia de Meta pendiente afecta solo al paso que la necesita. Avanzar con los demás pasos disponibles y mostrar al usuario qué puede hacer en su cuenta.

Para cada función que se toque, anotar por separado el estado de demo, el estado real, la evidencia de cada uno y la siguiente dependencia concreta. Un recorrido simulado valida la experiencia. La confirmación de entrega real requiere evidencia del servicio y del destino correspondiente.

| Función | Demo | Real | Próxima comprobación |
|---|---|---|---|
| Solicitar y asignar chat | Recorrido móvil automatizado de solicitud y aprobación | Aprobación y rechazo publicados; autorización probada en base de datos | Completar el recorrido con dos sesiones reales |
| Responder al comprador | Mensaje local de práctica | Envío integrado con WhatsApp y condicionado a la asignación y a la ventana aplicable | Confirmar recepción desde un chat asignado con un destinatario de prueba autorizado |

| Bandeja de 100 conversaciones y prioridad manual | Implementada en práctica, con orden por vendedor durante la sesión | Pendiente de integración | Validar el flujo con vendedores antes de persistir prioridades por usuario |

Demo de chats: pendientes por vendedor, decisión motivada, asignación entre vendedores y avisos internos individuales. En real siguen pendientes los motivos y las notificaciones de esta demo.

| Control de computadora del administrador | Interfaz de encender/apagar con confirmación y simulación aislada, probada a 390 y 1280 px | Relay de apagado y comprobación implementado para propietario; agente Windows con credencial DPAPI. Encendido pendiente | Verificar agente en despliegue, identificar router/emisor LAN y probar activación desde suspensión |

## KELO Transfer
Croc MIT source vendored; build validation, KELO Remote integration and UI pending. No paid relay enabled.

Transfer pilot UI and Windows launcher implemented in branch; CI and physical transfer pending. Own web gateway, automatic agent and personal inbox pending.

## KELO AI browser pilot
Home one-button entry and local browser inference implemented; Pages deployment and actual device inference pending. No commercial AI enabled, no remote actions or external paid API. Gateway PR #52 remains independent.

## KELO Remote P2P
JPEG relay confirmed by owner; direct WebRTC video pilot uses vendored simple-peer and existing authenticated pairing, with JPEG fallback. CI, deployment and physical direct-route validation pending. No paid TURN configured.

## Universal Bridge
First adapter: explicitly opted-in computer hardware diagnostics plus links to existing remote, transfer and AI. Backend, Windows agent and UI code implemented on feature branch; live agent and Render verification pending. MeshCentral pilot remains independent.

## KELO Desktop Agent
Native MeshAgent setup package and private portal launch reconciled with Universal Bridge on feature branch. No browser required on controlled PC once official agent is installed and enrolled. Private server provisioning, TLS, consent and physical tests pending; no paid service.

Native Desktop PR #58 merged after Inbox CI and Modular checks PASS; local Windows starter in next feature branch, private routing and enrollment remain unverified.

2026-12-04: local Windows server, native service, enrollment and appearance in Mis Dispositivos physically verified. IPv4 endpoint repair and repeat-safe package implemented; public download resolves identity from the local server. Demo: configuration regression checks PASS. Real: public checker against running Windows service PASS. Fresh-machine installation, server autostart, cross-device private routing and remote consent rejection remain pending; see modules/native-desktop/WINDOWS-INSTALLER.md.

## KELO AI Sales Coach
Piloto de formación en CRM: interfaz y ocho adaptadores implementados; texto libre local, laboratorio remoto sintético, siete proveedores con activación explícita tras verificación y Horde anónimo. Validación de CI, despliegue y llamadas reales pendiente. No se habilita IA comercial ni envío WhatsApp.

## KELO API Center
Baúl cifrado y conexión dinámica de IA implementados; tabla real creada y permisos comprobados. Falta verificar CI, Pages/Render y primera llave real. No servicio nuevo ni facturación habilitada.

## Backlog estratégico — 100 funcionalidades
[Catálogo maestro F001–F100](KELO-FEATURE-CATALOG.md): diez familias del ecosistema económico y Money Engine transversal. Propuestas conservadas por decisión del fundador, sin sustituir prioridades vigentes ni autorizar desarrollo. Tras selección, vincular IDs al módulo y criterio de cierre existente; verificar estado real, demo, dependencias y constitución antes de programar. Commit de catálogo 7dd6f8b.

API Center: owner observed HTTP 404; Render stale. Form retry fix preserves masked key on error, pending deployment verification.

## La Escalera Empresarial
[KELO Business Ladder](KELO-BUSINESS-LADDER.md): estrategia decidida; seis niveles propuestos, primera venta, mayorista, KELO Pay y evolución empresarial. Priorizar validación de esfuerzo y selección del piloto; pagos y logística sujetos a aprobación, sin implementación nueva.

KELO Capital / nivel 7: APLAZADO por el fundador; sin desarrollo ni presupuesto. Ver KELO-BUSINESS-LADDER.md.

API Center: owner confirmed key saved; real inference failed. Sanitized diagnostics implemented, deployment and real response pending.

KELO AI: chat libre admin Groq, consentimiento explícito y contexto temporal; pendiente CI, publicación y prueba real. Laboratorio sintético separado.

## KELO AI — evolución del chat (2026-12-05 UTC)
- Fundador confirmó que Groq responde realmente tras el despliegue anterior. Implementado: interfaz conversacional propia, selector y catálogo, historial de sesión, reintento y copia; rutas administrativas, proveedores aprobados y consentimiento específico. Pruebas automáticas de adaptadores y conexión UI PASS; publicación Render y Pages verificadas (d9a06b8, CI PASS), prueba visual y autenticada nueva pendientes. Siguiente: streaming, persistencia opt-in, SDK de proveedores y agente de código F066 con permisos acotados; no autorizados para ejecución autónoma en este cambio.

## KELO Tool Engine (fundador, 2026-12-05 UTC)
- Implementado piloto F022/F066/F098: creación nativa SVG/Markdown, catálogo y ejecución MCP configurada, UI admin. Local 18/18 PASS, PNG/MP4 reales mediante MCP; demás adaptadores no probados. Cierre: verificar Pages/Render autenticado, conectar Huawei con transporte autorizado, validar herramientas ligeras una por una; OpenCut, cola durable, transferencia y ejecución automática externa pendientes. No gastar.

## Avance Tool Engine fase 2 (2026-12-05 UTC)
- Implementado puente HTTPS saliente, cola efímera, transferencia SHA-256 ≤2 MiB, panel propietario y paquete Windows de arranque. 24/24 pruebas locales PASS, PNG/MP4 reales. Cierre: despliegue, instalación de Huawei consentida, probar tarjetas Playwright; ampliar por dependencia y autorización. Cola durable y resto de operaciones remotas siguen pendientes. $0 gasto nuevo.

## Tool Engine fase 3 (2026-12-05 UTC)
- Implementado y verificado localmente: folleto PDF, reel 720×1280 con texto/fades, reintentos de fragmentos/final, cancelación previa a ejecución, Recursos; 25/25 PASS. Fase 2 CI y Pages PASS; fase 3 despliegue y Huawei física pendientes. No repetir trabajos inciertos, cola no durable. Resto de conectores sujetos a dependencias y prueba local; no gastar.

## KELO Social Intelligence
- Fundador autoriza piloto reutilizable sin suscripciones. Base local de importación, clasificación y exportación implementada; demo ficticia separada de real; API oficial YouTube con mocks, clave y cuota propias. 9/9 Node PASS. Cierre real: importar conversación autorizada de cada red, comprobar cobertura, fuentes y tiempos en Huawei; verificar API con clave real; automatización TikTok/Meta solo con permiso. [Evidencia](KELO-SOCIAL-INTELLIGENCE.md).

- Inversiones: panel VIN y calculadora recuperados del PR #66; acceso en Inicio y Más. Pendientes: vPIC en dispositivo real, scraper autorizado, historial, ranking, diagnóstico y mercado; sin órdenes automáticas.

## OpenCode / agente KELO siguiente fase
- Agente creativo y metadatos de modelo implementados y probados localmente (34/34) en rama separada, revisión e integración pendientes. F066 no es agente autónomo todavía. Próximo: streaming/cancelación, persistencia opt-in, sandbox y permisos; ver [auditoría](KELO-OPENCODE-EXTRACTION.md).

- OpenCode fase 2: streaming Groq a través de AI SDK, memoria de dispositivo opt-in y equipo acotado de especialistas/código implementados; 52/52 local. Pendiente CI, piloto físico, sincronización multi-dispositivo por RLS y sandbox de ejecución con consentimiento. Sin gastos nuevos.

## Gobernanza multiagente (2026-12-05)
KELO Agent Ledger: protocolo, eventos por tarea, validador SHA-256, pruebas y workflow; 7/7 pruebas unitarias locales. Adoptar por todos los agentes; cierre con evidencia y sin bloqueos. Ver [Ledger](agent-ledger/README.md). CI remoto y obligatoriedad por protección de rama pendientes de verificación; no afecta demo/real ni fases de producto.

## KELO Academy (2026-12-05)
Fase fundacional: 7 rutas cortas / 16 lecciones, gratis, aprendizaje local interno y tres capacidades Evergreen; pruebas Node y Guardian satisfactorias en rama. Pendiente CI/Pages y móvil, 100/1.000 cursos completos verificados, sincronización de alumnos, comercio sandbox, autoría, IA, multimedia y demás integraciones. No cobros. [Evidencia](KELO-ACADEMY.md).

- Academy · CI sobre f565b4b/PR #86: cuatro checks PASS (Modular 47546216022 incluye Chromium 390px, Office Bridge 47546215937, Inbox 47546215906, Ledger 47546215923); fase fundacional verificada para integración. Continúan pendientes las siguientes fases y prueba física.

- Academy: laboratorio de fuentes LMS fijadas por SHA para despiece; 5 licencias MIT confirmadas, EduFlow solo referencia. Importación Actions y extracción/validación pendientes. No sustituir los motores KELO por otras aplicaciones. [Fuentes](KELO-ACADEMY-SOURCES.md).

- Academy: importación 47547977457 verificada; fase 1 de piezas LMS implementada en rama (examen, logros/racha, rúbrica, autoría borrador), 12/12 Academy y 26/26 Core, Guardian PASS. CI/deploy pendientes; no certificados verificables ni publicación autenticada, IA/pagos/media siguen pendientes.

- Academy fase 2: multimedia local, seguimiento único y tutor gratuito/puente contextual a KELO AI implementados, test unitario 16/16 + Core 26/26, Guardian PASS; CI browser/deploy pendientes. No se ha publicado material vídeo ajeno ni se ha hecho consulta real a proveedor. Continúan autenticación de estudiante, publicación de cursos, catálogo, certificación server-side y comercio sandbox.

- Academy Tutor IA nativo (2026-12-18): el puente de borrador queda sustituido por conversación directa con el motor propio — rutas `/academy-api/tutor/*` autenticadas para estudiantes, agente educativo acotado, cuota propia y fallback a guía local; pruebas con mocks en Inbox CI. Pendiente: verificación con proveedor real en producción tras despliegue e integración con juegos (Fase 5). Ver memoria operativa 2026-12-18.

- KELO Call (2026-12-06 UTC): founder-authorized free deterministic conversation pilot, three scenarios, 53 original audible lines, local ASR adapters and Evergreen start/turn/report. 51 regression tests and 26 Core tests PASS; Chromium 131 offline E2E PASS (synthetic microphone, editable transcript); physical acceptance and production distribution pending. Do not deploy unvalidated voice. [Evidence](KELO-CONVERSATION-ENGINE.md).
- KELO Call: beta interna opt-in en KeloLingo con acceso de un toque a preparación de voz y opción texto. CI anterior 47589113945 PASS; nueva integración en PR #102. Publicar beta HTTPS para probar teléfonos; no declarar producción estable ni motor completo hasta aceptación física y pedagógica.
- KELO Call: fundador reporta timbre metálico; voz Kokoro pregenerada y caché v3 en PR #103. Validación técnica local PASS; aceptación perceptiva con el fundador y pruebas físicas aún pendientes; se preserva beta gratuita/offline. [Guía](KELO-CONVERSATION-ENGINE.md).
- KELO Call v4: resolver rechazos lingüísticos reportados por fundador mediante intención contextual y corpus de 58 variantes para 14 averías; precio/cita fuera de orden, pedidos y preguntas combinadas, ayuda de entrenamiento. PR #105; pruebas técnicas locales PASS. Siguiente: CI/publicación, validación humana de conversación, corpus incremental por situación, autoría y evaluación fonética. Sin IA generativa ni cobro por llamada.

- 2026-12-06 UTC · ChatGPT · KELO Smart Notifications, continuación PR #104 / PR #106: reserva CRM y dos tareas atómicas; Web Push real con Vault automático, pg_cron/pg_net instaladas, Edge kelo-reminders v1 ACTIVE, job cada minuto activo solo invocando con pendientes. HTTP 200 salud y dispatch vacío, 401 sin secreto, SQL transaccional rollback PASS (reserva, idempotencia, inscripción, claim y límite de test), 7/7 Node y sintaxis PASS. Sin claves en Git, sin contratación nueva. Beneficiario fundador/vendedores; KPI tiempo, confirmación y entrega, avisos comprobados; valor indirecto y base gratuita. Riesgo cuotas, Focus, conectividad. CI/Pages y recepción iPhone físico pendientes. [Guía y evidencia](KELO-SMART-NOTIFICATIONS.md).

- Academy cinematic beta (2026-12-06 UTC): seven-scene AI pilot, independent permanent resources, Markdown table fix. Unit tests pass. Pending physical mobile experience, browser CI, further asset rights review and rollout to other lessons. [Guide](KELO-CINEMATIC-ENGINE.md).

- 2026-12-06 UTC: corrected Chromium mobile journey (390px) and existing Academy browser suite PASS in [Modular checks 47598484442](https://github.com/kelffren/KeloSoftware/actions/runs/47598484442). Agent Ledger and 52 unit tests PASS. Physical iPhone and release still pending; PR #108.

- 2026-12-06 UTC · ChatGPT · Menús comerciales claros (PR #123): Inicio ofrece Nueva reserva y Notificaciones; campana abre panel con activación push real y acceso conservado a solicitudes; Ventas ofrece reserva/agenda y lista de clientes editables, formulario arriba de la ficha. Menús agrupados, controles grandes y barra adaptable original KELO. Sin cambios de autorización/RPC ni coste adicional. Beneficiario fundador/vendedores; valor indirecto (menos búsqueda y soporte), KPI clics hasta registrar/activar y entrega real; dependencia navegador/PWA; edición gratuita preservada. 10 pruebas Node, navegación y sintaxis PASS; navegador local bloqueado por binario ausente, prueba remota añadida y recepción física pendiente.

- 2026-12-06 UTC: PR #123, Modular checks 47646293966 PASS (Chromium 320/390/1280, 10/10 Node, Academy y Turbo), Inbox CI 47646293964 PASS. El verificador global Agent Ledger 47646293999 falla por FINISH ajeno preexistente `20261206-muse-academy-cinematic-english-05/0002` sin tests; historial ajeno preservado. Validación propia aislada; recepción real en iPhone pendiente.

- KELO Learn (2026-12-08): fase 1 hecha (motor + 10 ejercicios + 2 lecciones). Siguiente: fase 3 adaptativa/SRS por ejercicio, fase 4 simulaciones (WhatsApp, llamada, atención, negociación), fase 2 editor visual admin, después los 50 motores. Unificar XP con Academy tras PR #125. [Guía](KELO-LEARN-ENGINE.md).

- KELO Learn fase 3 hecha (2026-12-08): adaptativo + repaso espaciado por ejercicio, local. Siguiente: fase 4 simulaciones (WhatsApp, llamada, atención, negociación) y fase 2 editor admin.

- KELO Learn fase 4 hecha (2026-12-08): 4 simuladores y 2 lecciones. Siguiente: fase 2 editor visual admin; después más motores (hasta 50) y experiencia cinematográfica.

- KELO Learn fase 2 hecha (2026-12-08): editor admin con vista previa e import/export. Pendiente: publicar lecciones desde el editor a un backend (Supabase) y más motores hacia los 50.

- KELO Learn motores fase 5 (2026-12-08): 9 motores más (23 de 50) y ritmo rápido con avance automático < 0,5 s (regla t64u). Siguiente: convertir el mapa KELO English 1–100 en lecciones `pace: rapid`, `cinematic-scene` tras PR #125, motores restantes.

- KELO English capítulos 1–5 jugables (2026-12-08): `scripts/build-kelo-english-lessons.py` → `en-cap-01…05` en ritmo rápido con audio gTTS. Siguiente: capítulos 6–10 y más motores de habla.
- KELO Learn fase 6 lote 1 (2026-12-08): 6 motores de habla y retención (29 de 50) y capítulo 6 jugable. Siguiente: capítulos 7–10 y motores restantes (roleplay por voz, completar audio, memoria visual…).
- KELO English unidad 1 completa (2026-12-08): capítulos 7–10 con jefe final y certificado real (solo al aprobar). Siguiente: tipos 30–50 en lotes de 7.
- KELO Learn fase 6 lote 3 (2026-12-08): 7 motores visuales y de recuerdo (36 tipos) en el repaso visual de la unidad 1.
- KELO Learn fase 6 lote 4 (2026-12-08): 9 motores de práctica y voz (45 tipos) en el repaso práctico de la unidad 1. Siguiente: dominio avanzado (orden 41–44, 46–50).
- KELO Learn fase 6 completa (2026-12-08): 9 motores de dominio avanzado en el examen de la unidad 1; los 50 tipos de la orden en vivo (54 registrados). Siguiente: unidad 2 (capítulos 11–20) usando todos los tipos.
- KELO Learn × Cinematic English (2026-12-08): PR #125 fusionado; tipo `cinematic-scene` (55 registrados) con el episodio 1 como lección y un solo contador de XP Academy + Entrenamiento. Siguiente: unidad 2 (capítulos 11–20) y más episodios.
- Inglés para Ganar Más (2026-12-08): un solo curso de inglés con portada, módulos, progreso único y plan de 30 días; una tarjeta en Explorar. Siguiente: checkout real para el $1 (cuando exista), progreso de los videos y unidad 2 dentro del curso.
- Academy · Cinematic English integrado (2026-12-06 UTC): Episodio 1 comparte el estado invitado de Academy; +10 XP una sola vez por episodio aprobado, frases al repaso 1/2/4/8…30 días y progreso visible en Explorar/Mi aprendizaje/Repasar. PR #125. Evidencia local: 54/54 Academy, 6/6 Explore y recorrido headless Chrome PASS; CI/Pages e iPhone físico pendientes. Siguiente: renderizar escenas desde el JSON (hoy el reproductor usa guion inline), unificar los 15 pasos con las 14 escenas del piloto y producir la temporada 1.

## 2026-12-12 UTC · Codex · Estabilización parcial

[Registro, símbolos y próximos pasos](PRODUCCION.md) · 7ffffe0c, f9753e52, ce08e2c5. Academy, Library, Equipo y actualizaciones. Suite 810/818. Sin migración. BLOCKED hasta cerrar fallos, roles y entrega.

2026-12-12 UTC · Codex · [Seguimiento de producción](PRODUCCION.md) · 70d78e41 corrige Menú en navigation.js y 02715b95 el regreso temprano de Time Rush. Sin cambios comerciales. Chromium aislado pasa, suite 810/818. Pendientes sesión real de ensayo y dispositivo físico.

2026-12-12 UTC · Codex · [Rueda de Business](PRODUCCION.md) · 23b27de4. bos-dock.mjs reutiliza el giro para vendedores y administradores. Valor indirecto medible por toques hasta Ventas, sin precio ni servicio adicional. Chromium aislado pasó en tres anchos. Pendiente Safari con cuenta de ensayo.

- 2026-12-15 · KeloLingo #469. Diez mejoras de retención en rama. Próximo paso previsto tras revisión y validación en teléfonos reales, medir retorno con práctica D1 y D7 por cohorte.

- 2026-12-15 · PR #469. Campaña del Bronx en rama con pasaporte, 12 rutas y final, integrada con las unidades A1 y A2 existentes. Pendientes la prueba del fundador y su hermana y la medición con alumnos.
