# KELO SOFTWARE — Análisis técnico completo y traspaso entre modelos

Snapshot verificado: **main `9deac4162caf40aebfcb7f441c4f90389f356655`** · 2026-12-05 14:38:50 +0100
Autor del análisis: agente OpenCode · Fecha UTC: 2026-12-05
Estado: **documento de análisis, no certificación de producción**.

> Este documento explica *qué es* KELO, *cómo está construido*, *qué funciona de verdad* y *cómo debe trabajar el siguiente modelo*. No sustituye a `AGENTS.md`, la [Constitución](KELO-CONSTITUTION.md), el [mapa maestro](KELO-MASTER-ENGINEERING-MAP.md), la [memoria](PROJECT_MEMORY.md) ni el [roadmap](ROADMAP.md): los complementa con una lectura del código en este SHA.

---

## 0. Lectura mínima para el próximo modelo (5 minutos)

1. **Qué es**: KELO es un "sistema operativo empresarial" para el fundador (`kelffren`) y su equipo de ventas. Núcleo actual: CRM de WhatsApp multiusuario + agenda + equipo + analítica + una capa de IA propia + una oficina virtual 2D + utilidades de escritorio remoto. El objetivo de negocio es reducir el esfuerzo humano de vender y operar.
2. **Dónde vive**:
   - Frontend comercial: `site/` (JS vanilla con módulos ES, PWA) → **GitHub Pages**.
   - Backend/API: `server.mjs` (Express, en una sola línea) → **Render**.
   - Datos/Auth/RLS: **Supabase** (Postgres + Auth + RPC + una Edge Function).
   - IA y herramientas: `src/ai-gateway/`.
   - Oficina virtual: `modules/virtual-office/` (React 19 + Vite + servidor WebSocket propio).
   - Motor de capacidades: `packages/kelo-core/` ("Evergreen").
3. **Qué NO hacer**: no gastar dinero, no activar cobros, no publicar secretos, no duplicar CRM/usuarios/permisos, no confundir demo con real, no tocar `site/oficina/` (es build generado), no afirmar que algo funciona sin prueba.
4. **Antes de editar**: `git rev-parse HEAD`, leer el archivo real, revisar ramas/PR, trabajar en rama + PR.
5. **Después de editar**: actualizar mapa/memoria/roadmap según `AGENTS.md` y registrar evidencia.
6. **Comandos de verificación** (ver §8): pruebas raíz, `packages/kelo-core`, `modules/virtual-office`.

---

## 1. Snapshot verificado (evidencia)

| Dato | Valor |
|---|---|
| Rama / SHA | `main` · `9deac4162caf40aebfcb7f441c4f90389f356655` |
| Fecha del commit | 2026-12-05 14:38:50 +0100 |
| Archivos rastreados | **8.245** |
| `site/` | 363 archivos |
| `modules/` | 1.424 archivos |
| `Tecnologías para Despiezar/` | **6.239 archivos (≈76 % del repo; código vendored, no runtime)** |
| `docs/` | 45 documentos |
| `tests/` | 45 archivos |
| `src/` | 29 archivos |
| Node local usado | v24.20.0 (el repo exige `>=22.13`) |
| Root `npm test` (solo `tests/*.test.mjs`) | **70 tests: 68 PASS, 2 SKIP, 0 FAIL** |
| `packages/kelo-core` | **26/26 PASS** |
| `modules/virtual-office` | **152/152 PASS** |
| Build oficina (`tsc --noEmit && vite build`) | ver §8 (ejecutado en esta sesión) |
| `.env` local | ausente (correcto; no se versiona) |

Notas de entorno:
- `npm` en PowerShell falla por política de ejecución; usar **`npm.cmd`** o `Set-ExecutionPolicy` a nivel de proceso.
- `core.autocrlf=true` en Windows hace que 10 PDFs de `Tecnologías para Despiezar/embedpdf/.../fixtures` aparezcan modificados solo por fin de línea. **No son cambios reales; no commitearlos.**
- `node --test` sin argumentos descubre también los tests de `modules/virtual-office` y falla si no se instalaron sus dependencias. Para probar la raíz usar la lista explícita de `tests/*.test.mjs`.

---

## 2. Contexto de negocio (por qué existe el código)

- **Usuario principal**: el fundador, que quiere operar desde el teléfono ("Ten una empresa en la palma de tu mano").
- **Operación actual**: venta por WhatsApp. Varios vendedores reciben solicitudes de chat, el administrador las aprueba/asigna, cada vendedor ve solo lo suyo, y todo queda en CRM con etapas, agenda, métricas y auditoría.
- **Capas de producto**:
  1. **Comercial** (CRM WhatsApp, equipo, agenda, métricas) — el núcleo real.
  2. **IA** (chat multimodelo, catálogo, baúl de claves, coach de ventas, agente acotado, creación de artefactos).
  3. **Oficina virtual** (KELO World/Vivo: mapa 2D, avatares, salas, chat, reuniones).
  4. **Utilidades** (escritorio remoto P2P, agente Windows MeshCentral, transferencia Croc, intérprete, inversiones, recursos).
  5. **Plataforma** (motor Evergreen de capacidades, Turbo para rendimiento, PWA/updates, CI/CD).
