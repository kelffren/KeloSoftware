# Inglés para Ganar Más (curso único de inglés)

Orden del dueño t66u (2026-12-08): «puedes meterlo todo en un solo curso». Todo el inglés de KELO Academy vive ahora en
**un solo curso**, con una sola tarjeta en Explorar, una portada de venta, módulos, una barra de progreso y un plan de 30 días.

## Archivos

| Archivo | Qué hace |
| --- | --- |
| `site/academy/ganar-mas-model.mjs` | Modelo puro (sin DOM): texto de la portada, módulos, progreso, siguiente lección, plan de 30 días, `CHECKOUT_URL`. |
| `site/academy/ganar-mas-ui.mjs` | Tarjeta de Explorar (`ganarMasCard`), portada (`ganarMasCover`) y pantalla del curso (`ganarMasScreen`). |
| `site/academy/ganar-mas.css` | Estilo oscuro, morado y verde menta; 390 px primero; respeta `prefers-reduced-motion`. |
| `site/academy/explore.mjs` | Explorar muestra solo «Tu curso de inglés» (sustituye «Continúa aprendiendo», «Entrenamiento interactivo» y «Serie interactiva»). |
| `site/academy/app.mjs` | `openGanarMas()` y `openGanarMasCover()`; `?view=ganar-mas` abre el curso directamente. |
| `tests/ganar-mas.test.mjs`, `tests/ganar-mas-browser.py` | Pruebas unitarias y de navegador 390×844. |

## Orden de aprendizaje (módulos)

1. Primer contacto: «Saludar y preguntar», «Precio y entrega» (Academy, curso `english-sales`).
2. Presentarte: KELO English capítulos 1–5 (KELO Learn).
3. Moverte y comprar: capítulos 6–10 (el 10 es el JEFE).
4. Repaso y examen de la unidad 1: repaso visual, repaso hablado, examen de dominio.
5. Oído y pronunciación: «Sonidos y errores que delatan al hispanohablante».
6. Inglés en el trabajo: taller mecánico, hotel (WhatsApp, llamada y queja).
7. Serie Cinematic English: episodio 1 interactivo, `en-cine-ep01`, episodio 1 y 2 en video.
8. **Extra · Vender y negociar (en español)**: «Está muy caro», «Del WhatsApp al cierre», «Misión: primera visita». Estas
   lecciones son de Ventas prácticas y están en español (`lang: es-ES`), así que se muestran aparte y **no cuentan** en el
   progreso de inglés ni en el plan de 30 días.

## Progreso (sin migración)

El progreso se **lee** del estado que ya existe (`kelo-academy-guest-v1`): `lessons[curso/lección].mastered` (Academy),
`learn.lessons[id].mastered` (KELO Learn) y `episodes.t1e01.passed` (episodio interactivo). No se escribe nada nuevo en ese
estado, así que nadie pierde progreso. Los videos no guardan progreso en el sitio: aparecen en el curso y en el plan, pero no
cuentan en la barra. La portada vista y la fecha de inicio del plan van en una clave aparte: `kelo-ganar-mas-v1`.

## Portada y el «$1»

El texto de la portada es el del dueño, literal (`COVER` en el modelo; la prueba unitaria lo vigila). Las líneas aparecen una
a una; con movimiento reducido aparecen todas a la vez y hay botón «Ver todo». Se muestra la primera vez que se abre el curso y
siempre desde «Ver presentación».

**No hay sistema de pago en el sitio** (el único Stripe del repo está en `Tecnologías para Despiezar/lingo`, una app de
referencia que no se publica). Por eso `CHECKOUT_URL = ''` y el botón «Comienza hoy por solo $1.» solo empieza el curso, sin
cobrar. Cuando exista un checkout real, pon su URL `https://…` en `CHECKOUT_URL` y el botón irá ahí.

## Plan de 30 días

`plan30()` reparte las lecciones reales en orden: la lección *i* va al día ⌊i·30/n⌋+1; los días que quedan libres son de
repaso (5 min). Con 22 piezas salen unos 5 minutos al día. El «hoy» se cuenta desde la fecha de inicio guardada. No promete
resultados.

## Añadir una lección al curso

1. Crea la lección (KELO Learn: JSON en `site/academy/learn/lessons/` + `index.json`).
2. Añádela al módulo que toque en `MODULES` con el mismo título y minutos del JSON.
3. `node --test tests/ganar-mas.test.mjs` falla si el título o los minutos no coinciden, o si una lección `KELO English`
   del índice no está en el curso.
