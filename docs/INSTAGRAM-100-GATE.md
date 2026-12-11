# KELO Instagram «Comenta 100» — motor propio con follow gate

**Qué es:** nuestro propio ManyChat, gratis, con la API oficial de Meta.
Alguien comenta **100** (o «cien») en un reel de @keloacademy → respuesta
pública «Te lo mandé por DM 📩» → DM con botones **Ver perfil** y
**Ya te sigo 👍** → al tocar «Ya te sigo» se verifica con Meta si sigue la
cuenta → **solo si sigue** recibe el link de *El código del inglés*; si no
sigue, se repite el mensaje de seguir, sin link.

**Estado:** EN VIVO desde 2026-12-10 (health `enabled:true`, webhook
verificado, prueba del fundador OK: «ya sirve»). Sin env vars responde
503 seguro y no afecta PvP, Meet, Library ni WhatsApp.

- Código: `src/instagram/gate.mjs` · Montaje: `server.mjs`
- Tests: `node --test tests/instagram-100-gate.test.mjs`
- Callback OAuth: `https://kelo-software-inbox.onrender.com/instagram/callback`
- Webhook: `https://kelo-software-inbox.onrender.com/instagram/webhook`
- Salud: `https://kelo-software-inbox.onrender.com/instagram/health`
- Backfill: `https://kelo-software-inbox.onrender.com/instagram/backfill`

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
Orden real vivido el 2026-12-10 (pasos 1–4 ya hechos por el fundador):

1. **Instagram app (HECHO):** @keloacademy profesional y pública;
   Configuración y actividad → Mensajes y respuestas a historias →
   Solicitudes de mensajes → Herramientas conectadas → **Permitir acceso
   a los mensajes** encendido. Sin esto Meta no entrega nada.
2. **App existente (HECHO):** en https://developers.facebook.com/apps la
   app **KeloSoftware** ya existía (Publicada, portafolio Oud Bronx
   Perfumes Arabes); no crear otra. Entrar a esa app.
3. **Caso de uso (HECHO):** Añadir casos de uso → marcar solo
   **Administrar mensajes y contenido en Instagram** → Guardar → abrir
   esa tarjeta. Permisos del caso: `instagram_basic`,
   `instagram_manage_comments`, `instagram_manage_messages`.
4. **Configuración unificada (HECHO):** API setup with Unified login →
   Crear nueva configuración → Crear desde una plantilla (token de
   usuario del sistema SUAT, sin caducidad, activos Cuentas de Instagram).
5. **URL de redirección:** en «Registrar una nueva URL de redirección»
   pegar exactamente, sin barra final, y Guardar:

   `https://kelo-software-inbox.onrender.com/instagram/callback`

   Meta genera entonces la **URL de inicio de sesión**. Todavía no abrirla:
   primero el paso 6, para que el callback pueda intercambiar el código.
6. **Render** → servicio `kelo-software-inbox` → Environment → pegar:

   | Variable | Valor |
   |---|---|
   | `INSTAGRAM_APP_ID` | App ID de KeloSoftware |
   | `INSTAGRAM_APP_SECRET` | App Secret (secreto, nunca por chat) |
   | `INSTAGRAM_VERIFY_TOKEN` | texto inventado por ti, largo y aleatorio |
   | `INSTAGRAM_API_HOST` | `graph.facebook.com` |
   | `INSTAGRAM_API_VERSION` | `v27.0` |
   | `INSTAGRAM_REDIRECT_URI` | `https://kelo-software-inbox.onrender.com/instagram/callback` |

   `INSTAGRAM_ACCESS_TOKEN` e `INSTAGRAM_USER_ID` ya NO hace falta
   pegarlos: los consigue el callback y el token queda sellado
   (AES-256-GCM) en Supabase `kelo_accounts`. Pegarlos a mano sigue
   funcionando como vía manual y manda sobre el sellado.
   Opcionales: `INSTAGRAM_GATE_KEYWORDS` (def. `100,cien`),
   `INSTAGRAM_GATE_LINK`, `INSTAGRAM_PROFILE_URL`,
   `INSTAGRAM_EXPECTED_USERNAME` (def. `keloacademy`).
