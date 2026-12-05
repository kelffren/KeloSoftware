# NOTICE — @kelo/visual

| Recurso | Licencia | Origen |
|---|---|---|
| Personajes, mascota e iconos `lingo.*` salvo la bandera US | CC0 1.0 Kenney (kenney.nl). Crédito voluntario. | `sanidhyy/duolingo-clone` @ `d55da9588f92f08b3c704bd7efbf0bf131c0e5ca`, README «Kenney Assets». No es la mascota de Duolingo. |
| Banderas es, fr, it, jp, hr | MIT Flagpack, Yummygum (flagpack.xyz) | El mismo snapshot, README «Flagpack». |
| `lingo.flag.us` | Dibujo geométrico original de KELO | Ese SHA no contiene `us.svg`. |
| `vocab.*` | CC-BY (README de game-icons/icons). Atribución al autor de la carpeta y a game-icons.net. | `game-icons/icons` @ `82d948812bfe3f269ef8f731dcdb07b08160edc4`. Se quitó el fondo negro y el blanco pasó a `currentColor`. |
| Efectos de acierto, error y cierre | Original KELO (Web Audio) | `correct.wav`, `incorrect.wav`, `finish.mp3` y las voces `es_*.mp3` no se copiaron: Freesound y ElevenLabs no quedan cubiertos por la MIT del código. |
| `github.svg` | No publicado | Marca de GitHub. |

Detalle por archivo: `ATTRIBUTIONS.md`.

- **Audio Kenney** (`src/audio/{correct,wrong,finish,heart-lost,tap}.mp3`): Kenney «Interface Sounds» 1.0, CC0 1.0 (License.txt del paquete; www.kenney.nl). heart-lost, tap, y respaldo de correct/wrong/finish.
- **Audio Lingo** (`src/audio/lingo-*.mp3`): 9 archivos de [sanidhyy/duolingo-clone](https://github.com/sanidhyy/duolingo-clone) @ d55da9588f92f08b3c704bd7efbf0bf131c0e5ca, licencia MIT (LICENSE). El dueño de KELO autorizó su uso el 2026-12-05. El README del mismo commit acredita Freesound (https://freesound.org/) y ElevenLabs (https://elevenlabs.io/). `correct.wav` e `incorrect.wav` se recodificaron a MP3; el resto es idéntico al original.

- **Clips de escucha** (`src/speech/*.mp3`): 89 frases del contenido propio de KELO, generadas el 2026-12-05 con gTTS (Google Translate TTS; inglés `en`/`us`, español `es`). Se usó gTTS porque MeloTTS no estaba instalado en la máquina y edge-tts (Jenny/Elvira) respondió 403. Script: `scripts/visual/generate-speech.py`.
