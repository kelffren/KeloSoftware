# Memoria operativa KELO Software
Actualización: 2026-11-28 | Responsable: ChatGPT | Estado: piloto
Leer junto a AGENTS.md y ROADMAP.md. No contiene secretos ni datos de clientes.

## Punto de partida
- Repositorio kelffren/KeloSoftware; frontend estático en site/ mediante GitHub Pages; backend Supabase (Auth, Postgres, Edge Functions); WhatsApp Cloud API oficial.
- Objetivo: CRM comercial multiusuario, oportunidades, agenda, métricas, atribución Ads, ventas y comisiones. IA aplazada por decisión del propietario.
- Especificación y documentos maestros prevalecen sobre esta síntesis.

## Estado y evidencia histórica (28 nov 2026)
| ID | Qué / por qué | Resultado / evidencia |
|---|---|---|
| M01 | Webhook WhatsApp y envío para piloto real | Recepción y envío confirmados en sesión previa; SQL mostró 2 entrantes y 1 saliente. No revalidado en esta sesión. Número de prueba; restricciones Meta. |
| M02 | Auth y sesión persistente para acceso | Admin inició sesión y vio mensaje real en sesión previa. |
| M03 | Equipo y asignaciones para separar roles | Migración kelo_team_assignment_v1; función kelo-team-create v2; alta por alias/teléfono/correo implementada, prueba vendedor pendiente. |
| M04 | Cola anónima para proteger contactos | Migración private_opportunity_queue; kelo-opportunities v1. Solicitud e historial parcial; aprobación, envío anónimo y pruebas de aislamiento pendientes. Vendedor no debe acceder a números por REST. |
| M05 | Dashboard y gráficos para medir actividad | Commits 10cec, 41c, f658; gráficos sobre mensajes cargados; verificación visual pendiente, no representan métricas globales. |
| M06 | Evitar autocompletado y permitir identificadores | Commits a295, 17e78, a306a78; prueba real y posibles colisiones de alias pendientes. |
| M07 | Continuidad entre agentes | Esta memoria, roadmap y protocolo; no modifica código operativo. |

| M08 | Oficina virtual estilo Discord/TeamSpeak solicitada por propietario | R11 documentado; presencia, perfiles, departamentos, salas y chat interno pendientes. Voz posterior; no simular usuarios conectados. |

| M09 | Reputación profesional solicitada: rango junto al nombre, tarjeta de perfil, ventas y conversión, colección y seis logros elegibles | R12 documentado; pendiente implementación. Propuestas no definitivas: Bronze/Silver/Gold/Platinum/Diamond/Master/Legend, rarezas, hitos de 100/1000 ventas y récord de 1000 en 72h. Métricas verificadas, sin premiar spam; rango separado de permisos. |

## Próxima acción única
Validar en el número piloto una respuesta de vendedor a un destinatario de prueba autorizado, comprobar recepción en el teléfono y persistencia. La cola, asignación, ficha y agenda ya tienen prueba transaccional.

## Decisiones y límites
- No activar IA ni gastos sin autorización. No confundir piloto con producción.
- No mostrar métricas ficticias como reales. No exponer claves, teléfonos ni conversaciones en documentación.
- Mantener GitHub Pages como frontend actual; secretos exclusivamente backend.
- No cambiar contratos maestros sin decisión documentada. Usar APIs oficiales.
- Evidencia histórica anterior procede de sesiones previas; verificar estado actual antes de editar.

## Registro de cada intervención
Añadir una línea al finalizar, incluso si falla:
Fecha UTC | agente | tarea/ID | cambio y motivo | commit/migración | prueba y resultado (PASS/FAIL/NO PROBADO) | siguiente paso/bloqueo.
Intervenciones de noviembre: [historial preservado](history/2026-11.md).

## Perfiles numerados de WhatsApp















## Compactación
Mantener esta memoria por debajo de 150 líneas, máximo 15 entradas recientes. Al superar límites, mover entradas antiguas a docs/history/YYYY-MM.md (sin perder evidencia); conservar aquí decisiones vigentes, estado y próximo paso. Git conserva versiones. No borrar fallos sin dejar referencia. Actualizar ROADMAP.md solo si cambia estado, prioridad o dependencia. No duplicar especificaciones ni código.

Historial anterior: [diciembre preservado](history/2026-12.md).

2026-12-05 UTC | ChatGPT | Memoria empresarial y monetización | Publicados [plan maestro](KELO-MONETIZATION-PLAN.md) y [registro de ideas](KELO-IDEA-LEDGER.md); AGENTS y mapa técnico actualizados para documentación y análisis económico permanente por función | 96fac670, 94034916, c1b21de9, af3e8d53 | GitHub confirmó commits; sin cambios de runtime ni gastos | Validar demanda, cuarta fuente propuesta (publicidad/creativos) por ratificar, IBKR sujeto a contrato y revisión legal; revisión semestral objetivo 2027-06-04.


## 2026-12-04 — Constitución fundacional (ChatGPT)
- Decisión del fundador: edición funcional gratuita con código copiable/adaptable bajo licencia adecuada; mínimo 80% Academy gratuito y máximo 20% de pago/personalizado; docentes contratados remunerados, vendedores experimentados pueden dar conferencias gratuitas voluntarias en salón de estudio.
- Documento creado en main: docs/KELO-CONSTITUTION.md, commit 52023fb7150373789eae1a2fc806112b7598625c. Vincular con AGENTS, plan comercial, registro de ideas y mapa técnico.
- Evidencia: documentación publicada; sin cambios de código, licencia, cobros, contratos ni despliegue funcional. Próximos pasos: revisar derechos/licencias, definir edición gratuita y medición 80/20, diseñar salón de estudio. No certificar cumplimiento técnico todavía.

