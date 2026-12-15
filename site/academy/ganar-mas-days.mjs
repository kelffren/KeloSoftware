// «Inglés para Ganar Más» — LA RUTA DE 30 DÍAS (contenido + modelo puro, sin DOM).
// Qué es: las 30 conversaciones reales de la vida laboral y cotidiana en Nueva York, una por día, en orden de
// frecuencia y utilidad (metodología: docs/GANAR-MAS-AUDITORIA.md y la investigación CEFR/721 palabras enlazada ahí).
// Cada día trae: gancho (hook, la escena), frases EN/ES construidas con las palabras más frecuentes del inglés hablado
// (NGSL-Spoken, Browne & Culligan 2017), 1 estructura madre (la plantilla que genera cientos de frases), palabras
// clave del día, 1 decisión contra el reloj, 1 frase de voz obligatoria, 1 examen de recuperación sin apuntes y XP.
// Cómo se usa: ganar-mas-player.mjs pinta cada día con este modelo; ganar-mas-ui.mjs pinta la ruta y el panel
// «ya deberías saber» con shouldKnow(). El progreso de ESTA ruta vive en su propia clave (PLAN_KEY) y no toca el
// estado histórico de Academy (kelo-academy-guest-v1): nadie pierde lo que ya tenía.
// Prueba: node --test tests/ganar-mas-30.test.mjs (integridad de los 30 días, puntaje de voz, SRS, presión adaptativa).

/** Clave propia del plan de 30 días (días hechos, XP, puntajes de voz, tarjetas SRS y ritmo de presión). */
export const PLAN_KEY = 'kelo-ganar-mas-v2';
/** Puntaje de voz mínimo (0–100, aproximado y local) para desbloquear el paso de examen del día.
 *  Calibración 2026-12-10 (corrección del fundador: «no me deja pasar»): bajó de 70 a 50 — ver voiceScore. */
export const VOICE_PASS = 50;
/** Intentos CON VOZ DETECTADA tras los cuales el paso de voz deja pasar igual («pasada con ayuda»): la frase
 *  queda marcada y su tarjeta SRS entra con prioridad. El silencio/ruido no cuenta como intento válido. */
export const VOICE_ATTEMPTS_TO_PASS = 2;
/** Intervalos SRS en días tras completar un día: el repaso vuelve el día +1, +3, +7 y +14 (práctica distribuida). */
export const SRS_INTERVALS = Object.freeze([1, 3, 7, 14]);

const D = (n, title, place, hook, structure, phrases, words, decision, voice, exam, minutes = 12, xp = 40) =>
  ({ n, title, place, hook, structure, phrases, words, decision, voice, exam, minutes, xp });

const S = (name, pattern) => ({ name, pattern });

/** Los 30 días. Orden: semana 1 supervivencia · semana 2 trabajo · semana 3 vida real · semana 4 ganar más.
 *  Los días 7/14/21 son hitos de repaso hablado; el 30 es el examen integral (la conversación de 10 minutos). */
