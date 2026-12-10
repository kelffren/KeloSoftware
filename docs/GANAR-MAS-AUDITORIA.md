# Auditorías de «Inglés para Ganar Más» premium (ruta de 30 días)

Orden del fundador (2026-12-10): «quiero que lo metas ahí y que lo arregles, que sea una experiencia premium tipo
Apple; pon un auditor; quiero que el curso no sea nada aburrido; pon un auditor de diversión también». Sin la firma
de ambos auditores no hay merge. Los auditores revisaron el working tree de la rama
`agent/muse/ganar-mas-premium-30` de forma independiente (capturas propias en 390×844 y recorrido real del día 1).

## Auditoría 1 · Calidad / premium (estilo revisión de diseño Apple)

Alcance: jerarquía, espaciado, legibilidad, contraste, motion, responsive iPhone (390×844 y 375×667), estados
vacío/error/bloqueado, consistencia con el sistema visual de la app (academy-feel: monocromo), targets táctiles y
el arreglo del solape título/subtítulo.

### Hallazgos propios detectados y corregidos ANTES de la auditoría independiente

1. **CTA principal encogido** (hero): el botón «Empezar · Día 1» salía a media anchura, alineado a la derecha.
   Causa: `.ac-cta` trae `grid-area:cta` de la tarjeta de Explorar y rompía el ancho en la rejilla de acciones.
   Corrección: `.gm-actions .ac-cta{grid-area:auto}` + acciones a ancho completo. Re-verificado por medición
   (CTA 316px = ancho total de acciones) y captura.
2. **Solape título/subtítulo** (el de las capturas del fundador): la causa era `.ac-lead{margin:-18px 0 0}` en
   `explore.css`, que subía el subtítulo dentro del título. En el main vigente la reordenación de Explorar ya
   había retirado esa regla; esta rama no toca `explore.css` (para no revertir «Mis cursos») y el arreglo queda
   verificado por bounding boxes en navegador (`p.top >= h1.bottom`) dentro de
   `tests/ganar-mas-premium-browser.py`, sobre el árbol final integrado.
3. **Lenguaje visual roto**: el CSS viejo del curso era morado/menta, fuera de la familia monocromo vigente.
   Reescrito en el sistema (negro, grises de sistema, blanco).

### Ronda 1 · DEVUELTO (auditor independiente, capturas propias en 390×844 y 375×667)

Bloqueantes: (1) hero de 434 px con el anillo de 92 px estrangulando el titular y CTA principal roto en 2 líneas;
(2) nodos bloqueados ilegibles (`opacity:.42` → contraste ≈1,7:1 en 29 de 30 nodos).
Mayores: (3) pantalla de 6.709 px con el inventario del curso triplicado (ruta + plan clásico + Profundiza);
(4) barra de pasos del reproductor partida en 2 filas; (5) targets de 36–42 px en Ruta/Oír/Lento/Explorar;
(6) el error de micrófono parecía un párrafo más, sin tratamiento de error; (7) Escucha sin contador de progreso.
Menores: emojis de color en un sistema de iconos SVG, chips de estado cero redundantes, reduced-motion parcial,
pesos 850/900 fuera de escala, `.gm30-score.fail` sin estilo.
Confirmó como bueno: familia monocromo respetada, cero overflow horizontal, pasos buenos del reproductor,
estados de la ruta diferenciados y el solape título/subtítulo verificado arreglado.

### Correcciones aplicadas tras la ronda 1

1. Hero recompuesto: titular y eyebrow a ancho completo; anillo de 64 px en la fila de estado; CTA en una línea
   («Empezar · Día N») con el título del día como pie. Hero ≈ 300 px: el valor entra en el primer pantallazo.
