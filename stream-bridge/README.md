# KELO Stream — puente multistream

Subes un video una vez (o sales con la cámara de tu teléfono) y sale **a la
vez** en varios canales de YouTube, Facebook, TikTok e Instagram. Kick queda
para la fase final (visible en la pantalla, deshabilitado en v1).

## Todo de un botón (v2)

1. En tu PC: descarga `INSTALAR-KELO-STREAM.bat` (botón en el CRM → KELO
   Stream), doble clic. Se instala solo, crea el acceso «KELO Stream» en el
   Escritorio, arranca con Windows y abre el panel con un **código QR**.
2. Escanea el QR con la cámara del iPhone: entras ya emparejado, sin
   escribir IP ni códigos.
3. Primera vez: sube tu video y conecta tu destino tocando YouTube o
   Facebook (se abre la página exacta de tu clave; la pegas una vez y queda
   guardada cifrada para siempre).
4. Después, siempre igual: abrir → botón enorme **SALIR EN VIVO** → en vivo.
   Video y destinos quedan recordados; todo lo demás vive en «Ajustes».

## Cola viva (v3) + pantalla protegida (v2.1)

Con varios videos en la emisora suenan en **bolsa aleatoria**: se mezclan,
pasan todos antes de repetir ninguno y al remezclar el último no sale de
primero. En el panel ves **AHORA / SIGUIENTE / En cola**.

**Prioridad de estreno 🔥:** el video nuevo sale más veces para ganar el
impulso del principio. Según su `fecha` (entrada/publicación): primeras
72 h **×3** por vuelta, días 4-7 **×2**, después ×1; sin fecha = ×1.
Nunca suena el mismo dos veces seguidas. Un estreno (<72 h) que entra a la
bolsa en pleno directo pasa a sonar **de siguiente** una vez, sin cortar el
actual. En el panel se ve el chip «🔥 impulso ×3/×2».

**Capa de pantalla (tipo OBS):** encima del video salen un banner
vino/dorado con el título del episodio que suena («ESTRENO · Video completo
en YouTube» si está en impulso) y una tarjeta QR «Escanea · video completo»
abajo a la derecha, sin tapar caras, avatar ni subtítulos. El QR apunta al
video en impulso con enlace, si no al que suena, y si no hay enlace, al
canal de YouTube. Cambia sola con cada episodio, sin reiniciar el directo;
si la capa falla, se emite sin ella. Interruptor en Ajustes → «Capa de
pantalla: QR + banner» (encendida por defecto), con el destino del QR
visible en el panel.

**Modo audiencia 🎮 (Muse interactúa):** apagado por defecto; se enciende
con un comando de Muse por el manifiesto (`{"tipo":"audiencia",
"accion":"activar","duracion_min":60}`, también `reto_ahora`,
`votacion_ahora`, `anunciar`, `meta`, `desactivar`) o con el botón del
panel, y se apaga solo al cumplir la duración o al detener el directo.
Reto de la frase A/B (32 retos de situaciones USA, cuenta atrás en
pantalla, puntos por acierto y rapidez, ranking de la noche), votación de
la próxima historia (la ganadora va de siguiente), comandos `!nuevo`
`!libro` `!curso` `!puntos` `!ranking` `!apoyo`, alertas de apoyo
(seguidor/sub/sub regalada/KICKs/raid/propina) con tono corto y saludo con
voz del sistema si el mensaje pasa moderación y llega al mínimo, barra de
meta, top supporter y tren de impulso. Sin apuestas ni premios
monetarios; el cobro no pasa por KELO (enlace de propinas configurable;
subs y KICKs por Kick). Chat/eventos enchufables y conformes: conector
oficial de Kick preparado (app Developer + bot por variables de entorno
`KELO_KICK_CLIENT_ID`/`KELO_KICK_BOT_TOKEN` en la PC, nunca en el repo;
sin credencial no lee ni escribe y el panel lo dice), webhook de eventos
`POST /api/audiencia/evento` solo con `KELO_AUDIENCIA_WEBHOOK_SECRET`, e
inyector de prueba en el panel («probar como si el chat dijera…»).