7. **Deploy en Render:** Manual Deploy → Deploy latest commit. Verificar
   `GET /instagram/health` → `callbackReady:true` (enabled puede seguir
   false hasta autorizar; missing pedirá token/user hasta el paso 8).
8. **Autorizar:** abrir la URL de inicio de sesión generada por Meta,
   iniciar sesión y compartir **@keloacademy** aprobando los permisos.
   Meta redirige al callback, que intercambia el código server-side,
   descubre la cuenta (`/me/assigned_instagram_accounts`), sella el
   token, suscribe webhooks de la cuenta y muestra «✅ @keloacademy
   conectado» sin mostrar ningún token. Si comparte otra cuenta, el
   callback la rechaza sin guardar nada.
9. **Webhook en Meta:** en la pestaña API setup with Unified login →
   Configura los webhooks → callback
   `https://kelo-software-inbox.onrender.com/instagram/webhook`, verify
   token = el mismo de Render, suscribir campos **comments**, **messages**
   y **messaging_postbacks**. Verificar health → `enabled:true`.
10. **Supabase (opcional, recomendado):** ejecutar
    `docs/sql/kelo_instagram_gate.sql` para dedupe persistente entre
    reinicios. Sin la tabla (o sin `SUPABASE_URL`/`SUPABASE_SERVICE_KEY`
    en Render), el dedupe por claims vive en memoria del proceso y se
    pierde al reiniciar; el backfill se protege además con el marcador
    de respuesta pública propia (ver «Disparo real de la segunda
    tanda»). Estado de la tabla a 2026-12-11: sin verificar (exige
    service key o SQL editor).

## Mensajes variados y personalizados

Orden del fundador 2026-12-10: nada de mensaje robótico repetido. El DM
de gate, la respuesta pública, el «aún no sigues» y el desbloqueo rotan
plantillas cálidas en español elegidas por hash determinista del
autor/comentario (un reintento no cambia el texto), máximo un emoji por
mensaje, botones **Ver perfil / Ya te sigo 👍** intactos y link solo
tras verificar seguimiento.

Personalización solo con señales explícitas y legítimas, sin scraping
ni inferencias sensibles, y sin mencionar análisis de perfil:

- Primer nombre si Graph lo da; username como respaldo; sin inventar.
- Oficio escrito en nombre/username (drummer, chef, barber, driver…):
  una línea conectando el inglés con ese oficio.
- Bandera o país explícito en el nombre: saludo de pertenencia breve.
- Tema del reel desde el caption (trabajo, preguntas, pasado…).
- Tono del comentario («100 gracias», «100 please», «cien»).
- Sin señal clara: línea cálida genérica con su nombre.

**Qué da realmente la API en este flujo (honestidad):** del comentario,
`from.id` y `from.username` (el nombre a veces); tras el tap/mensaje de
la persona, el perfil de mensajería da `name`, `username` e
`is_user_follow_business`. Meta NO entrega bio, país, trabajo ni edad
por esta vía: cualquier personalización más fina viene de openers
externos del backfill (abajo), no de campos inventados.

## Backfill: contestar los «100» anteriores al webhook

Los comentarios previos a encender el webhook no dispararon evento.
Dentro de los **7 días** del private reply todavía se les puede
contestar. El fundador lo dispara una vez desde:

`https://kelo-software-inbox.onrender.com/instagram/backfill`

Escribe su frase de verificación de Render (comparada en tiempo
constante, nunca en logs ni URL, intentos limitados, una corrida a la
vez) y el servidor: recorre media recientes y comentarios vía Graph,
filtra keyword 100/cien token completo y antigüedad <7 días, excluye
la propia cuenta, deduplica por autor (solo su comentario más
reciente) y por comment_id ya procesado (la prueba del webhook no se
repite), manda del más viejo al más nuevo con tope de 100 envíos y
ritmo de 3 s entre personas, DM primero y respuesta pública solo si el
DM salió. Devuelve resumen en español sin datos personales. Si el tope
se alcanza, se dispara otra vez y sigue con los restantes (dedupe).

