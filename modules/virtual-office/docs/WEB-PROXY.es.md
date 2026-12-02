# Navegador web de la oficina (KELO Web Proxy)

Ventana flotante con barra de dirección, atrás/adelante/recargar, minimizar a barra, arrastre libre y botones ▲▼ de capa. Se abre **dentro** de la oficina (botón de la brújula, junto al navegador remoto y la radio).

## Cómo funciona
- `public/kelo-proxy-sw.js` + `public/kelo-proxy-core.js`: Service Worker propio (sin código de terceros). Se registra con scope `…/oficina/~kp/` (dentro del directorio del script, así que no hace falta `Service-Worker-Allowed`, que GitHub Pages no permite). **No controla la página de la oficina**, solo el iframe del navegador.
- El SW reescribe HTML/CSS para que enlaces e imágenes vuelvan a pasar por él y pide las páginas al **reenvío** del servidor (`server/web-proxy.mjs`, `GET /api/web-proxy/f?u=`).
- **Los scripts de las páginas están deshabilitados a propósito**: el iframe va con `sandbox="allow-same-origin allow-forms"` y cada respuesta lleva CSP `script-src 'none'`. Las páginas proxificadas comparten origen con la app (`kelffren.github.io`), así que ejecutar su JavaScript daría acceso a lo guardado por la app. Sitios que necesitan JS, login, captchas (Google, YouTube, bancos, Cloudflare) no funcionan: usar el navegador Chromium remoto.
- Solo GET; los formularios se envían como búsqueda GET. Sin cookies ni credenciales reenviadas.
- **Modo demo** (Pages, sin servidor de reenvío): el SW sirve un sitio de demostración propio (`demo.kelo.invalid`) por el mismo reescritor, CSP y sandbox. La ventana lo etiqueta «modo demo». Sitios reales muestran un error explicando que falta el reenvío.

## Cuándo usar cada navegador
| | Web proxy (este) | Navegador remoto (Chromium) |
|---|---|---|
| Qué es | Páginas reescritas, sin JS | Chromium real en un gateway |
| Sirve para | Leer artículos, documentación, páginas simples | Sitios con JS, login, vídeo |
| Coste en Render gratis | Bajo (solo reenvío) | Necesita gateway aparte |

## Licencias (investigación)
- **Heli** (`tacticalarms1/Heli`, Unlicense, último commit `f0198df` 2025-03-02): no usa Service Worker; reenvía por CORS proxies públicos de terceros. No usado.
- **jsproxy** (EtherDream, MIT, último commit `be161ed` 2020-02-19): abandonado; necesita nginx o Cloudflare Worker. No usado (solo su modelo).
- **Ultraviolet** (`16f3235`, archivado; `package.json` MIT pero `LICENSE` AGPL-3.0), **Scramjet** (`5910487`, AGPL-3.0-only, requiere Rust/wasm), **epoxy-transport** (AGPL-3.0-only), **wisp-server-node** (AGPL, archivado): AGPL, **no vendorizados**. Usarlos exigiría decisión explícita del dueño y un origen propio.
- **Rammerhead** (MIT, `9d1bafa`): reescribe en el servidor; no cabe en Render gratis.
- Este módulo no incluye ningún código AGPL/GPL.

## Servidor de reenvío: apagado por defecto
Variables (todas en el servicio de Render):
- `WEB_PROXY_ENABLED=1` — enciende el reenvío.
- `WEB_PROXY_SECRET` — ≥ 32 caracteres (firma los tokens).
- `WEB_PROXY_ALLOW_HOSTS` — lista separada por comas (`example.com,*.wikipedia.org`), **o** `WEB_PROXY_ALLOW_ANY=1` (acepta el riesgo de proxy abierto, aunque con el resto de mitigaciones).
- Opcionales: `WEB_PROXY_DENY_HOSTS`, `WEB_PROXY_DAILY_MB` (def. 60), `WEB_PROXY_MAX_BYTES` (3 MB), `WEB_PROXY_TOKEN_BYTES` (25 MB), `WEB_PROXY_TOKEN_PER_MINUTE` (90), `WEB_PROXY_IP_PER_MINUTE` (120), `WEB_PROXY_TIMEOUT_MS` (15000). `ALLOWED_ORIGINS` del servidor debe incluir `https://kelffren.github.io`.

Mitigaciones (con tests): token HMAC de 20 min entregado solo por el socket de una sala; solo http(s) en 80/443/8080/8443; sin credenciales en la URL; DNS resuelto en el servidor con todas las IPs públicas y conexión fijada a la IP comprobada (sin rebinding); bloqueo de loopback, privadas, link-local/metadatos, CGNAT, multicast, IPv6 mapeado/embebido; redirecciones manuales (máx. 5) revalidadas; GET/HEAD; lista de tipos permitidos (sin vídeo/audio/descargas); tope de tamaño, tiempo, concurrencia, tasa por IP y token, cuota por token y diaria; logs sin URLs.

**Ancho de banda:** Render gratis incluye 5 GB/mes de salida para todo el workspace; superarlo sin método de pago **suspende todos los servicios gratis** (también la oficina). Por eso la cuota diaria por defecto es baja. Además, 512 MB de RAM, 0,1 CPU y se duerme a los 15 min (despertar ≈ 1 min).

## Pruebas
- `tests/web-proxy.test.mjs`, `tests/web-browser.test.mjs` (`npm test`).
- `e2e/web-browser-e2e.mjs <url> <dir> [demo|forward]` (Playwright; modo forward con `e2e/web-browser-server.mjs`).
