# KELO Landing · Simulación de conversión (`/academy/trailer/`)

> **Esto es una simulación, no datos reales.** Las 10 personas son inventadas; sus reacciones las escribió quien construyó la página, tras leer el texto real y mirar capturas reales a 390 px. Las probabilidades salen de un modelo aditivo sencillo (abajo), **no están calibradas con tráfico real** y no predicen la conversión que tendrás. Sirven para ordenar prioridades y detectar fricciones. La prueba de verdad es tráfico real con los eventos que ya emite la página (`landing_viewed`, `hero_cta_clicked`, `checkout_opened`, `pricing_viewed`, `faq_opened`…) y el test A/B `?variant=a|b`.

## Resultado en una línea

- Probabilidad media de tocar «Empezar por $1» (visitantes fríos que sí llegan a ver la página): **12.8 % → 18.4 %** (+44 % relativo). Solo móvil (8 de 10): **12.8 % → 18.5 %**.
- **Hoy el pago no está activo**: quien toca el botón llega a «El pago todavía no está activo». Conversión de pago real = **0 %** hasta que se configure `CHECKOUT_URL`. Es el bloqueo n.º 1 y no depende del diseño.
- Los 5 arreglos hechos empujan la tasa de toque. Los problemas que quedan (quién está detrás, métodos de pago, reseñas con cara) necesitan datos del dueño (ver «Qué falta»).

## Ronda 3 · prueba dinámica, transformación $15 → $35, fundador y barra de progreso (t74u)

> **Simulado, no datos reales**, con el mismo método y las mismas 10 personas. Se revisó la página con el recorrido a 390 px (una captura por sección) y jugando la prueba entera.

Cambios evaluados: la prueba pasa a ser la sección 2, con 4 ejercicios de 5 tipos sacados de 15 minilecciones y un set distinto en cada visita; la sección de dolor y el «$867» se sustituyen por la transformación «Sin inglés $15 la hora → Con inglés $35 la hora» (con etiqueta EJEMPLO) y el bloque del fundador en primera persona («A mí el inglés me cambió la vida…», firmado «Kelffren»); barra de progreso arriba.

**Resultado simulado:** probabilidad media de tocar «Empezar por $1»: **18.4 % → 22.5 %** (+22 % relativo; desde el inicio, 12.8 %). Solo móvil: **18.5 % → 22.75 %**.

| Persona | Inicio | Ronda 2 | Ronda 3 |
|---|---|---|---|
| María Elena R. (móvil) | 10 % | 14 % | 20 % |
| Rafael M. (móvil) | 13 % | 18 % | 22 % |
| Yesenia G. (móvil) | 23 % | 28 % | 32 % |
| Don Aurelio P. (móvil) | 2 % | 8 % | 10 % |
| Katherine «Katy» S. (móvil) | 15 % | 21 % | 26 % |
| Jorge L. (móvil) | 11 % | 17 % | 21 % |
| Lupita C. (móvil) | 16 % | 23 % | 28 % |
| Wilmer T. (móvil) | 12 % | 19 % | 23 % |
| Sandra V. (portátil) | 14 % | 19 % | 23 % |
| Ricardo A. (portátil) | 12 % | 17 % | 20 % |
| **Media (10)** | **12.8 %** | **18.4 %** | **22.5 %** |

**Efecto de cada cambio** (puntos sobre la media):

| Cambio | Puntos |
|---|---|
| Prueba dinámica como centro (aprende algo útil en 60 s, set distinto cada vez, XP, final con 22 lecciones) | +2.2 |
| Bloque del fundador (nombre y voz en primera persona; sin foto todavía) | +1.0 |
| Transformación $15 → $35 (ejemplo) en lugar de la pérdida | +0.8 |
| Barra de progreso | +0.1 |

**Reacciones por persona (ronda 3):**

