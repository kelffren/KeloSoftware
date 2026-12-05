# KELO P2P Engine: decisiones y fuentes

Consultado 2026-12-04 UTC. Implementación original sobre APIs WebRTC del navegador;
no se ha copiado ni incorporado código de los seis proyectos estudiados.
Las licencias siguientes son las de sus repositorios, no las de servicios alojados,
clientes propietarios o todas sus dependencias transitivas. Revalidar un commit
concreto y conservar LICENSE/NOTICE antes de incorporar código en otra fase.

| Proyecto y licencia actual | Implementación examinada | Aplicación compatible en KELO |
|---|---|---|
| [Pion](https://github.com/pion/webrtc), [MIT](https://github.com/pion/webrtc/blob/master/LICENSE) | [DataChannel flow control](https://github.com/pion/webrtc/blob/master/examples/data-channels-flow-control/main.go) | `bufferedAmount`, umbral bajo y espera limitada. KELO añade ACK después de escritura, canal fiable/ordenado y bloques de 16–48 KiB según el máximo SCTP negociado. Pion es candidato para un agente Go futuro, no una dependencia del navegador. |
| [go-libp2p](https://github.com/libp2p/go-libp2p), [MIT](https://github.com/libp2p/go-libp2p/blob/master/LICENSE) | [holepuncher](https://github.com/libp2p/go-libp2p/blob/master/p2p/protocol/holepunch/holepuncher.go), [DCUtR](https://github.com/libp2p/specs/blob/master/relay/DCUtR.md) | Intentos acotados y sin negociaciones duplicadas. DCUtR sincroniza apertura directa por un relay ya establecido; no es un sustituto transparente de ICE ni existe una API Safari de sockets TCP/UDP arbitrarios. No añadir un relay libp2p solo para esta prueba. |
| [Tailscale](https://github.com/tailscale/tailscale), [BSD-3-Clause](https://github.com/tailscale/tailscale/blob/main/LICENSE) | [magicsock](https://github.com/tailscale/tailscale/blob/main/wgengine/magicsock/magicsock.go), [NAT traversal](https://tailscale.com/blog/how-nat-traversal-works) | Separar encuentro y datos; volver a comprobar la ruta al cambiar de red. ICE administra candidatos y UDP hole punching. Una VPN ya instalada puede proporcionar candidatos host; host no demuestra LAN física ni ausencia de relay dentro de la VPN. No instalar VPN ni abrir puertos automáticamente. |
| [Headscale](https://github.com/juanfont/headscale), [BSD-3-Clause](https://github.com/juanfont/headscale/blob/main/LICENSE) | [control server y alcance](https://github.com/juanfont/headscale/blob/main/README.md) | El plano de control intercambia identidad y rutas; no sustituye los clientes WireGuard. Requiere operación y aplicaciones nativas: alternativa futura, no infraestructura adicional inicial. |
| [LocalSend](https://github.com/localsend/localsend), [Apache-2.0](https://github.com/localsend/localsend/blob/main/LICENSE) | [Protocolo 2.2](https://github.com/localsend/protocol/blob/main/README.md) | Consentimiento sobre metadatos antes de transmitir, cancelación y almacenamiento local. Multicast UDP y servidor HTTP local requieren capacidades nativas; Safari no las ofrece. KELO proporciona intercambio manual de SDP local sin STUN/Render, con verificación de huella. |
| [Magic Wormhole](https://github.com/magic-wormhole/magic-wormhole), [MIT](https://github.com/magic-wormhole/magic-wormhole/blob/master/LICENSE) | [transit.py](https://github.com/magic-wormhole/magic-wormhole/blob/master/src/wormhole/transit.py), [diseño](https://magic-wormhole.readthedocs.io/en/latest/welcome.html) | Encuentro efímero separado de transferencia, estados explícitos y cierre de rutas fallidas. Su PAKE no se reproduce con criptografía casera: KELO usa Supabase + código de un uso del broker existente + DTLS y comparación de huellas. No afirmar equivalencia con PAKE. |

## Rutas y restricciones

ICE prueba candidatos host, server-reflexive y peer-reflexive. STUN descubre el
mapeo público; los connectivity checks realizan las aperturas UDP de NAT. Los
candidatos IPv6 que exponga el navegador participan en la misma negociación.
TCP simultaneous-open/hole punching requiere control de sockets que JavaScript
web no tiene. ICE-TCP depende del navegador y no se promete como fallback.
El motor registra el par seleccionado por `transport.selectedCandidatePairId`,
no deduce éxito de un SDP ni de una lista de candidatos. `host/host` se etiqueta
directo local con LAN/VPN por confirmar; no identifica topología detrás del SO.

Sin ruta comprobada se muestra un error de ICE; ese dato no identifica por sí
solo NAT simétrico, CGNAT, firewall, STUN bloqueado o ausencia del interlocutor.
TURN queda sin configurar. El contrato `buildIceServers` existente permite
credenciales futuras; no se suministran secretos TURN ni servicios de pago.
Si se autoriza un relay, medirlo por candidato `relay`, con identidad y permisos
iguales a la ruta directa. Render no es TURN.

## Coste y clientes

- [Render Free](https://render.com/docs/free): 750 horas por workspace/mes,
  suspensión tras 15 minutos sin tráfico entrante, arranque alrededor de un
  minuto, estado local efímero. Tráfico y builds consumen cuotas del workspace;
  pueden facturarse excedentes si hay método de pago. No se ha inspeccionado ni
  cambiado la facturación de esta cuenta. El objetivo incremental $0 no es una
  garantía de cuota disponible. Este piloto no crea servicios nuevos.
- [Supabase Free](https://supabase.com/pricing): 50.000 MAU, base de datos de
  500 MB, 5 GB de egreso, hasta dos proyectos activos y pausa tras una semana
  de inactividad según la página consultada. Este cambio usa Auth existente y
  no sube archivos ni crea buckets/tablas.
- [WebKit Storage Policy](https://webkit.org/blog/14403/updates-to-storage-policy/):
  cuotas por origen, estimaciones y posibilidad de expulsión de datos. La
  recepción exige OPFS y espacio estimado; si no están disponibles falla con
  motivo real. No se utiliza fallback que cargue un archivo grande en RAM.
  Safari puede suspender una pestaña en segundo plano: mantenerla abierta.
  Descargar a Archivos requiere un gesto del usuario; el comportamiento de
  archivos de 1 GiB en Safari físico aún debe comprobarse.

## Diferencias pendientes frente a la misión completa

El piloto autentica la cuenta propietaria y vincula la huella DTLS a una
identidad ECDSA P-256 persistente, con clave privada no exportable en IndexedDB.
Las descripciones llevan firma, contexto de sesión/rol y contador anti-replay.
La confianza es local a cada navegador/cuenta y se recuerda solo tras confirmación
explícita. `discoverDevices()` lista esas identidades y la sesión actual; no
existe directorio online ni descubrimiento LAN automático. La revocación elimina
la confianza local y cierra la sesión; nuevas sesiones requieren otro código. Las sesiones del
broker se pierden al reiniciar Render; no hay reanudación tras recarga/cierre
del navegador. No llamar a esto conectividad universal ni fase aceptada.
El agente nativo y el descubrimiento LAN automático siguen siendo dependencias
separadas; la referencia Remote de lienzo conserva su etiqueta demo.