## 2026-12-04 (Nueva York) / 2026-12-05 UTC — Catálogo estratégico (ChatGPT)
- Solicitud del fundador: preservar todas las 100 funcionalidades de la sesión «Haz mucho dinero desde tu teléfono» para futura elección. [Catálogo F001–F100](KELO-FEATURE-CATALOG.md) creado en main, commit 7dd6f8b21c925d7a36ba6581e291c821d95b79ca. Incluye 10 familias, Money Engine, ciclo de valor, hipótesis comerciales y prioridades sugeridas no aprobadas.
- Vinculado desde AGENTS, idea I014, roadmap, plan comercial y mapa técnico. Evidencia: confirmación GitHub de escritura documental; sin cambios de runtime, cobros o gastos. Próximo paso: selección explícita del fundador y validación de estado real por ID, sin duplicar módulos ni vulnerar constitución.

- 2026-12-05 UTC | ChatGPT | KELO First Sale | Investigación documental de Hormozi, Groupon, CommissionCrowd, Meta, GitHub y piloto de 5–10 alumnos. [Documento](KELO-FIRST-SALE.md), commit 3726f5d7ca5362c28c7c28f93a6da73ab65ce9dc. No software externo ejecutado/auditado, no gastos ni pruebas comerciales; próximo paso seleccionar oferta y comercio con demanda y obtener autorización.

2026-12-05 UTC | ChatGPT | API Center 404 | Owner reported save failure; Render live on old 269cfa5 despite autoDeploy enabled. Preserve masked input on failed save, clear only on confirmed success/close/logout; require returned id. | this commit | CI and live deploy pending; no credential copied to Git. | Verify Render and retry with rotated key.

2026-12-05 UTC | ChatGPT | La Escalera | Mandato fundador primero, esfuerzo humano, investigación competitiva, KELO Pay y mayorista; síntesis de cinco intercambios visibles en [KELO Business Ladder](KELO-BUSINESS-LADDER.md), I016–I018 y reglas AGENTS | este commit | Documentación únicamente; sin pruebas comerciales, cambios runtime ni gastos | Seleccionar piloto y medir esfuerzo; validar proveedores y regulación.

2026-12-05 UTC | ChatGPT | KELO Capital | Registrar decisión del fundador de aplazar nivel 7 por complejidad | este commit | Solo documentación; sin gasto ni implementación | Retomar únicamente con autorización expresa.

2026-12-05 UTC | ChatGPT | Groq | Owner confirmed saved/activated key; test returned generic fallback. Render cache-cleared deploy dep-dc9o13ojo6nc7392n7s0 initiated. Added sanitized provider diagnostics and visible actual response; regression test added. | this commit | CI/live verification pending; no secrets or new spending. | Verify deployment and retry.

2026-12-05 UTC | ChatGPT | KELO AI chat libre solicitado por fundador | Inicio, chat admin Groq con consentimiento, contexto limitado en memoria, cuotas existentes, sin herramientas ni persistencia | este commit | CI y despliegue pendientes; no gasto nuevo | probar respuesta real.

- 2026-12-05 UTC · ChatGPT · Inicio: botón único Groq enlazado al diálogo existente; retirada de accesos locales de Inicio, archivos históricos conservados. Sin gasto nuevo autorizado; valor indirecto activación, KPI primera respuesta real, riesgo cuota/latencia, dependencia Render y baúl. Edición gratuita preservada. Prueba estática actualizada; CI y respuesta real pendientes.

- 2026-12-05 UTC · ChatGPT · Groq HTTP 404 observado después de desplegar ruta. Recuperación acotada mediante catálogo oficial y modelos conversacionales permitidos; no cambia credencial ni plan, conserva consentimiento y cuotas. Prueba mock añadida; respuesta real pendiente. KPI primera respuesta, riesgo disponibilidad/cuota, sin gasto nuevo autorizado.


- 2026-12-05 UTC · ChatGPT · KELO AI: error de modelo no disponible reportado en chat libre. Ampliada selección de fallback del catálogo Groq a GPT-OSS 20B/120B, priorizando 20B; commit 02337d855955f6179db10d6706daa272ef619cc8. Fuente https://console.groq.com/docs/models. Sin cambios de cuotas, credenciales, cobros ni acceso; valor indirecto activación, KPI primera respuesta, riesgo disponibilidad y facturación del plan existente. Edición gratuita preservada. Commit confirmado; CI, despliegue Render, elegibilidad gratuita y respuesta real pendientes de verificar.

- 2026-12-05 UTC · ChatGPT · KELO AI: fundador reportó persistencia de error. Render seguía LIVE en 28f659e (sin GPT-OSS) pese a main d29f7e9 y autoDeploy yes. Redespliegue manual con caché limpia dep-dc9oqcjrjlhs73fo5230; LIVE 04:04:43 UTC en d29f7e9. /health HTTP 200, /coach-api/free-chat sin token HTTP 401, arranque npm start PASS, Inbox CI previo PASS, 8/8 pruebas Node mock PASS, regresión GPT-OSS 20B publicada 37f0af5570ec484b370a48bef954bbb82dbb47f1. Sin modificar secretos, cuotas, precios ni plan gratuito. Fundador/admin beneficiario, valor indirecto activación, KPI primera respuesta y latencia, dependencia Groq/Render/Baúl y riesgo de disponibilidad/cuota. Edición gratuita preservada. Próximo: prueba real en sesión admin con consentimiento; no hay token de usuario disponible en este entorno.

- 2026-12-05 UTC · ChatGPT · Fundador confirmó Groq anterior real y solicitó continuar OpenCode propio, interfaz conversacional. Implementados catálogo Models.dev, modelos autorizados por proveedor, selector, historial efímero, reintento/copia, CSS responsive y pruebas. Este commit; Node 20/20 PASS (mock y estático); navegador no disponible (Chromium sin binario), despliegue/prueba física nueva pendientes. Sin gasto, roles ni credenciales nuevos; valor activación, KPI primera respuesta/latencia, dependencia baúl/Render/Pages. Ver KELO-AI-ARCHITECTURE.md. Próximo verificar publicación y luego SDK/streaming/agentes.