- **María Elena R.**: Toca «Escuchar» en la prueba y contesta bien a la segunda; lee la explicación de «embarrassed». «Aprendí algo y no pagué nada.» El $35 le parece mucho para un hotel, pero ve la etiqueta EJEMPLO. Kelffren tiene nombre; falta su cara.
- **Rafael M.**: Ya probó apps: le sorprende que cada visita traiga ejercicios distintos y que lo del «cover my shift» le sirva para el capataz. Se queda a jugar «Otra lección». $15/$35: «depende del trabajo». Sigue sin ver cara del fundador.
- **Yesenia G.**: Impulsiva: termina la prueba en 50 s, 35 XP y toca «Empezar por $1» en el final de la prueba. El $35 al lado del $15 le gusta como meta.
- **Don Aurelio P.**: La nieta le ayuda a tocar. Le gusta oír el audio, pero el ejercicio de «decirlo en voz alta» le da vergüenza y lo salta con «Ya lo dije». No confía en las tarjetas por internet: eso no cambia.
- **Katherine «Katy» S.**: Mesera: «Can I get…?» y «fifteen/fifty» son exactamente su trabajo. Siente que probó el producto antes de pagar. Mira el precio de la oferta igual.
- **Jorge L.**: Camionero: la prueba le enseña a entender al jefe por teléfono; piensa «esto sí es de trabajar». Sigue preguntando si hay inglés de camioneros. Desconfía de «gurús», pero el fundador habla en primera persona y sin promesas.
- **Lupita C.**: Limpieza: las 3 frases para un cliente molesto le tocan de cerca. $15/$35: se ve en el «antes»; con clientes que hablan inglés cobraría más.
- **Wilmer T.**: Cree que los testimonios son falsos: la prueba no es un testimonio, es algo que él mismo hace, y eso sí lo cree. $35 lo descarta como ejemplo.
- **Sandra V.**: Busca seriedad: la prueba le parece bien hecha, y ahora hay un nombre, Kelffren, detrás. Sigue sin foto ni credenciales y sin temario completo.
- **Ricardo A.**: Compara con YouTube: admite que en YouTube no practica ni recibe corrección. $35 no le convence. Quiere ver quién es Kelffren.

**Hallazgos principales**

1. **La prueba es lo que más convence**, sobre todo a los más escépticos con los testimonios (Wilmer, Rafael): no es una afirmación, es algo que hacen ellos mismos y les sale bien. El final («Esto lo usarás mañana en el trabajo» + vista bloqueada de la siguiente lección) lleva al «quiero más».
2. **$15 → $35 funciona como meta, pero no convence a todos**: la mitad lo lee como «depende del trabajo». La etiqueta EJEMPLO y «no garantiza un aumento» evitan que parezca promesa.
3. **«¿Quién está detrás?» baja pero no desaparece**: hay nombre (Kelffren) y una frase personal, pero sin foto ni video.
4. **El pago sigue sin estar activo**: quien toca «Empezar por $1» llega a «El pago todavía no está activo». Conversión real de pago 0 % hasta configurar `CHECKOUT_URL`.
5. **Dónde se van ahora**: 8 de 10 abandonos simulados en la oferta, 1 en preguntas frecuentes y 1 al final; nadie en la prueba ni en la transformación.
6. **Carga (medida en vivo)**: 95 KB al cargar / 145 KB tras recorrer la página (antes 82 / 132 KB); 18 peticiones (antes 14); LCP 1.67 s en 4G lenta, CLS 0. Sube poco por los clips y sonidos de la prueba; sin terceros.
7. **Pulido**: barra de progreso de 5 px con pista detrás, visible desde el primer scroll; la barra fija de compra se oculta en toda la sección de transformación, así no tapa la nota «EJEMPLO · Comparación orientativa…»; la nota ya no repite «ejemplo».

## Método

1. **10 personas** hispanohablantes que trabajan en EE. UU.: edad 24–58, 10 oficios, nivel de inglés de «nada» a intermedio, escepticismo de bajo a alto, que llegan en frío desde TikTok, Instagram o Meta. **8 móvil y 2 portátil (80 % móvil).**
2. **Recorrido** de la página en vivo a 390 px (iPhone 13 emulado, `scripts/landing-walk.py`), una captura por sección, leyendo el texto exacto. Las 2 personas de portátil se revisaron además a 1440 px. Se asume que las reseñas son reales: hoy llevan la etiqueta «Ejemplo» y se sustituirán antes de lanzar anuncios.
3. **Juicio por persona**: primera impresión (3 s), dónde se va, qué no cree, qué pregunta sin respuesta y probabilidad de tocar el botón.
4. **Modelo**: `P = base + Σ penalizaciones corregibles (F1–F5) + Σ penalizaciones persistentes`, acotada entre 1 % y 60 %. «Base» es lo que haría esa persona con una página neutra; cada penalización es un punto concreto que ella señaló. Los datos están en `docs/simulacion/personas.json` y un test comprueba que las sumas cuadran.
5. **Auditoría CRO** heurística con medidas reales (`scripts/landing-audit.py`): primera pantalla, peso y tiempo de carga (red 4G lenta y CPU 4× más lenta), zonas táctiles y fricción hasta la hoja de pago.
6. Se arreglaron los 5 problemas mayores y se **repitieron** las mismas personas y las mismas medidas.

