# BufferMuse — nuestro propio Buffer (Instagram, Threads, Facebook, YouTube)

**Qué es:** el programador propio de KELO, gratis, con APIs oficiales.
Un video se encola una vez y sale en Instagram Reels, Threads, Facebook
Page Reels y YouTube Shorts, cada canal con su copy y su horario, sin la
cola de 10 por canal de Buffer. **TikTok no entra**: su API exige una
auditoría para publicar en público y rechaza herramientas internas, así
que TikTok sigue en Buffer por ahora.

**Estado:** código construido y probado con mocks (12/12). **Inerte** hasta
que completes los pasos de abajo: sin env vars cada canal se reporta no
configurado en `GET /publish/health` y no se publica nada. No toca
ManyMuse, PvP, login ni la cola actual de Buffer (12–14 dic intacta).

- Código: `src/publish/buffermuse.mjs` · Montaje: `server.mjs`
- Tests: `node --test tests/buffermuse.test.mjs`
- Salud: `https://kelo-software-inbox.onrender.com/publish/health`
- Panel: `https://kelo-software-inbox.onrender.com/publish/panel`
- Cola SQL: `docs/sql/kelo_publish_queue.sql`

## Por qué no hay que esperar aprobación de nadie

Es el mismo truco de ManyMuse: publicamos en **nuestras propias cuentas**
con rol en nuestra app, y eso en Meta es *Standard Access* (sin App
Review). En Google, la app OAuth es solo para tu canal. La revisión solo
haría falta si algún día vendemos esto a otros creadores.

## Pasos del fundador (en orden, ~30–45 min en total)

Ningún secreto va por chat. Todo se pega directo en Meta/Google/Render.

### 1. Supabase (2 min) — la cola persistente
Supabase → SQL Editor → pegar y ejecutar `docs/sql/kelo_publish_queue.sql`.
Sin esto la cola vive en memoria y un reinicio de Render la olvida
(health lo avisa con `queue:"memory"`).

### 2. Instagram (5 min) — añadir permiso de publicación
En https://developers.facebook.com/apps → app **KeloSoftware** (la misma
de ManyMuse, no crear otra) → caso de uso **Administrar mensajes y
contenido en Instagram** → Permisos → añadir el permiso de publicación
que ofrezca tu configuración:
- Unified Login (la nuestra): **`instagram_content_publish`**
  (junto a `instagram_basic`, que ya está).
- Si el panel mostrara la ruta Instagram Login, el nombre es
  `instagram_business_content_publish`. Añade el que aparezca; debe quedar
  «Ready for testing» / Standard Access, sin enviar a revisión.

Después hay que **regenerar el token** para que incluya el permiso nuevo:
repite el inicio de sesión de ManyMuse (la URL de login de Meta que ya
usaste, callback `/instagram/callback`) aprobando los permisos. El token
nuevo queda sellado en el servidor y sirve para ManyMuse y BufferMuse.
⚠️ El token actual de ManyMuse NO trae permiso de publicación: sin este
paso, Instagram rechazará publicar (pero ManyMuse seguirá funcionando).

### 3. Threads (10 min) — caso de uso + tester
Misma app KeloSoftware → Añadir casos de uso → **Threads API** →
permisos `threads_basic` y `threads_content_publish` → Roles → añadirte
como **Threads Tester** y aceptar la invitación en Threads
(Configuración → Permisos de sitios web). Copia el **Threads App ID** y
**Threads App Secret** (son distintos del App ID principal) a Render
como `THREADS_APP_ID` / `THREADS_APP_SECRET`, y tu ID numérico de
Threads como `THREADS_USER_ID`. Con eso, conectar es un clic: pide a
Muse la URL de conexión (`POST /publish/threads/auth-url`) o pega un
token largo generado en el panel como `THREADS_ACCESS_TOKEN`.
El token largo dura 60 días y BufferMuse lo refresca solo.
Nota: hoy la cuenta es @psb_bronx; si quieres marca KELO en Threads,
eso se decide aparte (el código no depende del nombre).

### 4. Facebook Page (10 min) — primero identificar la página
Falta confirmar qué página KELO existe y que eres admin con tarea de
crear contenido (la vez pasada la lista salió vacía). En la app
KeloSoftware añade el caso de uso de Páginas con permisos
`pages_show_list`, `pages_read_engagement` y `pages_manage_posts`,
genera un **Page Access Token** de la página KELO (Graph API Explorer o
configuración de token de sistema) y pega en Render `FACEBOOK_PAGE_ID`
y `FACEBOOK_PAGE_ACCESS_TOKEN`. Hasta entonces este canal queda
apagado sin afectar a los demás.

### 5. YouTube (10 min) — proyecto Google + OAuth
1. https://console.cloud.google.com → crear proyecto `kelo-buffermuse`.
2. APIs y servicios → Biblioteca → habilitar **YouTube Data API v3**.
3. Pantalla de consentimiento OAuth → Externa → nombre `BufferMuse`,
   tu correo → **Publicar la app (pasar a producción)**. Esto es clave:
   en modo «Testing» Google expira el acceso a los 7 días; en producción
   sin verificar solo verás tú una pantalla de aviso y el acceso queda
   permanente (límite de 100 usuarios, nos sobra).
