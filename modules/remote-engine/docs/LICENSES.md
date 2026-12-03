# Licencias

El código de `modules/remote-engine/` es original de KELO. No se copió código de terceros de escritorio remoto.

No se reutiliza, por licencia o porque no se vendió código:

| Proyecto | Licencia conocida | Uso |
|---|---|---|
| RustDesk | AGPL-3.0 | Ninguno. Incompatible con el cierre comercial de KELO |
| Sunshine / Moonlight | GPL-3.0 | Ninguno |
| QuickDesk | MIT, con Chromium Remoting BSD-3 | Ninguno. Sirvió como referencia de que un visor web y un host pueden separarse |
| Pion | MIT | Ninguno. WebRTC va por el `RTCPeerConnection` del navegador |
| coturn | BSD | No se incluye. TURN queda como URL externa sin credenciales |
| FreeRDP | Apache-2.0 | Ninguno |
| FreeRemoteDesk | No verificada en la fuente | Ninguno |

Dependencia incluida:

| Paquete | Versión | Licencia | Uso |
|---|---|---|---|
| uqr | 0.1.3 | MIT | Generar el SVG del QR de vinculación |

El STUN `stun:stun.l.google.com:19302` es un servicio público, no código vendido.
