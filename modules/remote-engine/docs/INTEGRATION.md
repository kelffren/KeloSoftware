# INTEGRATION.md — contrato para ChatGPT

## Integración P2P añadida 2026-12-04

`src/p2p.mjs` reutiliza este broker y `protocol/ice.ts` en Render bajo
`/p2p-api/v1`, autenticando propietario mediante Supabase. El botón KELO P2P
en Business OS usa la fachada `site/core/p2p-engine.js` y KELO Transfer.
Consultar [validación y límites](P2P-VALIDATION.md) antes de afirmar despliegue
o conectividad Windows–iPhone. [Investigación](P2P-RESEARCH.md).
La referencia Remote de lienzo sigue siendo demo; no se activa captura Windows.

Grok entrega el motor. ChatGPT lo conecta a KELO Business OS. No hace falta reconstruir captura, órdenes, QR ni el broker.

## Qué está implementado

Módulo portable en `modules/remote-engine/`.

| Pieza | Archivo | Estado en este entorno |
|---|---|---|
| Código de un solo uso | `protocol/pairing.ts`, `signaling-dev/broker.ts` | Probado con `node:test` |
| Validación de órdenes y límite | `protocol/input.ts` | Probado |
| Perfiles 480p/720p/1080p | `protocol/quality.ts` | Probado |
| ICE sin TURN embebido | `protocol/ice.ts` | Probado |
| Broker y HTTP local | `signaling-dev/broker.ts`, `server.ts`, `main.ts` | Probado, puerto 8787, solo loopback |
| Gestos táctiles | `viewer/gestures.ts` | Probado |
| QR | `viewer/qr.ts` (uqr MIT) | Probado que emite SVG |
| Escritorio de demostración | `desktop/model.ts`, `desktop/draw.ts` | Modelo probado; el dibujo corre en el visor |
| Sesión WebRTC de referencia | `src/components/remote/live-session.ts` | Corre en el navegador. No hay una PC Windows en este entorno |
| Agente Windows visible | `agent/windows/kelo-remote-agent.ps1` | No ejecutado aquí. No toca UAC ni el escritorio seguro |
| Captura simulada | `agent/capture.ts` | Interfaz lista. DXGI y NVENC no se ejecutaron |

## Qué no se tocó

En `feat/kelo-remote-connect` ya existen y siguen siendo la fuente del encendido:

- `src/remote-pairing.mjs`
- `src/computer-power.mjs`
- `scripts/computer-pair.ps1`
- `scripts/computer-agent.ps1`

El motor nuevo no monta `/computer-api` y no apaga el equipo. El botón Cortar cierra la sesión de vídeo, no Windows.

## Cómo enchufarlo

1. Publicar el visor (la pantalla KELO Remote) en GitHub Pages dentro de la PWA.
2. Sustituir `createBroker()` en memoria por un adaptador que hable con Render usando el contrato de `PROTOCOL.md`. La firma ya es asíncrona.
3. Para modo `real`, pasar `assertRealOwner` al broker. Ahí se comprueba el usuario de Supabase y `app_metadata.kelo_admin`, igual que `mountComputerPower`. Sin esa función el modo `real` responde `real-gate`.
4. Persistir sesiones en tablas nuevas. No reutilizar la tabla de órdenes de apagado.
5. Guardar solo hashes de `code`, `hostToken` y `viewerToken`. RLS: el dueño lee sus sesiones; el agente solo entra con su token.
6. `GET /v1/turn` debe pasar a credenciales efímeras (coturn o equivalente). Tiempo de vida corto. Nunca un usuario y clave fijos dentro del JavaScript.
7. El agente de la PC abre el host con `KELO_REMOTE_HOST_URL`. El script PowerShell muestra la ventana «SESIÓN REMOTA» y el botón Detener. No instalarlo como servicio oculto.
8. Cuando haya backend de captura DXGI, implementar `CaptureBackend` (`agent/capture.ts`) y alimentar el mismo `RTCPeerConnection`. Hasta entonces el host de referencia captura un lienzo con `captureStream`.

## Variables

Ver `.env.example`. Ninguna tiene secreto real. `KELO_REMOTE_ALLOW_REAL=0` deja el modo real cerrado en el servidor de pruebas.

## Pruebas

```sh
node --experimental-strip-types --test modules/remote-engine/tests/protocol.test.ts
```

Señalización local, en otra terminal, sin ocupar el puerto del visor:

```sh
node --experimental-strip-types modules/remote-engine/signaling-dev/main.ts
```

## Pendiente de una computadora Windows real

No se inventan cifras de CPU, pérdida o latencia de una red 5G.

- Captura por Windows Graphics Capture o Desktop Duplication. La sonda GDI (`-ProbeCapture`) solo copia el escritorio interactivo del usuario que inició sesión y guarda un JPEG en `%TEMP%`. No atraviesa el escritorio seguro de UAC.
- Codificación por hardware (NVENC, Quick Sync, AMF). Hoy el navegador elige el codificador de WebRTC.
- Instalador firmado. Hoy hay un acceso directo de Inicio con `scripts/install-agent.ps1`, sin elevación.
- TURN cuando el iPhone en datos y la PC no logran P2P. El visor indica Reconectar y llama `restartIce`, pero sin TURN algunas redes no cerrarán.
- Medir CPU, memoria, fps y pérdida en el equipo del dueño.

## Separación demo / real

El visor de referencia crea sesiones `mode: "demo"`. El escritorio que se ve es un lienzo de KELO, no el monitor de la casa. La etiqueta lo dice. El modo `real` ni siquiera se crea si la puerta del dueño no está conectada.

## Fila para el mapa de ingeniería

| Control remoto de pantalla | `modules/remote-engine/` | Broker, órdenes, visor WebRTC y agente visible. No reemplaza `computer-power` |