- **Monetización**: plan maestro en `docs/KELO-MONETIZATION-PLAN.md`; constitución obliga a edición gratuita funcional y ≥80 % de Academy gratis. Nada de esto autoriza cobros ni gastos.
- **Estado real**: piloto. La documentación suele distinguir "implementado" de "probado". La memoria operativa es la fuente de evidencia; este análisis confirma solo lo que se probó en §8.

---

## 3. Reglas no negociables (resumen operativo)

Extraídas de `AGENTS.md` + Constitución + onboarding:

1. Leer `AGENTS.md`, mapa maestro, Constitución, memoria, roadmap, especificación, monetización, registro de ideas, Business Ladder, catálogo F001–F100 y guía Evergreen antes de trabajar.
2. **Cero gasto nuevo** sin autorización explícita. No activar cobros, APIs de pago ni producción.
3. **Demo y real separados**: datos de práctica nunca se mezclan con clientes reales.
4. **Secretos fuera del repo**: `.env`, Supabase service key, tokens de Meta, claves de IA. La `sb_publishable_*` del frontend es pública por diseño; nunca confundirla con una service key.
5. **El backend es la autoridad** de identidad, permisos y dinero. Los checks del frontend son UX, no seguridad. RLS de Supabase manda.
6. **No duplicar** CRM, usuarios, chat, permisos ni bases de datos. Reutilizar contratos y adaptadores.
7. **Rama + PR** para trabajo concurrente; no sobrescribir trabajo ajeno; releer SHA antes de editar.
8. **No parchear bundles generados**: `site/oficina/` sale de `modules/virtual-office` (Vite, `emptyOutDir`).
9. **APIs oficiales**, licencias verificadas, sin ejecutar código externo no auditado. El código en `Tecnologías para Despiezar/` es referencia vendored, no runtime.
10. **Registrar** cada intervención: fecha UTC, agente, tarea, cambio, motivo, commit/migración, prueba (PASS/FAIL/NO PROBADO), siguiente paso.

---

## 4. Arquitectura en seis planos

```
┌─────────────────────────────────────────────────────────────────────┐
│ 1. FRONTEND COMERCIAL  site/  (GitHub Pages, PWA, JS vanilla)       │
│    index.html · app.js · commercial.js · core/* · modules/*          │
│    Login Supabase, inbox, CRM, agenda, equipo, métricas, AI, Meet    │
└───────────────┬───────────────────────────────┬─────────────────────┘
                │ HTTPS (Supabase JS/REST)      │ HTTPS (Render)
                ▼                               ▼
┌──────────────────────────────┐  ┌────────────────────────────────────┐
│ 2. SUPABASE                  │  │ 3. GATEWAY  server.mjs (Express)   │
│ Auth · Postgres · RLS · RPC  │◄─┤ /webhook · /api/* · /coach-api/*   │
│ Edge Function kelo-crm-send  │  │ /computer-api/* · /meet-api/*      │
└──────────────────────────────┘  └───────┬───────────────┬────────────┘
                                          │               │
                          ┌───────────────▼──┐   ┌────────▼─────────────┐
                          │ Meta WhatsApp    │   │ Proveedores IA       │
                          │ Graph API        │   │ Groq/OpenAI/Gemini…  │
                          └──────────────────┘   └──────────────────────┘

┌──────────────────────────────┐  ┌────────────────────────────────────┐
│ 4. DOMINIO  src/             │  │ 5. MOTORES                         │
│ whatsapp/ · ai-gateway/ ·    │  │ packages/kelo-core (Evergreen)     │
│ computer-power · remote ·    │  │ modules/virtual-office (React+WS)  │
│ capabilities/                │  │ modules/tool-engine · native-*     │
└──────────────────────────────┘  └────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────────┐
│ 6. PLATAFORMA  scripts/ · tests/ · .github/workflows/ · supabase/    │
│    vendored: Tecnologías para Despiezar/ (croc, PDF, voz, oficina)   │
└─────────────────────────────────────────────────────────────────────┘
```

### 4.1 Frontend comercial (`site/`)

