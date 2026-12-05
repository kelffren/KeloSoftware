# KELO Visual Extraction Engine

Motor para inspeccionar un árbol ya clonado, clasificar cada recurso y publicar solo lo autorizado en `@kelo/visual`.

## Entrada

`node scripts/visual-extract.mjs --source <dir> --out packages/kelo-visual`

El importador `scripts/academy-source-import.py` consulta la misma política (`node scripts/visual/decide.mjs --rules`). Si la carpeta del snapshot ya existe, añade los archivos que ahora están permitidos y faltan. No reescribe un archivo cuyo contenido local difiere. Una carpeta presente ya no cuenta como «importación completa».

## Decisión por archivo

| Estado | Qué hace el motor |
|---|---|
| `commercial` | Copia. CC0 Kenney en el snapshot Lingo. |
| `attribution` | Copia y exige el aviso (Flagpack MIT, game-icons CC-BY). |
| `original` | Dibujo o síntesis de KELO cuando el original no se puede reutilizar. |
| `unknown` | No se publica. |
| `owner-approved` | Copia. El dueño de KELO autorizó el uso el 2026-12-05 con la MIT del repo de origen. |
| `denied` | No se publica. `github.svg` y SVG con `<script>`. |

## Salida

Identificadores estables (`lingo.mascot`, `vocab.apple`). Cada ficha guarda repo, commit, ruta original, ruta KELO, licencia, atribución, hash, módulos y estado. Los grupos SVG se importan con `preloadGroup` / `preloadPractice`.

## Quién lo usa

- KeloLingo (`site/lingo/art.mjs`): personajes, banderas, corazón, puntos y la lección «Elige la imagen».
- Academy (`site/academy/visual-practice.mjs`): la misma ronda de imágenes en «Mi aprendizaje», vía `getVisualComponent('picture-choice')`.
- Capacidades `visual.asset.get` y `visual.license.get`.

## Prueba

`node --test tests/visual-extract.test.mjs`

No ejecuta código upstream. No activa servicios de pago.

## Audio y cuarentena (t56u)

**Qué los dejaba fuera.** `decide()` en `scripts/visual/policy.mjs` marca toda extensión de audio como `unknown` (`audio-license-unknown`) y `github.svg` como `denied`. El importador `scripts/academy-source-import.py` aplicaba esa regla y simplemente *omitía* el archivo, así que no quedaba copia, hash ni motivo en ningún sitio.

**Arreglo.** `scripts/visual/quarantine.mjs` (también lo llama el importador al terminar) recorre los `omitted` de cada `KELO-INVENTORY.json`:
- descarga cada audio o imagen del commit fijado y calcula su sha256;
- lo guarda en `quarantine/visual/<repo>/<ruta>`; es incremental (no vuelve a bajar lo que ya tiene), deduplica por hash y no pisa nada si el hash cambió;
- de las capturas de documentación solo guarda el hash y el tamaño.

Cada ficha de `quarantine/visual/MANIFEST.json` trae su estado, su motivo concreto y su sustituto, todo según `classifyQuarantine()`. `quarantine/` está fuera de `site/`, así que Pages nunca lo publica. Además, un test compara hashes para comprobar que ningún archivo en cuarentena aparece bajo `site/`.

**Audio publicado.** `@kelo/visual` ahora incluye `audio.js`, con `getAudioUrl`, `getAudioLicense` y `playSound` (carga perezosa).

Son 5 MP3 sacados de Kenney *Interface Sounds* 1.0 (CC0; zip de OpenGameArt; procedencia y hash en cada ficha):

| Sonido | Archivo Kenney | Sustituye a |
|---|---|---|
| correct | confirmation_001 | `correct.wav` de Lingo |
| wrong | error_006 | `incorrect.wav` |
| finish | mezcla de maximize_006 y confirmation_003 | `finish.mp3` |
| heart-lost | error_008 | — |
| tap | click_002 | — |