**Segunda tanda (2026-12-11):** la primera corrida (2026-12-10 23:14 ET)
envió 33 DM y falló en 39 personas sin diagnóstico (sospecha: límite de
ritmo de Meta); los que fallaron no quedaron marcados, así que se pueden
reintentar sin duplicar a los 33. Para la segunda tanda, autorizada por
el fundador: token de un solo uso **nuevo** (el anterior ya se consumió
y su hash se reemplazó en código, queda rechazado), ritmo prudente de
**3 s** entre personas (antes 1 s), diagnóstico sin datos personales en
el resumen (`failureCodes`: conteo de fallos por código de Meta o status
HTTP, p. ej. `{"190": n, "429": n}`), **freno de seguridad**: tras 5
fallos consecutivos de private reply la corrida se detiene
(`stoppedEarly: true`, `remaining` incluye los no intentados) para no
insistir contra un límite de Meta, y parámetro opcional `maxSends` en el
JSON del POST (entero, tope 100, defecto 100) para disparar en tandas
pequeñas. Si no sale ningún DM (todos fallan o error de lectura), el
token no se consume y se puede reintentar.

**Disparo real de la segunda tanda y corrección (2026-12-11 ~07:30 ET):**
tras desplegar PR #261 en Render y disparar con token-2 + openers, el
resumen fue `{"mediaScanned":7,"commentsScanned":99,"candidates":93,
"uniqueAuthors":84,"sent":0,"publicReplies":0,"duplicates":0,
"authorDuplicates":9,"failed":5,"failureCodes":{"-1":5},
"stoppedEarly":true,"errors":0,"capReached":true,"remaining":79}`
(~20 s). Diagnóstico: `duplicates:0` pese a que 33 personas ya habían
recibido DM + respuesta pública la noche anterior y la corrida va de
viejo a nuevo → los claims de dedupe **no sobrevivieron** al
reinicio/deploy. `createSupabaseGateStore` cae a memoria del proceso si
la tabla `kelo_instagram_gate_events` no existe, si faltan
`SUPABASE_URL`/`SUPABASE_SERVICE_KEY` o si Supabase falla (solo un
`warn` en logs: `[instagram-gate] dedupe en memoria...`). Sin esos
claims, el reintento intentó primero a los ya contestados y Meta
rechazó el segundo private reply al mismo comentario con código `-1`
(solo permite uno por comentario). El freno de 5 fallos seguidos detuvo
la corrida antes de llegar a los que faltan: `sent:0`, nadie recibió
duplicado y el token-2 fue liberado (sigue válido, hash intacto).

Corrección (anti-duplicado que sobrevive reinicios): antes de enviar a
cada candidato, el backfill consulta
`GET /{comment-id}/replies?fields=id,username,from&limit=50` (paginado
con cursor, tope 10 páginas). Si ya hay una respuesta pública de la
propia cuenta (`from.id` = `INSTAGRAM_USER_ID`, o `username`/
`from.username` = `keloacademy`), cuenta como `duplicates`, reinicia el
contador de fallos consecutivos y salta **sin enviar** (las 33 de la
primera corrida recibieron respuesta pública: ese marcador vive en
Instagram, no en nuestro proceso). Además siembra los claims
`comment:<id>:dm` y `comment:<id>:public` (best-effort) para reparar el
dedupe perdido. Si la lectura de replies **falla** o queda inconclusa,
**no se envía a ciegas**: cuenta `replyCheckErrors` con
`replyCheckErrorCodes` (código Meta/status), suma al freno de 5 y esa
persona queda reintentable en otra tanda (no se reclama claim).
Justificación: preferible saltar y reintentar que duplicar o quemar
fallos `-1` contra ya contestados. Ritmo: 3 s entre **intentos de
envío**; los duplicados detectados por lectura no consumen ritmo (solo
lecturas secuenciales), así la tanda llega rápido a los que faltan sin
acelerar los private replies. Freno 5, `failureCodes`, `maxSends`,
openers y token-2 intactos.

