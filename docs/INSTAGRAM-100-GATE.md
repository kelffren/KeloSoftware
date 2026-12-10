# KELO Instagram «Comenta 100» — motor propio con follow gate

**Qué es:** nuestro propio ManyChat, gratis, con la API oficial de Meta.
Alguien comenta **100** (o «cien») en un reel de @keloacademy → respuesta
pública «Te lo mandé por DM 📩» → DM con botones **Ver perfil** y
**Ya te sigo 👍** → al tocar «Ya te sigo» se verifica con Meta si sigue la
cuenta → **solo si sigue** recibe el link de *El código del inglés*; si no
sigue, se repite el mensaje de seguir, sin link.

**Estado:** código construido y testeado, **inerte** hasta conectar la app
de Meta y pegar las env vars en Render. Sin esas variables responde 503
seguro y no afecta PvP, Meet, Library ni WhatsApp.

- Código: `src/instagram/gate.mjs` · Montaje: `server.mjs`
- Tests: `node --test tests/instagram-100-gate.test.mjs`
- Webhook: `https://kelo-software-inbox.onrender.com/instagram/webhook`
- Salud: `https://kelo-software-inbox.onrender.com/instagram/health`

## Setup elegido y por qué

Meta recomienda hoy **Instagram API with Unified Login** para integraciones
nuevas («New Instagram API features are released only for this setup») y no
exige página de Facebook; sí exige un *business portfolio*. El motor es
agnóstico al host: Unified Login usa `graph.facebook.com` y token de
sistema del portfolio; **Instagram Login** usa `graph.instagram.com` y token
long-lived de 60 días renovable. Se elige en el dashboard según lo que Meta
ofrezca a la app nueva y se refleja en `INSTAGRAM_API_HOST`.

Fuentes oficiales:
- Unified Login: https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-unified-login
- Permisos Unified: https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-unified-login/permissions
- Webhooks: https://developers.facebook.com/documentation/instagram-platform/webhooks/setup
- Private replies: https://developers.facebook.com/docs/instagram-platform/private-replies
- Button template: https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-instagram-login/messaging-api/button-template
- App Review: https://developers.facebook.com/documentation/instagram-platform/app-review

## Pasos que SOLO puede hacer el fundador (con su login)

Ningún secreto va por chat. Todo se pega directo en Meta/Render.

1. **Instagram app:** @keloacademy debe ser cuenta profesional y pública.
   En la app: Configuración → Mensajes y respuestas a historias →
   Controles de mensajes → Herramientas conectadas → activar
   **Permitir acceso a los mensajes**. Sin esto Meta no entrega nada.
2. **Meta Developer:** crear app tipo **Business** en
   https://developers.facebook.com/apps → añadir producto **Instagram** →
   setup **Unified Login** (si el dashboard solo ofrece Instagram Login,
   usar ese y poner `INSTAGRAM_API_HOST=graph.instagram.com`).
3. **Permisos:** Unified: `instagram_basic`, `instagram_manage_comments`,
   `instagram_manage_messages`. Instagram Login:
   `instagram_business_basic`, `instagram_business_manage_comments`,
   `instagram_business_manage_messages`.
4. **Conectar @keloacademy** en el flujo de login de la app y obtener:
   App ID, App Secret, access token e IG user ID de la cuenta.
5. **Render** → servicio `kelo-software-inbox` → Environment → pegar:

   | Variable | Valor |
   |---|---|
   | `INSTAGRAM_APP_ID` | App ID de Meta |
   | `INSTAGRAM_APP_SECRET` | App Secret (secreto) |
   | `INSTAGRAM_VERIFY_TOKEN` | texto inventado por ti, largo y aleatorio |
   | `INSTAGRAM_ACCESS_TOKEN` | token de la cuenta (secreto) |
   | `INSTAGRAM_USER_ID` | IG user ID de @keloacademy |
   | `INSTAGRAM_API_HOST` | `graph.facebook.com` (Unified) o `graph.instagram.com` |
   | `INSTAGRAM_API_VERSION` | `v27.0` |

   Opcionales: `INSTAGRAM_GATE_KEYWORDS` (def. `100,cien`),
   `INSTAGRAM_GATE_LINK`, `INSTAGRAM_PROFILE_URL`.
