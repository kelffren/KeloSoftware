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
| 2 | `demo` | «Aprende en 60 segundos algo que nadie te enseñó.» | **La prueba es el lead magnet**: 4 ejercicios rápidos de tipos distintos (escuchar, elegir, armar la frase, decirlo en voz alta, unir) sacados al azar de un fondo de 15 minilecciones de trabajo; cada visita trae un set distinto y «Otra lección» cambia el set sin recargar. Feedback inmediato, XP y puntos de progreso. Final: «En un minuto aprendiste:» + las 4 cosas, «Esto lo usarás mañana en el trabajo.», «El curso son 22 lecciones y 30 días como este», vista bloqueada de la siguiente y **«Empezar por $1»** | Probabilidad ↑, Tiempo ↓, Esfuerzo ↓ |
| 3 | `transformation` (`#transformacion`) | «Mismo trabajo duro. Otra puerta.» + dos tarjetas «Sin inglés $15 la hora» → «Con inglés $35 la hora» + bloque del fundador «A mí el inglés me cambió la vida…» | **Resultado soñado** en positivo (transformación, no pérdida): qué vida abre el inglés. Etiqueta EJEMPLO y «no garantiza un aumento». El fundador en primera persona da una cara y una razón para confiar | Resultado ↑, Probabilidad ↑ |
| 4 | `steps` (`#como-funciona`) | «Diez minutos al día. Tres pasos.» → «En 30 días: tu primera conversación de trabajo en inglés.» | Mecanismo + camino visible, en pantallas reales | Esfuerzo ↓, Probabilidad ↑ |
| 5 | `reviews` (`#resenas`) | «4,9 · 1.200+ estudiantes» / «Gente como tú ya empezó.» | Prueba social antes del precio; cada tarjeta con etiqueta «Ejemplo» | Probabilidad ↑ |
| 6 | `offer` (`#oferta`) | «Todo lo que necesitas para empezar.» | Grand Slam en una tarjeta: 5 filas con valor anclado (incluye los 3 bonus) → total tachado $1.046 → **$1** → CTA → garantía → urgencia honesta («precio de lanzamiento»). Reseña de Ana (edad) debajo | Todas |
| 7 | `faq` (`#preguntas`) | «Lo que te estás preguntando.» | Objeciones como preguntas: «¿Cuál es el truco del $1?», ya lo intenté + tiempo, edad + poco inglés, precio, cancelación/garantía, «¿hablaré perfecto?» (honestidad) | Esfuerzo ↓, Sacrificio ↓ |
| 8 | `closing` (`#cierre`) | «El tiempo va a pasar de todas formas.» | Costo de no actuar, emocional; último CTA | Tiempo ↓ |
| — | barra fija | «$1 7 días, luego $30/mes · Empezar» | CTA repetido | — |

Un solo CTA primario: **«Empezar por $1»** (hero, transformación, oferta, cierre, demo terminada, barra fija). Lo secundario es el enlace del hero «O prueba una lección gratis (60 s)», que baja a la prueba.

**Barra de progreso** arriba (5 px, verde a contraste completo sobre una pista tenue): dice «hay más abajo» y empuja a seguir deslizando hasta la prueba y la oferta (retain, $100M Leads).

Las 15 minilecciones: «Can I get…?» en vez de «I want»; la «i» larga que cambia el significado (leave/live, beach/sheet); pedir más horas; abrir la conversación del aumento; 3 frases para la entrevista; entender «cover my shift» por teléfono; fifteen/fifty; «Wednesday» y las letras mudas; «actually» ≠ «actualmente»; «embarrassed» ≠ «embarazada»; 3 frases para un cliente molesto; «Could you say that again, please?»; «How much is it?»; «I'll be right back»; day off / shift / overtime.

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

## Ronda 3 (feedback t74u)

- Sección de dolor y «$867 al mes» eliminados: se pasa de la pérdida a la **transformación** ($15 → $35 como ejemplo).
- La prueba sube al puesto 2 y se vuelve dinámica (15 minilecciones, sets aleatorios, XP, final con 22 lecciones / 30 días).
- Barra de progreso arriba; bloque del fundador (`founder.name`, `founder.photo` en config; hoy sin foto).
- Pulido: barra de 5 px con pista detrás; la barra fija de compra se oculta mientras se ve la sección de transformación (no tapa la nota del ejemplo); la nota dice «Comparación orientativa» junto a la etiqueta EJEMPLO (sin repetir «ejemplo»).

## Límites

- Nada de fluidez ni aumento garantizado: la meta es «tu primera conversación de trabajo»; la cifra lleva descargo y la FAQ lo dice claro.
- Sin contadores falsos. Si el precio de lanzamiento deja de ser cierto, cambiar `offerSection.urgency`.
- Reseñas y cifras inventadas siempre con etiqueta «Ejemplo» (`reviews.showExamples`). Ver `KELO-LANDING-SOCIAL-PROOF.md`.

## A/B y eventos

`?variant=a|b` (o la sesión) cambia el titular del hero. Eventos en `dataLayer`: `landing_viewed`, `hero_cta_clicked`,
`checkout_opened` (`source`), `checkout_unavailable`, `pricing_viewed`, `demo_*`, `faq_opened`, `reviews_expanded`.

## Ronda 4 (KELO Valor, 2026-12-14): sin prueba social inventada

`reviews.showExamples` pasa a `false`: desaparecen de la landing pública el 4,9 · 1.200+ estudiantes (hero), la cita junto al hero, la sección «Gente como tú ya empezó» y la cita bajo la oferta, aunque llevaran la etiqueta «Ejemplo». Los CTA, la demo, la oferta y la garantía quedan igual. La prueba social vuelve sola cuando haya reseñas reales (`example:false`). Ver `KELO-LANDING-SOCIAL-PROOF.md`.
