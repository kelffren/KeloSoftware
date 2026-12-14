# Assets y licencias · KELO Time Rush / RPG

Inventario técnico (borrador, 14-dic-2026). **No es asesoría legal.** Es la fuente de la página pública `site/academy/legal/creditos.html`; mantenerlas sincronizadas.

| Material | Ruta | Licencia / origen | Estado |
|---|---|---|---|
| Lista NGSL-Spoken 1.2 (721 palabras) | `src/rpg/words.json`, `site/kelo-audio/words-data.js` | CC BY-SA 4.0, Browne & Culligan 2017 | Atribuida en créditos; **PENDIENTE** alcance ShareAlike |
| Iconos `vocab.*` | `site/shared/kelo-visual/` | CC BY 3.0, game-icons.net | Atribuida; **PENDIENTE** autores por icono (`ATTRIBUTIONS.md` citado en NOTICE no está en el repo) |
| Interfaz/mascota `lingo.*`, sonidos Kenney | `site/shared/kelo-visual/` | CC0 (Kenney) | OK |
| Banderas | idem | MIT (Flagpack) | OK |
| Fuentes Cinzel, Cormorant Garamond | cargadas de Google Fonts | OFL 1.1 | OK; **PENDIENTE** alojarlas localmente (privacidad) |
| Música/efectos de juego | `site/academy/time-rush/audio.mjs` | Sintetizados (Web Audio) | OK |
| Voz gTTS (~328 MP3) | `site/shared/kelo-visual/src/speech/` | gTTS / Google Translate TTS (no oficial) | **ORIGEN PENDIENTE** |
| sfx combate (3 MP3) | `site/academy/time-rush/sfx/` | Sin registro de origen (commit cd615cf9) | **ORIGEN PENDIENTE** |
| Audios `lingo-*` (9) | `site/shared/kelo-visual/src/audio/` | MIT del repo origen; README acredita Freesound/ElevenLabs | **ORIGEN PENDIENTE** (compartido con KELO Lingo; el test `visual-extract` ya falla por esto) |
| KELO Audio (2.884 MP3) | `site/kelo-audio/` | "Producción propia"; motor TTS no registrado | **ORIGEN PENDIENTE** |
| Arte IA (portada, Coliseo, RPG, personajes) | `site/academy/time-rush/{portada,coliseo,arena}/`, `site/rpg/assets/`, `site/assets/` | Herramienta de imagen con IA no registrada | **ORIGEN PENDIENTE** |

Siguiente paso (PR `media-limpia`): sustituir o documentar cada fila pendiente.