export const DAYS = Object.freeze([
  D(1, 'Saludar y atender a un cliente', 'La tienda',
    'Entra tu primer cliente y solo habla inglés. Hoy aprendes a recibirlo sin congelarte: saludar, preguntar qué busca y ofrecer ayuda.',
    S('Can I…? / How can I…?', 'How can I help you?'),
    [['Hello! How can I help you today?', '¡Hola! ¿Cómo puedo ayudarle hoy?'],
     ['What are you looking for?', '¿Qué está buscando?'],
     ['Could you tell me your budget?', '¿Podría decirme su presupuesto?'],
     ['I am looking for a gift.', 'Estoy buscando un regalo.'],
     ['Let me show you.', 'Déjeme mostrarle.']],
    ['hello', 'help', 'looking for', 'budget', 'gift'],
    { q: 'El cliente entra y te mira. ¿Qué dices primero?', options: ['Let me show you.', 'Hello! How can I help you today?', 'I am looking for a gift.'], correct: 1, why: 'Saludas y ofreces ayuda: es la primera frase de cualquier atención al cliente.' },
    'Hello! How can I help you today?',
    { q: '¿Cómo preguntas qué busca el cliente?', options: ['What are you looking for?', 'Hello! How can I help you today?', 'Could you tell me your budget?'], correct: 0, why: '«What are you looking for?» pregunta qué busca.' },
    10, 40),
  D(2, 'Presentarte sin miedo', 'Tu primer día',
    'Tu jefe te presenta al equipo. Tienes 10 segundos para decir quién eres, de dónde vienes y qué haces. Hoy sales con eso dominado.',
    S('I am… / I am from…', 'I am from {country}.'),
    [['My name is {name}.', 'Me llamo {name}.'],
     ['I am from {country}.', 'Soy de {countryEs}.'],
     ['I live in New York.', 'Vivo en Nueva York.'],
     ['I work in a store.', 'Trabajo en una tienda.'],
     ['Nice to meet you.', 'Encantado de conocerle.']],
    ['name', 'from', 'live', 'work', 'meet'],
    { q: 'Alguien te dice «Nice to meet you». ¿Qué respondes?', options: ['I live in New York.', 'Nice to meet you.', 'I work in a store.'], correct: 1, why: 'Se responde lo mismo: «Nice to meet you» de vuelta, con una sonrisa.' },
    'My name is {name}. I am from {country}.',
    { q: '¿Cómo dices «Vivo en Nueva York»?', options: ['I live in New York.', 'I am live New York.', 'I from New York.'], correct: 0, why: '«I live in…» = vivo en…' },
    10, 40),
  D(3, 'Números, precios y el total', 'La caja',
    'Un cliente pregunta cuánto es y no entiendes el número. Hoy los números dejan de ser un problema: precios, cantidades y el total, sin dudar.',
    S('How much…? / It is…', 'How much is it? — It is twenty dollars.'),
    [['How much is it?', '¿Cuánto cuesta?'],
     ['It is twenty dollars.', 'Son veinte dólares.'],
     ['The total is fifty dollars.', 'El total es cincuenta dólares.'],
     ['I need two, please.', 'Necesito dos, por favor.'],
     ['Do you have a smaller one?', '¿Tiene uno más pequeño?']],
    ['how much', 'total', 'dollars', 'need', 'smaller'],
    { q: 'El cliente pregunta el precio. La etiqueta dice $20. ¿Qué dices?', options: ['It is twenty dollars.', 'I am twenty dollars.', 'I need two, please.'], correct: 0, why: 'Para precios: «It is + número + dollars».' },
    'The total is fifty dollars.',
    { q: '«How much is it?» pregunta…', options: ['la hora', 'el precio', 'tu nombre'], correct: 1, why: 'How much = cuánto cuesta.' },
    11, 40),
  D(4, 'Pedir comida y bebida', 'El deli de la esquina',
    'Hora de almuerzo, fila larga y el cajero habla rápido. Hoy pides tu comida completa sin señalar con el dedo.',
    S('I would like… / Can I have…?', 'Can I have a coffee, please?'),
    [['Can I have a coffee, please?', '¿Me da un café, por favor?'],
     ['I would like a sandwich.', 'Quisiera un sándwich.'],
     ['No ice, please.', 'Sin hielo, por favor.'],
     ['For here or to go?', '¿Para aquí o para llevar?'],
     ['That is all, thank you.', 'Eso es todo, gracias.']],
    ['coffee', 'sandwich', 'please', 'all', 'thank you'],
    { q: 'El cajero pregunta «For here or to go?» y te lo llevas. ¿Qué respondes?', options: ['To go, please.', 'No ice, please.', 'I am a sandwich.'], correct: 0, why: '«To go» = para llevar.' },
    'Can I have a coffee, please?',
    { q: '¿Cómo pides un sándwich con cortesía?', options: ['I would like a sandwich.', 'That is all, thank you.', 'For here or to go?'], correct: 0, why: '«I would like…» es la forma cortés de pedir.' },
    11, 40),
  D(5, 'Direcciones y el subway', 'La calle',
    'Te pierdes camino a un trabajo nuevo y el teléfono muere. Hoy preguntas direcciones y entiendes la respuesta.',
    S('Where is…? / How do I get to…?', 'Where is the station?'),
    [['Excuse me, where is the station?', 'Disculpe, ¿dónde está la estación?'],
     ['How do I get to Fifth Avenue?', '¿Cómo llego a la Quinta Avenida?'],
     ['Go straight and turn left.', 'Siga recto y gire a la izquierda.'],
     ['It is two blocks from here.', 'Está a dos cuadras de aquí.'],
     ['Is it far from here?', '¿Está lejos de aquí?']],
    ['where', 'station', 'straight', 'left', 'far'],
    { q: 'Necesitas llegar a la Quinta Avenida. ¿Qué preguntas?', options: ['How do I get to Fifth Avenue?', 'How much is Fifth Avenue?', 'I am Fifth Avenue.'], correct: 0, why: '«How do I get to…?» = ¿cómo llego a…?' },
    'Excuse me, where is the station?',
    { q: '«Turn left» significa…', options: ['gire a la derecha', 'gire a la izquierda', 'siga recto'], correct: 1, why: 'Left = izquierda; right = derecha.' },
    11, 40),
  D(6, 'La hora y tu horario', 'El trabajo',
    'Tu jefe cambia tu turno y lo dice en inglés, rápido. Hoy entiendes horas, días y cambios de horario sin pedir que te lo traduzcan.',
    S('What time…? / I start at…', 'I start at nine.'),
    [['What time do I start tomorrow?', '¿A qué hora empiezo mañana?'],
     ['I start at nine.', 'Empiezo a las nueve.'],
     ['I finish at six.', 'Termino a las seis.'],
     ['Can I work on Saturday?', '¿Puedo trabajar el sábado?'],
     ['See you on Monday.', 'Nos vemos el lunes.']],
    ['time', 'start', 'finish', 'tomorrow', 'monday'],
    { q: 'Quieres saber tu hora de entrada de mañana. ¿Qué preguntas?', options: ['What time do I start tomorrow?', 'How much do I start?', 'Where is tomorrow?'], correct: 0, why: '«What time do I start…?» pregunta la hora de entrada.' },
    'What time do I start tomorrow?',
    { q: '«I finish at six» significa…', options: ['empiezo a las seis', 'termino a las seis', 'son las seis'], correct: 1, why: 'Finish = terminar.' },
    11, 40),
  D(7, 'HITO 1 · Tu primera conversación completa', 'La tienda, otra vez',
    'Semana 1 superada. Hoy juntas todo: saludas, te presentas, das un precio, das una dirección y te despides. Tu primera conversación completa, sin ayuda.',
    S('Todo junto', 'Hello! My name is… How can I help you?'),
    [['Hello! My name is {name}.', '¡Hola! Me llamo {name}.'],
     ['How can I help you today?', '¿Cómo puedo ayudarle hoy?'],
     ['The total is twenty dollars.', 'El total es veinte dólares.'],
     ['It is two blocks from here.', 'Está a dos cuadras de aquí.'],
     ['Thank you. See you tomorrow.', 'Gracias. Nos vemos mañana.']],
    ['hello', 'name', 'total', 'blocks', 'tomorrow'],
    { q: 'Conversación completa: el cliente pagó y se va. ¿Cómo cierras?', options: ['Thank you. See you tomorrow.', 'What are you looking for?', 'I start at nine.'], correct: 0, why: 'Agradeces y te despides: así cierra una conversación completa.' },
    'Hello! My name is {name}. How can I help you today?',
    { q: 'Sin mirar: ¿cómo saludas Y ofreces ayuda en una sola frase?', options: ['Hello! How can I help you today?', 'How much is the station?', 'I finish at six.'], correct: 0, why: 'Es la frase del día 1: la puerta de todo el curso.' },
    13, 60),
  D(8, 'Buscar trabajo: ¿están contratando?', 'Recorriendo tiendas',
    'Hay un letrero en la puerta pero todo se pregunta en inglés. Hoy entras, preguntas si contratan y dejas tu número sin trabarte.',
    S('Are you…? / I am looking for…', 'Are you hiring?'),
    [['Excuse me, are you hiring?', 'Disculpe, ¿están contratando?'],
     ['I am looking for a job.', 'Estoy buscando trabajo.'],
     ['I have experience.', 'Tengo experiencia.'],
     ['Can I leave my number?', '¿Puedo dejar mi número?'],
     ['When can I start?', '¿Cuándo puedo empezar?']],
    ['hiring', 'job', 'experience', 'number', 'start'],
    { q: 'Entras a una tienda a buscar trabajo. ¿Tu primera frase?', options: ['Excuse me, are you hiring?', 'The total is fifty dollars.', 'No ice, please.'], correct: 0, why: '«Are you hiring?» = ¿están contratando?' },
    'Excuse me, are you hiring?',
    { q: '«I am looking for a job» significa…', options: ['estoy buscando trabajo', 'tengo un trabajo', 'dejé mi trabajo'], correct: 0, why: 'Looking for = buscando; job = trabajo.' },
    11, 40),
  D(9, 'La entrevista corta', 'La oficina pequeña',
    'Te llamaron. Son 5 preguntas y siempre son las mismas. Hoy las respondes todas: experiencia, disponibilidad y por qué tú.',
    S('I can… / I worked…', 'I can work weekends.'),
    [['Tell me about yourself.', 'Hábleme de usted.'],
     ['I worked in a kitchen for two years.', 'Trabajé en una cocina por dos años.'],
     ['I can work weekends.', 'Puedo trabajar fines de semana.'],
     ['I am a fast learner.', 'Aprendo rápido.'],
     ['Thank you for your time.', 'Gracias por su tiempo.']],
    ['worked', 'years', 'weekends', 'fast', 'time'],
    { q: 'Te preguntan «Tell me about yourself». ¿Qué haces?', options: ['Te quedas callado.', 'Cuentas quién eres, tu experiencia y qué buscas.', 'Preguntas el precio.'], correct: 1, why: 'Es LA pregunta: quién eres + experiencia + qué buscas, en 3 frases.' },
    'I worked in a kitchen for two years. I can work weekends.',
    { q: '¿Cómo dices «puedo trabajar fines de semana»?', options: ['I can work weekends.', 'I am weekends.', 'I work is weekends.'], correct: 0, why: '«I can + verbo» = puedo…' },
    12, 50),
  D(10, 'Tu primer día: conocer al equipo', 'El equipo',
    'Primer día. Todos hablan inglés y quieres caer bien desde el minuto uno. Hoy: nombres, preguntas cortas y conversación pequeña.',
    S('What is your…? / This is…', 'What is your name?'),
    [['Hi, I am new here.', 'Hola, soy nuevo aquí.'],
     ['What is your name?', '¿Cómo te llamas?'],
     ['This is my first day.', 'Este es mi primer día.'],
     ['Where are you from?', '¿De dónde eres?'],
     ['Let me help you with that.', 'Déjame ayudarte con eso.']],
    ['new', 'name', 'first day', 'from', 'help'],
    { q: 'Es tu primer día y no sabes el nombre de tu compañero. ¿Qué preguntas?', options: ['What is your name?', 'How much is your name?', 'Are you hiring?'], correct: 0, why: '«What is your name?» — la pregunta más útil del primer día.' },
    'Hi, I am new here. This is my first day.',
    { q: '«This is my first day» significa…', options: ['hoy es mi cumpleaños', 'este es mi primer día', 'este es mi trabajo'], correct: 1, why: 'First day = primer día.' },
    11, 40),

  D(11, 'Entender a tu jefe: las tareas', 'El almacén',
    'Tu jefe da tres instrucciones seguidas y rápido. Hoy entiendes tareas, orden y urgencia — y confirmas sin decir «yes» a todo.',
    S('Do I…? / I need to…', 'I need to finish this today.'),
    [['What do I need to do first?', '¿Qué necesito hacer primero?'],
     ['I need to finish this today.', 'Necesito terminar esto hoy.'],
     ['Can you repeat that, please?', '¿Puede repetir eso, por favor?'],
     ['Do I clean this now?', '¿Limpio esto ahora?'],
     ['It is ready.', 'Ya está listo.']],
    ['first', 'finish', 'repeat', 'clean', 'ready'],
    { q: 'No entendiste la instrucción. ¿Qué dices?', options: ['Quedarte callado sin entender.', 'Can you repeat that, please?', 'It is ready.'], correct: 1, why: 'Pedir que repitan es profesional; decir «yes» sin entender sale caro.' },
    'Can you repeat that, please?',
    { q: '«It is ready» significa…', options: ['ya está listo', 'no está', 'es tarde'], correct: 0, why: 'Ready = listo.' },
    11, 40),
  D(12, 'Pedir ayuda y aclarar dudas', 'Con tu compañero',
    'Algo no sale y necesitas ayuda. Pedirla bien, en inglés, es lo que separa al que avanza del que se queda callado. Hoy pides ayuda sin vergüenza.',
    S('Can you…? / I do not understand', 'Can you help me, please?'),
    [['Can you help me, please?', '¿Puedes ayudarme, por favor?'],
     ['I do not understand.', 'No entiendo.'],
     ['Can you show me?', '¿Puedes mostrarme?'],
     ['How do you say this in English?', '¿Cómo se dice esto en inglés?'],
     ['Like this?', '¿Así?']],
    ['help', 'understand', 'show', 'say', 'like this'],
    { q: 'No sabes cómo se hace una tarea. ¿La frase que te salva?', options: ['Can you show me?', 'I do not understand.', 'The total is ready.'], correct: 0, why: '«Can you show me?» — que te lo muestren una vez y queda.' },
    'Can you help me, please? I do not understand.',
    { q: '¿Cómo preguntas «¿cómo se dice esto en inglés»?', options: ['How do you say this in English?', 'What time is this in English?', 'Where is this in English?'], correct: 0, why: '«How do you say…?» es la llave para aprender en el trabajo.' },
    11, 40),
  D(13, 'Dinero: tu pago y tus horas', 'La oficina',
    'Tu cheque llegó corto. Hablar de dinero en inglés da miedo, pero es tu dinero. Hoy preguntas por tu pago y tus horas con respeto y firmeza.',
    S('I worked… / I think…', 'I worked forty hours this week.'),
    [['I worked forty hours this week.', 'Trabajé cuarenta horas esta semana.'],
     ['I think there is a mistake.', 'Creo que hay un error.'],
     ['Can we check my hours?', '¿Podemos revisar mis horas?'],
     ['When do we get paid?', '¿Cuándo nos pagan?'],
     ['Thank you for checking.', 'Gracias por revisar.']],
    ['worked', 'hours', 'mistake', 'check', 'paid'],
    { q: 'Tu pago llegó corto. ¿Cómo abres la conversación?', options: ['I worked forty hours this week.', 'I think there is a mistake. Can we check my hours?', 'Te quedas callado para siempre.'], correct: 1, why: 'Firme y respetuoso: «creo que hay un error, ¿revisamos?» abre puertas; acusar las cierra.' },
    'I worked forty hours this week. I think there is a mistake.',
    { q: '«When do we get paid?» pregunta…', options: ['cuándo nos pagan', 'cuánto cuesta', 'dónde trabajamos'], correct: 0, why: 'Get paid = que nos paguen.' },
    12, 50),
  D(14, 'HITO 2 · Hablar con tu jefe sin miedo', 'La oficina de tu jefe',
    'Dos semanas. Hoy unes todo lo del trabajo: pides tus tareas, aclaras, hablas de tus horas y cierras con respeto. Tu jefe ya no da miedo.',
    S('Todo junto · trabajo', 'What do I need to do first? I can finish it today.'),
    [['What do I need to do first?', '¿Qué necesito hacer primero?'],
     ['I can finish it today.', 'Puedo terminarlo hoy.'],
     ['Can you show me, please?', '¿Puede mostrarme, por favor?'],
     ['I worked forty hours this week.', 'Trabajé cuarenta horas esta semana.'],
     ['Thank you for your help.', 'Gracias por su ayuda.']],
    ['first', 'finish', 'show', 'hours', 'help'],
    { q: 'Tu jefe te da una tarea nueva y grande. Primera frase:', options: ['What do I need to do first?', 'I do not like it.', 'See you on Monday.'], correct: 0, why: 'Preguntar por dónde empezar = profesional desde la primera frase.' },
    'What do I need to do first? I can finish it today.',
    { q: 'Sin mirar: «¿puede mostrarme, por favor?»', options: ['Can you show me, please?', 'Can you check my hours?', 'Can you finish it today?'], correct: 0, why: 'Show me = muéstreme: la frase del día 12.' },
    13, 60),
  D(15, 'El landlord y la renta', 'Tu apartamento',
    'Se dañó algo en tu apartamento y hay que llamar al landlord. Hoy reportas un problema y preguntas por la renta sin intermediarios.',
    S('There is… / I need…', 'There is a problem with the water.'),
    [['There is a problem with the water.', 'Hay un problema con el agua.'],
     ['The rent is due on Friday.', 'La renta vence el viernes.'],
     ['Can you fix it this week?', '¿Puede arreglarlo esta semana?'],
     ['I need a receipt, please.', 'Necesito un recibo, por favor.'],
     ['The door does not work.', 'La puerta no funciona.']],
    ['problem', 'water', 'rent', 'fix', 'door'],
    { q: 'No hay agua en tu apartamento. ¿Cómo lo reportas?', options: ['There is a problem with the water.', 'I am the water.', 'The rent is a gift.'], correct: 0, why: '«There is a problem with…» reporta cualquier problema de la casa.' },
    'There is a problem with the water. Can you fix it this week?',
    { q: '«The rent is due on Friday» significa…', options: ['la renta vence el viernes', 'la renta es gratis', 'el viernes no hay renta'], correct: 0, why: 'Due = que vence / toca pagar.' },
    11, 40),
  D(16, 'En la tienda: tallas y cambios', 'La tienda de ropa',
    'Compras ropa para tu familia y nada queda a la primera. Hoy pides tallas, pruebas y cambias sin usar el traductor.',
    S('Do you have…? / Can I try…?', 'Do you have this in a smaller size?'),
    [['Do you have this in a smaller size?', '¿Tiene esto en una talla más pequeña?'],
     ['Can I try it on?', '¿Puedo probármelo?'],
     ['It is too big for me.', 'Me queda muy grande.'],
     ['I need a different color.', 'Necesito otro color.'],
     ['Can I change it?', '¿Puedo cambiarlo?']],
    ['size', 'try', 'big', 'color', 'change'],
    { q: 'La camisa te queda grande. ¿Qué pides?', options: ['Do you have this in a smaller size?', 'I am a smaller size.', 'The total is too big.'], correct: 0, why: '«Do you have this in a smaller size?» — la frase de todas las tiendas.' },
    'Do you have this in a smaller size?',
    { q: '«Can I try it on?» significa…', options: ['¿puedo probármelo?', '¿puedo pagarlo?', '¿puedo devolverlo?'], correct: 0, why: 'Try on = probarse (ropa).' },
    11, 40),
  D(17, 'El médico y la farmacia', 'La clínica',
    'Te sientes mal en un país donde el médico habla inglés. Hoy dices qué te duele, desde cuándo, y entiendes la receta.',
    S('I feel… / I need…', 'I feel sick. I need a doctor.'),
    [['I feel sick.', 'Me siento enfermo.'],
     ['I need a doctor.', 'Necesito un médico.'],
     ['My head hurts.', 'Me duele la cabeza.'],
     ['I have a fever.', 'Tengo fiebre.'],
     ['I need this medicine.', 'Necesito esta medicina.']],
    ['sick', 'doctor', 'hurts', 'fever', 'medicine'],
    { q: 'En la clínica, ¿cómo empiezas?', options: ['I feel sick. I need a doctor.', 'Are you hiring?', 'Can I try it on?'], correct: 0, why: 'Qué sientes + qué necesitas: así empieza cualquier visita médica.' },
    'I feel sick. My head hurts.',
    { q: '«My head hurts» significa…', options: ['me duele la cabeza', 'tengo hambre', 'estoy cansado'], correct: 0, why: 'Hurts = duele.' },
    11, 40),
  D(18, 'Hablar por teléfono', 'La llamada',
    'El teléfono es el nivel difícil: sin gestos, sin caras. Hoy contestas, pides que repitan despacio y tomas un mensaje.',
    S('This is… / Can you speak slowly?', 'Can you speak slowly, please?'),
    [['Hello, this is {name}.', 'Hola, soy {name}.'],
     ['Can you speak slowly, please?', '¿Puede hablar despacio, por favor?'],
     ['I did not understand. One more time, please.', 'No entendí. Una vez más, por favor.'],
     ['Can I take a message?', '¿Puedo tomar un mensaje?'],
     ['I will call you back.', 'Le devuelvo la llamada.']],
    ['speak', 'slowly', 'understand', 'message', 'call'],
    { q: 'Hablan muy rápido por teléfono. ¿Tu frase?', options: ['Can you speak slowly, please?', 'I did not understand.', 'Cuelgas.'], correct: 0, why: 'Pedir despacio es tu derecho: nadie se ofende, todos entienden.' },
    'Hello, this is {name}. Can you speak slowly, please?',
    { q: '«I will call you back» significa…', options: ['le devuelvo la llamada', 'no me llame', 'ya llamé'], correct: 0, why: 'Call back = devolver la llamada.' },
    12, 40),
  D(19, 'Problemas: quejarte y resolver', 'Atención al cliente (del otro lado)',
    'Hoy el cliente eres tú: te cobraron mal, algo llegó roto. Quejarte bien en inglés — tranquilo y claro — consigue que te lo resuelvan.',
    S('There is a problem… / I would like…', 'There is a problem with my order.'),
    [['There is a problem with my order.', 'Hay un problema con mi pedido.'],
     ['This is not what I ordered.', 'Esto no es lo que pedí.'],
     ['I would like my money back.', 'Quisiera que me devuelvan mi dinero.'],
     ['Can you help me fix this?', '¿Puede ayudarme a resolver esto?'],
     ['Thank you for your help.', 'Gracias por su ayuda.']],
    ['problem', 'order', 'money back', 'fix', 'help'],
    { q: 'Te trajeron algo que no pediste. ¿Cómo lo dices?', options: ['This is not what I ordered.', 'Thank you for your help.', 'I am looking for a gift.'], correct: 0, why: 'Claro y tranquilo: «esto no es lo que pedí» abre la solución.' },
    'There is a problem with my order.',
    { q: '«I would like my money back» significa…', options: ['quisiera mi dinero de vuelta', 'quiero más dinero', 'no quiero pagar'], correct: 0, why: 'Money back = dinero de vuelta (reembolso).' },
    12, 40),
  D(20, 'Contar tu día: el pasado', 'Con amigos',
    '«¿Qué hiciste ayer?» — la conversación más común del mundo. Hoy cuentas tu día en pasado: trabajé, fui, comí, llegué.',
    S('I worked / I went / I was…', 'Yesterday I worked all day.'),
    [['Yesterday I worked all day.', 'Ayer trabajé todo el día.'],
     ['I went to the store.', 'Fui a la tienda.'],
     ['I was very tired.', 'Estaba muy cansado.'],
     ['Then I went home.', 'Después fui a casa.'],
     ['It was a good day.', 'Fue un buen día.']],
    ['yesterday', 'worked', 'went', 'tired', 'home'],
    { q: 'Te preguntan por ayer. ¿Qué respondes?', options: ['Yesterday I worked all day.', 'Tomorrow I work.', 'I am a yesterday.'], correct: 0, why: 'Yesterday + pasado (worked) = contar lo que pasó.' },
    'Yesterday I worked all day. Then I went home.',
    { q: '«I went» es el pasado de…', options: ['go (ir)', 'see (ver)', 'help (ayudar)'], correct: 0, why: 'Go → went: el pasado más usado al contar tu día.' },
    11, 40),
  D(21, 'HITO 3 · Contar tu historia', 'Tu historia',
    'Tres semanas hablando todos los días. Hoy cuentas TU historia completa: de dónde vienes, qué hacías, qué haces ahora y qué quieres. Es la conversación que abre puertas.',
    S('Todo junto · tu historia', 'I am from… I worked… Now I work…'),
    [['I am from {country}.', 'Soy de {countryEs}.'],
     ['I worked in a kitchen for two years.', 'Trabajé en una cocina por dos años.'],
     ['Now I work in a store.', 'Ahora trabajo en una tienda.'],
     ['I am learning English.', 'Estoy aprendiendo inglés.'],
     ['I want a better job.', 'Quiero un mejor trabajo.']],
    ['from', 'worked', 'now', 'learning', 'want'],
    { q: 'Alguien importante te pregunta quién eres. Tu historia va en este orden:', options: ['Solo quejas.', 'De dónde eres → qué hacías → qué haces → qué quieres.', 'Precios y tallas.'], correct: 1, why: 'Origen, pasado, presente, meta: la estructura de toda buena historia personal.' },
    'I am from {country}. Now I work in a store. I want a better job.',
    { q: 'Sin mirar: «quiero un mejor trabajo»', options: ['I want a better job.', 'I am a better job.', 'I worked a better job.'], correct: 0, why: '«I want…» — la estructura del día 2 sigue pagando.' },
    13, 60),
  D(22, 'Atender y vender: recomendar', 'La tienda, ya con confianza',
    'Ya atiendes en inglés. Hoy subes de nivel: recomiendas el producto correcto y el cliente se va contento — y comprando.',
    S('This one is… / I recommend…', 'I recommend this one. It is better.'),
    [['What do you recommend?', '¿Qué me recomienda?'],
     ['I recommend this one.', 'Le recomiendo este.'],
     ['This one is better and cheaper.', 'Este es mejor y más barato.'],
     ['It is very popular.', 'Es muy popular.'],
     ['You will love it.', 'Le va a encantar.']],
    ['recommend', 'better', 'cheaper', 'popular', 'love'],
    { q: 'El cliente no sabe cuál elegir. ¿Tu frase?', options: ['I recommend this one. It is better.', 'I do not understand.', 'That is all, thank you.'], correct: 0, why: 'Recomendar con una razón (mejor, más barato) es vender sin presionar.' },
    'I recommend this one.',
    { q: '«This one is better and cheaper» significa…', options: ['este es mejor y más barato', 'este es peor y más caro', 'este es el único'], correct: 0, why: 'Better = mejor; cheaper = más barato.' },
    12, 50),
  D(23, 'Negociar el precio', 'La negociación',
    '«Está muy caro», pero en inglés. Hoy negocias: escuchas la oferta, propones la tuya y cierras sin regalar tu trabajo.',
    S('I can do… / That works for me', 'I can do forty dollars.'),
    [['That is too expensive for me.', 'Eso es muy caro para mí.'],
     ['I can do forty dollars.', 'Puedo hacer cuarenta dólares.'],
     ['Can you do a better price?', '¿Puede hacer un mejor precio?'],
     ['That works for me.', 'Eso me funciona.'],
     ['We have a deal.', 'Tenemos un trato.']],
    ['expensive', 'price', 'better', 'works', 'deal'],
    { q: 'Te ofrecen $30 pero tu mínimo es $40. ¿Qué dices?', options: ['I can do forty dollars.', 'That is too expensive for me.', 'I need a different color.'], correct: 0, why: 'Contraoferta clara y tranquila: así se negocia.' },
    'I can do forty dollars. That works for me.',
    { q: '«We have a deal» significa…', options: ['tenemos un trato', 'no hay trato', 'mañana hablamos'], correct: 0, why: 'Deal = trato/acuerdo.' },
    12, 50),
  D(24, 'Pedir un aumento y mejores horas', 'La conversación importante',
    'La conversación que cambia tu salario. Hoy pides tu aumento con hechos: tu tiempo, tu trabajo y tus resultados, en inglés claro.',
    S('I have worked here… / I would like to talk about…', 'I would like to talk about my pay.'),
    [['I would like to talk about my pay.', 'Quisiera hablar de mi pago.'],
     ['I have worked here for one year.', 'He trabajado aquí por un año.'],
     ['I always finish my work on time.', 'Siempre termino mi trabajo a tiempo.'],
     ['My work is good and fast.', 'Mi trabajo es bueno y rápido.'],
     ['Can we talk about a raise?', '¿Podemos hablar de un aumento?']],
    ['pay', 'worked', 'always', 'raise', 'talk'],
    { q: 'Vas a pedir tu aumento. ¿Cómo empiezas?', options: ['I want a better job.', 'I would like to talk about my pay.', 'I worked in a kitchen for two years.'], correct: 1, why: 'Cortés y directo: abres la conversación sin pelearla.' },
    'I would like to talk about my pay. I have worked here for one year.',
    { q: '«Can we talk about a raise?» significa…', options: ['¿podemos hablar de un aumento?', '¿puedo irme temprano?', '¿puedo faltar mañana?'], correct: 0, why: 'Raise = aumento (de sueldo).' },
    13, 60),
  D(25, 'Clientes difíciles', 'El cliente molesto',
    'Un cliente levanta la voz. Quien mantiene la calma en inglés, gana. Hoy: escuchar, calmar, ofrecer solución y cerrar el problema.',
    S('I understand… / Let me…', 'I understand. Let me help you.'),
    [['I understand how you feel.', 'Entiendo cómo se siente.'],
     ['I am sorry about that.', 'Lo siento por eso.'],
     ['Let me check for you.', 'Déjeme revisar por usted.'],
     ['I can fix this today.', 'Puedo resolver esto hoy.'],
     ['Thank you for your patience.', 'Gracias por su paciencia.']],
    ['understand', 'feel', 'sorry', 'check', 'patience'],
    { q: 'El cliente está molesto y grita. Tu primera frase:', options: ['I am sorry about that.', 'I understand how you feel. Let me check for you.', 'Not my problem.'], correct: 1, why: 'Validar + actuar: baja la tensión y pone la solución en marcha.' },
    'I understand how you feel. I am sorry about that.',
    { q: '«Let me check for you» significa…', options: ['déjeme revisar por usted', 'págueme ahora', 'váyase, por favor'], correct: 0, why: 'Let me check = déjeme revisar.' },
    12, 50),
  D(26, 'Opiniones: estar de acuerdo (y no)', 'La conversación real',
    'Ya no solo resuelves: conversas. Hoy opinas, estás de acuerdo, no lo estás — con respeto — y das tus razones con «because».',
    S('I think… because…', 'I think it is good because it is fast.'),
    [['I think this is a good idea.', 'Creo que esta es una buena idea.'],
     ['I agree with you.', 'Estoy de acuerdo con usted.'],
     ['I do not agree, because it is expensive.', 'No estoy de acuerdo, porque es caro.'],
     ['In my opinion, this is better.', 'En mi opinión, esto es mejor.'],
     ['That is a good point.', 'Ese es un buen punto.']],
    ['think', 'agree', 'because', 'opinion', 'point'],
    { q: 'Tu compañero propone algo caro. No estás de acuerdo. ¿Qué dices?', options: ['I do not agree.', 'I do not agree, because it is expensive.', 'I agree with you.'], correct: 1, why: 'Opinión + because + razón: discrepar como adulto, en cualquier idioma.' },
    'I think this is a good idea. I agree with you.',
    { q: '«In my opinion» significa…', options: ['en mi opinión', 'en mi casa', 'en mi trabajo'], correct: 0, why: 'Opinion = opinión.' },
    12, 50),
  D(27, 'Planes y promesas: el futuro', 'Lo que viene',
    '«¿Qué vas a hacer?» — hoy hablas de mañana: tus planes, tus promesas de trabajo y tu próximo paso para ganar más.',
    S('I am going to… / I will…', 'I am going to study English every day.'),
    [['I am going to study every day.', 'Voy a estudiar todos los días.'],
     ['Tomorrow I will work early.', 'Mañana trabajaré temprano.'],
     ['I am going to look for a better job.', 'Voy a buscar un mejor trabajo.'],
     ['Next week I will talk to my boss.', 'La próxima semana hablaré con mi jefe.'],
     ['I will be ready.', 'Estaré listo.']],
    ['going to', 'tomorrow', 'will', 'next week', 'ready'],
    { q: 'Te preguntan por tus planes. ¿Qué respondes?', options: ['I am going to look for a better job.', 'Yesterday I went home.', 'I will be ready.'], correct: 0, why: '«I am going to…» = voy a…: la frase de todos los planes.' },
    'I am going to look for a better job.',
    { q: '«Next week I will talk to my boss» significa…', options: ['la próxima semana hablaré con mi jefe', 'ayer hablé con mi jefe', 'mi jefe es la semana'], correct: 0, why: 'Will + verbo = futuro.' },
    12, 50),
  D(28, 'La llamada importante', 'Todo por teléfono',
    'Suena el teléfono en el trabajo y es para ti: una oferta, una cita, una oportunidad. Hoy resuelves una llamada completa mezclando todo.',
    S('This is… / I am calling about…', 'I am calling about the job.'),
    [['Hello, this is {name} speaking.', 'Hola, habla {name}.'],
     ['I am calling about the job.', 'Llamo por el trabajo.'],
     ['Can we meet on Friday?', '¿Podemos vernos el viernes?'],
     ['Please send me the address.', 'Por favor envíeme la dirección.'],
     ['Thank you for calling.', 'Gracias por llamar.']],
    ['speaking', 'calling', 'meet', 'address', 'thank you'],
    { q: 'Contestas el teléfono del trabajo. ¿Cómo te presentas?', options: ['Hello, this is {name} speaking.', 'Can I take a message?', 'Silencio.'], correct: 0, why: '«This is {name} speaking» — así se contesta en inglés, siempre.' },
    'Hello, this is {name} speaking. I am calling about the job.',
    { q: '«Please send me the address» significa…', options: ['por favor envíeme la dirección', 'venga a mi casa', 'no tengo dirección'], correct: 0, why: 'Send me the address = envíeme la dirección.' },
    12, 50),
  D(29, 'Repaso general contra el reloj', 'La víspera',
    'Mañana es tu examen: una conversación real. Hoy repasas contra el reloj las frases que más dinero te pueden dar: cliente, jefe, pago, aumento.',
    S('Repaso total', 'How can I help you? I can finish it today.'),
    [['How can I help you today?', '¿Cómo puedo ayudarle hoy?'],
     ['I can finish it today.', 'Puedo terminarlo hoy.'],
     ['I would like to talk about my pay.', 'Quisiera hablar de mi pago.'],
     ['Can you speak slowly, please?', '¿Puede hablar despacio, por favor?'],
     ['I am going to look for a better job.', 'Voy a buscar un mejor trabajo.']],
    ['help', 'finish', 'pay', 'slowly', 'better job'],
    { q: 'Modo examen: el jefe pregunta si puedes terminar hoy. ¿Qué dices?', options: ['I can finish it today.', 'I am going to look for a better job.', 'I am finish today is.'], correct: 0, why: 'Directo y seguro: I can finish it today.' },
    'I would like to talk about my pay.',
    { q: 'La frase para pedir que hablen despacio es…', options: ['Can you speak slowly, please?', 'Speak fast, please.', 'What is slowly?'], correct: 0, why: 'Es tu red de seguridad en cualquier conversación: úsala sin vergüenza.' },
    12, 60),
  D(30, 'HITO FINAL · Tu conversación de 10 minutos', 'El mundo real',
    'Día 30. Sin guion: saludas, atiendes, cuentas tu historia, hablas con tu jefe y pides lo que mereces. Esto ya no es una lección: es tu nueva vida empezando.',
    S('Todo tu inglés, junto', 'Hello! I am {name}. I work here. I want a better future.'),
    [['Hello! How can I help you today?', '¡Hola! ¿Cómo puedo ayudarle hoy?'],
     ['I am from {country}. Now I work in New York.', 'Soy de {countryEs}. Ahora trabajo en Nueva York.'],
     ['I can finish it today.', 'Puedo terminarlo hoy.'],
     ['I would like to talk about my pay.', 'Quisiera hablar de mi pago.'],
     ['I am going to keep learning English.', 'Voy a seguir aprendiendo inglés.']],
    ['help', 'work', 'finish', 'pay', 'learning'],
    { q: 'Tu conversación final empieza con un cliente nuevo. Tu primera frase:', options: ['Hello! How can I help you today?', 'This is my first day.', 'No ice, please.'], correct: 0, why: 'Como el día 1, pero ahora es tuya: así se cierra el círculo de los 30 días.' },
    'Hello! How can I help you today? I am going to keep learning English.',
    { q: '«I am going to keep learning English» significa…', options: ['voy a seguir aprendiendo inglés', 'ya no quiero inglés', 'aprendí todo ya'], correct: 0, why: 'El día 30 no es el final: hablas, y sigues aprendiendo. Esa es la promesa real del curso.' },
    15, 100),
]);

