# KELO Dashboard real (Inicio)

Porte fiel del prototipo aprobado 8,8/10 (608×1280) dentro de `#homeView`,
conectado a datos reales. Orden del fundador 2026-12-12: «Así me sirve,
conéctala con datos reales».

## Guía de 60 segundos

- **Entrada**: `site/index.html` carga `dashboard.css` y `dashboard.js`
  (módulo). El markup `.kdash` vive dentro de `#homeView`; `enter()` en
  `site/app.js` ya aterriza en `home`, sin ruta nueva ni tocar login.
- **Datos** (`dashboard.js` → `loadReal`, polling 30 s con home visible):
  intenta RPC `kelo_dashboard()`; si no está aplicada en Supabase, cae a
  RPCs existentes `kelo_home`, `kelo_crm_agenda`, `kelo_crm_queue`,
  `kelo_connect('home')`, `GET /auth/v1/user` y oficina Render
  `/api/workspaces` con `Authorization: Bearer` (token espejado por app.js
  en `sessionStorage['kelo.office.access']`). Sin claves nuevas; RLS intacta.
- **Etiquetas honestas**: no hay tabla de ventas/cobros, así que la cifra
  es «Reservado hoy» (solo con `kelo_dashboard()` aplicada; sin ella, `—`)
  y el badge dice «Reserva registrada +$X». Mensajes = conversaciones
  «sin responder» (no hay flag leído). Cobrar e Inventario = aviso «pronto».
  «En conversación» solo se pinta en demo: no hay señal real sin unirse al
  WebSocket de la oficina. Avatares = iniciales/foto real de equipo, sin
  afirmar que están dentro de la oficina.
- **Destinos**: Ventas/Vender→CRM, Agenda→CRM filtro agenda, KELO AI→
  `#openKeloAI`, Academy/Mi teléfono→KeloPhone, Inversiones→`./investments/`,
  Biblioteca→`./kelobiblioteca/` (libros KELO; la de Academy vive dentro de
  Academy), Reservar→`#homeReserve` (flujo real), Entrar→
  `./oficina/?online=1&room=kelo&play=1`, campana→`#notificationPanel`
  (punto solo si `requests>0`), KD→menú de cuenta real, Menú→`#workspaceMenu`,
  WhatsApp→inbox (vendedor: aviso honesto, inbox es solo admin),
  equipo/Ver todos→Connect.
- **Animación**: producción sin loop; eventos entre polls (sube N en línea
  → avatar + caminata; sube lo reservado → badge + conteo) con las
  duraciones del prototipo y `prefers-reduced-motion`. `?demo=1` (marcado
  DEMO, sin sesión ni datos) reproduce el loop de 14 s intacto; `?demo=1&t=6`
  congela un fotograma para QA.
- **Cabecera/dock**: con Inicio visible se ocultan cabecera global y
  bos-dock/rueda (el dashboard trae los suyos); menú y cuenta siguen como
  overlay reales. Otras vistas no cambian.
- **Compatibilidad**: se preservan ids/handlers (`homeHello`, `homeReserve`,
  `homeAlerts`, `officeOnlineCount`, `homeTools`, `homeEdit`, `openKeloAI`,
  `homeNote`, `homeToolEmpty`, `communityBody`, `homeToolSearch`,
  `homeComputerPower`); buscador y panel comunidad quedan en
  `.kdash-legacy` ocultos porque el diseño aprobado no los muestra.

## Assets

Solo los 30 usados del prototipo, optimizados a WebP (~190 KB total) en
`assets/` con sus nombres versionados. SVG de línea: Lucide (ISC);
WhatsApp: Simple Icons (CC0). Fotos `avatar-v5-*` y `rose-retrato-v7` son
placeholder **solo de demo**; en real manda foto Connect o iniciales.

## Migración opcional

`supabase/migrations/20261212090000_kelo_dashboard.sql` crea
`kelo_dashboard()` (reservado hoy + serie 7 días + reservas hoy + nombre).
No hay workflow que aplique migraciones: hay que aplicarla en Supabase
para que la cifra deje de ser `—`. El adaptador funciona sin ella.

## Pruebas

`node --test tests/dashboard-real.test.mjs` (funciones puras del adaptador
+ anclas de markup). QA visual: `?demo=1&t=0/6/11.9` a 608×1280 y 390×844.
