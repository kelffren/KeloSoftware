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
2026-12-01 UTC · Codex · Migración 20261201030000: numeración transaccional por cuenta sobre la ficha CRM, aplicada en Supabase. Prueba SQL con rollback: dos mensajes del mismo remitente conservan su ficha, un segundo remitente obtiene otra y el RPC de teléfonos requiere administrador. Alias en cola y agenda. Cambio de bandeja probado sintácticamente y con los ocho controles modulares; pendiente prueba visual tras publicación.

2026-12-01 UTC · Codex · Solicitudes de chat en Administración, vista previa, bandeja asignada y edición del nombre. Migración 20261201040000. SQL con rollback pasó con dos vendedores y un administrador, incluida denegación previa a asignación. Flujo DOM simulado y controles modulares PASS. Pendiente validación con dispositivos y mensaje real autorizado.

2026-12-01 UTC · Codex · Acceso móvil a Solicitudes de chat en la app y en Connect. Se corrige el montaje del CRM en Connect y se incorpora rechazo individual con bloqueo de la oportunidad, auditoría y comprobación de rol. Migración 20261201080000 aplicada. Prueba SQL con rollback PASS, ocho controles modulares PASS. Prueba de interfaz móvil añadida para ambas rutas.

2026-12-01 UTC · Codex · Inicio usa kelo_home con directorio de miembros activos, eventos visibles y acción por rol. Práctica temporal sin llamadas al backend; se descarta al salir. Migración 20261201100000 y prueba SQL transaccional de acceso; se añade recorrido móvil de práctica y regreso a Inicio. Pendiente validación en dispositivo físico.

2026-12-01 UTC · Codex · Decisión del propietario: mantener demo y operación real como modos permanentes. Flujo, criterios y ejemplos registrados en ROADMAP.md; referencia añadida a AGENTS.md. Cambio documental. Próxima función: indicar evidencia y dependencia por modo.

2026-12-01 UTC · Codex · Bandeja de práctica con 100 chats sintéticos, solicitud, asignación, respuesta y orden manual de aprobados por puntero o teclado. Estado local a la sesión demo. Se añade prueba móvil/táctil y de ratón. Operación real sin cambios.

2026-12-01 UTC · Codex · Pendientes por vendedor, avisos personales y decisiones diferenciadas en demo. Estado efímero y sin envíos. Prueba móvil añadida de los tres motivos, lectura del aviso y destinatario de la asignación. Pendiente integración real.

2026-12-01 UTC · Grok · Oficina virtual offline. Código original OpenOfficeForAll 23d6b899 en modules/virtual-office. Botones Oficina virtual y Jugar ahora — Offline en la portada, sin sesión. Estado local, mapa y colisiones originales, controles táctiles. Pages construye site/oficina. Auth comercial sin cambios.

2026-12-01 UTC · Grok · Televisión en la oficina. Tocar un televisor de pared (489f12f9 y f0674088) abre los canales dentro de la oficina. La señal va directa del emisor al navegador. Prueba local: 24 Horas, videoWidth 640, currentTime avanzó, sin error de consola. Pages reconstruye site/oficina al publicar main.

2026-12-01 UTC · Grok · KELO Entertainment en el televisor. Estantes de televisión pública, películas de dominio público de Internet Archive (hasta 1930) y radio https de Radio Browser. YouTube solo con enlace oficial. Spotify, Twitch, Vimeo, Dailymotion, SoundCloud y Mixcloud no se conectan: piden clave. Prueba: 24 Horas 640px, The Lost World MP4 de archive.org, MANGORADIO https readyState 4. Sin proxy.

2026-12-01 UTC · Grok · KELO Entertainment a pantalla completa en el teléfono, con la lógica de Netflix (cartel, filas, pestañas, ficha, pausa y ±10 s en película) y marca KELO. El título del vídeo coincide con la señal. El menú de la oficina queda detrás. Prueba en 393×852: 24 Horas en el reproductor, The Lost World desde archive.org, tarjetas de directo 168×94.

