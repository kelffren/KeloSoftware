# KeloLingo · pack de efectos de sonido (v9)
Reproduce todo `site/lingo/assets/sfx/` desde cero (solo software libre, sin cuentas ni claves):

1. `./fetch-sources.sh` — descarga los packs CC0 de Kenney a `src/` (ignorado por git).
2. `python3 build.py` — diseña cada evento (capas de muestras afinadas a Do mayor), procesa (EQ, compresión, reverb, loudness) y codifica .ogg (Opus) y .m4a (AAC) en `site/lingo/assets/sfx/` + `manifest.json`.
3. `python3 preview.py site/lingo/assets/sfx salida.mp3` — todos los sonidos en secuencia.
4. `python3 gen-notice.py site/lingo/assets/sfx site/lingo/sounds.mjs` — tabla de fuentes para NOTICE.md.

Requisitos: python3, numpy, scipy, soundfile, pyloudnorm, Pillow (solo check.py), ffmpeg con libopus y aac.