## Las 10 personas

| # | Persona | Oficio y ciudad | Inglés | Dispositivo | Origen | Escepticismo |
|---|---|---|---|---|---|---|
| 1 | **María Elena R.**, 34 | Camarera de hotel · Orlando, FL | casi nada | móvil (Android de gama baja, datos 4G) | TikTok, en su descanso de 15 minutos | medio-alto ("a mí ya me estafaron con un curso") |
| 2 | **Rafael M.**, 45 | Construcción · Houston, TX | entiende órdenes básicas | móvil (iPhone), de noche en casa | Anuncio de Facebook/Meta | alto (probó Duolingo y dos apps; «ya lo intenté») |
| 3 | **Yesenia G.**, 24 | Cajera (tienda grande) · Los Ángeles, CA | intermedio (entiende, no se atreve a hablar) | móvil (iPhone) | Reel de Instagram | bajo, impulsiva |
| 4 | **Don Aurelio P.**, 58 | Jardinería · Dallas, TX | nada | móvil (Android grande), con ayuda de su nieta | Video en Facebook | alto con las tarjetas («no doy mi tarjeta por internet») |
| 5 | **Katherine «Katy» S.**, 29 | Mesera · Miami, FL | bajo-intermedio | móvil (iPhone) | TikTok | medio; mira cada dólar |
| 6 | **Jorge L.**, 38 | Camionero (CDL) · San Antonio, TX | entiende palabras sueltas | móvil (iPhone), en una parada de descanso | Anuncio de Meta | alto con los «gurús» de internet |
| 7 | **Lupita C.**, 41 | Limpieza de casas (independiente) · Phoenix, AZ | bajo-medio | móvil (iPhone) | Reel de Instagram | medio |
| 8 | **Wilmer T.**, 31 | Repartidor de comida · Queens, NY | bajo-medio | móvil (iPhone), en el metro | TikTok | alto con los testimonios («todos son falsos») |
| 9 | **Sandra V.**, 47 | Auxiliar de enfermería (CNA); contadora en su país · Chicago, IL | bajo-intermedio | portátil (1440 px), de noche tras el turno | Anuncio de Meta | medio; busca seriedad y credenciales |
| 10 | **Ricardo A.**, 52 | Dueño de un taller mecánico · San Antonio, TX | bajo | portátil (1440 px) | Anuncio de Meta | alto; compara con YouTube gratis |

## Recorrido sección por sección (página ANTES de los arreglos)

Solo se listan las secciones que cada persona llegó a leer; se detiene donde se va.

### 1. María Elena R. · 34 · Camarera de hotel (móvil)

- **Primeros 3 segundos:** «¿De qué es esto?» No ve qué venden ni cuánto cuesta; la foto es bonita pero triste.
- **Hero (primera pantalla):** Foto oscura de un metro, un hombre pensativo. "Primer trabajo… no tiene por qué ser el último": ¿es un empleo? Lee «Inglés para Ganar Más» en verde diminuto. No ve botón ni precio.
- **Dolor y costo:** Se reconoce en «Trabajas más que nadie». Pero «$867 al mes dejando en la mesa» le suena exagerado: ella no ganaría eso por saber inglés.
- **Demo:** Una frase larga en inglés y nada que entienda. No ve que hay traducción (está plegada). Se intimida y sigue de largo.
- **Se va en:** Demo.
- **No cree:** «$867 al mes», «1.200+ estudiantes».
- **Preguntas sin respuesta:** «¿Cuál es el truco del $1?»; «¿Me van a cobrar sin avisar?»; «¿Es seguro dar mi tarjeta? ¿Aceptan débito, prepago o Cash App?»; «¿Quién está detrás de esto?».
- **Probabilidad de tocar «Empezar por $1»: 10 %** (base 24; F1 -1, F2 -1, F3 -2, F4 -1, cara -3, pago -3, demo -1, resenas -2).

### 2. Rafael M. · 45 · Construcción (móvil)