2. Bloqueados sin opacidad global: solo se atenúa el disco del número; el texto conserva el contraste del sistema.
3. Pasos en una sola fila (flex nowrap, 6–7 pasos).
4. Targets ≥44 px en Ruta/Oír/Lento y en el «‹ Explorar» de esta pantalla.
5. Error de micrófono con clase `.error` propia (borde, fondo, «Error: …», 15 px) y reintento claro.
6. Sección «Plan de 30 días» clásico retirada de la pantalla (el modelo `plan30()` queda en el modelo clásico);
   debajo de la ruta solo queda «Profundiza», que es contenido distinto.
7. Contador «(n/5)» en el CTA de Escucha; emojis sustituidos por iconos SVG; chips de estado cero con copy real;
   `.fail` con borde punteado; pesos a 700; reduced-motion completo en los elementos nuevos.

### Veredicto del auditor independiente (ronda 2)

5 de 6 puntos APROBADOS con mediciones propias (hero 316 px en una línea y anillo 64×64 en la fila de estado;
pasos en una fila en 390 y 375 px, 6 y 7 pasos; targets 44 px medidos; error de micrófono provocado en vivo con
su tratamiento; duplicación eliminada; menores atendidos). DEVUELTO por un solo bloqueante: los nodos bloqueados
seguían a 3,23:1 / ≈1,7:1 porque la regla global `button:disabled{opacity:.4}` de `academy-feel.css` atenuaba la
fila entera, por encima de mi corrección en el CSS del curso. Arreglo aplicado tal como lo prescribió el auditor:
`.gm-node:disabled{opacity:1}` en `ganar-mas-premium.css` (la atenuación vive solo en el disco del número).
Re-medido: opacidad computada 1, título rgb(245,245,247), subtexto con el atenuado del sistema (5,2:1).

### Veredicto del auditor premium (ronda 3)

**APROBADO PREMIUM — firmado.** Medición independiente del auditor sobre el primer nodo bloqueado: opacidad
computada 1, título **15,63:1**, subtexto **5,19:1**, disco 5,19:1 (todo ≥ AA; era 3,23:1 / ≈1,7:1 en la ronda 2).
Confirmó que la excepción es quirúrgica (un botón `disabled` genérico de sonda sigue a opacidad 0,4: la regla
global no se tocó), estructura intacta (30 nodos, cero errores, sin overflow) y la suite completa PASS corrida
por él. «El curso queda aprobado en diseño.»

## Auditoría 2 · Diversión (KELO Retention Engine)

Alcance: los 12 principios (hook inmediato, curiosidad, microhooks, interrupción de patrón, anticipación,
participación, recompensa, narrativa real, progreso visible, recuperación activa, personalización, continuidad),
la regla de estímulo/interacción cada pocos segundos y cero tramos muertos en cada pantalla del curso.

### Ronda 1 · DEVUELTO (auditor independiente, recorrido real del día 1 en 390×844: PASS de flujo)

8/12 principios. Fallaban: curiosidad (sin bucle abierto), interrupción de patrón (los 30 días con firma idéntica
5 frases/3/3), narrativa (temas reales sin personajes ni arco) y personalización (el protagonista fijo «Alex,
from the Dominican Republic»). Grietas graves medidas: **la respuesta correcta del examen estaba en la primera
opción en 26/30 días (87%)** — el examen se aprobaba tocando siempre lo mismo — y el examen era UNA sola pregunta,
en 22/30 de traducción pasiva. Exigencias mínimas: barajar posiciones, examen ≥3 preguntas mezclando formatos,
romper la plantilla cada 3–4 días y en los hitos, personalización nombre/país. Recomendados: puerta de Escucha
5/5, adelantar la escena de mañana, temporizador base ~15 s. Confirmó como bueno: voz obligatoria con puerta
real, progreso visible, hooks por tema, ruta temática y presión que motiva sin agobiar.

### Correcciones aplicadas tras la ronda 1