- **Entrada**: `site/index.html` → `site/app.js` (módulo ES, 199 líneas muy comprimidas).
- **Vistas** (atributo `data-view` en `site/index.html`): `home`, `inbox`, `crm`, `connect` (equipo), `contacts`, `overview`, `admin`, `roadmap`, más `Más` (`workspaceMore`). La navegación y el filtrado por rol viven en `site/core/navigation.js` (`createNavigation`).
- **Sesión**: `site/core/auth-state.js` (`createAuthState`), `site/core/session-storage.js`, `site/core/token-renewal.js`. El usuario admin se detecta por `app_metadata.kelo_admin` de Supabase; candidatos (`kelo_candidate`) van a `site/registro/`.
- **Config pública**: `site/core/seller-config.js` → URL de Supabase y `sb_publishable_*`.
- **Inbox/CRM**: `site/app.js` + `site/commercial.js` (`commercialWorkspace`) + `site/core/whatsapp-connect.js`; métricas en `site/modules/analytics/index.js`.
- **IA**: `site/core/sales-coach.js` (montaje), `site/core/kelo-ai-chat.js` (interfaz multimodelo), `kelo-ai-stream.js` (NDJSON), `kelo-ai-memory.js` (historial local opt-in), `api-center.js` (baúl de claves).
- **Turbo** (rendimiento): `site/core/turbo-*.js` — delta sync, leader election, colas, presupuesto de recursos, ventanas virtualizadas, firma. Se activa desde `app.js` y `sw.js`.
- **PWA**: `site/sw.js`, `site/pwa-update.js`, `site/manifest.webmanifest`, `site/version.json` (generado en CI).
- **Otras entradas**: `site/oficina/` (build de la oficina), `site/ai/`, `site/remote/`, `site/transfer/`, `site/interpreter/`, `site/investments/`, `site/recursos/`, `site/social-intelligence/`, `site/registro/`, `site/meet.html`.
- **Estilo**: todo el código está **minificado en pocas líneas**. Para revisar sintaxis usar `node --check` / `node --input-type=module --check`.

### 4.2 Gateway (`server.mjs`, Render)

Un solo archivo Express (~19 KB, una línea larga). Responsabilidades:

- **WhatsApp Cloud API oficial**:
  - `GET /webhook` verifica `hub.verify_token`.
  - `POST /webhook` valida `x-hub-signature-256` con `APP_SECRET`, parsea y persiste en Supabase (`kelo_messages`, `kelo_messages.delivery_status`, `kelo_contacts`). Lógica en `src/whatsapp/` (`parser.mjs`, `webhook.mjs`, `http.mjs`, `sessions.mjs`, `credentials.mjs`, `permissions.mjs`, `signature.mjs`, `signup-flow.mjs`, `signup-machine.mjs`, `coexistence.mjs`, `sync.mjs`, `graph-guard.mjs`).
  - `POST /api/accounts`, `GET /api/accounts`: alta/lista de números (token sellado con AES-256-GCM).
  - `GET /api/accounts/:id/messages` (máx. 1000), `POST /api/accounts/:id/send`.
  - Envío condicionado: ventana de servicio de 24 h, opt-out en `kelo_leads`, límite 4096 caracteres.
  - `/api/*` protegido con `Authorization: Bearer ADMIN_KEY`.
- **Login del gateway**: `POST /auth/login` con `KELO_LOGIN_PASSWORD`, cookie `__Host-kelo_session` (8 h, httpOnly/secure/sameSite=strict), rate limit 5 intentos/15 min por IP. La sesión de navegador se traduce a `Bearer ADMIN_KEY` para `/api`.
- **CRM**: `/api/crm/:id/leads` (GET/POST) y `/api/crm/:id/history`; etapas `new|qualified|proposal|won|lost` en esta ruta.
- **Meet**: `POST /meet-api/create` valida usuario Supabase y `kelo_admin`; `mountMeet` de `meet.mjs`.
- **IA**: `mountSalesCoach` → `/coach-api/*` (`src/ai-gateway/sales-coach.mjs`), autenticación Supabase, rol admin, cuotas, consentimiento, streaming NDJSON.
- **Tool Engine / PC bridge**: `mountToolBridge` (`src/ai-gateway/tool-bridge.mjs`) → `/coach-api/local-tools*` y `/computer-api/tools/{poll,chunk,finish}` con hash de agente y propietario (`COMPUTER_OWNER_ID`, `COMPUTER_AGENT_HASH`).
- **Salud**: `GET /health` (Supabase reachable + WhatsApp configurado).
- **CORS**: permitido solo `https://kelffren.github.io` en rutas que lo necesitan; el login exige mismo origen.

Variables (`.env.example`): `ADMIN_KEY`, `APP_SECRET`, `VERIFY_TOKEN`, `META_VERSION`, `PORT`, `META_APP_ID`, `META_SIGNUP_CONFIG_ID`, `SUPABASE_URL`, `SUPABASE_SERVICE_KEY`, `WHATSAPP_DATA_KEY`, `COMPUTER_AGENT_HASH`, `COMPUTER_OWNER_ID`. Además el código usa `KELO_LOGIN_PASSWORD` y claves de proveedores IA (vía baúl/entorno).

### 4.3 Supabase (datos, Auth, RLS)

- Proyecto público del frontend: `https://ypsxzgblhgoadofzqdzc.supabase.co` (config en `site/core/seller-config.js`).
- **Migraciones en repo** (`supabase/migrations/`):
  - `20261129050100_commercial_crm.sql` — etapas de oportunidad.
  - `20261129050200_commercial_agenda.sql`.
  - `20261130014500_turbo_crm_receipts.sql` — recibos idempotentes `kelo_crm_receipts`.
  - `20261130031500_whatsapp_engine.sql` — `source`, `message_type`, `delivery_status`.
  - `20261201030000_buyer_profiles.sql` — contadores `kelo_buyer_counters`.
  - `20261201040000_chat_requests.sql` — solicitudes de chat.
  - `20261201080000_reject_chat_request.sql`.
  - `20261201100000_community_home.sql`.
  - `20261201235900_seller_registration.sql` — `kelo_seller_requests`, rol de solicitante.
