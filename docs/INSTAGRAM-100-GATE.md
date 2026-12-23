# KELO Instagram «Comenta 100» — motor propio con follow gate

**Qué es:** nuestro propio ManyChat, gratis, con la API oficial de Meta.
Alguien comenta **100** (o «cien») en un reel de @keloacademy → respuesta
pública cálida pero profesional y literal («ya te dejé tu libro en los mensajes privados de Instagram, en el DM, donde se envían los mensajes directos» + cómo encontrarlo: inicio → avioncito de mensajes arriba a la derecha → buscar @keloacademy → Solicitudes si no aparece + una pregunta de cierre en rotación ordenada de 3: «¿De dónde nos estás viendo?» / «¿De qué país eres?» / «¿Cuánto tiempo llevas aprendiendo inglés?») → DM con botones **Ver perfil** y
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
- Biblioteca de mensajes (editable): `src/instagram/mensajes.mjs`
- Modo prueba: `node scripts/simular-instagram.mjs` o
  `https://kelo-software-inbox.onrender.com/instagram/simulacion`
  (con la frase del fundador; no envía nada)

## Comunicación humanizada (orden del fundador, 2026-12-11)

KELO no es una empresa ni un robot que distribuye enlaces: es el amigo
que sabe inglés, explica claro y celebra tus avances. El objetivo
no es solo entregar el libro; es iniciar conversaciones, conocer a los
futuros alumnos y construir comunidad y pertenencia.

**Regla de tono (orden del fundador, 2026-12-11 08:26 ET): «no quiero
lenguaje profesional quiero brenda ya te lo mandé oye de donde eres tú?
así».** Español hablado simple, como un mensaje de WhatsApp entre
amigos. Nada profesional, nada de academia, nada de marketing:

- Sin mayúscula inicial obligatoria, sin signos de apertura ¡ ¿ en la
  mayoría, puntuación mínima, frases pegadas como se habla.
- Palabras simples de todos los días: «ya te lo mandé», «oye»,
  «mira», «dime algo», «y tú», «de verdad», «poquito a poco»,
  «ahí vamos», «jaja». «un chin» solo de vez en cuando, mezclado con
  «un poquito» para que todos entiendan. Sin caricatura.
- **Emoji casi nunca** en públicas (test: máx ~15 % con emoji), en DM
  solo de vez en cuando.
- Respuesta pública mayoritaria sin signos de apertura, con test
  (excepción 2026-12-22: la pregunta de cierre oficial sí lleva «¿»;
  el test la mide fuera de esa pregunta).
  Desde la orden del fundador 2026-12-17 ya no es cortita: es
  cálida pero profesional (corrección 2026-12-22: sin «con cariño»
  en ningún texto de la secuencia), dice literal que el libro quedó
  en los mensajes privados
  de Instagram, en el DM, donde se envían los mensajes directos, y
  explica cómo encontrarlo (inicio → icono de mensajes/avioncito
  arriba a la derecha → buscar @keloacademy → Solicitudes si no
  aparece). Dos respuestas seguidas en un post no parecen el mismo
  molde (el rotador no repite molde en la publicación).
- Preguntas como las hace un amigo: «oye de donde eres tú?», «tu
  estas empezando de cero o ya sabes un poquito?», «que es lo que mas
  te cuesta entender o hablar?».
- **Lenguaje profesional prohibido** con test
  (`FRASES_PROFESIONALES` en `mensajes.mjs`): «regalito», «te aparté»,
  «cuéntame», «me alegra», «qué bueno verte», «ahí va tu libro»,
  «te animas a», «en voz alta», «meta tuya», «nos enfocamos»,
  «te va a servir muchísimo» y equivalentes. También siguen
  prohibidas las frases robóticas y las de folleto.

**Biblioteca editable:** `src/instagram/mensajes.mjs` (solo texto y
reglas; el fundador puede editar el tono sin tocar la lógica de envío
de `gate.mjs`). Sin IA de pago: moldes combinables + rotación
determinista.

- **144 respuestas públicas** (72 moldes variados × preguntas),
  **50 DM de bienvenida**, **52 preguntas** y **78 continuaciones**
  (países con bandera, motivos, oficios con frase útil, dificultades,
  niveles, cierres, honestidad, generales).
