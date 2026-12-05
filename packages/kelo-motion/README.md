# @kelo/motion
Tokens de movimiento KELO: duraciones, curvas, keyframes y clases CSS de un solo uso, con `prefers-reduced-motion` incluido. Sin dependencias; navegador y Node.

## Uso
```js
import '…/packages/kelo-motion/src/motion.css';           // tokens --kelo-* y clases .kelo-motion-*
import { motionClass, playMotion, MOTIONS } from '…/packages/kelo-motion/src/index.js';
<div className={motionClass('slide-up')} />               // CSS
playMotion(element, 'pop-in');                             // Web Animations API; null si el usuario pide menos movimiento
```
Movimientos: `fade-in`, `fade-out`, `pop-in`, `slide-in-right`, `slide-in-left`, `slide-up`, `rise`, `shimmer`.

## Dónde se usa
Oficina virtual: apertura de ventanas (`FloatingWindow.tsx`), indicador de carga de herramientas (`tools/ToolSlot.tsx`), mensajes del chat (`chat/ChatView.tsx`).

## Procedencia y licencia
Vocabulario y curvas adaptados de Euron Open LMS `packages/ui/tailwind-preset.ts` @ 612cbe22461c58b99e44ddf8413eb7b49fe7f5c6 (MIT, `LICENSE-EURON-OPEN-LMS.txt`). Paleta de color no copiada: la identidad visual sigue siendo KELO.

## Pruebas
`npm test` (sincronía JS↔CSS, movimiento reducido, API).
