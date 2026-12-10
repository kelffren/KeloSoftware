# Kelffren · escena completa con fondo fijo

Guía rápida (60 segundos): esta carpeta es el puente visual aprobado por el
fundador el 2026-12-10. Kelffren vive dentro de una escena completa
(stoop crema, puerta verde) y reacciona sin que el fondo cambie.

## Activos v1
- `kelffren-idle-escena-v1.mp4` — 6 s, loop.
- `kelffren-saluda-escena-v1.mp4` — 4 s, saludo y regreso a pose neutra.
- `kelffren-piensa-escena-v1.mp4` — 4 s, piensa/anima y regreso.
- `kelffren-celebra-escena-v1.mp4` — 4 s, celebración contenida y regreso.
- `kelffren-escena-poster-v1.webp` — primer fotograma (reduced-motion/fallback).
- Todos 540×720, 24 fps, sin audio. No renombrar sin subir versión: el nombre
  es el cache-bust.

## Uso
```js
import { createKelffrenScene } from '../assets/kelffren-escena/scene-player.mjs';
const scene = createKelffrenScene(el, { base: '../assets/kelffren-escena/' });
scene.set('saluda');            // idle | saluda | piensa | celebra
scene.preload(['piensa']);      // calienta el buffer libre, sin mostrar
```
Incluir también `scene-player.css`. El reproductor usa doble buffer,
`muted + playsinline`, póster, pausa fuera de pantalla/pestaña oculta y
regreso automático a idle al terminar la reacción.

## Consumidores
KeloLingo (`site/lingo/companion.mjs`), Word Rush (`site/word-rush/index.html`,
copia en línea por ser HTML autónomo) y Time Rush no-PvP
(`site/academy/time-rush/kelffren.mjs`). Login no usa esta carpeta y PvP
sigue con sus luchadores alfa: ninguno de los dos se toca aquí.

## Economía / constitución
Comprador: estudiante KELO Academy. Valor: presencia viva y retención sin
distraer del ejercicio. Coste: $0 nuevo (archivos estáticos en Pages; idle
primero y reacciones lazy). Sin cambios de acceso, precio ni cobros; la
edición gratuita no pierde nada. KPI: veredicto del fundador en iPhone,
finalización de lección/partida y regresos. Riesgo: peso inicial si se
precargan reacciones (por eso van lazy) y micro-pop de textura al reiniciar
el loop (conocido y aceptado en la prueba aprobada).

## Pruebas
`node --test tests/kelffren-escena.test.mjs` + revisión DOM en iPhone/Chromium
de las tres superficies (eventos, consola, gorro/tenis completos).
