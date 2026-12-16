# Audio de Inglés para la vida real

El índice de la carpeta Academy, `ganar-mas-clips.mjs`, asocia cada texto e idioma con un archivo servido bajo demanda. Las voces originales ya disponibles se referencian desde la biblioteca compartida, KeloLingo y Kelo Audio. Los 633 MP3 de esta carpeta completan las frases y explicaciones. Son voces sintéticas generadas localmente a partir de textos del curso con Piper 1.9.2. No se distribuyen los modelos, el motor ni grabaciones de alumnos.

- Inglés americano con [en_US-ljspeech-medium](https://huggingface.co/rhasspy/piper-voices/blob/main/en/en_US/ljspeech/medium/MODEL_CARD), datos LJ Speech de dominio público.
- Español mexicano con [es_MX-ald-medium](https://huggingface.co/rhasspy/piper-voices/blob/main/es/es_MX/ald/medium/MODEL_CARD), datos Ald Mexican Spanish bajo Unlicense.

Los nombres de los archivos incluyen los primeros 16 dígitos hexadecimales del SHA-256 del texto. Para ampliar el curso, reutilizar los archivos existentes antes de generar los que falten. Exportar en mono a 24 kHz y 64 kb/s con objetivo de −17 LUFS y pico de −2 dBTP. Los textos personalizados que no figuran en el índice usan la síntesis del navegador. El curso mantiene el texto si falla el audio.

Validación desde la raíz con `node --test tests/ganar-mas-audio.test.mjs`. Servir site en el puerto 8872 con los manifiestos de versión. Probar `python tests/ganar-mas-audio.py` y `WEBKIT=1 python tests/ganar-mas-audio.py` con Playwright. La variable URL admite la dirección publicada con la consulta view=ganar-mas.