Meter un video nuevo **sin apagar el directo** (súbelo en Ajustes y, en la
tarjeta de la emisora en vivo, elige el video y toca un botón):

- **⚡ Ponerlo ahora** — corta el que suena y entra ya, con keyframe limpio.
  El video cortado vuelve a la bolsa para sonar entero más tarde.
- **Ponerlo de siguiente** — entra en cuanto acabe el actual.
- **Añadir a la cola** — entra en la mezcla aleatoria de esta ronda.

En los tres casos el codificador y los destinos **no se reinician**: solo
cambia el alimentador que decodifica cada video, así el directo, el chat y
los espectadores ni se enteran. Todo video metido queda en la emisora para
las rondas siguientes. API: `POST /api/stations/:id/videos`
`{videoId, mode: "ahora"|"siguiente"|"cola"}`.

**Pantalla protegida:** mientras transmites, la PC no apaga la pantalla ni
se duerme (Windows/macOS); al detener, se suelta solo. Se ve el aviso verde
en el panel.

## Los 3 modos (honesto)

| Modo | Qué pasa |
|---|---|
| **PC encendida (gratis, empezar aquí)** | Tu PC Windows es el servidor y tu iPhone el control remoto. Multistream completo: video en bucle o cámara del teléfono, a todos los destinos que aguanten tu equipo y tu subida. |
| **PC apagada** | Sin puente encendido, el teléfono solo puede salir a **1 sitio a la vez** con la app nativa de cada plataforma. O despiertas la PC desde el teléfono (Wake-on-LAN, abajo) y el puente arranca solo. |
| **Servidor futuro (escalado)** | El mismo código en un VPS siempre encendido (~$5–12/mes, 2 vCPU/4 GB). Tu teléfono manda su señal al servidor y sale a todos a la vez, sin PC. Render gratis no sirve de motor (0,1 CPU y se duerme). |

Las claves de transmisión se guardan **solo en tu PC/servidor, cifradas**
(AES-256-GCM), nunca vuelven al navegador (solo últimos 4 caracteres) ni
salen en logs. Cada **emisora** es una transmisión: fuente (video o cámara
del teléfono), formato horizontal/vertical 1080p o 720p, bucle, duración
máxima (11 h 55 min para que el directo de YouTube quede archivado) y los
destinos marcados. Varias emisoras a la vez si el equipo aguanta. Si un
destino cae, reintenta solo sin tumbar a los demás.

## Modo PC Windows (gratis)

1. Instala Node LTS si no lo tienes: https://nodejs.org/es/download
2. Doble clic en **`INICIAR-KELO-STREAM.bat`**. La primera vez descarga
   ffmpeg solo y genera tu token/secreto/código de emparejamiento.
3. La primera vez Windows puede pedir **permiso de firewall para Node**:
   pulsa «Permitir acceso» (si no, el iPhone no podrá entrar).
4. La ventana muestra la dirección (`http://192.168…:8787`) y un código de
   6 dígitos. Ábrela en Safari en tu iPhone (mismo WiFi) y empareja.
5. Deja la PC **enchufada y sin dormir** mientras transmites (el lanzador
   pregunta si quieres evitar el sueño y si quieres que arranque solo al
   encender Windows; nada se cambia sin que tú lo actives).
6. En el panel: **Medir mi equipo** te dice en claro cuántos sitios aguanta
   tu PC y tu subida. Empieza con 1 destino y sube desde ahí.

### Despertar la PC desde el teléfono (Wake-on-LAN)

- PC conectada por **cable** de red (por WiFi casi nunca funciona).
- Activa Wake-on-LAN en la BIOS/UEFI y en Windows (Administrador de
  dispositivos → tu tarjeta de red → Administración de energía → «Permitir
  que este dispositivo reactive el equipo»).
- En el iPhone, una app gratuita de Wake-on-LAN con la MAC de tu PC, en el
  mismo WiFi. Al despertar, si activaste «arrancar solo», el puente se
  enciende solo y ya puedes transmitir desde el teléfono.

## Medidor de fuerza

