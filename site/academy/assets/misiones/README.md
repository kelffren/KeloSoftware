# Inglés en acción

Desde Academy, tocar Misión de hoy o Juegos → Inglés en acción. El mapa reúne 30 misiones de cinco retos. La portada de cada misión viene del curso. La vitrina reutiliza los iconos propios del RPG.

- `app.mjs` llama a `missionEntry` y `mountMissions` de `misiones.mjs`. Al salir, el reproductor cancela la voz. El contador general solo corre durante la práctica.
- `misiones-datos.mjs` define conversación, hueco entre corchetes, contrastes, pistas y transferencia. Para inspeccionar un reto desde la consola en /academy/ usa `(await import('./misiones-datos.mjs')).exercises(0)`. El índice de cada misión es estable, no se deben reordenar las filas.
- `ganar-mas-dialogo.mjs` enlaza cada día de Decide con una segunda intervención y el índice de la réplica en las frases personalizadas del día.
- `kelo.misiones.v1` guarda localmente los aciertos únicos, la cola de errores y los días con cinco retos distintos. No acredita dinero, puntos oficiales ni certificados. Borrar datos del navegador elimina esta práctica.

## Audio

789 clips de voz sintética de Piper 1.9.2, creados localmente con los mismos modelos de la carpeta hermana voz-30. No se distribuyen modelos ni grabaciones de usuarios. Inglés [LJ Speech, dominio público](https://huggingface.co/rhasspy/piper-voices/blob/main/en/en_US/ljspeech/medium/MODEL_CARD) y español [Ald Mexican Spanish, Unlicense](https://huggingface.co/rhasspy/piper-voices/blob/main/es/es_MX/ald/medium/MODEL_CARD). Mono a 24 kHz, MP3 de 64 kb/s. Los 300 clips numerados cubren las misiones y réplicas. Los otros 489 son frases o fragmentos para el mentor y el examen.

Para ampliar, exportar MP3 bajo un nombre nuevo y asociarlo a idioma y texto en `misiones-clips.mjs`. Si no suena, comprobar la ruta en `clipFor`, el modo silencio y el gesto de reproducción. Se usa voz del dispositivo si falta el clip y transcripción si no hay sonido.

Desde la raíz ejecutar `node --test tests/academy-misiones.test.mjs`. Con `python -m http.server 8872 -d site` y Playwright, ejecutar `python tests/academy-misiones.py` y `WEBKIT=1 python tests/academy-misiones.py`. El navegador usa saldos simulados y datos efímeros.