- 2026-12-05 UTC · ChatGPT · Verificación publicación KELO AI d9a06b8b791094dd693ccad9d5e8d6efb6596d3d: 23/23 Node PASS, Inbox CI 47478519625 PASS, Pages 47478519614 PASS, version.json coincide HTTP 200; Render dep-dc9p478jo6nc7395tf2g LIVE, /health 200 y /coach-api/models sin token 401. No prueba autenticada nueva ni visual (Chromium ausente). No gasto/credencial nueva. Próximo: fundador prueba selector y conversación en teléfono; SDK/agente pendientes.

- 2026-12-05 UTC | ChatGPT | KELO Interpreter | Founder authorized merge to main; automatic browser phrase translation and TTS | 9698786 / PR #67 | Merge confirmed; runtime NO PROBADO | Pages deployment, physical tests, meeting routing and Vosk/Apertium pending. No new spend.

- 2026-12-05 UTC | ChatGPT | Interpreter | Typed fallback and meeting shortcut | 81a8fec, 86352ce | NO PROBADO | Verify build, URL, browser support and real meeting audio integration; $0 new spend.

- 2026-12-05 UTC | ChatGPT | Founder clone convention recorded in AGENTS; OpenVoice/MeloTTS source import workflow 83ae504 | execution pending verification; Windows adaptation reference https://github.com/pedronav17/OpenVoice-Voice-Cloner (redistribution license not verified). No model weights or runtime installation; consent required for voice cloning; $0 new authorized spend.

- 2026-12-05 UTC | KELO TS | Import succeeded run 47489501588; CPU adapter 22da2ef, local checkpoint preflight and warm benchmark 8954f8a, mock tests 4d80b41. No physical inference verified; meeting bridge pending. $0 new spend. Consent and free base preserved.


- 2026-12-05 UTC · ChatGPT · KELO AI Connect: conexión personal por API key de Groq, Gemini y OpenAI; catálogo filtrable, activación de máximo diez modelos en selector existente. Claves efímeras en memoria, envío TLS al gateway autenticado y proveedor fijo; no se reutiliza baúl global para vendedores. Motivo: reducir configuración manual. Prueba local: sintaxis de 3 módulos y 2 tests mock de catálogo/consentimiento aprobados. Pendiente: CI, publicación Render/Pages, validación real con cuentas propias. Clasificación orientativa, no benchmark; coste gratuito no garantizado. Commits 9ac4873, 88d1a1e, eca8aa6, fd16e62.

- 2026-12-05 UTC | KELO TS | Inspected imported inference APIs and demo; cached source embedding 0b12f68; architecture documented modules/kelo-ts/ARCHITECTURE.md. Physical inference pending; BERT cache may retain RAM; no new spend.

- 2026-12-05 UTC · ChatGPT · Founder authorized all ten tools; KELO Tool Engine integrated into existing KELO AI with explicit creation mode, native SVG/Markdown downloads, administrator-only registry and MCP stdio connector allowlists. Optional adapters for eight technologies including KELO TS reuse; GitHub official MCP configuration example; OpenCut automation pending. Code commits d42875a–7f1f530; local Node 18/18 PASS including real PNG/MP4 via MCP; Groq planner mocked, UI/physical/deployed validation pending. No spending or automatic installation; Render→Huawei bridge, durable queue and external connectors still pending. See modules/tool-engine/README.md. KPI time-to-first-artifact and successful executions; value indirect, free base preserved.

- 2026-12-05 UTC · ChatGPT · Tool Engine owner boundary hardened: external host connector access requires COMPUTER_OWNER_ID match, not generic admin. 19/19 targeted Node tests PASS; PR #68. No new costs or remote permissions granted.

- 2026-12-05 UTC · ChatGPT · KELO Tool Engine published on main 72421bd; reconciled concurrent KELO AI Connect/KELO TS without overwriting. Static route compatibility fixed 5d9c80d; CI expanded 57a9ce3. Inbox CI 47490520960 PASS: 29 pass, 1 optional dependency skip; 19/19 local tests incl real PNG/MP4. Pages deployment in progress; authenticated Groq artifact and Huawei bridge unverified. PR #68 closed as superseded. No new spend.

- 2026-12-05 UTC · ChatGPT · Fundador: eliminar casilla obligatoria de envío en KELO AI (One Button First). `site/core/kelo-ai-chat.js` elimina control y bloqueo; aviso de proveedor pasa a opciones y el botón identifica destino; consentimiento de coste al conectar intacto, API y autenticación sin cambios. Commit 3ed55db; node --check correcto, despliegue y prueba física pendientes. Próximo: verificar envío móvil.

- 2026-12-05 UTC · ChatGPT · KELO AI multitarea: minimización a botón flotante arrastrable, restauración, ajuste de tamaño y anclaje magnético en bordes/centro; teléfono comercial abre chat existente; teléfono virtual abre interfaz comercial autenticada en FloatingWindow existente (sin transferir tokens). Commits 01bacba–92ed033; sintaxis JS aprobada; CI/build y pruebas físicas pendientes. En oficina virtual, si no se recuerda sesión, el usuario inicia sesión comercial en la ventana. No gasto nuevo.

- 2026-12-05 UTC | KELO TS Windows | Installer ad8ce2c, pinned imported sources, CPU torch, official ES and V2 weights, explicit consent and WAV test. Interpreter download link added. Python prerequisite; Windows install and Pages deployment unverified. No paid services. Value multilingual meetings; KPI install success and real-time factor.

- 2026-12-05 UTC | KELO Recursos | d33d2bf catalog and c135824 home entry. Server, PC agent, transfer, TS, support backlog. Free resource discovery, KPI time/clicks to find installer; no new spend; generated ZIP availability and Pages deployment pending verification.

- 2026-12-05 UTC · ChatGPT · Puente KELO Tool Engine fase 2: trabajador Python de Huawei saliente, autenticación de propietario y equipo, PNG/MP4/tarjetas PNG con dependencias opcionales, cola acotada efímera, descarga verificada, panel Mi computadora y planificación Groq de propietario. 24/24 Node PASS, transporte Node→Python→Node real con PNG y MP4; modelo simulado. Sin gasto nuevo; pendiente despliegue autenticado, inicio local Windows, pruebas Playwright y resto de conectores. KPI éxito/latencia/CPU y tiempo a primer artefacto.