6. **Deploy en Render:** Manual Deploy → Deploy latest commit. Verificar
   `GET /instagram/health` → `{"enabled":true,"missing":[]}`.
7. **Webhook en Meta:** App Dashboard → Webhooks → Instagram → callback
   `https://kelo-software-inbox.onrender.com/instagram/webhook`, verify
   token = el mismo de Render, suscribir campos **comments**, **messages**
   y **messaging_postbacks**. Además suscribir la cuenta
   (`POST /{ig-user-id}/subscribed_apps?subscribed_fields=comments,messages,messaging_postbacks`
   con el token; el helper `subscribeGateWebhooks` en `gate.mjs` hace esto).
8. **Supabase (opcional, recomendado):** ejecutar
   `docs/sql/kelo_instagram_gate.sql` para dedupe persistente entre
   reinicios. Sin la tabla, el dedupe vive en memoria del proceso.

## Cómo probar (antes de anunciar nada)

1. Con una cuenta **que no sigue** @keloacademy: comentar «100» en un reel
   → debe llegar DM con botones y **sin link** → tocar «Ya te sigo» sin
   seguir → repite el gate → seguir la cuenta → tocar otra vez → llega el
   link. Si el tap no verifica, escribir «Ya te sigo» como mensaje.
2. Con una cuenta **que ya sigue**: comentar «100» → tocar «Ya te sigo» →
   link directo.
3. Casos ya conocidos (solo con aprobación del fundador): Ricardo Martinz
   («100») y AlbaEsperanza Tutiven («Cien») ya siguen la cuenta; sus
   comentarios viejos no disparan webhook nuevo, así que la prueba con
   ellos es que comenten «100» otra vez en un reel nuevo.
4. Revisar logs de Render: `[instagram-gate] activo` al arrancar.

## Reglas de Meta que el motor respeta

- **Un solo private reply por comentario**, dentro de **7 días**; los
  follow-ups solo si la persona responde/toca, dentro de **24 h**.
- El chequeo `is_user_follow_business` solo es válido tras mensaje/tap de
  la persona (el comentario solo no da consentimiento). Por eso el gate va
  en el DM y el chequeo al tocar «Ya te sigo».
- Firma `X-Hub-Signature-256` validada con el app secret; firma inválida
  = 403. Dedupe por comment/message ID contra reintentos de Meta (36 h).
- Límite Meta: 750 private replies/hora por cuenta. El motor reintenta
  envíos ante 429/5xx con backoff corto (2 s, 10 s, 30 s); en un pico
  viral sostenido por encima del límite, los excedentes pueden perderse
  (no hay cola persistente todavía).
- **Fail-closed:** si Meta no devuelve el follow, no se manda el link; se
  reintenta el chequeo y se pide escribir «Ya te sigo». Solo seguidores
  ven el link, como ordenó el fundador.

## Límites honestos

- **Render free duerme** (~1 min el primer toque): el primer DM tras un
  rato sin actividad puede tardar eso en salir. Meta reintenta webhooks
  hasta 36 h y el dedupe evita duplicados.
- **Acceso de Meta:** la doc oficial se contradice sobre si una app propia
  en Standard Access recibe webhooks `comments` del público general o si
  exige Advanced Access (App Review + verificación del negocio). La prueba
  del paso «Cómo probar» con cuenta sin rol en la app lo resuelve; si Meta
  exige review, es gratis en dinero pero tarda días/semanas.
- El button template dentro del private reply y el chequeo de perfil con
  token Unified deben validarse en esa primera prueba real; el código ya
  acepta postback, quick reply y texto «ya te sigo» como disparadores.
- Token Instagram Login: long-lived de 60 días, renovable con
  `refreshLongLivedToken` (gate.mjs) antes de que expire; token Unified de
  portfolio puede configurarse sin expiración.
- El candado es quién **recibe** el link; la landing del libro es pública
  si alguien comparte la URL.

## Monetización / constitución

Gratuito para el estudiante (libro gratis, captación orgánica); coste $0
(API Meta sin cargo, Render existente). Valor indirecto: seguidores +
leads para KELO Academy sin pagar ManyChat por contacto. KPI: comentarios
«100» → DM entregado → follow nuevo → descarga → lead. Compatible con
Academy ≥80% gratuito: esto entrega un recurso gratuito, no cobra nada.
