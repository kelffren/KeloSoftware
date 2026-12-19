// «Inglés para Ganar Más» — CAPA CINEMATOGRÁFICA (orden del fundador 2026-12-10: «ahora intenta
// crearme una experiencia cinematográfica»). Los 30 días son una TEMPORADA: tú eres el protagonista que
// llega a Nueva York y va ganando terreno; cada día es un EPISODIO con apertura en frío, personajes que
// vuelven (Mrs. Johnson, tu jefe Mr. Carter, tu landlord Mr. Brooks, tu compañera Ana), decisiones de la
// historia con consecuencia visible y cierre con anticipación del siguiente episodio. Kelffren es tu
// mentor: congela el momento para desarmar la frase contigo y reacciona a lo que haces (assets reales del
// repo: site/assets/kelffren-alfa/expresiones-lite/). La capa NO cambia el orden pedagógico ni el examen:
// se siente una serie porque la historia avanza y los personajes recuerdan, no por decoración.
// Prueba: tests/ganar-mas-explica.test.mjs (arco completo) + tests/ganar-mas-premium-browser.py.

/** Assets reales de Kelffren (expresiones lite con alfa, ~40 KB): reacciona sin cargar la app. */
export const KELFFREN = Object.freeze({
  saludo: '../assets/kelffren-alfa/expresiones-lite/kelffren-saludo.webp',
  escucha: '../assets/kelffren-alfa/expresiones-lite/kelffren-escucha.webp',
  explica: '../assets/kelffren-alfa/expresiones-lite/kelffren-explica.webp',
  senala: '../assets/kelffren-alfa/expresiones-lite/kelffren-senala.webp',
  piensa: '../assets/kelffren-alfa/expresiones-lite/kelffren-piensa.webp',
  anima: '../assets/kelffren-alfa/expresiones-lite/kelffren-anima.webp',
  concentrado: '../assets/kelffren-alfa/expresiones-lite/kelffren-concentrado.webp',
  apura: '../assets/kelffren-alfa/expresiones-lite/kelffren-apura.webp',
  determinado: '../assets/kelffren-alfa/expresiones-lite/kelffren-determinado.webp',
  celebra: '../assets/kelffren-alfa/expresiones-lite/kelffren-celebra.webp',
  orgulloso: '../assets/kelffren-alfa/expresiones-lite/kelffren-orgulloso.webp',
  triste: '../assets/kelffren-alfa/expresiones-lite/kelffren-triste.webp',
});

/** Microhook de Kelffren por paso: la película nunca se detiene, pero tampoco te examina sin explicar. */
export const STEP_SCENE = Object.freeze({
  escena: { face: 'saludo', line: 'Soy Kelffren. Esta es tu historia: yo te acompaño y te explico todo antes de pedirte nada.' },
  frases: { face: 'escucha', line: 'Escucha la escena completa. Todavía no te pregunto nada.' },
  piezas: { face: 'explica', line: 'Congelo el momento. Desarmamos la frase pieza por pieza, tú y yo.' },
  plantilla: { face: 'senala', line: 'Esta plantilla es tu llave: con ella armas frases que nunca has dicho.' },
  comprueba: { face: 'piensa', line: 'Sin reloj y sin castigo. Solo quiero ver que lo reconoces.' },
  habla: { face: 'anima', line: 'Ahora tu voz. La escena es tuya: dilo en voz alta.' },
  practica: { face: 'concentrado', line: 'Practica con mi ayuda. Todavía estás a tiempo de mirar las piezas.' },
  decide: { face: 'apura', line: 'La escena sigue y no espera. Decide como en la vida real.' },
  examen: { face: 'determinado', line: 'Sin apuntes, como en la calle. Todo esto ya te lo expliqué.' },
  listo: { face: 'celebra', line: 'Episodio ganado. Mira lo que viene mañana…' },
});

/** Actos de la temporada: hitos 7/14/21/30 = finales de acto. */
export const ACTS = Object.freeze([
  { from: 1, to: 7, name: 'Acto 1 · Llegar', finale: 'Final del Acto 1: tu primera conversación completa.' },
  { from: 8, to: 14, name: 'Acto 2 · El trabajo', finale: 'Final del Acto 2: hablas con tu jefe sin miedo.' },
  { from: 15, to: 21, name: 'Acto 3 · Tu vida', finale: 'Final del Acto 3: cuentas tu historia completa.' },
  { from: 22, to: 30, name: 'Acto 4 · Ganar más', finale: 'Final de temporada: tu conversación de 10 minutos.' },
]);
export const actOf = (n) => ACTS.find(a => n >= a.from && n <= a.to);

/** Episodio: [título de cartel, tema visual, personaje, apertura en frío, anticipación, consecuencia
 *  si decides bien, consecuencia si decides mal]. La historia es continua: quien aparece, vuelve. */