- **Primeros 3 segundos:** Frase emotiva, pero no dice «inglés» hasta el subtítulo, que queda en el borde de la pantalla. Duda.
- **Hero (primera pantalla):** «Tu primer trabajo en EE. UU. no tiene por qué ser el último»: bonito, ¿pero qué venden? Baja buscando el qué; el $1 solo aparece en letra chica.
- **Dolor y costo:** Asiente. «$867 dejando en la mesa» le suena a gancho de vendedor; el descargo lo calma un poco.
- **Demo:** La hace completa (30 s) y le gusta: «esto no es una lista de palabras». Es el mejor punto de la página para él.
- **Cómo funciona:** Tres pasos con pantallas reales: bien. Echa de menos cuántas lecciones hay y quién lo hizo.
- **Reseñas:** Tarjetas de texto, sin fotos ni video: «todos dicen lo mismo». No cree en «1.200+».
- **Oferta:** «Valor total $1,046» tachado + «Edición Fundadores»: «marketing de gurú». Busca el truco del $1.
- **Se va en:** Preguntas frecuentes.
- **No cree:** «Valor total $1,046», «1.200+ estudiantes», «precio de lanzamiento».
- **Preguntas sin respuesta:** «¿Cuál es el truco del $1?»; «¿En qué se diferencia de lo que ya probé?»; «¿Quién está detrás de esto?»; «¿Por qué pagar si hay YouTube gratis?».
- **Probabilidad de tocar «Empezar por $1»: 13 %** (base 26; F1 -1, F2 -1, F3 -3, F4 -2, cara -2, resenas -3, relevancia -1).

### 3. Yesenia G. · 24 · Cajera (tienda grande) (móvil)

- **Primeros 3 segundos:** «Qué bonito». Ve el kicker «Inglés para Ganar Más» y entiende por el anuncio. Busca el botón y no está.
- **Hero (primera pantalla):** Se ve limpio y moderno. No encuentra el botón sin hacer scroll; hace scroll.
- **Dolor y costo:** Se identifica, lee rápido. Pasa de largo el número.
- **Demo:** La hace entera: «qué fácil, me encanta». Se emociona.
- **Cómo funciona:** Le gusta ver las pantallas reales. Se pregunta: «¿empieza desde cero? yo ya entiendo algo, ¿me sirve?»
- **Se va en:** Cómo funciona.
- **No cree:** nada en particular.
- **Preguntas sin respuesta:** «¿Me sirve si ya sé algo de inglés?»; «¿Hay certificado? ¿Qué temario tiene?».
- **Probabilidad de tocar «Empezar por $1»: 23 %** (base 32; F1 -2, F2 -1, F3 -1, F5 -1, temario -2, pago -1, cara -1).

### 4. Don Aurelio P. · 58 · Jardinería (móvil)

- **Primeros 3 segundos:** «¿Qué es esto?» Letras grandes, pero no hay botón ni nada que le diga qué hacer.
- **Hero (primera pantalla):** Letra grande, bien. Pero la foto es oscura y no sabe qué venden; no ve botón.
- **Dolor y costo:** Mucho texto para él. «$867» y «dejando en la mesa»: no entiende si se lo van a dar o se lo van a cobrar.
- **Se va en:** Dolor y costo.
- **No cree:** «$867 al mes».
- **Preguntas sin respuesta:** «¿Es seguro dar mi tarjeta? ¿Aceptan débito, prepago o Cash App?»; «¿Me van a cobrar sin avisar?»; «¿Soy muy mayor?»; «¿Quién está detrás de esto?».
- **Probabilidad de tocar «Empezar por $1»: 2 %** (base 16; F1 -2, F2 -2, F3 -2, F4 -1, F5 -1, pago -4, cara -2).

### 5. Katherine «Katy» S. · 29 · Mesera (móvil)

