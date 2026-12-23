# KELO MASTER ENGINEERING MAP
Actualizado 2026-12-02 UTC. Índice de navegación, no certificación de producción. Leer antes de modificar código. Fuentes: main inspeccionado y memoria operativa; verificar SHA actual antes de editar.
## Entrada rápida
| Qué buscas | Dónde empezar | Símbolo / responsabilidad |
|---|---|---|
| App comercial, login, administración | site/index.html, site/app.js, site/style.css | login, restore, enter, mountTeam, renderTeamDirectory, openSellerEditor, loadTeam |
| Control de computadora | site/core/computer-power.js; src/computer-power.mjs; scripts/computer-agent.ps1 | Panel admin, relay /computer-api y agente Windows saliente; propietario validado en Supabase; encendido pendiente de emisor LAN |
| Inicio y práctica | site/core/community-home.js, site/app.js | drawHome, homeAction, demoEnabled, practice |
| Inicio (dashboard real 8,8/10) y barra inferior móvil | site/dashboard/ (dashboard.css/js, assets WebP, README), site/home.css, site/core/home-screen.js, #homeView en site/index.html | Dashboard tras login con datos RPC existentes + oficina Bearer, demo `?demo=1` loop 14 s, eventos por polling 30 s; filterTools, refreshOnline, modo Editar, menú de cuenta; evento `kelo:home-data` |
| Cobros / Contabilidad · Registro Diario Rápido | site/cobros/ (registro-diario.mjs/css, README), botón [data-act=cobrar] en site/index.html, docs/sql/kelo_registro_diario.sql | Tarjetas+chips+steppers sin desplegables; bruta/operativa/deuda/flujo sin doble conteo; localStorage + RPC Supabase (migración manual pendiente); evento kelo:cobros-registro, cobrosTotals() |
| Sesión y roles | site/core/auth-state.js, site/core/session-storage.js, site/core/navigation.js | createAuthState, authorized, createNavigation; permisos reales en backend |
| CRM, oportunidades, agenda | site/commercial.js | commercialWorkspace; RPC y envío |
| WhatsApp y Connect | site/core/whatsapp-connect.js, site/app.js, server.mjs, src/whatsapp/http.mjs | bindWhatsappConnect, openConnect, refresh, handleWebhook, mountWhatsappSignup |
| Instagram «100» follow gate | src/instagram/gate.mjs, server.mjs, docs/INSTAGRAM-100-GATE.md | mountInstagramGate, createGateEngine, configFromEnv, handleOAuthCallback; callback OAuth /instagram/callback (Unified Login, token sellado en kelo_accounts) + webhook /instagram/webhook + backfill manual /instagram/backfill (<7 días, dedupe autor/comment, formulario con frase o token un solo uso con openers en memoria; segunda tanda 2026-12-11: token nuevo, ritmo 3 s, failureCodes sin datos personales, freno 5 fallos seguidos, maxSends; disparo real sent 0/duplicates 0/failed 5 código -1 porque los claims no sobrevivieron al reinicio, corrección: dedupe por respuesta pública propia vía GET /{comment-id}/replies antes de enviar, fallo de lectura no envía a ciegas con replyCheckErrors; autoridad de verdad = registro local de Muse fuera del repo: POST acepta skipAuthorIds ya-contestados y devuelve results por autor solo IDs para actualizarlo, replies como red secundaria; corrida real 2026-12-11 07:43 ET sent 37/duplicates 44/failed 3 código 4 al final pero el POST síncrono se cortó a los 270 s y se perdieron los results: v4 asíncrono POST 202 {jobId} + GET /instagram/backfill/status autenticado por header con summary+results recuperables, freno inmediato ante rate limit 4/613/429, token-3 nuevo, tabla Supabase confirmada inexistente HTTP 404 en logs); mensajes variados personalizados por hash/señales explícitas; DM con botones y link solo si sigue @keloacademy; EN VIVO 2026-12-10 |
| BufferMuse (programador propio) | src/publish/buffermuse.mjs, server.mjs, docs/BUFFERMUSE.md, docs/sql/kelo_publish_queue.sql | mountBufferMuse, createPublishEngine, createAdapters; cola Supabase kelo_publish_queue (anti-duplicados hash+canal), POST /publish/tick, API admin /publish/queue, panel /publish/panel, OAuth YouTube/Threads con token sellado; adaptadores oficiales Instagram Reels/Threads/Facebook Page Reels/YouTube publishAt; inerte sin env vars por canal; TikTok fuera (auditoria) |
| KELO Stream (puente multistream) | stream-bridge/ (src/server.js, src/engine.js, src/lib.js, public/index.html, INICIAR-KELO-STREAM.bat, Dockerfile, README.md), site/stream/index.html | Subir video en CRM y transmitir a la vez a YouTube xN/Facebook/TikTok/Instagram (Kick ultimo, deshabilitado); modo gratis PC Windows + iPhone control por WiFi, mismo codigo en Docker/VPS al escalar; 1 ffmpeg maestro + 1 copia por destino con reintento independiente, medidor de fuerza, claves cifradas solo en PC/servidor; inerte sin claves, motor no desplegado |
| Credenciales, permisos, estados WhatsApp | src/whatsapp/credentials.mjs, permissions.mjs, sessions.mjs, parser.mjs (todos bajo src/whatsapp/) | sealSecret, authorizeSignup, createSessionStore, nextStatus |
| Métricas | site/modules/analytics/index.js | adminMetrics, drawAnalytics |
| Teléfono comercial | site/kelo-phone.js, site/index.html | KeloPhone.register |
| Meet comercial | site/core/meet-float.js, site/app.js, meet.mjs, server.mjs | mountMeetDock, setMeetMini, closeMeeting, mountMeet |
| Icono de KELO Academy | [Guía](ACADEMY-ICON.md), site/academy/manifest.webmanifest, site/academy/icons/, site/academy/index.html, site/index.html, site/kelo-phone.js, modules/virtual-office/src/PhoneHome.tsx | Instalación de Academy, cabecera y accesos. Perfil de alumno independiente. |
| PWA, icono y actualización | site/pwa-update.js, site/sw.js, site/manifest.webmanifest, site/icons/kelo.svg | actualización, caché, instalación |
| Turbo | site/core/turbo-runtime.js y turbo-*.js, docs/KELO-TURBO-ENGINE.md | warm, resourceBudget, delta, queue, leader, diagnostics, virtualThread, windowList |
| API comercial | server.mjs, site/core/api-client.js | /health, /webhook, /api/accounts, /api/crm, /meet-api/create |
| Oficina virtual: entrada | modules/virtual-office/src/App.tsx, main.tsx, config.ts | React; composición de ventanas, escena, chat, sesión |
| Ventanas, minimizar, arrastrar, z-index | modules/virtual-office/src/FloatingWindow.tsx | FloatingWindow, SmartDock; no confundir con Meet comercial |
| Teléfono virtual | modules/virtual-office/src/PhoneHome.tsx, phone-home.css (misma carpeta) | PhoneHome |
| Pizarra | modules/virtual-office/src/Whiteboard.tsx | Whiteboard; almacenamiento local, no afirmar colaboración real |
| Escena, movimiento y colisiones | modules/virtual-office/src/VivoScene.tsx, navigation.ts, scene.css | findTilePath, canStep, MIN_ZOOM |
| Mapa y objetos | modules/virtual-office/shared/vivo-map.js, vivo-geometry.js, office-world.js, office-objects.js, office-seats.js, vivo-catalog.js (misma carpeta shared/) | AREAS, WORLD, CATALOG, asMapObject |
| Avatares y arte | modules/virtual-office/src/AvatarEditor.tsx, avatarSprite.ts, avatarLook.ts, sprites/; public/assets/pixel/ bajo módulo | sprites, orientación, animación |
| Chat virtual | modules/virtual-office/src/chat/ChatView.tsx, useOffice.ts | conversationKey, messageKey, useOffice; verificar integración comercial antes de afirmar |
| Agenda virtual | modules/virtual-office/src/calendar/CalendarView.tsx | CalendarView |
| Reuniones virtuales | modules/virtual-office/src/MeetingView.tsx, useMedia.ts, useSfu.ts; shared/office-meetings.js | audio/video, salas |
| Televisión | modules/virtual-office/src/keloTv/catalog.ts, VivoScene.tsx, App.tsx | TV_CHANNELS, isTelevision; rastrear componente importado desde App |
| Evergreen: capacidades, motor, workflows | packages/kelo-core/src (registry/, engine.js, runtime/, providers.js, workflow.js, discovery.js, catalog/shards.js) | createKelo, createRegistry, createEngine, defineCapability; docs/adr/0001-kelo-evergreen-capability-engine.md |
| Evergreen: capacidades de la oficina y aislamiento de ventanas | modules/virtual-office/src/capabilities/, modules/virtual-office/src/tools/ (ToolSlot, ToolBoundary, lazyTools, fault) | OFFICE_CAPABILITIES, createOfficeKelo, ToolSlot; App.tsx carga TV/radio/navegador con React.lazy |
| Evergreen Guardian | scripts/evergreen/*.mjs, packages/kelo-core/contracts.lock.json, scripts/evergreen/evergreen-guardian.workflow.yml (pendiente de instalar en .github/workflows) | validate-manifests, check-contracts, check-bundle, check-scale-quick |
| Offline / online | modules/virtual-office/src/useOffice.ts, localOffice.js, config.ts; modules/virtual-office/server/index.mjs | officeIsOffline, createLocalOffice; mismo frontend, adaptadores distintos |
| Build y publicación | modules/virtual-office/vite.config.ts, package.json; .github/workflows/pages.yml | npm test, npm run build, salida site/oficina |
| Datos y permisos | Supabase: Auth, Postgres, RPC, Edge Functions; consultar migraciones y memoria operativa | kelo_team, kelo_accounts, kelo_messages; no guardar secretos aquí |
## Arquitectura y reglas
- main es referencia de integración. GitHub Pages publica site/; Render sirve backend Express y servicios online según configuración vigente. Supabase guarda datos comerciales. Verificar despliegue real por separado.
- Oficina: editar fuente modules/virtual-office/src y shared; site/oficina es salida generada por Vite (emptyOutDir). No parchear bundles generados. modules/virtual-office/site/game.js existe; no asumir que sea entrada de producción: verificar build antes de editar.
- Pages ejecuta tests y build de oficina, pruebas Turbo/Meet, genera version.json, iconos y manifiesto delta, Guardian y despliegue.
- No duplicar CRM, chat, usuarios ni permisos para la oficina. Reutilizar contratos y adaptadores; integración compartida es objetivo, no hecho certificado.
- Demo y real son modos permanentes; separar datos de práctica y producción. APIs oficiales, cero gasto nuevo sin permiso.
## Roadmap de navegación
- Comercial: R01–R10 en ROADMAP.md; evidencia en PROJECT_MEMORY.md.
- Oficina: código presente en main (escena, chat, teléfono, ventanas, pizarra, TV); comprobar paridad offline/online, invitaciones, chat compartido, ventanas táctiles y colaboración antes de cerrar.
- Rendimiento: Turbo y fluidez iOS; medir en dispositivo físico, no confundir CI con experiencia real.
- Registro vendedor: verificar archivos y estado actual antes de implementar; no inventar ruta.
## Protocolo de mantenimiento obligatorio
1. Leer AGENTS.md y este mapa al iniciar cada sesión; localizar módulo y símbolo antes de buscar globalmente.
2. Leer archivo real y dependencias; revisar rama/PR y SHA. No crear módulo paralelo si existe uno.
3. Implementar en fuente, probar y publicar conforme a permisos y flujo de integración.
4. En el mismo cambio actualizar este índice si se añade, mueve, elimina o cambia responsabilidad de un archivo. Registrar estado, evidencia y bloqueo en memoria/roadmap.
5. Si se desconoce ruta, marcar pendiente de localizar, nunca inventar. No usar porcentajes sin evidencia.
## Documentos canónicos
[AGENTS](../AGENTS.md) · [Memoria](PROJECT_MEMORY.md) · [Roadmap](ROADMAP.md) · [Especificación](ESPECIFICACION-DE-SOFTWARE.md) · [Turbo](KELO-TURBO-ENGINE.md) · [Análisis técnico y traspaso](KELO-CODEBASE-ANALYSIS.md).
Alcance inicial: archivos y referencias inspeccionados; no es inventario exhaustivo de cada archivo ni auditoría de todos los despliegues.

## KELO Transfer
- `modules/transfer/vendor/croc`: vendored upstream source (pinned commit); `modules/transfer/README.md`: checkout instructions. Integration pending.

- Transfer pilot: `site/transfer/index.html` (official Croc web handoff), entry in `site/core/computer-power.js` and `site/remote/index.html`; `modules/transfer/windows/KELO-Transfer.ps1` interactive launcher; `.github/workflows/build-croc.yml` Windows build. No automatic remote file access.

## KELO AI browser pilot
- `site/index.html`: Home one-button link to `site/ai/`; `site/ai/chat.js`, `model-worker.js`, `chat.css`, `index.html`: self-contained browser inference with Transformers.js WASM and public SmolLM2 weights. No CRM integration or remote execution. `tests/ai-browser-entry.test.mjs` validates entry/syntax. Separate from server gateway PR #52.

## KELO Remote P2P
- `site/remote/app.js`, `index.html`: existing owner-authenticated pairing, simple-peer video and JPEG fallback; `site/remote/vendor/`: upstream simple-peer v9.11.1 MIT bundle; `src/remote-desk.mjs`: bounded role-checked SDP signaling and existing relay. `tests/remote-p2p.test.mjs`: signaling and syntax checks. Physical P2P test pending.

## KELO Remote Windows download
- `site/remote/index.html` links to generated `site/remote/KELO-Remote-Agent.exe`; source `scripts/remote-agent/KELORemoteAgent.cs`, compiled by `.github/workflows/pages.yml`. Local-only listener, PIN and explicit visible consent. Legacy PowerShell source remains at `site/remote/kelo-remote-agent.ps1`. Windows build and physical session must be verified separately.

## KELO Universal Bridge
- `src/universal-bridge.mjs`: typed diagnostic validation and expiry; `src/computer-power.mjs`: existing authenticated relay; `scripts/computer-agent.ps1`: local opt-in diagnostics; `site/core/universal-bridge.js`: admin panel and existing tool shortcuts. `tests/universal-bridge.test.mjs`, `tests/computer-power.test.mjs`: validation and authorization tests. No remote shell added.

## KELO Desktop Agent (native MeshCentral/MeshAgent)
- `modules/native-desktop/`: private Docker server configuration pinned to upstream 1.3.2, official Windows server setup instructions and enrollment procedure. `site/core/native-desktop.js` opens private authenticated portal from `site/core/computer-power.js` alongside Universal Bridge. `tests/native-desktop.test.mjs` validates URL and safe config defaults. Local Windows instance and enrolled agent verified 2026-12-04; cross-device private routing and remote consent interaction remain unverified.

- Native local starter: `modules/native-desktop/windows/` CMD launcher and Node bootstrap, `tests/native-local-bootstrap.test.mjs`, Pages ZIP generated from sources. Loopback-only, explicit install, persistent LOCALAPPDATA, no automatic agent installation.

- Local agent installer: `modules/native-desktop/windows/KELO-Preparar.ps1`, `KELO-Instalar.cmd`, `KELO-Comprobar.cmd`; validates local certificates, preserves consent, backs up and repairs IPv4 endpoint or registers the Windows service. `tests/native-agent-installer.ps1`; `.github/workflows/pages.yml` tests on Windows and generates both old/new ZIP URLs. `site/core/native-desktop.js` promotes the new package; `modules/native-desktop/WINDOWS-INSTALLER.md` records evidence and limits. Public package has no enrollment identity or private logs.

- Direct Windows local server download: `site/native-desktop/KELO-Crear-Servidor.cmd`, linked in `site/core/native-desktop.js` admin card; existing ZIP remains alternative. Local setup only.

## KELO AI Windows local installer
- `site/index.html` (`downloadLocalAI`): visible one-click download from commercial home. `site/ai/KELO-AI-Instalar-v0.2.cmd`: user-confirmed Ollama/Qwen installation, loopback API and diagnostic. Separate from browser AI; does not grant tools or remote access. `tests/ai-browser-entry.test.mjs`: download contract. Windows runtime pending.

## KELO AI Sales Coach (piloto CRM)
- `site/core/sales-coach.js`, `site/app.js`: guía móvil y laboratorio de ocho proveedores; `src/ai-gateway/sales-coach.mjs`, `server.mjs`: API con autorización Supabase, ejercicios sintéticos y cuotas. `tests/ai-sales-coach.test.mjs`: mocks. Ver [runtime](KELO-AI-SALES-COACH-RUNTIME.md). Texto libre local por worker existente; integración privada, pruebas reales y credenciales pendientes. PR #52 separado.

## KELO API Center / Baúl
- `site/core/api-center.js`, `site/app.js`: admin UI; `src/ai-gateway/api-vault.mjs`, `server.mjs`: encrypted owner-scoped storage and endpoints; `src/ai-gateway/sales-coach.mjs`: runtime config. `public.kelo_api_vault` RLS/service-only; `docs/sql/kelo_api_vault.sql` applied via MCP. `tests/api-vault.test.mjs`. [Runbook](KELO-API-CENTER.md).

## Memoria empresarial y monetización
- [Plan maestro de monetización](KELO-MONETIZATION-PLAN.md): cuatro fuentes, inventario comercial por función, experimentos, costes y KPI. No certifica ingresos ni aprobaciones.
- [Registro de ideas y decisiones](KELO-IDEA-LEDGER.md): conservar propuestas, decisiones, alternativas y estados; actualizar junto a AGENTS y PROJECT_MEMORY. Revisión semestral sin pérdida de historial.

## Constitución fundacional
- [KELO-CONSTITUTION.md](KELO-CONSTITUTION.md): mandato del fundador sobre edición gratuita adaptable, mínimo 80% de educación gratis, remuneración y voluntariado; gate de producto y monetización. Licencia y salón de estudio pendientes de implementación/validación. Leer con AGENTS y plan comercial.

## Catálogo estratégico de producto
- [KELO-FEATURE-CATALOG.md](KELO-FEATURE-CATALOG.md): 100 propuestas con IDs estables F001–F100 y Money Engine transversal. No asigna rutas de código a funciones no localizadas; consultar mapa real antes de desarrollar. Vinculado a roadmap, constitución, monetización y registro de ideas.

## Estrategia transversal
- [KELO Business Ladder](KELO-BUSINESS-LADDER.md): mandato de simplicidad, fundador primero, escalera, pagos externos y ciclo comercial. Propuestas sin rutas de runtime nuevas; localizar módulos reales antes de implementar.

- KELO AI chat libre: `site/core/sales-coach.js` (botón Inicio, diálogo independiente), `src/ai-gateway/sales-coach.mjs` (`freeChat`, `/coach-api/free-chat`, admin y consentimiento); reutiliza baúl y cuotas. Sin persistencia; ver evolución Tool Engine.

- 2026-12-05 UTC · ChatGPT · Inicio: botón único Groq enlazado al diálogo existente; retirada de accesos locales de Inicio, archivos históricos conservados. Sin gasto nuevo autorizado; valor indirecto activación, KPI primera respuesta real, riesgo cuota/latencia, dependencia Render y baúl. Edición gratuita preservada. Prueba estática actualizada; CI y respuesta real pendientes.

## KELO AI — núcleo multimodelo
- Interfaz independiente: `site/core/kelo-ai-chat.js` (`mountKeloAI`), `site/core/kelo-ai-chat.css`; montada desde `site/core/sales-coach.js` y botón `openKeloAI`. Historial efímero en memoria, se elimina en logout.
- Motor: `src/ai-gateway/sales-coach.mjs` (`models`, `freeChat`, `groqModels`); GET `/coach-api/models`, POST `/coach-api/free-chat`, ambos admin. Models.dev aporta metadatos; Groq verifica IDs en catálogo oficial; otros proveedores solo modelo configurado y aprobado. Auto fallback solo dentro de Groq. Sin persistencia; ver evolución Tool Engine. Ver [arquitectura](KELO-AI-ARCHITECTURE.md).

## KELO Interpreter
- `site/interpreter/index.html`: standalone browser ES/EN phrase recognition, Translator, device TTS, volume and temporary cache. See `docs/KELO-LIVE-INTERPRETER.md`. Meeting routing and local Vosk/Apertium pending.

- Interpreter shortcut: `modules/virtual-office/src/MeetingView.tsx` meeting-corner opens standalone `site/interpreter/`; no audio routing yet.

## KELO TS
- `modules/kelo-ts/engine.py`: local CPU voice adapter, consented enrollment, single-language model, benchmark. `test_engine.py` and `.github/workflows/kelo-ts-test.yml`: mock contracts. Imported upstream sources under `Tecnologías para Despiezar/`. No meeting bridge or physical inference yet.

## KELO AI Connect y catálogo personal
- `site/core/kelo-ai-chat.js`: panel Modelos y conexiones, filtros, selector de hasta diez activos, claves solo en memoria de sesión. `src/ai-gateway/personal-connect.mjs`: endpoints oficiales permitidos, validación de catálogo y chat personal; `src/ai-gateway/sales-coach.mjs`: rutas POST `/coach-api/personal-models` y `/coach-api/personal-chat`, autenticación, cuotas y consentimiento. `tests/ai-personal-connect.test.mjs`: pruebas mock; proveedor real pendiente. El catálogo compartido sigue reservado a admins.

## KELO Tool Engine (2026-12-05 UTC)
- `src/ai-gateway/tool-engine.mjs`: native SVG/Markdown execution, validated model plan, opt-in MCP stdio allowlist; `src/ai-gateway/sales-coach.mjs`: admin `/coach-api/tools`, `/coach-api/tools-run`, freeChat toolMode; `site/core/kelo-ai-chat.js`: Herramientas panel and download. `modules/tool-engine/local_mcp.py`, `mcp.example.json`, `README.md`: optional local adapters, reuse KELO TS. `tests/tool-engine.test.mjs`: real PNG/MP4 with optional installed dependencies, mocks/auth. Remote bridge and ephemeral queue implemented in phase 2 below; no OpenCut automation yet.

- KELO AI multitarea: `site/core/kelo-ai-chat.js` (showMode, minimizeChat, restoreChat, fitWindow, magnet); `site/kelo-phone.js` (tile ai); `site/app.js` (entrada autenticada keloAI=embed); `modules/virtual-office/src/PhoneHome.tsx` y `App.tsx` (icono y FloatingWindow con interfaz comercial misma procedencia). Sin puente de credenciales ni bypass de login.

- Windows KELO TS pilot: `site/interpreter/KELO-TS-Instalar.cmd`, linked from interpreter index; user-local venv, pinned upstream sources, Spanish model and consented WAV test. Windows execution pending.

## KELO Recursos
- `site/recursos/index.html`: searchable support inventory, existing installer links and pending support materials; entry in `site/index.html` home. No credentials or automatic installation.

## Puente KELO Tool Engine / Huawei (fase 2, 2026-12-05 UTC)
- `src/ai-gateway/tool-bridge.mjs`: cola efímera de propietario, `/coach-api/local-tools[-job|-result]`, `/computer-api/tools/{poll,chunk,finish}`; credencial existente, allowlist y resultados SHA-256. `modules/tool-engine/worker.py`, `KELO-Herramientas.{cmd,ps1}`: trabajador saliente Windows; ZIP generado en Pages. `site/core/kelo-ai-chat.js`: Mi computadora. `tests/tool-bridge.test.mjs`: transporte HTTP local real y planificación simulada. Sin cola durable ni OpenCut remoto; Windows físico/Render autenticado pendientes.

- Oficina virtual: `App.tsx` (`toggleKeyboard`, `keyboardInput`, `keyboardInset`) activa compositor rápido con focus síncrono y ajuste visualViewport, reutiliza borradores y sendConversation.

## KELO Workspace UI (2026-12-05)
- `site/index.html` (grupos `kelo-shell-nav`, `workspaceMenu`, `workspaceMore`, `workspaceTools`, tarjetas de Inicio), `site/style.css` (tokens y breakpoints del shell comercial), `site/core/navigation.js` (`createNavigation`, role filter, menú Más), `site/app.js` (montaje Meet y directorio de vendedores). `tests/workspace-ui.test.mjs`: contrato de ocho vistas, permisos UI y anclas. Backend, oficina virtual y permisos reales no cambiaron. PR #72, prueba visual móvil/desktop pendiente.

## Tool Engine fase 3 (2026-12-05 UTC)
- `local_mcp.py` comparte `promotional_image` (medición y ajuste de texto), `poster_pdf` y `promo_video` (Pillow + FFmpeg, 720×1280). `worker.py` anuncia según dependencias y reintenta solo transferencia idempotente; `tool-bridge.mjs` admite dos nuevos contratos, cancelación de pendientes y protege lease ante cambio de equipo. `site/core/kelo-ai-chat.js`: formularios, borradores efímeros y cancelar; `site/recursos/index.html`: enlace ZIP. Tests HTTP reales de cuatro formatos y pérdida intencionada de ACK; sin cola durable.

## PDF reference technology (isolated)
- `Tecnologías para Despiezar/pdfcraft-rust/` and `Tecnologías para Despiezar/embedpdf/`: upstream source snapshots; `UPSTREAM.txt` records URL/SHA. `.github/workflows/kelo-pdf-import.yml`: import workflow verified run 47492268246. EmbedPDF packages only; no FCL server. Not a runtime module; dependency review pending.

## KELO Evergreen Engine fase 1 (2026-12-05 UTC)
- `packages/kelo-core`: registro de capacidades (índice invertido paginado, versiones semver, shards), motor `execute` (carga perezosa con LRU, timeout, cancelación, cola acotada, reintentos idempotentes, idempotencia, circuit breaker), proveedores `ai.generate`, workflows DAG y descubrimiento top-k. Catálogo: `docs/KELO-CAPABILITIES.md`; guía: `docs/KELO-EVERGREEN-GUIA-CAPACIDADES.md`; medidas: `docs/KELO-EVERGREEN-SCALE.md`; decisión: `docs/adr/0001-kelo-evergreen-capability-engine.md`.
- Oficina: `src/App.tsx` carga tele, radio, navegador web y navegador KELO con `ToolSlot` (lazy + error boundary); `?kelo-fault=<herramienta>` fuerza un fallo de prueba; `?kelo-debug` expone `window.__kelo`.

## KELO Social Intelligence (2026-12-05 UTC)
- `site/social-intelligence/engine.mjs` (`importEvidence`, `normalize`, `analyze`, `report`): funciones puras de evidencia, importación y ranking; `youtube.mjs` (`collectYouTube`): API oficial opt-in, `app.mjs`/`index.html`: interfaz local sin servidor. `site/recursos/index.html`: acceso. `tests/social-intelligence.test.mjs`: 9/9 PASS en Node, navegador físico y API real pendientes. [Runtime y permisos](KELO-SOCIAL-INTELLIGENCE.md). No automatiza Meta/TikTok sin autorización ni ejecuta referencias externas.

- KELO AI catálogo global: `site/core/kelo-ai-chat.js` (`openCatalog`, `loadGlobal`, `paintGlobal`, `syncFavorites`) y `src/ai-gateway/sales-coach.mjs` (`publicCatalog`, GET `/coach-api/catalog` autenticado). Botón directo Catálogo y rueda del historial; conserva layout responsive. Diez favoritos de sesión, disponibilidad validada por conexión.
## KELO Inversiones — recuperación 2026-12-05
- `site/investments/index.html`, `panel.js`: panel público estático, vPIC y oferta máxima; `site/index.html`: acceso en Gestión del negocio y tarjeta Inicio. Mercado de valores reservado. `src/capabilities/`: adaptadores recuperados del PR #66, aislados del motor Evergreen existente; extracción Cheerio requiere dependencia opcional y no se activa.
- [Mandato Auto Intelligence](KELO-AUTO-INTELLIGENCE.md), [objetivo de capacidades](KELO-MILLION-CAPABILITIES.md). Importaciones upstream conservadas en rama original; no se cargan en producción.

## KELO Agent Engine / OpenCode (2026-12-05 UTC)
- `src/ai-gateway/agent-loop.mjs` (`runAgent`, `compactContext`), `vendor/opencode/primitives.mjs` (MIT, SHA fijado), `sales-coach.mjs` (`freeChat`, `agentMode`, `modelMetadata`), `site/core/kelo-ai-chat.js` (opt-in, múltiples descargas); `tests/agent-loop.test.mjs`. Solo SVG/Markdown, 3 consultas/2 herramientas y cuotas vigentes. Ver [auditoría](KELO-OPENCODE-EXTRACTION.md). No shell, no cambio de credenciales o roles.
- Cancelación: `site/core/sales-coach.js` (`api`, señal cliente), `site/core/kelo-ai-chat.js` (Detener y logout), `sales-coach.mjs` (`freeChat`, cierre HTTP, señal de proveedor), `agent-loop.mjs` (no nuevas acciones tras aborto). 35/35 local, ver auditoría.
- Fase 2: `src/ai-gateway/sdk-stream.mjs` (Vercel AI SDK, Groq), `sales-coach.mjs` (`freeChat`, `/coach-api/free-chat-stream`), `site/core/kelo-ai-stream.js` (NDJSON), `site/core/kelo-ai-memory.js` (historial opt-in local), `agent-team.mjs` (especialistas y archivo de código validado), `tests/ai-stream-memory.test.mjs`. Sin ejecución de código ni memoria remota.
- Tutor IA de Academy (2026-12-18): `src/ai-gateway/academy-tutor.mjs` (`createAcademyTutor`, `mountAcademyTutor`, `createEduTools`), montado en `server.mjs` junto a `mountSalesCoach` compartiendo el mismo `coach`. Rutas educativas autenticadas para cualquier estudiante (sin `kelo_admin`): POST `/academy-api/tutor/chat`, POST `/academy-api/tutor/chat-stream` (NDJSON reutilizado), GET `/academy-api/tutor/status`. Reutiliza `freeChat` por su canal interno de servidor (`internal`: systemPrompt, userDailyLimit, eduAgent) — el cuerpo del cliente no puede elegir instrucciones, herramientas ni modos del motor general. Agente educativo acotado (runAgent, máx. 3 pasos) con solo 8 herramientas educativas sobre el contexto de la propia petición; la respuesta correcta del cuestionario nunca entra en el prompt. Cuota propia `KELO_TUTOR_DAILY` (40) y fallback a la guía local de `site/academy/tutor.mjs` (`studyGuide`) con `mode:'local-guide'`. Cliente: `site/academy/tutor-ui.mjs` (conversación directa, esfera dorada CSS/SVG, Detener, historial opt-in). `tests/academy-tutor.test.mjs` (11, mocks) en Inbox CI. Proveedor real en producción pendiente de verificación autenticada.

## KELO Agent Ledger (2026-12-05 UTC)
- `docs/agent-ledger/README.md` (protocolo obligatorio), `docs/agent-ledger/entries/<task>/NNNN.json` (eventos append-only por tarea, SHA-256), `scripts/agent-ledger.mjs` (`append`, `verify`, `status`, `checkDiff`), `tests/agent-ledger.test.mjs`, `.github/workflows/agent-ledger.yml` (PR/push main). Trazabilidad multiagente, independiente del motor de usuario. No servicio nuevo; protección obligatoria del check depende de configuración del propietario.

## Academy · Inglés en acción

[Guía de misiones](../site/academy/assets/misiones/README.md). Desde las cinco pestañas, `site/academy/app.mjs` monta `misiones.mjs` y sus 150 retos. En la lección de 30 días, `ganar-mas-player.mjs` usa `ganar-mas-dialogo.mjs` para el segundo turno de Decide. El progreso de misiones vive en el navegador.

## KELO Academy — fase fundacional (2026-12-05 UTC)
- `site/academy/index.html`, `style.css`, `app.mjs`: ruta interna independiente e iframe local en ambos teléfonos; navegación, catálogo, lector, evaluación, apuntes, marcador, progreso y repaso. `engine.mjs` lógica pura común, `original.mjs` 4 rutas breves en español, `imported.json` 3 rutas adaptadas con 8 lecturas MIT en inglés y evaluaciones KELO; `importer.mjs` adaptación de snapshots revisados, sin ejecución de código. `modules/academy/capabilities.mjs` y `capability-impl.mjs` registradas en Guardian (3 capacidades). `tests/academy.test.mjs` verifica catálogo, permisos de contenido declarados, evaluación, estado y accesos. Guest local, no sincronización/autenticación real. Ver [fase y evidencias](KELO-ACADEMY.md).
- Accesos: `site/index.html` menú Herramientas e Inicio, `site/kelo-phone.js` registro academy, `modules/virtual-office/src/PhoneHome.tsx` y `App.tsx` ventana flotante local.

## Academy — laboratorio de despiece
- `.github/workflows/kelo-academy-import.yml` y `scripts/academy-source-import.py`: importación aislada de cinco referencias MIT fijadas por SHA, inventario de candidatos por motor, exclusión de recursos sin derechos confirmados; no runtime. [Mapa de fuentes](KELO-ACADEMY-SOURCES.md). La ejecución de Actions es condición de importación verificada.

- Academy despiece fase 1: `site/academy/learning-tools.mjs` (exámenes, racha, logros, rúbrica), `authoring.mjs` (validación y borradores), `tools-ui.mjs` (pantallas nativas), `engine.mjs` (estado local compatible v1); ocho capacidades en `modules/academy/capabilities.mjs`, sin dependencia del árbol de referencias. `tests/academy.test.mjs`, `tests/academy-browser.py`. [Fuentes/atribución](KELO-ACADEMY-SOURCES.md).

- Academy despiece fase 2: `site/academy/media.mjs` (identidad/intervalos/posición y almacenamiento), `media-ui.mjs` (reproductor nativo de archivos locales), `tutor.mjs` (guía/contexto), `tutor-ui.mjs` (flujo interno), `site/core/kelo-ai-chat.js` (puente same-origin de borrador sin autoenvío). Tres capacidades nuevas, 11 Academy; UI sin nuevo proveedor ni backend. Reutiliza KELO AI y sesiones existentes. [Fuentes](KELO-ACADEMY-SOURCES.md). **Sustituido en parte el 2026-12-18:** el puente de borrador del tutor se retiró; `tutor-ui.mjs` ahora conversa directo con `/academy-api/tutor/*` (ver «Tutor IA de Academy» arriba) y `tutor.mjs` sigue siendo la guía local y el contexto.

## Paquetes reutilizables del despiece (2026-12-05 UTC)
- `packages/kelo-motion/` (`@kelo/motion`): tokens, keyframes y `playMotion`/`motionClass`; usado en `FloatingWindow.tsx`, `tools/ToolSlot.tsx`, `chat/ChatView.tsx`, CSS cargado en `main.tsx`. Origen Euron Open LMS (MIT).
- `packages/kelo-voice/` (`@kelo/voice`): `createVoice`, proveedores navegador/síntesis, `splitSentences` (MeloTTS MIT), `plainTextForSpeech`; usado por `modules/virtual-office/src/capabilities/officeVoice.ts` e `impl/voiceSpeak.ts`/`voiceStop.ts`. [Inventario y decisiones](KELO-DESPIECE-TECNOLOGIAS.md).

## UI compartida de la Academia (2026-12-05 UTC)
- `packages/kelo-ui/` (`@kelo/ui`): componentes DOM sin framework + `tokens.css` + `ui.css`; `packages/kelo-assets/` (`@kelo/assets`): iconos e ilustraciones SVG; `packages/kelo-motion/` ampliado a 20 animaciones con `ORIGINS`.
- `scripts/sync-kelo-shared.mjs` copia `@kelo/ui`, `@kelo/assets`, `@kelo/motion` y `@kelo/visual` a `site/shared/` (Pages solo publica `site/`); test de deriva y de uso de animaciones en `tests/academy.test.mjs`; `tests/academy-layout.py` verifica que la ventana flotante no recorte contenido a 390×844 ni al redimensionar. `site/academy/` consume la interfaz a través de `ui.mjs` y las ilustraciones de práctica a través de `visual-practice.mjs`.

## Shell y login vivos (2026-12-05 UTC)
- `site/live.js` + `site/live.css`: decoración del login (panel de comunidad, fondo animado, estados de carga y error con `role=alert`) sin tocar la autenticación; estilos de cabecera, navegación, Inicio y tarjetas de Herramientas.
- `site/core/community-home.js`: `drawHome` con saludo, presencia, equipo (pila de avatares), contadores, feed de actividad; `homeSkeleton` mientras carga; `academyProgress(localStorage)`. Datos: RPC `kelo_home`.
- Componentes en `packages/kelo-ui/src/community.js`, tokens con ámbito en `scope.css`; prueba `tests/shell-layout.py`.

## KeloLingo (2026-12-05 UTC)
- `packages/kelo-visual/` (`@kelo/visual`): biblioteca de recursos autorizados por identificador. Motor en `scripts/visual/` y `scripts/visual-extract.mjs`. Importador incremental en `scripts/academy-source-import.py`. Guía: [KELO-VISUAL-ENGINE.md](KELO-VISUAL-ENGINE.md). Lo usan `site/lingo/` y `site/academy/visual-practice.mjs`. Capacidades `visual.asset.get` y `visual.license.get`.
- Componentes reutilizables en `packages/kelo-ui/src/game.js`. Progreso en `localStorage` (`kelo-lingo-v2`), con aviso de modo invitado. Pruebas: `tests/lingo.test.mjs`, `tests/lingo-browser.py`.

## Academia según maqueta iPhone (2026-12-05 UTC)
- `site/academy/explore.mjs` + `explore-model.mjs` + `explore.css`: pantalla «Explorar» (título, buscador con filtros y orden, tarjeta única «Inglés para Ganar Más» (antes «Continúa aprendiendo»), chips por categoría real, cuadrícula de 2–4 columnas). El modelo es puro y está probado en `tests/academy-explore.test.mjs`.
- `site/academy/profile.mjs`: avatar real de la cuenta KELO si hay sesión en la pestaña (token de `sessionStorage`, solo lectura); si no, icono de invitado. Nunca una cara de stock.
- Navegación inferior de 3 pestañas (Explorar, Mi aprendizaje, KeloLingo); Repasar, Logros, Crear curso, Multimedia y Tutor viven en el menú del avatar. La campana solo muestra punto con repasos reales pendientes.
- Arte 3D propio en `packages/kelo-assets/src/art/*.webp` (`artImage`, `artUrl`), carga perezosa, nunca empaquetado en JS.
- Etiqueta de la tarjeta: categoría real en mayúsculas; «KELOLINGO» solo para progreso de KeloLingo.

## Audio del motor visual y cuarentena (2026-12-05 UTC, t56u)
- `packages/kelo-visual/src/audio.js` y `src/audio/*.mp3`: 5 efectos Kenney CC0 con procedencia y hash; `playSound` perezoso con respaldo sintetizado.
- `scripts/visual/quarantine.mjs` y `quarantine/visual/`: todo lo omitido por licencia queda inventariado con hash, motivo y sustituto; no se publica.
- Uso: `site/lingo/sounds.mjs` (correct, wrong, finish, heart-lost, tap) y `site/academy/sfx.mjs` (quiz, examen, barra inferior).

## Audio original de Lingo autorizado por el dueño (2026-12-05 UTC, t57u)
- Estado `owner-approved` en `scripts/visual/policy.mjs` para los 9 wav/mp3 de sanidhyy/duolingo-clone (MIT @ d55da958; créditos Freesound y ElevenLabs en el README).
- Publicados en `@kelo/visual` (`lingo.sfx.*`, `lingo.voice.*`). Por defecto en KeloLingo y Academy; Kenney queda como respaldo y para heart-lost/tap.

## KELO Call · Universal Conversation Engine (pilot)
- `site/academy/conversation/`: independent local simulator; `engine.mjs` (startSession/advance/report), `scenarios.mjs` (three original scenarios), `speech.mjs` (local-only ASR), `voice.mjs` (prerecorded audio), `sw.js` (isolated cache), `app.mjs` (call UI). Academy tools link in draft. `modules/academy/conversation-capabilities.mjs` registers 3 pure Evergreen capabilities. `scripts/prepare-conversation-voice.py` prepares pinned reviewed pack; no automatic remote upload or service. [Guide/evidence](KELO-CONVERSATION-ENGINE.md). Not production; mobile voice acceptance pending.
- KELO Call beta: `site/lingo/ui.mjs` (`conversationCard`) y `site/academy/app.mjs` abren el simulador y reanudan KeloLingo dentro de la misma ventana. `scripts/kelo-call-prepare.sh` comparte el empaquetado fijado entre CI y Pages; se genera fuera del manifiesto global, solo descarga iniciada por el alumno. `tests/conversation-browser.py` valida recorrido interno, voz offline y objetivos. Prueba física pendiente.
- KELO Call v3: `scripts/conversation-audio.py` genera una vez audio Kokoro offline (pesos externos verificados, telemetría desactivada y sockets bloqueados en Linux); `audio/dialogue-natural.mp3` + índice y aviso de procedencia. `voice.mjs` reproduce localmente; `sw.js`/ `app.mjs` migran caché v2 y conservan Vosk. [Guía](KELO-CONVERSATION-ENGINE.md). Sin modelo de síntesis en el dispositivo ni API de pago.
- KELO Call v4: `language.mjs` separa normalización y clasificación determinista (matchIntent, grammarHint) de planificación/estado en `engine.mjs`; `scenarios.mjs` contiene conceptos y reglas revisadas. `app.mjs` ofrece retroalimentación contextual en entrenamiento; `audio/intent-index.mjs` y `dialogue-intent.mp3` brindan 76 respuestas pregeneradas. Caché v4 conserva Vosk de versiones anteriores. [Guía](KELO-CONVERSATION-ENGINE.md). Contrato Evergreen v1 preservado.

- 2026-12-06 UTC · ChatGPT · KELO Smart Notifications, continuación PR #104 / PR #106: reserva CRM y dos tareas atómicas; Web Push real con Vault automático, pg_cron/pg_net instaladas, Edge kelo-reminders v1 ACTIVE, job cada minuto activo solo invocando con pendientes. HTTP 200 salud y dispatch vacío, 401 sin secreto, SQL transaccional rollback PASS (reserva, idempotencia, inscripción, claim y límite de test), 7/7 Node y sintaxis PASS. Sin claves en Git, sin contratación nueva. Beneficiario fundador/vendedores; KPI tiempo, confirmación y entrega, avisos comprobados; valor indirecto y base gratuita. Riesgo cuotas, Focus, conectividad. CI/Pages y recepción iPhone físico pendientes. [Guía y evidencia](KELO-SMART-NOTIFICATIONS.md).

## Academy Cinematic Interactive Engine (2026-12-06 UTC)
- `packages/kelo-cinematic/src/engine.mjs` scene state and AI sequence; `player.mjs` reusable local canvas/DOM player; `neural-animation.mjs` adapted upstream MIT; `src/assets/` reviewed SVGs; `site/shared/kelo-cinematic/` generated sync. `site/academy/app.mjs` pilot route, existing progress and alternate reader with DOM tables. `scripts/cinematic-assets.mjs` pinned extraction/inventory. [Guide](KELO-CINEMATIC-ENGINE.md).
- Cinematic English bridge (2026-12-06 UTC): `site/academy/cinematic-english/index.html` imports `site/academy/engine.mjs` and shares `kelo-academy-guest-v1`; `engine.mjs` owns `recordEpisode`, `reviewPhrase`, `duePhrases`, `phraseId` and `EPISODE_XP`, with `phrases`/`episodes` inside the v1 state. `site/academy/app.mjs` adds `openPhrase`/`ratePhrase`, episode rows in Mi aprendizaje and phrase reviews in Repasar; `explore.mjs` shows episode status. Player still inline; JSON-driven renderer pending. Tests: `tests/academy.test.mjs`, `tests/academy-explore.test.mjs`.

## Menús comerciales claros (2026-12-06 UTC)
- `site/index.html`, `site/home.css`: Inicio, Ventas, Menú y diálogo nativo de avisos; `site/core/home-screen.js`: campana y accesos al diálogo, acceso a solicitudes; `site/app.js`: enableNotifications con sesión y prueba real; `site/commercial.js`: startReservation, filtro reserve de clientes editables, formulario prioritario. `site/core/navigation.js`: cierre al tocar fuera. Pruebas: `node --test tests/clear-menus.test.mjs tests/reservation-reminders.test.mjs` y `python tests/clear-menus-browser.py` con servidor site en 8872. Si el permiso está rechazado, revisar Ajustes; si iPhone, instalar desde Safari. [Guía](KELO-SMART-NOTIFICATIONS.md).

## KELO Interactive Learning Engine (2026-12-08)
- `packages/kelo-learn/src/`: `registry.js` (tipos), `schema.js` (lección JSON), `runner.js` (vidas/XP/dominio, puro), `exercises/*.js` (10 motores), `ui.js` + `learn.css` (reproductor móvil), copiado a `site/shared/kelo-learn/` por `scripts/sync-kelo-shared.mjs`.
- `site/academy/learn/`: `app.mjs` (lista y rutas `#id`), `progress.mjs` (campo `learn` del almacén invitado de Academy), `lessons/*.json`. Entrada: curso «Inglés para Ganar Más» en Explorar (`site/academy/ganar-mas-ui.mjs`; `learn-card.mjs` se retiró en t66u).
- Audio: `scripts/visual/collect-speech.mjs` recoge los `say` de las lecciones; clips en `packages/kelo-visual/src/speech/`. Pruebas: `tests/kelo-learn.test.mjs`, `tests/learn-browser.py`. [Guía](KELO-LEARN-ENGINE.md).
- Fase 4: `packages/kelo-learn/src/exercises/_sim.js` (núcleo de conversaciones con indicadores), `chat-sim.js`, `service-sim.js`, `negotiation-sim.js`, `call-sim.js` (Web Speech + respaldo escrito). Lecciones `hotel-llamada-whatsapp.json`, `ventas-cierre-whatsapp.json`. Pruebas `tests/kelo-learn-sims.test.mjs`.
- Fase 2: `site/academy/learn/editor/` (`editor.mjs` formularios recursivos + vista previa con `mountLesson`), `site/academy/learn/drafts.mjs` (borradores, import/export, `isAdminUser`, `loadUser`), `packages/kelo-learn/src/templates.js`. Pruebas `tests/kelo-learn-editor.test.mjs`, `tests/learn-editor-browser.py`.
- Fase 5 (motores): `packages/kelo-learn/src/exercises/{error-spot,explain,drag-drop,classify,hotspot,shadowing,minimal-pairs,speed-listening,mission}.js` (`ENGINES_2`), ritmo `pace: "rapid"` en `ui.js` (`RAPID_MS`), `playSpeech(…, {rate})` en kelo-visual, imagen `site/academy/learn/media/car-parts.webp`. Pruebas `tests/kelo-learn-engines.test.mjs`, `tests/learn-engines-browser.py`.
- KELO English jugable: `scripts/build-kelo-english-lessons.py` (mapa → `site/academy/learn/lessons/en-cap-NN.json`, `--check`). Pruebas `tests/kelo-english-lessons.test.mjs`, `tests/learn-english-chapters-browser.py`.
- Fase 6 lote 1: `exercises/{timed-answer,translate,build-dialogue,listen-answer,picture-word,sentence-transform}.js` (`ENGINES_3`). Prueba `tests/kelo-learn-speaking.test.mjs`; navegador en `tests/learn-english-chapters-browser.py` (capítulo 6).
- Unidad 1 (capítulos 1–10): lecciones `site/academy/learn/lessons/en-cap-01…10.json`; jefe y certificado (`boss` en el generador, `.kl-cert` en `ui.js`, `learn.certificates` en `progress.mjs`). Prueba `tests/kelo-english-lessons.test.mjs` y `tests/learn-english-chapters-browser.py` (1–10, captura del certificado).
- Lote visual: `exercises/{recall,spot-difference,label-diagram,slider,concept-map,chart-read,word-puzzle}.js` (`ENGINES_4`), `fmt` en `_shared.js`. Lección `lessons/en-repaso-u1-visual.json`, imagen `media/street-map.svg`. Pruebas `tests/kelo-learn-visual2.test.mjs` y `tests/learn-unit1-review-browser.py`.
- Lote de práctica y voz: `exercises/{process-cards,problem-solve,interview-sim,budget-sim,lab-sim,pronounce,voice-answer,intonation,free-chat}.js` (`ENGINES_5`) y `exercises/_stages.js` (decisiones de un toque). Lección `lessons/en-repaso-u1-habla.json`. Pruebas `tests/kelo-learn-practice.test.mjs` y `tests/learn-unit1-review-browser.py`.
- Dominio avanzado: `exercises/{fact-check,incomplete-case,defend,teach-bot,transfer,cumulative,adaptive-exam,mastery-mission,pro-sim}.js` (`ENGINES_6`). Examen `lessons/en-examen-u1.json`. Pruebas `tests/kelo-learn-mastery.test.mjs` y `tests/learn-unit1-review-browser.py` (3 lecciones, 25 motores).
- Puente Cinematic English: `exercises/cinematic-scene.js` (`ENGINES_7`), `scripts/build-kelo-cinematic-lessons.py` → `lessons/en-cine-ep01.json`; XP único en `site/academy/engine.mjs` (`learnXp`, `academyXp`, `learningStats`) y `site/academy/learn/app.mjs`. Pruebas `tests/kelo-learn-cinematic.test.mjs`, `tests/learn-cinematic-browser.py`.

## KELO English · mapa del curso 1–100 (2026-12-08)
- `content/kelo-english/curriculum.json` (datos, esquema `kelo-english/curriculum@1`) generado desde `content/kelo-english/chapters.txt` por `scripts/build-kelo-english-curriculum.py`. Prueba: `tests/kelo-english-curriculum.test.mjs`. Las lecciones jugables siguen en `site/academy/learn/lessons/` (kelo-learn). [Guía](../content/kelo-english/README.md).
- PR #658 · `ganar-mas-player.mjs` controla los planos y limpia los gestos al salir del diálogo. `site/academy/ganar-mas-ritmo.css` se carga tras los estilos de lección. `ganar-mas-ui.mjs` gestiona parejas y oído con frases personalizadas, prioridad al último error durante la sesión y audio del curso. Los menús comparten gmeTabbar y courseMenu. Las mezclas AAC y Vorbis en `site/academy/assets/sfx/` se cargan desde ganar-mas-audio.mjs con respaldo del paquete compartido. Los WebP de menú, retos y tienda viven en `site/academy/assets/ganar-mas-espacio/`. `ganar-mas-player.mjs` recupera el paso y la posición en el desglose, comprensión y examen. `tests/ganar-mas-ritmo.py` comprueba el recorrido móvil con Playwright.
- `site/academy/ganar-mas-model.mjs` + `ganar-mas-ui.mjs` + `ganar-mas.css` (t66u): curso único de inglés; progreso leído de `kelo-academy-guest-v1` sin migrar, portada y plan en `kelo-ganar-mas-v1`, `CHECKOUT_URL` vacío. Ver docs/KELO-INGLES-GANAR-MAS.md.

## KELO Academy · Navigation Wheel (2026-12-10)
- Barra inferior de Academy: `site/academy/navigation-wheel.mjs` (`mountNavigationWheel`) y `navigation-wheel.css`, montada sobre `#nav` desde `site/academy/app.mjs`. No es la barra de Business OS (`site/home.css`, `site/core/home-screen.js`).
- Secciones: Explorar, Cursos y Biblioteca en `site/academy/explore.mjs`; Mi aprendizaje en `app.mjs`; KeloLingo reutiliza `site/lingo`; TimeRush es iframe de `site/academy/time-rush/` sin editar ese juego.
- Blueprint: `blueprints/KELO-NAVIGATION-WHEEL.md`. Prueba: `tests/navigation-wheel.test.mjs`.

## KELO Global Rooms · Local Voice Engine (2026-12-10 UTC)
- Motor reutilizable: `site/shared/engines/local-voice/` (`contracts.mjs`, `pipeline.mjs`, `providers/`, `device/`, `storage/`, `transport/`, `workers/`, `models/manifest.json`): captura + VAD, Whisper local (Transformers.js, WebGPU→WASM), OPUS-MT ES↔EN, TTS del sistema, Device Intelligence ECO/BALANCED/PERFORMANCE/COMPANION, WebRTC (voz natural por pista de audio; intervenciones traducidas como texto por DataChannel, síntesis en el receptor).
- Página Academy: `site/academy/rooms/index.html` (laboratorio Fase 1 + sala Fase 2 con invitación por enlace, caducidad 15 min) y `site/academy/rooms/pilot-config.mjs` (Piloto 10: 5 parejas de 2).
- No sustituye: `site/interpreter/` (piloto con SpeechRecognition/Translator del navegador, [guía](KELO-LIVE-INTERPRETER.md)), `packages/kelo-voice/` (lectura en voz alta), `modules/kelo-ts/` (voz local CPU) ni KELO Meet (`meet.mjs`, `server.mjs`, `site/meet.html`; aporta patrón polling — aquí solo interfaz — e ICE en producción: STUN públicos + TURN Open Relay best-effort).
- Pruebas: `tests/local-voice.test.mjs`, `tests/local-voice-phase2.test.mjs` (13/13 lógica; sin prueba física). [Blueprint](blueprints/KELO-GLOBAL-ROOMS.md) · [Guía del motor](KELO-LOCAL-VOICE-ENGINE.md) · [Piloto 10](blueprints/KELO-GLOBAL-ROOMS-PILOT-10.md).
- Integración en KELO Meet (2026-12-10): la interfaz del intérprete vive dentro de la pantalla de videollamada (`public/meet-mesh.html` — la que abre el botón de videollamada de `site/app.js` — y las 1:1 `site/meet.html`/`public/meet.html`): botón central VOZ NATURAL/TRADUCIDA, modos de sala, Assisted English, subtítulos e insignias. Lógica pura compartida en `site/meet-interpreter.mjs` (+ copia idéntica en `public/meet-interpreter.mjs`); DataChannel `kelo-interventions` sobre las RTCPeerConnection existentes de Meet (la señalización de `meet.mjs` tiene lista blanca y no se tocó); motor local-voice con carga perezosa tras aviso de ~178 MB. Pruebas: `tests/meet-interpreter.test.mjs` (10/10) + Meet existentes PASS. Sin prueba física todavía.

## Doctrina de construcción · RETENCIÓN PRIMERO (2026-12-11 UTC)
- Regla del fundador para todo lo que el alumno toca: [docs/KELO-RETENCION-PRIMERO.md](KELO-RETENCION-PRIMERO.md) — mecánicas adictivas (TikTok, Candy Crush/Time Crush, Infinity Swipe Up, estrategia) para hacer adicta a la gente a estudiar para su propio bien; primero retener, después densidad académica dentro de los motores que retienen; protocolo de emoción fundador → hermana → producción directa o descarte; adictiva pero funcional, sin apuestas, sin pagar por ventaja, sin humillar ni retener con culpa/vergüenza. Enlazada también desde AGENTS.md.

## Time Rush PvP · Combat Interaction Engine (2026-12-10 UTC)
- Modalidad `combat` junto a battle/race: cada acierto es un golpe. Motor puro `src/pvp/combat-engine.mjs` (copia idéntica en `site/academy/time-rush/combat-engine.mjs` para el Combat Lab, paridad testeada), tablero cliente `site/academy/time-rush/combat.mjs` + `combat.css`, sala autoritativa en `src/pvp/engine.mjs`, rutas `GET /pvp-api/capabilities` y `POST /pvp-api/rooms/:id/combat-action` en `src/pvp/http.mjs`, bot en `src/pvp/bot.mjs`.
- Blueprint: `docs/blueprints/TIMERUSH-COMBAT-INTERACTION-ENGINE.md`. Combat Lab: `?combat-lab=1` (no enlazado). Pages puede publicar antes que Render: sin capacidad `combat`, el cliente cae al duelo clásico.

## Kelffren escena fondo fijo (2026-12-10 UTC)
- `site/assets/kelffren-escena/`: activos v1 idle/saluda/piensa/celebra (540×720 MP4), poster, `scene-player.mjs/css` y README. Doble buffer, regreso a idle, reduced-motion, pausa fuera de pantalla y preload lazy.
- Consumidores no-PvP: `site/lingo/companion.mjs`, `site/word-rush/index.html` (copia en línea por HTML autónomo) y `site/academy/time-rush/kelffren.mjs` (capa DOM; cerebro/líneas y catálogo alfa se conservan porque PvP importa `KF_BASE`).
- Login no consume esta carpeta; PvP/luchadores/backend no se modifican en esta extensión. Prueba: `tests/kelffren-escena.test.mjs`.

## Time Rush PvP · Combat Interaction Engine fase 2 (2026-12-10 UTC)
- Contenido: `scripts/build-combat-content.mjs` genera `combat-content.json` idéntico en `src/pvp/` y `site/academy/time-rush/` desde las 721 palabras (`site/kelo-audio/words-data.js`, audio 721/721), corpus de lecciones y capa curada editable `src/pvp/combat-curated.json`.
- Mecánicas: 9 del director (parejas estrella, objetivos, clasifica, ¿coinciden?, intruso, dominó, corrección, construcción, audio) + Choque de Poderes como bloque especial con frente compartido. Capabilities `combat: 2` con degradación a fase 1 si Render aún no desplegó.

## Time Rush PvP · Combat Engine V4.1 (2026-12-11 UTC)
- Rotación principal oficial (decisión del fundador): Infinite Pairs (6 parejas) → Combo Constructor (2 oraciones simultáneas, banco compartido) → Choque de Poderes (evento especial único) → Translation Strike (8 traducciones EN→ES con fonética/audio), ciclo hasta K.O. o 75 s. Las demás mecánicas de la fase 2 viven en el Combat Lab (`LAB_MECHANICS`), sin borrar código.
- Mismo motor puro duplicado src/site con paridad testeada; director sin amnesia (estado por mecánica conservado entre fases); daño proporcional V4 80/65/45/170 escalado a 1000 HP; error PvP = ventana de contraataque sin autodaño. Capabilities `combat: 3`; cliente degrada a rotación v1/v2 si Render aún no desplegó.
- Blueprint: `docs/blueprints/TIMERUSH-COMBAT-ENGINE-V4.md`. Balance reproducible: `scripts/simulate-combat-balance.mjs`. Contenido v3 (+ fonética) generado por `scripts/build-combat-content.mjs`.

## TimeRush RPG & KeloLingo · Fase 1 (2026-12-11 UTC)
- Blueprint maestro: `docs/blueprints/TIMERUSH-RPG-KELO-LINGO.md` (17 sistemas; fase 1 = núcleo jugable + Zona de Maestría, orden del fundador 2026-12-11 12:44/12:45 ET).
- Motor puro `src/rpg/engine.mjs` + números editables `src/rpg/config.mjs` (probabilidades, precios, techos) + rutas `src/rpg/http.mjs` (`/rpg-api/*`, token propio id.secreto con hash en servidor) montadas en `server.mjs` antes del guard /api. Persistencia best-effort en `kelo_rpg_profiles` (migración `supabase/migrations/20261211124500_rpg_profiles.sql`); sin tabla, `persistent:false` declarado y perfil en memoria.
- Palabras: `src/rpg/words.json` generado por `scripts/build-rpg-words.mjs` desde el mazo editable `site/kelo-audio/words-data.js` (721 NGSL-Spoken).
- Cliente: `site/rpg/` (personaje/aura/inventario/forja/tienda/Zona de Maestría), entrada desde Time Rush y KeloLingo; cofre en lección `site/lingo/rpg-chest.mjs` (gancho mínimo en `site/lingo/main.mjs` doNext/finishSession).
- Coliseo: modo `coliseo` en `src/pvp/engine.mjs` reutiliza Combat Engine V4.1 con `config.rpgMods` por rol (copia site idéntica, paridad testeada); ventaja total capada en `src/rpg/engine.mjs#coliseoMods` (+40% configurable). PvP normal sin mods = igualdad intacta.
- Pruebas: `tests/rpg.test.mjs` (forja, probabilidades, techo, score/aura, cofres, adaptativo/anti-farmeo, HTTP, sala Coliseo).

## TimeRush RPG & KeloLingo · Fase 2 (2026-12-11 UTC)
- Tablero de destino: `boardView/boardNodes/masteryAttributes` en `src/rpg/engine.mjs` (721 nodos por zona NYC/banda NGSL, atributos permanentes por desbloqueo escalados por dificultad, dentro del techo Coliseo +40%); rutas `/rpg-api/board`, `/rpg-api/board/nodes`; cliente `site/rpg/board.mjs` (nodo → Zona de Maestría).
- Jefes de capítulo + QTE: motor `src/rpg/boss.mjs` (jefe por unidad importando el currículo real `site/lingo/content.mjs`, ejercicios solo de la unidad, telegraph de ataque espontáneo sin contador visible, QTE esquivar/bloquear/contraatacar/resucitar/ejecutar, recompensas servidor); rutas `/rpg-api/boss*`, `/rpg-api/qte*`; cliente `site/rpg/boss-ui.mjs` + `fase2.css`, entrada desde KeloLingo y pestañas Tablero/Jefes en `site/rpg/`. Números en `config.board/boss/qte`.
- Pruebas: `tests/rpg-fase2.test.mjs` (tablero 721, atributos/techo, jefe solo-contenido-unidad, telegraph/esquiva, victoria/recompensas, QTE).

## TimeRush RPG & KeloLingo · Fase 3 (2026-12-11 UTC)
- Cooperativo: motor `src/rpg/coop.mjs` (salas 2v2/3v3 normal/Coliseo con código de invitación, objetivos, curación/protección/revivir por ejercicio, bots; mazmorras grupo de 3 con jefes de 3 fases y equipamiento exclusivo; QTE cooperativos rescate/interrupción), rutas `/rpg-api/coop*` en `src/rpg/http.mjs`, cliente `site/rpg/coop-ui.mjs` + `fase3.css`, pestaña Equipo, cache-bust `rpg3`. Especialización por equipamiento en `src/rpg/engine.mjs#specialization` (visible en perfil/sala). Números en `config.specialization/coop`.
- Ganchos Parte 2 Economy: `config.coop.dungeonEntryCost` (hoy 0) y `rewardsLedger` por perfil (`engine.recordReward`). Salas en memoria con polling/TTL; persistencia sigue `persistent:false` sin migración Supabase.
- Pruebas: `tests/rpg-fase3.test.mjs` (especialización, 2v2 igualdad, 3v3 Coliseo techo, mazmorra fases/QTE/recompensas/ledger, rescate, HTTP coop).
- Economía de palabras (Fase 4): motor `src/rpg/economy.mjs` (producción por aciertos validados con anti-farmeo, mercado con libro de órdenes respaldado y matching sin crear oro/palabras, árbol 9 niveles que consume unidades y exige dominio, contratos de abastecimiento, impuesto quemado, referencia anti-manipulación, `economyHealth`, ganchos Fase 5 clanes/realeza/guerras/Short), rutas `/rpg-api/market*`, `/rpg-api/tree/*`, `/rpg-api/economy/health` en `src/rpg/http.mjs`, cliente `site/rpg/market.mjs` + `fase4.css`, pestaña Mercado, cache-bust `rpg4`. Números en `config.economy`. Migración `supabase/migrations/20261211140000_rpg_economy.sql`; sin aplicarla, mercado en memoria declarado.
- Pruebas: `tests/rpg-fase4.test.mjs` (producción, conservación, respaldo, impuestos, árbol/dominio, anti-wash, referencia, contratos, salud, HTTP mercado).

## TimeRush RPG & KeloLingo · Fase 5A Sociedad (2026-12-11 UTC)
- Clanes/reliquias/realeza: motor `src/rpg/society.mjs` (clanes con chat/rangos/tesoro/historial, poder = maestría de miembros + 5 reliquias rubí/zafiro/esmeralda, expediciones de farmeo, desarrollo y edificios con mantenimiento en palabras vía ledger F4, realeza por temporadas oro/palabras con bonificación sobre referencia, 6 clasificaciones, ganchos 5B capital/honor/traiciones), rutas `/rpg-api/clan*|expedition*|royalty*|rankings` en `src/rpg/http.mjs`, cliente `site/rpg/society.mjs` + `fase5.css`, pestañas Clan/Corona/Tops, cache-bust `rpg5`. Números en `config.society/royalty`; multiplicador nobiliario dentro del techo Coliseo en `engine.coliseoMods`. Migración `supabase/migrations/20261211153000_rpg_society.sql`; sin aplicarla, sociedad en memoria declarada.
- Pruebas: `tests/rpg-fase5a.test.mjs` (poder maestría+reliquias, chat/rangos/expulsión/herencia, expediciones, reliquias 3 caminos, desarrollo/edificios/mantenimiento, realeza referencia/temporada, techo Coliseo, rankings, HTTP sociedad).

## TimeRush RPG & KeloLingo · Fase 5B KELO World (2026-12-11 UTC)
- Motor `src/rpg/world.mjs`: mapa compartido 8×6 (territorios con dueño/vida/producción offline/capital protegida), guerra semanal asincrónica todos contra todos (daño por clan, batallas de inglés dañar/defender), diplomacia (tratados/traiciones públicas/rendición/vasallaje/rebelión), saqueo 10% un recurso con límite semanal, honor/bandera blanca, KELO CHRONICLES por plantillas, preparativos de guerra. Rutas `/rpg-api/world*` en `src/rpg/http.mjs`, cliente `site/rpg/world.mjs` + `fase6.css`, pestaña Mundo, cache-bust `rpg6`. Números en `config.world`. Migración `supabase/migrations/20261211170000_rpg_world.sql`; sin aplicarla, mundo en memoria declarado. Cierra el blueprint Partes 1+2+3 (inventario final en el blueprint).

## 2026-12-12 UTC · Codex · Estabilización parcial

[Registro, símbolos y próximos pasos](PRODUCCION.md) · 7ffffe0c, f9753e52, ce08e2c5. Academy, Library, Equipo y actualizaciones. Suite 810/818. Sin migración. BLOCKED hasta cerrar fallos, roles y entrega.

2026-12-12 UTC · Codex · [Seguimiento de producción](PRODUCCION.md) · 70d78e41 corrige Menú en navigation.js y 02715b95 el regreso temprano de Time Rush. Sin cambios comerciales. Chromium aislado pasa, suite 810/818. Pendientes sesión real de ensayo y dispositivo físico.

2026-12-12 UTC · Codex · [Rueda de Business](PRODUCCION.md) · 23b27de4. bos-dock.mjs reutiliza el giro para vendedores y administradores. Valor indirecto medible por toques hasta Ventas, sin precio ni servicio adicional. Chromium aislado pasó en tres anchos. Pendiente Safari con cuenta de ensayo.

- **Menú compartido (KeloMicro.menu)** — site/kelo-micro.js|css: menú contextual + desplegable accesible (data-kelo-dropdown); usado por Reservar/Vender/Contabilidad en site/index.html. Métricas de correo desplegables: site/dashboard/dashboard.js (montarDesplegableCorreos). Pruebas: tests/kelo-menu-dropdown.test.mjs.

### KeloLingo · regreso diario · PR #469
`site/lingo/main.mjs` enlaza la primera respuesta, el calendario #reto y la alternativa de lectura con `engine.mjs` (refreshDay, checkpoint, resumeLesson, collectRewards). Vistas en render.mjs y juice.css. Guía y pruebas en [README](../site/lingo/README.md).

### Una fiesta en el Bronx · PR #469
La aventura de `site/lingo/city.mjs` gestiona seis bifurcaciones y el final. `render.mjs` muestra pasaporte y escenas, y `main.mjs` conserva los avances. Ver [guía](../site/lingo/README.md) y las pruebas kelolingo-city, kelolingo-adventure y kelolingo-course.

### KeloLingo · PR #647 · audio
`site/lingo/sounds.mjs` carga el pack original y reproduce efectos desde archivos. `main.mjs` coordina aciertos, voz y premios. `fx.mjs` y `rpg-chest.mjs` gestionan los dos tipos de cofre. La voz educativa sigue en `audio.mjs`. Verificación de reproducción con `tests/kelolingo-audio.py`.

### KeloLingo · voz móvil · PR #649
`site/lingo/audio.mjs` resuelve las rutas de `voice-index.mjs` sin esperas de red durante el gesto. Reutiliza un reproductor HTML y permite reintentar. `main.mjs` controla la sesión multimedia y los controles visibles. `tests/kelolingo-voice.test.mjs` comprueba cobertura y `tests/kelolingo-voice.py` verifica la reproducción.

### 2026-12-16 · PR #653 · Inglés para la vida real
La ruta /academy/?view=ganar-mas carga bajo demanda ganar-mas-ui y ganar-mas-player. Ambos y ganar-mas-voz usan ganar-mas-audio.mjs para arbitrar turnos de voz, pausar al grabar y utilizar el pack de efectos KELO. El índice ganar-mas-clips.mjs referencia MP3 compartidos o assets/voz-30. La carpeta incluye notas de procedencia. El sitio de KeloLingo conserva su propia reproducción.

- Academy #687 · `site/academy/ganar-mas-turnos.mjs` genera los pares de opciones a partir de los bloques, ejemplos y voz. `ganar-mas-player.mjs` gestiona cada ronda. `ganar-mas-audio.mjs` gestiona el sonido de los botones y las grabaciones Madera compartidas.

### 2026-12-22 · Pares y Tutor
Academy → Juegos → Pares y Tutor (`/academy/pares/`). Tutor guiado de cinco temas con voz del navegador, pares, desafío por turnos en un dispositivo, divisiones, historial y gemas locales (`kelo.pares.v3`). No hay cargos ni sincronización de XP con la cuenta. Prueba móvil desde Juegos y persistencia tras recarga.

## Academy · Práctica diaria · 2026-12-23 · fdf10bec

En /academy/?view=practica, app.mjs abre practica.mjs. practica-model.mjs filtra words-data.js por frase, traducción, palabra y audio. Cada rango NGSL genera cuatro tareas con ID rango-modo. El catálogo actual da 693 × 4. Si se amplía, revisar el total de la entrada y las pruebas. La clave local kelo.academy.practica.v1 guarda cola, aciertos, revisión y meta diaria. No sincroniza dispositivos. El indicador data-studying integra el reloj existente durante las preguntas. El acierto se notifica al árbol. progreso-ruta.mjs lee el plan existente de 30 días sin migrar lecturas antiguas. Pares enlaza a Academy.

KeloLingo usa voice-index.mjs y assets/voz para 34 unidades. Consultar NOTICE.md para voces y efectos Madera. liga.css se pide al abrir la clasificación. Verificar con node --test tests/academy-practica.test.mjs tests/kelolingo*.test.mjs y python tests/academy-practica.py sirviendo site en 127.0.0.1:8872. WEBKIT=1 cambia de motor. No requiere pagos.

## 2026-12-23 UTC · Codex · Ruta · bbc2329f

En codex/academy-ruta-f71 se corrigió una referencia sin definir al abrir Ruta. app.mjs entrega storage a coursesScreen en explore.mjs. tests/academy-practica.py PASS en Chromium y WebKit con día 1 completado en Inicio, Ruta y Mis cursos y audio de cinco frases. Sin migración. Verificar Pages tras integrar. Continúa el bloqueo histórico del registro de diciembre.

## 2026-12-23 UTC · Codex · Enlace de práctica · 9175fe12

Rama codex/academy-avatar-f71. El acceso directo conserva la cabecera HTML sin actualizar el avatar. Fijar 38 px en site/academy/index.html evita que la foto de 208 px tape el reloj. tests/academy-practica.py PASS en Chromium y WebKit, incluye acceso directo y progreso. Verificar Pages. Persiste incidencia histórica del registro.