const E = (title, theme, who, open, cliff, ok, fail) => ({ title, theme, who, open, cliff, ok, fail });
export const EPISODES = Object.freeze({
  1: E('El cliente que entra', 'tienda', 'Mrs. Johnson, tu primera clienta',
    'Nueva York, tu primer día en la tienda. La puerta se abre, entra Mrs. Johnson… y solo habla inglés. Todos te miran.',
    'Mañana: tu jefe Mr. Carter te presenta al equipo y tienes 10 segundos para decir quién eres.',
    'Mrs. Johnson sonríe: por fin alguien la atiende sin miedo. Se queda en la tienda.',
    'Mrs. Johnson duda, mira la puerta… y la escena se enfría. Kelffren rebobina contigo.'),
  2: E('Diez segundos', 'tienda', 'Mr. Carter, tu jefe, y el equipo',
    'Mr. Carter te pone frente a todos: «Preséntate». Diez segundos. Tu nombre, tu país, tu oficio.',
    'Mañana: Mrs. Johnson vuelve… y pregunta el precio. Los números entran en escena.',
    'El equipo asiente. Ya no eres «el nuevo callado»: tienes nombre.',
    'El silencio se hace largo. Kelffren congela la escena y practican otra vez.'),
  3: E('El precio', 'caja', 'Mrs. Johnson, en la caja',
    'Mrs. Johnson pone el regalo en el mostrador y pregunta cuánto es. La caja espera. Tú también.',
    'Mañana: hora de almuerzo, fila larga en el deli y el cajero habla rapidísimo.',
    'Cobras sin dudar. Mrs. Johnson paga y te da las gracias por tu nombre.',
    'El número se te escapa y la fila se impacienta. A repasar la escena.'),
  4: E('Sin señalar con el dedo', 'deli', 'El cajero del deli',
    'Mediodía en el deli de la esquina. Fila larga, hambre real y un cajero que no espera a nadie.',
    'Mañana: te pierdes camino a un trabajo nuevo… y el teléfono muere.',
    'Pides tu comida completa, como la quieres. Independence tastes good.',
    'Señalas con el dedo y te dan lo que no era. Kelffren rebobina el almuerzo.'),
  5: E('Perdido en la Quinta', 'calle', 'Una señora en la calle',
    'Sin teléfono, sin mapa, con prisa. La Quinta Avenida no perdona al que no pregunta.',
    'Mañana: Mr. Carter cambia tu turno… y lo dice en inglés, rápido.',
    'Llegas a tiempo. La ciudad empieza a ser tuya.',
    'Das vueltas en la misma cuadra. La escena se repite hasta que preguntas.'),
  6: E('El turno cambia', 'oficina', 'Mr. Carter, tu jefe',
    'Mr. Carter entra con la lista nueva: tu horario cambió. Si no entiendes, pierdes el turno.',
    'Mañana: final del Acto 1. Mrs. Johnson entra otra vez… y esta vez conversas completo.',
    'Confirmas tu hora como un profesional. Mr. Carter lo nota.',
    'Asientes sin entender y el turno se te escapa. A escuchar la escena otra vez.'),
  7: E('Conversación completa', 'tienda', 'Mrs. Johnson, otra vez',
    'Final del Acto 1. La puerta se abre: es Mrs. Johnson. Una semana después, ya no te congelas.',
    'Acto 2, mañana: sales a buscar un trabajo mejor. Hay un letrero en una puerta…',
    'Saludas, ayudas, cobras y te despides. Mrs. Johnson dice que volverá.',
    'La conversación se corta a la mitad. Kelffren te devuelve al inicio de la escena.'),
  8: E('¿Están contratando?', 'calle', 'La dueña de la tienda de enfrente',
    'La tienda de enfrente paga mejor. Entras, respiras… y preguntas si están contratando.',
    'Mañana: te llaman. La entrevista corta es siempre las mismas 5 preguntas.',
    'Dejas tu número y la dueña lo guarda. Algo se mueve.',
    'Sales sin preguntar y el letrero sigue ahí. La escena espera tu frase.'),
  9: E('La entrevista', 'oficina', 'Ms. Lee, la entrevistadora',
    'Ms. Lee abre tu solicitud: «Hábleme de usted». Es la pregunta que decide todo.',
    'Mañana: primer día en el trabajo nuevo. Nadie conoce tu nombre… todavía.',
    'Ms. Lee sonríe y anota algo bueno. La llamada llega esa tarde.',
    'Te quedas en blanco y la entrevista se enfría. A practicar tu historia.'),
  10: E('El nuevo', 'tienda', 'Ana, tu compañera',
    'Primer día, equipo nuevo. Ana te mira: es tu momento de caer bien desde el minuto uno.',
    'Mañana: Mr. Carter da tres instrucciones seguidas y rápido. A ver si las cazas.',
    'Ana ya sabe tu nombre y te enseña el almacén. Ya eres del equipo.',
    'Pasas el día invisible. Kelffren rebobina tu entrada.'),
  11: E('Tres instrucciones', 'almacen', 'Mr. Carter, con prisa',
    'Mr. Carter suelta tres tareas en diez segundos y se va. ¿Entendiste… o dijiste yes a todo?',
    'Mañana: algo no sale y necesitas ayuda. Pedirla bien lo cambia todo.',
    'Haces lo correcto, en orden. Mr. Carter aprende que puede confiar en ti.',
    'Dices yes sin entender y el error cuesta. La escena se repite.'),
  12: E('Pedir ayuda', 'almacen', 'Ana, tu compañera',
    'La máquina nueva no responde y la fila crece. Ana está a dos pasos. Tu orgullo, a uno.',
    'Mañana: llega tu cheque… y viene corto. Hablar de dinero da miedo.',
    'Ana te lo muestra una vez y queda. Pedir ayuda te hizo más rápido.',
    'Te quedas callado y el problema crece. Kelffren congela tu orgullo.'),
  13: E('El cheque corto', 'oficina', 'Mr. Carter, en su oficina',
    'Tu pago llegó corto. Cuarenta horas trabajadas y el papel dice otra cosa. Es tu dinero.',
    'Mañana: final del Acto 2. Todo lo del trabajo, en una sola conversación con Mr. Carter.',
    'Revisan juntos y el error se corrige. Firme y respetuoso: así se gana.',
    'Te vas sin decir nada y regalas tu dinero. La escena no acepta ese final.'),
  14: E('Sin miedo al jefe', 'oficina', 'Mr. Carter, cara a cara',
    'Final del Acto 2. Entras a la oficina de Mr. Carter sin traductor y sin miedo.',
    'Acto 3, mañana: se daña el agua en tu apartamento y hay que llamar al landlord.',
    'Mr. Carter te escucha como a un empleado que crece. Porque lo eres.',
    'La conversación se traba y sales igual que entraste. A repasar las piezas.'),
  15: E('El landlord', 'apartamento', 'Mr. Brooks, tu landlord',
    'Sin agua en el apartamento. Mr. Brooks solo habla inglés y la renta vence el viernes.',
    'Mañana: compras ropa para el trabajo nuevo… y nada te queda bien.',
    'Mr. Brooks manda al plomero esta semana. Tu casa, tus reglas.',
    'Cuelgas sin resolver y sigues sin agua. Kelffren marca el número otra vez.'),
  16: E('La talla correcta', 'tienda', 'La vendedora de la tienda',
    'Necesitas verte profesional mañana. La camisa te queda grande y el espejo no miente.',
    'Mañana: amaneces enfermo. La clínica no espera a que aprendas inglés.',
    'Sales con la talla correcta y la cabeza alta.',
    'Te llevas lo que no te queda. La escena vuelve al probador.'),
  17: E('La clínica', 'clinica', 'La enfermera de la clínica',
    'Fiebre, dolor de cabeza y una sala llena. Explicar qué te pasa rápido lo cambia todo.',
    'Mañana: suena el teléfono del trabajo y no ves la cara de quien llama.',
    'Te atienden rápido porque supiste decir qué te pasaba.',
    'No logras explicarte y la espera se hace eterna. A repasar tus frases.'),
  18: E('La llamada', 'telefono', 'Una voz al teléfono',
    'El teléfono suena, contestas… y la voz del otro lado habla como una metralleta.',
    'Mañana: te traen algo que no pediste. Quejarte bien consigue soluciones.',
    'Controlas la llamada: despacio, claro y con mensaje tomado.',
    'Cuelgas sin entender nada. El teléfono vuelve a sonar.'),
  19: E('Esto no es lo que pedí', 'deli', 'El cajero del deli, otra vez',
    'Abres la bolsa: eso no es lo que pediste. Tu dinero está en juego y la fila mira.',
    'Mañana: Ana te pregunta por tu día de ayer. Toca contar el pasado.',
    'Te devuelven tu dinero con una disculpa. Quejarte bien funciona.',
    'Te vas con lo que no pediste. Kelffren rebobina la queja.'),
  20: E('Ayer', 'calle', 'Ana, camino a casa',
    'Ana pregunta cómo fue tu día ayer. Contar el pasado es la mitad de toda conversación.',
    'Mañana: final del Acto 3. Alguien importante te pregunta quién eres.',
    'Cuentas tu día completo y Ana se ríe en la parte buena.',
    'El ayer se te escapa y la historia se corta. A repasar el pasado.'),
  21: E('Tu historia', 'tienda', 'Mrs. Johnson, que ya es clienta fiel',
    'Final del Acto 3. Mrs. Johnson pregunta de dónde eres… y por primera vez cuentas tu historia entera.',
    'Acto 4, mañana: un cliente no sabe qué elegir. Recomendar bien es vender sin presionar.',
    'Tu historia, en inglés, de principio a fin. Mrs. Johnson aplaude bajito.',
    'La historia se queda a medias. Kelffren te ayuda a ordenarla.'),
  22: E('Este es mejor', 'tienda', 'Un cliente indeciso',
    'El cliente mira dos productos y no decide. Tu recomendación puede cerrar la venta.',
    'Mañana: alguien quiere pagarte menos de lo que vale tu trabajo. A negociar.',
    'El cliente elige, paga y se va contento. Vendiste sin presionar.',
    'El cliente se va sin comprar. La escena vuelve al mostrador.'),
  23: E('El trato', 'tienda', 'Un comprador que regatea',
    'Te ofrecen 30 y tu mínimo es 40. Cada dólar que defiendes sale de tus frases.',
    'Mañana: la conversación que más dinero vale. Pedir tu aumento.',
    'Cierran en tu precio. Tenemos un trato.',
    'Aceptas menos y el trato te deja frío. A negociar otra vez.'),
  24: E('El aumento', 'oficina', 'Mr. Carter, en su oficina',
    'Un año trabajando, siempre a tiempo. Entras a la oficina de Mr. Carter a hablar de tu pago.',
    'Mañana: un cliente molesto grita en la tienda. Todos te miran a ti.',
    'Mr. Carter escucha tus datos y agenda la revisión. Así se gana más.',
    'Sales sin pedir nada y el año pasa igual. La escena espera tu frase.'),
  25: E('El cliente molesto', 'tienda', 'Un cliente que grita',
    'El cliente grita, la tienda se calla y Ana te mira. Tu primera frase decide todo.',
    'Mañana: el equipo decide algo caro y tu opinión cuenta. A darla con razones.',
    'El cliente baja la voz, se resuelve y hasta da las gracias.',
    'La discusión escala y Mr. Carter tiene que intervenir. A rebobinar.'),
  26: E('Mi opinión', 'oficina', 'Ana y el equipo',
    'El equipo propone algo caro. No estás de acuerdo… y esta vez tu opinión se escucha.',
    'Mañana: te preguntan por tus planes. Quien tiene planes consigue oportunidades.',
    'Tu razón convence al equipo. Ya decides, no solo obedeces.',
    'Dices yes a todo y el gasto sale mal. Kelffren congela la reunión.'),
  27: E('Mis planes', 'calle', 'Ana, en el subway',
    'Ana pregunta qué sigue para ti. Tus planes, dichos en inglés, suenan a futuro real.',
    'Mañana: la llamada importante. Los primeros diez segundos lo deciden todo.',
    'Ana dice que te va a recomendar. Los planes abren puertas.',
    'Sin planes que contar, la conversación muere. A armar tu futuro.'),
  28: E('La llamada importante', 'telefono', 'La voz que esperabas',
    'Suena el teléfono: es la llamada que esperabas. Quién eres, por qué llamas, qué necesitas.',
    'Mañana: repaso contra el reloj. Pasado mañana es tu conversación de 10 minutos.',
    'La llamada sale perfecta y queda la cita del viernes.',
    'La llamada se enfría en diez segundos. El teléfono vuelve a sonar.'),
  29: E('Contra el reloj', 'tienda', 'Kelffren, tu mentor',
    'Kelffren pone el cronómetro: tus frases de oro, rápidas y sin pensar. Mañana es el gran día.',
    'Mañana: final de temporada. Mrs. Johnson entra… y conversas 10 minutos sin ayuda.',
    'Salen solas, una tras otra. Estás listo para el final.',
    'El reloj gana esta vez. Kelffren lo pone otra vez, sin castigo.'),
  30: E('Diez minutos', 'tienda', 'Mrs. Johnson, Mr. Carter y Ana',
    'Final de temporada. La puerta se abre y entra Mrs. Johnson. Treinta días después, la tienda es tuya.',
    'Temporada 2: seguir aprendiendo, con el repaso y las lecciones de profundización. Mr. Brooks ya te saluda por tu nombre. Tu inglés ya no se detiene.',
    'Diez minutos de conversación real, sin ayuda. Mr. Carter lo vio todo.',
    'La conversación se corta antes del final. Kelffren rebobina tu gran escena.'),
});