- **Primeros 3 segundos:** Le atrae «$1»; tarda en entender de qué es porque el titular es emocional.
- **Hero (primera pantalla):** Le gusta el «$1», pero está en letra chica bajo la foto. El titular no dice inglés.
- **Dolor y costo:** Se identifica con lo de trabajar y que te paguen menos.
- **Demo:** La prueba, le parece útil.
- **Cómo funciona:** Bien. 10 minutos al día cabe en su turno partido.
- **Reseñas:** Lee dos reseñas de gente como ella (mesera/cajera): le gustan, aunque «parecen perfectas».
- **Oferta:** $1 hoy, pero luego $30 al mes. No ve si acepta débito o Cash App, y ella no tiene tarjeta de crédito.
- **Se va en:** Oferta.
- **No cree:** «Valor total $1,046».
- **Preguntas sin respuesta:** «¿Es seguro dar mi tarjeta? ¿Aceptan débito, prepago o Cash App?»; «¿Me van a cobrar sin avisar?»; «¿Cuál es el truco del $1?».
- **Probabilidad de tocar «Empezar por $1»: 15 %** (base 28; F1 -2, F2 -1, F3 -2, F4 -1, F5 -1, pago -4, precio -2).

### 6. Jorge L. · 38 · Camionero (CDL) (móvil)

- **Primeros 3 segundos:** Titular emocional pero vago. No sabe si es para su trabajo.
- **Hero (primera pantalla):** No dice nada de camioneros ni de inspecciones. Foto de un metro: no es su vida.
- **Dolor y costo:** Algo de razón, pero genérico.
- **Demo:** La hace; buena, aunque pregunta «¿hay audio para escuchar sin mirar?»
- **Cómo funciona:** Pantallas reales: bien.
- **Reseñas:** Cocinera, repartidor, limpieza, construcción… ningún camionero. «No es para mí.»
- **Oferta:** «Edición Fundadores», «precio de lanzamiento», valor tachado: patrón de curso de gurú. Duda.
- **Se va en:** Oferta.
- **No cree:** «Valor total $1,046», «precio de lanzamiento», «4,9 · 1.200+».
- **Preguntas sin respuesta:** «¿Es para mi oficio?» (camionero, etc.); «¿Puedo estudiar solo escuchando?»; «¿Cuál es el truco del $1?»; «¿Quién está detrás de esto?».
- **Probabilidad de tocar «Empezar por $1»: 11 %** (base 26; F1 -1, F2 -2, F3 -2, F4 -3, relevancia -3, audio -2, cara -2).

### 7. Lupita C. · 41 · Limpieza de casas (independiente) (móvil)

- **Primeros 3 segundos:** Le gusta el estilo; no ve cuánto cuesta ni dónde tocar.
- **Hero (primera pantalla):** Bonito. Entiende por el reel que es de inglés. Busca dónde tocar.
- **Dolor y costo:** Se reconoce: quiere cobrar más a sus clientes y no sabe decírselo.
- **Demo:** La hace. «Me gusta que me explique en español».
- **Cómo funciona:** Bien.
- **Reseñas:** Se fija en Carmen (limpieza) y Pedro: «gente como yo».
- **Oferta:** Ve «Vender y Negociar» enterrado en la última fila: justo lo que quería. Duda: «¿es suscripción? ¿me cobran todos los meses?»
- **Se va en:** Preguntas frecuentes.
- **No cree:** «Valor total $1,046».
- **Preguntas sin respuesta:** «¿Cuál es el truco del $1?»; «¿Me van a cobrar sin avisar?»; El bonus que le interesa está escondido en la oferta.
- **Probabilidad de tocar «Empezar por $1»: 16 %** (base 30; F1 -2, F2 -1, F3 -3, F4 -1, F5 -1, bonus -2, cara -2, pago -2).

### 8. Wilmer T. · 31 · Repartidor de comida (móvil)

- **Primeros 3 segundos:** Ve una foto triste y una frase larga; ningún botón. Siguiente video.
- **Hero (primera pantalla):** Foto y titular. No hay botón en la pantalla: no sabe qué hacer. Tiene 3 segundos.
- **Dolor y costo:** Párrafo largo, sin botón. Le gusta el número grande, pero no lo conecta con nada que pueda hacer ya.
- **Se va en:** Dolor y costo.
- **No cree:** «1.200+ estudiantes».
- **Preguntas sin respuesta:** «¿Cuál es el truco del $1?»; «¿Quién está detrás de esto?».
- **Probabilidad de tocar «Empezar por $1»: 12 %** (base 26; F1 -3, F2 -2, F3 -1, F4 -1, F5 -2, resenas -3, cara -2).

### 9. Sandra V. · 47 · Auxiliar de enfermería (CNA); contadora en su país (portátil)

