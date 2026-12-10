# KELO Audio Library — biblioteca de audio reutilizable de KELO Academy

Biblioteca compartida de vocabulario y audio. **No pertenece a Word Rush**: vive
aquí para que Word Rush, Time Rush y cualquier proyecto KELO la importen por su
manifiesto sin duplicar archivos ni regenerar audios.

## Qué hay

| Pieza | Archivo | Para qué |
|---|---|---|
| Fichas editables | `words-data.js` | Las 721 palabras, **una ficha por línea**: rank, word, phonetic, meaning, zone, phrase, phrasePhonetic, phraseEs, audio. Es el ÚNICO archivo de datos. |
| Manifiesto | `manifest.json` | Índice máquina: palabra → rutas de audio EN/ES y estado `generated`/`pending` por tipo. Los proyectos leen esto, no carpetas sueltas. |
| Audios EN | `en/<slug>.mp3`, `en/<slug>-slow.mp3`, `en/<slug>-phrase.mp3` | Palabra natural, palabra lenta y frase-escena NYC. Voz americana Aria, consistente con los 75 originales de las primeras 25 (reutilizados, no regenerados). |
| Audios ES | `es/<slug>.mp3` | Significado/explicación en español, voz mexicana natural, velocidad normal, sin efectos. |

Convención de nombres: slug estable = la palabra en minúsculas (`because`,
`available`, `landlord`). Formato: MP3 mono 64 kbps, loudnorm −16 LUFS,
silencios recortados.

## Cómo se usa (ejemplo ejecutable)

```js
// En cualquier página del sitio (GitHub Pages sirve todo site/):
<script src="../kelo-audio/words-data.js"></script>
<script>
  const ficha = window.KELO_WORDS.find(w => w.word === 'because');
  // ficha.phonetic === 'bi-KOZ', ficha.audio.en === 'en/because.mp3'
  new Audio('../kelo-audio/' + ficha.audio.en).play(); // si es null: usar speechSynthesis
</script>
```

Si un audio está `pending` en el manifiesto (o `null` en la ficha), el proyecto
debe caer a la voz del dispositivo (`speechSynthesis`) sin romperse.

## Editar

- Corregir una palabra: edita **su línea** en `words-data.js` (y el manifiesto si
  cambian rutas/estado de audio).
- Cambiar cómo se presentan las 721: cambia la plantilla en el juego, nunca aquí.
- Añadir audios: genera el MP3 con la convención de nombres, déjalo en `en/` o
  `es/`, y marca la ficha y el manifiesto como `generated`.

## Fuente y licencia de la lista

NGSL-Spoken 1.2 — Browne, C. & Culligan, B. (2017), *New General Service List –
Spoken*, New General Service List Project (newgeneralservicelist.com): las 721
palabras más frecuentes del inglés hablado, hasta el 90% de cobertura del inglés
hablado sin guion. Licencia Creative Commons Attribution-ShareAlike 4.0
International (CC BY-SA 4.0). Los audios y las fichas en español son producción
propia de KELO sobre esa lista.

## Estado de generación

Por tandas (ver `manifest.json` → `summary`): tanda 1 = 208 palabras con set
completo (EN natural + lenta + frase y ES): rangos 1–200 y las palabras del mazo
original que sí pertenecen a la lista NGSL-S. Tanda 2 = 200 palabras más
(rangos 201–405). Tanda final = las 313 restantes (rangos 406–721).
**Biblioteca completa: 721/721 palabras con set completo, 2.884 audios,
cero `pending`.** Cada ficha de `words-data.js` enlaza sus 4 audios
(en→palabra, enSlow→escuchar despacio, enPhrase→frase-escena, es→significado);
el manifiesto y las fichas coinciden 721/721.
