# Inglés para Ganar Más — página cinematográfica

Página alterna de venta. No sustituye a la academia ni a `cinematic-english`.

**Entrada:** `index.html`  
**Motor:** `app.js` (un solo canvas WebGL; el scroll nativo mueve la cámara).  
**Estilos:** `styles.css`

El texto comercial está en el HTML. Si WebGL falla, la misma página se lee igual.

## Cómo probar

Abre `index.html` en un navegador (en GitHub Pages no hace falta servidor).
Desliza. Prueba la calculadora, «Escuchar» y una respuesta de la lección.
El sonido empieza apagado.

## Reutilizar el motor

Otra landing puede copiar `app.js` y cambiar las secciones `section[data-scene][data-from][data-to]`.
Esos atributos marcan qué tramo de la cámara corresponde a cada texto.
No hace falta un canvas nuevo por sección.