1. **Opciones barajadas en tiempo de ejecución** (Fisher-Yates) en decisión y examen: ningún patrón fijo aprueba.
2. **Examen de 3 preguntas** por día (uso + significado + recuperación de un día anterior) y **5 en los hitos**
   reciclando la semana (`examQuestions()`); fallar sigue mandando al rescate por la voz.
3. **Mecánica distinta cada 4 días**: días n%4==2 «Ordena la frase» (armar la frase 1 tocando palabras) y
   n%4==0 «Escucha y elige» (oír sin ver y elegir qué se dijo), entre Escucha y Decide.
4. **Personalización real**: la pantalla pide nombre y país (guardados en el plan) y las frases de presentación,
   teléfono e historia usan {name}/{country}/{countryEs} con valores por defecto (`personalizeDay()`).
5. Recomendados: Escucha exige las 5 frases; el resultado adelanta la escena completa de mañana (curiosidad);
   temporizador base 15 s.

### Veredicto del auditor independiente (ronda 2)

DEVUELTO por un único defecto (la etiqueta SRS sin personalizar), con las exigencias 1–3 aprobadas.
Detalle completo y cierre en la sección siguiente.

## Auditoría 2 · Diversión — ronda 2 y cierre

Ronda 2: exigencias 1–3 APROBADAS con evidencia jugada (barajado verificado estadísticamente: toque fijo ≈ azar,
13/30; examen 3 y hito de 5 jugados; variantes días 2 y 4 jugadas; recomendados 5/5, escena de mañana y 15 s
verificados). DEVUELTO por un único defecto en la exigencia 4: la etiqueta de «Repaso de hoy» pintaba la frase
de voz SIN personalizar (`My name is {name}. I am from {country}.` visible desde el día 3 en los días 2/7/18/21/28).
Corrección: la etiqueta usa `personalizeText(d.voice, plan.profile)` y la suite de navegador trae regresión que
siembra una tarjeta SRS del día 2 y afirma que no aparece ninguna llave. Bonus: el reciclaje de hitos se ordena
del más reciente al más viejo (el corte a 5 ya no descarta el día n−1).

### Veredicto del auditor de diversión (ronda 3)

**APROBADO — firmado.** Verificación propia del auditor: la etiqueta SRS pinta «My name is Alex. I am from the
Dominican Republic.» sin llaves (siembra propia, perfil nulo), la regresión de la suite pasa con la suite entera,
el reciclaje de hitos conserva el día n−1, y su barrido de superficies (los 30 días + DOM completo de la pantalla)
confirma que ningún título/lugar/hook lleva tokens y que ninguna llave llega a pantalla en hero, presión, perfil,
ruta, SRS, metodología ni ecosistema. «El defecto único de la ronda 2 está cerrado con arreglo, regresión y sin
daño colateral.»

## Evidencia de pruebas (ambas auditorías)

- `node --test tests/ganar-mas-30.test.mjs tests/ganar-mas.test.mjs` → 17/17 PASS (incluye examQuestions 3/5 y
  personalizeDay sin fugas de tokens).
- `tests/ganar-mas-premium-browser.py` (390×844) → PASS: hero + presión + 30 nodos, día 1 completo
  (escena/escucha 5/5/decisión contra el reloj/voz ≥70 con dispositivo simulado y puntaje real/examen de 3
  preguntas), variantes día 2 (Ordena la frase) y día 4 (Escucha y elige), XP y SRS guardados, día 2 desbloqueado,
  solape arreglado. Todo verificado sobre el árbol final integrado con el main vigente (Mis Cursos incluido).
- Suite anterior `tests/ganar-mas-browser.py`: pasa con las adaptaciones de entorno; su primer paso ya fallaba en
  main por el rediseño de Explorar («Explora cursos» ya no existe), ajeno a este cambio (verificado contra main
  prístino d1507b7).
- Límite honesto: la grabación de voz real con micrófono no se puede probar en el entorno de auditoría; se probó
  el flujo con dispositivo simulado y el camino de error sin micrófono. La prueba real es del fundador en su iPhone.
