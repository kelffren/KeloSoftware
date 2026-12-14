# KELO Global Rooms — enlace único, TURN propio y traducción en vivo

Actualizado: 2026-12-14 (bloque 1, task `20261214-grok-global-rooms-b1-t54u`).

## Cómo funciona (lo que se reutilizó)
- **Señalización: la API YA existente de KELO Meet** (`meet.mjs`, servicio Render `kelo-software-inbox`).
  Mismas salas en memoria, mismas llaves de 256 bits, mismo protocolo mesh (`/meet-api/:id/mesh`) que usa `public/meet-mesh.html`.
- **Añadido en `meet.mjs`** (solo lo que faltaba, sin tocar las salas clásicas de Meet):
  - `POST /meet-api/short` → `{code}`: código público de 6 caracteres (sin I, L, O, 0, 1), límite 40/10 min por IP.
  - `POST /meet-api/short/:code` → `{id, key, iceServers}`: resuelve el código a la sala de Meet (llave de invitado). Hasta **6** personas.
  - `GET /meet-api/ice`: servidores ICE (ver abajo).
  - `GET /meet-api/translate?q=&from=&to=`: traducción de respaldo gratis (gtx / MyMemory), con caché y límite por IP.
  - Tipo de señal `restart` (ICE restart) solo en salas de código corto.
- **Cliente**: `site/academy/rooms/rooms-net.mjs` (código, enlace `?r=`, cliente HTTP), `mesh-transport.mjs`
  (un RTCPeerConnection por par, DataChannel `kelo-interventions` con N pares, bitrate adaptativo, reconexión).
  El respaldo manual P2P (código largo, `WebRTCRoomTransport`) sigue en «Participantes → Respaldo sin servidor».

## Enlace
`https://kelffren.github.io/KeloSoftware/academy/rooms/?r=ABC234` — el amigo lo abre, escribe su nombre y toca «Unirse».

## TURN: qué hay en keloacademy.com (investigado 2026-12-14)
- `keloacademy.com` / `www` / `app` / `turn`: DNS en **Porkbun**, web en el hosting de Porkbun (link-in-bio, comodín *.keloacademy.com). No es un servidor propio.
- `api.keloacademy.com` → **135.148.42.71** (VPS de **OVH**, Virginia). Responde HTTPS `/health` → `{"ok":true,"mode":"free"}`, SSH (22) abierto,
  y **coturn 4.6.1 ya corriendo en 3478 TCP y UDP** (realm `kelo`, exige credenciales). 5349/TLS cerrado.
- No hay acceso SSH desde los bots ni el secreto del coturn: **no se inventaron credenciales**.

## Activar el TURN propio (1 variable en Render)
En el servicio Render **kelo-software-inbox** → Environment, añadir:

| Variable | Valor |
|---|---|
| `TURN_URLS` | `turn:api.keloacademy.com:3478?transport=udp,turn:api.keloacademy.com:3478?transport=tcp` |
| `TURN_SECRET` | el valor de `static-auth-secret` de `/etc/turnserver.conf` del VPS (16+ caracteres) |
| `STUN_URLS` (opcional) | `stun:api.keloacademy.com:3478` |
| `TURN_TTL_SECONDS` (opcional) | `3600` |

El servidor firma credenciales efímeras (TURN REST API: `usuario = expira:id`, `clave = base64(HMAC-SHA1(secreto, usuario))`).
El secreto nunca llega al navegador. Comprobar: `GET https://kelo-software-inbox.onrender.com/meet-api/ice` → `"source":"own-turn-ephemeral"`.

Si el coturn usa usuario/clave fijos (`user=...` en vez de `use-auth-secret`), en lugar de `TURN_SECRET` poner `TURN_USERNAME` y `TURN_CREDENTIAL`.

### Si el coturn aún no usa secreto compartido (en el VPS, por SSH)
```bash
sudo cp deploy/coturn/turnserver.conf /etc/turnserver.conf   # o editar el existente
SECRET=$(openssl rand -hex 32); sudo sed -i "s/^static-auth-secret=.*/static-auth-secret=$SECRET/" /etc/turnserver.conf
sudo systemctl restart coturn && echo "TURN_SECRET=$SECRET  (pegar en Render)"
sudo ufw allow 3478/tcp; sudo ufw allow 3478/udp; sudo ufw allow 49152:65535/udp
```
(Plantilla en `deploy/coturn/turnserver.conf`.)

## Sin TURN propio
Se usan STUN públicos (Google/Cloudflare) + el relay comunitario Open Relay. **Aviso**: el 2026-12-14 Open Relay no respondió
(TCP 80/443 sin respuesta STUN), así que entre redes muy cerradas (algunos datos móviles con NAT simétrico) la llamada puede no conectar
hasta activar `TURN_SECRET`. En wifi doméstico normal STUN suele bastar.

## Traducción en vivo
- Quien habla: reconocimiento de voz del navegador (Web Speech: Chrome Android, Safari iPhone). Viaja **texto** por el DataChannel.
- Quien escucha: traduce a su idioma («Leo / oigo en») con la API Translator del navegador si el modelo ya está descargado; si no, con
  `/meet-api/translate` (gratis, sin claves). Subtítulo sobre el video y, opcional, voz con `speechSynthesis`.
- Si el navegador no reconoce voz, la interfaz lo dice y esa persona igual ve traducidos los subtítulos de los demás.
- El intérprete Whisper local (178 MB) sigue disponible como opción avanzada.