/** Hitos hablados del reto: lo que el alumno ya puede HACER en voz alta en cada corte. */
export const MILESTONES = Object.freeze({
  7: 'Conversación de supervivencia completa: saludar, presentarte, precios, direcciones y despedida.',
  14: 'Hablar con tu jefe sin miedo: tareas, ayuda, tus horas y tu pago.',
  21: 'Contar tu historia: de dónde vienes, qué hacías, qué haces y qué quieres.',
  30: 'Conversación real de 10 minutos sin ayuda en los temas de tu vida.',
});

/** Lo que el alumno «ya debería saber» al llegar al día n (panel de presión): acumulado real del contenido. */
export function shouldKnow(n, days = DAYS) {
  const done = days.filter(d => d.n < n);
  return {
    days: done.length,
    phrases: done.reduce((t, d) => t + d.phrases.length, 0),
    structures: done.map(d => d.structure.name),
    conversations: done.map(d => d.title),
    milestone: MILESTONES[n - 1] || null,
  };
}

/** Personalización mínima y real (exigencia del auditor de diversión): las frases de presentación e historia
 * llevan {name}/{country}/{countryEs}; el perfil se guarda en el plan y, si falta, se usan los valores por
 * defecto — las llaves nunca llegan a pantalla. */
export const PROFILE_DEFAULTS = Object.freeze({ name: 'Alex', country: 'the Dominican Republic', countryEs: 'República Dominicana' });
export function personalizeText(text, profile) {
  const name = profile?.name?.trim() || PROFILE_DEFAULTS.name;
  const country = profile?.country?.trim() || PROFILE_DEFAULTS.country;
  const countryEs = profile?.countryEs?.trim() || PROFILE_DEFAULTS.countryEs;
  return String(text).replaceAll('{name}', name).replaceAll('{countryEs}', countryEs).replaceAll('{country}', country);
}
/** Copia del día con nombre/país aplicados a estructura, frases, decisión, voz y examen (índices intactos). */
export function personalizeDay(day, profile) {
  if (!day) return day;
  const t = (s) => personalizeText(s, profile);
  return { ...day, hook: t(day.hook),
    structure: { name: t(day.structure.name), pattern: t(day.structure.pattern) },
    phrases: day.phrases.map(([en, es]) => [t(en), t(es)]),
    decision: { ...day.decision, q: t(day.decision.q), options: day.decision.options.map(t), why: t(day.decision.why) },
    voice: t(day.voice),
    exam: { ...day.exam, q: t(day.exam.q), options: day.exam.options.map(t), why: t(day.exam.why) } };
}

