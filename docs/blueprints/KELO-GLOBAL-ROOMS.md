# KELO GLOBAL ROOMS — Blueprint
Modos: 1 Universal (cada uno escucha en su idioma), 2 English Only (salida EN obligatoria, mostrar quién usa traducción vs voz natural), 3 Natural Voice (WebRTC directo, subtítulos locales opcionales), 4 Assisted English (voz natural EN + botón intérprete ES→EN puntual, sin mezclar audios).
Salas Academy: English Coffee, Beginners English, Business English, Job Interview, Natural English, Global Lounge.
Fases 0-9 sin saltar: Fase 0 (parcial, ver AUDIT) + Fase 1 laboratorio individual + **Fase 2 implementada en el laboratorio (2026-12-09)**: WebRTC P2P con señalización por enlace/código ($0, sin servidor nuevo), DataChannel de intervenciones y pista de audio para Voz Natural; modo traducido envía texto por DataChannel (emisor reconoce+traduce, §16) y el receptor sintetiza en local — transmitir audio PCM sintetizado sigue siendo Fase 3. Piloto con 10 alumnos: ver `docs/blueprints/KELO-GLOBAL-ROOMS-PILOT-10.md` (decisión del fundador: gratis primero, TURN propio solo cuando haya alumnos de pago). **Portado al repo el 2026-12-10 UTC en la rama `agent/muse/kelo-global-rooms` desde el laboratorio verificado (13/13 tests de lógica, re-ejecutados con las rutas del repo: 13/13). NO probado físicamente entre dos dispositivos; el MVP de §23 NO se declara cumplido.** Fases 3-9 NO implementadas.
Optimización multilingüe futura: English Only procesa en emisor; Universal reconoce una vez en emisor, envía texto, cada receptor traduce/sintetiza; no sintetizar idiomas sin oyentes; no traducir si origen==escucha.
Moderación Academy: bloqueo/silencio/denuncia requeridos antes de salas públicas; sin grabación por defecto; no guardar intervenciones ajenas sin autorización.
Monetización/constitución: función básica gratuita; Academy ≥80% gratis; comprador = alumno latino en USA que necesita practicar/hablar en salas; valor = conversar sin pagar intérprete por minuto; coste inferencia $0 (dispositivo del usuario); posible coste futuro solo TURN/servidor propio (declarar, no activar sin autorización); KPI = sesiones completadas, latencia p50/p95, frases guardadas, retorno D7.

## Rutas definitivas en este repo (auditoría 2026-12-10 UTC)
- Motor: `site/shared/engines/local-voice/` (no existía `site/shared/engines/`; se crea siguiendo el patrón de `site/shared/kelo-*`).
- Página de salas/laboratorio: `site/academy/rooms/index.html` (no existía; `site/academy/conversation/` e `site/interpreter/` quedan intactos).
- Configuración del piloto: `site/academy/rooms/pilot-config.mjs`. Pruebas: `tests/local-voice.test.mjs` y `tests/local-voice-phase2.test.mjs`.
- Relación con lo existente: Cicada NO está importado en `Tecnologías para Despiezar/` (sí están OpenVoice y MeloTTS); el piloto `site/interpreter/` usa SpeechRecognition/Translator del navegador (pueden usar servicios remotos) y este motor es su sucesor local-first, sin sustituirlo ni romperlo. `packages/kelo-voice/` (lectura en voz alta) y `modules/kelo-ts/` (voz local CPU) quedan como proveedores TTS candidatos vía contrato, no duplicados. KELO Meet (`meet.mjs`/`server.mjs`/`site/meet.html`) aporta el patrón de señalización por polling (solo interfaz aquí) y los servidores ICE ya en producción.
- Constitución (Art. 2 y 3): la función básica de Global Rooms es gratuita y Academy mantiene ≥80% gratuito; Global Rooms es práctica, no contenido de pago. Comprador/valor: alumno latino en USA; conversar y practicar sin pagar por minuto. Coste de inferencia $0; único disparador de gasto futuro = TURN propio cuando haya alumnos de pago (decisión del fundador 2026-12-09: piloto gratis con 10 alumnos primero). KPI: sesiones completadas del piloto, latencia p50/p95 por etapa, % conexiones directas vs relay, frases guardadas. Riesgos: TURN compartido best-effort, compatibilidad Safari/WebGPU sin probar, descarga inicial de modelos (~178 MB).