- **Preguntas imposibles de NO responder** (orden del fundador,
  2026-12-11): obvias, generales, binarias o de respuesta de 1-3
  palabras, que todo el mundo puede contestar; se busca el comentario
  obligatorio de vuelta. Categorías: **nivel** (la que más sale, peso
  5 en la rotación, porque hay un libro para los más avanzados),
  país, dónde vives, motivo (trabajo/viaje/familia), entender/hablar,
  vergüenza, tiempo intentando y con quién hablas inglés. Fuera las
  débiles/nicho («me estas viendo del trabajo o de la casa», «que es
  lo que mas extrañas de tu tierra», sueños abstractos): prohibidas
  con test (`PREGUNTAS_DEBILES`). Si responde que ya tiene
  experiencia, la continuidad lo reconoce, aclara que el libro
  enviado es el de empezar, que el de avanzados se lo apartamos (sin
  inventar link) y pregunta qué quiere mejorar.
- **Respuesta pública:** confirmación del libro **solo si el DM
  salió**, cálida pero profesional y literal (órdenes 2026-12-17 y
  2026-12-22: sin «con cariño»), + **una** pregunta de cierre en
  rotación ordenada de 3: «¿De dónde nos estás viendo?», «¿De qué
  país eres?», «¿Cuánto tiempo llevas aprendiendo inglés?» (1 → 2 →
  3 → 1…). Ejemplo: «Brenda ya te dejé tu libro en los mensajes
  privados de Instagram, en el DM, donde se envían los mensajes
  directos, para encontrarlo ve a tu inicio, toca arriba a la derecha
  el avioncito de mensajes y busca @keloacademy, y si no aparece
  entra a Solicitudes. ¿De dónde nos estás viendo?».
- **Frases robóticas prohibidas** en todo texto saliente («Gracias por
  comentar», «Todo listo para desbloquearlo», «Te hemos enviado
  información», «Gracias por tu interés» y equivalentes), con test
  que falla si reaparecen. Decir «DM» y «mensajes directos» dejó de
  estar prohibido el 2026-12-17: ahora es obligatorio y literal.
- **DM de bienvenida (gate):** hablado simple y amable, cerrando
  «aquí mismo en este DM, donde se envían los mensajes directos, te
  dejo tu libro», con botones **Ver perfil** / **Ya te sigo 👍**.
  Nunca lleva el link.
- **DM de desbloqueo:** amable y claro, «aquí mismo en este DM,
  donde se envían los mensajes directos, te dejo tu libro
  [link] entra deja tu nombre y correo y lo bajas del grupo…». El
  libro **no** depende de que responda.
- **Rotación inteligente:** no se repite el mismo molde dentro de una
  publicación si hay alternativas, ni la misma pregunta a la misma
  persona en interacciones posteriores (memoria del proceso).
- **Personalización honesta:** nombre visible (en la mayoría de
  moldes, no como obligación), tema del reel, tono del comentario
  (100/cien/gracias/please) y señales explícitas de oficio/país en
  nombre/username. No se inventa nombre, país ni género. La API no
  entrega bio ni datos personales.
- **Continuidad:** si la persona responde en DM (país, motivo, oficio,
  dificultad, nivel), se contesta simple («Colombia mi gente 🇨🇴 oye tu vives alla o aqui en estados unidos?» → «ah ok y en que
  trabajas?» → «restaurante perfecto mira esta frase how can i help
  you eso es como puedo ayudarte te sirve full ahi») y va la
  siguiente pregunta. Máximo **4 turnos** automáticos y despedida
  corta; si no responde, no se insiste. Solo dentro de la
  conversación que la persona abrió (ventana de 24 h de Meta). Si
  preguntan si es un robot, respuesta honesta y directa: es el
  asistente de KELO y Kelffren lee la comunidad.
- **Límites honestos:** el estado de continuidad y la rotación viven en
  memoria del servidor; un reinicio de Render los olvida (la tabla de
  dedupe de Supabase dio 404 en producción, no se asume persistencia
  que no existe). Sin conversación previa no se interviene en DM
  ajenos al flujo.