4. Credenciales → Crear credenciales → ID de cliente OAuth → Aplicación
   web → URI de redirección autorizada, exacta:
   `https://kelo-software-inbox.onrender.com/publish/youtube/callback`
5. Pegar en Render `YOUTUBE_CLIENT_ID` y `YOUTUBE_CLIENT_SECRET`.
6. Pedir a Muse la URL de conexión (`POST /publish/youtube/auth-url`),
   abrirla, autorizar con la cuenta del canal «kelo english». El refresh
   token queda sellado en el servidor, nunca por chat.
Cuota gratuita: 100 subidas/día; necesitamos 8–10.

### 6. Render (5 min) — variables y deploy
Servicio `kelo-software-inbox` → Environment. Ya existen `ADMIN_KEY`,
`SUPABASE_*` e `INSTAGRAM_*` (ManyMuse). Añadir solo las nuevas que
apliquen: `THREADS_APP_ID`, `THREADS_APP_SECRET`, `THREADS_USER_ID`,
`FACEBOOK_PAGE_ID`, `FACEBOOK_PAGE_ACCESS_TOKEN`, `YOUTUBE_CLIENT_ID`,
`YOUTUBE_CLIENT_SECRET`. Opcionales: `PUBLISH_TICK_SECRET` (secreto
distinto solo para el cron), `YOUTUBE_CATEGORY_ID` (def. 27 Education).
Guardar y **Manual Deploy** del commit que Muse te indique tras el merge.

### 7. Despertador gratis (5 min) — el scheduler
Render free duerme sin tráfico; el tick hay que despertarlo desde fuera:
- Opción A: https://cron-job.org (gratis) → cada 5 min →
  `POST https://kelo-software-inbox.onrender.com/publish/tick` con
  header `x-publish-secret: <PUBLISH_TICK_SECRET o ADMIN_KEY>`.
- Opción B: GitHub Actions con cron en un repo privado, mismo POST.
YouTube se sube hasta 6 h antes y queda privado con `publishAt`, así que
sale a su hora exacta aunque el tick llegue tarde; los demás canales
publican en el primer tick tras su hora (precisión ≈ intervalo del cron).

## Cómo se usa

Panel: `/publish/panel` (pide el secreto admin, queda solo en tu pestaña).
O por API (lo que usará Muse al decir «publícalo en todos lados»):

```http
POST /publish/queue
x-publish-secret: <ADMIN_KEY>
{
  "videoUrl": "https://…/video.mp4",
  "videoHash": "<hash del archivo, opcional pero recomendado>",
  "scheduledAt": "2026-12-15T13:00:00Z",
  "aiGenerated": true,
  "channels": {
    "instagram": { "caption": "… #ingles" },
    "threads":   { "caption": "…" },
    "facebook":  { "caption": "…" },
    "youtube":   { "title": "…", "description": "…", "tags": ["ingles"] }
  }
}
```

- El video debe estar en una **URL pública https** (Meta lo descarga;
  YouTube lo descarga el servidor, tope 300 MB).
- Anti-duplicados: mismo `videoHash` (o misma URL) + canal = no se
  encola dos veces. Para repostear a propósito: `"force": true`.
- Cada canal puede llevar su propio `scheduledAt`.
- Fallos: reintento automático 1 min → 5 min → 15 min → 1 h (máx. 5);
  errores de permiso/validación quedan `failed` con el motivo en la cola.
- Al publicar se guarda `permalink` verificado por canal.

## Primera prueba segura (sin duplicar Buffer)

1. Elige un video que **no** esté en la cola de Buffer 12–14 dic.
2. Encola solo Threads con hora inmediata y corre el tick: debe salir
   publicado con su enlace en `/publish/queue`.
3. Repite con Instagram, luego YouTube (revisa que el Short quede
   programado en YouTube Studio), y Facebook cuando la página esté lista.
4. Recién entonces se apaga Buffer para esos canales y TikTok queda solo
   ahí hasta resolver su auditoría.

## Límites honestos

- Instagram: 100 publicaciones API/24 h por cuenta. Threads: 250/24 h.
  Facebook Reels: 30/24 h por página. YouTube: 100 subidas/día. Todo
  muy por encima de nuestro ritmo de 8–10 videos/día.
- Sin stickers ni música de la biblioteca de Instagram vía API (igual
  que Buffer: el audio va quemado en el video, como ya producimos).
- Si Meta/Google cambian permisos, el error queda registrado en la cola
  con el mensaje de la plataforma; nada se publica a medias en silencio.

## Valor / coste / KPI (registro del módulo)

Comprador: el fundador (distribución KELO Academy). Valor: cola ilimitada
propia, copy nativo y verificación de enlaces para la meta de volumen
(8–10 videos/día × lugares); elimina el límite de 10/canal de Buffer.
Coste: $0/mes (Render/Supabase actuales + APIs oficiales gratuitas).
KPI: publicaciones/día por canal sin duplicados y % con permalink
verificado. Constitucional: herramienta interna gratuita, sin cambio de
acceso ni precios para alumnos.