**Autoridad de verdad: el registro local de Muse (orden del fundador
2026-12-11 07:32 ET: «debes guardar una lista en local, tú serás el
servidor principal, la autoridad de verdad»).** Quién ya fue contestado
y quién falta lo manda un registro **local** de Muse (archivo fuera
del repo, nunca se sube a GitHub ni a Render); Render y Meta son
ejecutores, no la fuente de verdad. Flujo de cada corrida:

1. El agente principal inyecta en el POST (vía token de un solo uso)
   `skipAuthorIds`: los author_id ya contestados según el registro
   local (array de strings, validado, deduplicado, tope 500; entradas
   inválidas se ignoran sin romper la corrida). Esos autores cuentan
   como `duplicates` y se saltan **sin consultar replies ni enviar**.
2. Para el resto, el chequeo de respuesta pública previa actúa como
   **red de seguridad secundaria** (detecta contestados que el
   registro aún no conoce, p. ej. la primera corrida tras esta
   corrección, con `skipAuthorIds` vacío).
3. La respuesta JSON incluye `results`: un objeto por autor procesado
   `{authorId, commentId, status, failureCode?}` con status
   `sent|duplicate|failed|skipped_reply_check_failed`, solo IDs (sin
   usernames, nombres ni textos; en logs solo va el conteo). El agente
   principal actualiza el registro local persona por persona con esos
   results; los no intentados por tope/freno no aparecen y siguen
   pendientes en el registro.

Sobre la tabla de Supabase: **no se pudo verificar su existencia sin
secretos** (RLS activado y sin políticas: solo la service key del
backend accede; verificarla exige esa clave o el SQL editor). El
dedupe persistente por claims **depende de esa tabla**
(`docs/sql/kelo_instagram_gate.sql`, paso 10 del setup) y de las env
vars de Supabase en Render; mientras no se confirme, la respuesta
pública propia es el respaldo anti-duplicado del backfill. Revisar en
logs de Render si aparece `[instagram-gate] dedupe en memoria` tras
arrancar: si aparece, la tabla/env no está operativa. No se crean
tablas ni se cambian env vars sin orden del fundador.

Límite honesto del marcador: si el fundador respondió públicamente a
mano a un comentario sin que saliera DM, el backfill lo saltará como ya
contestado. Y si una persona comentó dos veces y solo su comentario
viejo fue contestado, el backfill elige su comentario más reciente
(sin respuesta propia) y podría mandarle un segundo DM a ese comentario
nuevo; el dedupe por autor solo cubre dentro de la misma corrida.

Vía alterna programática: `POST /instagram/backfill` JSON
`{ token, openers, maxSends?, skipAuthorIds? }` con token de un solo uso
(la respuesta trae el resumen agregado + `results` por autor) (en código solo
su hash SHA-256; tras una corrida exitosa queda consumido y el hash se
retira en PR posterior). `openers` mapea author_id → línea de apertura
personalizada desde análisis externo de perfiles públicos; el motor
valida longitud y descarta cualquier opener con URL (usa plantilla),
añade siempre saludo + instrucción de seguir + botones, y los openers
viven solo en memoria durante la corrida: no se guardan en repo, DB,
disco ni logs.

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
- Token Unified (SUAT) de esta configuración: sin caducidad; deja de
  funcionar si se quita la app del portafolio o la cuenta cambia de
  portafolio (re-autorizar con el paso 8). El callback nunca muestra el
  token y solo acepta @keloacademy.
- El candado es quién **recibe** el link; la landing del libro es pública
  si alguien comparte la URL.

## Monetización / constitución

Gratuito para el estudiante (libro gratis, captación orgánica); coste $0
(API Meta sin cargo, Render existente). Valor indirecto: seguidores +
leads para KELO Academy sin pagar ManyChat por contacto. KPI: comentarios
«100» → DM entregado → follow nuevo → descarga → lead. Compatible con
Academy ≥80% gratuito: esto entrega un recurso gratuito, no cobra nada.