2026-12-01 UTC · Grok · Televisor: botón Completa (vídeo a toda la pantalla, Ventana para salir), Mini (ventana pequeña sobre la oficina) y Cristal (fondo translúcido). Mini arranca abajo a la izquierda y se puede arrastrar.

2026-12-02 UTC · Codex · Registro de vendedores en /registro/, revisión en Admin Center, aislamiento RLS con rol candidato y autorización de oficina online. Migración seller_registration aplicada. Pruebas SQL transaccionales y móvil local ejecutadas. Pendiente correo de confirmación en producción.

2026-12-03 UTC | Codex | Control de computadora, interfaz solicitada | Tarjeta compartida en Inicio y parte superior de Admin Center; visible a admin, demo aislada, confirmación de apagado, sin secretos ni llamadas de energía. | Rama codex/admin-computer-power, este commit; sin migración | PASS sintaxis, siete controles modulares y navegador Edge a 390/1280 px (admin/vendedor, logout, demo, cancelar/confirmar); integración física NO PROBADA; CI detectó dos fallos de recarga offline: la espera asíncrona del test podía continuar antes de completar caché. Se corrige con evaluate y sondeo acotado; reproducción local pasa al esperar el resultado real | Conectar servicio autenticado en PC y emisor de activación en la LAN; suspensión primero.

2026-12-03 UTC | Codex | Conectar computadora | Relay /computer-api valida propietario y rol contra Supabase; agente saliente Windows con secreto DPAPI, sin puertos entrantes, órdenes efímeras y entrega como máximo una vez. UI muestra conexión y permite confirmar apagado; wake deshabilitado hasta identificar router/emisor LAN. | Rama codex/connect-computer, este commit; dos variables nuevas en Render (hash e ID, sin claves en Git) | PASS relay (denegación, propietario, confirmación, expiración, deduplicación), sintaxis PowerShell y navegador a 390/1280 px con servidor simulado; npm test global FAIL por dependencias de módulos virtual-office no instaladas; pruebas focalizadas PASS. Apagado físico NO EJECUTADO para preservar sesión. | Verificar despliegue y heartbeat, identificar router.

## Compactación
Mantener esta memoria por debajo de 150 líneas, máximo 15 entradas recientes. Al superar límites, mover entradas antiguas a docs/history/YYYY-MM.md (sin perder evidencia); conservar aquí decisiones vigentes, estado y próximo paso. Git conserva versiones. No borrar fallos sin dejar referencia. Actualizar ROADMAP.md solo si cambia estado, prioridad o dependencia. No duplicar especificaciones ni código.

2026-12-03 UTC | ChatGPT | Oficina offline | Guardado pendiente se vacía al cerrar, manteniendo debounce de 120 ms durante movimiento | 142913490d0a3b3523cc641148280853ef76baac | Prueba de regresión añadida; CI pendiente | Validar CI y publicación; no cambia integración real.

2026-12-04 UTC | ChatGPT | KELO Transfer | Pin upstream Croc MIT as source submodule | feat/kelo-transfer-croc, this commit | Upstream SHA and license verified; checkout/build not tested (local DNS unavailable) | Download submodule on network-enabled runner and integrate.

2026-12-04 UTC | GitHub Actions | KELO Transfer | Vendored pinned Croc tracked source and verified MIT license | This commit | Source download PASS; build and integration NOT TESTED | Integrate and test.

2026-12-04 UTC | ChatGPT | KELO Transfer pilot | Button on admin computer card and Remote, transfer center with official Croc browser send/receive, interactive Windows launcher and build CI | This commit | UI and CLI build NOT TESTED yet | Check CI/Pages; real iPhone-Windows test, own gateway and agent automation pending.

