# @kelo/motion
Tokens de movimiento KELO: duraciones, curvas, keyframes y clases CSS de un solo uso, con `prefers-reduced-motion` incluido. Sin dependencias; navegador y Node.

## Uso
```js
import '…/packages/kelo-motion/src/motion.css';           // tokens --kelo-* y clases .kelo-motion-*
import { motionClass, playMotion, MOTIONS } from '…/packages/kelo-motion/src/index.js';
<div className={motionClass('slide-up')} />               // CSS
playMotion(element, 'pop-in');                             // Web Animations API; null si el usuario pide menos movimiento
```
Movimientos (20) y de dónde vienen (`ORIGINS` en `src/index.js`):

| Movimiento | Origen | Dónde se usa |
|---|---|---|
| `fade-in`, `fade-out`, `pop-in`, `slide-in-right`, `slide-in-left`, `slide-up`, `rise`, `shimmer`, `spin` | Euron Open LMS `tailwind-preset.ts` / spinner | ventanas, chat, esqueletos, cargadores |
| `pulse-dot` | Headless LMS `pulseDot` | punto de estado «en vivo» del tutor |
| `shimmer-sweep`, `progress-sweep`, `text-shimmer` | Mentingo `shimmer-sweep-45deg`, `evaluation-progress`, `loading-text-shimmer` | tarjeta destacada, barra indeterminada, texto de carga |
| `orbit`, `breathe`, `halo-pulse`, `float`, `wave`, `equalizer`, `question-fade` | Euron Multi-Tenant `onb-*`, `notfound-*`, `muEq`, `questionFade` | cabecera de la Academia, tutor, ecualizador del reproductor, estados vacíos |

## Dónde se usa
Oficina virtual: apertura de ventanas (`FloatingWindow.tsx`), indicador de carga de herramientas (`tools/ToolSlot.tsx`), mensajes del chat (`chat/ChatView.tsx`).

## Procedencia y licencia
Vocabulario y curvas adaptados de Euron Open LMS `packages/ui/tailwind-preset.ts` @ 612cbe22461c58b99e44ddf8413eb7b49fe7f5c6 (MIT, `LICENSE-EURON-OPEN-LMS.txt`). Los 12 movimientos añadidos vienen de Headless LMS @ 9c484435, Mentingo @ e09759f2 y Euron Multi-Tenant @ 0ff040b8 (MIT; licencias `LICENSE-HEADLESS-LMS-MIT.txt`, `LICENSE-MENTINGO-MIT.txt`, `LICENSE-EURON-MULTI-TENANT-MIT.txt`). Paleta de color no copiada: la identidad visual sigue siendo KELO.

## Pruebas
`npm test` (sincronía JS↔CSS, movimiento reducido, API).
