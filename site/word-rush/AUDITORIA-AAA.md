# AUDITORÍA AAA — KELO Word Rush (2026-12-18)

## Verificación de datos (ejecutable, 2026-12-18)
- `words-data.js`: **721 fichas, 721 palabras únicas, ranks 1–721**, todas con audio.
- `site/kelo-audio/manifest.json`: 721 completas (en, enSlow, enPhrase, es = **2.884 audios**), **0 pending**.
- Disco: 2.163 MP3 EN (721×3) + 721 ES presentes; 0 faltantes de la ruta EN.
- Clave de progreso intacta: `localStorage 'kelo-word-rush'` (done[] por slug, streak, last, xp, gems, pace, paceAt). La capa AAA usa clave propia `kelo-word-rush-aaa` solo para ajustes/contadores propios.

## Causa real de la saturación de la captura del fundador
La home de Word Rush v6.6 por sí sola ya declara «JUGAR visible sin scroll».
La captura muestra **doble chrome**:
1. La Academy embebe el juego en un iframe: `site/academy/app.mjs` — `wordRush()` → `mountGame('wordrush','../word-rush/?v=play-1',…)` → iframe `.knw-frame.is-word` (líneas 289 y 301). La Academy conserva visibles su cabecera (KELO ACADEMY, campana, botón «Listo») y su navegación inferior.
2. Dentro del iframe, el juego apila su propio chrome: logo + pastilla de racha, barra XP y su etiqueta, héroe con Kelffren, título «Word Rush» grande, subtítulo, tarjeta de misión y botones.
Resultado: la misma información (racha, progreso) aparece dos veces en dos capas y el botón JUGAR cae por debajo del área visible del iframe en un iPhone.
**Corrección aplicada en esta branch (lado del juego, sin tocar el dock ni la navegación de la Academy):** `kelo-aaa.js` detecta el modo embebido (`window.self !== window.top` o `?v=play`) y añade `body.embedded`; `kelo-motion.css` compacta en ese modo (oculta el pie, reduce título y héroe) para que JUGAR quepa sin scroll dentro del iframe. Queda recomendado, fuera de esta branch, que la Academy oculte su cabecera al abrir juegos a pantalla completa.

## Qué ya existía y se conserva (v6.6)
Presión adaptativa (0,70–1,60, reloj en pausa con audio), audios por palabra/lento/frase/significado con fallback TTS, Kelffren animado (WebM/WebP) con máquina de reacciones, partículas, sonido en capas con pitch por combo, sesión de 8 tarjetas ~90 s, jefe final, cofre variable, mapa y colección.

## Qué añade esta branch
- `kelo-sound.js` — KELO Sound Engine: familia madera-oro programática (Web Audio), 16 eventos, variaciones anti-monotonía, buses música/efectos/voz persistidos, ducking, música ambiental suave.
- `kelo-motion.css` — KELO Motion Engine: springs, duraciones del encargo, respiración del personaje, intensidad 1–5, home 100dvh, movimiento reducido.
- `kelo-aaa.js` — integración: enruta los sfx del juego al Sound Engine, intensidad por racha real, brillo sincronizado con la pronunciación, re-pronunciación al fallar, modo embebido, victoria con reveal progresivo + contador animado + récord, panel de ajustes, háptica real solo si existe.
- Sin tocar: datos/orden de las 721, claves de progreso, `site/sw.js`, mecánica ni presión adaptativa.