/** El examen real del día: NUNCA una sola pregunta (auditor de diversión). Mezcla la pregunta de uso del día,
 * un significado y una recuperación de un día anterior; en los hitos son 5 preguntas que reciclan la semana.
 * Las opciones se barajan en el reproductor: ningún patrón de toques fijos aprueba por encima del azar.
 * resolveDay(n) permite pasar días ya personalizados; por defecto lee DAYS. */
export function examQuestions(day, resolveDay = (n) => DAYS[n - 1]) {
  const meaning = (src, idx, label) => {
    const len = src.phrases.length, i = ((idx % len) + len) % len;
    const [en, es] = src.phrases[i];
    const o1 = src.phrases[(i + 1) % len][1], o2 = src.phrases[(i + 2) % len][1];
    return { q: label + ' · ¿qué significa «' + en + '»?', options: [es, o1, o2], correct: 0, why: '«' + en + '» = «' + es + '».' };
  };
  const qs = [{ q: day.exam.q, options: [...day.exam.options], correct: day.exam.correct, why: day.exam.why },
    meaning(day, day.n, 'Significado')];
  if (MILESTONES[day.n]) {
    // Del más reciente al más viejo: si hay que cortar a 5, se cae el reciclaje más antiguo, nunca el de ayer.
    for (const s of [day.n - 1, day.n - 2, day.n - 4, day.n - 6]) {
      const src = resolveDay(s); if (src) qs.push(meaning(src, day.n + s, 'Hito · día ' + s));
    }
    return qs.slice(0, 5);
  }
  const prev = day.n > 1 ? resolveDay(day.n - 1) : day;
  qs.push(meaning(prev, day.n + 1, day.n > 1 ? 'Recuperación · día ' + prev.n : 'Recuperación de hoy'));
  return qs;
}