/** Escenas visuales por lugar: luz y ambiente de Nueva York con gradientes (sin fotos pesadas). */
export const THEMES = Object.freeze({
  tienda: { sky: 'linear-gradient(180deg,#2b2118 0%,#4a3220 45%,#1c1410 100%)', glow: 'radial-gradient(60% 45% at 78% 18%,rgba(255,196,110,.5),transparent 70%)', slug: 'INT. LA TIENDA — MAÑANA' },
  caja: { sky: 'linear-gradient(180deg,#241a12 0%,#3d2c1c 50%,#171008 100%)', glow: 'radial-gradient(55% 40% at 22% 15%,rgba(255,214,140,.45),transparent 70%)', slug: 'INT. LA CAJA — MEDIODÍA' },
  deli: { sky: 'linear-gradient(180deg,#1d2426 0%,#33504f 48%,#10181a 100%)', glow: 'radial-gradient(60% 42% at 80% 12%,rgba(170,230,210,.4),transparent 70%)', slug: 'INT. EL DELI — HORA DE ALMUERZO' },
  calle: { sky: 'linear-gradient(180deg,#1b2340 0%,#3a4a7a 46%,#141a2e 100%)', glow: 'radial-gradient(55% 40% at 82% 10%,rgba(255,190,120,.55),transparent 70%)', slug: 'EXT. NUEVA YORK — HORA DORADA' },
  oficina: { sky: 'linear-gradient(180deg,#20242c 0%,#39424f 50%,#14181f 100%)', glow: 'radial-gradient(58% 42% at 18% 12%,rgba(190,215,255,.42),transparent 70%)', slug: 'INT. LA OFICINA — DÍA' },
  almacen: { sky: 'linear-gradient(180deg,#23201a 0%,#453d2c 50%,#161310 100%)', glow: 'radial-gradient(52% 38% at 76% 14%,rgba(255,225,160,.4),transparent 70%)', slug: 'INT. EL ALMACÉN — DÍA' },
  apartamento: { sky: 'linear-gradient(180deg,#2a1e2e 0%,#4c3350 48%,#1a121e 100%)', glow: 'radial-gradient(56% 42% at 20% 16%,rgba(255,190,170,.42),transparent 70%)', slug: 'INT. TU APARTAMENTO — TARDE' },
  clinica: { sky: 'linear-gradient(180deg,#1c2a30 0%,#33525e 50%,#111c20 100%)', glow: 'radial-gradient(58% 42% at 80% 12%,rgba(190,240,255,.45),transparent 70%)', slug: 'INT. LA CLÍNICA — MAÑANA' },
  telefono: { sky: 'linear-gradient(180deg,#191d33 0%,#2e3560 50%,#10121f 100%)', glow: 'radial-gradient(54% 40% at 24% 14%,rgba(170,190,255,.45),transparent 70%)', slug: 'INT. EL TELÉFONO — LA LLAMADA' },
});

/** Guion de la escena que SE REPRODUCE (capa envolvente 2026-12-10): quién dice cada frase del día
 *  (T = tú, el protagonista · O = el otro personaje) y la acotación de cámara antes de cada línea.
 *  La escena se escucha completa ANTES de explicar y preguntar: nadie decide sobre material no explicado.
 *  Las acotaciones van en español para que el alumno desde cero nunca se pierda en la historia. */
