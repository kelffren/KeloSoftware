# NOTICE — KeloLingo
KeloLingo re-implements the features, screens and animations of **Lingo** — [sanidhyy/duolingo-clone](https://github.com/sanidhyy/duolingo-clone) @ `d55da9588f92f08b3c704bd7efbf0bf131c0e5ca`, MIT License © 2024 Sanidhya Kumar Verma (full text: `LICENSE-DUOLINGO-CLONE-MIT.txt`). Reference snapshot: `Tecnologías para Despiezar/lingo/`.

| Upstream | KeloLingo |
|---|---|
| `constants.ts` (MAX_HEARTS 5, POINTS_TO_REFILL 10, QUESTS) | `engine.mjs` |
| `actions/challenge-progress.ts`, `actions/user-progress.ts` (upsert progress, reduce/refill hearts, practice rules) | `engine.mjs` (`answerCorrect`, `answerWrong`, `refillHearts`) |
| `db/queries.ts` (course progress, active lesson, lesson percentage) | `engine.mjs` (`coursePath`, `lessonPercent`) |
| `app/(main)/learn/*` (unit banner, zig-zag lesson buttons, Start bubble, progress ring) | `ui.mjs` + `@kelo/ui` `lessonNode` |
| `app/lesson/*` (quiz flow, header, footer, option card with shortcuts, question bubble, result cards, confetti) | `ui.mjs` + `@kelo/ui` `optionCard`, `heartsMeter`, `celebrate` |
| `app/(main)/{courses,quests,leaderboard,shop}`, `components/{quests,promo,user-progress}` | `ui.mjs` + `@kelo/ui` `questCard`, `leaderboardRow`, `xpChip` |
| `components/modals/{exit,hearts,practice}-modal.tsx` | `ui.mjs` (`makeModals`) |
| `app/admin/*` (react-admin CRUD) | `ui.mjs` (`drawAuthor`, local and exportable) |

Code was rewritten (React/Next/Tailwind → plain ESM DOM + KELO tokens); nothing is copied verbatim.

**Recursos visuales:** el importador ya no descarta todos los SVG. `@kelo/visual` publica los SVG que la política marca como Kenney CC0 (personajes, mascota, corazón, puntos y el resto de la interfaz) y las banderas Flagpack MIT. `github.svg` no se publica (marca). `us.svg` no existe en el SHA fijado: la bandera de Estados Unidos es un dibujo KELO. Los wav/mp3 siguen fuera: el README upstream acredita Freesound y ElevenLabs, y esa licencia no es la MIT del código. Los efectos son síntesis original descrita por `getSoundEffect`. Vocabulario de objetos, comida, animales, herramientas y lugares: ilustraciones CC-BY de game-icons.net (`vocab.*`), no emojis. Atribución completa: `packages/kelo-visual/NOTICE.md`.

## v6 · Recursos visuales y de sonido propios (2026-12-14)

Todo lo añadido en la v6 es **original de KELO**, sin muestras ni arte de terceros:

| Recurso | Archivo | Origen / licencia |
|---|---|---|
| Efectos de sonido (21: 14 de la v4 reescritos + press, release, unlock, star, xpTick, pop, locked) | `sounds.mjs` | Síntesis WebAudio en tiempo real (marimba y campana de cristal con parciales aditivos, ruido filtrado para clic y barrido). 0 bytes de audio descargado. Código KELO. |
| Elenco de personajes SVG: Kelito (diamante guía), Chispa (llama de la racha), Cofre | `cast.mjs`, `juice.css` | Dibujados a mano en SVG para KELO; animación CSS (idle, talk, cheer, sad, think; cofre locked/ready/open). Código KELO. |
| Mapa del camino (nodos 3D, curva, banner de unidad), botones con rebote, confeti, +XP flotante, cofre que se abre | `render.mjs`, `fx.mjs`, `juice.css` | CSS/SVG/Web Animations propios. Paleta KELO (#263D30, #B59A69, #FAF6ED, #B45A32, #2F6F6A). |

No se copió, calcó ni descargó ningún recurso de Duolingo ni de otras marcas: los personajes, nombres, formas y sonidos son distintos. La estructura (camino serpenteante, botones con sombra inferior, celebraciones) es una convención de UX común a las apps de idiomas y no está protegida.


## v7 · Catálogo propio de arte ilustrado (2026-12-14)

Arte **original de KELO**, 3D estilo animación, generado con IA para KELO y retocado en el pipeline `/workspace/lingo-assets-work/`:

| Recurso | Archivos (`assets/art/`) | Origen / licencia |
|---|---|---|
| Guía de KeloLingo (6 poses: saluda, salta, piensa, triste, celebra, señala) | `guia-*.webp` | Generado con IA a partir de la foto del dueño de KELO, **con su permiso expreso** (2026-12-14); el personaje es él mismo. Sin logos ni marcas en el gorro. Uso exclusivo de KELO. |
| Chispa, cofre cerrado/abierto, 4 nodos del mapa, 6 iconos de unidad, fondo del mapa | `chispa.webp`, `cofre-*.webp`, `nodo-*.webp`, `unidad-1..6.webp`, `fondo-mapa.webp` | Generados con IA para KELO tomando como referencia la hoja del guía y la paleta de su ropa. Sin marcas de terceros; nada de Duolingo. |
| Recorte de fondo | `scripts/lingo-art/build-art.py` | **rembg** (MIT, https://github.com/danielgatis/rembg) con el modelo **u2net** (Apache-2.0). |
| Optimización | `scripts/lingo-art/build-art.py` | **Pillow** (HPND) → WebP con alfa (libwebp, BSD-3). Cada imagen < 60 KB, ~2x para pantallas retina. |
| Paleta nueva (mostaza #F2B01E, negro cálido #1F1A14, camel #C08A4B, crema #FFF7E6, turquesa #0B7F7B, plata) | `kelolingo.css`, `juice.css`, `render.mjs` | Colores tomados de la ropa del guía (gorro, chaqueta, pantalón, suéter, tenis, cadena); `scripts/lingo-art/apply-palette.py` migró la paleta verde/dorada anterior. Texto y botones con contraste WCAG AA. |

Las animaciones (rebote, salto, encogerse, ladeo, cofre que se sacude) siguen siendo CSS propio; con `prefers-reduced-motion` se apagan.

## v8 · Inicio alegre y sin tarjeta de video (2026-12-14)

- **Cambio de uso de media:** KeloLingo ya no muestra la tarjeta de escena con el video/foto del dueño (`site/assets/kelffren-escena/`); `companion.mjs` ahora pinta al guía 3D con su bocadillo. Los archivos de `kelffren-escena` se conservan porque otras pantallas de KELO los usan; `index.html` ya no carga `scene-player.css`.
- **Escena de Nueva York** (`escena-ny-escritorio.webp`, `escena-ny-movil.webp`): ilustración 3D generada con IA para KELO (calle con brownstones, bodega, taxi y cielo de mañana; sin personas, logos ni marcas), recortada y optimizada con `scripts/lingo-art/build-scene.py` (Pillow, WebP < 120 KB cada una). Se usa de cabecera del inicio y de fondo del fin de sesión.
- Tema claro: crema/mostaza/turquesa vivos; el negro solo en texto y acentos. Decoración animada (nubes, destellos, bocadillo) solo con CSS y apagada con `prefers-reduced-motion`.


## v9 · Pack profesional de efectos de sonido (2026-12-14)

Cada evento de KeloLingo reproduce un archivo de `assets/sfx/` (.ogg Opus + .m4a AAC como respaldo para Safari). Cada archivo es una mezcla de 2–4 capas de **muestras reales** (tambor de acero, cuerdas pizzicato, campanas, vidrio, fichas, madera, golpes suaves) afinadas a **Do mayor**, con EQ, compresión, reverb corta, fades y normalización de volumen (jingles ≈ -14 LUFS, tope -1.5 dBTP; UI breve con tope de pico, ver `manifest.json`). Si un archivo no carga, la app cae al sintetizador "KELO Chime" (v6), que sigue en `sounds.mjs`.

**Fuentes (solo CC0, sin atribución obligatoria; se registran por buena práctica):**

- **interface-sounds** — https://kenney.nl/assets/interface-sounds — Kenney (www.kenney.nl), licencia **CC0 1.0** (https://creativecommons.org/publicdomain/zero/1.0/; texto en el License.txt del zip; el crédito a Kenney es opcional y se da igualmente).
- **ui-audio** — https://kenney.nl/assets/ui-audio — Kenney (www.kenney.nl), licencia **CC0 1.0** (https://creativecommons.org/publicdomain/zero/1.0/; texto en el License.txt del zip; el crédito a Kenney es opcional y se da igualmente).
- **impact-sounds** — https://kenney.nl/assets/impact-sounds — Kenney (www.kenney.nl), licencia **CC0 1.0** (https://creativecommons.org/publicdomain/zero/1.0/; texto en el License.txt del zip; el crédito a Kenney es opcional y se da igualmente).
- **casino-audio** — https://kenney.nl/assets/casino-audio — Kenney (www.kenney.nl), licencia **CC0 1.0** (https://creativecommons.org/publicdomain/zero/1.0/; texto en el License.txt del zip; el crédito a Kenney es opcional y se da igualmente).
- **music-jingles** — https://kenney.nl/assets/music-jingles — Kenney (www.kenney.nl), licencia **CC0 1.0** (https://creativecommons.org/publicdomain/zero/1.0/; texto en el License.txt del zip; el crédito a Kenney es opcional y se da igualmente).
- Descargado pero **no usado**: Kenney *Digital Audio* (CC0, https://kenney.nl/assets/digital-audio).
- **No se usó** ElevenLabs (plan gratis sin uso comercial), ni Sonniss, ni freesound, ni ningún audio de Duolingo u otras marcas.

**Procesado (scripts reproducibles en `scripts/lingo-sfx/`):** numpy/scipy (remuestreo para afinar, filtros Butterworth, compresor, reverb por convolución con respuesta propia), pyloudnorm (BS.1770), ffmpeg (libopus, aac). Es obra derivada de material CC0; el resultado es propiedad de KELO.

| Evento (API de sounds.mjs) | Archivo(s) | Muestras de origen (pack: archivos) | Licencia | .ogg / .m4a |
|---|---|---|---|---|
| press | press | impact-sounds: impactSoft_medium_001; ui-audio: click2 | CC0 | 0.6 / 1.8 KB |
| release | release | music-jingles: notas de STEEL; ui-audio: mouserelease1 | CC0 | 0.8 / 1.9 KB |
| tap | tap | music-jingles: notas de PIZZI; ui-audio: click3 | CC0 | 1.1 / 2.4 KB |
| select | select | music-jingles: notas de PIZZI, notas de STEEL; ui-audio: click4 | CC0 | 1.7 / 3.4 KB |
| deselect | deselect | music-jingles: notas de PIZZI; ui-audio: click1 | CC0 | 1.2 / 2.6 KB |
| tokenPlace | tokenPlace | interface-sounds: drop_002; music-jingles: notas de PIZZI, notas de STEEL | CC0 | 1.4 / 2.8 KB |
| tokenRemove | tokenRemove | interface-sounds: drop_004; music-jingles: notas de PIZZI | CC0 | 1.5 / 3.4 KB |
| matchOk | matchOk | interface-sounds: glass_002; music-jingles: notas de STEEL | CC0 | 3.4 / 5.4 KB |
| check | check | casino-audio: card-slide-4; music-jingles: notas de PIZZI; ui-audio: click3 | CC0 | 3.2 / 5.3 KB |
| correct #0 | correct_0 | casino-audio: card-slide-1; interface-sounds: glass_001; music-jingles: notas de PIZZI, notas de STEEL | CC0 | 4.6 / 7.2 KB |
| correct #1 | correct_1 | casino-audio: card-slide-1; interface-sounds: glass_002; music-jingles: notas de PIZZI, notas de STEEL | CC0 | 4.2 / 6.3 KB |
| correct #2 | correct_2 | casino-audio: card-slide-1; interface-sounds: glass_003; music-jingles: notas de PIZZI, notas de STEEL | CC0 | 3.9 / 5.8 KB |
| correct #3 | correct_3 | casino-audio: card-slide-1, chips-handle-2; interface-sounds: glass_001; music-jingles: notas de PIZZI, notas de STEEL | CC0 | 3.8 / 6.1 KB |
| correct #4 | correct_4 | casino-audio: card-slide-1, chips-handle-3; interface-sounds: glass_002; music-jingles: notas de PIZZI, notas de STEEL | CC0 | 3.6 / 5.6 KB |
| wrong | wrong | impact-sounds: impactSoft_medium_002; music-jingles: notas de STEEL | CC0 | 5.5 / 8.0 KB |
| heartLost | heartLost | impact-sounds: impactGlass_light_001, impactSoft_heavy_000, impactSoft_heavy_001; music-jingles: notas de STEEL | CC0 | 5.4 / 10.1 KB |
| noHearts | noHearts | impact-sounds: impactSoft_heavy_002; music-jingles: notas de PIZZI, notas de STEEL | CC0 | 9.3 / 14.9 KB |
| streak | streak | casino-audio: card-fan-1; interface-sounds: glass_003; music-jingles: notas de STEEL | CC0 | 5.5 / 8.8 KB |
| xpTick | xp | music-jingles: notas de STEEL; ui-audio: click3 | CC0 | 1.2 / 2.5 KB |
| star #0 | star_1 | impact-sounds: impactBell_heavy_002, impactSoft_medium_000; interface-sounds: glass_004; music-jingles: notas de STEEL | CC0 | 5.2 / 6.2 KB |
| star #1 | star_2 | impact-sounds: impactBell_heavy_002, impactSoft_medium_000; interface-sounds: glass_004; music-jingles: notas de STEEL | CC0 | 4.2 / 5.3 KB |
| star #2 | star_3 | impact-sounds: impactBell_heavy_002, impactSoft_medium_000; interface-sounds: glass_005; music-jingles: notas de STEEL | CC0 | 3.5 / 5.8 KB |
| finish | finish | casino-audio: card-fan-1; impact-sounds: impactBell_heavy_000, impactSoft_heavy_003; interface-sounds: glass_001, glass_002, glass_003, glass_004, glass_005, glass_006; music-jingles: notas de PIZZI, notas de STEEL | CC0 | 39.9 / 57.4 KB |
| levelUp | levelUp | casino-audio: card-fan-1, chip-lay-1, chip-lay-2, chip-lay-3; impact-sounds: impactBell_heavy_000, impactPlate_light_002; interface-sounds: glass_001, glass_002, glass_003, glass_004, glass_005, glass_006; music-jingles: notas de PIZZI, notas de STEEL | CC0 | 39.3 / 55.9 KB |
| chestShake | chestShake | casino-audio: chips-handle-1, chips-handle-2, chips-handle-3, chips-handle-4; impact-sounds: impactWood_light_002, impactWood_light_003, impactWood_light_004, impactWood_medium_000 | CC0 | 5.4 / 8.2 KB |
| chest | chestOpen | casino-audio: card-fan-2, chips-collide-1, chips-collide-2, chips-collide-3, chips-collide-4; impact-sounds: impactBell_heavy_000, impactSoft_heavy_004, impactWood_heavy_000, impactWood_medium_002; interface-sounds: glass_001, glass_002, glass_003, glass_004, glass_005, glass_006; music-jingles: notas de STEEL | CC0 | 34.3 / 50.4 KB |
| gem | gem | casino-audio: chip-lay-2; impact-sounds: impactGlass_light_000; music-jingles: notas de STEEL | CC0 | 2.4 / 4.0 KB |
| coin | coin | casino-audio: chips-collide-1; music-jingles: notas de STEEL | CC0 | 3.0 / 4.9 KB |
| unlock | unlock | casino-audio: card-fan-2; impact-sounds: impactPlate_light_001; interface-sounds: glass_006; music-jingles: notas de STEEL; ui-audio: click1 | CC0 | 5.8 / 8.6 KB |
| pop | pop | interface-sounds: bong_001; ui-audio: click2 | CC0 | 1.1 / 2.0 KB |
| locked | locked | impact-sounds: impactWood_light_001; interface-sounds: close_003; music-jingles: notas de PIZZI | CC0 | 2.0 / 3.7 KB |
| clickNav | clickNav | music-jingles: notas de PIZZI; ui-audio: click5 | CC0 | 1.0 / 2.3 KB |
| tab | tab | casino-audio: card-slide-2; music-jingles: notas de STEEL | CC0 | 1.5 / 3.2 KB |
| modalOpen | modalOpen | casino-audio: card-fan-2; music-jingles: notas de STEEL | CC0 | 2.7 / 5.0 KB |
| modalClose | modalClose | casino-audio: card-fan-2; music-jingles: notas de STEEL | CC0 | 2.2 / 4.1 KB |
| dailyStreak | dailyStreak | casino-audio: card-shuffle; impact-sounds: impactBell_heavy_000; interface-sounds: glass_001, glass_002, glass_003, glass_004, glass_005; music-jingles: notas de PIZZI, notas de STEEL | CC0 | 42.1 / 57.7 KB |
| goalReached | goalReached | casino-audio: chips-collide-1, chips-collide-2, chips-collide-3, chips-collide-4; impact-sounds: impactBell_heavy_000, impactPlate_light_000; interface-sounds: glass_001, glass_002, glass_003, glass_004, glass_005; music-jingles: notas de PIZZI, notas de STEEL | CC0 | 32.0 / 46.0 KB |
| onboardingDone | onboardingDone | casino-audio: card-fan-1; impact-sounds: impactBell_heavy_000; interface-sounds: glass_001, glass_002, glass_003, glass_004, glass_005, glass_006; music-jingles: notas de PIZZI, notas de STEEL | CC0 | 44.9 / 66.2 KB |
| offer | offer | interface-sounds: glass_001; music-jingles: notas de STEEL | CC0 | 3.6 / 5.5 KB |


## v11 · Familia de sonidos KELO original (2026-12-15)

Orden del fundador: acierto = tripleta alegre C6→E6→G6 elegida por su oído. Familia original KELO (síntesis marimba/glockenspiel, receta `kelo-sonidos/generar.py` + `familia.py`, sin muestras de terceros) sustituye los archivos de: correct_0..4 (sube con el combo), wrong, heartLost, noHearts, tap, press, select, check, streak, dailyStreak, finish, levelUp, goalReached, unlock, onboardingDone, xp (tick) y matchOk. El resto del pack v9 (Kenney CC0) sigue igual. Pico ≤ −3 dBFS, LUFS −15 jingles / −18 eventos.

### Voz de apoyo · diciembre de 2026 · PR #649

Se conservan los audios originales de la biblioteca y las explicaciones de las unidades 1 a 12. Las frases que faltaban en `assets/ingles` y las ocho explicaciones de las unidades 13 y 14 en `assets/voz` se generaron localmente con Piper 1.9.2 sobre los textos de KELO. Se exportó únicamente el audio MP3. Los modelos y el motor no se distribuyen. Las frases de ejemplo inglesas de estas explicaciones usan la voz en inglés.

- [en_US-ljspeech-medium](https://huggingface.co/rhasspy/piper-voices/blob/main/en/en_US/ljspeech/medium/MODEL_CARD) · datos LJ Speech de dominio público.
- [es_MX-ald-medium](https://huggingface.co/rhasspy/piper-voices/blob/main/es/es_MX/ald/medium/MODEL_CARD) · datos Ald Mexican Spanish bajo Unlicense.

### Ampliación hasta la unidad 34

Las 76 explicaciones de las unidades 16 a 34 y los 800 clips ingleses de la serie 2 se sintetizaron localmente con las dos voces Piper indicadas arriba. No son grabaciones del fundador.

El paquete de efectos activo es KELO Madera v3. Sus muestras de marimba y arpa proceden de [VCSL](https://github.com/sgossner/VCSL) bajo CC0. Ver `assets/sfx/LICENSES-MADERA.txt` y el campo `source` de cada evento de `assets/sfx/manifest.json`. La documentación de Kenney corresponde al paquete anterior.
