# KELO Landing · Mapa de persuasión (Hormozi)

Página: `/academy/trailer/` · Config: `site/academy/products/english/product.json` · Motor: `site/academy/landing-engine/`.

Marco: **$100M Offers** (ecuación de valor, Grand Slam Offer, nombre MAGIC, garantía, escasez/urgencia honesta, bonus) y **$100M Leads** (hook → retain → reward, lead magnet que resuelve un problema pequeño gratis, CTA repetido y único).

Ecuación de valor: `Valor = (Resultado soñado × Probabilidad percibida) / (Tiempo de espera × Esfuerzo y sacrificio)`. Cada sección empuja al menos una palanca.

## Oferta

- Producto: **Inglés para Ganar Más**.
- Nombre de la oferta (MAGIC): **Reto 30 Días: Tu Primera Conversación de Trabajo en Inglés · Edición Fundadores**
  - **M**agnetic reason why: «Edición Fundadores» / precio de lanzamiento.
  - **A**vatar: latinos que trabajan en EE. UU. (eyebrow del hero).
  - **G**oal: primera conversación de trabajo en inglés (objetivo concreto; **no** fluidez ni aumento garantizado).
  - **I**nterval: 30 días.
  - **C**ontainer: «Reto».
- Precio: $1 los primeros 7 días, luego $30/mes, sin permanencia.
- Garantía: si en los primeros 7 días no le gusta, se devuelve el $1. **Es un compromiso real: el dueño tiene que cumplirlo cuando el cobro esté activo.**

## Sección por sección

| # | Sección (id) | Titular | Principio Hormozi | Palanca |
|---|---|---|---|---|
| 1 | Hero (`hero`) | A: «Tu primer trabajo en Estados Unidos no tiene por qué ser el último.» · B: «¿Cuántos años más vas a vivir así? Tu esfuerzo merece un mejor salario.» | Hook (Leads); resultado soñado + intervalo + avatar; CTA único; garantía en la primera pantalla | Resultado ↑, Tiempo ↓, Esfuerzo ↓ (10 min/día) |
| 2 | Dolor (`pain`) | «Trabajas más que nadie. Y aun así te pagan menos.» | Nombrar el problema con las palabras del cliente; reencuadre «no es falta de ganas» (quita la culpa → sube la probabilidad percibida) | Probabilidad ↑ |
| 3 | Costo de no actuar (`costOfInaction`) | «Lo caro no es aprender inglés. Lo caro es seguir sin hablarlo.» | Costo de la inacción: diferencia mensual/anual hipotética frente a $1 hoy; descargo legal | Resultado ↑ |
| 4 | Demo (`demo`) | «Antes de pagar, aprende algo nuevo.» | Lead magnet: resolver un problema pequeño gratis ahora («give away the secrets, sell the implementation») | Probabilidad ↑, Tiempo ↓ (gana en 60 s) |
| 5 | Tráiler (`trailer`) | «Descubre cómo funciona» | Retain: historia y prueba del producto | Probabilidad ↑ |
| 6 | Por qué esta vez sí (`problems`) | «Todo lo que te frenó antes, resuelto.» | Grand Slam paso 1–2: lista de problemas → cada uno convertido en solución | Las cuatro (marcada por ítem en `lever`) |
| 7 | Situaciones (`situations`) | «El inglés que vas a usar el lunes, no el del libro de la escuela.» | Resultado soñado concreto y visualizable | Resultado ↑ |
| 8 | Producto (`product`) | «Tu academia de inglés. Siempre en tu bolsillo.» | Prueba: pantallas reales, no promesas | Probabilidad ↑, Esfuerzo ↓ |
| 9 | Método (`method`) | «No memorices inglés. Entrénalo como un músculo.» | Mecanismo único («por qué funciona») | Probabilidad ↑ |
| 10 | Plan 30 días (`plan`) | «10 minutos al día. 30 días. Un objetivo claro.» | Intervalo corto y camino visible | Tiempo ↓, Esfuerzo ↓ |
| 11 | Prueba social (`socialProof`) | «Gente como tú ya empezó.» | Prueba (antes → después). **Datos de EJEMPLO**, etiquetados; ver `KELO-LANDING-SOCIAL-PROOF.md` | Probabilidad ↑ |
| 12 | Todo incluido (`stack`) | «Lo que te llevas hoy por $1.» | Value stack con valor anclado por entregable + 3 bonus con nombre; total tachado ($1.046) vs $1; escasez honesta «precio de lanzamiento» | Resultado ↑ (precio relativo ↓) |
| 13 | Garantía (`guarantee`) | «Garantía de 7 días: o te gusta, o te devolvemos tu $1.» | Inversión del riesgo | Probabilidad ↑, Sacrificio ↓ |
| 14 | Objeciones (`objections`) | «"Sí, pero…"» — no tengo tiempo / ya lo intenté / soy muy mayor / es caro / no sé nada | Manejo de objeciones antes del precio final | Esfuerzo ↓, Probabilidad ↑ |
| 15 | Oferta (`offer`) | «Empieza hoy. Tu primera conversación de trabajo está a 30 días.» | Cierre: resumen del stack + garantía + transparencia de renovación | Todas |
| 16 | FAQ (`faq`) | «Preguntas frecuentes» | Objeciones restantes (cobro, cancelación, garantía) | Sacrificio ↓ |
| 17 | Cierre (`closing`) | «El tiempo va a pasar de todas formas.» | Costo de no actuar, emocional; último CTA | Tiempo ↓ |
| — | Barra fija móvil | «7 días por $1 · Empezar» | CTA repetido, una sola acción | — |

Un único CTA primario en toda la página: **«Empezar por $1»** (hero, costo, por qué, stack, objeciones, oferta, cierre, barra fija). El secundario es solo la demo gratis.

## Valores anclados (stack)

| Entregable | Valor | Real en el repo |
|---|---|---|
| 7 módulos de Inglés para Ganar Más (22 lecciones) | $297 | `site/academy/learn/lessons/` (curso Ganar Más) |
| Plan de 30 días | $97 | `site/academy/` plan de 30 días |
| Serie cinematográfica interactiva | $147 | lecciones `en-cine-*` |
| Entrenador de pronunciación | $97 | ejercicios de pronunciación |
| Repasos inteligentes 1-2-4-8 | $67 | motor de repasos |
| Acceso móvil | Incluido | web |
| Bonus 1 · Módulo «Vender y Negociar» | $197 | módulo extra de ventas |
| Bonus 2 · Simulador de llamadas y WhatsApp | $97 | lección hotel/llamada/WhatsApp |
| Bonus 3 · KeloLingo | $47 | KeloLingo |

Los valores son anclas de comparación definidas por el dueño (precio de referencia), no precios a los que se haya vendido. Ajustarlos en `stack.items[].value`.

## Límites que no se cruzan

- No se promete fluidez ni aumento: el objetivo es «tu primera conversación de trabajo»; la calculadora lleva descargo.
- Sin contadores falsos. La urgencia es el precio de lanzamiento; si deja de ser cierto, cambiar `stack.urgency`.
- Testimonios y cifras de ejemplo siempre con etiqueta «EJEMPLO» hasta tener reales (`socialProof.showExamples`).
- La garantía del $1 tiene que poder cumplirse en el proveedor de pago antes de activar `checkoutUrl`.

## A/B

`?v=a|b` o sesión: titular del hero (resultado soñado vs dolor). Eventos en `dataLayer` (`cta_click` con `source`).