- **Primeros 3 segundos:** Se ve profesional, pero no queda claro el producto hasta leer el subtítulo.
- **Hero (primera pantalla):** Hero grande, botón visible. Titular emocional; ella busca qué curso es, quién lo da y de qué nivel.
- **Dolor y costo:** Correcto; lo ve como publicidad.
- **Demo:** Útil; confirma que hay algo real.
- **Cómo funciona:** Quiere el temario: «¿qué hay en los 7 módulos?» No está.
- **Reseñas:** Le gustan las reseñas; no hay forma de verificarlas.
- **Oferta:** No dice quién está detrás ni da un certificado. Sale a Google a buscar «KELO Academy opiniones».
- **Se va en:** Oferta.
- **No cree:** «Valor total $1,046», «1.200+ estudiantes».
- **Preguntas sin respuesta:** «¿Quién está detrás de esto?»; «¿Hay certificado? ¿Qué temario tiene?»; «¿Cuál es el truco del $1?»; «¿Me sirve si ya sé algo de inglés?».
- **Probabilidad de tocar «Empezar por $1»: 14 %** (base 30; F2 -2, F3 -3, F4 -2, cara -4, temario -3, resenas -1, pago -1).

### 10. Ricardo A. · 52 · Dueño de un taller mecánico (portátil)

- **Primeros 3 segundos:** Claro en escritorio, emocional.
- **Hero (primera pantalla):** Hero claro en escritorio. Titular emocional; entiende por el anuncio que es de inglés.
- **Dolor y costo:** «$867 al mes»: lo considera un truco de ventas.
- **Demo:** Le interesa; la hace.
- **Cómo funciona:** Bien.
- **Reseñas:** Bien pero «cualquiera escribe eso».
- **Oferta:** $1 tachado y «valor $1,046»: «¿dónde está el truco?»
- **Se va en:** Oferta.
- **No cree:** «$867 al mes», «Valor total $1,046», «precio de lanzamiento».
- **Preguntas sin respuesta:** «¿Cuál es el truco del $1?»; «¿Por qué pagar si hay YouTube gratis?»; «¿Quién está detrás de esto?».
- **Probabilidad de tocar «Empezar por $1»: 12 %** (base 26; F2 -1, F3 -3, F4 -3, cara -3, relevancia -1, comparacion -3).

## Después de los arreglos (mismas personas)

| Persona | Primeros 3 segundos ahora | Se va en | Probabilidad |
|---|---|---|---|
| María Elena R. | «Curso de inglés, 10 minutos al día, $1, en español.» Lo entiende en un vistazo; el botón está ahí. | Demo | 14 % |
| Rafael M. | «Aprende el inglés de tu trabajo en 10 minutos al día»: claro. Ve el botón y «$1, cancela cuando quieras». | Reseñas | 18 % |
| Yesenia G. | Titular claro, botón verde grande en la primera pantalla. Toca la demo o el botón. | Oferta | 28 % |
| Don Aurelio P. | Entiende que es un curso de inglés y que cuesta $1. Aún así, la tarjeta le frena. | Oferta | 8 % |
| Katherine «Katy» S. | «Inglés para trabajar, $1». Botón visible. Lo toca si el pago la deja usar débito. | Oferta | 21 % |
| Jorge L. | «El inglés de tu trabajo» le habla. Sigue sin ver nada de camioneros. | Oferta | 17 % |
| Lupita C. | Claro y directo; el botón y el precio están a la vista. | Preguntas frecuentes | 23 % |
| Wilmer T. | Titular, botón verde y «$1» en la misma pantalla. Le da una oportunidad. | Reseñas | 19 % |
| Sandra V. | «Aprende el inglés de tu trabajo»: queda claro. | Oferta | 19 % |
| Ricardo A. | Claro y directo. | Oferta | 17 % |

## Auditoría CRO (medida)

