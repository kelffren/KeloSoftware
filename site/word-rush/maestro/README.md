# Toque del Maestro — banco de audios (Word Rush)

Tarjeta interludio de Word Rush: cada 2–4 ejercicios (intervalo sorteado)
aparece «El maestro te lo explica» con un audio REAL del fundador.

## Reglas duras
- SOLO audio real de su voz grabada. PROHIBIDO clonar o sintetizar su voz
  (proyecto de clonación cancelado por él el 2026-12-16) y PROHIBIDO
  sustituirlo por la Voz 1 TTS. Sin audio suyo, la tarjeta no sale.
- Audios breves: ≤30 s, una sola idea por audio (un significado, un truco
  de pronunciación o un consejo de uso).
- Banco vacío (`"items": []`) = función dormida: la sesión es idéntica a
  la de siempre. No hace falta tocar código para encenderla o apagarla.

## Cómo se alimenta el banco (procedimiento)
1. El fundador manda una nota de voz por el chat de Muse (una por idea).
2. Muse, por cada nota:
   - La escucha/transcribe y confirma que es él explicando inglés.
   - La recorta a ≤30 s si hace falta (ffmpeg, corte limpio, sin tocar la
     voz) y la normaliza suave (loudnorm ≈ -16 LUFS) a MP3 mono 64–96 kbps.
   - La guarda en esta carpeta como `maestro-AAAA-MM-DD-tema-corto.mp3`.
   - Mide la duración real con ffprobe y añade la entrada al manifiesto.
   - Publica (Git Data API) y gira la `generation` del SW con su test en
     PASS, como cualquier cambio de Word Rush.
3. Entrada del manifiesto por audio:
   `{ "file": "maestro-2026-12-18-be-vs-live.mp3", "tema": "BE no siempre es «ser»: el truco para no dudar", "duracion": 17 }`
   - `file`: nombre exacto del archivo en esta carpeta.
   - `tema`: lo que explica, en una línea, como lo vería el alumno.
   - `duracion`: segundos reales (ffprobe), para pintar el tiempo total.

## Comportamiento en el juego
- Intervalo sorteado entre 2 y 4 ejercicios tras cada aparición; nunca
  antes de la primera tarjeta ni después de la última.
- Rotación barajada sin repetir hasta agotar el banco (estado propio en
  `localStorage 'kelo-wr-maestro-v1'`; no toca el progreso del juego).
- La tarjeta pausa el reloj de la sesión; «Seguir» la cierra sin castigo
  y la sesión continúa exactamente donde iba.
- Prueba manual: abrir Word Rush con `?mt=2` fuerza el intervalo a 2.
