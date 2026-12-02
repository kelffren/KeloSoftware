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
2026-11-28 | ChatGPT | M07 | memoria y coordinación | docs/PROJECT_MEMORY.md | creación documental, sin prueba funcional | completar flujo vendedor.

2026-11-28 | ChatGPT | M08/R11 | registrar oficina virtual para cohesión del equipo | docs/ROADMAP.md | documentación; NO PROBADO | implementar presencia tras validar identidad.

2026-11-28 | ChatGPT | M09/R12 | registrar reputación y vitrina de seis logros | docs/ROADMAP.md | documentación; NO PROBADO | conservar prioridad R02; implementar R12 tras datos comerciales verificables.

2026-11-29 UTC | Codex | CRM y vendedores | migraciones commercial_crm y commercial_agenda en Supabase, Edge kelo-crm-send v1 y vista CRM en Pages. Se reutiliza la oportunidad de WhatsApp. tests/commercial-crm.sql PASS con rollback (admin + dos vendedores, roles, agenda, no duplicación de reserva); prueba móvil de interfaz con API de prueba PASS para ambos roles; POST sin sesión 401. Entrega WhatsApp desde este flujo NO PROBADA. Umbral inicial 60 minutos.

2026-11-29 UTC | ChatGPT | A00 modular foundation | extracción HTTP/identificadores y Analytics, contratos de frontera y registro de propietarios, smoke test añadido | 50fa700, 5c3ed68, 100d09c, ca6d2da, d3ab3df, c3d4334, a3e844d | NO PROBADO en navegador/CI | ejecutar pruebas y revisión PR antes de integrar; producción intacta.

2026-11-29 UTC | ChatGPT | A00 QA | smoke Analytics, runner Node 22 y workflow modular-checks con permisos de lectura | d08399d, 96e4bf0, a78bc9a | ejecución CI pendiente | verificar PR 4 y conflictos antes de merge.

2026-11-29 UTC | ChatGPT | A00 merge / A01 storage | PR4 merged 03160c3 after Modular checks and Inbox CI PASS; extracted session storage and trusted role predicate | 3484e3b, b49fae4 | A01 CI pendiente | isolate renewal state next.

2026-11-29 UTC | ChatGPT | A01 renewal | PR5 merged 67f3eed after both CI PASS; renewal isolated by epoch, concurrent refresh deduplicated | 5fe24a3, 84b2cfd | new CI pendiente | verify before merge.

2026-11-29 UTC | ChatGPT | A01 navigation | PR6 merged 7445a24 after both CI PASS; extracted navigation and UI role guard (not backend authorization) | f97459e, 28ca305 | new CI pendiente | verify before merge; auth state still in app.js.

2026-11-29 UTC | ChatGPT | A01 auth state | PR7 merged 8cf1b49 after both CI PASS; private session state, token, role and epoch extracted | 23b2fd4, d159683 | CI pendiente | verify before merge; browser pilot pending.

2026-11-29 UTC | ChatGPT | A00 boundaries | PR8 merged 91ee71d after both CI PASS; static dependency check and agent task template added | adc2938, d440da9, a02c0e0 | CI pendiente | verify before merge; path ownership and mandatory checks not enforced yet.

2026-11-29 UTC | ChatGPT | A02 directory foundation | PR9 merged 1ba3836 after both CI PASS; directory adapter strips private fields and invalidates stale loads | 72f8f22, 587994a, bb6a88f, 9f415e5 | CI pendiente; no backend/UI integration | tenant-scoped directory RPC and authorization next. File ownership enforcement remains pending.

2026-11-30 UTC | Grok | Turbo integrate | Une `5264783` con el arreglo de caché de `278d60e`. Cuarentena de arranque, desalojo, delta de WhatsApp en Connect Preview, anotación de envíos inciertos sin reintento, diagnóstico de admin. | este commit | Node turbo/modular PASS; navegador y Pages de este commit NO PROBADO | esperar el workflow Deploy y abrir la app publicada.

2026-11-30 UTC | Codex | Turbo workspace | CRM virtualizado, Connect sin recarga, DDD y reclamaciones offline por usuario. Rama turbo/workspace-performance, migración turbo_crm_receipts aplicada. Prueba SQL transaccional PASS, Chromium CI 14 filas visibles de 1.000 y replay único, Node y Guardian aprobados. Validar Safari y uso con sesión real.

2026-11-30 UTC | Grok | Meet float drag | El arrastre se cancelaba si el dedo se movía antes de 180 ms y Safari soltaba la captura. Ahora el movimiento inicia el arrastre, el toque se escucha en la capa superior y el iframe minimizado no recibe el dedo. | este commit | tests/meet-float.mjs y Chromium PASS; iPhone físico NO PROBADO | volver a abrir la app y arrastrar la ventana minimizada.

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

## Compactación
Mantener esta memoria por debajo de 150 líneas, máximo 15 entradas recientes. Al superar límites, mover entradas antiguas a docs/history/YYYY-MM.md (sin perder evidencia); conservar aquí decisiones vigentes, estado y próximo paso. Git conserva versiones. No borrar fallos sin dejar referencia. Actualizar ROADMAP.md solo si cambia estado, prioridad o dependencia. No duplicar especificaciones ni código.