| Medida | Antes | Después |
|---|---|---|
| Titular, 390×664 (navegador integrado de TikTok/IG) | empieza a 396 px | empieza a 185 px |
| Botón «Empezar por $1» completamente visible, 390×664 | **No** (703–759 px) | **Sí** (408–464 px) |
| Botón visible, 390×844 | cortado (811–867 px) | **Sí** (456–512 px) |
| Valoración y precio (letra pequeña) visibles sin scroll, 390×664 | No | Sí (valoración hasta 607 px) |
| El titular dice que es un curso de inglés | No (solo el subtítulo y una etiqueta pequeña) | Sí («Aprende el inglés de tu trabajo…») |
| Peso transferido al cargar / tras recorrer toda la página | 82 KB / 132 KB | 82 KB / 132 KB |
| LCP (4G lenta, CPU 4× más lenta) · CLS | 1584 ms · 0 | 1628 ms · 0 |
| Peticiones al cargar · terceros | 14 · 0 | 14 · 0 |
| Zonas táctiles menores de 44 px | 5 (chips de audio, «Ver traducción», palabras) | 2 (solo palabras sueltas dentro de la frase de la demo) |
| Contraste de la letra pequeña (garantía, cancelación) | 3,9:1 (no pasa AA) | 6,1:1 (pasa AA); 14 px en vez de 13 px |
| Toques desde el botón hasta la hoja de pago | 1 toque abre la hoja (0,14 s); 2.º toque «Continuar» | igual |
| Qué pasa hoy en el 2.º toque | «El pago todavía no está activo.» (callejón sin salida) | igual (depende de `CHECKOUT_URL`) |
| Altura de la página · secciones | 9366 px · 8 | 9257 px · 8 |

La carga ya era buena (sin terceros, ~80 KB) y no cambia. Lo que fallaba era lo que se ve en el primer pantallazo.

![Primera pantalla antes](simulacion/movil-primera-pantalla-antes.jpg) ![Primera pantalla después](simulacion/movil-primera-pantalla-despues.jpg)

## Resultados agregados

| Persona | Antes | Después |
|---|---|---|
| María Elena R. (móvil) | 10 % | 14 % |
| Rafael M. (móvil) | 13 % | 18 % |
| Yesenia G. (móvil) | 23 % | 28 % |
| Don Aurelio P. (móvil) | 2 % | 8 % |
| Katherine «Katy» S. (móvil) | 15 % | 21 % |
| Jorge L. (móvil) | 11 % | 17 % |
| Lupita C. (móvil) | 16 % | 23 % |
| Wilmer T. (móvil) | 12 % | 19 % |
| Sandra V. (portátil) | 14 % | 19 % |
| Ricardo A. (portátil) | 12 % | 17 % |
| **Media (10)** | **12.8 %** | **18.4 %** |

**Efecto de cada arreglo** (puntos porcentuales sobre la media):

| Arreglo | Puntos |
|---|---|
| F1 · Primera pantalla: botón, precio y valoración visibles sin scroll | +1.2 |
| F2 · El titular dice «inglés» | +1.4 |
| F3 · FAQ responde «¿cuál es el truco del $1?», cobro y nivel | +1.4 |
| F4 · Cifras creíbles: ejemplo hipotético y «valor de referencia» | +1.1 |
| F5 · Botón real en la sección de dolor, zonas táctiles de 44 px, letra pequeña legible | +0.5 |

Pagos: con el pago activo y, **solo como supuesto ilustrativo**, un 40 % de quienes tocan el botón completando el pago, la tasa sería ≈ 5.1 % → 7.4 % de visitantes que ven la página. El 40 % no está medido; es un marcador de posición.

### Dónde abandonan

| Sección | Se van antes | Se van después |
|---|---|---|
| Dolor y costo | 2 | 0 |
| Demo | 1 | 1 |
| Cómo funciona | 1 | 0 |
| Reseñas | 0 | 2 |
| Oferta | 4 | 6 |
| Preguntas frecuentes | 2 | 1 |

Antes se perdían a mitad de página (sin botón ni explicación al alcance). Ahora quien se va lo hace sobre todo **en la oferta**, con el precio delante: ahí pesa lo que la página no puede responder sola (quién está detrás, cómo se paga).

### Principales objeciones sin respuesta

| Objeción | Antes (de 10) | Después (de 10) |
|---|---|---|
| «¿Cuál es el truco del $1?» | 8 | 0 |
| «¿Quién está detrás de esto?» | 7 | 7 |
| «¿Me van a cobrar sin avisar?» | 4 | 0 |
| «¿Es seguro dar mi tarjeta? ¿Aceptan débito, prepago o Cash App?» | 3 | 3 |
| «¿Hay certificado? ¿Qué temario tiene?» | 2 | 2 |
| «¿Por qué pagar si hay YouTube gratis?» | 2 | 2 |
| «¿Me sirve si ya sé algo de inglés?» | 2 | 0 |
| «¿Puedo estudiar solo escuchando?» | 1 | 1 |
| El bonus que le interesa está escondido en la oferta | 1 | 1 |
| «¿Soy muy mayor?» | 1 | 0 |
| «¿Es para mi oficio?» (camionero, etc.) | 1 | 1 |
| «¿En qué se diferencia de lo que ya probé?» | 1 | 0 |