/* ——— Comparación de voz v2 (calibración 2026-12-10, corrección del fundador) ———
 * Causa raíz del «no me deja pasar» (medida, no a ojo):
 *  1) iOS Safari NO expone SpeechRecognition/webkitSpeechRecognition → en el iPhone nunca hay transcripción
 *     y TODO caía al respaldo por audio, mucho más estricto.
 *  2) Ese respaldo castigaba el habla natural de un alumno: bien dicha en 4,5 s con pausas daba 58 (< 70) y
 *     con voz suave 47; si decodeAudioData fallaba con el blob de Safari, rms/silence quedaban en sus valores
 *     «silencio» por defecto y la MISMA frase bien dicha daba 6.
 *  3) El modo palabras comparaba exacto: «jelo» por «hello» o «i'm» contra «i am» contaban como fallo total.
 * La v2 puntúa como un profesor justo: normalización fuerte, crédito difuso por palabra (distancia de edición
 * y equivalencias fonéticas del acento hispano), crédito parcial real, y en modo audio mide la voz EN VIVO
 * durante la grabación (el reproductor pasa metrics:'live'), con meseta de duración ancha y techo honesto 85. */

/** Contracciones equivalentes: lo dicho y lo escrito deben comparar igual (I'm = I am, gonna = going to…). */
const CONTRACTIONS = Object.freeze({
  "i'm": ['i', 'am'], "you're": ['you', 'are'], "we're": ['we', 'are'], "they're": ['they', 'are'],
  "he's": ['he', 'is'], "she's": ['she', 'is'], "it's": ['it', 'is'], "that's": ['that', 'is'],
  "what's": ['what', 'is'], "there's": ['there', 'is'], "here's": ['here', 'is'],
  "don't": ['do', 'not'], "doesn't": ['does', 'not'], "didn't": ['did', 'not'], "can't": ['can', 'not'],
  "couldn't": ['could', 'not'], "won't": ['will', 'not'], "wouldn't": ['would', 'not'],
  "isn't": ['is', 'not'], "aren't": ['are', 'not'], "wasn't": ['was', 'not'], "weren't": ['were', 'not'],
  "haven't": ['have', 'not'], "hasn't": ['has', 'not'],
  "i've": ['i', 'have'], "we've": ['we', 'have'], "you've": ['you', 'have'],
  "i'll": ['i', 'will'], "you'll": ['you', 'will'], "we'll": ['we', 'will'],
  "i'd": ['i', 'would'], "you'd": ['you', 'would'], "let's": ['let', 'us'],
  'gonna': ['going', 'to'], 'wanna': ['want', 'to'], 'gotta': ['got', 'to'],
});
/** Palabra de número ↔ cifra: «twenty five» y «25» son la misma palabra dicha. */
const NUMBER_WORDS = Object.freeze({ zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 });
const numberToWords = (n) => {
  const under20 = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
  const tens = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
  if (n < 20) return [under20[n]];
  if (n < 100) return n % 10 ? [tens[Math.floor(n / 10)], under20[n % 10]] : [tens[n / 10]];
  if (n < 1000) return [under20[Math.floor(n / 100)], 'hundred', ...(n % 100 ? numberToWords(n % 100) : [])];
  return [String(n)];
};

