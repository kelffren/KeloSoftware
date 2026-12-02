<div align="center">

[English](README.md) · **Español**

<img src="docs/screenshots/hero-office.png" alt="Open Office For All: una oficina virtual en pixel art con recepción, escritorios de equipo, salas pequeñas y un jardín" width="100%">

# 🌍 Open Office For All

**Una oficina virtual libre y de código abierto para todos los equipos del mundo.**

### [🌐 openofficeforall.app](https://openofficeforall.app)

[![Sitio web](docs/badges/website.svg)](https://openofficeforall.app)
[![Licencia MIT](https://img.shields.io/badge/licencia-MIT-2ea44f?style=for-the-badge)](LICENSE)
[![CI](https://img.shields.io/github/actions/workflow/status/VictorSandovalDev/OpenOfficeForAll/ci.yml?branch=main&style=for-the-badge&label=pruebas)](https://github.com/VictorSandovalDev/OpenOfficeForAll/actions/workflows/ci.yml)
[![Node](https://img.shields.io/badge/node-%E2%89%A5%2022-5fa04e?style=for-the-badge&logo=node.js&logoColor=white)](#-inicio-rápido)
[![React 19](https://img.shields.io/badge/react-19-149eca?style=for-the-badge&logo=react&logoColor=white)](#%EF%B8%8F-arquitectura)
[![Autoalojado](https://img.shields.io/badge/tus%20datos-tu%20servidor-f5a623?style=for-the-badge)](#-hecho-para-todo-el-mundo)
[![Patrocinar](docs/badges/patrocinar.svg)](https://github.com/sponsors/VictorSandovalDev)
[![Ko-fi](docs/badges/ko-fi-es.svg)](https://ko-fi.com/victorsandovaldev)

[🌐 Sitio web](https://openofficeforall.app) · [Por qué](#-por-qué-open-office-for-all) · [Inicio rápido](#-inicio-rápido) · [Funciones](#-funciones) · [Arquitectura](#%EF%B8%8F-arquitectura) · [Hoja de ruta](#%EF%B8%8F-hoja-de-ruta)

</div>

---

## ✨ Por qué Open Office For All

Los equipos remotos merecen un lugar donde *estar juntos*, no solo una lista de videollamadas. Open Office For All recrea la sensación de una oficina real en un acogedor mundo de píxeles: acércate a un compañero, siéntate en tu escritorio, entra en una sala de reuniones y cierra la puerta. Sin suscripciones, sin límite de puestos y sin depender de ningún proveedor. **Ejecútalo en tu propio equipo, en cualquier país y en cualquier idioma.**

El proyecto es una recreación fiel e independiente de la experiencia de las oficinas virtuales modernas. Está inspirado en Gather 2.0, no tiene relación con esa empresa y está hecho para que cualquiera pueda estudiarlo, alojarlo y mejorarlo.

---

🌐 **Sitio web:** [openofficeforall.app](https://openofficeforall.app), con un rincón jugable de la oficina en la portada.

## 🚀 Inicio rápido

```sh
git clone https://github.com/VictorSandovalDev/OpenOfficeForAll.git
cd OpenOfficeForAll
npm ci
npm run dev
```

Abre **http://127.0.0.1:5173**, escribe tu nombre y entra. Abre una segunda pestaña con otro nombre para ver la presencia, el chat y las reuniones funcionando a la vez. Ambas pestañas comparten la oficina cuando la dirección tiene el mismo valor de `?room=`.

> Necesita Node.js 22.18 o superior (comprobado con la versión 26.8). El servidor de tiempo real escucha en 127.0.0.1:3001.

**Ponla en internet para tu equipo:** la [guía de despliegue](docs/DEPLOY.es.md) configura HTTPS, clave de invitación, decoración solo para administradores y un servidor TURN con un solo `docker compose up`.

---

## 🧭 Funciones

<table>
<tr>
<td width="50%" valign="top">

### 🏢 Una oficina de verdad

Un mundo de 52 × 50 baldosas con recepción, escritorios de equipo, cinco salas de reunión, salas pequeñas y un jardín con estanque. Las paredes, las puertas, 203 muebles y 58 asientos están exactamente donde los pondría una oficina real, con el mismo modelo de colisiones.

</td>
<td width="50%" valign="top">

### 🚶 Muévete como si estuvieras allí

Flechas o WASD, Shift para ir más rápido y clic para caminar con rutas que respetan paredes y muebles. Haz clic en una silla o pulsa **E** para sentarte; el brazo de la silla queda delante de ti y los muros te ocultan cuando pasas detrás.

</td>
</tr>
<tr>
<td valign="top">

### 🔒 Salas de reunión que funcionan como tales

Pasa el ratón sobre una sala para ver su nombre y haz clic para abrir su tarjeta. **Iniciar reunión** te lleva a la silla más cercana a la mesa y las puertas se cierran. Si bloqueas la sala aparece un candado rojo en cada puerta. Comparte un enlace (`?meeting=<sala>`) que sienta a los invitados al llegar y cambia el nombre de la sala desde la tarjeta.

<img src="docs/screenshots/meeting-locked.png" alt="Una sala de reunión bloqueada con las puertas cerradas y candados rojos" width="100%">

</td>
<td valign="top">

### 🎬 Vista de reunión completa

Cambia entre la oficina y una vista de reunión a pantalla completa: los participantes en mosaico con su cámara o su inicial, y paneles laterales con el chat de la reunión, las personas de la sala y los detalles.

<img src="docs/screenshots/meeting-view.png" alt="La vista de reunión con tres participantes y los detalles de la reunión" width="100%">

</td>
</tr>
<tr>
<td valign="top">

### 💬 Canales y mensajes directos

Chat al estilo de Slack: `#general`, `#social` y los canales que crees, mensajes directos privados, @menciones, formato (negrita, cursiva, listas, código, enlaces), borradores y avisos de no leídos. El historial se guarda en tu servidor. El chat cercano sigue llegando solo a quienes están a tu alrededor.

<img src="docs/screenshots/chat-channels.png" alt="El canal general con mensajes con formato, la lista de canales y la oficina en una esquina" width="100%">

</td>
<td valign="top">

### 📅 Calendario y actividad

Un calendario semanal compartido por toda la oficina. Programa una reunión en una sala y todos la ven; **Unirse** te sienta en esa sala. La actividad reúne menciones, mensajes directos y reuniones que están por empezar.

<img src="docs/screenshots/calendar.png" alt="El calendario semanal con una reunión programada y sus detalles" width="100%">

</td>
</tr>
<tr>
<td valign="top">

### 🛋️ Decora todo

Un catálogo de **81 objetos en 251 orientaciones**: escritorios, sillas, sofás, plantas, estanterías, lámparas y tecnología. Coloca, arrastra, gira (**R**), elimina y deshaz (**⌘ Z**), también los muebles originales. Lo que dejas sobre un escritorio queda encima, y el servidor valida cada colocación para que nadie quede atrapado.

<img src="docs/screenshots/decorator.png" alt="El decorador con su catálogo, la cuadrícula y el aviso de modo edición" width="100%">

</td>
<td valign="top">

### 🧑‍🎨 Un avatar a tu medida

Elige un cuerpo masculino o femenino y después el color de piel, pelo, ropa y zapatos, gafas, sombreros, auriculares y vello facial. El pixel art conserva su sombreado en todas las poses y al caminar, y todos ven tu aspecto. Indica tu estado (Activo, Ocupado, Ausente) y un mensaje corto.

<img src="docs/screenshots/avatar-editor.png" alt="El editor de avatar con categorías, opciones y vista previa" width="100%">

</td>
</tr>
<tr>
<td valign="top">

### 🗂️ Espacios para cada equipo

Crea todos los espacios que necesites, cada uno con su nombre, su mapa, sus personas, su chat, su calendario y sus escritorios. Los espacios nuevos salen como copia de tu oficina diseñada. El panel muestra los visitados, los que creaste y todos los del servidor, con quién está dentro ahora.

<img src="docs/screenshots/dashboard.png" alt="El panel de espacios con tarjetas de mapa, pestañas y buscador" width="100%">

</td>
<td valign="top">

### 🪑 Escritorios, concentración y vista general

Entra a un escritorio para reclamarlo o asignárselo a alguien; ⌘ / Ctrl D te devuelve al tuyo. Las cuatro oficinas de arriba cierran su puerta mientras te concentras: los demás tocan y tú les dejas pasar. Aléjate con la rueda y la oficina pasa a una vista limpia de salas y personas.

<img src="docs/screenshots/desk-menu.png" alt="La etiqueta del escritorio con su menú para reclamarlo o asignarlo" width="100%">

</td>
</tr>
<tr>
<td valign="top" colspan="2">

### 🎵 Reuniones para todo el equipo

Conecta un servidor de medios [LiveKit](https://livekit.io) opcional y las salas de reunión pasan a usarlo: cada persona envía su cámara una sola vez, así que una reunión de veinte va tan fluida como una de dos. Las conversaciones por cercanía siguen siendo entre pares. Dentro de una sala cualquiera puede poner **música tranquila para todos** (generada en el navegador y sincronizada para todos), **grabar el audio de la reunión** en un archivo con un aviso de *Grabando* visible para toda la sala, levantar la mano, enviar reacciones o sacar la llamada a una ventana emergente pequeña que queda siempre encima mientras trabajas en otra cosa.

<img src="docs/screenshots/meeting-large.png" alt="Una reunión con cinco cámaras, música, el aviso de grabación y una mano levantada" width="100%">

</td>
</tr>
</table>

Además: audio, vídeo y pantalla compartida con WebRTC (todo apagado al entrar), cuentas personales opcionales con contraseña, objetos interactivos que abren un enlace o una nota al pulsar **X** a su lado, espacios de trabajo con su propio nombre y mapa en tres tamaños (un Estudio junto al mar, la Oficina y un Campus de dos edificios con playa), amueblados como copia de tu oficina diseñada y renombrables desde el panel, escritorios asignados (⌘ / Ctrl D te lleva al tuyo), oficinas de concentración que te ponen en «No molestar» y cierran su puerta mientras estás dentro (los demás tocan y tú les dejas pasar), zoom con la rueda y una vista general de todos al alejarte, perfiles, temas claro, oscuro y del sistema, inglés y español, zoom del 36 % al 400 %, minimapa y atajos de teclado (⌘ / Ctrl K para buscar personas, ⌘ / Ctrl D para volver a tu escritorio).

---

## 🌐 Hecho para todo el mundo

- **Lo alojas tú.** Un solo proceso de Node ejecuta el servidor de tiempo real y el cliente son archivos estáticos. Tu oficina, tus datos, tu servidor.
- **Sin cuentas obligatorias.** Elige un nombre y un color y entra. Una sala es solo una palabra en la dirección. Activa las cuentas personales cuando tu equipo las necesite.
- **Abierto a todos los idiomas.** La interfaz está en inglés y en español, sigue el idioma del navegador y se cambia en Ajustes. Añadir un idioma es un solo archivo de diccionario en `src/i18n/`; las contribuciones con el tuyo son muy bienvenidas.
- **Abierto a todos los presupuestos.** Licencia MIT. Gratis para una startup de dos personas en Bogotá, un aula en Lagos o un equipo de voluntarios en Manila.
- **Abierto a todos los colaboradores.** Un código pequeño y legible: React y Vite en el cliente, un protocolo WebSocket documentado en el servidor, la geometría compartida en módulos ES sencillos y pruebas que fijan el comportamiento.

---

## 🏗️ Arquitectura

```mermaid
flowchart LR
  subgraph Navegador["Navegador · React 19 + Vite"]
    Escena["Escena de la oficina\nmundo en pixel art,\nrutas, cámara"]
    UI["Interfaz\npaneles, decorador,\nbarra de reunión, chat"]
    RTC["WebRTC\nmicrófono · cámara · pantalla"]
  end
  subgraph Servidor["Node · ws"]
    WS["Servidor de tiempo real\npresencia, asientos, reuniones,\nobjetos, chat"]
    Datos[("server/data\nobjetos colocados,\ncambios, nombres de salas")]
  end
  Compartido["shared/\nmapa, paredes, colisiones,\nasientos, catálogo, reuniones"]
  Escena --> Compartido
  WS --> Compartido
  UI <-- "WebSocket · JSON" --> WS
  RTC <-- "señalización" --> WS
  WS --> Datos
```

| Carpeta | Qué contiene |
| --- | --- |
| `src/` | Cliente React: escena, navegación, decorador, reuniones, chat y WebRTC |
| `server/` | Servidor de tiempo real y la [referencia de su protocolo](server/README.md) |
| `shared/` | Datos del mapa, geometría de paredes y colisiones, asientos, catálogo de objetos y utilidades de reunión que usan ambos lados |
| `public/assets/pixel/` | Animaciones del avatar y arte de píxeles generado, con notas de procedencia |
| `tests/` | Pruebas del servidor, asientos, colocación, reuniones y navegación |
| `docs/` | Notas de diseño y la [comparación detallada con la referencia](docs/COMPARACION-GATHER-2.md) |

---

## ✅ Verificación

```sh
npm test      # 54 pruebas: colisiones, asientos, colocación, reuniones, chat, cuentas, tokens de medios
npm run build # comprobación de tipos y paquete de producción
```

El modelo de colisiones se compara baldosa por baldosa con el mapa de referencia, las pruebas recorren 638 rutas entre asientos, y el bloqueo de reuniones, el chat de reunión y el cambio de nombre de salas se prueban de extremo a extremo con conexiones WebSocket reales.

---

## 🗺️ Hoja de ruta

- [x] Vista de reunión a pantalla completa con los participantes en mosaico
- [x] Canales de chat al estilo de Slack y mensajes directos
- [x] Calendario y actividad
- [x] Editor de avatar: colores de piel, pelo, ropa y zapatos, gafas y sombreros
- [x] Cuerpo femenino, vello facial y auriculares
- [ ] Más peinados y conjuntos
- [x] Interfaz en inglés y en español
- [ ] Más idiomas para la interfaz
- [x] Despliegue público: HTTPS, clave de invitación, rol de administrador, TURN, Docker
- [x] Cuentas personales con contraseña
- [ ] Inicio de sesión único
- [x] Servidor de medios (LiveKit) para reuniones grandes
- [x] Música para todos, grabación de reuniones y ventana emergente

¿Quieres alguna antes? Abre un issue o envía un pull request.

---

## ⚠️ Límites actuales

Las cuentas personales son opcionales (`ACCOUNTS=optional` o `required`); sin ellas, la identidad es el nombre que elige cada persona, protegido por las claves de invitación y de administrador. Todavía no hay inicio de sesión único. Sin servidor de medios las llamadas son entre pares, lo que funciona bien hasta unas ocho personas con cámara. La grabación guarda solo el audio, en el navegador de quien la inicia.

## 🎨 Arte y créditos

Todo el arte de este repositorio es original. Los avatares, los árboles, las plantas, el estanque y los muebles se generaron con [PixelLab](https://pixellab.ai) a partir de descripciones genéricas, usando las propias piezas del proyecto como guía de estilo, y algunos se dibujaron a mano; los suelos se dibujan por código. Los iconos son de [Lucide](https://lucide.dev) (ISC). No se incluye nada de ningún producto de terceros: ni código, ni sprites, ni credenciales.

Una oficina también puede usar su propio paquete de arte local en `src/sprites/reference/` (ignorado por git y nunca publicado). Si esa carpeta existe, la oficina lo usa automáticamente; si no, usa el arte anterior.

## 💜 Apoya el proyecto

Open Office For All es gratis y lo seguirá siendo. Si te sirve a ti o a tu equipo, puedes ayudar a que siga creciendo: nuevos mapas, muebles, avatares, idiomas y un servidor de demostración público.

<a href="https://github.com/sponsors/VictorSandovalDev"><img src="docs/badges/patrocinar-en-github.svg" alt="Patrocinar en GitHub"></a>
<a href="https://ko-fi.com/victorsandovaldev"><img src="docs/badges/ko-fi-es.svg" alt="Invítame un café en Ko-fi"></a>

Darle una estrella al repositorio y compartirlo con un equipo que trabaje en remoto también ayuda. ⭐

---

## 📄 Licencia

[MIT](LICENSE). Úsalo, modifícalo, publícalo y enseña con él.

## Navegador embebido (remote-browser)
Un Chromium real compartido se abre en una ventana flotante desde cualquier ordenador de la oficina. Ver [`remote-browser/README.es.md`](remote-browser/README.es.md) y [`remote-browser/KELO-CHANGES.md`](remote-browser/KELO-CHANGES.md).

## Controles de la ventana de la tele: minimizar y pantalla completa

Son dos controles distintos, con iconos, etiquetas y sitio distintos:

| Control | Dónde | Etiqueta | Qué hace |
|---|---|---|---|
| **Minimizar la ventana** | Barra superior de la ventana flotante (`FloatingWindow`) | «Minimizar ventana de la tele» / «Restaurar ventana de la tele» (icono −/▣) | Colapsa la ventana a una barra de 44 px (máx. 280 px de ancho) en la misma posición. |
| **Pantalla completa del IPTV** | Sobre la imagen del IPTV (esquina inferior derecha), dentro de `KeloTv` | «Pantalla completa del IPTV» / «Salir de la pantalla completa del IPTV» (icono de flechas hacia fuera/dentro) | Agranda solo el contenedor del `<video>` IPTV. No toca la ventana. |

**Minimizar.** Se activa con `minimizedBar` en `FloatingWindow` (las demás ventanas no cambian). El contenido solo se oculta con CSS: el `<video>` IPTV y el iframe de YouTube **siguen montados** y conservan su estado. Comportamiento definido: **minimizar no cambia la reproducción**; lo que sonaba sigue sonando, como un reproductor en segundo plano (la pestaña YouTube no puede pausarse sin su API, así que se trata igual); si la pestaña YouTube estaba activa, el IPTV sigue suspendido como antes. Se restaura con un clic en la barra o en su botón ▣ (también desde la barra de aplicaciones). La barra se arrastra (un arrastre no la restaura) y respeta el z-index.

**Pantalla completa.** Usa la Fullscreen API sobre el contenedor `.kelo-tv-screen` (el `<video>` no se recrea). Si la API no existe o se rechaza, usa una capa `position:fixed` a pantalla completa dentro de la app. Se sale con Esc o con el mismo botón. Solo existe en la pestaña IPTV y con la tele en modo ventana (no en el modo «En el televisor», donde la imagen está en la pared).

**Sin interferencias.** La pantalla completa no mueve ni minimiza la ventana. Minimizar estando en pantalla completa (por ejemplo desde la barra de aplicaciones) sale antes de pantalla completa. Pruebas: `tests/tv-controls.test.mjs` y `e2e/tv-controls-e2e.mjs` (modo nativo y modo capa).

## YouTube en la televisión

La ventana de la televisión tiene ahora dos pestañas, **IPTV** y **YouTube**, dentro de la misma ventana flotante (mismo z-index y mismo arrastre). Cambiar de pestaña no cierra la ventana ni destruye el `<video>` del IPTV: el nodo se conserva, se pausa y se oculta, y al volver a IPTV se reanuda.

### Qué se añadió

| Archivo | Para qué |
|---|---|
| `src/keloTv/KeloTv.tsx` | Pestañas IPTV \| YouTube; el `<video>` IPTV se oculta y se pausa, nunca se desmonta. |
| `src/keloTv/YouTubePanel.tsx` | Caja para pegar un enlace o ID, buscador de texto opcional, lista de resultados y reproductor. |
| `react-lite-youtube-embed` 3.7.0 | Reproductor ligero: solo la miniatura hasta pulsar play; luego un iframe de `youtube-nocookie.com`. Licencia MIT, `peerDependencies: react >=18.2`, funciona con React 19. |
| `src/keloEntertainment/media.js` | `youtubeParse()` (nuevo, devuelve `{id}` o `{error}`), `youtubeId()` (ahora lo usa), `youtubeErrorText()` y `youtubeThumb()`. |
| `server/yt-search.mjs` | Endpoint `GET /api/yt/search?q=` (plan B, ver abajo). |
| `src/FloatingWindow.tsx` | Marca `data-dragging` mientras se arrastra, redimensiona o pellizca; el CSS apaga `pointer-events` de los iframes en ese momento. |
| `tests/yt-search.test.mjs` | 13 pruebas del analizador de enlaces y del servidor de búsqueda con proveedor simulado. |
| `e2e/tv-youtube-e2e.mjs`, `e2e/tv-youtube-search-e2e.mjs` | Pruebas de navegador (Playwright + Chrome) en local y en la URL live. |

**Enlaces aceptados** (con o sin `https://`): `watch?v=`, `youtu.be/`, `/embed/`, `/shorts/`, `/live/` y el ID de 11 caracteres (`/^[\w-]{11}$/`). Listas de reproducción, canales y otros dominios se rechazan con un mensaje claro. El reproductor siempre usa `youtube-nocookie.com`. No se carga la IFrame Player API (`iframe_api`): no se necesita control programático, así que no se descarga nada de YouTube hasta pulsar play.

**Por qué `react-lite-youtube-embed` y no `lite-youtube-embed` vanilla:** es un componente React nativo (peer `react >=18.2`, compatible con React 19), evita registrar un custom element y se integra con el estado de la ventana. Se verificó en npm: MIT, 3.7.0.

### Buscador por texto (opcional, apagado por defecto)

`GET /api/yt/search?q=<2–100 caracteres>` devuelve `{ items: [{ id, title, channel, duration, thumb }], cached, source }`.

- **Proveedores, en orden:** 1) YouTube Data API v3 (`search.list`), **solo si existe `YOUTUBE_API_KEY`** (la ruta oficial); 2) `youtubei.js` 18.3.0 (InnerTube), importado de forma perezosa en la primera búsqueda. No se usa ninguna instancia pública de Invidious o Piped.
- **Protecciones:** consulta validada, 10 búsquedas por minuto por IP (la IP es la última entrada de `X-Forwarded-For`, la que añade el proxy de Render), 120 por hora en total, caché en memoria de 20 minutos (200 entradas), máximo 10 resultados, solo vídeos (cada nodo del parser se lee con su propio `try/catch`), tiempo límite de 6 s por proveedor y un circuito que se abre 10 minutos tras 3 búsquedas fallidas seguidas. Las miniaturas salen de `i.ytimg.com`, sin proxy.
- **Degradación:** el cliente solo muestra la búsqueda si `/config` dice `ytSearch: true`. En GitHub Pages (estático, modo sin conexión) nunca lo dice, y si el servidor está dormido o falla, el panel se queda en **solo enlace/ID** con un aviso.

### Variables de entorno

| Variable | Efecto |
|---|---|
| `YT_SEARCH_ENABLED=1` | Activa el endpoint y `ytSearch: true` en `/config`. Sin ella no existe `/api/yt/search`. |
| `YOUTUBE_API_KEY` | Clave gratuita de YouTube Data API v3. Con ella, la API oficial se usa primero (cupo por defecto: 100 búsquedas al día). |
| `ALLOWED_ORIGINS` | Ya existía; debe incluir `https://kelffren.github.io` para que Pages pueda llamar al servidor. |

### Límites en Render plan gratis

Render gratis da **0.1 CPU y 512 MB de RAM**, se apaga tras 15 minutos sin tráfico y tarda cerca de 1 minuto en volver, y su disco es efímero (https://render.com/docs/free). Medido en local con Node 24: `youtubei.js` pasa el proceso de ~43 MB a ~140 MB (**+~100 MB**) tras importarlo y hacer varias búsquedas. Por eso se importa solo en la primera búsqueda. La RAM real del servicio `ws` en Render no se midió.

### Riesgos

- **Términos de YouTube.** Prohíben el acceso automatizado ("robots, botnets or scrapers") salvo con permiso. `youtubei.js` usa la API privada InnerTube, así que **no cumple estrictamente**. La única ruta conforme es la Data API v3 con clave más el reproductor oficial. Menor exposición: solo enlace/ID (el buscador viene apagado por defecto).
- **Bloqueo de IP.** YouTube bloquea IPs de centros de datos con frecuencia. La búsqueda funcionó desde una IP de oficina; **no se probó desde Render**. Si falla, el circuito se abre y el panel cae a enlace/ID.
- **Roturas del parser** (por ejemplo el issue #1330 de YouTube.js). La versión está fijada sin `^`; hay que actualizarla con pruebas.
- **Dependencias.** `package-lock.json` se actualizó solo con las dos dependencias nuevas. `ws` sigue en 8.22.0 (deuda técnica conocida).

### Qué falta

- Probar `youtubei.js` desde el servicio real de Render y medir su RAM.
- Decidir si se pide una `YOUTUBE_API_KEY` para tener una ruta conforme.
- El televisor de la pared solo reproduce IPTV: YouTube se ve solo en la ventana.
- Atajos curados de vídeos o un historial local, si se quiere una experiencia mejor sin buscador.

<div align="center">

**Hecho con ❤️ para todos los equipos, en todas partes.**

</div>

## Radio flotante

Botón de la radio en la barra inferior (junto al navegador KELO): ventana flotante con emisoras reales de [Radio Browser](https://www.radio-browser.info) (búsqueda por nombre, país, idioma y etiqueta; chips jazz, rock, lo-fi y español), reproductor Howler.js con respaldo a `<audio>`, visualizador Web Audio, volumen, favoritos locales y campo para pegar un stream. Se minimiza a una barra con el mismo botón que la tele (la música sigue) y todo corre en el navegador, sin proxy ni RAM extra en el servidor. Límites (CORS, ICY, http bloqueado en https) y la idea futura de Spotify: [docs/RADIO.es.md](docs/RADIO.es.md).
