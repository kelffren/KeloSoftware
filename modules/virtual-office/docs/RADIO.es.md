# Radio flotante de la oficina virtual

Ventana flotante (`src/radio/`) con emisoras reales de [Radio Browser](https://www.radio-browser.info). **Todo corre en el navegador**: no hay proxy de audio ni proceso extra en el servidor (cero RAM adicional en Render).

Se abre con el botón de la radio de la barra inferior de la oficina (junto al del navegador KELO). Se puede arrastrar, minimizar a una barra (la música sigue) y cerrar (cerrar detiene la radio).

## Piezas

| Archivo | Qué hace |
|---|---|
| `radioApi.js` | Cliente de Radio Browser: `stations/search` (`hidebroken=true`, `order=clickcount`, `is_https=true`), respaldo entre mirrors (`all`, `de1`, `de2`, `at1`, `nl1`), caché en `localStorage` (TTL 10 min, y copia vieja si no hay red), `stats`, registro de click solo al reproducir, validación de URL manual y favoritos. |
| `icy.js` | Parser ICY incremental, lectura de `status-json.xsl` de Icecast y cadena de respaldo. |
| `engine.ts` | Motor único a nivel de módulo: Howler.js (`html5: true`) con respaldo a `<audio>`, reintentos, visualizador Web Audio, MediaSession. |
| `RadioWindow.tsx`, `radio.css` | Interfaz (tema oscuro/dorado), buscador con debounce de 400 ms, chips jazz / rock / lo-fi / español, filtros por país, idioma y etiqueta, favoritos y URL manual. |

## Número de emisoras

No se promete una cifra fija: la interfaz lee `/json/stats` y la muestra. Ejemplo medido el 2026-12-01: **62.122 emisoras** (1.900 marcadas como caídas), 226 países, 611 idiomas. La oficina solo lista las que usan **https**.

## Qué funciona y qué no (límites del navegador)

### Mixed content (http en una página https)
GitHub Pages sirve la oficina por https, así que el navegador **bloquea el audio http**. La búsqueda pide `is_https=true` y, además, filtra en cliente. En la URL manual, un enlace http se valida, se avisa y se puede guardar, pero no suena en la versión https.

### Visualizador (Web Audio)
`createMediaElementSource` **silencia** un stream sin cabeceras CORS. Por eso:
1. Antes de reproducir se hace una sonda `fetch(url, {mode:'cors'})`.
2. Solo si la emisora permite CORS el `<audio>` se crea con `crossOrigin="anonymous"` y se conecta al `AnalyserNode` (espectro real). Si el stream no cumpliera CORS, el elemento fallaría al cargar en vez de sonar mudo, y el motor reintenta sin CORS.
3. Si no permite CORS, el audio no se toca y la interfaz muestra un visualizador **simulado** (se avisa en pantalla). El audio nunca pasa por el grafo en ese caso.
4. Si el `AudioContext` no queda en `running`, tampoco se conecta (evita silencio).

### Metadatos «now playing» (ICY)
- `<audio>` **no expone** los metadatos ICY en banda. La única vía en cliente es `fetch` con la cabecera `Icy-MetaData: 1` y leer el flujo con un parser. Eso exige que el servidor responda al preflight CORS **y** exponga `icy-metaint` (`Access-Control-Expose-Headers`). Pocos lo hacen.
- Implementado: (1) ICY en banda con `fetch` (abre una segunda conexión corta, se cierra tras el primer bloque y se repite cada 30 s); (2) si falla, `status-json.xsl` de Icecast en el mismo origen (solo si tiene CORS); (3) si falla, se muestra el nombre de la emisora y MediaSession.
- Carátula: solo si ICY trae `StreamUrl` con una imagen https (`.jpg/.png/.webp/.gif`); si no, el logo de la emisora, con letra como respaldo.
- Medición real (headless Chromium desde `https://kelffren.github.io`, 81 emisoras https populares de top, jazz, rock, lo-fi y español, 2026-12-01): **59 (73 %) permiten CORS** (espectro real) y **15 (19 %) entregan ICY en banda**. Ejemplos con ICY: Christmas FM Non-stop!, Radio Armisa, Heart 80s, Nostalgie HQ, Hunter.FM Lo-Fi. Sin ICY pero con CORS: p. ej. BBC World Service, SWR3, Deutschlandfunk. Sin CORS (visualizador simulado): p. ej. Classic Vinyl HD, Fox News Radio.
- No hay proxy: una emisora sin CORS no puede dar título de canción desde el navegador. Un proxy lo resolvería, pero cuesta RAM/ancho de banda en el servidor y queda fuera del plan gratis.

### Reproductor
Howler.js con `html5: true` (streaming, sin descargar el archivo completo). Howler no deja elegir `crossOrigin`, así que `engine.ts` coloca un `<audio>` preparado en el pool interno de Howler (`_html5AudioPool`, API privada); si esa estructura cambiara, Howler usa su propio elemento y la interfaz cae al visualizador simulado sin perder sonido. Orden de intentos si falla: Howler → `<audio>` → Howler (sin CORS), luego se muestra el error con botón de reintento. «Pausar» detiene la conexión (en vivo no tiene sentido reanudar un búfer viejo) y «Reproducir» entra al punto actual.

### Favoritos y URL manual
Favoritos en `localStorage` (`kelo.radio.favorites.v1`, máximo 100) y volumen en `kelo.radio.volume`. La pestaña «Enlace» valida http(s), reproduce y permite guardar en favoritos.

## Pruebas
- `npm test`: `tests/radio-api.test.mjs` (API con mocks, mirrors, caché, favoritos, URL manual) y `tests/radio-icy.test.mjs` (parser ICY con cualquier troceo de chunks, latin1/UTF-8, Icecast).
- `e2e/radio-e2e.mjs <url> <carpeta>`: prueba en Chromium con red real (`PLAYWRIGHT_PATH=<playwright> node e2e/radio-e2e.mjs https://kelffren.github.io/KeloSoftware/oficina/?play=1 /tmp/shots`).

## Idea futura: Spotify (no incluido)
Spotify **no entra** en esta versión: el Web Playback SDK solo reproduce audio completo si **quien escucha tiene Spotify Premium**, y exige OAuth por usuario, cuenta de desarrollador y revisión de la app para uso fuera de modo desarrollo. Para clientes y compañeros sin Premium no funcionaría, así que no sirve como fuente común de la oficina. Si más adelante se quiere, sería una pestaña opcional «Spotify (Premium)» con OAuth PKCE en el cliente.