- **Modo prueba (sin enviar nada):** `node scripts/simular-instagram.mjs`
  en local (muestra 4 respuestas públicas seguidas del mismo post
  para verificar que no parecen molde), o `GET/POST
  /instagram/simulacion` con la frase del fundador tras el deploy. El
  fundador revisa los ejemplos antes de activar en producción; este
  cambio **no** se despliega solo.
- **Reglas que no cambian:** follow gate intacto (link solo tras
  confirmar que sigue a @keloacademy), un private reply por comentario
  (≤7 días), dedupe, ritmo/freno ante rate limit, $0 servicios nuevos,
  nada de presión de compra ni falsas promesas.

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

Sobre la tabla de Supabase: **confirmado en logs de Render
(2026-12-11) que NO existe**: `[instagram-gate] dedupe en memoria
(Supabase no disponible): HTTP 404`. El dedupe persistente por claims
depende de esa tabla (`docs/sql/kelo_instagram_gate.sql`, paso 10 del
setup) y de las env vars de Supabase en Render; mientras no se cree,
los claims viven en memoria del proceso y la respuesta pública propia
+ el registro local son el anti-duplicado real del backfill. No se
crean tablas ni se cambian env vars sin orden del fundador.

Límite honesto del marcador: si el fundador respondió públicamente a
mano a un comentario sin que saliera DM, el backfill lo saltará como ya
contestado. Y si una persona comentó dos veces y solo su comentario
viejo fue contestado, el backfill elige su comentario más reciente
(sin respuesta propia) y podría mandarle un segundo DM a ese comentario
nuevo; el dedupe por autor solo cubre dentro de la misma corrida.

**Corrida real y v4 asíncrona (2026-12-11 07:38–07:43 ET):** con
PR #262 desplegado (main `5a79564`) se disparó el backfill con
token-2 + openers + `skipAuthorIds` vacío. La corrida **completó en
Render** (resumen recuperado de logs 07:43:30):
`{"mediaScanned":7,"commentsScanned":99,"candidates":93,
"uniqueAuthors":84,"sent":37,"publicReplies":37,"duplicates":44,
"authorDuplicates":9,"failed":3,"failureCodes":{"4":2,"-1":1},
"stoppedEarly":false,"replyCheckErrors":0,"errors":0,"remaining":0,
"results":84}`. Los 2 fallos código `4` («Application request limit
reached») llegaron al final (07:43:23/27) y el `-1` fue un comentario
que ya tenía respuesta privada. Problema: el POST era **síncrono**,
tardó ~5 min y la conexión del agente principal se cortó a los 270 s
(probablemente timeout del proxy de Render); el servidor terminó
igual pero los `results` por persona se perdieron con el corte y el
registro local quedó sin poblar por persona (quedan ~2 pendientes por
rate limit).

Corrección v4 (este cambio):

1. **Corrida asíncrona con resultados recuperables.** `POST
   /instagram/backfill` (JSON con token, o formulario del fundador
   con su frase) acepta el job y responde al instante: JSON → `202
   {ok:true, jobId, status:"running", statusUrl}`; formulario → página
   «⏳ Backfill en curso» con formulario de estado. Una corrida a la
   vez: si ya corre, `409` **antes** de reclamar el token (no se
   quema el token de un solo uso en un disparo rechazado).
2. **Estado consultable.** `GET /instagram/backfill/status?jobId=...`
   devuelve `{ok, jobId, status: running|done|error, startedAt,
   finishedAt, summary?, error?}`; mientras corre, `summary` es el
   progreso parcial (foto tras cada autor procesado) y al terminar es
   el resumen completo con `results` por autor. Auth por **header**,
   nunca en la URL (los secretos no quedan en logs de acceso):
   `x-kelo-backfill-token: <token de un solo uso>` o
   `x-kelo-verify-token: <frase del fundador>`. `POST
   /instagram/backfill/status` acepta lo mismo en el body
   (`{token|verify_token, jobId}`), que es lo que usa el formulario
   del fundador. Solo se guarda el **último** job, en memoria del
   proceso: sin `jobId` devuelve ese último job si existe (folio
   recuperable si la respuesta 202 del POST llegó cortada; sin
   ningún job → `404`), con `jobId` ajeno → `404`; si Render
   reinicia, el job se
   pierde y el registro local + el chequeo de respuestas públicas
   reconstruyen el estado en la siguiente corrida. Fallos de auth del
   status limitados (20/10 min).