- **Edge Function en repo**: solo `supabase/functions/kelo-crm-send/index.ts` (reserva atómica `kelo_crm_reserve_send` + envío Meta + persistencia).
- **Funciones invocadas por el frontend que NO están en el repo** (están desplegadas en Supabase, pero no versionadas aquí): `whatsapp-send`, `kelo-team-edit`, `kelo-opportunities`, `kelo-team-create`, etc. **Implicación**: el repo no es autosuficiente para reconstruir el backend; verificar en Supabase antes de asumir contratos.
- Tablas mencionadas: `kelo_accounts`, `kelo_messages`, `kelo_contacts`, `kelo_opportunities`, `kelo_leads`, `kelo_lead_events`, `kelo_assignments`, `kelo_team`, `kelo_seller_requests`, `kelo_buyer_profiles`/contadores, `kelo_crm_receipts`, `kelo_api_vault`, `kelo_signup_sessions`, `kelo_sync_jobs`.
- **RLS es la autoridad**. El backend usa service key; el navegador usa publishable key + sesión de usuario.

### 4.4 Dominio (`src/`)

| Ruta | Responsabilidad |
|---|---|
| `src/whatsapp/*.mjs` | Firma, parseo, sesiones, sellado de tokens, permisos, flujo de alta embebida (Embedded Signup), coexistencia, sincronización. |
| `src/ai-gateway/sales-coach.mjs` | Motor IA: proveedores, catálogo, cuotas, chat libre, chat personal, streaming, tools, admin. |
| `src/ai-gateway/api-vault.mjs` | Baúl cifrado de claves por propietario (AES-256-GCM derivado de `ADMIN_KEY`). |
| `src/ai-gateway/personal-connect.mjs` | Conexión personal por API key (Groq/Gemini/OpenAI), endpoints oficiales permitidos. |
| `src/ai-gateway/tool-engine.mjs` | Planificación validada + ejecución nativa SVG/Markdown/PNG/PDF/MP4 y MCP stdio con allowlist. |
| `src/ai-gateway/tool-bridge.mjs` | Cola efímera propietario↔PC (Huawei/Windows), chunks SHA-256. |
| `src/ai-gateway/agent-loop.mjs` / `agent-team.mjs` | Agente acotado (3 consultas / 2 herramientas) y equipo de especialistas simulado; sin shell. |
| `src/ai-gateway/sdk-stream.mjs` | Streaming con Vercel AI SDK (Groq). |
| `src/computer-power.mjs` | Relay autenticado de encendido/apagado y estado de la computadora. |
| `src/remote-desk.mjs` | Señalización SDP acotada para escritorio remoto P2P. |
| `src/universal-bridge.mjs` | Diagnóstico tipado con caducidad. |
| `src/capabilities/` | Adaptadores aislados (vPIC/valuación) recuperados del PR #66; no activan scraping. |

### 4.5 Motores

**A. `packages/kelo-core` — Evergreen Engine** (0 dependencias, browser + Node):
- Registro de capacidades versionadas (`registry/registry.js`, `search-index.js`, shards).
- Motor de ejecución perezoso: LRU, timeout, cancelación, cola acotada, reintentos idempotentes, circuit breaker (`engine.js`, `runtime/*`).
- Workflows DAG (`workflow.js`), proveedores IA (`providers.js`), descubrimiento top-k (`discovery.js`), validación de manifiestos/contratos.
- Capacidad de ejemplo: `ai-generate`.
- Reglas: una capacidad, muchos consumidores; permisos explícitos; medir, no inventar. Tests: 26/26.
- Guardian: `scripts/evergreen/*.mjs` + `contracts.lock.json` (el workflow Guardian está pendiente de instalar en `.github/workflows/`).

**B. `modules/virtual-office` — Oficina virtual (KELO World/Vivo)**:
- React 19 + TypeScript + Vite. Entrada `src/main.tsx` → `src/App.tsx` (115 KB, componente gigante).
- Escena 2D isométrica: `VivoScene.tsx`, `navigation.ts`, `shared/vivo-map.js`, `vivo-geometry.js`, `office-world.js`, `office-objects.js`, `office-seats.js`, `vivo-catalog.js`.
- Ventanas flotantes: `FloatingWindow.tsx` (arrastrar, minimizar, z-index, SmartDock).
- Chat: `chat/ChatView.tsx` + servidor WS; agenda: `calendar/CalendarView.tsx`; reuniones: `MeetingView.tsx`, `useMedia.ts`, `useSfu.ts` (LiveKit opcional).
- Teléfono: `PhoneHome.tsx`; pizarra: `Whiteboard.tsx` (local, no colaborativa real); TV/radio/navegador vía `ToolSlot` + `capabilities/officeKelo.ts` (motor Evergreen).
- Servidor local: `modules/virtual-office/server/index.mjs` (80 KB) — WebSocket, salas, asientos, chat, DMs, calendario, objetos, workspaces, LiveKit tokens; persistencia en `server/data/*.json`; **prototipo local sin auth/TLS/TURN: no exponer a Internet**.
- Offline: `localOffice.js` + `useOffice.ts`; online: servidor WS. El build sale a `site/oficina/` (no editar).
- Tests: 152/152.