**Dónde suena:**
- KeloLingo (`site/lingo/sounds.mjs`): correct, wrong, finish, heart-lost (cuando se pierde una vida) y tap (al elegir opción).
- Academy (`site/academy/sfx.mjs`): correct o wrong al comprobar una lección, finish o wrong al calificar el examen, y tap en la barra inferior.

Ambos usan el silencio de KeloLingo. Si el archivo no suena, se usa el tono sintetizado de `getSoundEffect()`.

**Por qué el audio de Lingo sigue en cuarentena:**
- `correct.wav`, `incorrect.wav` y `finish.mp3`: el README solo acredita «Freesound» en general. Freesound mezcla CC0, CC-BY y CC-BY-NC, y los archivos no traen ID ni metadatos.
- `es_*.mp3`: son voces generadas con ElevenLabs. Su licencia depende del plan del autor, que no está declarado.

La escucha de palabras usa la voz del navegador (Web Speech API).

**Pendiente en el workflow (requiere permiso `workflow`).** En `.github/workflows/kelo-academy-import.yml`, junto a los `git add` de «Tecnologías para Despiezar», añadir: `git add -- quarantine/visual`.

Pruebas: `tests/visual-extract.test.mjs` (hashes, cabeceras MP3, cuarentena, nada no autorizado en `site/`) y `tests/visual-audio-browser.py` (los 5 sonidos se decodifican por HTTP; el quiz de Academy reproduce `correct.mp3`; las ilustraciones cargan).

## Audio original de Lingo (t57u)

El dueño de KELO decidió el 2026-12-05 que los 9 audios de `sanidhyy/duolingo-clone` se pueden usar porque el repositorio tiene licencia MIT. El motor los clasifica como `owner-approved` (MIT + nota de que el README también acredita Freesound y ElevenLabs).

`correct.wav` e `incorrect.wav` se recodificaron a MP3 128 kbps estéreo (misma duración). `finish.mp3` y las seis voces `es_*.mp3` se publican byte a byte. Están en `packages/kelo-visual/src/audio/lingo-*.mp3` y se sirven con `getAudioUrl` / `playSound`.

**Dónde suenan ahora:**
- `lingo.sfx.correct` / `wrong` / `finish`: acierto, error y fin de lección en KeloLingo; acierto/error de pregunta y resultado del examen en Academy. Si fallan, suenan los Kenney CC0 y, si hace falta, el tono sintetizado.
- `kelo.sfx.heart-lost` y `kelo.sfx.tap` siguen siendo Kenney.
- `lingo.voice.{man,woman,boy,girl,robot,zombie}`: al elegir la tarjeta de ese personaje (como `audioSrc` en el Lingo original). El resto de «Escuchar» sigue usando la voz del navegador.

Los originales wav/mp3 permanecen como copia de referencia en `quarantine/visual/lingo/public/`.

## Clips de escucha (t58u)

Cada palabra o frase con botón de oír tiene un MP3 en `packages/kelo-visual/src/speech/`. Identificador estable: `sha256(lang + "\n" + texto)[:20]`. Se cargan al pulsar, no van en el bundle JS.

- Generador incremental: `python3 scripts/visual/generate-speech.py` (frase nueva = solo el clip que falta).
- Voces: se intenta edge-tts (Jenny / Elvira). En esta máquina MeloTTS no estaba instalado y edge-tts respondió 403, así que los 89 clips se generaron con gTTS (inglés de EE. UU. `tld=us`, español `lang=es`), sin coste.
- KeloLingo: `speak()` reproduce el clip; si no hay, usa la voz del navegador. Las tarjetas de personaje siguen usando `es_*.mp3`.
- Academy (Inglés para atención al cliente): botón «Oír» junto a cada frase en inglés (`Hello! How can I help you today?`, etc.).
- iOS: el primer toque llama a `unlockAudio` para desbloquear el audio.