2026-12-04 UTC | ChatGPT | KELO Remote: integración Render | Redespliegue del servicio gratuito kelo-software-inbox para incorporar mountRemoteDesk y rutas /remote-api/*, sin cambiar credenciales ni plan | 720dd59cf07cdb99d9b2c41f960d557b5067b86d; Render dep-dc93j449v7es7394fqq0 | Inbox CI PASS; Render build PASS, npm start PASS, LIVE 03:55:25 UTC; prueba HTTP directa no disponible por DNS del entorno, sesión física NO PROBADA | Probar apertura autenticada desde iPhone, captura consentida en Windows y agente PIN por separado.

2026-12-04 UTC | ChatGPT | KELO AI one-button browser pilot | Home link and browser WASM inference for SmolLM2 135M Instruct with no PC installation or API key; independent of Gateway PR #52 | this commit | Entry/syntax checks added; real browser inference and Pages deployment NOT VERIFIED | Validate on physical iPhone and desktop; integrate owner remote gateway separately.

2026-12-04 UTC | ChatGPT | KELO Remote P2P | Owner confirmed JPEG screen sharing works; vendored upstream simple-peer v9.11.1 MIT, direct video via existing authenticated SDP signaling, JPEG pauses after playback ACK and resumes on disconnect | this commit | Regression tests added; CI/deploy and real P2P NOT VERIFIED at commit time | Validate Render/Pages and iPhone-Windows, same Wi-Fi and cellular. No paid TURN.

2026-12-04 UTC | ChatGPT | KELO Remote Windows download | Replace PS1 download with portable WinForms EXE; compile on Windows CI and publish through Pages; explicit local consent, PIN, loopback and no elevation; legacy script retained | branch fix/kelo-remote-windows-download | Windows CI and physical test NOT VERIFIED | Verify executable build, Pages deploy and phone mouse control. No new paid services.

2026-12-04 UTC | Grok | KELO Remote control desde el teléfono | El navegador marcaba el agente como red local, pero 127.0.0.1 es loopback: Chrome descartaba el ratón en silencio. Ahora la página usa loopback, muestra el fallo y el agente también recoge los toques por internet con el PIN. | esta rama | node --test tests/remote-p2p.test.mjs PASS; prueba física iPhone-Windows NO PROBADA | Publicar Pages y Render. En la PC: agente, Autorizar, PIN, compartir toda la pantalla y permitir red local.

2026-12-04 UTC | ChatGPT | Universal Bridge | Add typed opt-in hardware diagnostics to authenticated computer relay; expiry, revocation, admin card and existing feature shortcuts; regression tests | feat/kelo-universal-bridge | CI and physical Windows test pending | Deploy after tests, enable diagnostics on owner PC. No additional paid service.

2026-12-04 UTC | ChatGPT | Native Desktop Agent | Reconcile PR #56 with integrated Universal Bridge, add distinct native launch and official Windows setup/enrollment guidance; pin upstream 1.3.2 | feat/kelo-native-desktop-integrated | Tests defined; CI and physical connection pending | provision private server and enroll Windows agent, verify consent/revocation; no paid service.

2026-12-04 UTC | ChatGPT | Native Desktop setup | PR #58 merged after Inbox CI/Modular PASS; local Windows starter with explicit approval and loopback-only persisted server, Pages ZIP and validation | feat/kelo-native-local-setup | Tests added; Windows startup and physical enrollment NOT VERIFIED | Verify CI, launch on PC and configure trusted private routing. No paid service.

2026-12-04 UTC | ChatGPT | Native server download | Add previously provided single-file Windows local server setup to Pages and visible admin download link; retain ZIP fallback | feat/kelo-server-direct-download | CI and Windows execution pending | Verify publication and physical installation. No public listener or paid resources.

2026-12-04 UTC | ChatGPT | KELO AI Windows download | Published installer source on feature branch (41f6eaa) and added prominent Home download link; no automatic execution or remote access | feat/kelo-ai-windows-download | structural checks to follow; Windows execution NO PROBADO | integrate via PR and verify Pages; owner runs installer on Windows.
