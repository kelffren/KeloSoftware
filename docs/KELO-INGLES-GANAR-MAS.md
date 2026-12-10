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

## La ruta seria de 30 días (2026-12-10, orden del fundador)

El fundador enseñó capturas del curso en su iPhone: 2 lecciones, pantalla plana y el título solapando el subtítulo
(causa: `.ac-lead{margin:-18px 0 0}` en `explore.css`, que subía el subtítulo dentro del título; la regla ya no
existe en el `explore.css` vigente tras la reordenación de Explorar, y esta rama NO toca ese archivo para no
revertir «Mis cursos» — el arreglo se verifica por bounding boxes en `tests/ganar-mas-premium-browser.py`).
Orden: meter el curso completo EN la app,
experiencia premium tipo Apple, con **auditor de calidad** y **auditor de diversión** firmando antes del merge
(veredicto y hallazgos en `docs/GANAR-MAS-AUDITORIA.md`).

| Archivo | Qué hace |
| --- | --- |
| `site/academy/ganar-mas-days.mjs` | Modelo puro + contenido: los 30 días (30 conversaciones reales de NY), cada uno con escena, 5 frases EN/ES construidas con palabras frecuentes, estructura madre, decisión, frase de voz, examen, minutos y XP. Hitos 7/14/21/30, `shouldKnow()`, `voiceScore()`, presión adaptativa, SRS (+1/+3/+7/+14) y el plan en su clave propia `kelo-ganar-mas-v2` (no toca el estado histórico). |
| `site/academy/ganar-mas-player.mjs` | El día jugable, en el orden pedagógico del fundador (2026-12-10, explicar primero y preguntar después): Gancho+por qué → Frases completas (audio normal/lento; exige las 5) → Deconstrucción pieza por pieza (bloques tocables) → Estructura madre con huecos y ejemplos → Comprensión suave sin reloj → Habla guiada (voz obligatoria 100% local) → Práctica con andamio (hueco + mecánica variable cada 4 días) → Decide (temporizador con presión adaptativa) → Examen sin apuntes de 3 preguntas (5 en hitos; rescate por la voz si fallas) → Resultado (XP, tarjetas SRS, escena de mañana). La sección «Plan de 30 días» clásico salió de la pantalla (duplicaba la ruta); el modelo `plan30()` sigue disponible. |
| `site/academy/ganar-mas-explica.mjs` | La capa de enseñanza: glosario de las 200 palabras de las 150 frases (significado, sonido, por qué), bloques-pieza (`looking for`, `would like`…), por día el por qué en su vida + plantilla con huecos + ejemplos armados, y el auditor pedagógico mecánico `auditCourse()` (0 violaciones: nada se pregunta sin haberse explicado antes). Prueba: `tests/ganar-mas-explica.test.mjs`. |
| `site/academy/ganar-mas-ui.mjs` | Pantalla premium del curso: hero con anillo y «Día X de 30», panel «Ya deberías saber», aviso de atraso, ruta de 30 nodos, repasos pendientes, documentación de la metodología y el panel curso serio vs práctica. Debajo, el plan clásico y los módulos quedan como «Profundiza». |
| `site/academy/ganar-mas.css` + `ganar-mas-premium.css` | Monocromo del sistema (academy-feel): negro, grises de sistema, blanco; sin morado ni menta. Motion solo transform/opacity; `prefers-reduced-motion` respetado. |
| `tests/ganar-mas-30.test.mjs` + `tests/ganar-mas-premium-browser.py` | Integridad de los 30 días y recorrido real 390×844 (día 1 completo: escena→escucha→decisión→voz→examen→XP/SRS guardados→día 2 abierto; y el solape título/subtítulo verificado arreglado). |

### Reglas del curso (del fundador)

- **El curso es la parte seria**: explica (metodología documentada en la propia pantalla) y exige. Word Rush, Time Rush
  y KeloLingo son práctica voluntaria: sin obligación de hablar ni bloqueos. Esos archivos no se tocan.
- **Hablar desde el día 1**: la frase de voz de cada día se construye solo con las frases de ese día, en orden.
- **La ruta habla de ti**: la pantalla pide nombre y país y las frases de presentación/historia los usan
  ({name}/{country}); sin perfil, valores por defecto. Examen nunca de una pregunta ni con la respuesta siempre
  en el mismo sitio: opciones barajadas y formatos mezclados (exigencias de la auditoría de diversión).
