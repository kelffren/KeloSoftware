# KELO P2P Engine / KELO Transfer — validación

## Ejecutar

Node 24 recomendado; `npm start` habilita strip-types para Node 22.13+ porque
Render reutiliza directamente el broker TypeScript existente.

```sh
npm ci --ignore-scripts
node --test tests/p2p.test.mjs tests/p2p-http.test.mjs tests/remote-pairing.test.mjs
npm install --no-save --ignore-scripts playwright@1.61.1 uqr@0.1.2
node --experimental-strip-types --test modules/remote-engine/tests/protocol.test.ts
npx playwright install chromium
node scripts/p2p-browser-test.mjs
```

En Windows, `P2P_BROWSER_PATH` puede señalar msedge.exe instalado. Los tests
HTTP solo escuchan en 127.0.0.1. `P2P_TEST_BYTES` permite repetir con 104857600
y 1073741824 bytes sin reservar el archivo completo en RAM. La fuente de
estrés es determinista; la recepción se verifica byte a byte leyendo un stream
OPFS. Estas pruebas NO representan Windows–iPhone ni redes diferentes.
GitHub Actions ejecuta pruebas de protocolo/API y Chromium con 1 MiB.

## Arquitectura y contrato del piloto

- `src/p2p.mjs` monta `/p2p-api/v1` antes del parser global de 32 KB. Parser
  propio de 64 KB, endpoints cerrados a señalización, sin endpoint de subida.
  Supabase valida usuario y rol admin; también debe coincidir `COMPUTER_OWNER_ID`.
  Caché de validación de 15 s, solo hashes de bearer como índices. Ambos
  navegadores deben iniciar sesión con esa misma cuenta propietaria.
- Reutiliza `modules/remote-engine/signaling-dev/broker.ts` y `protocol/ice.ts`.
  Canje atómico, seis intentos de código, ocho creaciones por minuto,
  cuarenta sesiones, TTL y máximo dos horas; tokens indexados/almacenados como
  hashes. Buzones de señalización acotados. No guardar SDP/tokens en logs.
- `site/core/p2p-engine.js`: fachada compartida, API de datos/medios,
  negociación, tres intentos de ICE restart, estadísticas y cierre al perder
  la autorización de señalización durante 30 s. No hay secretos TURN.
- `site/core/p2p-transfer.js`: metadatos por DataChannel, consentimiento por
  archivo, hasta 32 entradas por sesión y 2 GiB por archivo; bloques de 16–48 KiB según el máximo SCTP negociado,
  un bloque en vuelo por archivo, SHA-256 por bloque y cadena de hashes que
  vincula orden y longitud. La cadena NO es el SHA-256 estándar del archivo.
  ACK solo después de escritura; confirmar final solo tras cerrar almacenamiento.
  Pausa admite completar un bloque en vuelo. El esquema conservador limita
  rendimiento aproximadamente a un bloque/RTT por transferencia: no prometer
  saturación de enlaces rápidos. Se puede optimizar con una ventana acotada
  después de validar Safari y contrapresión en almacenamiento.
- Reanudar recupera el último offset confirmado (incluso si se perdió su ACK)
  dentro de la misma sesión/página. El receptor conserva el escritor OPFS
  abierto. Cancelación/logout elimina parciales; los archivos completos tienen
  botones Descargar y Eliminar copia local. Cerrar la pestaña abruptamente
  puede dejar datos OPFS huérfanos; limpiar datos del sitio los elimina.
- `site/core/p2p-identity.js`: identidad ECDSA P-256 persistente en IndexedDB
  por propietario; clave privada no exportable. Firmas de SDP ligadas a sesión,
  rol y contador creciente; verificación antes de asignar descripción remota.
  Confianza recordada solo tras comparar huellas. No sustituye la autenticación
  Supabase ni el código de un uso; no se sincroniza entre navegadores.
- `site/core/p2p-panel.js`: botón KELO P2P dentro de Business OS; sin login
  paralelo ni copia de tokens. Comparación explícita de 96 bits de huellas DTLS
  antes de autorizar envío/recepción. E2EE del transporte mediante DTLS/SCTP;
  no significa cifrado local en reposo. Los clientes no deben aceptar códigos
  de identidad distintos. El usuario es responsable del canal de comparación.

Las APIs de aplicación son `pairDevice`, `connectDevice`, `disconnectDevice`,
`getConnectionStatus`, `getConnectionMetrics`, `sendData`, `receiveData`,
`sendFile`, `receiveFile`, `openDataChannel`, `openMediaStream`, `reconnect`,
`revokeDevice`. `discoverDevices` lista identidades verificadas recordadas localmente:
la disponibilidad de identidades sin sesión actual es desconocida. No afirmar
descubrimiento automático de red. `trustDevice` recuerda la identidad confirmada;
`forgetDevice` elimina confianza y corta la sesión activa correspondiente.
Las aplicaciones nuevas deben importar esta fachada. Remote de referencia
mantiene su demo existente; la captura/control Windows real no se habilita aquí.