- 2026-12-05 UTC · ChatGPT · Botón Teclado en HUD virtual junto a Menú móvil y navegación escritorio, abre compositor de conversación actual y enfoca textarea dentro del gesto con flushSync; visualViewport ajusta posición, borrador offline, envío explícito online. Commit ac48277; revisión estática, CI y validación iOS pendientes. Navegador controla apertura del teclado físico, no se promete fuera del gesto.

- 2026-12-05 UTC · ChatGPT · Fundador solicita UI profesional y organizada: shell comercial reagrupado por trabajo, gestión, administración y herramientas; desktop sidebar, móvil navegación esencial con Más, Inicio prioriza siguiente tarea y reúne oficina, AI y Recursos. Administración coloca solicitudes/vendedores antes de infraestructura plegable; accesos y roles existentes conservados. PR #72, main cdd74eb; 3/3 tests Node (vistas, roles, menú y anclas), sintaxis JS correcta. Chromium local ausente: prueba visual, autenticada, móvil físico y Pages pendientes. No cambios backend/oficina ni gasto nuevo. Próximo: verificar iPhone y medir clics/tiempo de acceso.

- 2026-12-05 UTC · ChatGPT · Tool Engine fase 3: verificada CI 47491569973 y Pages 47491569904 de fase 2. Añadido folleto PDF, reel vertical 720×1280 en un solo trabajo, composición de imagen con ajuste de texto, reintentos de transporte sin repetir creación, cancelación solo en cola y enlace Recursos. 25/25 pruebas locales PASS: PNG, MP4 cuadrado, PDF y reel vertical real mediante HTTP; prueba pérdida de ACK de fragmento y final, FFprobe confirma 720×1280 y 2 s. Proveedor simulado; Huawei física/producción autenticada pendientes. Sin gasto nuevo, no OpenCut ni otros conectores remotos. KPI esfuerzo, tiempo/éxito por pieza y memoria. Próximo: desplegar y probar instalación en equipo.

- 2026-12-05 UTC · ChatGPT · PDF reference import: workflow `.github/workflows/kelo-pdf-import.yml` commit `778e5a61769a361a95b315cd0257006ba118d920` created on main; source import not yet verified. PdfCraft Rust MIT/Apache-2.0 (brand excluded); EmbedPDF SDK packages Apache-2.0 only, not FCL server or website. No external code executed or new spend authorized. Next: verify Actions and upstream SHA, audit dependency licenses before integration. Potential indirect value: document handling for sellers; KPI time per document, no revenue claimed.

- 2026-12-05 UTC · ChatGPT · PDF import VERIFIED: Actions run 47492268246 job 145587453967 success; both UPSTREAM.txt verified on main. PdfCraft e98542a0053bf156a1ed0934a7dedaa301b997a6; EmbedPDF 909b4f2b6c5d501b41d9a93fc6799e936ce03aa9. Source only; runtime/integration not tested.

- 2026-12-05 UTC · Grok Bot · KELO Evergreen Engine fase 1 (rama feat/kelo-evergreen-engine-phase1): `packages/kelo-core` (registro, motor, proveedores, workflows, descubrimiento), 4 capacidades de la oficina, ventanas TV/radio/web/navegador KELO con React.lazy + error boundary, scripts Guardian en `scripts/evergreen/`. Pruebas locales: core 26/26, oficina 152/152 + tsc, Guardian local OK. Escala sintética 100→1M medida (`docs/KELO-EVERGREEN-SCALE.md`): 1M registro ≈19 s, 1,5 GB heap. Bloqueo: el token de la caja no tiene alcance `workflow`, el workflow quedó en `scripts/evergreen/evergreen-guardian.workflow.yml` para instalar a mano. Verificación en Pages: ver ESTADO. No se tocó fix/virtual-office-security-build ni ws. Próximo: snapshot de índice, workers, health checks/feature flags, migrar más módulos.

- 2026-12-05 UTC · ChatGPT · KELO Social Intelligence F010/F026/F098: base gratuita de búsqueda guiada, importación acumulativa de conversaciones autorizadas, ranking ES/EN, enlaces e informe local; conector oficial YouTube con límites y clave temporal; Recursos integrado. Rama feat/social-intelligence-local (código inicial 55f8f3b, pruebas 6b1a358); 9/9 Node PASS y sintaxis PASS; Chromium no instalado en entorno local, Huawei/URLs y datos reales pendientes, API probada con mocks. No se automatizan Meta/TikTok, no se copia ni ejecuta código externo y no hay gasto nuevo. Ver [runtime](KELO-SOCIAL-INTELLIGENCE.md). Próximo: validar captura permitida y comentarios reales por plataforma; no afirmar extracción autónoma.

- 2026-12-05 UTC · ChatGPT · KELO AI responsive por contenedor: ajuste de menú, selector, historial, mensajes y compositor al ancho/alto real de la ventana; scroll interno y modo compacto. Comprador fundador/vendedor, valor indirecto: multitarea sin controles cortados; $0 gasto nuevo, CSS nativo, edición gratuita preservada. KPI acceso a controles a 270×240 y 480×560; riesgo Safari/teclado, validación visual pendiente. Cambio 9e4a258, sin cambio backend.

- 2026-12-05 UTC · ChatGPT · KELO AI ajuste vertical: filas independientes cabecera/historial/compositor, menú superpuesto acotado, seguimiento al final mediante ResizeObserver y controles compactos. Fundador/vendedor; valor indirecto multitarea, $0, sin cambio de acceso ni dependencia nueva; KPI respuesta completa accesible con scroll a 270×240, riesgo iOS; node --check PASS, navegador local no instalado (wrapper sin ejecutable), prueba visual pendiente. Captura del fundador mostraba 23e13d30 anterior a PR #78.