- **Voz 100% local**: la grabación vive en la memoria del dispositivo (MediaRecorder), el puntaje se calcula en el
  teléfono (palabras reconocidas en el dispositivo cuando el navegador lo ofrece; si no, duración/energía/silencio) y
  nada se sube a servidores. El puntaje es **aproximado** (umbral 50 desde la calibración v2, ver abajo) y así se etiqueta en pantalla.

### Calibración de voz v2 (2026-12-10, corrección del fundador: «no me deja pasar»)

- **Causa raíz (medida con la batería de casos de `tests/ganar-mas-30.test.mjs`)**: en iPhone, Safari no expone
  reconocimiento de voz a la web → nunca había transcripción y todo caía al respaldo por audio, que castigaba el
  habla natural del alumno (frase bien dicha en 4,5 s con pausas: **58**; con voz suave: **47**; si la decodificación
  del blob fallaba, los valores por defecto eran «silencio» y la misma frase daba **6**). Umbral viejo: 70.
- **Ajustes**: (1) la voz se mide **EN VIVO** durante la grabación (AnalyserNode sobre el micrófono), no decodificando
  el blob a posteriori; si no se puede medir nada, beneficio de la duda acotado (55) solo con grabación real
  (duración razonable + bytes reales), nunca para silencio comprimido (10). (2) Normalización fuerte: contracciones
  equivalentes (I'm = I am, gonna = going to), cifras = palabras de número. (3) Crédito difuso por palabra:
  exacta 1 · mismo sonido a oído hispano (b/v, th aproximada, h que cae: «jelo»≈«hello») 0,85 · edición ≤1 → 0,7 ·
  edición ≤2 en palabra larga → 0,5. (4) Modo audio con meseta de duración ancha (hablar despacio también está
  bien) y techo honesto 85. (5) **Umbral 70 → 50**.
- **Resultado de la batería** (frase del día 1): correcta con acento 98 · correcta en iPhone en vivo 85 (antes 58/47/6) ·
  mitad de la frase 55 (cerca del umbral, no en el suelo) · otra frase 12 · una palabra 14 · silencio 10 · ruido 33.
- **Regla de los 2 fallos (orden del fundador)**: a los **2 intentos CON VOZ DETECTADA** en la misma frase sin llegar
  al umbral, el alumno **pasa con ayuda** («Pasas por constancia…»), la frase queda marcada `voiceAssisted` y su
  tarjeta SRS entra con **prioridad** y vencimiento cercano (+1 día). Silencio/ruido NO cuentan como intento:
  no se puede pasar sin hablar. Los intentos se guardan por día en el plan (`voiceTries`).
- **Presión visible y honesta**: «Día X de 30», cuenta atrás por día, «Ya deberías saber» acumulado, aviso de atraso
  con plan de rescate y exámenes sin apuntes que bloquean el avance hasta aprobar (con rescate guiado).
- **Promesa honesta**: hablar en 30 días = conversar útil en los ~30 temas de tu vida (trabajo, clientes, dinero,
  calle), con andamiaje decreciente; no C1 en un mes. Después de la ruta, el curso sigue hacia B1/B2 con «Profundiza».

### Monetización y constitución

Comprador: latino que trabaja en USA y pierde dinero por no hablar inglés. Valor: la ruta seria de 30 días es el
corazón del curso de pago ($1/7 días → $30/mes, **sin cobro activado**: `CHECKOUT_URL` sigue vacío). Compatibilidad
constitucional: la ruta es contenido de Academy y el curso mantiene ≥80% gratuito (la ruta no bloquea el resto de
Academy; Word Rush, Time Rush y KeloLingo siguen gratis e intactos). KPI: días completados por alumno, % que aprueba
la voz a la primera, repasos SRS hechos, llegada al hito del día 7.

## Añadir una lección al curso

1. Crea la lección (KELO Learn: JSON en `site/academy/learn/lessons/` + `index.json`).
2. Añádela al módulo que toque en `MODULES` con el mismo título y minutos del JSON.
3. `node --test tests/ganar-mas.test.mjs` falla si el título o los minutos no coinciden, o si una lección `KELO English`
   del índice no está en el curso.
