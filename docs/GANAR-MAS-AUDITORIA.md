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

## Auditoría 3 · Pedagógica — «explicar primero, preguntar después» (2026-12-10)

**Causa.** El fundador probó el curso en la app real y lo devolvió con razón: «tú nunca me explicaste
nada. Me estás preguntando cosas pero nunca me explicaste; tienes que explicarme las cosas primero y el
por qué, para luego preguntarme. Me preguntas cómo le dices a un cliente "How can I help you today?",
pero ¿y si yo no sé qué es how, ni can, ni help, ni you? Tienes que deconstruirme eso». El flujo
publicado (escena → escucha → Decide contra el reloj → voz → examen) examinaba frases que el alumno
desde cero nunca vio explicadas: escuchar una frase con su traducción no es explicarla.

**Nuevo orden obligatorio de cada lección** (los 30 días, `ganar-mas-player.mjs` +
`ganar-mas-explica.mjs`): 1 gancho + por qué te sirve hoy → 2 las 5 frases completas con audio normal y
lento → 3 deconstrucción pieza por pieza de cada frase (bloques tocables que aparecen uno a uno: qué
significa cada pieza, cómo suena leído en español, el por qué cuando importa, traducción pieza por pieza
vs. natural y cómo suena junto) → 4 estructura madre como plantilla con huecos y ejemplos armados
delante del alumno + por qué va en ese orden → 5 comprensión suave sin reloj ni castigo → 6 repetición
guiada en voz alta (sistema PR #222 intacto: umbral 50, 2 fallos con voz = pasa por constancia) →
7 práctica con andamio (completar el hueco + ordenar la frase / entrenar el oído) → 8 recién entonces
Decide contra el reloj → 9 examen sin apuntes. Cero jerga en pantalla: «la palabra que abre la
pregunta», «la pieza que ofrece ayuda con cortesía».

**Datos.** `ganar-mas-explica.mjs`: glosario de las 200 palabras de las 150 frases (significado en
español cotidiano, sonido y por qué), bloques que se enseñan como una pieza (`looking for`,
`would like`, `there is`…), y por día: el por qué en su vida (30–60 palabras), plantilla con huecos,
ejemplos armados solo con palabras ya explicadas y el por qué del orden. Ejemplo día 1:
`Hello! How can I help you today?` = hello (hola) · how (cómo, la palabra que abre la pregunta) ·
can (puedo; aquí ofrece ayuda con cortesía) · I (yo) · help (ayudar) · you (a ti/usted, va después de
la acción) · today (hoy, suena tu-DÉI).

**Auditor pedagógico mecánico** (`auditCourse()`, en la suite: `tests/ganar-mas-explica.test.mjs`).
Recorre los 30 días en orden y verifica que ningún paso de pregunta (voz, Decide y examen generado,
opciones incluidas) use una palabra inglesa no explicada antes en la misma lección o en una anterior;
que las 150 frases se deconstruyan completas; que cada día traiga por qué, plantilla y ejemplos; y que
no haya jerga. La prueba incluye un caso roto a propósito («It is raining» como opción del día 1) para
demostrar que el auditor caza violaciones y no es un sello vacío.

**Violaciones encontradas en la primera pasada y corregidas** (21 opciones de Decide/examen reescritas
con vocabulario ya explicado, sin cambiar la respuesta correcta ni el sentido): día 1 «See you
tomorrow»/«It is raining»/«Where is the gift?»/«How old are you?» preguntaban palabras de días
posteriores o nunca enseñadas; día 2 «Good night», «Nice to meet you too» (too sin explicar) y «How much
is it?» (del día 3); día 3 «The total is Friday»; día 4 «Good morning» y «Give sandwich now»; día 11
«Good night»; día 12 «I am the manager»; día 13 «You are a thief!»; día 14 «Can you pay me?» (pay es del
día 24); días 18/19/22/23/24/25/26/27/28/29 distractores con palabras nunca enseñadas (bad, stupid,
know, buy, free, quit, calm down, wrong, plan, who, maybe/never). Resultado final del auditor:
**0 violaciones en los 30 días**.

**Límite honesto.** La deconstrucción es por bloques con sonido leído en español (aproximación útil,
no fonética exacta) y el audio de cada pieza usa el clip de la casa o la voz del dispositivo. La prueba
real de si ahora se entiende es del fundador en su iPhone, día 1 completo.

## Auditoría 4 · Cinematográfica — «una experiencia cinematográfica» (2026-12-10)

**Orden.** Sobre el nuevo orden explicar→practicar→examinar, el fundador pidió: «ahora intenta crearme
una experiencia cinematográfica». Revisión aplicada: ¿se siente una serie que quieres seguir mañana o
una app con decoración? Si parece decoración, no firma.

**Lo construido** (`ganar-mas-cine.mjs` + reproductor + ruta): los 30 días son la **Temporada 1** en
4 actos (Llegar / El trabajo / Tu vida / Ganar más; finales de acto en 7/14/21/30). Cada día es un
**episodio con título de cartel** («El cliente que entra», «El cheque corto», «El aumento», «Diez
minutos»), apertura en frío, slugline de guion (INT. LA TIENDA — MAÑANA), escena visual por lugar
(luz/ambiente de Nueva York con gradientes, skyline con parallax suave, viñeta) y cierre con
anticipación del siguiente episodio. **Personajes que vuelven con memoria**: Mrs. Johnson (días
1/3/7/21/30), Mr. Carter (2/6/11/13/14/24/30), Ana (10/12/20/26/27), Mr. Brooks (14→15→30) y Kelffren
como mentor que reacciona en cada paso con sus expresiones reales del repo
(`kelffren-alfa/expresiones-lite/`: saluda, escucha, **congela el momento para desarmar la frase**,
señala la plantilla, anima tu voz, apura en la decisión, celebra el episodio). Las decisiones contra el
reloj son **decisiones de la historia con consecuencia inmediata** (Mrs. Johnson sonríe y se queda / se
va; Mr. Carter aprueba / la escena se rebobina). Subtítulos EN/ES sincronizados al sonar la frase.
Ruta como **mapa de episodios** por actos con «Continuar viendo · Ep. N». Movimiento suave y estímulo
frecuente sin flashes ni sonidos estridentes; `prefers-reduced-motion` lo apaga todo.

**Veredicto de la revisión cinematográfica: FIRMADA, con límite honesto.** Se siente serie y no
decoración porque la historia avanza de verdad (primer cliente → primer trabajo → negociación → aumento
→ conversación de 10 minutos), los personajes recuerdan y vuelven, cada episodio termina queriendo ver
el siguiente y la explicación vive dentro de la escena (Kelffren congela el momento), no como pared de
texto. Límite: las escenas son luz/ambiente web (gradientes, skyline, viñeta) y Kelffren es imagen con
alfa que respira, no video ni 3D en tiempo real; el salto a escenas en video/3D es trabajo futuro y no
se promete aquí. Premium/Apple: una idea por pantalla y aire se mantienen; diversión: microhooks entre
pasos y consecuencia visible; pedagógico: el auditor sigue en 0 violaciones (la capa no pregunta nada).

## Auditoría 5 · Interfaz profesional — «botones pulidos, sofisticada» (2026-12-10)

**Orden.** El fundador aprobó explicar-primero + cinematográfico («vas bien, súper bien») y pidió:
«ahora solo nos falta una interfaz de usuario profesional con botones pulidos, sofisticada».

**Hallazgo del antes (capturas 390×844, mapa/apertura/frases/deconstrucción/voz/decide/examen/
resultado).** La causa raíz era peor que estética: el tema mármol volvió crema `--ac-panel` y las
superficies del reproductor oscuro heredaron **fondo crema con texto blanco** — las opciones de
Decide/Examen y las frases en inglés eran prácticamente invisibles, «Ver presentación» blanco sobre
crema, «Lento» ilegible y el kicker marrón sobre negro. Además: 10 pastillas de paso en dos filas,
«Explorar» centrado a todo ancho, pieza elegida estirada a todo el ancho y botones de 44px mezclados
con radios distintos por pantalla.

**Sistema construido** (capa final de `ganar-mas-premium.css`, tokens KELO verde profundo
`#1f3d2b` / dorado `#c4a36a` / crema `#fffcf7`): primario claro verde con sombra (58px), secundario
crema con borde dorado (52px), terciario sin caja (48px); primario de cine dorado con tinta
(CTA 58 / escuchar 48 / grabar 60), secundario de cine cristal oscuro (48px). Estados completos:
presionado `scale(.98)`, foco visible dorado, cargando con anillo (botones de audio), deshabilitado
con superficie y tinta propias — **nunca** el `opacity:.4` global. Opciones A–D con insignia de
letra (correcta dorada con insignia verde, errónea legible), progreso segmentado fino con etiqueta
solo del paso actual, nodos de episodio como tarjetas con disco de número (actual dorado pulsante,
bloqueado legible con candado), portada y tarjeta de Explorar en verde de cine con dorado.
Ninguna superficie del curso depende ya de `--ac-panel`: cada una declara fondo y tinta.
`prefers-reduced-motion` apaga movimiento y pulsos. Solo presentación: pedagogía, contenido,
historia y lógica intactos (JS tocado solo para estado cargando y `aria-current`).

**Contraste AA medido** (calculado en `tests/ganar-mas-ui.test.mjs`): primario claro 10,78:1 ·
secundario 17,11:1 · terciario 5,37:1 · primario cine 7,33:1 · opción 14,23:1 · kicker 10,22:1 ·
muted 5,58:1. Targets ≥48px verificados por test en 15 clases de botón.

**Veredicto del auditor premium: FIRMADA.** Antes/después en 390×844 de mapa, apertura, frases,
deconstrucción, voz (+puntaje), decide, examen, resultado, nodos y portada: la jerarquía se
entiende en un segundo (un primario por pantalla), no hay texto invisible ni solapes ni desborde
horizontal, y el lenguaje es uno solo en claro y en cine. Suite: 35/35 (28 previas + 7 de interfaz;
auditor pedagógico sigue en 0 violaciones). Límite honesto: la firma es sobre Chromium 390×844;
el tacto y el render final los confirma el fundador en su iPhone.

**Adenda — pantalla principal «más interesante» (captura del fundador, PR #231).** Con la foto de su
iPhone (tarjeta crema plana, pared de texto, cero imagen/Kelffren/póster, círculo «0 de 30» vacío,
«Día 1 de 30» duplicado con «Calendario: día 1 de 30», botón dorado plano de dos líneas) el fundador
ordenó: «asegúrate de hacerme eso más interesante». La principal ahora abre con **póster del episodio
actual** (luz del lugar, skyline, viñeta, «TEMPORADA 1 · ACTO 1 / EPISODIO 1 / «El cliente que
entra» / Con Mrs. Johnson · 10 min») y **Kelffren saludando** con respiración suave; gancho emocional
como titular («Entra tu primer cliente y solo habla inglés.») y una sola línea de promesa; **progreso
de temporada en 4 segmentos por acto** con «Día 1 de 30 · 0 XP · hoy hablas» (fuera el chip duplicado
y el círculo vacío); botón de serie verde con play en círculo («Ver Ep. 1 · El cliente que entra»,
62px); **avance del próximo episodio** con mini-póster bloqueado y su cliffhanger; y nodos del mapa
como mini-portadas con la luz de cada lugar. Comparado contra la captura: se lee como serie en el
primer segundo. Cache-bust `ui-pro-2`.


## Auditoría 6 — Cinematográfica envolvente + acompañamiento (2026-12-10)

Órdenes del fundador tras probar lo publicado: «¿y dónde está lo cinematográfico, la experiencia
envolvente?», «en cada página una breve explicación con voz en español, y en nativo inglés cuando
pronuncie alguna frase; mi avatar ahí explicando… aunque pueda silenciar la explicación y solo
verla; pero debe estar en voz y texto» y «que se sienta que acompaña siempre al estudiante dando
consejos, frases motivadoras y explicaciones; que la app se sienta viva».

Qué cambió: escenario persistente por episodio (localización a pantalla completa dentro del
reproductor con atrezzo CSS por lugar, barras de cine que se cierran en tu turno/decisión, cámara
que corta según quién habla, figuras del personaje y del protagonista, subtítulos EN/ES sobre la
imagen, ambiente sonoro generado en el dispositivo con mute propio y háptica suave); la escena se
REPRODUCE línea a línea con guion de los 30 días (quién habla + acotación en español, cortes de
cámara, pausa/reanuda, puntos de línea); momento congelado para deconstruir; tu turno dentro de la
película con reacción del personaje al puntaje; decisión congelada con reloj en el escenario y
consecuencia actuada; créditos con el alumno como protagonista y mini-póster del próximo episodio.
Kelffren vive en su ventana de mentor con la escena fondo-fijo aprobada de
`site/assets/kelffren-escena/` (saluda al abrir, idle acompañando, piensa al explicar/fallar,
celebra al acertar/completar, con throttle) y explica EN CADA PANTALLA (mapa, portada, apertura,
escena, piezas, plantilla, comprensión, voz, práctica, decide, examen, créditos) en voz en español
+ texto en burbuja con el segmento que suena resaltado; las frases en inglés suenan en voz nativa
en-US dentro de la misma explicación. Controles «Silenciar explicación» (persistente, deja el
texto) y «Repetir explicación», distintos del mute de ambiente. Cola de voz única: nunca dos voces
encima; nada suena antes del primer toque (iOS). Consejos motivadores rotativos por día/momento y
reacciones habladas a acierto/fallo/voz/reloj, sin loro genérico. Orden pedagógico intacto:
explicar primero, auditor en 0 violaciones; voz local umbral 50 + 2 fallos intacta.

**Veredicto del auditor cinematográfico + acompañamiento: FIRMADA con límite honesto.** Recorrido
Chromium 390×844 del Episodio 1 completo con capturas de mapa, apertura, escena reproduciéndose,
momento congelado/piezas, plantilla, tu turno, puntaje, decisión congelada y créditos: sin
desborde horizontal ni errores; ninguna pantalla sin Kelffren ni sin explicación en texto; silencio
persistente verificado en el navegador (la burbuja queda visible) y cola/idiomas verificados en
tests unitarios con síntesis falsa (es-MX → en-US → es-MX, sin solapes, sin audio pre-gesto).
Suite: 43/43 (`ganar-mas-cine` + `ganar-mas-ui` + `ganar-mas-explica` + `ganar-mas-30` +
`ganar-mas`). Límite honesto: sigue sin ser video de actores ni 3D en tiempo real — la escena es
localización CSS con profundidad + Kelffren de escena fija en video; las voces de explicación son
TTS del dispositivo (la calidad final de la voz en español depende del iPhone del alumno) y el
veredicto de «se siente vivo» lo da el fundador en su teléfono. Cache-bust `cine-env-1`.

## Auditoría 7 — Corrección visual de la escena tras captura del fundador (2026-12-10)

El fundador mandó captura de su iPhone en el Episodio 1, paso «Escena», sin texto: la captura
era el veredicto. Defectos: personajes como semicírculos abstractos con etiquetas truncadas
(«MRS. JOHN…», «PROTAGON…»), burbuja de Kelffren tapando la escena y pisando el slugline,
Kelffren como caja pegada abajo a la derecha, fondo de franjas marrones que no se leía tienda
y barras negras enormes desperdiciando pantalla.

Qué cambió: retratos SVG cuidados por personaje (Mrs. Johnson con moño/gafas, Mr. Carter con
traje/corbata, Ana, Ms. Lee, Mr. Brooks, genéricos) y protagonista con chaqueta verde KELO,
con luz de foco en quien habla y nombre COMPLETO sin truncar (envuelve en dos líneas); set SVG
reconocible por localización (tienda con estanterías, mostrador, puerta OPEN, letrero KELO y
ventana NYC; caja con registradora; deli; calle con subway; oficina; almacén; apartamento;
clínica; teléfono) también en el póster del mapa y en el próximo episodio; encuadre y banda de
mentor separados — Kelffren integrado en primer plano a la izquierda de su banda verde y la
explicación en zona propia bajo la película, sin tapar personajes, slugline ni subtítulos;
barras de cine finas (14–30px); subtítulos ocultos de verdad (`[hidden]` ya no lo anula el
`display:grid`), chip de hablante duplicado eliminado y chip «TU TURNO»/congelado sin pisar el
slugline ni las etiquetas. Pedagogía explicar-primero, voz+texto con silenciar/repetir
persistente, inglés nativo, voz del alumno (50 + 2 fallos) y botones ui-pro intactos.

**Veredicto del auditor visual: FIRMADA.** Chromium 390×844, Episodio 1 completo con capturas
de mapa, apertura, escena, momento congelado, plantilla, tu turno, puntaje, decisión y
créditos, comparadas contra la captura del fundador: ningún personaje es forma abstracta,
ninguna etiqueta se trunca (verificado por geometría: `scrollWidth ≤ clientWidth`), la burbuja
queda bajo el encuadre (`bubbleBelowFrame`), el slugline completo dentro del encuadre, el lugar
se reconoce y la composición se lee serie. Sin desborde horizontal ni errores; puntaje de voz
simulado 100; silencio persistente verificado. Suite 47/47 (43 + 4 tests nuevos que blindan:
sin semicírculos, sin truncado, burbuja fuera de la escena, set por localización). Límite
honesto: los demás personajes son ilustración SVG cuidada, no video ni 3D; Kelffren sigue
siendo el asset real de escena fondo-fijo. Cache-bust `escena-premium-1`.