3. **Freno inmediato por rate limit.** Si un private reply (o la
   respuesta pública, o la lectura de replies) falla con código Meta
   `4`/`613` o status `429`, la corrida se detiene ahí mismo
   (`stoppedEarly:true`, `stoppedReason:"rate_limit"`, `remaining`
   recalculado con los no intentados), sin gastar los 5 fallos del
   freno general contra el límite. El freno de 5 seguidos sigue para
   el resto de fallos (`stoppedReason:"consecutive_failures"`).
   Además `graph()` ya no reintenta ante 429/4/613 (solo ante 5xx):
   insistir contra el límite quema cuota de la app.
4. **Token-3 nuevo.** El token-2 se consumió en la corrida de las
   07:43 (sent 37); su hash se reemplazó en código y queda rechazado
   también para status. Consumo con el modelo asíncrono: el token se
   **reclama al aceptar el job**; si el job termina con `sent>0` queda
   consumido, si `sent:0` con errores/fallos (o el job explota) se
   libera para reintentar. Consultar el status con el mismo token
   sigue funcionando tras consumirse (el status verifica el hash, no
   el claim): es la llave para recuperar los `results` del job que
   disparó. Ritmo 3 s, `skipAuthorIds`, `results`, chequeo de
   respuestas públicas, `failureCodes`, `maxSends` y openers intactos.

Verificación fresca (2026-12-11 10:34 ET, orden del fundador
«verifica y contesta a los nuevos que falten» tras el cierre 09:05
ET: 87 autores, 2 enviados, 84 duplicados, 1 fallo -1 ya
respondido): **token-4 nuevo** de un solo uso (solo su hash en
código; token-3 consumido rechazado también para status) y status
sin `jobId` devuelve el último job. El disparo va con
`skipAuthorIds` del registro local (86 contestados): solo reciben
DM los autores nuevos que el motor en vivo no haya alcanzado.

Vía alterna programática: `POST /instagram/backfill` JSON
`{ token, openers, maxSends?, skipAuthorIds? }` con token de un solo uso
(responde `202 {jobId}`; el resumen agregado + `results` por autor se
recuperan en `GET /instagram/backfill/status?jobId=...` con header
`x-kelo-backfill-token`) (en código solo su hash SHA-256; tras una
corrida con envíos queda consumido y el hash se retira en PR posterior). `openers` mapea author_id → línea de apertura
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

## Códigos por video (orden del fundador, 2026-12-19)

Sistema tipo Rozzy montado sobre este mismo motor (sin ManyChat, $0):
cada reel tiene **una palabra código propia** y quien la comenta recibe
por DM **la lección completa de ese video**, tras el mismo follow gate.

- **Tabla:** `src/instagram/codigos.mjs` → `CODIGOS_POR_VIDEO`
  (una fila por video: `codigo`, `tema`, `url`, `pregunta`).
  Primera fila viva: **INON → «IN vs ON» →
  https://keloacademy.com/aprende/in-vs-on-en-ingles/**
  Segunda fila: **AINA → «Ainara» → https://youtu.be/CuQpuufHJYA**
  (el video completo de la bebé en YouTube; la fila trae `entrega`
  y los textos del robot lo nombran como video, no como lección).
- **Flujo:** comentario con el código (token completo, sin caso) →
  respuesta pública corta («Esa es la buena 👌 te mando la lección
  completa por DM…») → DM con botones y el gate nombrando la lección,
  **sin link** → la persona queda «pendiente de ese código» → al pulsar
  «Ya te sigo»: si sigue, DM con el link de LA lección + una pregunta
  fácil; si no sigue, se repite el gate de la lección; si Meta no da el
  dato, reintento fail-closed. El código también se acepta escrito
  directo por DM. Si un comentario trae código y «100», manda el código.
- **El flujo «100» → libro no se toca** y convive: sin código pendiente,
  «Ya te sigo» entrega el libro como siempre.