**C. `modules/tool-engine`**: worker Python local (`worker.py`, `local_mcp.py`) para generar imágenes/PDF/vídeo con Pillow/FFmpeg; instaladores `.cmd/.ps1`.
**D. `modules/native-desktop`**: MeshCentral 1.3.2 + MeshAgent, instaladores Windows, bootstrap local.
**E. `modules/transfer`**: Croc vendored + launcher PowerShell + build Windows.
**F. `modules/kelo-ts`**: adaptador de voz CPU local (sources upstream), sin puente a reuniones todavía.

### 4.6 Plataforma

- **CI/CD** (`.github/workflows/`): `pages.yml` (tests oficina, build, iconos, updater, Guardian, artifact remoto, despliegue Pages), `inbox-ci.yml`, `modular-checks.yml`, `social-intelligence.yml`, `office-bridge.yml`, `kelo-ts-test.yml`, `build-croc.yml`, e importadores (`import-croc`, `kelo-pdf-import`, `kelo-ui-import`, `kelo-voice-import`, `virtual-office-import`).
- **Pages publica `site/`**; **Render sirve `server.mjs`**. Los incidentes de Render desplegando un SHA viejo están documentados en la memoria: **verificar el SHA live**, no confiar en `autoDeploy`.
- **Scripts**: `scripts/kelo-update-manifest.mjs` (delta verificado), `scripts/turbo-guardian.mjs` (integridad de release), `scripts/computer-agent.ps1`, `scripts/remote-agent/KELORemoteAgent.cs`, `scripts/evergreen/*`.

---

## 5. Flujos explicados

### 5.1 Login y roles
1. El usuario entra en `site/index.html`; `app.js` crea `auth` (Supabase) y `navigation`.
2. Login con email/identificador + contraseña contra `POST /auth/v1/token?grant_type=password`.
3. Si `app_metadata.kelo_admin === true` → admin; si rol `kelo_candidate` → `site/registro/`; si no autorizado → error.
4. El token se guarda (opcional "recordar") en `session-storage`; `restore()` renueva refresh token.
5. `enter()` monta equipo, paneles de computadora, aplica rol, muestra vista inicial y, si `?keloAI=embed`, abre el chat.
6. El token de Supabase también se pasa a la oficina virtual por `sessionStorage` (`kelo.office.access`); **no hay puente de credenciales alternativo**.

### 5.2 WhatsApp
1. **Alta**: botón oficial → Embedded Signup (`META_APP_ID`, `META_SIGNUP_CONFIG_ID`) → `src/whatsapp/signup-machine.mjs` + `signup-flow.mjs`; el token se sella (`sealSecret`, AES-256-GCM con `WHATSAPP_DATA_KEY` o `ADMIN_KEY`).
2. **Recepción**: Meta → `POST /webhook`; se verifica firma HMAC (`x-hub-signature-256`) con `APP_SECRET`; parser normaliza mensajes, ecos, historial, estados y contactos; deduplicación por `(account, id)`; estado de entrega avanza solo (`nextStatus`).
3. **Envío**: dos caminos:
   - Vista comercial → Edge Function `whatsapp-send` (no versionada en repo) → Graph API.
   - Gateway → `POST /api/accounts/:id/send` → Graph API (solo admin key).
   Ambos exigen ventana de 24 h y respetan opt-out; el gateway además limita 4096 caracteres.
4. **Aislamiento**: un vendedor no debe ver números/contactos por REST; la cola de oportunidades y RLS lo garantizan (según memoria; revalidar con dos sesiones).

### 5.3 CRM, agenda y equipo
- `site/commercial.js` (`commercialWorkspace`) usa RPC `action` con `p_id`, `p_action`, `p_data`; acciones: `reject`, `claim`, `approve`, `assign`, `profile`, `note`, `schedule`, `complete`.
- Etapas UI: nuevo, contactado, interesado, negociación, entrega, vendido, perdido (la ruta del gateway usa otro subconjunto; no asumir una sola taxonomía).
- Recibos idempotentes: `kelo_crm_receipts` + `claimOutbox` en el cliente (reintentos seguros).
- Equipo: `kelo-team-edit` (listar/editar/promover/suspender/banear/archivar/restaurar) — Edge Function remota.
- Métricas: `site/modules/analytics/index.js`; solo sobre el historial cargado, **no son métricas globales**.

