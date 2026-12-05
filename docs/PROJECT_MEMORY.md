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

Historial reciente anterior: [diciembre preservado](history/2026-12.md).

2026-12-04 UTC | Codex | Actualizar descarga de agente nativo solicitada por propietario | Paquete sin datos personales, deteccion de agente/certificado/grupo local, reparacion IPv4 con respaldo y consentimiento intacto; ambos enlaces ZIP generados por Pages; boton existente actualizado | Este commit / rama fix/native-agent-download | PASS pruebas Node y Windows PowerShell; version publica comprueba conexion real del servicio. Instalacion limpia y despliegue pendientes al crear commit | Verificar CI y descarga publicada; rutas privadas entre dispositivos pendientes.

2026-12-05 UTC | ChatGPT | KELO Sales Coach | Piloto CRM, ocho adaptadores, local worker, Horde anónimo solo ejemplos ficticios, cuotas y fallback etiquetado | este commit | Tests mock incorporados; CI/Pages/Render y proveedores reales pendientes al crear commit | Verificar publicación y credenciales free-only. [Runtime](KELO-AI-SALES-COACH-RUNTIME.md).

2026-12-05 UTC | ChatGPT | API Center / Baúl | Admin UI, AES-GCM storage, owner isolation, hot-loading AI provider config, reveal/edit/remove | this commit; migration kelo_api_vault applied | DB RLS true, anon/authenticated SELECT false, service_role access true; CI and physical credential flow pending | Verify Pages/Render and first free-provider test. No new spend.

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