- 2026-12-05 UTC · ChatGPT · Recuperado catálogo global del PR #76 sobre main actualizado con layout responsive; botón directo Catálogo y rueda abre panel directamente, evitando cierre inmediato por clic fuera del menú. Scroll reiniciado, regreso fijo y selector visible. Endpoint autenticado Models.dev, 10 favoritos de sesión, paginación. Commits 8fee822 y 6832754; sintaxis UI verificada. Sin gastos, claves efímeras, valor activación autónoma, KPI clics hasta catálogo y conexión válida; riesgos disponibilidad externa y verificación móvil pendiente.
- 2026-12-05 UTC · ChatGPT · Recuperación Inversiones: PR #66 no fusionable (29 commits, 4690 archivos incluyendo snapshots externos). Base 4899820; recuperados panel, mandato y adaptadores; agregado acceso en menú y Inicio sin sustituir interfaz moderna. Pruebas Node 7/7 y sintaxis PASS. Sin gasto, sin órdenes ni proveedor bursátil. Importaciones y workflow siguen en rama original sin activación; no conectar Cheerio hasta validar dependencia y licencia. Pendientes CI, Pages, vPIC real y pruebas físicas. Próximo paso: verificar publicación y luego pipeline autorizado.

- 2026-12-05 UTC | ChatGPT | OpenCode extracción funcional | MIT helpers y agente creativo acotado conectado al chat, metadatos Models.dev; reemplazo funcional propuesto de PR #71 sin sobrescribir rama ajena; [auditoría](KELO-OPENCODE-EXTRACTION.md) | este cambio | 34/34 Node PASS, frontend sintaxis PASS, proveedor mock, artefactos reales; CI/producción pendientes | integrar rama tras revisión; streaming, RLS y sandbox pendientes. Sin gasto nuevo.
- 2026-12-05 UTC | ChatGPT | Cancelación KELO AI | Detener consulta desde chat y abortar solicitudes compartidas al desconectar; logout aborta todas; sin ejecutar herramienta tras cancelación | PR #75 | 35/35 pruebas locales PASS; cancelación y cobro final del proveedor remoto no garantizados; cuentas personales cancelan espera local | CI/prueba física pendientes. Sin gasto nuevo.
- 2026-12-05 UTC | ChatGPT | OpenCode fase 2 | SDK real Groq streaming, historial local opt-in, equipo de agentes y código descargable/revisado sin ejecución; arregla selector CI de navegación | esta rama, sustituye #75 preservando cambios concurrentes | 52/52 Node PASS, smoke modular PASS; Chromium ausente, CI/producción pendientes | validar integración; sincronización RLS y sandbox de ejecución pendientes. $0 gasto nuevo.

- 2026-12-05 UTC · ChatGPT · Manual universal de agentes creado en commit fe5fe3bb13be44aabe83e443e4de1fdc171bd4db; metodología Evergreen, auditoría remota, handoff y mandato Academy/Commerce. Coste $0; documentación únicamente, sin pruebas de runtime. Próximo: agente nuevo lee manual y ejecuta Academy en rama con CI. Proveedores gratuitos candidatos Jules/OpenCode/Kilo/Copilot sujetos a cuotas y autorización GitHub.

- 2026-12-05 UTC · OpenCode (DeepSeek V4.1 Flash) · Análisis técnico completo y traspaso entre modelos · Creado [KELO-CODEBASE-ANALYSIS.md](KELO-CODEBASE-ANALYSIS.md); enlazado desde AGENTS y mapa maestro; snapshot main 9deac41 con arquitectura, flujos, estado, riesgos y checklist · este PR · Raíz 68/70 PASS + 2 skip opcionales, kelo-core 26/26, oficina 152/152, `tsc --noEmit` 0 y build Vite OK; servicios externos y dispositivos NO PROBADOS · Sin cambios de runtime ni gasto · Siguiente: mergear documentación y verificar SHA live de Render/Pages y prueba real con dos vendedores.

- 2026-12-05 UTC · ChatGPT · Mandato del fundador: trazabilidad de ChatGPT/Grok/DeepSeek/OpenCode/humanos, incluidas reversiones y fallos. KELO Agent Ledger en `docs/agent-ledger/`, registros inmutables por política y hash por tarea; CLI y check de PR/push, 7/7 tests locales PASS. Referencia `20261205-chatgpt-agent-ledger-001`; commits y evidencia en sus eventos. Integración CI pendiente de comprobar; protección de rama no modificada. Sin cambios de runtime, costes, accesos ni cobros; compatible con constitución. Próximo: adoptar en todas las intervenciones y verificar check/branch protection.

- 2026-12-05 UTC | ChatGPT | 20261205-chatgpt-academy-foundation-001 | Núcleo Academy interno y accesos en ambos teléfonos; 7 rutas cortas, 16 lecciones, 3 contratos Evergreen; licencia MIT de 3 repos, no cursos completos; regla de experiencia interna añadida por mandato | rama feat/kelo-academy-foundation-20261205 | 7 pruebas Academy + 26 Core PASS, Guardian PASS; Chromium no disponible, CI/Pages y verificación móvil pendientes | continuar cuenta real, importación a escala y demás motores. [Detalles](KELO-ACADEMY.md).

- Academy · CI sobre f565b4b/PR #86: cuatro checks PASS (Modular 47546216022 incluye Chromium 390px, Office Bridge 47546215937, Inbox 47546215906, Ledger 47546215923); fase fundacional verificada para integración. Continúan pendientes las siguientes fases y prueba física.

- 2026-12-05 UTC | ChatGPT | 20261205-chatgpt-academy-despiece-001 | Fundador pide importar referencias completas para extracción por piezas y retirar copias después. Cinco LICENSE MIT verificados, EduFlow sin licencia localizada se excluye; árbol 13.779 archivos fuente upstream, no copiados todavía. Importador reproducible y filtro estático 7/7 PASS; ejecución de Actions pendiente. Sin cambiar runtime/cobros. [Mapa](KELO-ACADEMY-SOURCES.md). Próximo: verificar snapshots, auditar y extraer piezas, conservar atribución.