### 5.4 IA
- **Autenticación**: `/coach-api/*` exige sesión Supabase; la mayoría exige `kelo_admin`.
- **Catálogo**: `/coach-api/models` (admin) y `/coach-api/catalog` (autenticado); metadatos de Models.dev + verificación de IDs Groq.
- **Baúl**: `kelo_api_vault` cifrado, RLS/service-only; el frontend nunca recibe la clave en claro.
- **Chat libre**: `POST /coach-api/free-chat` (JSON) y `/free-chat-stream` (NDJSON); consentimiento de coste, cuotas, contexto limitado, sin persistencia.
- **Conexión personal**: `personal-models` / `personal-chat`; claves efímeras en memoria de sesión, proveedor fijo.
- **Agente**: `agent-loop.mjs` (máx. 3 consultas / 2 herramientas, solo SVG/Markdown, sin shell); `agent-team.mjs` para especialistas/código descargable.
- **Tool Engine**: catálogo de 10 tecnologías (la mayoría no conectadas), ejecución nativa y MCP stdio con allowlist; `tool-bridge` conecta con un PC Windows/Huawei mediante cola efímera, chunks SHA-256 ≤2 MiB.
- **Regla**: nunca afirmar que un proveedor responde si no se probó con credencial real; la memoria registra repetidos "mock PASS, real pendiente".

### 5.5 Oficina virtual
- El frontend React se monta en `site/oficina/` (build) y comparte login comercial.
- Un servidor WS local (o `office-bridge`) gestiona salas, participantes, asientos, chat, DMs, canales, calendario, objetos, workspaces, música/grabación de reunión, tokens LiveKit y señalización P2P.
- Modo offline (`localOffice.js`) usa el mismo frontend con adaptador local; online usa WebSocket. Paridad offline/online **no está certificada**.
- No hay autenticación/autorización en el servidor local: para producción falta identidad, moderación, TLS y TURN.
- Protocolo detallado: `modules/virtual-office/server/README.md` (leer antes de tocar el servidor).

### 5.6 Turbo, PWA y actualizaciones
- Delta sync (`turbo-delta.js`, `turbo-message-sync.js`), elección de líder entre pestañas (`turbo-leader.js`), colas de lectura/escritura y de operaciones inciertas, presupuesto de recursos, ventanas virtualizadas.
- `sw.js` + `pwa-update.js` + `version.json` + manifiesto delta generado por CI; `turbo-guardian.mjs` valida integridad de release.
- Riesgo típico: caché vieja en iOS/Safari; validar en dispositivo físico, no solo CI.

### 5.7 Escritorio remoto y transferencia
- `site/remote/`: pairing autenticado, video WebRTC con `simple-peer` vendored y fallback JPEG; `src/remote-desk.mjs` señalización acotada; sin TURN de pago.
- Agente Windows: `scripts/remote-agent/KELORemoteAgent.cs` compilado en CI; listener local + PIN + consentimiento visible.
- MeshCentral (`modules/native-desktop`): servidor privado Docker + MeshAgent; instaladores Windows; routing privado entre dispositivos **no verificado**.
- Transfer: Croc MIT vendored, launcher PowerShell, build CI; gateway propio/piloto pendiente.

---

## 6. Mapa de archivos clave (verificado en este SHA)

| Archivo | Símbolos / función |
|---|---|
| `server.mjs` | Gateway Express completo (webhook, /api, /coach-api, /computer-api, login, health). |
| `site/index.html` | Shell comercial, 8+ vistas, diálogos, scripts de entrada. |
| `site/app.js` | Bootstrap: auth, navegación, inbox, CRM, equipo, métricas, Meet, IA. |
| `site/commercial.js` | `commercialWorkspace`: cola CRM, ficha, acciones RPC, agenda. |
| `site/core/auth-state.js` | `createAuthState`, `authorized`, refresh/logout. |
| `site/core/navigation.js` | `createNavigation`, filtrado por rol, menú Más. |
| `site/core/sales-coach.js` | `mountSalesCoach` (botón/ventana IA). |
| `site/core/kelo-ai-chat.js` | `mountKeloAI`: chat, catálogo, modelos, historial, tools, multitarea. |
| `site/core/kelo-ai-stream.js` | Consumo NDJSON del streaming. |
| `site/core/api-center.js` | UI del baúl de claves. |
| `site/core/turbo-runtime.js` | Arranque Turbo (delta, líder, colas). |
| `site/sw.js` / `site/pwa-update.js` | Service worker y actualización. |
| `src/whatsapp/http.mjs` | Orquestación HTTP del webhook y envío. |
| `src/whatsapp/parser.mjs` | Normalización de payloads Meta. |
| `src/whatsapp/credentials.mjs` | `sealSecret` / `openSecret` (AES-256-GCM). |
| `src/ai-gateway/sales-coach.mjs` | `createSalesCoach`, `mountSalesCoach`, proveedores, cuotas, rutas. |
| `src/ai-gateway/tool-engine.mjs` | `createToolEngine`, catálogo, `run`. |
| `src/ai-gateway/tool-bridge.mjs` | `createToolBridge`, `mountToolBridge`, cola PC. |
| `src/ai-gateway/api-vault.mjs` | `createApiVault`, cifrado por propietario. |
| `src/computer-power.mjs` | Relay de control de computadora. |
| `packages/kelo-core/src/index.js` | API pública Evergreen: `createKelo`, registro, engine. |
| `packages/kelo-core/src/engine.js` | Ejecución perezosa, límites, reintentos, breaker. |
| `modules/virtual-office/src/App.tsx` | Composición de toda la oficina virtual. |
| `modules/virtual-office/src/VivoScene.tsx` | Escena, movimiento, colisiones. |
| `modules/virtual-office/src/FloatingWindow.tsx` | Ventanas y SmartDock. |
| `modules/virtual-office/server/index.mjs` | Servidor WS de salas. |
| `modules/virtual-office/shared/vivo-map.js` | Mapa, áreas, objetos base. |
| `supabase/functions/kelo-crm-send/index.ts` | Envío CRM idempotente (Edge Function). |
| `scripts/turbo-guardian.mjs` | Gate de integridad de release. |
| `scripts/kelo-update-manifest.mjs` | Manifiesto delta de actualización. |

