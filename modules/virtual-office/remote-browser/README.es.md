# Navegador embebido en la oficina virtual (remote-browser)

Copia de [mystxcal/remote-browser](https://github.com/mystxcal/remote-browser) (Apache-2.0, commit `2c9fb2a8…`) adaptada para abrirse desde la oficina virtual de KELO como una ventana flotante, igual que el teléfono o la pizarra. Cambios y atribución: [`KELO-CHANGES.md`](./KELO-CHANGES.md). Licencia: [`LICENSE`](./LICENSE) y [`NOTICE`](./NOTICE) (sin modificar).

## Lo que la oficina realmente usa (aclaración)
El encargo mencionaba Phaser y Colyseus. **No existen en el proyecto.** La oficina usa una escena SVG (`VivoScene`), WebSocket plano con la librería `ws` (`/ws?room=<slug>`, mensajes JSON), el catálogo `shared/office-objects.js` y `FloatingWindow`/`SmartDock` de React. La integración se hizo sobre eso. Los "tiles" de video del encargo equivalen a los carriles de medios WebRTC de upstream (canvas/video).

## Arquitectura
- **Recorder (agent, `packages/agent`)**: script rrweb que el gateway inyecta en Chromium por CDP. Graba el DOM y los eventos de la pestaña.
- **Gateway (`packages/gateway`)**: servicio Fastify + `ws`. Controla **un único Chromium compartido** (sesión "dev"), reparte el DOM grabado a los espectadores y recibe la entrada del conductor. Sirve los assets de la página mediante URLs selladas (AES-GCM) `/s/<sid>/a/*`. Modo embed KELO en `packages/gateway/src/kelo/`.
- **Viewer adaptado (`packages/viewer`)**: app Preact que reconstruye el DOM en un iframe aislado. Para KELO se compila como `embed.html` (build commiteado en `public/remote-browser/viewer/`) y se monta en un `<iframe>` del mismo origen dentro de `RemoteBrowserWindow` (React, `src/remoteBrowser/`), que reutiliza `FloatingWindow` (arrastre, z-index, redimensionado).
- **Servidor de la oficina (`server/remote-browser.mjs`)**: valida al usuario, pide la sesión al broker del gateway y reenvía el viewer por un proxy estrecho `/rb` (túnel de bytes WS y GET de assets con lista de permitidos).

## Handshake
1. El usuario camina junto a un ordenador y pulsa X (o el aviso). El cliente envía `browser:open` por el WebSocket de la oficina.
2. El servidor de la oficina (con límite de tasa y exigiendo haber entrado a la sala) llama a `POST /kelo/v1/session` del gateway con `REMOTE_BROWSER_BROKER_SECRET` (cabecera `cache-control: no-store`).
3. El gateway devuelve un token HMAC de vida corta (10 min por defecto). El servidor lo envía **solo al solicitante** como `browser:session` (o `browser:error` con un código).
4. El cliente carga el viewer en el iframe y le pasa la sesión por `postMessage`. El viewer abre el WS a `/rb/ws` con el token en `Sec-WebSocket-Protocol` (`kelo-rb.v1`, `kelo-rb.token.<token>`), nunca en la URL ni en cookies.
5. El token no se escribe en logs (hay tests que lo comprueban).

## Botón y modo demo
- **Botón:** en la barra de controles de la oficina, justo después de "Compartir pantalla": `IconButton` con `aria-label="Abrir navegador KELO"` y clase `kelo-browser-button` (`src/App.tsx`). Abre/cierra `RemoteBrowserWindow` igual que el aviso "Pulsa X" junto a un ordenador.
- **Modo demo (`src/remoteBrowser/mockGateway.ts`):** GitHub Pages es estático y no puede ejecutar Chromium ni el gateway. Si la oficina está sin conexión, el gateway está desactivado/mal configurado/no responde (`disabled`, `misconfigured`, `unavailable`) o no hay respuesta en 7 s, la ventana ejecuta el mismo handshake contra un gateway simulado (token local `demo.*`, sin ningún poder) y muestra el rótulo visible **"modo demo"** con dos páginas de prueba (contador interactivo y un patrón animado que representa un stream) en un iframe `sandbox="allow-scripts"` con CSP sin red. **El modo demo no monta el viewer real**: es una simulación. Con un gateway configurado (`browser:session`) se usa siempre el real; `busy`/`full` siguen siendo errores reales. El botón "Usar gateway real" reintenta.

## Límites de recursos (planes gratis)
- Un Chromium compartido para toda la oficina, no uno por usuario.
- Por defecto: 5 espectadores, 4 pestañas, 45 s de inactividad sin espectadores y 180 s sin entrada del conductor (cierre con código 4408). Configurable con `KELO_MAX_VIEWERS`, `KELO_MAX_TABS`, `KELO_IDLE_NO_VIEWERS_MS`, `KELO_IDLE_NO_INPUT_MS`, `KELO_TOKEN_TTL_SECONDS`.
- Al expirar la inactividad se **reinicia** el navegador compartido (pestañas, cookies y almacenamiento), para que un usuario no herede la sesión del anterior.
- **Render, plan Free: 0.1 CPU / 512 MB RAM**, se duerme tras 15 min sin tráfico, no recibe tráfico de red privada y no tiene SSH. Fuente: <https://render.com/docs/free> (glosario "compute plan"). Chromium + gateway no caben de forma fiable en 512 MB: la recomendación es una VM/instancia de pago pequeña (≥1–2 GB) para el gateway (`compose.kelo.yml`: `mem_limit` de 1536 MB para Chromium y 256 MB para el gateway), manteniendo la oficina en el plan Free. El gateway debe tener URL pública con HTTPS (el Free de Render no recibe tráfico privado).

## Seguridad
- **SSRF:** `url-policy.ts` solo permite `http(s)` públicos y bloquea `file:`, `javascript:`, `data:`, `chrome:`, etc., además de loopback, redes privadas, link-local (p. ej. `169.254.169.254`) y credenciales en la URL. Se aplica a la navegación del usuario y a cada subrequest (intercepción CDP `Fetch`, caché DNS de 30 s). `KELO_UNSAFE_ALLOW_PRIVATE_NETWORK` se rechaza con `NODE_ENV=production`.
- Token por subprotocolo, de vida corta, sin logs; el proxy no reenvía cookies ni `Origin`.
- Subidas y descargas desactivadas en modo embed; sin rutas de puerta/invitación upstream.
- Viewer aislado en iframe; assets solo por capacidades selladas.
- Riesgos residuales: DNS rebinding entre la comprobación y la conexión; sin TURN (WebRTC solo con STUN por defecto); el build del viewer está commiteado (hay que regenerarlo con `scripts/build-office-viewer.sh`); el servidor de la oficina y el gateway comparten un secreto estático.

## Variables de entorno
Gateway: `KELO_EMBED_BROKER_SECRET` (≥32 caracteres; activa el modo embed). Servidor de la oficina: `REMOTE_BROWSER_GATEWAY_URL` y `REMOTE_BROWSER_BROKER_SECRET` (juntas; sin ellas la función queda desactivada y el cliente muestra el error). Ejemplo en `kelo.env.example`. Ejecución: `docker compose -f compose.kelo.yml up -d --build`.

## Estado / lo que falta
| Punto | Estado |
|---|---|
| Tests del monorepo (protocol 19, agent 27, viewer 144, gateway 251 = 441) y typecheck | VERIFICADO |
| Tests del office (75: 63 previos + 12 nuevos) y `npm run build` | VERIFICADO |
| E2E real con Chromium + gateway + oficina (`e2e/embed-e2e.mjs`, 12/12): handshake, ventana flotante, navegación, clic y teclado, arrastre, reset por inactividad, bloqueo SSRF | VERIFICADO (local) |
| El `<video>` no se recrea con las mutaciones del DOM | VERIFICADO (identidad del nodo conservada) |
| **Carril WebRTC (negociación de pistas de video)** | **NO VERIFICADO**: la prueba de aceptación de upstream (`test:rtc-media`) falla igual en este entorno con el upstream sin modificar |
| **Build de Docker / `compose.kelo.yml`** | **NO VERIFICADO** (no hay docker en el entorno) |
| Despliegue en Render (gateway real) | NO HECHO |
| Verificación en GitHub Pages | Una rama de feature no se despliega; se verifica tras el merge a `main` |
| Regenerar `pnpm-lock.yaml` tras cambios de dependencias | Pendiente (hoy el lock es el de upstream; `--frozen-lockfile` pasa) |
| CI que reconstruya el viewer embebido y ejecute el E2E | Pendiente |
| Mitigar DNS rebinding y añadir TURN | Pendiente |