- 2026-12-05 UTC | ChatGPT | 20261205-chatgpt-academy-pieces-001 | Fase despiece: 5 fuentes MIT auditadas, lógica Euron adaptada, experiencias Headless/Paper/Mentingo/Euron Multi reimplementadas; examen, racha, logros, constancia local, rubric y autoría local exportable. 8 capacidades Academy total. 12/12 Academy y 26/26 Core PASS, Guardian 13 PASS; navegador local sin binario, CI pendiente. Sin gasto, publicación de cursos, certificación oficial ni comercio. [Fuentes](KELO-ACADEMY-SOURCES.md). Próximo: CI y despliegue; RLS, medios, tutor, catálogo y sandbox.

- Academy PR #88 | CI remoto f0921bb: Modular 47548731711 PASS (prueba navegador móvil 390px incluyendo exámenes/autoría/descargas), Inbox 47548731640 PASS, Ledger 47548731706 PASS. Preparado para merge tras registro FINISH, sin pagos ni acceso autenticado; las copias de referencia se mantienen.

- 2026-12-05 UTC | ChatGPT | 20261205-chatgpt-academy-media-tutor-001 | Despiece fase 2 Headless/Euron/Mentingo: reproductor video/audio local y subtítulos, rangos únicos anti-salto, restauración por SHA; tutor local real y borrador contextual al chat KELO AI existing (sin autoenvío). 11 capacidades Academy; 16/16 Academy + 26/26 Core PASS, Guardian 16 PASS. CI navegador pendiente; IA real no invocada. Sin gasto ni nuevo servicio; sin catálogo multimedia ni sincronización. [Fuentes](KELO-ACADEMY-SOURCES.md).

- Academy PR #89 | CI sobre ce008891: Modular 47550035274 paso navegador PASS (audio real, reanudación tras recarga y tutor contextual con sesión sintética sin envío), Inbox 47550035270 PASS; cierre registrado, publicación pendiente.
- 2026-12-05 UTC · Grok Bot · Despiece de «Tecnologías para Despiezar»: inventario de 9 proyectos ([detalle](KELO-DESPIECE-TECNOLOGIAS.md)); nuevos paquetes @kelo/motion (Euron MIT) y @kelo/voice (MeloTTS MIT), capacidades office.voice.speak/stop y botón Escuchar en chat; EmbedPDF aplazado, pdfcraft omitido. Pruebas locales: oficina 153/153, motion 6/6, voice 10/10, Guardian 18 contratos, bundle OK. Sin gasto nuevo. Pendiente: prueba en navegador real y visor PDF.

- 2026-12-05 UTC — Academia rediseñada (ventana flotante y redimensionable se mantiene; NO pantalla completa en móvil, decisión del dueño). UI reusable en `packages/kelo-{ui,assets,motion}` con copia publicable en `site/shared/` (ejecutar `node scripts/sync-kelo-shared.mjs` tras tocar paquetes). Botones de pestañas bloqueados hasta cargar el catálogo para evitar un render tardío. Tono de `statChip` usa prefijo `ku-tone-` porque `.brand` choca con la cabecera. Pendiente: añadir los tests de paquetes a `modular-checks.yml` (el token no tiene scope `workflow`); Agent Ledger en rojo en main por un FINISH sin START de `20261205-grok-academy-ui-import`.
- 2026-12-05 UTC · Grok Bot · 20261205-grok-shell-community-7c1e · Interfaz principal y login «vivos como una gran comunidad» (pedido del dueño): componentes de comunidad en @kelo/ui (Euron MIT, reescritos), Inicio con equipo/contadores/feed solo desde `kelo_home` real y progreso local, login con panel de comunidad y estados accesibles; auth Supabase intacta; ventanas sin cambios. [Detalle](KELO-DESPIECE-TECNOLOGIAS.md).

- 2026-12-05 UTC · Grok Bot · 20261205-grok-home-mockup · Pantalla de Inicio rehecha igual que la maqueta del dueño (cabecera KELO/campana/avatar KD, «Hola, Kelo», buscador que filtra, tarjeta Oficina virtual con Entrar/Probar demo, rejilla «Mis herramientas» con modo Editar, Mi teléfono y barra inferior fija en móvil con panel «Más»). Archivos: `site/home.css`, `site/core/home-screen.js`, `site/assets/home/` (recortes WebP de la maqueta + Inter OFL), cambios mínimos en `site/index.html`, `site/app.js` (evento `kelo:home-data`), `sales-coach.js`, `pwa-update.js`. «N en línea» sale del endpoint real `/api/workspaces` de la oficina (suma `online`); «Inventario» aún no existe y muestra aviso. Prueba local: similitud 97,1 % con la maqueta a 375 px; `tests/turbo-browser.py` pasa completo con la barra nueva (el smoke fallaba desde cdd74eb porque «Vendedores y solicitudes» no era alcanzable). Pendiente: verificación en Pages tras el deploy, módulo Inventario real.
- 2026-12-05 UTC · Grok Bot · 20261205-grok-kelolingo-a1b2 · KeloLingo: puerto de Lingo (MIT, sanidhyy/duolingo-clone @ d55da958) a `site/lingo` con UI/animación adaptadas a KELO; ventana flotante; progreso local; sin pagos ni usuarios inventados. [Detalle](KELO-DESPIECE-TECNOLOGIAS.md).

- 2026-12-05 UTC — Academia idéntica a la maqueta del dueño (t55u): Explorar, tarjeta Continúa aprendiendo, chips, cuadrícula con ilustraciones 3D propias, barra inferior de 3 pestañas y herramientas en el menú del avatar. Datos reales únicamente; el avatar es la cuenta real o un icono de invitado.
- 2026-12-05 UTC | Grok | 20261205-grok-visual-engine-7f3a | Motor visual: política por archivo, importador incremental, @kelo/visual en KeloLingo y Academy. Audio y github.svg no publicados. Pruebas locales: Node 33/33, lingo-browser.py PASS (390 y 300), academy-browser.py PASS. Capturas de personajes Kenney, vocabulario game-icons y práctica en Academy. [Guía](KELO-VISUAL-ENGINE.md). $0. Pendiente: Pages tras el merge.

