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
