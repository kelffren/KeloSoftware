# Kelo Lecciones

La ruta empieza en [/aprende/kelo-lecciones/](https://keloacademy.com/aprende/kelo-lecciones/). Cada enlace de la forma `/aprende/<slug>/` abre un tema sin exigir los anteriores. La invitación a suscribirse aparece al continuar. Los enlaces directos se mantienen abiertos para los reels. La vista `?modo=mezcla` de la ruta baraja seis frases de todo el catálogo. El navegador guarda localmente el avance, los errores de la ronda y la preferencia de efectos en `kelo-lecciones-v1`. Compartir envía la dirección del tema sin datos del alumno.

## Añadir una lección

1. Añade una entrada al final de `site/aprende/kelo-lecciones/catalogo.mjs`. Usa un slug nuevo, letras minúsculas sin acentos, números y guiones. El arte se resuelve desde la carpeta del motor. Conserva los identificadores y el orden de las lecciones publicadas.
2. Escribe seis o más filas con frase en inglés, traducción, respuesta en minúsculas y explicación. La respuesta debe ser una de las opciones y aparecer como palabra separada por espacios. La primera fila abre la escena. La segunda sirve para escuchar, la tercera para ordenar y la cuarta debe resolver la situación de chat. La quinta completa una frase. La última se sortea entre las restantes. Evita respuestas ambiguas y traducciones duplicadas.
3. Escribe el texto breve en `intro` y guarda el audio español en `audio/<slug>-intro.mp3`. Guarda un MP3 por fila en `site/aprende/kelo-lecciones/audio/<slug>-<índice>.mp3`, empezando en cero. Las primeras cuatro lecciones usan voz sintética inglesa Piper en_US-lessac-medium. La imagen del autobús procede de la plantilla oficial. El resto de escenas son de Academy y los efectos usan el paquete Madera de KeloLingo.
4. Ejecuta `node scripts/kelo-lecciones.mjs`. Valida los recursos, extrae el punto de entrada del HTML oficial y genera páginas independientes con título, enlace canónico y material de lectura. El generador se detiene si encuentra una página ajena. La guía original se mantiene en `/aprende/in-vs-on-en-ingles/?guia=1`.
5. Sirve la carpeta con `python -m http.server 8873 -d site`. En otra terminal ejecuta `python tests/kelo-lecciones.py` y `WEBKIT=1 python tests/kelo-lecciones.py` con Playwright y los navegadores instalados. Comprueba también el enlace en un teléfono.

El juego no pide cuenta, pagos, micrófono ni datos personales. El alumno controla la escucha, el repaso y el paso a la siguiente lección. La práctica no acredita un nivel oficial.
