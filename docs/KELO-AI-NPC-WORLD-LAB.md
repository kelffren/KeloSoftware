# AI NPC World — laboratorio jugable

Copia independiente para probar el juego original desde el teléfono. No está integrada en Academy. La importación upstream no se modifica.

## En 60 segundos

- Para qué: entrar a la aldea 3D, caminar y hablar con los NPC.
- Enlace: https://kelffren.github.io/KeloSoftware/lab/ai-npc-world/
- Entrada del navegador: [site/lab/ai-npc-world/index.html](../site/lab/ai-npc-world/index.html). Carga `playground.css` y `ai-npc-world.iife.js`.
- Motor: Three.js dentro del paquete MIT `@ugonfor/ai-npc-world` 0.1.1. Fuente intacta en `Tecnologías para Despiezar/ai-npc-world/` (upstream `ca017336724e0ad151eb6a5b9448d8be1a0882a0`).
- Cómo se mueve: ratón/teclado WASD, Shift correr, E hablar, Espacio recentrar, P pausa. En pantalla estrecha aparece el joystick, Hablar, Correr y Reset View que ya trae el original.
- Conversación: el juego hace `POST` a `https://kelo-software-inbox.onrender.com/lab-api/npc-chat`. El adaptador [src/ai-gateway/npc-lab.mjs](../src/ai-gateway/npc-lab.mjs) usa una llave que ya viva en Render (`KELO_AI_*` o el baúl). No hay llave en esta página.
- Si el adaptador no está desplegado o no hay proveedor, el juego sigue con las frases locales originales. Eso no es una respuesta de IA.
- Memoria compartida y varios jugadores requieren Firebase. Este laboratorio no lo configura. El guardado local del original (Save/Load) sigue en el navegador.

## Cómo se reconstruye el bundle

Desde la copia upstream, sin ejecutar el servidor original:

```
npm install --ignore-scripts
npm run build --workspace=@ugonfor/ai-npc-world
```

Copiar `packages/core/dist/ai-npc-world.iife.js` y `packages/core/styles/playground.css` a `site/lab/ai-npc-world/`. Pages publica `site/` con el workflow existente. No hace falta cambiar ese workflow: Guardian incluye solo rutas `html/js/css/svg/png/webmanifest`.

## Contrato del adaptador

`mountNpcLab` en `server.mjs`. `GET /lab-api/npc-chat` responde `{ready:true|false}` y no revela llaves. `POST` exige `userMessage`, recorta persona y memoria, y devuelve `reply`, `model`, `suggestions`, `emotion`, `farewell`, `action`, `mention`. Solo origen `https://kelffren.github.io` si el navegador envía `Origin`. Tope: 8 por IP cada 10 minutos y 80 al día por proceso. Proveedores: Groq, Gemini, SambaNova, NVIDIA, en ese orden. Horde no se usa.

## Prueba

`node --test tests/npc-lab.test.mjs` cubre el contrato con un proveedor simulado. Una conversación real solo cuenta si el `POST` público devuelve `model` de un proveedor y un `reply` que no sea una frase fija del cliente.

## Licencias y gráficos

MIT de Hyogon Ryu, más Three.js MIT empaquetado. Los gráficos de esta build son mallas generadas en código (terreno, casas, objetos, personajes). No se copiaron texturas ni audio: el original pide `/assets/audio/*.mp3` y esos archivos no vinieron en la importación. Ver `site/lab/ai-npc-world/NOTICE.txt`.

## Qué no hacer todavía

No reescribir el pueblo, no meterlo en Academy y no pegar una llave en el HTML. Firebase, clima de Seúl y Turnstile quedan fuera: piden cuentas que este laboratorio no abre.

## Coste

Sin servicio nuevo, sin facturación nueva. El diálogo real gasta la cuota que el AI Gateway ya tenga configurada. El tope de 80 diálogos al día es un límite de proceso, no una factura.

## Registro de la importación

La importación MIT quedó en el commit `377c6a60ae3c2c8bda8dcb3f92d82d50bf0dbe85` (2026-12-08T23:45:29Z, mensaje `Import AI NPC World for isolated research`) y no escribió un evento de Agent Ledger. Esta tarea no reescribe ese pasado: lo anota como hallazgo, con el SHA real, en un evento nuevo.