- 2026-12-05 UTC — Audio y recursos de Despiezar (t56u): el audio de Lingo (Freesound/ElevenLabs sin licencia por archivo) y las imágenes sin permiso quedan en `quarantine/visual` con hash y motivo; los sonidos publicados son Kenney CC0 y suenan en KeloLingo y Academy.

- 2026-12-05 UTC — El dueño decidió que los 9 audios de Lingo se pueden usar por la MIT del repo (t57u). Están publicados y suenan en KeloLingo y Academy; se conserva la atribución a Freesound y ElevenLabs del README.
- 2026-12-05 UTC — t58u: 89 clips de escucha (gTTS, voz en inglés de EE. UU. y español) para cada botón de oír en KeloLingo y en las frases en inglés de Academy. En el iPhone se desbloquea el audio con el primer toque.

- 2026-12-06 UTC | ChatGPT | 20261206-chatgpt-conversation-pilot-01 | KELO Call isolated simulator, three reusable scenarios, rules, 53 locally generated lines, local-only voice adapters and 3 Evergreen capabilities; no new paid services | PR #101 (draft) | 51/51 Academy/Lingo/Ledger + 26/26 Core, 23 contracts valid; native Vosk synthetic fixture recognized imperfectly; Chromium 131 offline E2E PASS (synthetic mic fixture, editable misrecognition, 5/5 goals, zero external requests); mobile not tested | Complete physical mode-airplane, pack distribution, security and full-pedagogy acceptance before production. [Evidence](KELO-CONVERSATION-ENGINE.md).
- 2026-12-06 UTC | ChatGPT | 20261206-chatgpt-conversation-pilot-01 | Revalidación offline Chromium 131 390px: Vosk transcribió audio sintético imperfectamente ("my power will not start"), alumno corrige texto; restantes cuatro turnos escritos; cinco objetivos, audio y recarga offline PASS, cero solicitudes externas observadas; pre-cache evita doble GET del modelo. Workflow test/artefacto aislado creado, primer CI OS incompatible corregido fijando Ubuntu 24.04 | PR #101 | Prueba física y 10 minutos de voz continua pendientes; sin producción ni cobros.
- 2026-12-06 UTC | ChatGPT | 20261206-chatgpt-conversation-integration-02 | Orden del fundador: implementar y hacer funcionar. CI anterior 47589113945 PASS; beta interna KeloLingo/Academy con voz bajo demanda, cache v2 y Pages pack posterior al manifiesto global, sin coste API ni nueva cuenta | PR #102 | 56/56 Node, 26/26 Core, 23/23 Guardian, Chromium 131 390px acceso desde Academy, recarga offline, micrófono sintético Vosk imperfecto corregido, 5/5 objetivos y 0 solicitudes externas | pruebas físicas y funciones avanzadas pendientes; estado beta.
- 2026-12-06 UTC | ChatGPT | 20261206-chatgpt-call-natural-voice-03 | Fundador reporta voz metálica; se sustituyen 53 clips Flite por Kokoro am_michael offline 24 kHz/64 kbps, 1,103,852 bytes; caché v3 migra Vosk, artefacto viejo solo para pestañas obsoletas. Telemetría de ONNX detectada, desactivada y sockets bloqueados en regeneración Linux, prueba kernel PASS. PR #103 | 56/56 regresiones Node y 53/53 clips válidos, sin saturación; escucha humana, CI y publicación pendientes. Sin coste API ni modelo TTS en alumno. [Guía](KELO-CONVERSATION-ENGINE.md).
- 2026-12-06 UTC | ChatGPT | 20261206-chatgpt-call-intent-engine-04 | Fundador muestra rechazo de «I got a flat tire» y «my car not working». Nuevo lenguaje determinista por conceptos (14 problemas), tolerancia acotada, negación/ambigüedad, slots de precio/cita anticipados y refinamiento contextual; 76 audios Kokoro pregrabados y caché v4, sin APIs ni IA generativa en runtime. PR #105 | 58 paráfrasis, 98/98 Node, 26/26 Core, 23/23 Evergreen, 76/76 clips válidos; dos frases exactas 1/5, CI navegador/publicación y aceptación física pendientes. [Guía](KELO-CONVERSATION-ENGINE.md).
- 2026-12-06 UTC | ChatGPT | 20261206-chatgpt-call-intent-browser-05 | CI 47596511369 pasó ambas frases reportadas con audio, migración de Vosk v3→v4 y transcripción offline exacta «my car will not start»; falló el test esperando estado de audio visible después de ocultarse pantalla al finalizar. Ajustada espera al informe de 5/5 y comprobación del estado oculto; no cambia runtime. Repetir CI. PR #105.

- 2026-12-06 UTC · ChatGPT · KELO Smart Notifications, continuación PR #104 / PR #106: reserva CRM y dos tareas atómicas; Web Push real con Vault automático, pg_cron/pg_net instaladas, Edge kelo-reminders v1 ACTIVE, job cada minuto activo solo invocando con pendientes. HTTP 200 salud y dispatch vacío, 401 sin secreto, SQL transaccional rollback PASS (reserva, idempotencia, inscripción, claim y límite de test), 7/7 Node y sintaxis PASS. Sin claves en Git, sin contratación nueva. Beneficiario fundador/vendedores; KPI tiempo, confirmación y entrega, avisos comprobados; valor indirecto y base gratuita. Riesgo cuotas, Focus, conectividad. CI/Pages y recepción iPhone físico pendientes. [Guía y evidencia](KELO-SMART-NOTIFICATIONS.md).

- 2026-12-06 UTC | ChatGPT | 20261206-chatgpt-academy-cinematic-01 | Seven-scene cinematic AI pilot + permanent licensed asset inventory; safe table rendering | branch agent/chatgpt/academy-cinematic | 52 node tests PASS, browser blocked by missing Chromium executable | CI/mobile and further source extraction pending.