## Publicación y límites de integración

Rama independiente basada en `feat/kelo-remote-pairing-ui` (PR #51), que aún
depende de `feat/kelo-remote-engine`. Publicar commits y PR no equivale a
desplegar main. Pages solo publica main y Render debe contener este cambio
antes de usar el botón en producción. Si el endpoint no existe, se muestra
el error real. No se han contratado recursos ni cambiado planes.

## Procedimiento físico obligatorio

Usar archivos propios de prueba, nunca datos de clientes. Abrir Business OS en
Edge Windows y Safari iPhone. Iniciar sesión como propietario en ambos.
Crear código en Windows, introducir ID/código en iPhone, comparar el código
de identidad en ambas pantallas y confirmarlo en ambas. Enviar archivo,
aceptar explícitamente, descargar y contrastar tamaño e integridad. En Windows:
`Get-FileHash -Algorithm SHA256 -LiteralPath <archivo>`; para el archivo que
recibe iPhone, devolverlo y comparar el hash en Windows.

| Caso | Evidencia necesaria | Estado físico |
|---|---|---|
| Misma WiFi | Ambos diagnósticos, bytes directos, hash ida/vuelta | NO EJECUTADO |
| Windows router, iPhone 5G | WiFi iPhone apagada, par no relay, hash ida/vuelta | NO EJECUTADO |
| WiFi diferentes | Confirmación de redes, diagnósticos, integridad | NO EJECUTADO |
| 1 MB / 100 MB / 1 GB | Recepción, descarga iOS, velocidad/ETA, memoria/espacio | NO EJECUTADO |
| Interrupción y recuperación | Offset antes/después, ningún bloque duplicado | NO EJECUTADO |
| WiFi → datos móviles | ICE restart, par nuevo o error honesto, reanudar | NO EJECUTADO |
| Revocación | Cierre local inmediato, remoto al detectar cierre/poll, envío denegado | NO EJECUTADO |
| Acceso no autorizado | Otro usuario, token ajeno, código usado/caducado rechazados | NO EJECUTADO |
| Render sin carga de archivo | HAR sin contenido privado, tamaños HTTP acotados vs archivo | NO EJECUTADO |
| NAT sin ruta | ICE failed/timeout; nada marcado conectado sin transporte | NO EJECUTADO |
| LAN sin Internet | Página cargada, intercambio manual local SDP, cero STUN/Render | NO EJECUTADO |

Exportar diagnóstico desde ambos extremos antes de desconectar. El JSON no
incluye IP, SDP, tokens ni nombres de archivo. Los contadores corresponden al
par ICE observado; un túnel VPN puede ocultar un relay externo y debe
documentarse por separado. Pérdida SCTP, CPU y ancho de banda no expuestos
se representan con null, nunca con mediciones inventadas.

## Evidencia automatizada local — 2026-12-04 UTC

- 14 pruebas de transferencia/broker/estadísticas/identidad PASS; 1 integración HTTP
  PASS; 3 pruebas de pairing existente PASS; 7 regresiones Remote PASS.
- Dos clientes Edge headless, loopback real WebRTC/UDP, recepción OPFS 1 MiB:
  SHA-256 idéntico, par host/host, bytes relay 0, señalización HTTP total 3920
  bytes, bytes ICE directos 1150997 (incluyen overhead). RTT observado 1 ms,
  no extrapolar a Internet. UI de 390 px sin overflow horizontal.
- La prueba posterior del mismo script verifica cada byte recibido mediante
  un stream y admite archivos grandes sin reservarlos completos en memoria.
- Render/Supabase productivos e iPhone físico: NO EJECUTADOS. La primera fase
  de aceptación sigue abierta hasta demostrar el caso Windows–iPhone/5G.

- Transferencia adicional de 100 MiB en dos clientes Edge/OPFS: cada byte
  verificado por lectura en streaming, 6674 bytes de señalización HTTP total,
  114301278 bytes ICE directos, 0 relay. No es una prueba física de iPhone.

## Continuación 2026-12-05 UTC

La primera prueba de 1 GiB agotó 900 s sin resultado final: FAIL por timeout,
no evidencia de integridad de 1 GiB. Una repetición instrumentada observó avance
(34.7 MB en 30 s, 103.1 MB en 90 s); se detuvo para aplicar bloques adaptativos
de hasta 48 KiB respetando `RTCSctpTransport.maxMessageSize`. La prueba final
de 1 GiB se registra por separado al terminar.

Regresiones adicionales: autenticación, navegación, módulos, sesión, renovación
y control de energía PASS. Se corrigió el test de límites de módulos para
normalizar separadores Windows, conservando sus comprobaciones de aislamiento.
Playwright sobre Business OS: control de computadora a 390/1280 px PASS.
Identidad ECDSA: la clave persiste tras recarga, no se puede exportar la privada,
la confianza se conserva y su eliminación se verifica en navegador.