El índice ampliado, por símbolo, está en `docs/KELO-MASTER-ENGINEERING-MAP.md`. Si se mueve o cambia la responsabilidad de un archivo, **actualizar ese mapa en el mismo cambio**.

---

## 7. Cómo ejecutar en local

### 7.1 Raíz (gateway + pruebas)
```bash
cd KeloSoftware
npm install                # express, ai, @ai-sdk/openai-compatible
cp .env.example .env       # rellenar solo para probar servicios reales
npm start                  # node --env-file-if-exists=.env server.mjs (PORT=3000)
```
Sin `.env` el gateway arranca pero WhatsApp/Supabase fallarán; es esperado. `GET /health` devuelve 503 si no hay base.

### 7.2 Pruebas (Windows: usar `npm.cmd`)
```bash
node --test tests/*.test.mjs            # raíz: 70 (68 PASS, 2 SKIP opcionales)
node --test packages/kelo-core/test/*.test.mjs   # 26 PASS
cd modules/virtual-office && npm ci && npm test  # 152 PASS
cd modules/virtual-office && npm run build       # tsc + vite → site/oficina
```
Los 2 SKIP de la raíz dependen de Python/Pillow/FFmpeg opcionales (generación real de PNG/MP4).
`node --test` sin argumentos en la raíz intenta ejecutar también los tests de la oficina y falla sin sus dependencias.

### 7.3 Oficina virtual (desarrollo)
```bash
cd modules/virtual-office
npm run dev        # servidor WS 127.0.0.1:3001 + Vite 127.0.0.1:5173
```

### 7.4 Qué no se puede reproducir solo con el repo
- Supabase: esquema completo, RLS, RPC y Edge Functions desplegadas (solo `kelo-crm-send` está versionada).
- Render: variables y despliegue.
- Meta: app, WABA, número, tokens.
- Proveedores IA: claves y cuotas.
- LiveKit/TURN, MeshCentral, Croc builds: requieren infraestructura/servicios.

---

## 8. Evidencia de verificación de esta sesión

| Comando | Resultado |
|---|---|
| `git rev-parse HEAD` | `9deac4162caf40aebfcb7f441c4f90389f356655` |
| `node --test tests/*.test.mjs` | 70 tests · 68 pass · 2 skip · 0 fail |
| `node --test packages/kelo-core/test/*.test.mjs` | 26/26 pass |
| `cd modules/virtual-office && npm ci && npm test` | 152/152 pass |
| `cd modules/virtual-office && npm run build` | ver nota de ejecución |
| `git status` | 10 PDFs de fixtures marcados por CRLF; sin cambios de contenido; no commitear |

**No probado**: llamadas reales a Meta, Supabase, Render, Groq/OpenAI/Gemini, LiveKit, Huawei, MeshCentral ni dispositivos físicos. No se modificó código de producto.

---

## 9. Estado real, riesgos y deuda detectada

### 9.1 Lo que el código soporta hoy (según código + memoria)
- ✅ CRM WhatsApp: webhook firmado, persistencia, deduplicación, estados, opt-out, ventana 24 h, sellado de tokens.
- ✅ Auth multiusuario, roles admin/vendedor/candidato, asignaciones (según memoria; revalidar con dos sesiones).
- ✅ Chat IA multimodelo con catálogo, baúl, cuotas, streaming, historial local opt-in, agente acotado.
- ✅ Tool Engine local + puente a PC (transporte probado en tests; Huawei físico pendiente).
- ✅ Oficina virtual: escena, ventanas, chat, asientos, calendario, reuniones (LiveKit opcional), workspaces.
- ⚠️ Muchas funciones están "implementadas" pero **no verificadas en producción** (Render/Pages/dispositivo). La memoria lo repite.