### Afirmaciones que no se creen

| Afirmación | Antes | Después |
|---|---|---|
| «Valor total $1,046» | 6 | 0 |
| «1.200+ estudiantes» | 4 | 4 |
| «$867 al mes» | 3 | 0 |
| «precio de lanzamiento» | 3 | 3 |
| «4,9 · 1.200+» | 1 | 1 |
| reseñas sin foto ni video | 0 | 1 |

## Qué se cambió (los 5 problemas mayores)

| # | Problema | Arreglo |
|---|---|---|
| F1 | En el navegador integrado de TikTok/IG (≈664 px de alto) la primera pantalla era una foto y un titular: **sin botón, sin precio, sin valoración**. | La foto pasa de ~500 px a 150–230 px; titular, subtítulo, botón, precio, garantía y valoración caben en una pantalla (botón a 408–464 px). |
| F2 | El titular emocional no decía que es un curso de **inglés** (solo una etiqueta pequeña). | Etiqueta «Curso de inglés para trabajar en EE. UU.» y titular A «Aprende el inglés de tu trabajo en 10 minutos al día.». El titular emocional queda como variante B del test A/B. |
| F3 | Nadie respondía al «¿cuál es el truco del $1?», ni al cobro sorpresa, ni al «¿y si ya sé algo?». | FAQ de 6 preguntas (sin crecer): la primera es «¿Cuál es el truco del $1?»; «no tengo tiempo» y «ya lo intenté» se fusionan; la de la edad añade «si ya entiendes algo, las primeras lecciones se pasan rápido»; la oferta dice «funciona en el navegador de tu teléfono, no tienes que instalar nada». |
| F4 | «$867 al mes dejando en la mesa» y «Valor total $1,046» sonaban a gancho de vendedor. | La cifra se presenta como ejemplo para hacer cuentas («Si un trabajo que pide inglés te pagara $5 más por hora, serían…») y el valor pasa a «Valor de referencia». |
| F5 | El «Empezar cuesta $1.» de la sección de dolor parecía un botón y no lo era; chips de 40 px; letra pequeña con contraste 3,9:1. | Botón real «Empezar por $1» al final de la sección; chips y enlaces a 44 px; contraste 6,1:1 y 14 px. |

Se mantienen: 8 secciones, paleta casi negra con un solo acento, solo fundidos, el comportamiento de `CHECKOUT_URL` y `reviews.showExamples`, y ninguna promesa de fluidez ni de aumento.

## Qué falta (necesita datos del dueño; no se inventó)

1. **Activar el pago** (`CHECKOUT_URL`). Sin esto la conversión real es 0 %. Con el pago, confirmar que acepta **débito y prepago** (varias personas no tienen crédito) y que puede reembolsar el $1 de la garantía.
2. **Quién está detrás**: nombre, foto o video corto del fundador, datos de la empresa y un **correo de soporte con dominio propio** (hoy el pie usa una cuenta de Gmail y 7 de 10 personas preguntan «¿quién es esto?»).
3. **Reseñas reales con foto o video** y de oficios variados (también camioneros, repartidores…). Ver `KELO-LANDING-SOCIAL-PROOF.md`. Hasta entonces las tarjetas llevan «Ejemplo».
4. **Temario y certificado**: la lista de lecciones de los 7 módulos y, si existe, qué certificado se da.
5. **Páginas por oficio** con el mismo motor (cocina, limpieza, reparto, camión): cambian titular, imagen y reseñas con otro `product.json`.
6. **Aviso del primer cobro** por correo antes del día 7 (hoy la hoja de pago muestra la fecha, pero no hay aviso): quita el miedo al «cobro sorpresa». Solo prometerlo en la página cuando exista.

## Cómo repetirlo

```
python3 scripts/landing-walk.py  https://kelffren.github.io/KeloSoftware /tmp/walk
python3 scripts/landing-audit.py https://kelffren.github.io/KeloSoftware /tmp/audit
```
Para nuevas personas o cambios: editar `docs/simulacion/personas.json` (la suma `base + F1..F5 + persistentes` debe coincidir con `p_before`/`p_after`; el test lo comprueba).
