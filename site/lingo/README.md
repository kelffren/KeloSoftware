# KeloLingo COMPLETO (v3)

La experiencia de aprendizaje gamificada completa de KELO Academy, en `site/lingo/`.
Sustituye a la versión anterior (port estático del clon MIT «Lingo», con solo 2 tipos
de reto y 42 ejercicios) por un producto propio y completo, con Kelffren 3D animado
como compañero en todas las pantallas.

## Comprensión en 60 segundos

- **Qué es:** camino de aprendizaje tipo «aprende jugando» para latinos en Nueva York:
  12 unidades, 48 lecciones, **528 ejercicios jugables** de **10 tipos** (opción múltiple,
  significado, escucha y elige, escucha y escribe, traduce escribiendo, emparejar,
  completar la frase, ordenar palabras, verdadero/falso y pronunciación).
- **Sistemas de juego:** XP (10/2), racha diaria, corazones (5, regeneración 1/30 min,
  práctica restaura 1, recarga con gemas), gemas KELO, **misiones diarias** (3/día con
  recompensa), **liga semanal** local, **cofres por unidad** (+15 gemas) y **repaso de
  errores con repetición espaciada** (1→3→7→16→35 días).
- **Contenido:** 100% original KELO. Inglés cotidiano de NYC (saludos, subway, deli,
  trabajo, renta, escuela, farmacia) con fonética española legible, cero jerga
  gramatical. Cada palabra/frase lleva `en / es / fon`.
- **Compañero:** Kelffren 3D animado (`../assets/kelffren-*.mp4` + `kelffren-anima.webp`,
  póster `kelffren-3d.webp`) con máquina de reacciones por eventos reales:
  acierto/combo → celebra, fallo → anima, pensar → piensa, corazones bajos → apura.
- **Audio.** El índice local `voice-index.mjs` resuelve las frases del curso durante el toque en iPhone. Se reutilizan los MP3 de KELO Audio Library y se completan con `assets/ingles`. Las explicaciones están en `assets/voz`. El reproductor nativo permite pausar y repetir. Si falla la descarga se intenta la voz del equipo. El silencio de los efectos se gestiona por separado.
- **Persistencia:** `localStorage` clave `kelolingo-v3`. Migra sin pérdida desde
  `kelo-lingo-v2` y `kelo-lingo-v1` (XP, corazones, racha y conteo de retos legado).
- **Marca:** crema `#FAF6ED`, verde KELO `#263D30`, dorado `#B59A69`. iPhone primero.
  Gratis, sin pagos ni APIs de pago (constitución Academy: experiencia gratuita).

## Una fiesta en el Bronx

En Inicio pulsa Pasaporte para elegir una de seis paradas o Jugar escena para entrar directamente. Las rutas se pueden jugar mientras queda una lección en pausa. Cada parada ofrece una decisión con dos itinerarios. Reúne los seis sellos y completa el final de seis preguntas. Puedes volver para descubrir las doce variantes y mejorar hasta 21 estrellas.

- En `city.mjs`, `begin` crea o recupera el capítulo. `turn` obtiene la conversación activa y `play` valida la elección, guarda el avance y devuelve el resultado. La primera respuesta correcta de cada frase nueva suma XP. Los sellos dan gemas una vez. Los errores de conversación ofrecen una pista y otro intento sin consumir corazones.
- `main.mjs` enlaza los botones con el guardado del navegador. `render.mjs` dibuja el pasaporte y la escena. El avance vive en `trips`, `routes` y `passport` del estado local. Para recuperarlo en otro navegador, exporta desde Inicio antes de cambiar de equipo.
- Memoria divide las 89 palabras en 18 bloques. Una ronda terminada con algún acierto recupera un corazón si hace falta. `memoryRun` conserva el punto de retorno antes de avanzar al siguiente ejercicio.
- Con el servidor de pruebas indicado abajo, ejecutar `python tests/kelolingo-adventure.py` para las doce rutas y el final, y `python tests/kelolingo-course.py` para las 48 lecciones, 12 exámenes, simulacro A1, Memoria y ceremonia. El segundo usa confirmación oral manual para probar la navegación sin micrófono. El simulacro no concede acreditación oficial.

## Archivos