const SC = (who, beats) => ({ who, beats });
export const SCRIPT = Object.freeze({
  1: SC('TTTOT', ['La puerta suena. Mrs. Johnson entra y te mira: es tu momento.', 'Ella espera. Tú preguntas qué busca.', 'Su presupuesto decide qué le muestras.', 'Ella responde: busca un regalo.', 'Sonríes y la guías. La tienda es tuya.']),
  2: SC('TTTTT', ['Mr. Carter te señala. Todo el equipo te mira.', 'Dices de dónde vienes, sin bajar la cabeza.', 'Nueva York ya es tu casa y se nota.', 'Tu oficio, claro y corto.', 'Cierras con educación. Ya tienes nombre.']),
  3: SC('OTTOO', ['Mrs. Johnson pregunta el precio en la caja.', 'Respondes el número sin dudar.', 'El total, firme, como un profesional.', 'Ella pide dos. La caja suena.', 'Pregunta por uno más pequeño. Tú ya entiendes.']),
  4: SC('TTTOT', ['Tu turno en la fila. El cajero te mira.', 'Pides tu sándwich con cortesía.', 'Sin hielo, como te gusta.', 'El cajero pregunta: ¿aquí o para llevar?', 'Cierras el pedido y das las gracias.']),
  5: SC('TTOOT', ['Paras a una señora en la calle, con respeto.', 'Preguntas cómo llegar a la Quinta Avenida.', 'Ella te da la dirección: recto y a la izquierda.', 'Dos cuadras. Ya casi llegas.', 'Confirmas si está lejos. La ciudad se abre.']),
  6: SC('TTTTT', ['Mr. Carter cambió tu turno. Preguntas tu hora.', 'Confirmas tu entrada en voz alta.', 'Y tu salida, sin confundirte.', 'Pides trabajar el sábado: más horas, más dinero.', 'Te despides como quien pertenece al equipo.']),
  7: SC('TTTTT', ['Mrs. Johnson entra otra vez. Hoy saludas con tu nombre.', 'Ofreces ayuda sin congelarte.', 'Das el total como si llevaras años.', 'Le indicas el camino, dos cuadras.', 'Gracias y hasta mañana: conversación completa.']),
  8: SC('TTTTT', ['Entras a la tienda de enfrente y preguntas si contratan.', 'Dices qué buscas: un trabajo.', 'Tu experiencia habla por ti.', 'Dejas tu número. La puerta se abre.', 'Preguntas cuándo puedes empezar.']),
  9: SC('OTTTT', ['Ms. Lee abre tu solicitud y te pide que hables de ti.', 'Tu experiencia, en una frase clara.', 'Fines de semana: disponibilidad que vale dinero.', 'Aprendes rápido y lo dices con seguridad.', 'Gracias por su tiempo. Sales con la cabeza alta.']),
  10: SC('TTTOO', ['Primer día. Te presentas a Ana.', 'Preguntas su nombre: así nace un equipo.', 'Es tu primer día y no te escondes.', 'Ana pregunta de dónde eres.', 'Ana se ofrece a ayudarte. Ya no estás solo.']),
  11: SC('TTTTT', ['Mr. Carter dio tres instrucciones. Preguntas por dónde empezar.', 'Confirmas lo que terminas hoy.', 'Pides que lo repita, sin vergüenza.', 'Confirmas la tarea antes de hacerla mal.', 'Listo. Mr. Carter lo nota.']),
  12: SC('TTTTO', ['La máquina no responde. Pides ayuda a Ana.', 'Admites que no entiendes: eso es valentía.', 'Pides que te lo muestre una vez.', 'Preguntas cómo se dice en inglés.', 'Ana te lo enseña: «¿así?». Exacto.']),
  13: SC('TTTTT', ['Entras a la oficina con tu cheque en la mano.', 'Dices que hay un error, firme y respetuoso.', 'Pides revisar tus horas juntos.', 'Preguntas cuándo pagan. Es tu dinero.', 'Gracias por revisar. El error se corrige.']),
  14: SC('TTTTT', ['Cara a cara con Mr. Carter, sin traductor.', 'Confirmas que lo terminas hoy.', 'Pides que te lo muestre, con confianza.', 'Tus cuarenta horas, claras sobre la mesa.', 'Gracias por su ayuda. Sin miedo al jefe.']),
  15: SC('TOTTT', ['Llamas a Mr. Brooks: hay un problema con el agua.', 'Él recuerda que la renta vence el viernes.', 'Pides que lo arregle esta semana.', 'Pides tu recibo, como se debe.', 'La puerta tampoco funciona. Todo queda dicho.']),
  16: SC('TTTTT', ['En la tienda, buscas tu talla correcta.', 'Pides probártelo.', 'Te queda grande y lo dices claro.', 'Otro color, el que te queda bien.', 'Pides cambiarlo sin pelear con nadie.']),
  17: SC('TTTTT', ['En la clínica, dices que te sientes enfermo.', 'Necesitas un doctor y lo pides ya.', 'Te duele la cabeza: la enfermera anota.', 'Tienes fiebre. Te atienden rápido.', 'Pides tu medicina sin señalar con el dedo.']),
  18: SC('TTTTT', ['Contestas el teléfono con tu nombre.', 'Pides que hable despacio: tú mandas en la llamada.', 'No entendiste y pides otra vez, sin colgar.', 'Te ofreces a tomar el mensaje.', 'Prometes devolver la llamada. Profesional.']),
  19: SC('TTTTT', ['Abres la bolsa: hay un problema con tu orden.', 'Esto no es lo que pediste, y lo dices claro.', 'Pides tu dinero de vuelta, con calma.', 'Pides ayuda para arreglarlo.', 'Gracias por la ayuda. Quejarte bien funciona.']),
  20: SC('TTTTT', ['Camino a casa, Ana pregunta por tu ayer.', 'Fuiste a la tienda: el pasado sale solo.', 'Estabas cansado y se lo cuentas.', 'Luego fuiste a casa. La historia fluye.', 'Fue un buen día. Y lo contaste en inglés.']),
  21: SC('TTTTT', ['Mrs. Johnson pregunta de dónde eres.', 'Tu experiencia en la cocina, con orgullo.', 'Ahora trabajas en una tienda: tu presente.', 'Estás aprendiendo inglés y se nota.', 'Quieres un trabajo mejor. Tu historia completa.']),
  22: SC('OTTTT', ['El cliente indeciso te pregunta qué recomiendas.', 'Recomiendas este, con seguridad.', 'Es mejor y más barato: argumento completo.', 'Es muy popular y lo sabes.', 'Le va a encantar. Venta cerrada sin presionar.']),
  23: SC('OTOOT', ['El comprador dice que es muy caro.', 'Tu precio: cuarenta. Sin bajar la mirada.', 'Él regatea otra vez.', 'Acepta tu trato.', 'Tenemos un trato. Cada dólar defendido cuenta.']),
  24: SC('TTTTT', ['Entras a la oficina de Mr. Carter a hablar de tu pago.', 'Un año trabajando aquí: tu dato fuerte.', 'Siempre terminas a tiempo.', 'Tu trabajo es bueno y rápido.', 'Pides hablar de tu aumento. Así se gana más.']),
  25: SC('TTTTT', ['El cliente grita. Tú bajas la voz primero.', 'Te disculpas y la tienda respira.', 'Revisas el problema delante de él.', 'Lo arreglas hoy mismo.', 'Gracias por su paciencia. Crisis resuelta.']),
  26: SC('TTTTO', ['El equipo decide algo caro. Das tu opinión.', 'Estás de acuerdo en una parte.', 'Y en otra no, porque es caro: con razón.', 'En tu opinión, esto es mejor.', 'Ana reconoce tu punto. Ya decides tú también.']),
  27: SC('TTTTT', ['En el subway, Ana pregunta por tus planes.', 'Mañana trabajas temprano: futuro claro.', 'Vas a buscar un trabajo mejor.', 'La próxima semana hablas con tu jefe.', 'Estarás listo. Tus planes suenan a futuro real.']),
  28: SC('TTTTT', ['Suena el teléfono: es la llamada que esperabas.', 'Te presentas con tu nombre, profesional.', 'Llamas por el trabajo, directo al punto.', 'Propones verse el viernes.', 'Pides la dirección y das las gracias.']),
  29: SC('TTTTT', ['Kelffren pone el cronómetro. Tus frases de oro, rápidas.', 'La de terminar hoy, sin pensar.', 'La de tu pago, sin miedo.', 'La de hablar despacio, con control.', 'La de buscar algo mejor. Estás listo.']),
  30: SC('TTTTT', ['Final de temporada. Mrs. Johnson entra y saludas como el primer día, pero ya no eres el mismo.', 'Tu historia en dos frases: de dónde vienes y dónde estás.', 'Terminas lo de hoy, como un profesional.', 'Hablas de tu pago sin temblar.', 'Vas a seguir aprendiendo inglés. Diez minutos, sin ayuda.']),
});