Botón «Medir mi equipo» (y medición automática al primer arranque):
núcleos/RAM + benchmark real de codificación ffmpeg al perfil elegido
(velocidad ×tiempo-real) + tu subida a internet (la escribes desde
speedtest.net; el puente no puede medir tu subida real desde dentro).
Veredicto en claro, ej.: «Tu equipo aguanta Horizontal 1080p en 3 sitios a
la vez. Para más sitios, baja a 720p». La cuenta: se codifica una vez por
emisora; cada destino extra gasta sobre todo subida (~4,7 Mbps en 1080p,
~2,6 en 720p, con margen). Si marcas más destinos de los que aguantas, el
panel avisa antes de iniciar; puedes forzar bajo tu responsabilidad.

## Directo desde el teléfono

Con el puente encendido: crea una emisora con fuente «Cámara de este
teléfono», marca destinos y pulsa «Salir en vivo con mi cámara». El iPhone
manda cámara/micrófono al puente (MediaRecorder por WebSocket) y el puente
reparte a todos los destinos. Nota: la cámara del navegador exige contexto
seguro en algunos casos; si Safari la bloquea en red local, la vía es el
servidor con HTTPS. Probado localmente con fuente simulada; pendiente
verificación en iPhone real.

## ¿Video grabado solo desde el teléfono, sin PC?

- **Restream gratis** (navegador del teléfono): puente prestado, 2 canales,
  720p en Studio, con marca Restream; subes/reproduces el video en Studio.
- **Premiere de YouTube:** subes el video desde el teléfono y se estrena
  como si fuera directo con chat; no es directo, pero cumple para grabados.
- **Captura de pantalla** (app tipo Larix Screencaster): video a pantalla
  completa hacia YouTube por RTMP; truco con calidad/audio limitados en iOS.
- Con el puente encendido, la vía es **subir el video al puente** y que él
  lo transmita en bucle: Safari no permite de forma fiable reproducir un
  video del teléfono y enviarlo en directo sin subirlo.

## Cómo sacar la clave de cada plataforma

- **YouTube (por canal):** YouTube Studio → Crear → Emitir en directo →
  pestaña *Stream*: URL (`rtmp://a.rtmp.youtube.com/live2`) y clave. Un
  destino por canal. Canal nuevo: YouTube puede tardar hasta 24 h en
  habilitar el directo.
- **Facebook:** Live Producer → crear video en vivo → «Usar clave de
  transmisión»: URL (`rtmps://live-api-s.facebook.com:443/rtmp`) y clave.
  La clave caduca si no se usa.
- **TikTok:** solo cuentas con acceso RTMP (TikTok Live Center web →
  iniciar LIVE entrega URL y clave). Si no aparece, tu cuenta aún no puede
  recibir señal externa; no hay atajo oficial.
- **Instagram:** solo cuentas con **Live Producer** habilitado
  (instagram.com → crear → directo). Si no aparece, no está habilitado.
- **Kick:** fase final, deshabilitado en v1.

## Escalar a servidor (Docker, mismo código)

1. VPS Ubuntu (2 vCPU/4 GB, orden $5–12/mes; 4 vCPU si codificas 2
   emisoras a la vez). Instala Docker: `curl -fsSL https://get.docker.com | sh`
2. Copia esta carpeta, crea `.env` desde `.env.example`
   (`openssl rand -hex 32` para cada valor; no cambies `STREAM_SECRET`
   después o las claves guardadas dejarán de leerse).
3. `docker compose up -d --build` y comprueba `curl localhost:8787/health`.
4. Ponlo tras HTTPS con tu dominio (Caddy/nginx → puerto 8787). Sin HTTPS
   el token viajaría en claro.
5. La página del CRM (`site/stream/`) funciona completa contra esa URL
   HTTPS; en modo PC local es lanzador/instrucciones + modo PC apagada.

## Límites honestos

- TikTok/Instagram no dan clave a todas las cuentas. YouTube/Facebook sí.
- Un formato por emisora: horizontal + vertical a la vez = dos emisoras.
- Sin puente encendido no hay multistream desde el teléfono: 1 sitio nativo.
- Subida máxima por video: 4 GB (`STREAM_MAX_UPLOAD_MB`).
- Seguridad: token/código de emparejamiento con bloqueo tras 5 fallos,
  CORS solo `https://kelffren.github.io` (+localhost dev), destinos en red
  privada bloqueados, claves cifradas y redactadas en logs.