| Archivo | Qué hace |
|---|---|
| `index.html` | Cascarón de la app (carga `kelolingo.css` y `main.mjs`) |
| `kelolingo.css` | Estilos con la paleta KELO |
| `content.mjs` | Currículo + constructores deterministas de ejercicios + validación |
| `engine.mjs` | Reglas puras: XP, gemas, corazones, racha, misiones, liga, cofres, repaso, migración |
| `companion.mjs` | Clips y frases de Kelffren + máquina de reacciones |
| `render.mjs` | Pantallas puras (estado → HTML): Inicio, Camino, Lección, Resultado, Repaso, Liga, Misiones, Tienda |
| `audio.mjs` | KELO Audio Library + TTS robusto |
| `sounds.mjs` | Efectos del pack KELO (39 archivos en Opus y AAC) con precarga y silencio |
| `main.mjs` | Arranque, rutas, sesiones de lección/repaso y eventos |

## Pruebas

```bash
node tests/kelolingo.test.mjs   # 25/25: contenido resoluble, motor, migración, render, marca
node --check site/lingo/*.mjs   # sintaxis
```

## Notas de instalación

- Reemplaza `index.html`, `main.mjs`, `content.mjs` y `engine.mjs` de `site/lingo/`
  y añade `kelolingo.css`, `companion.mjs`, `render.mjs`, `audio.mjs`, `sounds.mjs`.
- Conserva `NOTICE.md` y `LICENSE-DUOLINGO-CLONE-MIT.txt` (atribución del port
  anterior). `ui.mjs`, `art.mjs` y `lingo.css` viejos quedan sin uso: se pueden
  borrar en el mismo PR o dejar como legado; nada de la v3 los importa.
- No toca ningún otro módulo: Word Rush, Time Rush, login, Library, Meet y Global
  Rooms quedan intactos (verificar sus blobs antes/después, como siempre).

## Retención móvil · 2026-12-15 UTC · PR #469

- Entrada en `/lingo/` desde el navegador. La bienvenida acredita el saludo de la primera lección. Se puede elegir nivel o saltar. Inicio permite cambiar la meta a 5, 10, 20 o 30 aciertos. Los perfiles anteriores conservan la meta en XP hasta elegir otra.
- `main.mjs` controla las pantallas, la recuperación al abrir, el modo texto y el calendario opcional. `engine.mjs` calcula el día local, conserva en `kelolingo-v3` la cola de la lección en curso con sus reintentos y acredita misiones una vez. La respuesta inmediata no consume el repaso espaciado. `render.mjs` y `juice.css` priorizan la acción en móvil. `audio.mjs` permite bajar la velocidad.
- El archivo .ics se importa manualmente en un calendario local. Al abrir `/lingo/#reto` se prioriza el repaso disponible, luego la lección y finalmente Memoria. La liga sigue siendo local. Cambiar de navegador o borrar almacenamiento puede perder avances. Exportar desde Inicio antes de cambiar de dispositivo.
- Prueba desde raíz con `node --test tests/kelolingo*.test.mjs`. Para el recorrido móvil, arrancar `python -m http.server 8088 --directory site` y ejecutar `python tests/kelolingo-retention.py` con Chromium y Playwright. El test usa reloj controlado y voz deshabilitada. Si el audio falla, elegir Usar texto y reintentar Escuchar. Capturas en /tmp/lingo-shots.

### Efectos de juego · pack-12

El acierto usa las cinco variantes de la tripleta KELO de `assets/sfx`. El botón de silencio controla los efectos y conserva las voces de los ejercicios. Si falla un formato se prueba el otro. Si los dos fallan, el juego continúa sin fabricar tonos. Un toque pendiente caduca a los 125 ms y un resultado a los 420 ms. La lectura de la respuesta empieza a los 510 ms si el alumno sigue en la corrección.

Para probar el audio, servir `site` en el puerto 8088 y ejecutar `python tests/kelolingo-audio.py` con Playwright y Chromium. La prueba observa los archivos decodificados y las reproducciones en Web Audio.

### Prueba de escucha en móvil

Con el mismo servidor local, ejecutar `python tests/kelolingo-voice.py` y `WEBKIT=1 python tests/kelolingo-voice.py` con Playwright y ambos navegadores instalados. Se desactiva la síntesis del dispositivo y se comprueban el gesto, el avance del tiempo y la velocidad. Al ampliar el curso, añadir las nuevas rutas MP3 al índice y comprobar la cobertura con `node --test tests/kelolingo-voice.test.mjs`.
