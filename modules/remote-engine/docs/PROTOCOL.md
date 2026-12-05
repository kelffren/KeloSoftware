# PROTOCOL.md — KELO Remote Engine

## Extensión KELO P2P / Transfer v1

El adaptador `/p2p-api/v1` usa el mismo broker, requiere bearer Supabase del
propietario en todas las rutas y no admite cargas de archivo ni mensajes de
aplicación. Los tokens de sesión se guardan como hashes también en memoria.
SDP `offer/answer` en P2P añade `identity: {publicKey, context, counter, signature}`:
JWK público ECDSA P-256, contexto `sessionId:host|viewer`, contador creciente y
firma SHA-256/ECDSA hexadecimal sobre JSON
`["kelo-p2p-identity-v1",context,counter,type,sdp]`. El receptor verifica firma y
anti-replay antes de `setRemoteDescription`. La referencia demo conserva SDP sin
esta extensión; no puede usarse como cliente Transfer autenticado.

`kelo-transfer-v1` transporta metadatos y bloques exclusivamente por DTLS/SCTP.
Ver [P2P-VALIDATION](P2P-VALIDATION.md) para ACK persistido, límites, reanudación,
verificación de huellas, confianza local y pruebas físicas pendientes. El
estado `live` del broker significa que hubo respuesta SDP; la UI P2P no lo
interpreta como una conexión de transporte comprobada.

Contrato de comunicación entre el agente (host) y el visor. La señalización y el medio van separados. Este documento es la pieza que ChatGPT integra con Render y Supabase sin reescribir el motor.

## Transportes

1. Señalización. HTTP JSON en desarrollo (`signaling-dev/server.ts`). En producción el mismo cuerpo viaja por el relay de Render. El motor no abre sockets permanentes: `POST` publica y `POST /v1/signals/pull` recoge.
2. Medio y control. WebRTC P2P. Un `MediaStreamTrack` de vídeo y un `RTCDataChannel` ordenado llamado `kelo-input`.
3. STUN por defecto: `stun:stun.l.google.com:19302`. TURN no viaja en el cliente. `GET /v1/turn` responde `501 turn-ephemeral-not-configured` hasta que Render emita credenciales efímeras.

## Estados

`waiting` → `authorized` → `connecting` → `live` ↔ `reconnecting` → `ended`

Cierres terminales: `ended`, `revoked`, `expired`.

- `waiting`: el host creó la sesión y el código aún no se quema.
- `authorized`: el dueño entregó el código correcto.
- `connecting`: hay oferta SDP.
- `live`: hay respuesta SDP.
- `reconnecting`: un `hello` con `{ "phase": "reconnecting" }` durante `live` o `connecting`.
- `ended`: `bye` o `POST /v1/end`.
- `revoked`: el host revoca, o hay 6 códigos malos.
- `expired`: pasó el TTL sin actividad. Cada `pull` del host alarga 2 minutos, con tope de 2 horas desde la creación.

## REST de desarrollo

Base: `http://127.0.0.1:8787`. Sin secretos de infraestructura.

| Método y ruta | Cuerpo | Resultado |
|---|---|---|
| `GET /health` | — | `{ ok, service }` |
| `GET /v1/turn` | — | `501` hasta credencial efímera |
| `POST /v1/sessions` | `{ mode: "demo"\|"real", ownerKey? }` | `201` `{ sessionId, code, hostToken, expiresAt, mode, state }` o `429` `{ error }` |
| `POST /v1/sessions/authorize` | `{ sessionId, code }` | `200` `{ viewerToken, sessionId, state }` o `401` |
| `POST /v1/signals` | `{ token, type, payload }` | `202` `{ ok, seq }` |
| `POST /v1/signals/pull` | `{ token, since }` | `{ ok, state, mode, messages }` |
| `POST /v1/revoke` | `{ hostToken }` | `{ ok }` |
| `POST /v1/end` | `{ token }` | `{ ok }` |
| `GET /v1/availability?sessionId=` | — | `{ state, mode, hostOnline, viewerOnline }` |