- 2026-12-06 UTC | ChatGPT | 20261206-chatgpt-cinematic-browser-02 | CI existing Academy journey PASS; cinematic selector clicked covered heading; corrected to real button | PR #108 | recheck pending.

- 2026-12-06 UTC: corrected Chromium mobile journey (390px) and existing Academy browser suite PASS in [Modular checks 47598484442](https://github.com/kelffren/KeloSoftware/actions/runs/47598484442). Agent Ledger and 52 unit tests PASS. Physical iPhone and release still pending; PR #108.

- 2026-12-06 UTC · ChatGPT · Menús comerciales claros (PR #123): Inicio ofrece Nueva reserva y Notificaciones; campana abre panel con activación push real y acceso conservado a solicitudes; Ventas ofrece reserva/agenda y lista de clientes editables, formulario arriba de la ficha. Menús agrupados, controles grandes y barra adaptable original KELO. Sin cambios de autorización/RPC ni coste adicional. Beneficiario fundador/vendedores; valor indirecto (menos búsqueda y soporte), KPI clics hasta registrar/activar y entrega real; dependencia navegador/PWA; edición gratuita preservada. 10 pruebas Node, navegación y sintaxis PASS; navegador local bloqueado por binario ausente, prueba remota añadida y recepción física pendiente.

- 2026-12-06 UTC: PR #123, Modular checks 47646293966 PASS (Chromium 320/390/1280, 10/10 Node, Academy y Turbo), Inbox CI 47646293964 PASS. El verificador global Agent Ledger 47646293999 falla por FINISH ajeno preexistente `20261206-muse-academy-cinematic-english-05/0002` sin tests; historial ajeno preservado. Validación propia aislada; recepción real en iPhone pendiente.

- 2026-12-08 · Grok Bot · KELO Interactive Learning Engine fase 1 (t60u): `packages/kelo-learn` (registro de ejercicios, esquema `kelo-learn/lesson@1`, runner con vidas, XP real 10/5, dominio ≥80 %, reintento al final), 10 motores (choice, true-false, fill-blanks, reconstruct, order, match, flashcard, listen-select, dictation, decision), página `/academy/learn/` y tarjeta en Explorar. Lecciones reales «En el taller mecánico» (KELO English) y «Está muy caro» (Ventas), 15 clips gTTS nuevos. Progreso en `kelo-academy-guest-v1.learn`. [Guía](KELO-LEARN-ENGINE.md).

- 2026-12-08 · Grok Bot · KELO Learn fase 3 (t60u): `packages/kelo-learn/src/adaptive.js` memoria por ejercicio SM-2 (calidad 1–5 de respuestas reales, intervalos 1→3→×ease, máx. 60 días), sesión adaptada (repetir salta lo dominado y no vencido, mínimo 5, orden de autor), pista abierta para ejercicios débiles o tras 2 fallos seguidos, «Repaso inteligente» con hasta 8 vencidos de todas las lecciones, puntos débiles por tipo y nivel por lección. Guardado en `kelo-academy-guest-v1.learn.memory`/`reviewXp`. Lecciones con `difficulty` y `hint`.

- 2026-12-08 · Grok Bot · KELO Learn fase 4 (t60u): simuladores `chat-sim` (WhatsApp con «escribiendo…»), `call-sim` (voz gTTS + reconocimiento Web Speech si existe, respuesta escrita siempre; palabras clave o similitud ≥ 75 %), `service-sim` (satisfacción con meta) y `negotiation-sim` (precio + relación). Núcleo `_sim.js` puro. Lecciones `hotel-llamada-whatsapp` (KELO English) y `ventas-cierre-whatsapp` (Ventas), 10 clips gTTS nuevos.
- 2026-12-08 · Grok Bot · Mapa KELO English 1–100 (t63u, task `20261208-grok-kelo-english-curriculum-t63u`): `content/kelo-english/curriculum.json` (esquema `kelo-english/curriculum@1`, 100 capítulos, 480 lecciones, unas 83 h estimadas), fuente `chapters.txt`, generador `scripts/build-kelo-english-curriculum.py`, prueba `tests/kelo-english-curriculum.test.mjs`. Regla del fundador (t64u): una decisión cada 3 s, feedback ≤ 0,5 s, avance automático; cada lección trae `cadencia`. Solo datos; no toca kelo-learn. Pendiente en la app: avance automático, congelador de racha, meta diaria, niveles, recordatorios, lección de regreso, ranking compartido (Supabase) y `cinematic-scene` (PR #125). Los simuladores de fase 4 ya existen y el mapa los usa. [Guía](../content/kelo-english/README.md).
- 2026-12-08 · Grok Bot · KELO Learn fase 2 (t60u): editor visual `/academy/learn/editor/` solo para cuentas con `app_metadata.kelo_admin` (Supabase `/auth/v1/user` con el token de la oficina en sessionStorage). Plantillas válidas para los 14 tipos (`packages/kelo-learn/src/templates.js`), formularios recursivos, validación en vivo, Probar en el runner real, borradores en `localStorage` `kelo-learn-drafts-v1`, exportar/importar JSON; borradores válidos visibles en la lista del dispositivo. Sin backend de lecciones (barrera de interfaz).
- 2026-12-08 · Grok Bot · KELO Learn motores fase 5 (t60u, t64u): 9 tipos nuevos (error-spot, explain con rúbrica de ideas clave, drag-drop con arrastre real y toque, classify, hotspot sobre `media/car-parts.webp` (render IA original), shadowing con Web Speech o autoevaluación, minimal-pairs, speed-listening con `rate` en `playSpeech`, mission con objetivos). Ritmo `pace: "rapid"`: un toque = corrección, acierto avanza en 450 ms, fallo deja la explicación. Lecciones `pronunciacion-errores-comunes` y `ventas-mision-primera-visita`. Audio 133 clips gTTS. 23 tipos en vivo.
