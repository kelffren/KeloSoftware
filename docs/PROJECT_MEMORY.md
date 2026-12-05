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
Intervenciones de diciembre: [historial preservado](history/2026-12.md).
Intervenciones de noviembre: [historial preservado](history/2026-11.md).

## Perfiles numerados de WhatsApp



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

- 2026-12-04 UTC | ChatGPT | KELO Remote pairing UI | formulario admin con código temporal, separado de demo, endpoint autenticado y pausa de refresco mientras se introduce código; no habilita pantalla | 3940403, 3fd519b | CI solicitado, Windows/Render NO PROBADOS | integrar rama con motor y validar en PC real; falta captura y señalización productiva.

2026-12-04 UTC | Codex | KELO P2P Engine / Transfer | Rama independiente feat/kelo-p2p-transfer sobre PR #51; broker/ICE reutilizados, API propietaria Supabase, DataChannels por bloques a OPFS, identidad ECDSA persistente local, confianza explícita, controles de transferencia, diagnóstico y CI; corregidas carreras de canje/capacidad/logout. | Este commit, sin migración ni gasto nuevo | PASS 14 tests P2P, 1 HTTP, 3 pairing, 7 Remote; Edge loopback real 1 MiB SHA-256 y 100 MiB byte a byte, sin relay; iPhone/5G y Render productivo NO PROBADOS. | Publicar PR y completar matriz física; no declarar fase aceptada.

2026-12-05 UTC | Codex | Continuación P2P | Revisión de cancelación/identidad, bloques adaptativos hasta 48 KiB según SCTP, test modular compatible con Windows y prueba LAN sin señalización externa; conservación de evidencia de fallo. | Este commit en feat/kelo-p2p-transfer | PASS pruebas focalizadas; primera prueba 1 GiB FAIL timeout 900 s, repetición con telemetría en curso; Windows–iPhone no ejecutado. | Publicar código/PR y registrar resultado final sin atribuir loopback a redes físicas.
