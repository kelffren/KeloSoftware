# @kelo/cinema — KELO Dark Connect login engines

**Qué es (60 s):** cinco motores pequeños que convierten el login en una escena de cine sobre arte ráster, sin tocar la
autenticación. Todo el texto, campos y botones son DOM real (`site/index.html`); el arte solo vive en
`packages/kelo-assets/src/cinema/` (KeloVisualAssets). Sin dependencias, sin servicios de pago.

| Módulo | Archivo | Qué hace |
| --- | --- | --- |
| Tokens | `src/tokens.js` | ÚNICO lugar para colores, intensidad, velocidad, opacidad, profundidad y duraciones → variables `--kc-*`. |
| KeloAtmosphereEngine | `src/atmosphere.js` | 3 capas de niebla con texturas transparentes repetibles (no círculos borrosos), deriva horizontal y diagonal en bucles de 15–30 s, paralaje por puntero o inclinación (Android; iOS pediría permiso → omitido). Solo `transform`/`opacity`. |
| KeloLightingEngine | `src/lighting.js` + CSS | Pulso lento de la K (capa `k-glow.webp` sobre capucha y teléfono), reflejo en el teléfono, parpadeos discretos de pantallas (huecos ≥ 2,6 s, opacidad ≥ 0,78), barrido de luz por el borde del formulario, brillo de foco y energía en «Entrar». |
| KeloCinematicTransitions | `src/transitions.js` | Entrada: negro → hacker → niebla → K → titular → formulario. Nunca bloquea: el formulario es interactivo desde el primer frame y una tecla/toque salta al final. Salida: velo con K de 650 ms tras iniciar sesión (`pointer-events:none`). |
| KeloResponsiveLogin | `src/responsive.js` | `data-kc-layout` phone/tablet/desktop, `--kc-vvh` y `data-kc-keyboard` con `visualViewport`, PWA standalone, áreas seguras (CSS). |
| KeloPerformanceManager | `src/performance.js` | Nivel `full`/`reduced`/`still` según `prefers-reduced-motion`, `hardwareConcurrency`, `deviceMemory` y 90 frames medidos; pausa todo con `document.hidden`. |

## Uso
```js
import { mountDarkConnect, playExit } from './shared/kelo-cinema/src/index.js';
import { BACKDROPS, CINEMA_BASE, backdropSources } from './shared/kelo-assets/src/cinema.js';
const engines = mountDarkConnect(document.getElementById('welcome'), { assetBase: CINEMA_BASE, backdrops: BACKDROPS, sources: backdropSources });
// …al ocultar el login:
engines.stop(); playExit({ tier: engines.perf.tier(), assetBase: CINEMA_BASE });
```
Añade `<link rel="stylesheet" href="./shared/kelo-cinema/src/cinema.css">`. Marca lo que debe aparecer por pasos con
`data-kc-reveal="k|headline|form"`. El pegamento real del sitio está en `site/dark-connect.js` y `site/dark-connect.css`.

## Ajustar
- ¿Niebla más densa o lenta? `FOG[i].opacity` / `FOG[i].loop` en `tokens.js`.
- ¿Pulso de K más rápido? `LIGHT.kPulse`. ¿Entrada más corta? `ENTRANCE.*`.
- Después: `node scripts/sync-kelo-shared.mjs` (copia a `site/shared/`).

## Pruebas
- `cd packages/kelo-cinema && node --test test/*.test.mjs` (lógica pura, pausa por pestaña oculta, movimiento reducido).
- `python3 -m http.server 8872 -d site` y `python3 tests/dark-connect-browser.py` (Chromium 390×844 y 1440×900, incluye muestra de FPS y long tasks).

## Errores frecuentes
- Niebla con cortes: la textura debe ser repetible y `scale ≥ 1`; el elemento mide 3 baldosas y se mueve exactamente una.
- No se ve nada: sin JS todo queda visible; con JS revisa `data-kc-step` en `#welcome` (debe llegar a `6`).
- iPhone con teclado: el espaciador del arte se colapsa con `data-kc-keyboard="1"`.