/** Localización envolvente por tema: atrezzo CSS (clase gm-env--<tema>), ambiente sonoro generado
 *  en el dispositivo (WebAudio, sin archivos) y luz de la escena. Nada de fotos pesadas ni texto quemado. */
export const LOCATIONS = Object.freeze({
  tienda:      { ambience: 'tienda',      label: 'La tienda' },
  caja:        { ambience: 'tienda',      label: 'La caja' },
  deli:        { ambience: 'deli',        label: 'El deli' },
  calle:       { ambience: 'calle',       label: 'La calle' },
  oficina:     { ambience: 'oficina',     label: 'La oficina' },
  almacen:     { ambience: 'oficina',     label: 'El almacén' },
  apartamento: { ambience: 'apartamento', label: 'Tu apartamento' },
  clinica:     { ambience: 'clinica',     label: 'La clínica' },
  telefono:    { ambience: 'telefono',    label: 'La llamada' },
});
/** Nombre corto del personaje para el chip de cámara («MRS. JOHNSON» / «TÚ»). */
export const shortWho = (who) => (who || '').split(',')[0].trim();

/** Voz que suena cuando habla cada personaje (arreglo 2026-12-17, reporte del fundador:
 *  «cuando habla el vendedor suena como la anciana»). El reproductor sabía quién hablaba
 *  (SCRIPT: T = tú · O = el otro) pero el audio no: cada línea caía al mismo clip genérico
 *  y TODAS las voces del curso eran de mujer. Claves que entiende ganar-mas-audio.mjs:
 *  'hombre' (el protagonista, un vendedor joven, y los personajes masculinos),
 *  'mujer' (personajes femeninos adultas) y 'mujer-mayor' (Mrs. Johnson, la señora mayor).
 *  El mentor Kelffren NO pasa por aquí: su clave es 'kelffren' (la Voz 1 oficial). */
export function speakerFor(ep, who) {
  if (who !== 'O') return 'hombre';
  const name = shortWho(ep?.who || '');
  if (/mrs\.\s*johnson|señora|abuela/i.test(name)) return 'mujer-mayor';
  if (/mrs\.|ms\.|miss|dueña|vendedora|enfermera|clienta|compañera|entrevistadora|\bana\b|\blee\b|ella|mujer/i.test(name)) return 'mujer';
  return 'hombre';
}

/** Consejos y frases motivadoras de Kelffren (orden del fundador: «que se sienta que acompaña
 *  siempre al estudiante dando consejos, frases motivadoras y explicaciones; que la app se
 *  sienta viva, que hay alguien contigo»). Rotan por día y momento: nunca loro genérico. */
export const TIPS = Object.freeze({
  animo: [
    'No necesitas sonar perfecto: necesitas que te entiendan. Y eso ya está pasando.',
    'Cada frase que dices en voz alta es dinero que tu futuro yo ya cobró.',
    'El acento no es un error: es tu historia sonando. Sigue.',
    'Hoy hablas un poco más que ayer. Así se gana, día a día.',
    'La vergüenza no paga renta. Tu voz sí. Úsala.',
    'Nadie nació hablando inglés: todos empezaron con una primera frase, como tú hoy.',
  ],
  acierto: [
    '¡Eso! Así suena alguien que va a ganar más.',
    'Ves: ya lo tenías. Solo había que decirlo.',
    'Correcto y con confianza. Esa es la combinación.',
    'Tu oído y tu boca ya trabajan juntos. Sigue así.',
  ],
  fallo: [
    'Casi. Equivocarte aquí es gratis; en la calle ya sabrás.',
    'Esa era la trampa y la viste. La próxima es tuya.',
    'Sin castigo: lo repasamos y queda grabado.',
    'Fallar intentando vale más que acertar callado.',
  ],
  reloj: [
    'Respira: la respuesta ya la viste explicada. Confía en tu primera idea.',
    'El reloj presiona, pero tú ya practicaste esto. Decide.',
  ],
});
/** Consejo determinista por día+momento (rota sin repetir en pantallas seguidas). */
export const tipFor = (kind, seed = 0) => { const list = TIPS[kind] || TIPS.animo; return list[Math.abs(seed) % list.length]; };

/* ——— ARTE DE ESCENA PREMIUM (corrección visual del fundador 2026-12-10, captura iPhone Ep.1) ———
 * La primera versión dibujaba a los personajes como semicírculos con etiquetas truncadas y el
 * fondo como franjas abstractas: placeholder, no cine. Ahora cada personaje es un retrato SVG
 * cuidado (rostro, pelo, ropa, accesorio, luz de foco) y cada localización es un set SVG
 * reconocible (tienda con estanterías/mostrador/puerta, deli, calle NYC, oficina, almacén,
 * apartamento, clínica, teléfono). Sin fotos pesadas ni texto quemado en imagen: el SVG es
 * código, pesa poco, se ve nítido en iPhone y respeta la paleta KELO. Kelffren sigue siendo
 * el asset real de escena fondo-fijo; estos retratos son los demás personajes y el alumno. */
const esc = (s) => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/** Variantes de personaje por nombre/rol del episodio: piel, pelo, ropa y accesorio propios. */
const CAST = [
  { match: /Johnson/i, skin: '#8a5a3b', hair: '#d8d3c8', style: 'bun', cloth: '#6e2f3c', cloth2: '#f2e3d5', glasses: true, earrings: true },
  { match: /Carter/i, skin: '#c98d64', hair: '#3a3a3c', style: 'short', cloth: '#26324e', cloth2: '#f7f3ec', tie: '#8a3a34', glasses: true },
  { match: /Ana/i, skin: '#b97a52', hair: '#241611', style: 'ponytail', cloth: '#1f6f63', cloth2: '#f7f3ec', earrings: true },
  { match: /Lee/i, skin: '#e8b48c', hair: '#17130f', style: 'bob', cloth: '#334155', cloth2: '#e9e2d4' },
  { match: /Brooks/i, skin: '#d9a06b', hair: '#cfc8ba', style: 'cap', cloth: '#5c4a33', cloth2: '#e9e2d4', beard: true },
  { match: /Kelffren/i, skin: '#a06a42', hair: '#1d130c', style: 'beanie', cloth: '#23272e', cloth2: '#f2e3d5' },
  { match: /señora|dueña|vendedora|enfermera|clienta|voz/i, skin: '#c98d64', hair: '#2c1c12', style: 'bob', cloth: '#7a4a6e', cloth2: '#f7f3ec', earrings: true },
  { match: /cajero|cliente|comprador|equipo/i, skin: '#8a5a3b', hair: '#17130f', style: 'short', cloth: '#37503f', cloth2: '#f7f3ec' },
];
const castFor = (who) => CAST.find(c => c.match.test(who || '')) || CAST[CAST.length - 1];