## Integración con KELO Meet — la interfaz vive en la videollamada (2026-12-10)
Orden del fundador (22:37): «créame una interfaz, ¿podrías adaptarlo a KELO Meet concretamente a la función hacer videollamada?». La función de videollamada de la app (site/app.js) abre `public/meet-mesh.html` en Render; las páginas 1:1 son `site/meet.html` (Pages) y `public/meet.html` (Render). La interfaz del intérprete se integró en las TRES, sin tocar el comportamiento de cámaras dinámicas (PR #165), el flujo de unión ni la configuración ICE.

Qué ve el usuario dentro de la llamada:
- Botón central grande en la zona de controles: 🎙️ VOZ NATURAL ↔ 🌐 VOZ TRADUCIDA. Al pasar a traducida, la pista de micrófono que Meet envía se silencia (nunca viajan las dos voces) y la voz va como texto; al volver a natural se restaura el estado previo del micrófono.
- Selector de modo de sala: Natural / English Only / Universal / Assisted English, más «Escucho en» (ES/EN) y «Hablo en» (ES/EN).
- Assisted English: tarjeta con botón «🆘 Intérprete — mantén pulsado y habla en español» (toque rápido = fijo, otro toque = soltar). Mientras está activo el micrófono hacia los pares se corta. Al terminar, la tarjeta muestra «Tu frase: …» en inglés con el original debajo y botón «Practicarla (guardar)» (mismo localStorage `kelo-phrases` que la página de salas).
- Subtítulos en la parte inferior del escenario/rejilla (parcial en cursiva + hasta 3 finales, caducan a los 12 s), con nombre del hablante.
- Insignia por cámara: VOZ NATURAL / VOZ TRADUCIDA. La propia siempre se conoce; la de un par SOLO aparece tras recibir su evento real de modo/intervención — si no llega, no se pinta nada.
- Chip de estado del motor con estados reales únicamente: Preparando motor / Descargando modelo (con % real) / Escuchando / Traduciendo / Generando voz / Transmitiendo / Modo no disponible (con motivo).

Cómo se conecta (auditoría):
- Meet NO tenía ningún DataChannel. La señalización de `meet.mjs` tiene lista blanca de tipos (`ready/offer/answer/ice/leave` en 1:1; `offer/answer/ice/layout/guardian` en mesh), así que los mensajes del intérprete NO pueden ir por señalización sin tocar el servidor: van por un DataChannel nuevo `kelo-interventions` creado sobre las RTCPeerConnection existentes al crearlas (antes de la oferta/respuesta; sin renegociación). Protocolo con namespace y versión en `site/meet-interpreter.mjs` (+ copia idéntica en `public/`, porque Render sirve `public/` y Pages sirve `site/`; un test verifica que son byte-idénticas).
- El motor `site/shared/engines/local-voice/` se importa de forma perezosa SOLO al activar la voz traducida o el intérprete de Assisted, tras un aviso con el tamaño (~178 MB). Entrar a una llamada normal no descarga nada. Las páginas servidas por Render importan el motor desde su URL pública de Pages.
- El receptor sintetiza la intervención con la voz de su dispositivo (speechSynthesis local). Si la intervención llega en un idioma distinto al de escucha y el receptor ya tiene el motor cargado, traduce en local; si no, muestra el subtítulo y declara el motivo en el chip.

Qué es real, qué es interfaz y qué falta:
- Real (código + tests de lógica): máquina de estados de modo con exclusividad, cola de subtítulos, insignias desde eventos, tarjeta Assisted, protocolo, cableado DataChannel en las 3 páginas, silencio de la pista original en modo traducido, carga perezosa con aviso.
- Solo interfaz/interfaz parcial: Personal Compute y clonación de voz siguen fuera de la llamada (contratos del motor, sin cambios).
- Fase 3 pendiente (igual que en salas): transmitir el AUDIO sintetizado en PCM; hoy viaja texto y sintetiza el receptor.
- Sin prueba física: nadie ha hecho todavía una llamada real de dos teléfonos con el intérprete activo. No se declara el MVP §23 cumplido.

Cómo probarlo con 2 teléfonos (fundador):
1. Merge de este PR y despliegue: Pages se actualiza solo; en Render, Manual Deploy de `kelo-software-inbox` (sirve public/meet.html y public/meet-mesh.html).
2. Teléfono A: crea una videollamada desde la app KELO (o abre el enlace de anfitrión). Teléfono B: abre el enlace de invitado desde otra red (datos móviles).
3. En ambos, pulsa «Unirme». Comprueba que las insignias muestran VOZ NATURAL en las dos cámaras.
4. En A, toca el botón central: acepta el aviso de descarga (~178 MB, solo la primera vez) y espera a «Escuchando». La insignia de A debe pasar a VOZ TRADUCIDA también en la pantalla de B.
5. A habla en español frases cortas: B debe ver el subtítulo en inglés y escuchar la frase en inglés con la voz de su dispositivo; A no debe oír su voz original en B.
6. B cambia «Modo de sala» a Assisted English, mantiene pulsado el botón del intérprete, dice una frase en español y suelta: debe ver «Tu frase: …» en inglés, guardarla con «Practicarla», y A debe recibirla.
7. Anota: tiempos de descarga, si alguna red necesitó TURN, y cualquier estado «Modo no disponible» con su motivo.