/** Normaliza texto para comparar voz: minúsculas, sin puntuación, contracciones expandidas y cifras en palabra. */
export function normalizeWords(s) {
  const raw = String(s || '').toLowerCase().replace(/[’‘]/g, "'").replace(/[^a-z0-9\s']/g, ' ').split(/\s+/).filter(Boolean);
  const out = [];
  for (const tok of raw) {
    if (CONTRACTIONS[tok]) { out.push(...CONTRACTIONS[tok]); continue; }
    const bare = tok.replace(/'/g, '');
    if (/^\d+$/.test(bare)) { out.push(...numberToWords(Number(bare))); continue; }
    out.push(bare);
  }
  return out;
}

/** Distancia de edición (Levenshtein) acotada: para el crédito difuso por palabra. */
function editDistance(a, b) {
  if (a === b) return 0;
  if (Math.abs(a.length - b.length) > 2) return 3;
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[b.length];
}

/** Clave de sonido «a oído hispano»: iguala lo que un hispanohablante dice y un reconocedor suele oír —
 *  b/v, th aproximada, ph→f, h inicial que cae («hello»≈«jelo» a oído del ASR), letras dobles y -ed final débil. */
function soundKey(w) {
  let k = String(w || '').replace(/[^a-z]/g, '');
  k = k.replace(/ph/g, 'f').replace(/v/g, 'b').replace(/th/g, 't').replace(/z/g, 's').replace(/qu/g, 'k');
  if (k.startsWith('j')) k = 'h' + k.slice(1);
  k = k.replace(/^h/, '').replace(/(.)\1+/g, '$1');
  if (k.length > 4 && k.endsWith('ed')) k = k.slice(0, -2);
  return k;
}

/** Crédito 0–1 de UNA palabra objetivo contra una dicha: exacta 1 · mismo sonido 0,85 · casi (edición ≤1) 0,7 ·
 *  parecida en palabra larga (edición ≤2) 0,5 · otra cosa 0. Las palabras cortas (<3) exigen exactitud. */
function wordCredit(want, got) {
  if (want === got) return 1;
  if (want.length < 3 || got.length < 2) return 0;
  if (soundKey(want) === soundKey(got)) return 0.85;
  const dist = editDistance(want, got);
  if (dist <= 1) return 0.7;
  if (dist <= 2 && want.length >= 6) return 0.5;
  return 0;
}

/**
 * Puntaje de voz APROXIMADO y 100% local (nunca sale del dispositivo). Devuelve también validVoice: si en el
 * intento se detectó voz real (palabras reconocidas o energía/ritmo de voz), para la regla de los 2 fallos.
 * · Modo 'words' (hay transcripción del propio dispositivo): crédito difuso por palabra + completitud.
 * · Modo 'audio' (sin transcripción — el caso normal en iPhone): duración en meseta ancha frente a la esperada,
 *   fracción con voz y energía, medidos EN VIVO por el reproductor (metrics:'live'); techo 85 por honestidad.
 * · Modo 'audio' con metrics:'none' (el equipo no pudo medir nada): beneficio de la duda acotado — solo si la
 *   grabación dura lo razonable y trae datos reales (bytes/s), porque un silencio «de la longitud correcta»
 *   no debe pasar ni siquiera aquí; si no, puntaje bajo.
 * Entrada: {transcript, target, seconds, rms, silence, metrics, blobBytes} → {score, mode, hits, missing, validVoice}.
 */
export function voiceScore({ transcript, target, seconds = 0, rms = 0, silence = 1, metrics = 'decode', blobBytes = 0 } = {}) {
  const want = normalizeWords(target);
  if (!want.length) return { score: 0, mode: 'none', hits: [], missing: [], validVoice: false };
  if (transcript != null && String(transcript).trim()) {
    const got = normalizeWords(transcript), pool = got.map((w, idx) => ({ w, idx, used: false }));
    const hits = [], missing = [];
    let credit = 0;
    for (const w of want) {
      let best = null, bestCredit = 0;
      for (const cand of pool) { if (cand.used) continue; const c = wordCredit(w, cand.w); if (c > bestCredit) { bestCredit = c; best = cand; } }
      if (best && bestCredit > 0) { best.used = true; credit += bestCredit; (bestCredit >= 0.5 ? hits : missing).push(w); }
      else missing.push(w);
    }
    const acc = credit / want.length;
    const completeness = Math.min(1, got.length / want.length);
    const bonus = completeness >= 0.9 ? 12 : completeness * 8;
    const rushed = seconds > 0 && seconds < want.length * 0.12 ? 10 : 0; // «decirlo» en menos de ~0,12 s/palabra no es articular
    const score = Math.max(0, Math.min(100, Math.round(acc * 88 + bonus - rushed)));
    return { score, mode: 'words', hits, missing, validVoice: got.length >= 2 || (got.length >= 1 && want.length <= 3) };
  }
  const expected = Math.max(1.2, want.length * 0.42); // ritmo natural aprox.: ~0,42 s por palabra
  if (metrics === 'none') {
    const ratio = seconds / expected;
    const bytesPerSec = seconds > 0 ? blobBytes / seconds : 0;
    const plausible = ratio >= 0.45 && ratio <= 2.6 && bytesPerSec >= 800; // grabación real, no silencio comprimido
    return { score: plausible ? 55 : 10, mode: 'audio', hits: [], missing: [], validVoice: plausible };
  }
  const ratio = seconds / expected;
  const voiced = Math.max(0, Math.min(1, 1 - silence)); // fracción de la grabación con voz (muestras sobre el suelo de ruido)
  let durationPts = 0;
  if (ratio > 0) {
    if (ratio >= 0.6 && ratio <= 2.1) durationPts = 42;                       // meseta: hablar despacio TAMBIÉN está bien
    else if (ratio < 0.6) durationPts = 42 * Math.max(0, (ratio - 0.25) / 0.35);
    else durationPts = 42 * Math.max(0, 1 - (ratio - 2.1) / 1.4);
  }
  const voiceFactor = voiced < 0.05 ? 0.15 : voiced < 0.12 ? 0.5 : 1; // un silencio «de la longitud correcta» no puntúa
  const voicePts = Math.min(1, voiced / 0.25) * 30;
  const energyPts = rms >= 0.02 ? 28 : rms >= 0.008 ? 18 : rms >= 0.003 ? 8 : 0;
  const score = Math.round(Math.min(85, durationPts * voiceFactor + voicePts + energyPts));
  return { score, mode: 'audio', hits: [], missing: [], validVoice: voiced >= 0.12 && rms >= 0.003 };
}

/** Resultado de un intento de voz: 'pass' (≥ umbral) · 'assisted' (falló pero lleva VOICE_ATTEMPTS_TO_PASS
 *  intentos con voz detectada en esta frase → pasa con ayuda y la frase queda en repaso prioritario) · 'retry'. */
export function voiceAttemptOutcome({ score = 0, validVoice = false, attempts = 0 } = {}) {
  if (score >= VOICE_PASS) return 'pass';
  if (validVoice && attempts >= VOICE_ATTEMPTS_TO_PASS) return 'assisted';
  return 'retry';
}

/** Presión adaptativa: segundos para decidir según el ritmo guardado (pace 0,7–1,6). Acierta rápido → aprieta
 *  un poco (×0,92); falla o agota el tiempo → da aire (×1,15). Nunca por debajo de 6 s ni por encima de 40 s. */
export function adaptiveSeconds(base, pace = 1) {
  const p = Math.min(1.6, Math.max(0.7, Number.isFinite(pace) ? pace : 1));
  return Math.round(Math.min(40, Math.max(6, base * p)));
}
export function nextPace(pace = 1, fastCorrect) {
  const p = Math.min(1.6, Math.max(0.7, Number.isFinite(pace) ? pace : 1));
  return Math.round(Math.min(1.6, Math.max(0.7, p * (fastCorrect ? 0.92 : 1.15))) * 100) / 100;
}

/** Tarjetas SRS que nacen al completar el día n: vuelven en n+1, n+3, n+7 y n+14 (tope 30 para el plan). */
export const srsCardsFor = (n) => SRS_INTERVALS.map(iv => ({ day: n, due: Math.min(30, n + iv), done: false }));

/** Estado del plan (solo lectura/escritura de PLAN_KEY en el storage dado; datos corruptos → estado vacío). */
export function readPlan(storage) {
  try {
    const v = JSON.parse(storage.getItem(PLAN_KEY) || 'null') || {};
    return { days: v.days && typeof v.days === 'object' ? v.days : {}, cards: Array.isArray(v.cards) ? v.cards : [], pace: Number.isFinite(v.pace) ? v.pace : 1, xp: Number.isFinite(v.xp) ? v.xp : 0, profile: v.profile && typeof v.profile === 'object' ? v.profile : null };
  } catch { return { days: {}, cards: [], pace: 1, xp: 0, profile: null }; }
}
export function writePlan(storage, plan) {
  try { storage.setItem(PLAN_KEY, JSON.stringify(plan)); return true; } catch { return false; }
}
/** Racha REAL de la ruta: días de calendario en que el alumno completó o repasó un día. Clave propia (no toca el plan). */
export const ACTIVITY_KEY = 'kelo-ganar-mas-activity-v1';
const dayKey = (now) => { const d = new Date(now); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
export function readActivity(storage) {
  try { const v = JSON.parse(storage.getItem(ACTIVITY_KEY) || 'null'); return Array.isArray(v) ? v.filter(s => /^\d{4}-\d{2}-\d{2}$/.test(s)) : []; } catch { return []; }
}
export function recordRouteActivity(storage, now = Date.now()) {
  try { const days = [...new Set([...readActivity(storage), dayKey(now)])].sort().slice(-400); storage.setItem(ACTIVITY_KEY, JSON.stringify(days)); return days; } catch { return []; }
}
/** Días seguidos hasta hoy (si hoy aún no practicó, cuenta hasta ayer: la racha sigue viva). 0 si no hay actividad. */
export function routeStreak(storage, now = Date.now()) {
  const set = new Set(readActivity(storage)); const d = new Date(now); d.setHours(12, 0, 0, 0);
  if (!set.has(dayKey(d))) d.setDate(d.getDate() - 1);
  let n = 0; while (set.has(dayKey(d)) && n < 400) { n++; d.setDate(d.getDate() - 1); }
  return n;
}
/** Día actual de la ruta: el primero no completado (1–30); 31 = ruta terminada. */
export function currentDay(plan) {
  for (let n = 1; n <= 30; n++) if (!plan?.days?.[n]?.done) return n;
  return 31;
}
/** Tarjetas SRS vencidas hoy: repasos de días ya completados cuya fecha llegó y aún no se han repasado. */
export function dueCards(plan, todayN) {
  /* ciclo 44: la frase que fallaste hablando (priority) va primero, no enterrada tras repasos viejos */
  return (plan?.cards || []).filter(c => !c.done && c.due <= todayN)
    .sort((a, b) => (b.priority ? 1 : 0) - (a.priority ? 1 : 0) || a.due - b.due || a.day - b.day);
}