/** Retrato SVG de busto: rostro con rasgos, pelo según estilo, ropa y accesorio. `label` va
 *  en el figcaption del DOM (nombre completo, nunca truncado); aquí solo el arte. */
export function characterArt(who) {
  const c = castFor(who);
  const hairBack = c.style === 'ponytail'
    ? `<path d="M138 62 q34 10 30 74 q-2 30 -16 44 l-12 -8 q12 -52 -6 -96z" fill="${c.hair}"/>`
    : c.style === 'bob'
      ? `<path d="M52 128 q-8 -74 48 -78 q56 4 48 78 l-4 34 q-44 14 -88 0z" fill="${c.hair}"/>` : '';
  const hairTop = {
    bun: `<circle cx="100" cy="34" r="17" fill="${c.hair}"/><path d="M58 86 q4 -44 42 -46 q38 2 42 46 q-20 -20 -42 -20 q-22 0 -42 20z" fill="${c.hair}"/>`,
    short: `<path d="M58 84 q2 -42 42 -44 q40 2 42 44 q-18 -18 -42 -18 q-24 0 -42 18z" fill="${c.hair}"/>`,
    ponytail: `<path d="M57 88 q3 -46 43 -48 q40 2 43 48 q-19 -22 -43 -22 q-24 0 -43 22z" fill="${c.hair}"/>`,
    bob: `<path d="M57 84 q5 -40 43 -42 q38 2 43 42 q-21 -17 -43 -17 q-22 0 -43 17z" fill="${c.hair}"/>`,
    cap: `<path d="M54 78 q6 -36 46 -36 q40 0 46 36z" fill="#1f3d2b"/><rect x="44" y="74" width="112" height="11" rx="5.5" fill="#16281d"/>`,
    beanie: `<path d="M55 80 q4 -42 45 -42 q41 0 45 42z" fill="#e3a93c"/><rect x="52" y="74" width="96" height="14" rx="7" fill="#c98f2b"/>`,
  }[c.style] || '';
  const glasses = c.glasses
    ? `<g fill="none" stroke="#2c2118" stroke-width="3"><circle cx="82" cy="98" r="13"/><circle cx="118" cy="98" r="13"/><path d="M95 98 h10 M69 94 l-11 -5 M131 94 l11 -5"/></g>` : '';
  const earrings = c.earrings ? '<circle cx="57" cy="116" r="4" fill="#e8c987"/><circle cx="143" cy="116" r="4" fill="#e8c987"/>' : '';
  const beard = c.beard ? `<path d="M68 118 q4 34 32 36 q28 -2 32 -36 q-14 12 -32 12 q-18 0 -32 -12z" fill="${c.hair}" opacity=".92"/>` : '';
  const tie = c.tie ? `<path d="M100 168 l9 14 l-9 44 l-9 -44z" fill="${c.tie}"/><circle cx="100" cy="166" r="6" fill="${c.tie}"/>` : '';
  return `<svg viewBox="0 0 200 240" role="img" aria-label="${esc(who || 'Personaje')}" focusable="false">`
    + `<defs><radialGradient id="gm-halo-${c.style}" cx="50%" cy="38%" r="65%"><stop offset="0%" stop-color="rgba(255,220,160,.26)"/><stop offset="100%" stop-color="rgba(255,220,160,0)"/></radialGradient></defs>`
    + `<ellipse cx="100" cy="112" rx="92" ry="104" fill="url(#gm-halo-${c.style})"/>`
    + hairBack
    + `<path d="M100 158 q-58 0 -76 34 q-10 20 -10 48 h172 q0 -28 -10 -48 q-18 -34 -76 -34z" fill="${c.cloth}"/>`
    + `<path d="M84 160 h32 l-16 34z" fill="${c.cloth2}"/>` + tie
    + `<path d="M84 160 l16 34 l-22 46 h-64 q0 -28 10 -48 q14 -26 60 -32z" fill="rgba(0,0,0,.16)"/>`
    + `<rect x="88" y="132" width="24" height="34" rx="9" fill="${c.skin}"/>`
    + `<ellipse cx="57" cy="102" rx="9" ry="13" fill="${c.skin}"/><ellipse cx="143" cy="102" rx="9" ry="13" fill="${c.skin}"/>`
    + `<ellipse cx="100" cy="98" rx="43" ry="50" fill="${c.skin}"/>`
    + `<ellipse cx="100" cy="112" rx="43" ry="36" fill="rgba(255,235,210,.14)"/>`
    + hairTop + beard
    + `<path d="M70 88 q10 -6 22 -2 M108 86 q12 -4 22 2" stroke="rgba(30,18,10,.75)" stroke-width="4" fill="none" stroke-linecap="round"/>`
    + `<ellipse cx="82" cy="99" rx="5.5" ry="6.5" fill="#221610"/><ellipse cx="118" cy="99" rx="5.5" ry="6.5" fill="#221610"/>`
    + `<circle cx="84" cy="96" r="1.8" fill="#fff"/><circle cx="120" cy="96" r="1.8" fill="#fff"/>`
    + `<path d="M100 102 q5 12 -2 17 q4 3 9 1" stroke="rgba(90,50,28,.65)" stroke-width="3" fill="none" stroke-linecap="round"/>`
    + `<path d="M84 128 q16 12 32 0" stroke="#7c3f34" stroke-width="4.5" fill="none" stroke-linecap="round"/>`
    + `<ellipse cx="70" cy="118" rx="9" ry="5" fill="rgba(232,140,110,.35)"/><ellipse cx="130" cy="118" rx="9" ry="5" fill="rgba(232,140,110,.35)"/>`
    + glasses + earrings
    + `<ellipse cx="100" cy="234" rx="72" ry="7" fill="rgba(0,0,0,.45)"/></svg>`;
}