### 9.2 Riesgos técnicos principales
1. **Código minificado en una línea** (`server.mjs`, `app.js`, `commercial.js`): diffs y revisiones difíciles; usar `node --check`; no reformatear en masa sin motivo.
2. **Backend no reproducible**: faltan Edge Functions y esquema/RLS completos en el repo. Verificar Supabase antes de asumir contratos.
3. **Render stale deploy**: ha servido SHAs viejos pese a `autoDeploy`; comprobar `version.json`/`/health` y SHA live.
4. **Duplicación histórica**: `db/*.sql` vs `supabase/migrations`, `public/` legacy, `gateway/worker.mjs`, `experiments/`. No son la fuente de verdad; confirmar antes de usarlos.
5. **Vendored masivo**: `Tecnologías para Despiezar/` (6.239 archivos) no es runtime; no ejecutar ni parchear; conservar licencias/UPSTREAM.
6. **Seguridad**: la oficina local no tiene auth; no exponerla. El frontend no es autoridad de permisos. Cuidado con service keys.
7. **PWA/actualizaciones**: riesgo de caché vieja; validar en iOS físico.
8. **CRLF en Windows**: puede ensuciar el working tree; no commitear fixtures.
9. **Taxonomías de etapas distintas** entre gateway (`new/qualified/proposal/won/lost`) y UI (`new/contacted/interested/negotiation/delivery/won/lost`); unificar solo con migración y decisión documentada.
10. **Un solo `App.tsx` de 115 KB**: alto acoplamiento; extraer con cuidado y tests.

### 9.3 Próximos pasos sugeridos (no autorización de gasto)
1. Verificar en producción el SHA live de Render y Pages.
2. Prueba real con dos vendedores: solicitud → aprobación → asignación → envío → persistencia.
3. Versionar en el repo las Edge Functions que el frontend ya invoca (o documentar su contrato y ubicación).
4. Validar en iPhone físico: login, inbox, CRM, chat IA, oficina, actualización PWA.
5. Instalar el workflow Guardian (`scripts/evergreen/evergreen-guardian.workflow.yml`) si el fundador lo autoriza.
6. Probar el puente Tool Engine en el PC real (Huawei/Windows) con instalador consentido.

---

## 10. Guía para el siguiente modelo (checklist)

1. **Lee** `AGENTS.md` → este documento → mapa maestro → Constitución → memoria → roadmap → onboarding.
2. **Inspecciona** `git rev-parse HEAD`, `git status`, ramas y PR abiertos. No asumas que la conversación anterior se implementó.
3. **Localiza** el archivo y símbolo en el mapa antes de buscar globalmente. No crees módulos paralelos.
4. **Decide** si el cambio es documentación, demo o real; separa evidencia de cada uno.
5. **Implementa** en rama, en incrementos pequeños, reutilizando `packages/kelo-core`, Supabase y los contratos existentes.
6. **Prueba** con los comandos de §7 y, si hay servicios externos, distingue "mock PASS" de "real PASS".
7. **Documenta** en el mismo cambio: mapa (si cambia estructura), roadmap (si cambia estado), memoria (siempre), registro de ideas/monetización (si aplica).
8. **Entrega** con handoff: fecha UTC, objetivo, rama/PR, archivos/símbolos, pruebas, coste, riesgos, bloqueo y siguiente acción.
9. **No** actives gastos, cobros, permisos nuevos ni producción sin autorización del fundador registrada en Git.
10. **No** copies secretos, teléfonos ni datos de clientes en documentación.

Mensaje mínimo para arrancar otro modelo:

> Trabaja en `kelffren/KeloSoftware`. Lee `AGENTS.md`, `docs/KELO-AGENT-ONBOARDING.md` y `docs/KELO-CODEBASE-ANALYSIS.md`; sigue sus referencias. Revisa el estado real (SHA, ramas, PR), ejecuta la tarea con Evergreen y cero gasto adicional, prueba y documenta. No inventes resultados ni sobrescribas trabajo ajeno.

---

## 11. Glosario

- **Evergreen**: motor de capacidades versionadas con contratos, carga perezosa y límites (`packages/kelo-core`).
- **Turbo**: capa de rendimiento del frontend (delta sync, líder, colas, presupuesto, ventanas virtuales).
- **Vivo / KELO World**: oficina virtual 2D isométrica.
- **Baúl / API Center**: almacén cifrado de claves de IA.
- **Tool Engine**: ejecución de herramientas creativas (imagen, PDF, vídeo) y MCP local.
- **Puente / Computer relay**: conexión saliente entre Render y un PC autorizado.
- **Demo / Real**: modos permanentes; datos y efectos separados.
- **F001–F100**: catálogo estratégico de funcionalidades; no implica autorización.
- **CNC / KELO Capital**: nivel 7 aplazado por el fundador; no desarrollar.

---

## 12. Registro

- 2026-12-05 UTC · OpenCode (DeepSeek V4.1 Flash) · Análisis técnico completo del repositorio y documento de traspaso entre modelos · `docs/KELO-CODEBASE-ANALYSIS.md` · SHA base `9deac41` · Pruebas: raíz 68/70 PASS (2 skip opcionales), core 26/26, oficina 152/152, build oficina ejecutado · Sin cambios de runtime, sin gasto, sin secretos · Siguiente: revisar/mergear el PR documental y verificar despliegues reales.