- **Medición:** cada disparo y cada entrega se registra en el log de
  Render como línea JSON `[instagram-codigos] {"evento":"disparo"|
  "leccion_entregada","codigo","tema","fecha","usuario"}`. Contar por
  código = saber qué video convierte.
- **Verificación:** `GET /instagram/health` incluye `"codigos":["INON",…]`
  con la tabla activa servida.
- **Límites honestos:** el pendiente por persona vive en memoria del
  proceso (un reinicio de Render lo olvida; la persona repite su código
  y listo, sin castigo). El backfill manual sigue siendo solo de «100»:
  los códigos anteriores al despliegue no se contestan solos.
- **Pruebas:** `node --test tests/instagram-100-gate.test.mjs` (sección
  «códigos») y `node scripts/simular-codigos.mjs` (transcripción de
  ambos flujos sin enviar nada).
- **Añadir un video:** ver el documento operativo
  `SISTEMA-CODIGOS-POR-VIDEO.md` (carpeta kelo-robot-instagram del
  workspace): crear su página desde la plantilla publicada, elegir su
  código, añadir la fila y desplegar.

## Directos (live_comments, 2026-12-22)

Quien comente «100» / «cien» (o un código por video, p. ej. `INON`)
**durante un directo** de @keloacademy recibe el mismo flujo que en un
reel, con una sola diferencia de canal:

- Meta entrega los comentarios del directo por el campo webhook
  `live_comments` (mismo shape que `comments`). `handlePayload` lo
  acepta y lo rutea al mismo manejo (`handleComment` con `live: true`),
  así valen las mismas keywords y los mismos códigos por video.
- **No se manda respuesta pública** al comentario en vivo: el endpoint
  de replies puede fallar en comentarios live y ensucia el chat del
  directo. Solo sale el *private reply* por DM con el follow gate
  (botones «Ver perfil» / «Ya te sigo 👍», sin link; el link del libro
  solo tras verificar el follow, igual que siempre).
- El private reply a un comentario de un Live **solo lo permite Meta
  mientras el directo está en vivo**: por eso el envío es inmediato al
  llegar el webhook (el motor ya procesa al instante, en segundo plano
  tras responder 200). Si el directo ya terminó, ese DM ya no puede
  salir por esta vía.
- Medición: el resultado lleva `live: true` / `source: 'live'`, el log
  `[instagram-gate]` registra `evento: 'live_comment'` y los códigos
  registran `via: 'live'` en `[instagram-codigos]`. El dedupe por
  comment id aplica igual: un «100» repetido no duplica el DM.
- Suscripción: `subscribeGateWebhooks` pide
  `comments,live_comments,messages,messaging_postbacks`, y el servicio
  intenta re-suscribirse solo al arrancar (`resubscribeOnMount` en
  `server.mjs`, best-effort: si falla solo queda en el log, nunca rompe
  el arranque).

### Paso de panel que puede faltar (único paso manual posible)

En el **Meta App Dashboard** (app KeloSoftware → Instagram → *API setup
with Unified login* → *Configure webhooks*) el campo **`live_comments`
debe estar seleccionado/suscrito** además de `comments`, `messages` y
`messaging_postbacks`. Si la re-suscripción de la cuenta al arrancar
devuelve error porque ese campo no está habilitado en el panel, ese
seleccionar `live_comments` en el panel es el único paso manual que
queda; el resto (código, deploy y re-suscripción) es automático.

## Reglas de Meta que el motor respeta

- **Un solo private reply por comentario**, dentro de **7 días**; los
  follow-ups solo si la persona responde/toca, dentro de **24 h**.
- El chequeo `is_user_follow_business` solo es válido tras mensaje/tap de
  la persona (el comentario solo no da consentimiento). Por eso el gate va
  en el DM y el chequeo al tocar «Ya te sigo».
- Firma `X-Hub-Signature-256` validada con el app secret; firma inválida
  = 403. Dedupe por comment/message ID contra reintentos de Meta (36 h).
- Límite Meta: 750 private replies/hora por cuenta, más el límite de
  aplicación (código 4). El motor reintenta envíos solo ante 5xx con
  backoff corto (2 s, 10 s, 30 s); ante rate limit (429/4/613) no
  reintenta y el backfill detiene la corrida de inmediato. En un pico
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
