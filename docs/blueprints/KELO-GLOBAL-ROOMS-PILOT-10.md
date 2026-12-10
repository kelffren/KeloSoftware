# PILOT-10 — Protocolo de prueba con 10 alumnos (gratis)

**Decisión del fundador (2026-12-09 21:46 EST):** probar primero con 10 alumnos en modo gratuito. La infraestructura de pago se paga después, cuando los alumnos paguen. **Ningún servicio de pago activado.**
Configuración ejecutable: `pilot/pilot-config.mjs` (los tests verifican que 10 alumnos = 5 parejas).

## Estructura
- **10 alumnos, 5 parejas, salas de 2** (spec §15: grupos de 4 = Fase 7, no en el piloto).
- Cada pareja usa una sola sala Academy para todo el piloto (sugerida: Beginners English o English Coffee).
- **Conexión sin servidor nuevo:** el anfitrión crea la invitación en el laboratorio, copia el enlace/código y se lo pasa a su pareja (p. ej. por WhatsApp). El invitado lo pega, genera su respuesta y se la devuelve. Ese intercambio manual es el precio de $0 en señalización; la señalización por polling tipo KELO Meet está definida como interfaz, **no desplegada**.

## Sesiones (progresión spec §22)
1. **Sesión de 5 min** — solo Voz Natural: comprobar que se escuchan. Si esto falla, no se sigue: el problema es red/ICE, no IA.
2. **Sesión de 15 min** — Voz Traducida ES→EN: A habla español, su dispositivo reconoce y traduce en local, B escucha/lee en inglés.
3. **Sesión de 30 min** — intercambio de papeles a mitad (roles en `pilot-config.mjs` → `sessionRoles(..., {swap:true})`): quien escuchaba pasa a hablar. Terminar en Voz Natural para comparar.

## Matriz de dispositivos mínima (sin ella el piloto no es válido)
- Al menos **1 iPhone con Safari**, **1 Android de gama media**, **1 Windows con Chrome** entre las 5 parejas.
- Al menos 1 pareja en **redes distintas** (p. ej. uno con datos móviles, no el mismo Wi-Fi) y 1 pareja intentando donde el directo WebRTC falle, para observar el comportamiento con/sin relay.
- No declarar compatible ningún dispositivo que no haya participado de verdad (spec §2).

## Qué se mide (números, no impresiones)
- **Pipeline local** (lo emite `pipeline.mjs` por intervención): tiempos ASR, MT y TTS → calcular **p50 y p95** por dispositivo.
- **Conexión:** ¿conectó? ¿ruta directa o relay TURN? (estado ICE + tipo de candidato elegido), tiempo hasta `connected`, fallos con su código (p. ej. `NO_RELAY_OR_UNREACHABLE`).
- **Conversación:** intervenciones completadas, traducciones canceladas por obsoletas, silencios mal interpretados (objetivo: 0).
- **Primera carga:** tiempo y datos de descarga de modelos (~65 MB Whisper tiny + ~113 MB OPUS-MT ES→EN, tamaños publicados en MODELS.md, no re-medidos) y si la segunda sesión ya no descarga nada.
- Registrar todo en una tabla por pareja/sesión. **Distinguir siempre medido vs no medido.**

## Consentimiento y privacidad
- **Sin grabación por defecto** (spec §18): no se graba audio de nadie; solo se anotan métricas y, si el alumno quiere, SUS propias frases guardadas con el botón del laboratorio.
- Cada alumno acepta verbalmente participar en una prueba y sabe que su voz se procesa en su propio dispositivo y que en Voz Natural su audio viaja directo (P2P) a su pareja.
- No guardar intervenciones de otro alumno como material educativo sin su autorización.

## Criterio de éxito (spec §23, aplicado al piloto)
El piloto pasa solo si, con evidencia real: dos personas entran en una sala, una habla español, su dispositivo reconoce y traduce localmente, la segunda escucha inglés, **ambas intercambian papeles**, cualquiera puede pasar a voz natural, y no se usó ninguna API comercial. Una pareja que cumpla esto de principio a fin vale más que diez que "casi".

## Límites del modo gratuito (declarados, no escondidos)
- **Render: no hace falta** para la señalización por enlace. El backend actual solo entrará si se despliega la señalización por polling.
- **TURN gratuito compartido (Open Relay): best-effort.** Puede fallar o saturarse; el error se muestra, no se disimula.
- **Descarga inicial de modelos** corre por cuenta de los datos/almacenamiento del alumno; el navegador puede borrarla si falta espacio.
- **Audio sintetizado transmitido:** sigue esperando el proveedor TTS con PCM (Fase 3). En el piloto, en modo traducido el texto viaja y **cada dispositivo sintetiza en local**; en Voz Natural el audio real sí viaja por WebRTC.

## Disparador de infraestructura de pago
Cuando haya **alumnos de pago**, el primer gasto a evaluar —y solo ese— es un **TURN propio** (fiabilidad de conexión). Nada de pagar minutos de reconocimiento/traducción/síntesis: eso es local para siempre en este diseño.
