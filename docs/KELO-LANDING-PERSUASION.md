# KELO Landing · Mapa de persuasión (Hormozi)

Página: `/academy/trailer/` · Config: `site/academy/products/english/product.json` · Motor: `site/academy/landing-engine/`
(`index.mjs`, `sections.mjs`, `demo.mjs`, `checkout.mjs`, `landing.css`).

Marco: **$100M Offers** (ecuación de valor, Grand Slam Offer, nombre MAGIC, garantía, urgencia honesta, bonus) y
**$100M Leads** (hook → retain → reward, lead magnet que resuelve un problema pequeño gratis, un solo CTA repetido).

`Valor = (Resultado soñado × Probabilidad percibida) / (Tiempo de espera × Esfuerzo y sacrificio)`

## Diseño: contención

Versión 2 (tras «se ve abarrotada, como hecha con IA»): de 17 secciones a **8**. Una idea por sección, texto corto,
mucho aire, tipografía editorial grande, fondo casi negro + **un** acento (verde, el color de acción del propio curso),
sin emoji, sin degradados decorativos, sin insignias brillantes, sin rejillas de iconos ni listas largas. Las imágenes son
pantallas reales del curso y la demo jugable. Movimiento: solo un fundido corto (y nada con `prefers-reduced-motion`).

## Oferta

- Producto: **Inglés para Ganar Más**.
- Nombre MAGIC: **Reto 30 Días: Tu Primera Conversación de Trabajo en Inglés · Edición Fundadores**
  (razón magnética «Fundadores», avatar latinos que trabajan en EE. UU., meta «primera conversación de trabajo», intervalo 30 días, contenedor «Reto»).
- Precio: $1 por 7 días, luego $30/mes, sin permanencia. Garantía: si no le gusta en 7 días, se devuelve el $1.
  **Es un compromiso real: el proveedor de pago tiene que poder reembolsar antes de activar `CHECKOUT_URL`.**

## Las 8 secciones

| # | id | Titular | Principio | Palanca |
|---|---|---|---|---|
| 1 | `hero` (`#top`) | A: «Aprende el inglés de tu trabajo en 10 minutos al día.» (etiqueta «Curso de inglés para trabajar en EE. UU.») · B: «Tu primer trabajo en Estados Unidos no tiene por qué ser el último.» | Hook; resultado soñado + intervalo + avatar; un CTA; garantía en la letra pequeña; valoración 4,9 y una reseña justo debajo (prueba en la primera pantalla) | Resultado ↑, Tiempo ↓, Esfuerzo ↓ |
| 2 | `pain` (`#dolor`) | «Trabajas más que nadie. Y aun así te pagan menos.» + «Si un trabajo que pide inglés te pagara $5 más por hora, serían $867 más al mes» | Nombrar el dolor; quitar la culpa; costo de no actuar frente a «Probarlo cuesta $1.» + botón (con descargo: es un ejemplo, no una promesa) | Resultado ↑ |
| 3 | `demo` | «Antes de pagar, aprende algo.» | Lead magnet: ganar algo en 60 s antes de pagar | Probabilidad ↑, Tiempo ↓ |
| 4 | `steps` (`#como-funciona`) | «Diez minutos al día. Tres pasos.» → «En 30 días: tu primera conversación de trabajo en inglés.» | Mecanismo + camino visible, en pantallas reales | Esfuerzo ↓, Probabilidad ↑ |
| 5 | `reviews` (`#resenas`) | «4,9 · 1.200+ estudiantes» / «Gente como tú ya empezó.» | Prueba social antes del precio; cada tarjeta con etiqueta «Ejemplo» | Probabilidad ↑ |
| 6 | `offer` (`#oferta`) | «Todo lo que necesitas para empezar.» | Grand Slam en una tarjeta: 5 filas con valor anclado (incluye los 3 bonus) → total tachado $1.046 → **$1** → CTA → garantía → urgencia honesta («precio de lanzamiento»). Reseña de Ana (edad) debajo | Todas |
| 7 | `faq` (`#preguntas`) | «Lo que te estás preguntando.» | Objeciones como preguntas: «¿Cuál es el truco del $1?», ya lo intenté + tiempo, edad + poco inglés, precio, cancelación/garantía, «¿hablaré perfecto?» (honestidad) | Esfuerzo ↓, Sacrificio ↓ |
| 8 | `closing` (`#cierre`) | «El tiempo va a pasar de todas formas.» | Costo de no actuar, emocional; último CTA | Tiempo ↓ |
| — | barra fija | «$1 7 días, luego $30/mes · Empezar» | CTA repetido | — |

Un solo CTA primario: **«Empezar por $1»** (hero, oferta, cierre, demo terminada, barra fija). Lo secundario es solo la demo gratis.

Lo que se quitó y dónde quedó: tráiler (enlace en el pie, `./film/`), situaciones y método (dentro de «Cómo funciona» y la
demo), plan de 30 días (paso 3 y fila de la oferta), calculadora (la cifra de la sección 2), problemas→soluciones y
objeciones (FAQ), garantía y stack (una sola tarjeta de oferta), confianza (letra pequeña de la oferta y del checkout).

## Valores anclados

| Fila | Valor | Real en el repo |
|---|---|---|
| Curso completo: 7 módulos, 22 lecciones | $297 | `ganar-mas-model.mjs` (MODULES 1–7) |
| Plan de 30 días | $97 | plan de 30 días del curso |
| Serie interactiva: atiende a un cliente | $147 | Módulo 7 · lecciones `en-cine-*` |
| Pronunciación y repasos inteligentes | $164 | ejercicios de pronunciación + repasos 1-2-4-8 |
| 3 bonus: Vender y Negociar, Simulador de llamadas, KeloLingo | $341 | módulo extra de ventas (en español), lección hotel/llamada/WhatsApp, KeloLingo |

Son anclas de comparación, no precios a los que se haya vendido. Se cambian en `offerSection.rows[].value`.

## Cambios tras la simulación

Ver `KELO-LANDING-SIMULACION.md`: primera pantalla compacta (botón, precio y valoración sin scroll a 390×664), titular que dice «inglés», FAQ con «¿Cuál es el truco del $1?», cifras presentadas como ejemplo, botón real en la sección de dolor y letra pequeña legible.

## Límites

- Nada de fluidez ni aumento garantizado: la meta es «tu primera conversación de trabajo»; la cifra lleva descargo y la FAQ lo dice claro.
- Sin contadores falsos. Si el precio de lanzamiento deja de ser cierto, cambiar `offerSection.urgency`.
- Reseñas y cifras inventadas siempre con etiqueta «Ejemplo» (`reviews.showExamples`). Ver `KELO-LANDING-SOCIAL-PROOF.md`.

## A/B y eventos

`?variant=a|b` (o la sesión) cambia el titular del hero. Eventos en `dataLayer`: `landing_viewed`, `hero_cta_clicked`,
`checkout_opened` (`source`), `checkout_unavailable`, `pricing_viewed`, `demo_*`, `faq_opened`, `reviews_expanded`.
