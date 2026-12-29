// «Inglés para Ganar Más» — PERSONALIZACIÓN POR OFICIO.
// Capa ligera de datos: 1 frase extra útil por oficio en la Semana 1 (días 1–7)
// y una réplica natural adaptada para la conversación final de cada día.
// No reescribe DAYS; se monta encima y guarda la elección en localStorage.

export const OFICIO_KEY = 'kelo-ganar-mas-oficio-v1';

export const OFICIOS = Object.freeze([
  { id: 'construccion', label: 'Construcción', emoji: '🛠️', short: 'Construcción' },
  { id: 'restaurante', label: 'Restaurante', emoji: '🍽️', short: 'Restaurante' },
  { id: 'delivery', label: 'Delivery', emoji: '🚲', short: 'Delivery' },
  { id: 'limpieza', label: 'Limpieza', emoji: '✨', short: 'Limpieza' },
  { id: 'tienda', label: 'Tienda', emoji: '🏪', short: 'Tienda' },
  { id: 'cuidado', label: 'Cuidado de niños', emoji: '🧸', short: 'Cuidado de niños' },
  { id: 'otro', label: 'Otro', emoji: '💼', short: 'Otro trabajo' },
]);

/** Frase extra útil por oficio para la Semana 1 (días 1–7) + línea opcional de conversación. */
export const OFICIO_DAYS = Object.freeze({
  construccion: {
    1: { phrase: ['Where do I start today?', '¿Dónde empiezo hoy?'], prompt: 'Good morning! Ready for the site?', promptEs: '¡Buenos días! ¿Listo para la obra?', reply: 'Yes, where do I start today?', replyEs: 'Sí, ¿dónde empiezo hoy?' },
    2: { phrase: ['I work in construction.', 'Trabajo en construcción.'], prompt: 'Nice to meet you. What do you do?', promptEs: 'Mucho gusto. ¿En qué trabajas?', reply: 'I work in construction.', replyEs: 'Trabajo en construcción.' },
    3: { phrase: ['We need ten more boards.', 'Necesitamos diez tablas más.'], prompt: 'How many boards do we need?', promptEs: '¿Cuántas tablas necesitamos?', reply: 'We need ten more boards.', replyEs: 'Necesitamos diez tablas más.' },
    4: { phrase: ['Please pass me the hammer.', 'Por favor, pásame el martillo.'], prompt: 'What tool do you need?', promptEs: '¿Qué herramienta necesitas?', reply: 'Please pass me the hammer.', replyEs: 'Por favor, pásame el martillo.' },
    5: { phrase: ['Where is the main entrance?', '¿Dónde está la entrada principal?'], prompt: 'Can I help you find the site?', promptEs: '¿Te ayudo a encontrar la obra?', reply: 'Where is the main entrance?', replyEs: '¿Dónde está la entrada principal?' },
    6: { phrase: ['We start at seven in the morning.', 'Empezamos a las siete de la mañana.'], prompt: 'What time do we start tomorrow?', promptEs: '¿A qué hora empezamos mañana?', reply: 'We start at seven in the morning.', replyEs: 'Empezamos a las siete de la mañana.' },
    7: { phrase: ['The job is finished and safe.', 'El trabajo está terminado y seguro.'], prompt: 'How is the work going?', promptEs: '¿Cómo va el trabajo?', reply: 'The job is finished and safe.', replyEs: 'El trabajo está terminado y seguro.' },
  },
  restaurante: {
    1: { phrase: ['Table for two, please follow me.', 'Mesa para dos, por favor sígame.'], prompt: 'Hi, do you have a table for two?', promptEs: 'Hola, ¿tienen mesa para dos?', reply: 'Table for two, please follow me.', replyEs: 'Mesa para dos, por favor sígame.' },
    2: { phrase: ['I work in the kitchen.', 'Trabajo en la cocina.'], prompt: 'Welcome to the team! Where do you work?', promptEs: '¡Bienvenido al equipo! ¿Dónde trabajas?', reply: 'I work in the kitchen.', replyEs: 'Trabajo en la cocina.' },
    3: { phrase: ['Your total is twenty-four dollars.', 'Su total es veinticuatro dólares.'], prompt: 'How much is the check?', promptEs: '¿Cuánto es la cuenta?', reply: 'Your total is twenty-four dollars.', replyEs: 'Su total es veinticuatro dólares.' },
    4: { phrase: ['Would you like water or coffee?', '¿Le gustaría agua o café?'], prompt: 'Can I order a drink?', promptEs: '¿Puedo pedir una bebida?', reply: 'Would you like water or coffee?', replyEs: '¿Le gustaría agua o café?' },
    5: { phrase: ['The restroom is down the hall.', 'El baño está al fondo del pasillo.'], prompt: 'Excuse me, where is the restroom?', promptEs: 'Disculpe, ¿dónde está el baño?', reply: 'The restroom is down the hall.', replyEs: 'El baño está al fondo del pasillo.' },
    6: { phrase: ['My shift ends at ten tonight.', 'Mi turno termina a las diez esta noche.'], prompt: 'When does your shift end?', promptEs: '¿Cuándo termina tu turno?', reply: 'My shift ends at ten tonight.', replyEs: 'Mi turno termina a las diez esta noche.' },
    7: { phrase: ['Enjoy your meal, let me know if you need anything.', 'Disfrute su comida, avíseme si necesita algo.'], prompt: 'Thank you so much for the food!', promptEs: '¡Muchas gracias por la comida!', reply: 'Enjoy your meal, let me know if you need anything.', replyEs: 'Disfrute su comida, avíseme si necesita algo.' },
  },
  delivery: {
    1: { phrase: ['Hello, I have your delivery.', 'Hola, tengo su entrega.'], prompt: 'Hi, who is it?', promptEs: 'Hola, ¿quién es?', reply: 'Hello, I have your delivery.', replyEs: 'Hola, tengo su entrega.' },
    2: { phrase: ['I am your delivery driver.', 'Soy su repartidor.'], prompt: 'Are you with the order?', promptEs: '¿Viene con el pedido?', reply: 'I am your delivery driver.', replyEs: 'Soy su repartidor.' },
    3: { phrase: ['Apartment four B, right?', 'Apartamento cuatro B, ¿verdad?'], prompt: 'Did you find the building?', promptEs: '¿Encontró el edificio?', reply: 'Apartment four B, right?', replyEs: 'Apartamento cuatro B, ¿verdad?' },
    4: { phrase: ['Here is your food, still hot.', 'Aquí está su comida, todavía caliente.'], prompt: 'Oh great, thank you!', promptEs: '¡Qué bien, gracias!', reply: 'Here is your food, still hot.', replyEs: 'Aquí está su comida, todavía caliente.' },
    5: { phrase: ['Is the entrance on the corner?', '¿La entrada está en la esquina?'], prompt: 'Call me if you cannot find the door.', promptEs: 'Llámame si no encuentras la puerta.', reply: 'Is the entrance on the corner?', replyEs: '¿La entrada está en la esquina?' },
    6: { phrase: ['I will be there in five minutes.', 'Estaré ahí en cinco minutos.'], prompt: 'How far away are you?', promptEs: '¿Qué tan lejos está?', reply: 'I will be there in five minutes.', replyEs: 'Estaré ahí en cinco minutos.' },
    7: { phrase: ['Have a great day, thank you!', '¡Que tenga un gran día, gracias!'], prompt: 'Thanks for coming so fast!', promptEs: '¡Gracias por llegar tan rápido!', reply: 'Have a great day, thank you!', replyEs: '¡Que tenga un gran día, gracias!' },
  },
  limpieza: {
    1: { phrase: ['Hello, I am here to clean.', 'Hola, estoy aquí para limpiar.'], prompt: 'Good morning! Come on in.', promptEs: '¡Buenos días! Pase.', reply: 'Hello, I am here to clean.', replyEs: 'Hola, estoy aquí para limpiar.' },
    2: { phrase: ['I work in cleaning services.', 'Trabajo en servicios de limpieza.'], prompt: 'Nice to meet you. What is your job?', promptEs: 'Mucho gusto. ¿Cuál es tu trabajo?', reply: 'I work in cleaning services.', replyEs: 'Trabajo en servicios de limpieza.' },
    3: { phrase: ['There are three rooms to clean.', 'Hay tres cuartos para limpiar.'], prompt: 'How many rooms are on the list?', promptEs: '¿Cuántos cuartos hay en la lista?', reply: 'There are three rooms to clean.', replyEs: 'Hay tres cuartos para limpiar.' },
    4: { phrase: ['Do you need the kitchen cleaned too?', '¿Necesita que limpie la cocina también?'], prompt: 'Please start in the living room.', promptEs: 'Por favor empieza en la sala.', reply: 'Do you need the kitchen cleaned too?', replyEs: '¿Necesita que limpie la cocina también?' },
    5: { phrase: ['Where are the cleaning supplies?', '¿Dónde están los productos de limpieza?'], prompt: 'Let me know if you need anything.', promptEs: 'Avísame si necesitas algo.', reply: 'Where are the cleaning supplies?', replyEs: '¿Dónde están los productos de limpieza?' },
    6: { phrase: ['I finish at three in the afternoon.', 'Termino a las tres de la tarde.'], prompt: 'What time will you finish today?', promptEs: '¿A qué hora terminas hoy?', reply: 'I finish at three in the afternoon.', replyEs: 'Termino a las tres de la tarde.' },
    7: { phrase: ['Everything is clean and ready.', 'Todo está limpio y listo.'], prompt: 'How does the office look?', promptEs: '¿Cómo quedó la oficina?', reply: 'Everything is clean and ready.', replyEs: 'Todo está limpio y listo.' },
  },
  tienda: {
    1: { phrase: ['Welcome! Let me know if you need help.', '¡Bienvenido! Avíseme si necesita ayuda.'], prompt: 'Hi, I am just looking around.', promptEs: 'Hola, solo estoy mirando.', reply: 'Welcome! Let me know if you need help.', replyEs: '¡Bienvenido! Avíseme si necesita ayuda.' },
    2: { phrase: ['I work at the front counter.', 'Trabajo en el mostrador.'], prompt: 'Where are you working today?', promptEs: '¿Dónde trabajas hoy?', reply: 'I work at the front counter.', replyEs: 'Trabajo en el mostrador.' },
    3: { phrase: ['It is fifteen dollars with tax.', 'Son quince dólares con impuesto.'], prompt: 'How much is this with tax?', promptEs: '¿Cuánto es esto con impuesto?', reply: 'It is fifteen dollars with tax.', replyEs: 'Son quince dólares con impuesto.' },
    4: { phrase: ['Would you like a bag for that?', '¿Quiere una bolsa para eso?'], prompt: 'Here is my card.', promptEs: 'Aquí está mi tarjeta.', reply: 'Would you like a bag for that?', replyEs: '¿Quiere una bolsa para eso?' },
    5: { phrase: ['It is in aisle three, on the left.', 'Está en el pasillo tres, a la izquierda.'], prompt: 'Excuse me, where is the coffee?', promptEs: 'Disculpe, ¿dónde está el café?', reply: 'It is in aisle three, on the left.', replyEs: 'Está en el pasillo tres, a la izquierda.' },
    6: { phrase: ['We close at nine every night.', 'Cerramos a las nueve cada noche.'], prompt: 'What time do you close?', promptEs: '¿A qué hora cierran?', reply: 'We close at nine every night.', replyEs: 'Cerramos a las nueve cada noche.' },
    7: { phrase: ['Thank you for shopping with us!', '¡Gracias por comprar con nosotros!'], prompt: 'You were very helpful, thanks!', promptEs: '¡Fuiste muy amable, gracias!', reply: 'Thank you for shopping with us!', replyEs: '¡Gracias por comprar con nosotros!' },
  },
  cuidado: {
    1: { phrase: ['Good morning! How is the baby today?', '¡Buenos días! ¿Cómo está el bebé hoy?'], prompt: 'Hi! Thanks for coming on time.', promptEs: '¡Hola! Gracias por llegar a tiempo.', reply: 'Good morning! How is the baby today?', replyEs: '¡Buenos días! ¿Cómo está el bebé hoy?' },
    2: { phrase: ['I take care of children.', 'Cuido niños.'], prompt: 'Nice to meet you. What do you do?', promptEs: 'Mucho gusto. ¿A qué te dedicas?', reply: 'I take care of children.', replyEs: 'Cuido niños.' },
    3: { phrase: ['Snack time is at three o clock.', 'La merienda es a las tres en punto.'], prompt: 'When is snack time?', promptEs: '¿Cuándo es la hora de la merienda?', reply: 'Snack time is at three o clock.', replyEs: 'La merienda es a las tres en punto.' },
    4: { phrase: ['He ate all his lunch today.', 'Hoy se comió todo su almuerzo.'], prompt: 'Did he eat well today?', promptEs: '¿Comió bien hoy?', reply: 'He ate all his lunch today.', replyEs: 'Hoy se comió todo su almuerzo.' },
    5: { phrase: ['We are going to the park nearby.', 'Vamos al parque de aquí cerca.'], prompt: 'Where are you taking the kids?', promptEs: '¿A dónde llevas a los niños?', reply: 'We are going to the park nearby.', replyEs: 'Vamos al parque de aquí cerca.' },
    6: { phrase: ['I can stay until six tonight.', 'Me puedo quedar hasta las seis hoy.'], prompt: 'Can you stay a little later?', promptEs: '¿Te puedes quedar un poco más tarde?', reply: 'I can stay until six tonight.', replyEs: 'Me puedo quedar hasta las seis hoy.' },
    7: { phrase: ['She had a great day and took a nap.', 'Tuvo un gran día y durmió su siesta.'], prompt: 'How was her day?', promptEs: '¿Cómo estuvo su día?', reply: 'She had a great day and took a nap.', replyEs: 'Tuvo un gran día y durmió su siesta.' },
  },
  otro: {
    1: { phrase: ['Hello, nice to meet you.', 'Hola, mucho gusto en conocerle.'], prompt: 'Good morning! How are you?', promptEs: '¡Buenos días! ¿Cómo estás?', reply: 'Hello, nice to meet you.', replyEs: 'Hola, mucho gusto en conocerle.' },
    2: { phrase: ['I am ready to learn and help.', 'Estoy listo para aprender y ayudar.'], prompt: 'Welcome! Are you ready to start?', promptEs: '¡Bienvenido! ¿Listo para empezar?', reply: 'I am ready to learn and help.', replyEs: 'Estoy listo para aprender y ayudar.' },
    3: { phrase: ['Can you repeat the number, please?', '¿Puede repetir el número, por favor?'], prompt: 'The total is forty-five.', promptEs: 'El total es cuarenta y cinco.', reply: 'Can you repeat the number, please?', replyEs: '¿Puede repetir el número, por favor?' },
    4: { phrase: ['Thank you, I appreciate your help.', 'Gracias, agradezco su ayuda.'], prompt: 'Here you go, all set!', promptEs: 'Aquí tiene, ¡todo listo!', reply: 'Thank you, I appreciate your help.', replyEs: 'Gracias, agradezco su ayuda.' },
    5: { phrase: ['Could you show me on the map?', '¿Podría mostrarme en el mapa?'], prompt: 'Go two blocks and turn right.', promptEs: 'Camina dos cuadras y dobla a la derecha.', reply: 'Could you show me on the map?', replyEs: '¿Podría mostrarme en el mapa?' },
    6: { phrase: ['I will be on time tomorrow.', 'Llegaré a tiempo mañana.'], prompt: 'See you tomorrow morning!', promptEs: '¡Nos vemos mañana por la mañana!', reply: 'I will be on time tomorrow.', replyEs: 'Llegaré a tiempo mañana.' },
    7: { phrase: ['Thank you for your patience.', 'Gracias por su paciencia.'], prompt: 'You did a great job this week!', promptEs: '¡Hiciste un gran trabajo esta semana!', reply: 'Thank you for your patience.', replyEs: 'Gracias por su paciencia.' },
  },
});

export function oficioById(id) {
  return OFICIOS.find(o => o.id === id) || null;
}

export function readOficio(storage) {
  try {
    const id = storage?.getItem?.(OFICIO_KEY);
    return oficioById(id) ? id : null;
  } catch { return null; }
}

export function writeOficio(storage, id) {
  if (!oficioById(id)) return false;
  try { storage?.setItem?.(OFICIO_KEY, id); return true; } catch { return false; }
}

export function oficioExtraForDay(oficioId, dayNum) {
  const row = OFICIO_DAYS[oficioId]?.[dayNum];
  return row ? { ...row, oficio: oficioById(oficioId) } : null;
}
