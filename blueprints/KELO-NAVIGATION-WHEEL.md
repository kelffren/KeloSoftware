# KELO Navigation Wheel

Rueda horizontal de la barra inferior de KELO Academy. Sustituye las tres pestañas fijas. No es un carrusel: el icono del centro queda recto y los laterales giran, encogen y se atenúan, con inercia y ajuste magnético.

## Para qué sirve

El alumno cambia de sección con el dedo, sin recargar la página y sin perder el progreso (sigue en `localStorage` de Academy). La rueda solo navega. Los cursos, el lector y TimeRush siguen siendo los módulos que ya existían.

## Dónde está

| Pieza | Ruta | Responsabilidad |
|---|---|---|
| Rueda | `site/academy/navigation-wheel.mjs` | Gestos, física, teclado, háptica si el navegador la permite |
| Estilos | `site/academy/navigation-wheel.css` | Perspectiva, lente central, marco de TimeRush y del lector |
| Montaje | `site/academy/app.mjs` | Lista de secciones y `show()`; el progreso no se toca |
| Pantallas | `site/academy/explore.mjs` | Explorar, Cursos y Biblioteca |
| Barra | `<nav id="nav">` en `site/academy/index.html` | El mismo elemento de siempre; la rueda lo llena |
| Prueba de la física | `tests/navigation-wheel.test.mjs` | Tres iconos, escala 0.86, opacidad 0.63, giro ±28° |

## Secciones iniciales

El orden es la configuración. Para añadir una, se agrega un objeto y un caso en `render()` de `app.mjs`. No hace falta otro sistema de navegación.

| id | Etiqueta | Qué abre | Ruta real |
|---|---|---|---|
| `discover` | Explorar | Portada para descubrir: Inglés para Ganar Más y Ciudadanía | pantallas ya montadas en `app.mjs` |
| `courses` | Cursos | Catálogo, búsqueda y lecciones | el mismo `openCourse` / `openLesson` |
| `library` | Biblioteca | Tres libros del inglés esencial | lector existente `site/academy/biblioteca/` dentro de la app |
| `mine` | Mi aprendizaje | Progreso, XP y rutas empezadas | igual que antes |
| `lingo` | KeloLingo | Módulo `site/lingo`, sin cambiarlo | `lingoScreen` |
| `timerush` | TimeRush | Juego existente, sin cambiarlo | iframe `./time-rush/` |

`?view=lingo` (y el resto de ids) sigue abriendo esa sección. `?view=ganar-mas` sigue abriendo la portada del curso dentro de Explorar.

## Cómo se siente

- Se ven tres iconos. El resto está en la rueda, no en pantalla.
- Deslizar mueve la rueda 1:1 con el dedo. Al soltar, la velocidad sigue un momento y luego encaja en el icono más cercano (unos 320 ms, ease-out, no lineal).
- Gira sin fin en las dos direcciones.
- Pulsar un icono lateral lo lleva al centro.
- Flechas, Inicio y Fin mueven la rueda. El icono central es una pestaña (`role="tab"`).
- Si el navegador expone `navigator.vibrate`, vibra al cruzar un icono. Si no, no hace nada.
- `prefers-reduced-motion`: salto directo, sin giro ni inercia.
- La sección cambia cuando la rueda se detiene, no en cada fotograma, para no reconstruir KeloLingo a mitad de un golpe.

## Cómo probar

Desde la raíz del repo: `node --test tests/navigation-wheel.test.mjs`.

En el navegador, con la academia servida: deslizar despacio y rápido, dar la vuelta completa, pulsar un lateral, cambiar de sección, comprobar que Cursos lista lecciones y Biblioteca solo los tres libros, y que no aparece una barra de scroll horizontal. Probar también la ventana flotante (la clase `embedded` ya existía y la rueda vive dentro del mismo shell).

## Negocio

Comprador: el alumno de Academy. Valor: llegar a cursos, libros, práctica y TimeRush con un gesto, sin perderse ni recargar. Ingreso: ninguno directo; es gratis y no abre pagos. Coste: cero servicios nuevos. Riesgo: un gesto mal calibrado en Safari real. KPI: cambio de sección sin error y sin abandono de la barra. Estado: implementado en rama; falta el dedo en un iPhone físico.

Compatible con la constitución: no cobra, no quita contenido, no exige cuenta.

## Límites conocidos

- La háptica depende de `navigator.vibrate`. Safari en iPhone no la ofrece; el gesto sigue funcionando.
- Esta entrega se probó en Chromium de escritorio y en emulación móvil 390×844, no en Safari físico.
- No hay PDFs sueltos en el catálogo de Academy. Biblioteca muestra los tres libros reales y abre su lector.
- TimeRush y el lector van en un iframe a propósito, para no modificar esos módulos.