/** El alumno protagonista: chaqueta verde KELO, camiseta crema y correa de mochila. */
export function protagonistArt() {
  return `<svg viewBox="0 0 200 240" role="img" aria-label="Tú, el protagonista" focusable="false">`
    + `<defs><radialGradient id="gm-halo-you" cx="50%" cy="38%" r="65%"><stop offset="0%" stop-color="rgba(255,220,160,.3)"/><stop offset="100%" stop-color="rgba(255,220,160,0)"/></radialGradient></defs>`
    + `<ellipse cx="100" cy="112" rx="92" ry="104" fill="url(#gm-halo-you)"/>`
    + `<path d="M100 158 q-58 0 -76 34 q-10 20 -10 48 h172 q0 -28 -10 -48 q-18 -34 -76 -34z" fill="#1f3d2b"/>`
    + `<path d="M82 158 h36 l-18 40z" fill="#f7f3ec"/>`
    + `<path d="M82 158 l18 40 l-20 42 h-66 q0 -28 10 -48 q14 -26 58 -34z" fill="rgba(0,0,0,.18)"/>`
    + `<path d="M120 158 l-20 40 l20 42 h66 q0 -28 -10 -48 q-14 -26 -56 -34z" fill="rgba(255,255,255,.05)"/>`
    + `<path d="M100 198 v42" stroke="#c4a36a" stroke-width="5"/>`
    + `<path d="M52 176 l58 64 h-22 l-52 -56z" fill="#c4a36a" opacity=".9"/>`
    + `<circle cx="100" cy="214" r="10" fill="#c4a36a"/><text x="100" y="219" text-anchor="middle" font-size="12" font-weight="800" fill="#1c1915">K</text>`
    + `<rect x="88" y="132" width="24" height="34" rx="9" fill="#a06a42"/>`
    + `<ellipse cx="57" cy="102" rx="9" ry="13" fill="#a06a42"/><ellipse cx="143" cy="102" rx="9" ry="13" fill="#a06a42"/>`
    + `<ellipse cx="100" cy="98" rx="43" ry="50" fill="#a96f45"/>`
    + `<path d="M56 88 q-2 -48 44 -50 q46 2 44 50 q-8 -26 -24 -30 q4 8 2 14 q-14 -12 -34 -10 q-24 2 -32 26z" fill="#1d130c"/>`
    + `<path d="M70 88 q10 -6 22 -2 M108 86 q12 -4 22 2" stroke="rgba(30,18,10,.8)" stroke-width="4" fill="none" stroke-linecap="round"/>`
    + `<ellipse cx="82" cy="99" rx="5.5" ry="6.5" fill="#221610"/><ellipse cx="118" cy="99" rx="5.5" ry="6.5" fill="#221610"/>`
    + `<circle cx="84" cy="96" r="1.8" fill="#fff"/><circle cx="120" cy="96" r="1.8" fill="#fff"/>`
    + `<path d="M100 102 q5 12 -2 17 q4 3 9 1" stroke="rgba(90,50,28,.7)" stroke-width="3" fill="none" stroke-linecap="round"/>`
    + `<path d="M83 127 q17 14 34 0" stroke="#7c3f34" stroke-width="4.5" fill="none" stroke-linecap="round"/>`
    + `<ellipse cx="70" cy="118" rx="9" ry="5" fill="rgba(232,140,110,.35)"/><ellipse cx="130" cy="118" rx="9" ry="5" fill="rgba(232,140,110,.35)"/>`
    + `<ellipse cx="100" cy="234" rx="72" ry="7" fill="rgba(0,0,0,.45)"/></svg>`;
}