## Desarrollo y pruebas

```bash
node --test                 # tests unitarios (sin dependencias)
node smoke-cola-viva.js     # smoke real: 3 horizontales + 4º en caliente (destino local)
node src/server.js          # genera config en data/ al primer arranque
```

`STREAM_ALLOW_LOCAL=1` permite destinos `127.0.0.1` **solo para pruebas
locales**; nunca en el servidor real.

## Muse controlador (envíos sin subir a mano)

Muse es el controlador: publica envíos en un manifiesto fijo del repo,
`https://kelffren.github.io/KeloSoftware/stream/cola-muse.json`, y el puente
en la PC lo consulta cada 60 s y descarga solo. Sin túneles, sin cuentas
nuevas, sin secretos compartidos: solo HTTPS saliente. Se apaga con
`STREAM_MUSE_BRIDGE=0`; intervalo con `STREAM_MUSE_POLL_MS`.

```json
{"version":1,"items":[
  {"id":"único","tipo":"video","nombre":"Ep3 apartamento.mp4",
   "url":"https://…/ep3.mp4","sha256":"…","modo":"bolsa",
   "fecha":"2026-12-13T15:00:00Z"},
  {"id":"único-2","tipo":"comando","accion":"iniciar"}
]}
```

- `modo`: `bolsa` entra a la bolsa aleatoria sin repetir, `siguiente` entra
  al acabar el video actual, `ahora` corta y entra ya (cola viva v3).
- `fecha` (opcional, ISO): entrada/publicación del episodio; fija su peso
  🔥 en la bolsa y se guarda en la biblioteca. Sin fecha = ×1.
- `titulo` y `youtube` (opcionales): título y URL del video en YouTube para
  el banner y el QR de la capa de pantalla. Solo se aceptan enlaces
  https de youtube.com/youtu.be.
- `tipo:"actualizar"` con `objetivo` = id del envío de video original:
  completa `titulo`/`youtube`/`fecha` de un video ya en la biblioteca (p. ej.
  al publicarse en YouTube) sin duplicarlo en la bolsa, y reaplica la capa
  en caliente si está en vivo.
- `accion`: `iniciar` / `detener` sobre la emisora rápida. `calidad` con
  `valor` `horizontal` / `horizontal720` / `vertical` / `vertical720` cambia
  el perfil de la emisora activa, lo recuerda y, si está en vivo, reinicia la
  salida rápido conservando destinos y bolsa.
- Idempotente por `id`: los vistos se guardan en la BD del puente y un id se
  ejecuta una sola vez aunque el manifiesto lo repita.
- Solo HTTPS (manifiesto y video), máx 2 GiB por video, y si viene `sha256`
  y no cuadra, el archivo se rechaza y queda registrado, no se añade.
- El panel enseña el estado: «🤖 Muse puede enviarte videos · último envío…».

## Autoactualizador (sin descargar nada a mano)

KELO Stream se actualiza solo: al arrancar y cada 6 horas pregunta a GitHub
si hay versión nueva en `main`, descarga solo los archivos que cambiaron,
los verifica, guarda copia de los anteriores en `data/.update-backup/` y se
reinicia solo. Ya no hay que re-descargar el instalador para cada arreglo.

- Nunca toca `data/` (tus claves, videos y ajustes) ni `tools/` (ffmpeg).
- Nunca actualiza en mitad de un directo: espera a que acabe.
- Sin internet o si algo falla, sigue con la versión actual y lo dice en la
  ventana del puente. Sin callejones.
- En el panel, Ajustes → Actualizaciones: versión, último chequeo y botón
  «Buscar actualización» para forzarlo al momento.
- Se apaga con `STREAM_AUTOUPDATE=0`; intervalo con
  `STREAM_UPDATE_INTERVAL_MS`. En Linux/dev sin el .bat, al actualizar el
  proceso sale con código 75: relánzalo con tu gestor habitual.