`hostOnline` / `viewerOnline` son verdad si ese rol hizo `pull` o `post` en los últimos 25 segundos.

### Errores de `createSession`

- `real-gate`: modo `real` sin `assertRealOwner` que devuelva verdad. El modo demostración no usa esa puerta.
- `rate`: más de 8 creaciones por minuto y `ownerKey`.
- `capacity`: más de 40 sesiones vivas en el broker de memoria.
- `mode`: modo distinto de `demo` o `real`.

### Autorización

El código son 8 símbolos de `ABCDEFGHJKLMNPQRSTUVWXYZ23456789`, se muestra `XXXX-XXXX` y se acepta con o sin guion. Se guarda solo el SHA-256. Un acierto lo quema. Seis fallos revocan la sesión. Un token ajeno recibe `unauthorized`.

Los tokens de host y visor son hex de 32 bytes. Viven en memoria del broker de desarrollo. En Supabase deben guardarse hasheados.

## Mensajes de señalización

`type` es `offer`, `answer`, `ice`, `bye`, `quality` o `hello`.

```json
{ "type": "offer", "sdp": "v=0..." }
{ "type": "answer", "sdp": "v=0..." }
{ "candidate": "candidate:...", "sdpMid": "0", "sdpMLineIndex": 0 }
{ "profile": "mvp" }
{ "phase": "reconnecting" }
```

Reglas:

- Solo el host envía `offer`, y solo desde `authorized`, `connecting`, `live` o `reconnecting`.
- Solo el visor envía `answer`, y solo desde `connecting`, `live` o `reconnecting`.
- `ice` puede adelantarse a la descripción remota; el receptor lo encola.
- SDP máximo 60 000 caracteres. Cuerpo HTTP máximo 100 KB. 80 señales cada 10 segundos por token.
- El audit no guarda SDP ni códigos. Solo `created`, `authorized`, `rejected-code`, `offer`, `answer`, `revoked`, `ended`, `expired`.

## Canal `kelo-input`

JSON, una orden por mensaje. `seq` entero ≥ 0. Coordenadas normalizadas 0..1. El host descarta lo que `parseInput` no acepte y aplica un tope de 120 órdenes por segundo.

| `t` | Campos |
|---|---|
| `move` | `x`, `y`, `seq` |
| `button` | `button` `left\|right\|middle`, `down`, `x`, `y`, `seq` |
| `wheel` | `dx`, `dy` entre -240 y 240, `seq` |
| `key` | `code`, `down`, `seq` |
| `tap` | `x`, `y`, `seq` |
| `quality` | `profile` `mvp\|hd\|full`, `seq` |
| `ping` / `pong` | `id` hex de 4 a 32, `t0`, `seq` |

`code` de teclado solo admite una letra, dígito, espacio, o `Backspace`, `Enter`, `Space`, `ArrowUp`, `ArrowDown`, `ArrowLeft`, `ArrowRight`.

`quality` no es un clic. Perfiles:

| id | tamaño | fps | bitrate máximo |
|---|---|---|---|
| `mvp` | 854×480 | 15 | 800 kbps |
| `hd` | 1280×720 | 30 | 2.5 Mbps |
| `full` | 1920×1080 | 60 | 6 Mbps |

`adaptProfile` baja un escalón si la pérdida supera 4 % o el RTT supera 220 ms. Sube tras 3 muestras seguidas con pérdida bajo 1 % y RTT bajo 90 ms. El visor de referencia no sube solo: la subida automática se deja para el agente cuando mida CPU.

## QR

Texto `krc:v1:{sessionId}:{code}`. `sessionId` es hex de 8 bytes.

## Lo que este contrato no hace

No sustituye `src/remote-pairing.mjs` ni `/computer-api` de encendido y apagado. No lleva la sesión de Supabase. No elige el TURN de producción.