/** Set SVG reconocible por localización (800×520, se recorta con slice como foto de cine). */
export function setArt(theme) {
  const skyline = `<g fill="rgba(10,14,26,.55)"><rect x="0" y="150" width="70" height="230"/><rect x="84" y="104" width="58" height="276"/><rect x="656" y="92" width="64" height="288"/><rect x="732" y="150" width="68" height="230"/><rect x="150" y="170" width="46" height="210"/><rect x="606" y="176" width="42" height="204"/></g>`
    + `<g fill="rgba(255,214,140,.85)">${Array.from({ length: 42 }, (_, i) => `<rect x="${18 + (i * 173) % 760}" y="${130 + (i * 67) % 210}" width="7" height="10" opacity="${.35 + (i % 5) * .13}"/>`).join('')}</g>`;
  const lamps = `<g stroke="rgba(0,0,0,.55)" stroke-width="4"><path d="M190 0 v64 M400 0 v50 M610 0 v64"/></g>`
    + `<g><path d="M158 92 l32 -30 l32 30z" fill="#1f3d2b"/><path d="M368 78 l32 -30 l32 30z" fill="#1f3d2b"/><path d="M578 92 l32 -30 l32 30z" fill="#1f3d2b"/>`
    + `<circle cx="190" cy="98" r="13" fill="#ffd98a"/><circle cx="400" cy="84" r="13" fill="#ffd98a"/><circle cx="610" cy="98" r="13" fill="#ffd98a"/>`
    + `<ellipse cx="190" cy="150" rx="95" ry="58" fill="rgba(255,205,120,.20)"/><ellipse cx="400" cy="132" rx="95" ry="52" fill="rgba(255,205,120,.16)"/><ellipse cx="610" cy="150" rx="95" ry="58" fill="rgba(255,205,120,.20)"/></g>`;
  const shelves = (x, y, w) => `<g><rect x="${x}" y="${y}" width="${w}" height="196" rx="8" fill="rgba(24,16,10,.72)"/>`
    + [0, 1, 2].map(r => `<rect x="${x + 10}" y="${y + 52 + r * 58}" width="${w - 20}" height="8" fill="#8a6a44"/>`
      + Array.from({ length: 6 }, (_, i) => `<rect x="${x + 16 + i * ((w - 36) / 6)}" y="${y + 18 + r * 58}" width="${(w - 60) / 6}" height="34" rx="4" fill="${['#b3543f', '#2e6f5e', '#c4a36a', '#44557a', '#7a4a6e', '#d9c9a8'][(i + r) % 6]}"/>`).join('')).join('')
    + `</g>`;
  const counter = `<g><rect x="196" y="392" width="408" height="26" rx="8" fill="#a97c4f"/><rect x="214" y="418" width="372" height="102" fill="#4a3220"/>`
    + `<rect x="214" y="418" width="372" height="14" fill="rgba(255,220,160,.22)"/>`
    + [0, 1, 2, 3].map(i => `<rect x="${238 + i * 92}" y="444" width="66" height="52" rx="6" fill="rgba(0,0,0,.28)"/>`).join('') + `</g>`;
  const door = `<g><rect x="650" y="150" width="112" height="272" rx="8" fill="#1f3d2b"/><rect x="664" y="166" width="84" height="150" rx="6" fill="rgba(190,225,235,.5)"/>`
    + `<rect x="664" y="330" width="84" height="76" rx="6" fill="rgba(0,0,0,.28)"/><circle cx="736" cy="296" r="7" fill="#e8c987"/>`
    + `<rect x="676" y="196" width="60" height="26" rx="5" fill="#f7f3ec"/><text x="706" y="214" text-anchor="middle" font-size="16" font-weight="800" fill="#1f3d2b">OPEN</text></g>`;
  const windowNYC = `<g><rect x="36" y="96" width="210" height="226" rx="10" fill="rgba(150,180,220,.34)"/><rect x="36" y="96" width="210" height="226" rx="10" fill="none" stroke="rgba(0,0,0,.5)" stroke-width="8"/>`
    + `<path d="M141 96 v226 M36 209 h210" stroke="rgba(0,0,0,.5)" stroke-width="6"/></g>`;
  const sets = {
    tienda: skyline + windowNYC + shelves(268, 132, 250) + door + lamps + counter
      + `<rect x="286" y="84" width="228" height="42" rx="10" fill="#1f3d2b"/><text x="400" y="113" text-anchor="middle" font-size="26" font-weight="800" letter-spacing="6" fill="#e8c987">KELO</text>`,
    caja: skyline + shelves(40, 140, 210) + door + lamps + counter
      + `<g><rect x="330" y="306" width="140" height="88" rx="12" fill="#23272e"/><rect x="348" y="322" width="104" height="36" rx="6" fill="#bfe3cf"/>`
      + `<text x="400" y="347" text-anchor="middle" font-size="21" font-weight="800" fill="#1f3d2b">$ 40.00</text>`
      + [0, 1, 2].map(r => [0, 1, 2, 3].map(i => `<rect x="${350 + i * 27}" y="${366 + r * 9}" width="20" height="6" rx="3" fill="rgba(247,243,236,.55)"/>`).join('')).join('') + `</g>`,
    deli: skyline + `<g><rect x="210" y="84" width="380" height="150" rx="12" fill="#14201c"/><text x="400" y="122" text-anchor="middle" font-size="30" font-weight="800" letter-spacing="8" fill="#e8c987">DELI</text>`
      + [0, 1, 2].map(r => `<rect x="250" y="${146 + r * 28}" width="${300 - r * 46}" height="10" rx="5" fill="rgba(247,243,236,.5)"/>`).join('') + `</g>`
      + windowNYC + door + lamps
      + `<g><rect x="170" y="372" width="460" height="70" rx="14" fill="rgba(190,225,235,.34)"/><rect x="170" y="372" width="460" height="70" rx="14" fill="none" stroke="rgba(0,0,0,.45)" stroke-width="6"/>`
      + [0, 1, 2, 3, 4].map(i => `<ellipse cx="${230 + i * 86}" cy="414" rx="34" ry="17" fill="${['#d9a05b', '#7fae7a', '#b3543f', '#e3c878', '#8a6a44'][i]}"/>`).join('') + `</g>` + counter,
    calle: skyline
      + `<g><rect x="0" y="380" width="800" height="140" fill="rgba(8,10,18,.72)"/>`
      + [0, 1, 2, 3, 4, 5].map(i => `<rect x="${30 + i * 136}" y="452" width="72" height="10" rx="5" fill="rgba(247,243,236,.55)"/>`).join('')
      + `<rect x="596" y="120" width="16" height="268" fill="#10131c"/><circle cx="604" cy="104" r="46" fill="#1f6f3c"/><text x="604" y="118" text-anchor="middle" font-size="34" font-weight="800" fill="#fff">5</text>`
      + `<rect x="52" y="238" width="150" height="150" rx="8" fill="rgba(20,26,40,.85)"/><rect x="68" y="256" width="118" height="74" rx="6" fill="rgba(255,205,120,.75)"/>`
      + `<path d="M52 238 h150 l-14 -34 h-122z" fill="#1f3d2b"/><text x="127" y="360" text-anchor="middle" font-size="19" font-weight="800" letter-spacing="3" fill="#e8c987">TIENDA</text></g>`,
    oficina: skyline + `<g><rect x="70" y="86" width="660" height="250" rx="12" fill="rgba(160,195,235,.30)"/>`
      + Array.from({ length: 9 }, (_, i) => `<rect x="${70 + i * 74}" y="86" width="7" height="250" fill="rgba(10,16,26,.5)"/>`).join('')
      + `<rect x="70" y="86" width="660" height="250" rx="12" fill="none" stroke="rgba(0,0,0,.5)" stroke-width="9"/></g>` + lamps
      + `<g><rect x="190" y="404" width="420" height="22" rx="8" fill="#5c4a33"/><rect x="220" y="426" width="20" height="94" fill="#3a2c1e"/><rect x="560" y="426" width="20" height="94" fill="#3a2c1e"/>`
      + `<rect x="340" y="330" width="120" height="76" rx="8" fill="#14181f"/><rect x="350" y="340" width="100" height="56" rx="5" fill="#bfe3cf"/><rect x="388" y="406" width="24" height="16" fill="#14181f"/>`
      + `<rect x="238" y="382" width="64" height="10" rx="4" fill="#f7f3ec"/><rect x="506" y="376" width="16" height="28" rx="4" fill="#b3543f"/></g>`,
    almacen: skyline + shelves(36, 120, 300) + shelves(464, 120, 300) + lamps
      + `<g>${[0, 1, 2].map(i => `<rect x="${268 + i * 92}" y="${404 - (i % 2) * 44}" width="84" height="84" rx="6" fill="#a97c4f"/><path d="M${268 + i * 92} ${446 - (i % 2) * 44} h84 M${310 + i * 92} ${404 - (i % 2) * 44} v84" stroke="rgba(60,38,18,.55)" stroke-width="5"/>`).join('')}</g>`,
    apartamento: skyline + windowNYC + door
      + `<g><rect x="252" y="300" width="300" height="118" rx="26" fill="#5c3a52"/><rect x="252" y="262" width="300" height="66" rx="26" fill="#6e4663"/>`
      + `<rect x="276" y="316" width="112" height="58" rx="16" fill="#7a5270"/><rect x="404" y="316" width="112" height="58" rx="16" fill="#7a5270"/>`
      + `<rect x="330" y="326" width="54" height="40" rx="10" fill="#c4a36a"/><rect x="430" y="326" width="54" height="40" rx="10" fill="#2e6f5e"/></g>`
      + `<g><rect x="586" y="286" width="10" height="132" fill="#2c2118"/><path d="M552 292 l39 -56 l39 56z" fill="#e8c987"/><ellipse cx="591" cy="330" rx="86" ry="62" fill="rgba(255,205,140,.26)"/></g>`
      + `<rect x="300" y="110" width="180" height="116" rx="8" fill="#f2e3d5"/><rect x="316" y="126" width="148" height="84" rx="5" fill="#7a9cc4"/><circle cx="356" cy="152" r="17" fill="#ffd98a"/><path d="M316 210 l52 -42 l38 28 l30 -20 l28 34z" fill="#1f3d2b"/>`,
    clinica: skyline + windowNYC
      + `<g><circle cx="400" cy="150" r="56" fill="#f7f3ec"/><rect x="384" y="112" width="32" height="76" rx="7" fill="#2e7f86"/><rect x="362" y="134" width="76" height="32" rx="7" fill="#2e7f86"/></g>` + lamps
      + `<g>${[0, 1, 2, 3].map(i => `<rect x="${150 + i * 132}" y="368" width="104" height="66" rx="16" fill="#33525e"/><rect x="${150 + i * 132}" y="326" width="104" height="52" rx="16" fill="#406a78"/>`).join('')}</g>`
      + `<rect x="596" y="238" width="128" height="182" rx="10" fill="rgba(247,243,236,.92)"/><rect x="614" y="258" width="92" height="12" rx="6" fill="#33525e"/>`
      + [0, 1, 2, 3].map(i => `<rect x="614" y="${290 + i * 28}" width="${92 - i * 14}" height="9" rx="4.5" fill="rgba(51,82,94,.45)"/>`).join(''),
    telefono: skyline + windowNYC
      + `<g><rect x="316" y="120" width="168" height="300" rx="22" fill="#141a2e"/><rect x="332" y="140" width="136" height="212" rx="14" fill="#bfe3cf"/>`
      + `<circle cx="400" cy="206" r="34" fill="#1f3d2b"/><text x="400" y="219" text-anchor="middle" font-size="30" font-weight="800" fill="#e8c987">K</text>`
      + `<rect x="356" y="262" width="88" height="11" rx="5.5" fill="rgba(31,61,43,.65)"/><rect x="372" y="286" width="56" height="9" rx="4.5" fill="rgba(31,61,43,.4)"/>`
      + `<circle cx="356" cy="390" r="19" fill="#8a3a34"/><circle cx="444" cy="390" r="19" fill="#2e7f4f"/>`
      + `<path d="M346 390 q10 -12 20 0 M434 390 q10 -12 20 0" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round"/></g>`
      + `<g fill="none" stroke="rgba(170,190,255,.5)" stroke-width="6" stroke-linecap="round"><path d="M262 168 q-34 52 0 104 M538 168 q34 52 0 104"/></g>`,
  };
  return `<svg viewBox="0 0 800 520" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">${sets[theme] || sets.tienda}`
    + `<rect x="0" y="452" width="800" height="68" fill="rgba(0,0,0,.42)"/></svg>`;
}
