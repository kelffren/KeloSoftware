// KeloLingo · content.mjs
// Currículo COMPLETO y ORIGINAL de KELO para KeloLingo (ruta destino en el repo: site/lingo/content.mjs).
//
// Qué es: las especificaciones de cada lección (palabras y frases reales del día a día
// de un neoyorquino, con fonética española legible) y los constructores deterministas
// que convierten cada especificación en 10 ejercicios jugables de 9 tipos distintos.
//
// Por qué así: el contenido anterior de KeloLingo tenía 42 retos de solo 2 tipos
// (SELECT/ASSIST). Aquí cada lección genera siempre los mismos ejercicios (mismo id,
// mismas opciones) para que el progreso guardado en localStorage nunca se rompa.
//
// Metodología KELO: cero jerga gramatical, lenguaje cotidiano desde cero, escenas de
// Nueva York (Bronx, subway, deli, trabajo, renta, farmacia). Todo el texto es propio.
// Sin dependencias. Se puede importar en Node para pruebas y en el navegador.

/** Hash determinista de un texto (para barajar sin romper la persistencia). */
function hash(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0);
}

/** Baraja una copia de `items` con una semilla de texto: mismo resultado siempre. */
function shuffled(items, seed) {
  const arr = [...items];
  let s = hash(seed) || 1;
  const rnd = () => { s = (Math.imul(s, 1103515245) + 12345) & 0x7fffffff; return s / 0x7fffffff; };
  for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; }
  return arr;
}

/** Normaliza una respuesta escrita: minúsculas, sin puntuación final ni espacios extra. */
export function normalizeAnswer(text) {
  return String(text || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[-‐‑–]/g, ' ').replace(/[’‘]/g, "'")
    .replace(/[¿?¡!.,;:'"]/g, '').replace(/\s+/g, ' ').trim();
}

// ---------------------------------------------------------------------------
// Especificaciones de lecciones. Formato compacto:
//   w: [inglés, español, fonética legible]  ·  p: [frase EN, frase ES, fonética]
// ---------------------------------------------------------------------------

const U = (id, title, desc, lessons, level = 'A1') => ({ id, title, desc, lessons, level });
const L = (id, title, scene, tip, w, p) => ({
  id, title, scene, tip,
  words: w.map(([en, es, fon]) => ({ en, es, fon })),
  phrases: p.map(([en, es, fon]) => ({ en, es, fon })),
});

export const CURRICULUM = [
  U('u1', 'Unidad 1 · Saludos y presentarte', 'Lo primero que dices cada mañana en Nueva York', [
    L('u1l1', 'Saludos del día', 'La bodega de la esquina, 7:00 a. m.',
      'En Nueva York todo empieza con un saludo corto. Di «good morning» antes de pedir cualquier cosa: abre todas las puertas.',
      [['good morning', 'buenos días', 'gud MÓR-ning'], ['good afternoon', 'buenas tardes', 'gud af-ter-NÚN'], ['good evening', 'buenas noches (al llegar)', 'gud ÍV-ning'], ['good night', 'buenas noches (al irte)', 'gud NÁIT'], ['hello', 'hola', 'je-LÓU'], ['hi', 'hola (entre amigos)', 'JÁI'], ['hey', 'oye / hola', 'JÉI'], ['bye', 'adiós', 'BÁI']],
      [['Good morning, how are you?', 'Buenos días, ¿cómo estás?', 'gud MÓR-ning, jau ar YU'], ['I am fine, thank you', 'Estoy bien, gracias', 'ai am FÁIN, zank YU'], ['See you tomorrow', 'Hasta mañana', 'si yu tu-MÓ-rou']]),
    L('u1l2', '¿Cómo te llamas?', 'Tu primer día en el trabajo nuevo',
      'Para presentarte solo necesitas dos piezas: «My name is…» y tu nombre. Sin vueltas.',
      [['my name is', 'mi nombre es / me llamo', 'mai NÉIM is'], ['your name', 'tu nombre', 'yor NÉIM'], ['what is your name', '¿cómo te llamas?', 'juat is yor NÉIM'], ['nice to meet you', 'mucho gusto', 'náis tu MIT yu'], ['me too', 'yo también / igualmente', 'mi TU'], ['sir', 'señor', 'SER'], ['madam', 'señora', 'MÁ-dam'], ['friend', 'amigo', 'FREND']],
      [['My name is Carlos', 'Me llamo Carlos', 'mai NÉIM is KÁR-los'], ['What is your name?', '¿Cómo te llamas?', 'juat is yor NÉIM'], ['Nice to meet you', 'Mucho gusto', 'náis tu MIT yu']]),
    L('u1l3', 'De dónde eres', 'Conversación en la barbería del Bronx',
      'La pregunta que más vas a escuchar: «Where are you from?». Respóndela con orgullo y en una sola frase.',
      [['where are you from', '¿de dónde eres?', 'juer ar yu FROM'], ['I am from', 'yo soy de', 'ai am FROM'], ['I live in', 'yo vivo en', 'ai LIV in'], ['the Bronx', 'el Bronx', 'da BRONKS'], ['New York', 'Nueva York', 'niu YORK'], ['here', 'aquí', 'JÍAR'], ['there', 'allá / allí', 'DÉAR'], ['country', 'país', 'KÁN-tri']],
      [['Where are you from?', '¿De dónde eres?', 'juer ar yu FROM'], ['I am from the Dominican Republic', 'Soy de República Dominicana', 'ai am from da do-MÍ-ni-kan ri-PÁ-blik'], ['I live in the Bronx', 'Vivo en el Bronx', 'ai LIV in da BRONKS']]),
    L('u1l4', 'Cortesía que abre puertas', 'Atendiendo a tu primer cliente',
      '«Please», «thank you» y «excuse me» son gratis y cambian cómo te trata la gente. Úsalos siempre.',
      [['please', 'por favor', 'PLIS'], ['thank you', 'gracias', 'zank YU'], ['you are welcome', 'de nada', 'yu ar UÉL-kom'], ['excuse me', 'disculpe / permiso', 'ex-KIÚS mi'], ['sorry', 'perdón / lo siento', 'SÓ-ri'], ['yes', 'sí', 'YES'], ['no', 'no', 'NÓU'], ['okay', 'está bien / vale', 'ou-KÉI']],
      [['Thank you very much', 'Muchas gracias', 'zank YU VÉ-ri mach'], ['Excuse me, please', 'Disculpe, por favor', 'ex-KIÚS mi, PLIS'], ['You are welcome', 'De nada', 'yu ar UÉL-kom']]),
  ]),
  U('u2', 'Unidad 2 · En la calle y el subway', 'Moverte por la ciudad sin miedo y sin perderte', [
    L('u2l1', 'Direcciones básicas', 'Perdido en Grand Concourse',
      'Left, right, straight: tres palabras y ya nadie te pierde en esta ciudad.',
      [['left', 'izquierda', 'LEFT'], ['right', 'derecha', 'RÁIT'], ['straight', 'derecho / recto', 'STRÉIT'], ['street', 'calle', 'STRIT'], ['avenue', 'avenida', 'Á-ve-niu'], ['corner', 'esquina', 'KÓR-ner'], ['block', 'cuadra / manzana', 'BLOK'], ['near', 'cerca', 'NÍAR']],
      [['Turn left at the corner', 'Dobla a la izquierda en la esquina', 'tern LEFT at da KÓR-ner'], ['Go straight two blocks', 'Sigue derecho dos cuadras', 'gou STRÉIT tu BLOKS'], ['It is near here', 'Está cerca de aquí', 'it is NÍAR JÍAR']]),
    L('u2l2', 'El subway', 'Estación de la 149 y Grand Concourse',
      'El subway es tu carro en Nueva York. Aprende estas palabras y viajas como un local.',
      [['train', 'tren', 'TRÉIN'], ['station', 'estación', 'STÉI-shon'], ['ticket', 'boleto / tarjeta', 'TÍ-ket'], ['card', 'tarjeta', 'KARD'], ['line', 'línea (del tren)', 'LÁIN'], ['downtown', 'hacia el centro', 'dáun-TÁUN'], ['uptown', 'hacia arriba / el norte', 'ap-TÁUN'], ['transfer', 'transbordo / cambio de tren', 'TRÁNS-fer']],
      [['Where is the train station?', '¿Dónde está la estación del tren?', 'juer is da TRÉIN STÉI-shon'], ['I need a card for the train', 'Necesito una tarjeta para el tren', 'ai NID a KARD for da TRÉIN'], ['Take the downtown train', 'Toma el tren hacia el centro', 'téik da dáun-TÁUN TRÉIN']]),
    L('u2l3', 'Preguntar y ubicarte', 'Preguntando a un policía en Manhattan',
      '«Where is…?» es la llave de la ciudad. Pregunta sin pena: todo el mundo se ha perdido aquí.',
      [['where is', '¿dónde está?', 'juer IS'], ['how do I get to', '¿cómo llego a…?', 'jau du ai GET tu'], ['far', 'lejos', 'FAR'], ['close', 'cerca', 'KLÓUS'], ['next to', 'al lado de', 'NEXT tu'], ['in front of', 'enfrente de', 'in FRONT ov'], ['behind', 'detrás de', 'bi-JÁIND'], ['between', 'entre', 'bi-TUÍN']],
      [['Where is the pharmacy?', '¿Dónde está la farmacia?', 'juer is da FÁR-ma-si'], ['How do I get to the hospital?', '¿Cómo llego al hospital?', 'jau du ai GET tu da JÓS-pi-tal'], ['The store is next to the bank', 'La tienda está al lado del banco', 'da STOR is NEXT tu da BANK']]),
    L('u2l4', 'Lugares de la ciudad', 'Un sábado conociendo tu barrio',
      'Bank, pharmacy, school, hospital: los lugares de tu vida diaria, en inglés desde hoy.',
      [['bank', 'banco', 'BANK'], ['pharmacy', 'farmacia', 'FÁR-ma-si'], ['school', 'escuela', 'SKUL'], ['hospital', 'hospital', 'JÓS-pi-tal'], ['store', 'tienda', 'STOR'], ['market', 'mercado', 'MÁR-ket'], ['park', 'parque', 'PARK'], ['church', 'iglesia', 'CHERCH']],
      [['The bank is on this street', 'El banco está en esta calle', 'da BANK is on dis STRIT'], ['I work near the park', 'Trabajo cerca del parque', 'ai UORK NÍAR da PARK'], ['The school is behind the church', 'La escuela está detrás de la iglesia', 'da SKUL is bi-JÁIND da CHERCH']]),
  ]),
  U('u3', 'Unidad 3 · Pedir y comprar', 'Del deli a la tienda: pide, pregunta el precio y paga sin señas', [
    L('u3l1', 'En el deli', 'Tu bodega de siempre, pidiendo desayuno',
      '«Can I have…?» es la forma amable de pedir. Suena mejor que señalar con el dedo.',
      [['can I have', '¿me das…? / ¿puedo tener…?', 'kan ai JAV'], ['coffee', 'café', 'KÓ-fi'], ['sandwich', 'sándwich', 'SÁND-uich'], ['eggs', 'huevos', 'EGS'], ['cheese', 'queso', 'CHIS'], ['bread', 'pan', 'BRED'], ['milk', 'leche', 'MILK'], ['sugar', 'azúcar', 'SHÚ-gar']],
      [['Can I have a coffee, please?', '¿Me das un café, por favor?', 'kan ai JAV a KÓ-fi, PLIS'], ['A sandwich with cheese', 'Un sándwich con queso', 'a SÁND-uich uiz CHIS'], ['Coffee with milk and sugar', 'Café con leche y azúcar', 'KÓ-fi uiz MILK and SHÚ-gar']]),
    L('u3l2', 'Precios y tallas', 'Comprando tenis en Fordham Road',
      '«How much is it?» y tu talla: con eso compras en cualquier tienda de la ciudad.',
      [['how much is it', '¿cuánto cuesta?', 'jau MACH is it'], ['price', 'precio', 'PRÁIS'], ['cheap', 'barato', 'CHIP'], ['expensive', 'caro', 'ex-PÉN-siv'], ['size', 'talla / tamaño', 'SÁIS'], ['medium', 'mediano', 'MÍ-diom'], ['large', 'grande', 'LARCH'], ['small', 'pequeño', 'SMOL']],
      [['How much is it?', '¿Cuánto cuesta?', 'jau MACH is it'], ['Do you have a medium?', '¿Tienes un mediano?', 'du yu JAV a MÍ-diom'], ['This one is too expensive', 'Este es demasiado caro', 'dis uan is TU ex-PÉN-siv']]),
    L('u3l3', 'Pagar y el cambio', 'En la caja de la tienda',
      'Cash or card: escucha la pregunta antes de sacar el dinero y la conversación fluye.',
      [['cash', 'efectivo', 'KASH'], ['card', 'tarjeta', 'KARD'], ['change', 'cambio / vuelto', 'CHÉINCH'], ['receipt', 'recibo', 'ri-SÍT'], ['total', 'total', 'TÓU-tal'], ['dollar', 'dólar', 'DÓ-lar'], ['cents', 'centavos', 'SENTS'], ['pay', 'pagar', 'PÉI']],
      [['Can I pay with card?', '¿Puedo pagar con tarjeta?', 'kan ai PÉI uiz KARD'], ['Keep the change', 'Quédate con el cambio', 'kip da CHÉINCH'], ['Can I have the receipt, please?', '¿Me das el recibo, por favor?', 'kan ai JAV da ri-SÍT, PLIS']]),
    L('u3l4', 'En el supermercado', 'Compra de la semana con tu familia',
      'Chicken, rice, beans: la compra de la casa, pedida en inglés sin dar vueltas.',
      [['chicken', 'pollo', 'CHÍ-ken'], ['rice', 'arroz', 'RÁIS'], ['beans', 'habichuelas / frijoles', 'BINS'], ['water', 'agua', 'UÓ-ter'], ['fruit', 'fruta', 'FRUT'], ['bag', 'bolsa / funda', 'BAG'], ['cart', 'carrito de compra', 'KART'], ['list', 'lista', 'LIST']],
      [['I need chicken and rice', 'Necesito pollo y arroz', 'ai NID CHÍ-ken and RÁIS'], ['Where is the water?', '¿Dónde está el agua?', 'juer is da UÓ-ter'], ['Put it in the bag, please', 'Ponlo en la bolsa, por favor', 'put it in da BAG, PLIS']]),
  ]),
  U('u4', 'Unidad 4 · Trabajo y dinero', 'El inglés que se convierte en mejor sueldo', [
    L('u4l1', 'Buscar trabajo', 'Leyendo un anuncio en la ventana de un restaurante',
      '«I am looking for a job» — dilo con seguridad. Esta unidad es dinero directo.',
      [['job', 'trabajo / empleo', 'YOB'], ['work', 'trabajo / trabajar', 'UORK'], ['I am looking for', 'estoy buscando', 'ai am LÚ-king for'], ['experience', 'experiencia', 'ex-PÍ-riens'], ['full time', 'tiempo completo', 'FUL TÁIM'], ['part time', 'medio tiempo', 'PART TÁIM'], ['manager', 'gerente / encargado', 'MÁ-na-yer'], ['apply', 'aplicar / solicitar', 'a-PLÁI']],
      [['I am looking for a job', 'Estoy buscando trabajo', 'ai am LÚ-king for a YOB'], ['I have experience', 'Tengo experiencia', 'ai JAV ex-PÍ-riens'], ['Is this job full time?', '¿Este trabajo es tiempo completo?', 'is dis YOB FUL TÁIM']]),
    L('u4l2', 'En el trabajo', 'Tu turno en la cocina de un restaurante',
      'Ready, busy, help: el idioma real de un turno en Nueva York.',
      [['ready', 'listo', 'RÉ-di'], ['busy', 'ocupado', 'BÍ-si'], ['help', 'ayuda / ayudar', 'JELP'], ['break', 'descanso', 'BRÉIK'], ['clean', 'limpio / limpiar', 'KLIN'], ['kitchen', 'cocina', 'KÍ-chen'], ['customer', 'cliente', 'KÁS-to-mer'], ['order', 'orden / pedido', 'ÓR-der']],
      [['I am ready', 'Estoy listo', 'ai am RÉ-di'], ['The customer needs help', 'El cliente necesita ayuda', 'da KÁS-to-mer NIDS JELP'], ['I am on my break', 'Estoy en mi descanso', 'ai am on mai BRÉIK']]),
    L('u4l3', 'Horarios y turnos', 'Hablando tu horario con el encargado',
      'Today, tomorrow, at five: controla tu horario en inglés y nadie decide por ti.',
      [['today', 'hoy', 'tu-DÉI'], ['tomorrow', 'mañana', 'tu-MÓ-rou'], ['schedule', 'horario', 'SKÉ-yul'], ['shift', 'turno', 'SHIFT'], ['at five', 'a las cinco', 'at FÁIV'], ['early', 'temprano', 'ÉR-li'], ['late', 'tarde', 'LÉIT'], ['day off', 'día libre', 'DÉI OF']],
      [['What is my schedule tomorrow?', '¿Cuál es mi horario mañana?', 'juat is mai SKÉ-yul tu-MÓ-rou'], ['My shift starts at five', 'Mi turno empieza a las cinco', 'mai SHIFT STARTS at FÁIV'], ['Can I have Sunday off?', '¿Puedo tener el domingo libre?', 'kan ai JAV SÁN-dei OF']]),
    L('u4l4', 'El cheque y el banco', 'Viernes de pago, por fin',
      'Paycheck, account, send money: cuida tu dinero en inglés, sin intermediarios.',
      [['paycheck', 'cheque de pago', 'PÉI-chek'], ['money', 'dinero', 'MÁ-ni'], ['account', 'cuenta', 'a-KÁUNT'], ['send', 'enviar', 'SEND'], ['save', 'ahorrar / guardar', 'SÉIV'], ['rent', 'renta / alquiler', 'RENT'], ['bills', 'cuentas / facturas', 'BILS'], ['week', 'semana', 'UÍK']],
      [['I get paid every week', 'Me pagan cada semana', 'ai get PÉID ÉV-ri UÍK'], ['I need to send money home', 'Necesito enviar dinero a mi casa', 'ai NID tu SEND MÁ-ni JÓUM'], ['The rent is due this week', 'La renta vence esta semana', 'da RENT is DU dis UÍK']]),
  ]),
  U('u5', 'Unidad 5 · Casa y familia', 'Tu hogar, tu gente y tu día a día en inglés', [
    L('u5l1', 'La casa y la renta', 'Hablando con el casero del apartamento',
      'Landlord, lease, repair: defiende tu casa en inglés, sin depender de nadie.',
      [['apartment', 'apartamento', 'a-PÁRT-ment'], ['landlord', 'casero / dueño', 'LÁND-lord'], ['lease', 'contrato de renta', 'LIS'], ['room', 'cuarto / habitación', 'RUM'], ['key', 'llave', 'KI'], ['repair', 'reparación / arreglar', 'ri-PÉAR'], ['broken', 'dañado / roto', 'BRÓU-ken'], ['month', 'mes', 'MONZ']],
      [['The apartment has two rooms', 'El apartamento tiene dos cuartos', 'di a-PÁRT-ment jas TU RUMS'], ['Something is broken in the kitchen', 'Algo está dañado en la cocina', 'SÁM-zing is BRÓU-ken in da KÍ-chen'], ['I need a repair, please', 'Necesito una reparación, por favor', 'ai NID a ri-PÉAR, PLIS']]),
    L('u5l2', 'La familia', 'Presentando a tu familia en una foto',
      'Mother, father, son, daughter: habla de tu gente con cariño y en inglés.',
      [['mother', 'madre / mamá', 'MÓ-der'], ['father', 'padre / papá', 'FÁ-der'], ['son', 'hijo', 'SAN'], ['daughter', 'hija', 'DÓ-ter'], ['brother', 'hermano', 'BRÓ-der'], ['sister', 'hermana', 'SÍS-ter'], ['wife', 'esposa', 'UÁIF'], ['husband', 'esposo', 'JÁS-band']],
      [['This is my mother', 'Esta es mi madre', 'dis is mai MÓ-der'], ['I have two sons', 'Tengo dos hijos', 'ai JAV TU SANS'], ['My sister lives here', 'Mi hermana vive aquí', 'mai SÍS-ter LIVS JÍAR']]),
    L('u5l3', 'La escuela de los niños', 'Reunión con la maestra de tu hijo',
      'Teacher, meeting, homework: acompaña a tus hijos en la escuela, en su idioma.',
      [['teacher', 'maestra / maestro', 'TÍ-cher'], ['meeting', 'reunión', 'MÍ-ting'], ['homework', 'tarea', 'JÓUM-uork'], ['grades', 'notas / calificaciones', 'GRÉIDS'], ['absent', 'ausente', 'ÁB-sent'], ['bus', 'autobús / guagua escolar', 'BAS'], ['lunch', 'almuerzo', 'LANCH'], ['question', 'pregunta', 'KUÉS-chon']],
      [['I have a question about the homework', 'Tengo una pregunta sobre la tarea', 'ai JAV a KUÉS-chon a-BÁUT da JÓUM-uork'], ['My son was absent today', 'Mi hijo estuvo ausente hoy', 'mai SAN uas ÁB-sent tu-DÉI'], ['When is the meeting with the teacher?', '¿Cuándo es la reunión con la maestra?', 'juen is da MÍ-ting uiz da TÍ-cher']]),
    L('u5l4', 'Rutinas del día', 'Contando tu día en la cena',
      'Wake up, eat, sleep: tu día completo, contado en inglés.',
      [['wake up', 'despertarse', 'UÉIK AP'], ['eat', 'comer', 'IT'], ['drink', 'beber / tomar', 'DRINK'], ['sleep', 'dormir', 'SLIP'], ['cook', 'cocinar', 'KUK'], ['shower', 'ducha / bañarse', 'SHÁU-er'], ['morning', 'mañana (temprano)', 'MÓR-ning'], ['night', 'noche', 'NÁIT']],
      [['I wake up at six in the morning', 'Me despierto a las seis de la mañana', 'ai UÉIK AP at SIKS in da MÓR-ning'], ['I cook for my family', 'Cocino para mi familia', 'ai KUK for mai FÁ-mi-li'], ['The kids sleep early', 'Los niños duermen temprano', 'da KIDS SLIP ÉR-li']]),
  ]),
  U('u6', 'Unidad 6 · Salud y planes', 'Cuidarte, moverte y planear tu semana en inglés', [
    L('u6l1', 'En la farmacia', 'Pidiendo medicina sin receta en la farmacia',
      '«I need something for…» y señalas el dolor, no la vergüenza. Tu salud primero.',
      [['medicine', 'medicina', 'MÉ-di-sin'], ['pain', 'dolor', 'PÉIN'], ['head', 'cabeza', 'JED'], ['stomach', 'estómago', 'STÓ-mak'], ['fever', 'fiebre', 'FÍ-ver'], ['cold', 'resfriado / frío', 'KÓULD'], ['cough', 'tos', 'KOF'], ['help me', 'ayúdame', 'JELP mi']],
      [['I need medicine for a headache', 'Necesito medicina para un dolor de cabeza', 'ai NID MÉ-di-sin for a JÉD-eik'], ['I have a fever', 'Tengo fiebre', 'ai JAV a FÍ-ver'], ['Can you help me, please?', '¿Puedes ayudarme, por favor?', 'kan yu JELP mi, PLIS']]),
    L('u6l2', 'Con el doctor', 'Tu cita en la clínica del barrio',
      'Doctor, appointment, insurance: entra a tu cita entendiendo todo.',
      [['doctor', 'doctor', 'DÓK-tor'], ['appointment', 'cita', 'a-PÓINT-ment'], ['insurance', 'seguro médico', 'in-SHÚ-rans'], ['sick', 'enfermo', 'SIK'], ['hurt', 'doler / lastimado', 'JERT'], ['allergy', 'alergia', 'Á-ler-yi'], ['prescription', 'receta médica', 'pris-KRÍP-shon'], ['emergency', 'emergencia', 'i-MÉR-yen-si']],
      [['I need an appointment with the doctor', 'Necesito una cita con el doctor', 'ai NID an a-PÓINT-ment uiz da DÓK-tor'], ['I am allergic to this medicine', 'Soy alérgico a esta medicina', 'ai am a-LÉR-yik tu dis MÉ-di-sin'], ['This is an emergency', 'Esto es una emergencia', 'dis is an i-MÉR-yen-si']]),
    L('u6l3', 'El clima y la ropa', 'Saliendo de casa en enero, con nieve',
      'Cold, hot, rain, snow: el clima de Nueva York se habla antes de salir.',
      [['cold', 'frío', 'KÓULD'], ['hot', 'calor / caliente', 'JAT'], ['rain', 'lluvia', 'RÉIN'], ['snow', 'nieve', 'SNÓU'], ['coat', 'abrigo', 'KÓUT'], ['boots', 'botas', 'BUTS'], ['umbrella', 'sombrilla / paraguas', 'am-BRÉ-la'], ['weather', 'clima / tiempo', 'UÉ-der']],
      [['It is very cold today', 'Hace mucho frío hoy', 'it is VÉ-ri KÓULD tu-DÉI'], ['Take your coat and boots', 'Lleva tu abrigo y tus botas', 'téik yor KÓUT and BUTS'], ['It is going to rain', 'Va a llover', 'it is GÓ-ing tu RÉIN']]),
    L('u6l4', 'Planes y citas', 'Planificando el fin de semana con amigos',
      'Weekend, free, let’s go: tu vida social también se vive en inglés.',
      [['weekend', 'fin de semana', 'UÍK-end'], ['free', 'libre / gratis', 'FRI'], ['busy', 'ocupado', 'BÍ-si'], ['meet', 'encontrarse / conocer', 'MIT'], ['call me', 'llámame', 'KOL mi'], ['later', 'más tarde', 'LÉI-ter'], ['tonight', 'esta noche', 'tu-NÁIT'], ['plan', 'plan', 'PLAN']],
      [['Are you free this weekend?', '¿Estás libre este fin de semana?', 'ar yu FRI dis UÍK-end'], ['Call me later, please', 'Llámame más tarde, por favor', 'KOL mi LÉI-ter, PLIS'], ['Let’s meet tonight', 'Vamos a encontrarnos esta noche', 'lets MIT tu-NÁIT']]),
  ]),
  U('u7', 'Unidad 7 · Números, la hora y los días', 'Cuenta tu dinero, mira la hora y di qué día es', [
    L('u7l1', 'Números del uno al ocho', 'Contando billetes en la bodega',
      'Contar es fácil: uno, dos, tres. Di los números en voz alta, como si contaras tus dedos.',
      [['one', 'uno', 'UAN'], ['two', 'dos', 'TU'], ['three', 'tres', 'ZRI'], ['four', 'cuatro', 'FOR'], ['five', 'cinco', 'FÁIV'], ['six', 'seis', 'SIKS'], ['seven', 'siete', 'SÉ-ven'], ['eight', 'ocho', 'ÉIT']],
      [['I have two brothers', 'Tengo dos hermanos', 'ai JAV TU BRÓ-ders'], ['One coffee, please', 'Un café, por favor', 'UAN KÓ-fi, PLIS'], ['We are five people', 'Somos cinco personas', 'ui ar FÁIV PÍ-pol']]),
    L('u7l2', 'Números grandes y dinero', 'Mirando el precio de unos tenis',
      'Diez, veinte, cincuenta, cien. Con estos números ya entiendes precios, renta y tu cheque.',
      [['ten', 'diez', 'TEN'], ['twenty', 'veinte', 'TUÉN-ti'], ['thirty', 'treinta', 'ZÉR-ti'], ['forty', 'cuarenta', 'FÓR-ti'], ['fifty', 'cincuenta', 'FÍF-ti'], ['one hundred', 'cien', 'uan JÁN-dred'], ['one thousand', 'mil', 'uan ZÁU-sand'], ['how many', '¿cuántos?', 'jau MÉ-ni']],
      [['How many dollars is it?', '¿Cuántos dólares cuesta?', 'jau MÉ-ni DÓ-lars is it'], ['It costs fifty dollars', 'Cuesta cincuenta dólares', 'it KOSTS FÍF-ti DÓ-lars'], ['I need one hundred dollars', 'Necesito cien dólares', 'ai NID uan JÁN-dred DÓ-lars']]),
    L('u7l3', '¿Qué hora es?', 'Mirando el reloj antes del turno',
      'Mira el reloj y di la hora así: son las cinco. Una frase cortita y ya nadie te deja esperando.',
      [['what time is it', '¿qué hora es?', 'juat TÁIM is it'], ["o'clock", 'en punto', 'o-KLÓK'], ['half', 'media (hora)', 'JAF'], ['quarter', 'cuarto (de hora)', 'KUÓR-ter'], ['noon', 'mediodía', 'NUN'], ['midnight', 'medianoche', 'MÍD-nait'], ['minute', 'minuto', 'MÍ-nit'], ['hour', 'hora', 'ÁU-er']],
      [['What time is it?', '¿Qué hora es?', 'juat TÁIM is it'], ["It is five o'clock", 'Son las cinco en punto', 'it is FÁIV o-KLÓK'], ['See you at noon', 'Nos vemos al mediodía', 'si yu at NUN']]),
    L('u7l4', 'Los días de la semana', 'Marcando tu día libre en el calendario',
      'Lunes, martes, miércoles. Aprende los días y ya puedes decir cuándo trabajas y cuándo descansas.',
      [['Monday', 'lunes', 'MÁN-dei'], ['Tuesday', 'martes', 'TÚS-dei'], ['Wednesday', 'miércoles', 'UÉNS-dei'], ['Thursday', 'jueves', 'ZÉRS-dei'], ['Friday', 'viernes', 'FRÁI-dei'], ['Saturday', 'sábado', 'SÁ-ter-dei'], ['Sunday', 'domingo', 'SÁN-dei'], ['January', 'enero', 'YÁ-nu-a-ri']],
      [['See you on Monday', 'Nos vemos el lunes', 'si yu on MÁN-dei'], ['Today is Friday', 'Hoy es viernes', 'tu-DÉI is FRÁI-dei'], ['My birthday is in January', 'Mi cumpleaños es en enero', 'mai BÉRT-dei is in YÁ-nu-a-ri']]),
  ], 'A1'),
  U('u8', 'Unidad 8 · Comida y restaurante', 'Pide tu comida, di cómo la quieres y paga la cuenta', [
    L('u8l1', 'Llegar al restaurante', 'Un restaurante del Bronx, viernes en la noche',
      'Llegas con hambre y pides mesa para dos. Primero la mesa, después el menú: así de fácil empieza todo.',
      [['table', 'mesa', 'TÉI-bol'], ['menu', 'menú', 'MÉ-niu'], ['waiter', 'mesero', 'UÉI-ter'], ['hungry', 'con hambre', 'JÁN-gri'], ['thirsty', 'con sed', 'ZÉRS-ti'], ['delicious', 'delicioso / riquísimo', 'di-LÍ-shos'], ['reservation', 'reservación', 're-ser-VÉI-shon'], ['outside', 'afuera', 'aut-SÁID']],
      [['A table for two, please', 'Una mesa para dos, por favor', 'a TÉI-bol for TU, PLIS'], ['Can I see the menu?', '¿Puedo ver el menú?', 'kan ai SI da MÉ-niu'], ['I am very hungry', 'Tengo mucha hambre', 'ai am VÉ-ri JÁN-gri']]),
    L('u8l2', 'Comida de todos los días', 'Eligiendo tu plato favorito',
      'Carne, pescado o ensalada: nombra tu comida y el mesero entiende sin que señales la foto.',
      [['meat', 'carne', 'MIT'], ['fish', 'pescado', 'FISH'], ['salad', 'ensalada', 'SÁ-lad'], ['soup', 'sopa', 'SUP'], ['potato', 'papa', 'po-TÉI-tou'], ['apple', 'manzana', 'Á-pol'], ['banana', 'guineo / banana', 'ba-NÁ-na'], ['dinner', 'cena', 'DÍ-ner']],
      [['I want fish and salad', 'Quiero pescado y ensalada', 'ai UANT FISH and SÁ-lad'], ['The soup is hot', 'La sopa está caliente', 'da SUP is JAT'], ['Dinner is ready', 'La cena está lista', 'DÍ-ner is RÉ-di']]),
    L('u8l3', 'Como a ti te gusta', 'Pidiendo sin picante, como en casa',
      'Sin picante, con más agua, otro café. Tres palabritas y tu comida llega justo como te gusta.',
      [['spicy', 'picante', 'SPÁI-si'], ['sweet', 'dulce', 'SUÍT'], ['salty', 'salado', 'SÓL-ti'], ['without', 'sin', 'ui-ZÁUT'], ['with', 'con', 'UIZ'], ['more', 'más', 'MOR'], ['less', 'menos', 'LES'], ['another', 'otro / otra', 'a-NÓ-der']],
      [['Not spicy, please', 'Sin picante, por favor', 'nat SPÁI-si, PLIS'], ['I want more water', 'Quiero más agua', 'ai UANT MOR UÓ-ter'], ['Another coffee, please', 'Otro café, por favor', 'a-NÓ-der KÓ-fi, PLIS']]),
    L('u8l4', 'La cuenta y para llevar', 'Terminando de comer, contento',
      'Pides la cuenta, dejas propina y llevas lo que sobró. Cierras la comida como un local.',
      [['bill', 'cuenta (del restaurante)', 'BIL'], ['tip', 'propina', 'TIP'], ['dessert', 'postre', 'di-SÉRT'], ['to go', 'para llevar', 'tu GÓU'], ['box', 'caja', 'BOKS'], ['full', 'lleno (de comida)', 'FUL'], ['enjoy', 'disfrutar', 'en-YÓI'], ['again', 'otra vez', 'a-GUÉN']],
      [['The bill, please', 'La cuenta, por favor', 'da BIL, PLIS'], ['Food to go, please', 'Comida para llevar, por favor', 'FUD tu GÓU, PLIS'], ['Thank you, see you again', 'Gracias, nos vemos otra vez', 'zank YU, si yu a-GUÉN']]),
  ], 'A1'),
  // Unidad 9 · preparación invisible A1: SELECT/ASSIST = leer letreros y
  // etiquetas; LISTEN = dato corto en anuncio; FILL/ORDER = frase en orden;
  // TRANSLATE_WRITE = mensaje corto; SPEAK = gustos con razón. Jefe-trampa
  // de la unidad (u9l4): la respuesta de una palabra -> elegir y decir por qué.
  U('u9', 'Unidad 9 · Ropa, colores y gustos', 'Di qué llevas puesto, qué te gusta y por qué', [
    L('u9l1', 'Colores que se ven', 'Eligiendo una camisa en Fordham Road',
      'Mira tu camisa: ¿es azul o roja? Di el color antes de la ropa, como «blue shirt». Primero el color, después la prenda: así suena en inglés.',
      [['red', 'rojo', 'RED'], ['blue', 'azul', 'BLU'], ['green', 'verde', 'GRIN'], ['black', 'negro', 'BLAK'], ['white', 'blanco', 'UÁIT'], ['yellow', 'amarillo', 'YÉ-lou'], ['pink', 'rosado', 'PINK'], ['gray', 'gris', 'GRÉI']],
      [['I want the blue shirt', 'Quiero la camisa azul', 'ai UANT da BLU SHERT'], ['My favorite color is green', 'Mi color favorito es el verde', 'mai FÉI-vo-rit KÓ-lor is GRIN'], ['The black shoes are new', 'Los zapatos negros son nuevos', 'da BLAK SHUS ar NIU']]),
    L('u9l2', 'Ropa de cada día', 'Vistiéndote para ir al trabajo',
      'En la mañana te pones la camisa y los zapatos. Nombra cada prenda al ponértela y en una semana ya sale sola, sin pensar.',
      [['shirt', 'camisa', 'SHERT'], ['pants', 'pantalón', 'PANTS'], ['dress', 'vestido', 'DRES'], ['shoes', 'zapatos', 'SHUS'], ['hat', 'gorra / sombrero', 'JAT'], ['jacket', 'chaqueta', 'YÁ-ket'], ['socks', 'medias / calcetines', 'SOKS'], ['glasses', 'gafas / lentes', 'GLÁ-ses']],
      [['I need new shoes', 'Necesito zapatos nuevos', 'ai NID NIU SHUS'], ['My hat is in the bag', 'Mi gorra está en la bolsa', 'mai JAT is in da BAG'], ['This dress is beautiful', 'Este vestido es bonito', 'dis DRES is BIÚ-ti-ful']]),
    L('u9l3', 'Lo que te gusta', 'Hablando de fútbol con amigos en el parque',
      '«I like soccer» y ya dijiste tu gusto. Agrega «because» y una razón cortita: así hablas más y nadie te deja en una sola palabra.',
      [['like', 'gustar / me gusta', 'LÁIK'], ['love', 'encantar', 'LOV'], ['music', 'música', 'MIÚ-sik'], ['soccer', 'fútbol', 'SÓ-ker'], ['movies', 'películas', 'MÚ-vis'], ['dance', 'bailar', 'DANS'], ['sing', 'cantar', 'SING'], ['play', 'jugar', 'PLÉI']],
      [['I like music very much', 'Me gusta mucho la música', 'ai LÁIK MIÚ-sik VÉ-ri mach'], ['I love soccer with my friends', 'Me encanta el fútbol con mis amigos', 'ai LOV SÓ-ker uiz mai FRENDS'], ['We dance on Saturday', 'Bailamos el sábado', 'ui DANS on SÁ-ter-dei']]),
    L('u9l4', 'Elegir y decir por qué', 'Eligiendo un regalo para tu mamá',
      'No digas solo «yes». Di qué eliges y por qué: «I like it because it is pretty». Elegir con razón es hablar de verdad.',
      [['because', 'porque', 'bi-KÓS'], ['favorite', 'favorito', 'FÉI-vo-rit'], ['pretty', 'bonito / lindo', 'PRÍ-ti'], ['fun', 'divertido', 'FAN'], ['easy', 'fácil', 'Í-si'], ['hard', 'difícil', 'JARD'], ['same', 'igual', 'SÉIM'], ['different', 'diferente', 'DÍ-fe-rent']],
      [['I like it because it is pretty', 'Me gusta porque es bonito', 'ai LÁIK it bi-KÓS it is PRÍ-ti'], ['My favorite food is chicken', 'Mi comida favorita es el pollo', 'mai FÉI-vo-rit FUD is CHÍ-ken'], ['This game is fun and easy', 'Este juego es divertido y fácil', 'dis GUÉIM is FAN and Í-si']]),
  ], 'A1'),
  // Unidad 10 · cierre A1, preparación invisible: SELECT/ASSIST = leer un
  // formulario; LISTEN = dato exacto (edad, teléfono); FILL/ORDER = tus datos
  // en orden; TRANSLATE_WRITE = escribir tu correo; SPEAK = tu día en frases.
  // Jefe-trampa (u10l4): thirteen/thirty y fifteen/fifty suenan casi igual ->
  // pedir que lo repitan despacio y deletrear tu nombre letra a letra.
  U('u10', 'Unidad 10 · Tus datos y tu día', 'Di tu edad, tu teléfono y tu día completo sin ayuda', [
    L('u10l1', 'Tu edad y tu teléfono', 'Llenando tu primer papel en la clínica',
      'Te preguntan tu edad y tu teléfono en todos lados. Di tu edad con «I am» y el número, y tu teléfono despacio, número a número.',
      [['how old are you', '¿cuántos años tienes?', 'jau ÓULD ar yu'], ['years old', 'años de edad', 'YÍARS ÓULD'], ['phone', 'teléfono', 'FÓUN'], ['number', 'número', 'NÁM-ber'], ['cell phone', 'celular', 'SEL FÓUN'], ['call', 'llamar / llamada', 'KOL'], ['birthday', 'cumpleaños', 'BÉRT-dei'], ['age', 'edad', 'ÉICH']],
      [['How old are you?', '¿Cuántos años tienes?', 'jau ÓULD ar yu'], ['I am thirty years old', 'Tengo treinta años', 'ai am ZÉR-ti YÍARS ÓULD'], ['What is your phone number?', '¿Cuál es tu número de teléfono?', 'juat is yor FÓUN NÁM-ber']]),
    L('u10l2', 'Tu dirección y tu correo', 'Escribiendo tus datos sin equivocarte',
      'Tu dirección y tu correo van en cada papel importante. Aprende a decirlos y a escribirlos igualitos, sin cambiar ni una letra.',
      [['address', 'dirección', 'Á-dres'], ['email', 'correo electrónico', 'Í-meil'], ['zip code', 'código postal', 'SIP KÓUD'], ['city', 'ciudad', 'SÍ-ti'], ['state', 'estado', 'STÉIT'], ['form', 'formulario / papel', 'FORM'], ['sign', 'firmar / firma', 'SÁIN'], ['date', 'fecha', 'DÉIT']],
      [['What is your address?', '¿Cuál es tu dirección?', 'juat is yor Á-dres'], ['My email is carlos at gmail dot com', 'Mi correo es carlos arroba gmail punto com', 'mai Í-meil is KÁR-los at YÍ-meil dat KAM'], ['Please write your name here', 'Por favor escribe tu nombre aquí', 'PLIS RÁIT yor NÉIM JÍAR']]),
    L('u10l3', 'Tu día, hora a hora', 'Contando tu día completo a un amigo',
      'Tu día es una historia cortita: te levantas, desayunas, trabajas y vuelves a casa. Cuéntala en orden y ya hablas de tu vida.',
      [['breakfast', 'desayuno', 'BRÉK-fast'], ['start', 'empezar', 'START'], ['finish', 'terminar', 'FÍ-nish'], ['home', 'casa / hogar', 'JÓUM'], ['read', 'leer', 'RID'], ['write', 'escribir', 'RÁIT'], ['watch', 'mirar / ver', 'UACH'], ['walk', 'caminar', 'UOK']],
      [['I eat breakfast at home', 'Desayuno en casa', 'ai IT BRÉK-fast at JÓUM'], ['I go to work by train', 'Voy al trabajo en tren', 'ai GÓU tu UORK bai TRÉIN'], ['I come home at night', 'Vuelvo a casa en la noche', 'ai KAM JÓUM at NÁIT']]),
    L('u10l4', 'Despacio y letra a letra', 'Tu nombre por teléfono, sin errores',
      '«Thirteen» y «thirty» suenan casi igual y te cambian el número. Pide «slowly, please», deletrea tu nombre y nadie se equivoca.',
      [['spell', 'deletrear', 'SPEL'], ['letter', 'letra', 'LÉ-ter'], ['slowly', 'despacio', 'SLÓU-li'], ['repeat', 'repetir', 'ri-PÍT'], ['thirteen', 'trece', 'zer-TÍN'], ['thirty', 'treinta', 'ZÉR-ti'], ['fifteen', 'quince', 'fif-TÍN'], ['fifty', 'cincuenta', 'FÍF-ti']],
      [['Can you spell your name?', '¿Puedes deletrear tu nombre?', 'kan yu SPEL yor NÉIM'], ['Slowly, please', 'Despacio, por favor', 'SLÓU-li, PLIS'], ['Is it thirteen or thirty?', '¿Es trece o treinta?', 'is it zer-TÍN or ZÉR-ti']]),
  ], 'A1'),
  // Unidad 11 · primera de A2, preparación invisible: LISTEN = oír hasta el
  // final porque cambian de idea (trampa A2 Key); ORDER = historia de ayer en
  // orden (primero/después/al final); SPEAK = respuesta + razón + ejemplo de tu
  // día; WRITE = mensaje corto de planes. Jefe-trampa (u11l4): dicen una cosa
  // y al final cambian -> escuchar la última palabra y ganar tiempo hablando.
  U('u11', 'Unidad 11 · Ayer y mañana', 'Empieza A2: cuenta lo que ya pasó y lo que viene mañana', [
    L('u11l1', 'Ayer ya pasó', 'Contando tu domingo a un amigo en la bodega',
      'Ayer trabajaste, comiste y dormiste: eso ya pasó. Para contarlo di I worked y I slept, y la palabra yesterday avisa que hablas de ayer.',
      [['yesterday', 'ayer', 'YÉS-ter-dei'], ['last night', 'anoche', 'last NÁIT'], ['last week', 'la semana pasada', 'last UÍK'], ['I worked', 'yo trabajé', 'ai UORKT'], ['I went', 'yo fui', 'ai UENT'], ['I saw', 'yo vi', 'ai SO'], ['I ate', 'yo comí', 'ai ÉIT'], ['I slept', 'yo dormí', 'ai SLEPT']],
      [['I worked yesterday', 'Trabajé ayer', 'ai UORKT YÉS-ter-dei'], ['I went home last night', 'Fui a casa anoche', 'ai UENT JÓUM last NÁIT'], ['I slept very well', 'Dormí muy bien', 'ai SLEPT VÉ-ri UEL']]),
    L('u11l2', 'Mañana viene', 'Haciendo planes con tu familia para el fin de semana',
      'Mañana todavía no pasa, pero ya lo puedes decir: I will call you tomorrow. Ese will es tu promesa de mañana, como decir lo haré.',
      [['tomorrow morning', 'mañana en la mañana', 'tu-MÓ-rou MÓR-ning'], ['next week', 'la semana que viene', 'next UÍK'], ['soon', 'pronto', 'SUN'], ['I will go', 'yo iré', 'ai uil GÓU'], ['I will call', 'yo llamaré', 'ai uil KOL'], ['I will work', 'yo trabajaré', 'ai uil UORK'], ['plans', 'planes', 'PLANS'], ['next weekend', 'el fin de semana que viene', 'next UÍK-end']],
      [['I will call you tomorrow', 'Te llamaré mañana', 'ai uil KOL yu tu-MÓ-rou'], ['We will go next week', 'Iremos la semana que viene', 'ui uil GÓU next UÍK'], ['See you soon, my friend', 'Nos vemos pronto, amigo', 'si yu SUN, mai FREND']]),
    L('u11l3', 'Tu historia de ayer', 'Contando tu día completo sin parar',
      'Tu día es una historia con orden: primero trabajas, después comes y al final duermes. Con first, then y finally nadie se pierde.',
      [['first', 'primero', 'FERST'], ['then', 'después / luego', 'DEN'], ['after', 'después de', 'ÁF-ter'], ['finally', 'al final', 'FÁI-na-li'], ['all day', 'todo el día', 'ol DÉI'], ['tired', 'cansado', 'TÁI-erd'], ['story', 'historia / cuento', 'STÓ-ri'], ['true', 'verdad / cierto', 'TRU']],
      [['First I worked, then I went home', 'Primero trabajé y después fui a casa', 'FERST ai UORKT, den ai UENT JÓUM'], ['I was very tired', 'Estaba muy cansado', 'ai uas VÉ-ri TÁI-erd'], ['After work I cooked dinner', 'Después del trabajo cociné la cena', 'ÁF-ter UORK ai KUKT DÍ-ner']]),
    L('u11l4', 'Espera, cambié de idea', 'Tu jefe cambia el plan por teléfono',
      'A veces dicen una cosa y al final cambian: si dejas de oír, fallas. Escucha hasta la última palabra y di let me think para pensar sin silencio.',
      [['wait', 'espera', 'UÉIT'], ['actually', 'en realidad', 'ÁK-chu-a-li'], ['maybe', 'quizás / tal vez', 'MÉI-bi'], ['of course', 'claro / por supuesto', 'ov KORS'], ['I changed my mind', 'cambié de idea', 'ai CHÉINCHT mai MÁIND'], ['no problem', 'no hay problema', 'nóu PRÓ-blem'], ['let me think', 'déjame pensar', 'let mi ZINK'], ['good question', 'buena pregunta', 'gud KUÉS-chon']],
      [['Wait, I changed my mind', 'Espera, cambié de idea', 'UÉIT, ai CHÉINCHT mai MÁIND'], ['Let me think for a second', 'Déjame pensar un segundo', 'let mi ZINK for a SÉ-kond'], ['Of course, no problem', 'Claro, no hay problema', 'ov KORS, nóu PRÓ-blem']]),
  ], 'A2'),
  // Unidad 12 · A2 comparar y pedir ayuda, preparación invisible: LISTEN =
  // dos precios y oír el total final (trampa A2 Key); SELECT/ASSIST = leer
  // anuncios y elegir la mejor oferta; ORDER = comparar en orden; SPEAK =
  // pedir ayuda + razón + ejemplo; WRITE = mensaje pidiendo ayuda.
  // Jefe-trampa (u12l4): lo barato sin garantía sale caro -> preguntar el
  // precio total con impuesto y si se puede devolver antes de pagar.
  U('u12', 'Unidad 12 · Comparar y pedir ayuda', 'Elige lo mejor sin pagar de más y pide ayuda sin pena', [
    L('u12l1', 'Más grande, más barato', 'Comparando dos chaquetas en Fordham Road',
      'Dos chaquetas y una cuesta menos: di this one is cheaper. Para comparar dos cosas, la palabra termina en er y después va than, que es como decir que.',
      [['bigger', 'más grande', 'BÍ-guer'], ['smaller', 'más pequeño', 'SMÓ-ler'], ['cheaper', 'más barato', 'CHÍ-per'], ['better', 'mejor', 'BÉ-ter'], ['faster', 'más rápido', 'FÁS-ter'], ['slower', 'más lento', 'SLÓU-er'], ['easier', 'más fácil', 'Í-si-er'], ['stronger', 'más fuerte', 'STRÓN-guer']],
      [['This one is cheaper than that one', 'Este es más barato que ese', 'dis uan is CHÍ-per dan dat uan'], ['My car is faster than yours', 'Mi carro es más rápido que el tuyo', 'mai KAR is FÁS-ter dan YORS'], ['English is easier every day', 'El inglés es más fácil cada día', 'ÍN-glish is Í-si-er ÉV-ri DÉI']]),
    L('u12l2', 'El mejor de todos', 'Buscando la mejor bodega del barrio',
      'Cuando uno gana contra todos, di the best o the cheapest: el mejor, el más barato. Ese the avisa que es el número uno, no uno más.',
      [['the best', 'el mejor', 'da BEST'], ['the biggest', 'el más grande', 'da BÍ-guest'], ['the cheapest', 'el más barato', 'da CHÍ-pest'], ['the fastest', 'el más rápido', 'da FÁS-test'], ['the most expensive', 'el más caro', 'da moust ex-PÉN-siv'], ['the nearest', 'el más cercano', 'da NÍAR-est'], ['the tallest', 'el más alto', 'da TÓ-lest'], ['the happiest', 'el más feliz', 'da JÁ-pi-est']],
      [['This is the cheapest store in the Bronx', 'Esta es la tienda más barata del Bronx', 'dis is da CHÍ-pest STOR in da BRONKS'], ['She is the best teacher here', 'Ella es la mejor maestra aquí', 'shi is da BEST TÍ-cher JÍAR'], ['What is the fastest train?', '¿Cuál es el tren más rápido?', 'juat is da FÁS-test TRÉIN']]),
    L('u12l3', 'Pedir ayuda sin pena', 'Una caja pesada en la escalera de tu edificio',
      'La caja pesa y no puedes solo: di could you help me, please. Pedir ayuda con please y una sonrisa abre más puertas que sufrir en silencio.',
      [['could you help me', '¿podrías ayudarme?', 'kud yu JELP mi'], ['I need a hand', 'necesito una mano', 'ai NID a JAND'], ['show me', 'muéstrame', 'SHÓU mi'], ['carry', 'cargar', 'KÁ-ri'], ['heavy', 'pesado', 'JÉ-vi'], ['lost', 'perdido', 'LOST'], ['broken', 'roto / dañado', 'BRÓU-ken'], ['fix', 'arreglar', 'FIX']],
      [['Could you help me, please?', '¿Podrías ayudarme, por favor?', 'kud yu JELP mi, PLIS'], ['I am lost, can you show me?', 'Estoy perdido, ¿puedes mostrarme?', 'ai am LOST, kan yu SHÓU mi'], ['This box is heavy, I need a hand', 'Esta caja es pesada, necesito una mano', 'dis BOKS is JÉ-vi, ai NID a JAND']]),
    L('u12l4', 'Lo barato sale caro', 'El teléfono barato que se rompe en una semana',
      'El teléfono barato se rompe y nadie te devuelve el dinero. Antes de pagar pregunta el total con impuesto y si lo puedes devolver mañana.',
      [['total price', 'precio total', 'TÓU-tal PRÁIS'], ['tax', 'impuesto', 'TAKS'], ['warranty', 'garantía', 'UÓ-ran-ti'], ['return', 'devolver', 'ri-TÉRN'], ['exchange', 'cambiar (producto)', 'ex-CHÉINCH'], ['discount', 'descuento', 'DÍS-kaunt'], ['offer', 'oferta', 'Ó-fer'], ['final price', 'precio final', 'FÁI-nal PRÁIS']],
      [['What is the total price with tax?', '¿Cuál es el precio total con impuesto?', 'juat is da TÓU-tal PRÁIS uiz TAKS'], ['Can I return it tomorrow?', '¿Puedo devolverlo mañana?', 'kan ai ri-TÉRN it tu-MÓ-rou'], ['The cheap one has no warranty', 'El barato no tiene garantía', 'da CHIP uan jas nóu UÓ-ran-ti']]),
  ], 'A2'),
  // Unidad 13 · A2 citas y transporte, preparación invisible: LISTEN =
  // hora exacta de la cita y aviso del tren (dato A2 Key); SELECT/ASSIST =
  // leer letreros de parada y clínica; ORDER = pasos de la cita en orden;
  // SPEAK = pedir o cambiar una cita con razón; WRITE = mensaje corto
  // avisando que llegas tarde. Jefe-trampa (u13l4): la hora de la cita no
  // es la hora de llegada y tres puede ser de tarde -> preguntar si es de
  // tarde y llegar quince minutos antes con tu tarjeta.
  U('u13', 'Unidad 13 · Citas y transporte', 'Pide tu cita, cámbiala sin perderla y llega a tiempo en tren o bus', [
    L('u13l1', 'Pedir una cita', 'Llamando a la clínica del barrio',
      'Te duele una muela y llamas a la clínica: di I would like to make an appointment. Pides el día, te dan la hora y repites la hora para confirmar.',
      [['make an appointment', 'hacer una cita', 'méik an a-PÓINT-ment'], ['available', 'disponible / libre', 'a-VÉI-la-bol'], ['confirm', 'confirmar', 'kon-FÉRM'], ['this week', 'esta semana', 'dis UÍK'], ['dentist', 'dentista', 'DÉN-tist'], ['clinic', 'clínica', 'KLÍ-nik'], ['waiting room', 'sala de espera', 'UÉI-ting RUM'], ['on time', 'a tiempo', 'on TÁIM']],
      [['I would like to make an appointment', 'Quisiera hacer una cita', 'ai ud LÁIK tu méik an a-PÓINT-ment'], ['Is Tuesday available?', '¿Está disponible el martes?', 'is TÚS-dei a-VÉI-la-bol'], ['Please confirm my appointment', 'Por favor confirma mi cita', 'PLIS kon-FÉRM mai a-PÓINT-ment']]),
    L('u13l2', 'Cambiar o avisar tarde', 'El tren va lento y tu cita es en veinte minutos',
      'El tren va lento y no llegas: avisa antes, no después. Di I am running late y pide otro día; avisar a tiempo salva tu cita y tu dinero.',
      [['change my appointment', 'cambiar mi cita', 'CHÉINCH mai a-PÓINT-ment'], ['running late', 'llegando tarde', 'RÁ-ning LÉIT'], ['another day', 'otro día', 'a-NÓ-der DÉI'], ['traffic', 'tráfico / tapón', 'TRÁ-fik'], ['call ahead', 'avisar antes por teléfono', 'KOL a-JED'], ['I cannot come', 'no puedo venir', 'ai KÁ-nat KAM'], ['five minutes late', 'cinco minutos tarde', 'FÁIV MÍ-nits LÉIT'], ['cancel', 'cancelar', 'KÁN-sel']],
      [['I need to change my appointment', 'Necesito cambiar mi cita', 'ai NID tu CHÉINCH mai a-PÓINT-ment'], ['I am running late, sorry', 'Voy llegando tarde, perdón', 'ai am RÁ-ning LÉIT, SÓ-ri'], ['Can we do it another day?', '¿Podemos hacerlo otro día?', 'kan ui DU it a-NÓ-der DÉI']]),
    L('u13l3', 'Tren y bus sin perderte', 'En la parada, camino a tu cita',
      'En la parada miras el letrero y preguntas el precio del pasaje. Subes, pagas y bajas en tu parada: get on para subir y get off para bajar.',
      [['bus stop', 'parada del bus', 'BAS STOP'], ['fare', 'pasaje / precio del viaje', 'FÉAR'], ['driver', 'chofer / conductor', 'DRÁI-ver'], ['get on', 'subirse', 'get ON'], ['get off', 'bajarse', 'get OF'], ['next stop', 'próxima parada', 'NEXT STOP'], ['crowded', 'lleno de gente', 'KRÁU-ded'], ['seat', 'asiento', 'SIT']],
      [['Where is the bus stop?', '¿Dónde está la parada del bus?', 'juer is da BAS STOP'], ['How much is the fare?', '¿Cuánto cuesta el pasaje?', 'jau MACH is da FÉAR'], ['I get off at the next stop', 'Me bajo en la próxima parada', 'ai get OF at da NEXT STOP']]),
    L('u13l4', 'Llega antes, con tu tarjeta', 'La puerta de la clínica, quince minutos antes',
      'Tu cita es a las tres de la tarde, no de la madrugada, y llegas quince minutos antes. Pregunta is that three in the afternoon y lleva tu tarjeta.',
      [['arrive', 'llegar', 'a-RÁIV'], ['fifteen minutes early', 'quince minutos antes', 'fif-TÍN MÍ-nits ÉR-li'], ['bring', 'traer / llevar', 'BRING'], ['ID card', 'tarjeta de identidad', 'ai-DÍ KARD'], ['insurance card', 'tarjeta del seguro', 'in-SHÚ-rans KARD'], ['check in', 'registrarse al llegar', 'CHEK IN'], ['reminder', 'recordatorio', 'ri-MÁIN-der'], ['in the afternoon', 'en la tarde', 'in di af-ter-NÚN']],
      [['Please arrive fifteen minutes early', 'Por favor llega quince minutos antes', 'PLIS a-RÁIV fif-TÍN MÍ-nits ÉR-li'], ['Do not forget your ID card', 'No olvides tu tarjeta de identidad', 'du nat for-GUET yor ai-DÍ KARD'], ['Is that three in the afternoon?', '¿Es a las tres de la tarde?', 'is dat ZRI in di af-ter-NÚN']]),
  ], 'A2'),
  // Unidad 14 · A2 banco y escuela, preparación invisible: LISTEN = cargo y
  // fecha exacta sin perder el dato final (A2 Key); SELECT/ASSIST = leer el
  // papel del banco y la nota de la escuela; ORDER = pasos en orden; SPEAK =
  // pedir reunión o copia con razón; WRITE = mensaje corto a la escuela.
  // Jefe-trampa (u14l4): dicen que es gratis pero la letra pequeña trae un
  // cargo cada mes -> pedir copia para la casa y todo por escrito antes de firmar.
  U('u14', 'Unidad 14 · Banco y escuela', 'Abre tu cuenta, envía tu dinero y habla con la escuela de tu hijo', [
    L('u14l1', 'Abrir tu cuenta', 'En el banco del barrio, con tu identificación en la mano',
      'En el banco dices I would like to open a savings account y te abren tu cuenta para guardar. La de cheques es para pagar cada día con tu tarjeta.',
      [['open an account', 'abrir una cuenta', 'ÓU-pen an a-KÁUNT'], ['savings account', 'cuenta de ahorros', 'SÉI-vings a-KÁUNT'], ['checking account', 'cuenta de cheques', 'CHÉ-king a-KÁUNT'], ['debit card', 'tarjeta de débito', 'DÉ-bit KARD'], ['deposit', 'depositar / depósito', 'di-PÓ-sit'], ['withdraw', 'retirar dinero', 'uiz-DRÓ'], ['balance', 'saldo / cuánto tienes', 'BÁ-lans'], ['ATM', 'cajero automático', 'ei-ti-EM']],
      [['I would like to open a savings account', 'Quisiera abrir una cuenta de ahorros', 'ai ud LÁIK tu ÓU-pen a SÉI-vings a-KÁUNT'], ['What is my balance today?', '¿Cuál es mi saldo hoy?', 'juat is mai BÁ-lans tu-DÉI'], ['I need to deposit this check', 'Necesito depositar este cheque', 'ai NID tu di-PÓ-sit dis CHEK']]),
    L('u14l2', 'Enviar dinero sin perderlo', 'Enviando dinero a tu familia desde la agencia',
      'Enviar dinero cuesta un cargo pequeño que a veces no se ve. Pregunta how much is the fee y cuánto llega al final, antes de entregar tu dinero.',
      [['transfer money', 'transferir dinero', 'TRÁNS-fer MÁ-ni'], ['fee', 'cargo / costo del servicio', 'FI'], ['money order', 'giro / orden de dinero', 'MÁ-ni ÓR-der'], ['exchange rate', 'precio del cambio de moneda', 'ex-CHÉINCH RÉIT'], ['receive', 'recibir', 'ri-SÍV'], ['confirmation', 'confirmación', 'kon-fer-MÉI-shon'], ['arrives', 'llega', 'a-RÁIVS'], ['safe', 'seguro / a salvo', 'SÉIF']],
      [['How much is the fee?', '¿Cuánto es el cargo?', 'jau MACH is da FI'], ['The money arrives on Friday', 'El dinero llega el viernes', 'da MÁ-ni a-RÁIVS on FRÁI-dei'], ['Please give me the confirmation number', 'Por favor dame el número de confirmación', 'PLIS guiv mi da kon-fer-MÉI-shon NÁM-ber']]),
    L('u14l3', 'Hablar con la escuela', 'En la oficina de la escuela de tu hijo',
      'La escuela te manda papeles y notas de tu hijo. Pide I need a parent meeting this week sin pena: preguntar por tu hijo es cuidarlo, no molestar.',
      [['principal', 'director de la escuela', 'PRÍN-si-pal'], ['report card', 'boletín de notas', 'ri-PÓRT KARD'], ['permission slip', 'papel de permiso', 'per-MÍ-shon SLIP'], ['field trip', 'paseo de la escuela', 'FILD TRIP'], ['pick up', 'recoger', 'PIK AP'], ['drop off', 'dejar / llevar', 'DROP OF'], ['counselor', 'consejero de la escuela', 'KÁUN-se-lor'], ['parent meeting', 'reunión de padres', 'PÉA-rent MÍ-ting']],
      [['I need a parent meeting this week', 'Necesito una reunión de padres esta semana', 'ai NID a PÉA-rent MÍ-ting dis UÍK'], ['Who can pick up my son today?', '¿Quién puede recoger a mi hijo hoy?', 'ju kan PIK AP mai SAN tu-DÉI'], ['Please send me the report card', 'Por favor envíame el boletín de notas', 'PLIS SEND mi da ri-PÓRT KARD']]),
    L('u14l4', 'No firmes sin entender', 'Un papel para firmar, con la letra pequeña abajo',
      'Te dan un papel para firmar y dicen que es gratis, pero abajo hay un cargo cada mes. Di can I take a copy home, léelo en casa y firma solo si entiendes.',
      [['monthly fee', 'cargo de cada mes', 'MÓNT-li FI'], ['sign here', 'firma aquí', 'SÁIN JÍAR'], ['take a copy', 'llevarse una copia', 'téik a KÓ-pi'], ['read carefully', 'leer con cuidado', 'RID KÉAR-fu-li'], ['in writing', 'por escrito', 'in RÁI-ting'], ['deadline', 'fecha límite', 'DED-láin'], ['free trial', 'prueba gratis', 'FRI TRÁI-al'], ['small print', 'letra pequeña', 'SMOL PRINT']],
      [['Can I take a copy home?', '¿Puedo llevarme una copia a casa?', 'kan ai téik a KÓ-pi JÓUM'], ['Is there a monthly fee?', '¿Hay un cargo de cada mes?', 'is déar a MÓNT-li FI'], ['Please put it in writing', 'Por favor ponlo por escrito', 'PLIS put it in RÁI-ting']]),
  ], 'A2'),
  // Unidad 15 · A2 trabajo con detalle, preparación invisible: LISTEN =
  // hora de entrada y horas extra sin perder el dato final (A2 Key);
  // SELECT/ASSIST = leer letreros de cuidado y tu cheque; ORDER = pasos del
  // turno en orden; SPEAK = pedir cambio de turno con razón; WRITE = mensaje
  // corto a tu jefe. Jefe-trampa (u15l4): te piden horas extra hoy y dicen
  // que te las pagan después, sin papel -> horas anotadas y por escrito.
  U('u15', 'Unidad 15 · Trabajo con detalle', 'Tu turno, tus herramientas, tu pago y tus días libres sin perder ni una hora', [
    L('u15l1', 'Tu turno y tus horas', 'La puerta del trabajo, seis de la mañana',
      'Llegas a las seis, marcas tu entrada y miras tu tarea del día. Si te quedas más horas, eso es overtime y se paga más: pregunta antes de quedarte.',
      [['overtime', 'horas extra', 'ÓU-ver-taim'], ['clock in', 'marcar la entrada', 'KLOK IN'], ['clock out', 'marcar la salida', 'KLOK AUT'], ['task', 'tarea', 'TASK'], ['coworker', 'compañero de trabajo', 'KÓU-uér-ker'], ['supervisor', 'supervisor / jefe de turno', 'SÚ-per-vai-sor'], ['uniform', 'uniforme', 'YÚ-ni-form'], ['safety', 'seguridad / cuidado', 'SÉIF-ti']],
      [['I clock in at six in the morning', 'Marco mi entrada a las seis de la mañana', 'ai KLOK IN at SIX in da MÓR-ning'], ['Can I work overtime this week?', '¿Puedo trabajar horas extra esta semana?', 'kan ai UÉRK ÓU-ver-taim dis UÍK'], ['Safety first, wear your uniform', 'La seguridad primero, ponte tu uniforme', 'SÉIF-ti FÉRST, uéar yor YÚ-ni-form']]),
    L('u15l2', 'Herramientas y cuidado', 'En el almacén, con cajas pesadas',
      'Una caja pesada no se levanta solo: pides ayuda y usas tus guantes y tu casco. Di this box is too heavy y entre dos se mueve sin lastimarte.',
      [['gloves', 'guantes', 'GLOVS'], ['helmet', 'casco', 'JÉL-met'], ['lift', 'levantar', 'LIFT'], ['machine', 'máquina', 'ma-CHÍN'], ['tool', 'herramienta', 'TUL'], ['warehouse', 'almacén', 'UÉAR-jaus'], ['careful', 'con cuidado', 'KÉAR-ful'], ['danger', 'peligro', 'DÉIN-yer']],
      [['Please wear your gloves and helmet', 'Por favor ponte tus guantes y tu casco', 'PLIS uéar yor GLOVS and JÉL-met'], ['This box is too heavy to lift alone', 'Esta caja es muy pesada para levantarla solo', 'dis BOX is TU JÉ-vi tu LIFT a-LÓUN'], ['Be careful, the floor is wet', 'Ten cuidado, el piso está mojado', 'bi KÉAR-ful, da FLOR is UET']]),
    L('u15l3', 'Tu pago y tu futuro', 'Mirando tu cheque el viernes',
      'Tu cheque dice cuánto te pagan por hora: eso es tu pay rate. Aprende algo nuevo cada mes y pide tu aumento con calma, mostrando tu buen trabajo.',
      [['pay rate', 'pago por hora', 'PÉI RÉIT'], ['raise', 'aumento de sueldo', 'RÉIS'], ['training', 'entrenamiento / curso', 'TRÉI-ning'], ['certificate', 'certificado', 'ser-TÍ-fi-ket'], ['license', 'licencia', 'LÁI-sens'], ['hours', 'horas', 'ÁU-ers'], ['promotion', 'ascenso / subir de puesto', 'pro-MÓU-shon'], ['skills', 'habilidades / lo que sabes hacer', 'SKILS']],
      [['What is my pay rate per hour?', '¿Cuánto es mi pago por hora?', 'juat is mai PÉI RÉIT per ÁU-er'], ['I finished my training last week', 'Terminé mi entrenamiento la semana pasada', 'ai FÍ-nisht mai TRÉI-ning LAST UÍK'], ['I would like a raise this year', 'Quisiera un aumento este año', 'ai ud LÁIK a RÉIS dis YÍAR']]),
    L('u15l4', 'Horas extra con papel', 'El jefe te pide quedarte dos horas más',
      'Te piden dos horas extra hoy y dicen que te las pagan después, sin papel. Di please put my extra hours in writing y anota tus horas tú también.',
      [['cover my shift', 'cubrir mi turno', 'KÁ-ver mai SHIFT'], ['swap shifts', 'cambiar turnos', 'SUAP SHIFTS'], ['sick day', 'día por enfermedad', 'SIK DÉI'], ['vacation', 'vacaciones', 'vei-KÉI-shon'], ['report', 'reporte / informe', 'ri-PÓRT'], ['problem', 'problema', 'PRÓ-blem'], ['done', 'terminado / listo', 'DON'], ['check', 'revisar', 'CHEK']],
      [['Can you cover my shift on Sunday?', '¿Puedes cubrir mi turno el domingo?', 'kan yu KÁ-ver mai SHIFT on SÁN-dei'], ['I need a sick day tomorrow', 'Necesito un día por enfermedad mañana', 'ai NID a SIK DÉI tu-MÓ-rou'], ['Please put my extra hours in writing', 'Por favor pon mis horas extra por escrito', 'PLIS put mai ÉX-tra ÁU-ers in RÁI-ting']]),
  ], 'A2'),
  // Unidad 16 · A2 salud con detalle, preparación invisible: LISTEN =
  // síntoma, hora de la pastilla y resultado sin perder el dato final
  // (A2 Key); SELECT/ASSIST = leer la etiqueta de la medicina; ORDER =
  // pasos de la visita en orden; SPEAK = contar qué te duele con razón;
  // WRITE = mensaje corto a la clínica. Jefe-trampa (u16l4): te dicen
  // toma dos si duele mucho -> la dosis no se dobla, se pregunta antes.
  U('u16', 'Unidad 16 · Salud con detalle', 'Cuenta qué te duele, toma tu medicina bien y entiende tus resultados', [
    L('u16l1', 'Qué te duele y desde cuándo', 'En la clínica, contándole a la enfermera',
      'Te duele la espalda desde ayer: di I have had back pain since yesterday. Decir qué duele y desde cuándo ayuda al doctor a cuidarte bien y rápido.',
      [['headache', 'dolor de cabeza', 'JED-eik'], ['back pain', 'dolor de espalda', 'BAK PÉIN'], ['sore throat', 'dolor de garganta', 'SOR ZRÓUT'], ['dizzy', 'mareado', 'DÍ-si'], ['nausea', 'náusea / ganas de vomitar', 'NÓ-sha'], ['rash', 'salpullido en la piel', 'RASH'], ['swelling', 'hinchazón', 'SUÉ-ling'], ['since yesterday', 'desde ayer', 'SINS YÉS-ter-dei']],
      [['I have had back pain since yesterday', 'Tengo dolor de espalda desde ayer', 'ai JAV JAD BAK PÉIN SINS YÉS-ter-dei'], ['I feel dizzy with nausea today', 'Me siento mareado con náusea hoy', 'ai FIL DÍ-si uiz NÓ-sha tu-DÉI'], ['The swelling started this morning', 'La hinchazón empezó esta mañana', 'da SUÉ-ling STÁR-ted dis MÓR-ning']]),
    L('u16l2', 'Tu medicina bien tomada', 'En la farmacia, leyendo la etiqueta',
      'La etiqueta dice una pastilla dos veces al día con comida. Si la tomas a tu manera, no cura igual: sigue la etiqueta como un mapa, paso a paso.',
      [['pill', 'pastilla', 'PIL'], ['dose', 'dosis / cantidad de una vez', 'DÓUS'], ['twice a day', 'dos veces al día', 'TUÁIS a DÉI'], ['take with food', 'tomar con comida', 'téik uiz FUD'], ['refill', 'relleno de tu medicina', 'ri-FIL'], ['side effect', 'efecto malo de la medicina', 'SÁID i-FEKT'], ['do not drive', 'no manejes', 'du nat DRÁIV'], ['instructions', 'instrucciones', 'in-STRÁK-shons']],
      [['Take one pill twice a day', 'Toma una pastilla dos veces al día', 'téik uan PIL TUÁIS a DÉI'], ['Please take it with food', 'Por favor tómala con comida', 'PLIS téik it uiz FUD'], ['I need a refill this week', 'Necesito un relleno esta semana', 'ai NID a ri-FIL dis UÍK']]),
    L('u16l3', 'Pruebas y resultados', 'Esperando tus resultados en la clínica',
      'Te sacan sangre hoy y el resultado llega el viernes. Pregunta when are my results ready y vuelve a tu cita de control aunque te sientas mejor.',
      [['blood test', 'prueba de sangre', 'BLAD TEST'], ['blood pressure', 'presión de la sangre', 'BLAD PRÉ-shor'], ['x-ray', 'radiografía / foto de los huesos', 'EX-rei'], ['nurse', 'enfermera o enfermero', 'NERS'], ['results', 'resultados', 'ri-SÁLTS'], ['follow up', 'cita de control', 'FÓ-lou AP'], ['referral', 'pase a otro doctor', 'ri-FÉ-ral'], ['lab', 'laboratorio', 'LAB']],
      [['When are my results ready?', '¿Cuándo están listos mis resultados?', 'juen ar mai ri-SÁLTS RÉ-di'], ['The nurse checks my blood pressure', 'La enfermera revisa mi presión', 'da NERS CHEKS mai BLAD PRÉ-shor'], ['I need a follow up next month', 'Necesito una cita de control el próximo mes', 'ai NID a FÓ-lou AP NEXT MONT']]),
    L('u16l4', 'La dosis no se dobla', 'En casa, con dolor y la pastilla en la mano',
      'Te duele mucho y un amigo dice toma dos pastillas. No: la dosis no se dobla sin preguntar. Di can I take two y llama a la clínica primero.',
      [['urgent care', 'clínica rápida sin cita', 'ÉR-yent KÉAR'], ['copay', 'lo que pagas tú en la visita', 'KÓU-pei'], ['generic', 'medicina igual y más barata', 'ye-NÉ-rik'], ['brand name', 'nombre de marca', 'BRAND NÉIM'], ['warning', 'aviso de cuidado', 'UÓR-ning'], ['call the doctor', 'llama al doctor', 'KOL da DÓK-tor'], ['chest pain', 'dolor en el pecho', 'CHEST PÉIN'], ['breathing', 'respirar / respiración', 'BRÍ-ding']],
      [['Can I take two pills today?', '¿Puedo tomar dos pastillas hoy?', 'kan ai téik TU PILS tu-DÉI'], ['Is generic medicine the same?', '¿La medicina genérica es la misma?', 'is ye-NÉ-rik MÉ-di-sin da SÉIM'], ['Chest pain is a warning, call the doctor', 'El dolor en el pecho es un aviso, llama al doctor', 'CHEST PÉIN is a UÓR-ning, KOL da DÓK-tor']]),
  ], 'A2'),
  // Unidad 17 · A2 casa y renta con detalle, preparación invisible: LISTEN =
  // precio, servicios incluidos y fecha de mudanza sin perder el dato final
  // (A2 Key); SELECT/ASSIST = leer el anuncio y el contrato; ORDER = pasos
  // para rentar en orden; SPEAK = pedir un arreglo con razón; WRITE = mensaje
  // corto al casero. Jefe-trampa (u17l4): apartamento barato, solo efectivo
  // y sin recibo -> no pagues sin verlo y sin recibo por escrito.
  U('u17', 'Unidad 17 · Casa y renta con detalle', 'Busca casa, entiende tu contrato y pide arreglos sin perder tu dinero', [
    L('u17l1', 'Buscar tu apartamento', 'Mirando anuncios en el teléfono, café en mano',
      'Ves un anuncio bonito y barato. Antes de enamorarte pregunta are utilities included: si luz y agua van aparte, la renta real es más alta.',
      [['for rent', 'se renta', 'for RENT'], ['studio', 'apartamento de un solo cuarto', 'STÚ-di-ou'], ['one bedroom', 'un cuarto para dormir', 'uan BÉD-rum'], ['utilities included', 'luz y agua incluidos', 'yu-TÍ-li-tis in-KLÚ-ded'], ['broker fee', 'cargo del corredor', 'BRÓU-ker FI'], ['viewing', 'visita para ver la casa', 'VIÚ-ing'], ['move in', 'mudarse a vivir', 'MUV IN'], ['neighborhood', 'barrio', 'NÉI-bor-jud']],
      [['Is this apartment for rent?', '¿Este apartamento se renta?', 'is dis a-PÁRT-ment for RENT'], ['Are utilities included in the rent?', '¿La luz y el agua están incluidos en la renta?', 'ar yu-TÍ-li-tis in-KLÚ-ded in da RENT'], ['Can I see it this Saturday?', '¿Puedo verlo este sábado?', 'kan ai SI it dis SÁ-ter-dei']]),
    L('u17l2', 'Tu contrato sin sorpresas', 'En la mesa, leyendo el contrato con calma',
      'El contrato dice cuánto pagas y cuándo. Busca tu due date y el late fee: pagar un día tarde puede costarte dinero extra cada mes.',
      [['lease renewal', 'renovar el contrato', 'LIS ri-NÚ-al'], ['rent increase', 'subida de la renta', 'RENT ÍN-kris'], ['late fee', 'cargo por pagar tarde', 'LÉIT FI'], ['due date', 'fecha de pago', 'DU DÉIT'], ['tenant', 'inquilino, el que renta', 'TÉ-nant'], ['notice', 'aviso con tiempo', 'NÓU-tis'], ['month to month', 'mes a mes, sin contrato largo', 'MONZ tu MONZ'], ['security deposit', 'depósito de seguridad', 'si-KIÚ-ri-ti di-PÓ-sit']],
      [['When is the rent due date?', '¿Cuál es la fecha de pago de la renta?', 'juen is da RENT DU DÉIT'], ['How much is the late fee?', '¿Cuánto es el cargo por pagar tarde?', 'jau MACH is da LÉIT FI'], ['I need thirty days notice', 'Necesito aviso de treinta días', 'ai NID ZÉR-ti DÉIS NÓU-tis']]),
    L('u17l3', 'Arreglos en tu casa', 'La cocina con una gotera, cubeta en el piso',
      'Cae agua del techo y pones una cubeta. Di there is a leak in the kitchen y pide tu arreglo por escrito, con fecha, para que no se olvide.',
      [['leak', 'gotera / fuga de agua', 'LIK'], ['clogged drain', 'desagüe tapado', 'KLOGD DRÉIN'], ['no hot water', 'sin agua caliente', 'NÓU JOT UÓ-ter'], ['heating', 'calefacción / calor de la casa', 'JÍ-ting'], ['radiator', 'radiador', 'RÉI-di-ei-tor'], ['superintendent', 'encargado del edificio', 'sú-per-in-TÉN-dent'], ['work order', 'orden de arreglo', 'UÉRK ÓR-der'], ['exterminator', 'el que mata insectos', 'ex-TÉR-mi-nei-tor']],
      [['There is a leak in the kitchen', 'Hay una gotera en la cocina', 'déar is a LIK in da KÍ-chen'], ['We have no hot water today', 'Hoy no tenemos agua caliente', 'ui JAV NÓU JOT UÓ-ter tu-DÉI'], ['Please send the superintendent tomorrow', 'Por favor manda al encargado mañana', 'PLIS SEND da sú-per-in-TÉN-dent tu-MÓ-rou']]),
    L('u17l4', 'Barato sin recibo, no', 'Un anuncio demasiado bueno, solo efectivo',
      'Te ofrecen casa barata pero solo efectivo y sin recibo. Di I need a written receipt: si no hay recibo ni visita, tu dinero puede desaparecer.',
      [['cash only', 'solo efectivo', 'KASH ÓUN-li'], ['written receipt', 'recibo por escrito', 'RÍ-ten ri-SÍT'], ['scam', 'estafa / trampa de dinero', 'SKAM'], ['too good to be true', 'demasiado bueno para ser verdad', 'TU GUD tu bi TRU'], ['verify', 'comprobar que es verdad', 'VÉ-ri-fai'], ['wire transfer', 'envío de dinero al instante', 'UÁIAR TRÁNS-fer'], ['in person', 'en persona, cara a cara', 'in PÉR-son'], ['walk away', 'irte sin pagar', 'UOK a-UÉI']],
      [['I need a written receipt, please', 'Necesito un recibo por escrito, por favor', 'ai NID a RÍ-ten ri-SÍT, PLIS'], ['Can I see the apartment in person?', '¿Puedo ver el apartamento en persona?', 'kan ai SI di a-PÁRT-ment in PÉR-son'], ['Cash only with no receipt is a scam', 'Solo efectivo sin recibo es una estafa', 'KASH ÓUN-li uiz NÓU ri-SÍT is a SKAM']]),
  ], 'A2'),
  // Unidad 18 · A2 familia y comunidad con detalle, preparación invisible:
  // LISTEN = quién es quién en la familia y a qué hora pasa el autobús sin
  // perder el dato final (A2 Key); SELECT/ASSIST = leer avisos de la escuela
  // y del barrio; ORDER = pasos para pedir ayuda en orden; SPEAK = presentar
  // a tu familia con razón; WRITE = mensaje corto a la escuela. Jefe-trampa
  // (u18l4): alguien nuevo dice soy familia y quiere llevarse a tu hijo ->
  // solo personas de tu lista, llama a mi contacto de emergencia.
  U('u18', 'Unidad 18 · Familia y comunidad con detalle', 'Presenta a tu familia, cuida a tus hijos y pide ayuda en tu barrio', [
    L('u18l1', 'Tu familia grande', 'Domingo en casa de tu mamá, mesa llena',
      'En la mesa hay mucha gente y tu amigo pregunta quién es quién. Di this is my cousin y luego tu tía y tu tío: uno por uno, sin prisa.',
      [['cousin', 'primo o prima', 'KÁ-sin'], ['aunt', 'tía', 'ANT'], ['uncle', 'tío', 'ÁN-kol'], ['nephew', 'sobrino', 'NÉ-fiu'], ['niece', 'sobrina', 'NIS'], ['grandmother', 'abuela', 'GRAND-má-der'], ['grandfather', 'abuelo', 'GRAND-fá-der'], ['grandparents', 'abuelos', 'GRAND-péar-ents']],
      [['My cousin lives near my house', 'Mi primo vive cerca de mi casa', 'mai KÁ-sin livs NÍAR mai JÁUS'], ['My aunt and uncle live here', 'Mi tía y mi tío viven aquí', 'mai ANT and ÁN-kol LIV JÍAR'], ['My grandmother cooks on Sundays', 'Mi abuela cocina los domingos', 'mai GRAND-má-der KUKS on SÁN-deis']]),
    L('u18l2', 'Cuidar a tus hijos', 'La puerta de la escuela, mochilas por todos lados',
      'Trabajas hasta tarde y tu hijo sale temprano. Pregunta is there homework help after school: así queda cuidado y con su tarea hecha.',
      [['babysitter', 'persona que cuida a tus hijos', 'BÉI-bi-sí-ter'], ['daycare', 'cuidado de niños pequeños', 'DÉI-kéar'], ['childcare', 'cuidado de niños', 'CHÁILD-kéar'], ['school bus', 'autobús de la escuela', 'SKUL BAS'], ['after school', 'después de la escuela', 'ÁF-ter SKUL'], ['homework help', 'ayuda con la tarea', 'JÓUM-uork JELP'], ['summer camp', 'campamento de verano', 'SÁ-mer KAMP'], ['crossing guard', 'persona que cruza niños en la calle', 'KRÓ-sing GARD']],
      [['We need a babysitter on Friday', 'Necesitamos quien cuide a los niños el viernes', 'ui NID a BÉI-bi-sí-ter on FRÁI-dei'], ['The school bus comes at seven', 'El autobús de la escuela viene a las siete', 'da SKUL BAS KAMS at SÉ-ven'], ['Is there homework help after school?', '¿Hay ayuda con la tarea después de la escuela?', 'is déar JÓUM-uork JELP ÁF-ter SKUL']]),
    L('u18l3', 'Tu barrio te ayuda', 'El centro del barrio, gente entrando y saliendo',
      'No tienes comida esta semana y da pena pedir. Di I want a library card y pregunta en el centro: pedir ayuda también es cuidar a tu familia.',
      [['neighbor', 'vecino o vecina', 'NÉI-bor'], ['community center', 'centro del barrio', 'ko-MIÚ-ni-ti SÉN-ter'], ['library card', 'tarjeta de la biblioteca', 'LÁI-bre-ri KARD'], ['food pantry', 'lugar que regala comida', 'FUD PÁN-tri'], ['volunteer', 'voluntario, ayuda sin cobrar', 'vo-lan-TÍAR'], ['block party', 'fiesta de tu cuadra', 'BLOK PÁR-ti'], ['playground', 'parque de juegos para niños', 'PLÉI-graund'], ['free lunch', 'almuerzo gratis', 'FRI LANCH']],
      [['My neighbor helps my family', 'Mi vecino ayuda a mi familia', 'mai NÉI-bor JELPS mai FÁ-mi-li'], ['I want a library card, please', 'Quiero una tarjeta de la biblioteca, por favor', 'ai UANT a LÁI-bre-ri KARD, PLIS'], ['We volunteer at the food pantry', 'Ayudamos sin cobrar donde regalan comida', 'ui vo-lan-TÍAR at da FUD PÁN-tri']]),
    L('u18l4', 'Solo personas de tu lista', 'La escuela llama: alguien quiere llevarse a tu hijo',
      'Llega alguien nuevo a recoger a tu hijo y dice soy familia. Di please call my emergency contact: solo las personas de tu lista pueden llevárselo.',
      [['emergency contact', 'persona a la que llaman si pasa algo', 'i-MÉR-yen-si KÓN-takt'], ['relative', 'familiar, de tu familia', 'RÉ-la-tiv'], ['godmother', 'madrina', 'GOD-má-der'], ['godfather', 'padrino', 'GOD-fá-der'], ['birthday party', 'fiesta de cumpleaños', 'BÉRZ-dei PÁR-ti'], ['family dinner', 'cena en familia', 'FÁ-mi-li DÍ-ner'], ['get together', 'reunirse / juntarse', 'GUET tu-GUÉ-der'], ['come over', 'venir a mi casa', 'KAM ÓU-ver']],
      [['Please call my emergency contact', 'Por favor llamen a mi contacto de emergencia', 'PLIS KOL mai i-MÉR-yen-si KÓN-takt'], ['Only Ana can pick up my son', 'Solo Ana puede recoger a mi hijo', 'ÓUN-li Á-na kan PIK AP mai SAN'], ['Come over for family dinner on Sunday', 'Ven a mi casa a cenar en familia el domingo', 'KAM ÓU-ver for FÁ-mi-li DÍ-ner on SÁN-dei']]),
  ], 'A2'),
  // Unidad 19 · A2 viajes y tiempo libre con detalle, preparación invisible:
  // LISTEN = hora del vuelo, asiento y aviso de retraso sin perder el dato
  // final (A2 Key); SELECT/ASSIST = leer el pase, horarios y precios;
  // ORDER = pasos de un viaje en orden; SPEAK = contar tu plan con razón;
  // WRITE = mensaje corto sobre tu fin de semana. Jefe-trampa (u19l4):
  // vuelo barato sin maleta y sin cambios -> mira el total, la maleta y
  // si puedes cambiarlo antes de pagar.
  U('u19', 'Unidad 19 · Viajes y tiempo libre con detalle', 'Viaja sin perderte, duerme fuera y disfruta tu fin de semana', [
    L('u19l1', 'Tu viaje paso a paso', 'En el aeropuerto, maleta en la mano',
      'Llegas al aeropuerto con tu maleta y buscas tu vuelo. Di I need a window seat y guarda tu boarding pass: es tu papel para subir al avión.',
      [['flight', 'vuelo', 'FLÁIT'], ['airport', 'aeropuerto', 'ÉAR-port'], ['suitcase', 'maleta grande', 'SÚT-kéis'], ['backpack', 'mochila', 'BÁK-pak'], ['boarding pass', 'papel para subir al avión', 'BÓR-ding PAS'], ['window seat', 'asiento junto a la ventana', 'UÍN-dou SIT'], ['aisle seat', 'asiento junto al pasillo', 'ÁIL SIT'], ['luggage', 'equipaje, tus maletas', 'LÁ-guich']],
      [['My flight leaves at six in the morning', 'Mi vuelo sale a las seis de la mañana', 'mai FLÁIT LIVS at SIKS in da MÓR-ning'], ['I need a window seat, please', 'Necesito un asiento junto a la ventana, por favor', 'ai NID a UÍN-dou SIT, PLIS'], ['Where is my boarding pass?', '¿Dónde está mi papel para subir al avión?', 'juéar is mai BÓR-ding PAS']]),
    L('u19l2', 'Dormir fuera de casa', 'Un hotel pequeño, llaves en la mano',
      'Duermes dos noches fuera y no sabes a qué hora salir. Pregunta what time is check out el primer día: así no pagas una noche extra sin querer.',
      [['hotel room', 'cuarto de hotel', 'jou-TÉL RUM'], ['check out', 'salir del hotel y entregar la llave', 'CHEK ÁUT'], ['weekend trip', 'viaje de fin de semana', 'UÍK-end TRIP'], ['road trip', 'viaje largo en carro', 'RÓUD TRIP'], ['souvenir', 'recuerdo que compras en un viaje', 'su-ve-NÍAR'], ['tour guide', 'persona que te enseña un lugar', 'TUR GÁID'], ['entrance fee', 'precio para entrar', 'ÉN-trans FI'], ['opening hours', 'horas en que está abierto', 'ÓU-pe-ning ÁU-ers']],
      [['We have a hotel room for two nights', 'Tenemos un cuarto de hotel por dos noches', 'ui JAV a jou-TÉL RUM for TU NÁITS'], ['What time is check out?', '¿A qué hora hay que salir del hotel?', 'juat TÁIM is CHEK ÁUT'], ['The museum is open from nine to five', 'El museo está abierto de nueve a cinco', 'da miu-SÍ-am is ÓU-pen from NÁIN tu FÁIV']]),
    L('u19l3', 'Tu tiempo libre', 'Sábado en el parque, sol y comida',
      'Es sábado y tus hijos quieren salir. Di we have a picnic on Sunday y elige un plan simple: parque, cine o playa, pero con hora y lugar claros.',
      [['movie theater', 'cine', 'MÚ-vi ZÍ-a-ter'], ['popcorn', 'palomitas de maíz', 'PÓP-korn'], ['concert', 'concierto, música en vivo', 'KÓN-sert'], ['museum', 'museo', 'miu-SÍ-am'], ['picnic', 'comida en el parque', 'PÍK-nik'], ['hiking', 'caminar en la montaña', 'JÁI-king'], ['beach', 'playa', 'BICH'], ['swimming pool', 'piscina / alberca', 'SUÍ-ming PUL']],
      [['We have a picnic in the park on Sunday', 'Tenemos una comida en el parque el domingo', 'ui JAV a PÍK-nik in da PARK on SÁN-dei'], ['I love swimming at the beach', 'Me encanta nadar en la playa', 'ai LOV SUÍ-ming at da BICH'], ['The concert starts at eight tonight', 'El concierto empieza a las ocho esta noche', 'da KÓN-sert STARTS at ÉIT tu-NÁIT']]),
    L('u19l4', 'Barato que sale caro', 'Un vuelo barato en la pantalla, letra pequeña abajo',
      'El vuelo se ve barato, pero la maleta va aparte y no puedes cambiarlo. Pregunta is a checked bag included: mira el total antes de pagar.',
      [['carry on', 'maleta pequeña que llevas contigo', 'KÁ-ri ON'], ['checked bag', 'maleta grande que entregas', 'CHEKT BAG'], ['delayed', 'con retraso, sale tarde', 'di-LÉID'], ['cancelled', 'cancelado, ya no sale', 'KÁN-seld'], ['refund', 'devolución de tu dinero', 'RÍ-fand'], ['change fee', 'cargo por cambiar tu boleto', 'CHÉINCH FI'], ['nonrefundable', 'sin devolución de dinero', 'non-ri-FÁN-da-bol'], ['sold out', 'todo vendido, no queda nada', 'SÓULD ÁUT']],
      [['Is a checked bag included in the price?', '¿Una maleta grande está incluida en el precio?', 'is a CHEKT BAG in-KLÚ-ded in da PRÁIS'], ['This ticket is nonrefundable', 'Este boleto no devuelve tu dinero', 'dis TÍ-ket is non-ri-FÁN-da-bol'], ['My flight is delayed by two hours', 'Mi vuelo tiene dos horas de retraso', 'mai FLÁIT is di-LÉID bai TU ÁU-ers']]),
  ], 'A2'),
  // Unidad 20 · A2 cierre: tu historia y tus planes, preparación invisible:
  // LISTEN = ayer, planes y fechas sin perder el dato final (A2 Key);
  // SELECT/ASSIST = leer mensajes cortos de planes y metas; ORDER = tu
  // historia en orden (primero, después, al final); SPEAK = contar tu
  // semana y tu plan con razón; WRITE = mensaje corto con tu meta.
  // Jefe-trampa (u20l4): te prometen inglés perfecto en siete días si
  // pagas hoy -> sin prueba y sin total claro no pagues, pide tiempo.
  U('u20', 'Unidad 20 · Tu historia y tus planes', 'Cuenta tu ayer, di tu mañana y cierra A2 hablando de tu vida', [
    L('u20l1', 'Contar tu ayer', 'Domingo en casa, contando tu semana',
      'Tu amigo pregunta qué hiciste el fin de semana. Di last weekend I worked y sigue con at first y after that: tu historia camina sola, sin prisa.',
      [['last weekend', 'el fin de semana pasado', 'LAST UÍK-end'], ['yesterday morning', 'ayer en la mañana', 'YÉS-ter-dei MÓR-ning'], ['the other day', 'el otro día, hace poco', 'di Á-der DÉI'], ['last month', 'el mes pasado', 'LAST MANZ'], ['last year', 'el año pasado', 'LAST YÍAR'], ['at first', 'al principio', 'at FÉRST'], ['after that', 'después de eso', 'ÁF-ter DAT'], ['second', 'segundo, el que va después del primero', 'SÉ-kond']],
      [['Last weekend I worked two days', 'El fin de semana pasado trabajé dos días', 'LAST UÍK-end ai UÉRKt TU DÉIS'], ['After that my brother felt better', 'Después de eso mi hermano se sintió mejor', 'ÁF-ter DAT mai BRÁ-der FELT BÉ-ter'], ['Two days ago I visited my mother', 'Hace dos días visité a mi mamá', 'TU DÉIS a-GÓU ai VÍ-si-ted mai MÁ-der']]),
    L('u20l2', 'Tus planes de mañana', 'En la cocina, hablando de tu futuro',
      'Quieres contar tu plan sin enredarte. Di next month I start a new job y añade tu meta: un paso, una fecha y una razón simple bastan.',
      [['next month', 'el mes que viene', 'NEXT MANZ'], ['next year', 'el año que viene', 'NEXT YÍAR'], ['in the future', 'en el futuro, más adelante', 'in da FIÚ-chur'], ['someday', 'algún día', 'SÁM-dei'], ['one day', 'un día, cuando llegue el momento', 'UAN DÉI'], ['goal', 'meta, lo que quieres lograr', 'GÓUL'], ['dream', 'sueño, lo que quieres para tu vida', 'DRIM'], ['hope', 'esperanza / espero que sí', 'JÓUP']],
      [['Next month I start a new job', 'El mes que viene empiezo un trabajo nuevo', 'NEXT MANZ ai START a NIU YOB'], ['My goal is to speak English every day', 'Mi meta es hablar inglés todos los días', 'mai GÓUL is tu SPIK ÍN-glish ÉV-ri DÉI'], ['One day I want my own business', 'Un día quiero mi propio negocio', 'UAN DÉI ai UANT mai ÓUN BÍS-nes']]),
    L('u20l3', 'Mejorar paso a paso', 'Practicando en el tren, sin pena',
      'Te equivocas hablando y quieres parar. Di I learn from my mistakes y sigue step by step: equivocarte también es avanzar, no es fallar.',
      [['step by step', 'paso a paso', 'STEP bai STEP'], ['little by little', 'poco a poco', 'LÍ-tol bai LÍ-tol'], ['every day', 'todos los días', 'ÉV-ri DÉI'], ['once a week', 'una vez por semana', 'UANS a UÍK'], ['twice a week', 'dos veces por semana', 'TUÁIS a UÍK'], ['practice', 'practicar', 'PRÁK-tis'], ['improve', 'mejorar', 'im-PRÚV'], ['mistake', 'error / equivocación', 'mis-TÉIK']],
      [['I practice English every day', 'Practico inglés todos los días', 'ai PRÁK-tis ÍN-glish ÉV-ri DÉI'], ['I learn from my mistakes', 'Aprendo de mis errores', 'ai LERN from mai mis-TÉIKS'], ['Little by little I improve my English', 'Poco a poco mejoro mi inglés', 'LÍ-tol bai LÍ-tol ai im-PRÚV mai ÍN-glish']]),
    L('u20l4', 'Sin magia, paso a paso', 'Un anuncio promete inglés perfecto en siete días',
      'Te prometen inglés perfecto en siete días si pagas hoy. Di I need time to decide: sin prueba y sin total claro, no pagues por una promesa.',
      [['decide', 'decidir, elegir con calma', 'di-SÁID'], ['choose', 'elegir', 'CHUS'], ['promise', 'promesa', 'PRÓ-mis'], ['keep going', 'seguir adelante, no parar', 'KIP GÓU-ing'], ['give up', 'rendirse, dejar de intentar', 'GUIV AP'], ['try again', 'intentarlo otra vez', 'TRÁI a-GUÉN'], ['proud', 'orgulloso de lo que lograste', 'PRÁUD'], ['ready for', 'listo para lo que sigue', 'RÉ-di for']],
      [['I need time to decide, please', 'Necesito tiempo para decidir, por favor', 'ai NID TÁIM tu di-SÁID, PLIS'], ['Please keep going and never give up', 'Por favor sigue adelante y nunca te rindas', 'PLIS KIP GÓU-ing and NÉ-ver GUIV AP'], ['I am proud of my English now', 'Estoy orgulloso de mi inglés ahora', 'ai am PRÁUD ov mai ÍN-glish NÁU']]),
  ], 'A2'),
  // Unidad 21 · B1: opinar simple y planes, preparación invisible:
  // LISTEN = opiniones con razón y planes con fecha (B1 Preliminary);
  // SELECT/ASSIST = leer opiniones y opciones; ORDER = opinión en orden
  // (idea, razón, ejemplo); SPEAK = opinar y defender tu plan hablando;
  // WRITE = mensaje corto con tu opinión y tu plan.
  // Jefe-trampa (u21l4): todos dicen que es lo mejor y te apuran a pagar
  // -> pide una razón y un ejemplo, compara y decide tú, sin presión.
  U('u21', 'Unidad 21 · Opina y haz tus planes', 'Di lo que piensas con una razón y arma tu plan paso a paso', [
    L('u21l1', 'Tu opinión con razón', 'Con amigos, hablando del barrio',
      'Te preguntan si el tren es mejor que el carro. Di in my opinion, the train is better y da tu razón: una idea y un porqué suenan fuertes.',
      [['in my opinion', 'en mi opinión, lo que yo pienso', 'in mai o-PÍ-nion'], ['I think that', 'yo creo que', 'ai ZINK dat'], ['that is why', 'por eso, esa es la razón', 'dat is UÁI'], ['for example', 'por ejemplo', 'for eg-SÁM-pol'], ['I agree', 'estoy de acuerdo', 'ai a-GRÍ'], ['I disagree', 'no estoy de acuerdo', 'ai dis-a-GRÍ'], ['point of view', 'punto de vista, cómo lo ves tú', 'PÓINT ov VIÚ'], ['reason', 'razón, el porqué', 'RÍ-son']],
      [['In my opinion the train is better', 'En mi opinión el tren es mejor', 'in mai o-PÍ-nion da TRÉIN is BÉ-ter'], ['I agree with you about the price', 'Estoy de acuerdo contigo sobre el precio', 'ai a-GRÍ uiz YU a-BÁUT da PRÁIS'], ['For example I save money every week', 'Por ejemplo ahorro dinero cada semana', 'for eg-SÁM-pol ai SÉIV MÁ-ni ÉV-ri UÍK']]),
    L('u21l2', 'Planes con fecha', 'En casa, calendario en la pared',
      'Quieres viajar, pero sin fecha el plan se duerme. Di I plan to travel in two weeks: plan con fecha y primer paso se vuelve real.',
      [['plan to', 'pensar hacer algo, tener un plan', 'PLAN tu'], ['next step', 'siguiente paso', 'NEXT STEP'], ['by Friday', 'para el viernes, antes del viernes', 'bai FRÁI-dei'], ['in two weeks', 'en dos semanas', 'in TU UÍKS'], ['prepare', 'preparar, dejar listo', 'pri-PÉAR'], ['book in advance', 'reservar con tiempo, antes', 'BUK in ad-VÁNS'], ['save money for', 'ahorrar dinero para algo', 'SÉIV MÁ-ni for'], ['backup plan', 'plan B, si el primero falla', 'BÁK-ap PLAN']],
      [['I plan to travel in two weeks', 'Pienso viajar en dos semanas', 'ai PLAN tu TRÁ-vel in TU UÍKS'], ['My next step is saving money', 'Mi siguiente paso es ahorrar dinero', 'mai NEXT STEP is SÉI-ving MÁ-ni'], ['We always need a backup plan', 'Siempre necesitamos un plan B', 'ui ÓL-ueis NID a BÁK-ap PLAN']]),
    L('u21l3', 'Dos opciones, tú eliges', 'Mirando dos trabajos en el teléfono',
      'Tienes dos trabajos y no sabes cuál tomar. Di on the other hand y mira lo bueno y lo malo de cada uno antes de elegir con calma.',
      [['option', 'opción, una de las salidas', 'ÓP-shon'], ['advantage', 'ventaja, lo bueno de algo', 'ad-VÁN-tich'], ['disadvantage', 'desventaja, lo malo de algo', 'dis-ad-VÁN-tich'], ['on the other hand', 'por otro lado', 'on di Á-der JAND'], ['however', 'sin embargo, pero ojo', 'jau-É-ver'], ['both options', 'las dos opciones', 'BÓUZ ÓP-shons'], ['either one', 'cualquiera de los dos', 'Í-der UAN'], ['choose between', 'elegir entre dos cosas', 'CHUS bi-TUÍN']],
      [['This option has one big advantage', 'Esta opción tiene una ventaja grande', 'dis ÓP-shon JAS UAN BIG ad-VÁN-tich'], ['On the other hand rent is cheaper there', 'Por otro lado la renta es más barata allá', 'on di Á-der JAND RENT is CHÍ-per DÉAR'], ['I must choose between two good jobs', 'Debo elegir entre dos trabajos buenos', 'ai MAST CHUS bi-TUÍN TU GUD YOBS']]),
    L('u21l4', 'Decide tú, sin presión', 'Un anuncio dice que todos lo compran hoy',
      'Todos dicen que es lo mejor y te apuran a pagar hoy. Di I need a reason and an example: compara precios y decide tú, sin presión.',
      [['pressure', 'presión, que te apuren a decir sí', 'PRÉ-shur'], ['popular', 'popular, que mucha gente conoce', 'PÓ-piu-lar'], ['review', 'opinión de alguien que ya lo probó', 'ri-VIÚ'], ['rating', 'nota con estrellas de un producto', 'RÉI-ting'], ['advertisement', 'anuncio que quiere venderte algo', 'ad-ver-TÁIS-ment'], ['compare prices', 'comparar precios antes de comprar', 'kom-PÉAR PRÁI-ses'], ['your own decision', 'tu propia decisión, la tuya', 'yor ÓUN di-SÍ-shon'], ['think for yourself', 'pensar por ti mismo', 'ZINK for yor-SÉLF']],
      [['Please do not pressure me today', 'Por favor no me apures hoy', 'PLIS du NOT PRÉ-shur mi tu-DÉI'], ['I always compare prices before buying', 'Siempre comparo precios antes de comprar', 'ai ÓL-ueis kom-PÉAR PRÁI-ses bi-FOR BÁI-ing'], ['This is my own decision now', 'Esta es mi propia decisión ahora', 'dis is mai ÓUN di-SÍ-shon NÁU']]),
  ], 'B1'),
  // Unidad 22 · B1: problemas y soluciones, preparación invisible:
  // LISTEN = problema, lugar y qué necesitas sin perder el dato (B1
  // Preliminary); SELECT/ASSIST = leer mensajes de ayuda y reclamos;
  // ORDER = problema en orden (qué pasa, qué pides, para cuándo);
  // SPEAK = explicar tu problema y pedir la solución hablando;
  // WRITE = mensaje corto con tu problema y lo que quieres.
  // Jefe-trampa (u22l4): arreglo gratis pero la letra pequeña cobra
  // visita y piezas -> total y garantía por escrito antes de aceptar.
  U('u22', 'Unidad 22 · Problemas y soluciones', 'Di qué pasa, pide la solución y no pagues cargos escondidos', [
    L('u22l1', 'Se rompió en casa', 'La cocina, con agua en el piso',
      'Se rompió un tubo y el agua no para. Di we need a plumber as soon as possible: di qué pasa, dónde pasa y qué necesitas, en ese orden.',
      [['plumber', 'plomero, el que arregla tubos y agua', 'PLÁ-mer'], ['electrician', 'electricista, el que arregla la luz', 'i-lek-TRÍ-shan'], ['stuck', 'atascado, que no se mueve', 'STAK'], ['broken pipe', 'tubo roto', 'BRÓU-ken PÁIP'], ['turn off the water', 'cerrar el agua', 'tern OF da UÓ-ter'], ['as soon as possible', 'lo antes posible, ya', 'as SUN as PÓ-si-bol'], ['in charge', 'a cargo, el responsable del lugar', 'in CHARCH'], ['make sure', 'asegurarse de que algo está bien', 'méik SHUR']],
      [['We need a plumber as soon as possible', 'Necesitamos un plomero lo antes posible', 'ui NID a PLÁ-mer as SUN as PÓ-si-bol'], ['Please turn off the water now', 'Por favor cierra el agua ahora', 'PLIS tern OF da UÓ-ter NÁU'], ['Can you make sure it is safe?', '¿Puedes asegurarte de que es seguro?', 'kan yu méik SHUR it is SÉIF']]),
    L('u22l2', 'Pedir una solución', 'En la tienda, con una caja rota',
      'Tu caja llegó rota y nadie te escucha. Di can customer service solve this problem: pide la solución con calma y di qué quieres en su lugar.',
      [['complain', 'quejarse, decir que algo está mal', 'kom-PLÉIN'], ['complaint', 'queja, lo que dices cuando algo sale mal', 'kom-PLÉINT'], ['solution', 'solución, la salida del problema', 'so-LÚ-shon'], ['solve', 'resolver, arreglar el problema', 'SOLV'], ['instead', 'en su lugar, en vez de eso', 'in-STÉD'], ['customer service', 'servicio al cliente, los que ayudan', 'KÁS-to-mer SÉR-vis'], ['damaged', 'dañado, roto o golpeado', 'DÁ-michd'], ['missing', 'que falta, que no llegó', 'MÍ-sing']],
      [['This box arrived damaged yesterday', 'Esta caja llegó dañada ayer', 'dis BOKS a-RÁIVD DÁ-michd YÉS-ter-dei'], ['I would like a solution instead', 'Quisiera una solución en su lugar', 'ai uud LÁIK a so-LÚ-shon in-STÉD'], ['Can customer service solve this problem?', '¿Puede servicio al cliente resolver este problema?', 'kan KÁS-to-mer SÉR-vis SOLV dis PRÓ-blem']]),
    L('u22l3', 'Llegas tarde, avisa', 'En el carro, camino al trabajo',
      'Tu carro no arranca y llegas tarde al trabajo. Di el problema real y tu hora de llegada: avisar temprano ayuda más que llegar callado.',
      [['traffic jam', 'tapón, mucho tráfico parado', 'TRÁ-fik YAM'], ['flat tire', 'goma pinchada, llanta sin aire', 'FLAT TÁI-er'], ['dead battery', 'batería muerta, carro que no arranca', 'DED BÁ-te-ri'], ['locked out', 'quedarse fuera sin llave', 'LOKT ÁUT'], ['tow truck', 'grúa, el camión que lleva carros', 'TÓU TRAK'], ['locksmith', 'cerrajero, el que abre puertas', 'LOK-smiz'], ['spare key', 'llave extra, la de repuesto', 'SPÉAR KI'], ['on my way', 'en camino, ya voy para allá', 'on mai UÉI']],
      [['I am stuck in a traffic jam', 'Estoy atascado en un tapón', 'ai am STAK in a TRÁ-fik YAM'], ['My car has a flat tire', 'Mi carro tiene una goma pinchada', 'mai KAR JAS a FLAT TÁI-er'], ['I am locked out of my apartment', 'Me quedé fuera de mi apartamento sin llave', 'ai am LOKT ÁUT ov mai a-PÁRT-ment']]),
    L('u22l4', 'Gratis con letra pequeña', 'Un técnico ofrece arreglo gratis hoy',
      'Te ofrecen arreglo gratis, pero la letra pequeña cobra la visita. Di please show me the total first: total y garantía por escrito antes de aceptar.',
      [['guarantee', 'garantía, promesa de arreglarlo si falla', 'ga-ran-TÍ'], ['hidden fee', 'cargo escondido, cobro que no te dijeron', 'JÍ-den FI'], ['pay extra', 'pagar extra, pagar más de lo dicho', 'péi ÉX-tra'], ['fine print', 'letra pequeña, lo que esconden abajo', 'FÁIN PRINT'], ['no refund', 'sin devolución de dinero', 'NÓU ri-FÁND'], ['store credit', 'crédito de tienda, dinero solo para esa tienda', 'STOR KRÉ-dit'], ['replace it', 'cambiarlo por otro nuevo', 'ri-PLÉIS it'], ['free repair', 'arreglo gratis, sin pagar', 'FRI ri-PÉAR']],
      [['Is there a hidden fee here?', '¿Hay un cargo escondido aquí?', 'is DÉAR a JÍ-den FI JÍAR'], ['Please show me the total first', 'Por favor enséñame el total primero', 'PLIS SHÓU mi da TÓU-tal FÉRST'], ['I will not pay extra without a guarantee', 'No pagaré extra sin una garantía', 'ai uil NOT péi ÉX-tra ui-DÁUT a ga-ran-TÍ']]),
  ], 'B1'),
  // Unidad 23 · B1: llamadas y correos cortos, preparación invisible:
  // LISTEN = datos y pedidos en llamada sin perder el número (B1
  // Preliminary); SELECT/ASSIST = leer correos y mensajes cortos;
  // ORDER = llamada y correo en orden (saludo, pedido, dato, cierre);
  // SPEAK = llamar, deletrear y confirmar hablando;
  // WRITE = correo corto con asunto claro y un solo pedido.
  // Jefe-trampa (u23l4): te llaman como si fuera tu banco y piden tu
  // código -> nunca lo des, cuelga y llama tú al número de tu tarjeta.
  U('u23', 'Unidad 23 · Llamadas y correos cortos', 'Llama sin miedo, deja tu dato claro y escribe correos que sí responden', [
    L('u23l1', 'Llamada sin miedo', 'En casa, teléfono en la oreja',
      'Te llaman y hablan muy rápido. Di please speak more slowly: pide calma, repite lo importante y no cuelgues con dudas en la cabeza.',
      [['hold on', 'espera un momento, no cuelgues', 'JOLD ON'], ['call you back', 'llamarte de vuelta en un rato', 'KOL yu BAK'], ['leave a message', 'dejar un mensaje grabado', 'LIV a MÉ-sich'], ['voicemail', 'buzón de voz, donde quedan mensajes', 'VÓIS-meil'], ['wrong number', 'número equivocado, no es aquí', 'RONG NÁM-ber'], ['speak more slowly', 'habla más despacio, por favor', 'SPIK mor SLÓU-li'], ['say that again', 'di eso otra vez', 'SÉI dat a-GUÉN'], ['hang up', 'colgar, terminar la llamada', 'JANG AP']],
      [['Please hold on for one minute', 'Por favor espera un minuto', 'PLIS JOLD ON for UAN MÍ-nit'], ['Can you call me back later today?', '¿Puedes llamarme de vuelta más tarde hoy?', 'kan yu KOL mi BAK LÉI-ter tu-DÉI'], ['Sorry this is the wrong number', 'Perdón, este es el número equivocado', 'SÓ-ri dis is da RONG NÁM-ber']]),
    L('u23l2', 'Deja tu dato claro', 'Con papel y lápiz junto al teléfono',
      'Te dan un número largo y se te olvida al colgar. Di can you spell your name: anota el dato, repítelo en voz alta y confírmalo antes de cerrar.',
      [['spell your name', 'deletrea tu nombre, letra por letra', 'SPEL yor NÉIM'], ['confirmation number', 'número que prueba tu reserva o pedido', 'kon-fer-MÉI-shon NÁM-ber'], ['reference number', 'número de tu caso para buscarlo rápido', 'RÉ-fe-rens NÁM-ber'], ['take notes', 'anotar lo importante en papel', 'TÉIK NÓUTS'], ['send a text', 'mandar un mensaje de texto', 'SEND a TEXT'], ['best time to call', 'mejor hora para llamarte', 'BEST TÁIM tu KOL'], ['reach me at', 'me encuentras en este número', 'RICH mi at'], ['extension', 'número extra para llegar a una persona', 'ex-TÉN-shon']],
      [['Can you spell your name please?', '¿Puedes deletrear tu nombre por favor?', 'kan yu SPEL yor NÉIM PLIS'], ['My confirmation number is on the paper', 'Mi número de confirmación está en el papel', 'mai kon-fer-MÉI-shon NÁM-ber is on da PÉI-per'], ['Please send a text with the address', 'Por favor manda un texto con la dirección', 'PLIS SEND a TEXT uiz di a-DRÉS']]),
    L('u23l3', 'Correo corto y claro', 'En la computadora, correo abierto',
      'Tu correo es largo y nadie responde. Di please check the attachment: asunto claro, un solo pedido y cierre amable se lee en diez segundos.',
      [['subject line', 'asunto del correo, el título corto', 'SÁB-yekt LÁIN'], ['attach a file', 'pegar un archivo al correo', 'a-TACH a FÁIL'], ['attachment', 'archivo pegado que va con el correo', 'a-TÁCH-ment'], ['forward this email', 'pasar este correo a otra persona', 'FÓR-uard dis Í-meil'], ['reply', 'responder un mensaje o correo', 'ri-PLÁI'], ['signature', 'tu nombre al final del correo', 'SÍG-na-chur'], ['send it again', 'mandarlo otra vez', 'SEND it a-GUÉN'], ['best regards', 'saludos cordiales, cierre amable', 'BEST ri-GÁRDS']],
      [['Please check the attachment today', 'Por favor revisa el archivo adjunto hoy', 'PLIS CHEK di a-TÁCH-ment tu-DÉI'], ['I will reply to this email tonight', 'Responderé este correo esta noche', 'ai uil ri-PLÁI tu dis Í-meil tu-NÁIT'], ['Best regards and thank you very much', 'Saludos cordiales y muchas gracias', 'BEST ri-GÁRDS and ZANK yu VÉ-ri MACH']]),
    L('u23l4', 'El banco no pide códigos', 'Te llaman y dicen que es urgente',
      'Te llaman como si fuera tu banco y piden tu código secreto. Di never share your secret code: cuelga y llama tú al número de tu tarjeta.',
      [['secret code', 'código secreto que solo tú debes saber', 'SÍ-kret KÓUD'], ['never share it', 'nunca lo compartas con nadie', 'NÉ-ver SHÉAR it'], ['official number', 'número verdadero de la empresa', 'o-FÍ-shal NÁM-ber'], ['back of your card', 'parte de atrás de tu tarjeta', 'BAK ov yor KARD'], ['pretend to be', 'hacerse pasar por otra persona', 'pri-TÉND tu BI'], ['urgent call', 'llamada que te apura a actuar ya', 'ÉR-yent KOL'], ['protect your money', 'cuidar tu dinero de ladrones', 'pro-TÉKT yor MÁ-ni'], ['report the call', 'avisar a la empresa de la llamada falsa', 'ri-PÓRT da KOL']],
      [['Never share your secret code with anyone', 'Nunca compartas tu código secreto con nadie', 'NÉ-ver SHÉAR yor SÍ-kret KÓUD uiz É-ni-uan'], ['I will call the official number myself', 'Yo mismo llamaré al número oficial', 'ai uil KOL di o-FÍ-shal NÁM-ber mai-SÉLF'], ['I will report the call today', 'Reportaré la llamada hoy', 'ai uil ri-PÓRT da KOL tu-DÉI']]),
  ], 'B1'),
  // Unidad 24 · B1: entrevistas de trabajo, preparación invisible:
  // LISTEN = preguntas de entrevista y datos del puesto (B1 Preliminary);
  // SELECT/ASSIST = leer ofertas y correos de trabajo;
  // ORDER = respuesta en orden (qué hago, ejemplo, por qué encajo);
  // SPEAK = presentarte y preguntar tú también hablando;
  // WRITE = mensaje corto con tu experiencia y tu fecha de inicio.
  // Jefe-trampa (u24l4): trabajo fácil que pide dinero para empezar
  // -> nunca pagues primero, un trabajo real te paga a ti.
  U('u24', 'Unidad 24 · Entrevistas de trabajo', 'Preséntate con un ejemplo, pregunta el sueldo y no pagues por trabajar', [
    L('u24l1', 'Cuéntame de ti', 'En una oficina, frente a la encargada',
      'Entras y te dicen tell me about yourself. Di tu trabajo, una cosa buena tuya y un ejemplo corto: así suenas seguro sin hablar de más.',
      [['job interview', 'entrevista de trabajo, hablar para conseguir el empleo', 'YOB ÍN-ter-viú'], ['tell me about yourself', 'cuéntame de ti, preséntate', 'TEL mi a-BÁUT yor-SÉLF'], ['strength', 'tu punto fuerte, lo que haces muy bien', 'STRENZ'], ['weakness', 'tu punto débil, lo que te cuesta', 'UÍK-nes'], ['hard worker', 'persona que trabaja duro y bien', 'JARD UÓR-ker'], ['team player', 'persona que trabaja bien con otros', 'TIM PLÉI-er'], ['learn fast', 'aprender rápido, sin tardar mucho', 'LERN FAST'], ['good fit', 'buena opción para ese trabajo', 'GUD FIT']],
      [['I am a hard worker and I learn fast', 'Trabajo duro y aprendo rápido', 'ai am a JARD UÓR-ker and ai LERN FAST'], ['I work well with a team every day', 'Trabajo bien con un equipo cada día', 'ai UORK UEL uiz a TIM ÉV-ri DÉI'], ['I think I am a good fit for this job', 'Creo que encajo bien en este trabajo', 'ai ZINK ai am a GUD FIT for dis YOB']]),
    L('u24l2', 'Tu papel y tu horario', 'Con tu hoja en la mano, listo para entrar',
      'Llevas tu hoja con tu experiencia y te preguntan cuándo empiezas. Di I can start next Monday: fecha clara y papel listo dan confianza.',
      [['resume', 'hoja con tu experiencia de trabajo', 'RÉ-su-mei'], ['cover letter', 'carta corta que va con tu hoja', 'KÁ-ver LÉ-ter'], ['available to start', 'listo para empezar en esa fecha', 'a-VÉI-la-bol tu START'], ['reference', 'persona que habla bien de tu trabajo', 'RÉ-fe-rens'], ['start date', 'fecha en que empiezas el trabajo', 'START DÉIT'], ['weekend hours', 'horas de sábado y domingo', 'UÍK-end ÁU-ers'], ['night shift', 'turno de noche', 'NÁIT SHIFT'], ['two weeks notice', 'avisar dos semanas antes de irte', 'TU UÍKS NÓU-tis']],
      [['I can start next Monday morning', 'Puedo empezar el próximo lunes en la mañana', 'ai KAN START NEXT MÁN-dei MÓR-ning'], ['My resume is ready for you today', 'Mi hoja de experiencia está lista para ti hoy', 'mai RÉ-su-mei is RÉ-di for YU tu-DÉI'], ['I can work weekend hours too', 'También puedo trabajar horas el fin de semana', 'ai KAN UORK UÍK-end ÁU-ers TU']]),
    L('u24l3', 'Pregunta tú también', 'Al final de la entrevista, tu turno de preguntar',
      'La entrevista casi termina y te toca preguntar. Di what is the salary: sueldo, entrenamiento y próximos pasos se preguntan sin pena.',
      [['salary', 'sueldo, lo que te pagan por tu trabajo', 'SÁ-la-ri'], ['benefits', 'ayudas extra como salud y días libres', 'BÉ-ne-fits'], ['paid training', 'entrenamiento que te pagan mientras aprendes', 'PÉID TRÉI-ning'], ['days off each week', 'días libres cada semana', 'DÉIS OF ICH UÍK'], ['grow in this job', 'crecer y subir en este trabajo', 'GRÓU in dis YOB'], ['questions for me', 'preguntas para mí, tu turno de preguntar', 'KUÉS-chons for MI'], ['next steps', 'próximos pasos, qué sigue ahora', 'NEXT STEPS'], ['hear back soon', 'recibir respuesta pronto', 'JÍAR BAK SUN']],
      [['What is the salary for this job?', '¿Cuál es el sueldo de este trabajo?', 'juat is da SÁ-la-ri for dis YOB'], ['Do you offer paid training here?', '¿Ofrecen entrenamiento pagado aquí?', 'du yu Ó-fer PÉID TRÉI-ning JÍAR'], ['When will I hear back from you?', '¿Cuándo recibiré respuesta de ustedes?', 'uen uil ai JÍAR BAK from YU']]),
    L('u24l4', 'No pagues por trabajar', 'Un mensaje ofrece trabajo fácil y rápido',
      'Te ofrecen un trabajo fácil, pero piden dinero para empezar. Di I will not pay to start: un trabajo real te paga a ti, tú no pagas primero.',
      [['training fee', 'cobro por entrenarte antes de empezar', 'TRÉI-ning FI'], ['gift card', 'tarjeta de regalo que usan los ladrones', 'GIFT KARD'], ['send money first', 'mandar dinero primero, antes de todo', 'SEND MÁ-ni FÉRST'], ['real company', 'empresa verdadera, que sí existe', 'RÍ-al KÁM-pa-ni'], ['check the company', 'revisar si la empresa es de verdad', 'CHEK da KÁM-pa-ni'], ['job scam', 'trabajo falso para robarte dinero', 'YOB SKAM'], ['pay to start', 'pagar para poder empezar a trabajar', 'PÉI tu START'], ['official email', 'correo verdadero de la empresa', 'o-FÍ-shal Í-meil']],
      [['I will not pay to start a job', 'No pagaré para empezar un trabajo', 'ai uil NOT PÉI tu START a YOB'], ['Please send the offer from an official email', 'Por favor manda la oferta desde un correo oficial', 'PLIS SEND di Ó-fer from an o-FÍ-shal Í-meil'], ['I need to check the company first', 'Necesito revisar la empresa primero', 'ai NID tu CHEK da KÁM-pa-ni FÉRST']]),
  ], 'B1'),
  // Unidad 25 · B1: contar historias completas, preparación invisible:
  // LISTEN = seguir una historia y cazar el orden de los hechos (B1
  // Preliminary); SELECT/ASSIST = leer historias cortas y su final;
  // ORDER = historia en orden (empieza, pasa algo, termina);
  // SPEAK = contar tu historia sin parar con principio y final;
  // WRITE = historia corta con qué pasó y cómo te sentiste.
  // Jefe-trampa (u25l4): un rumor jugoso que todos repiten sin saber
  // -> no lo pases, revisa los hechos y cuenta solo la verdad.
  U('u25', 'Unidad 25 · Cuenta tu historia', 'Empieza, sigue sin perderte y termina contando cómo te sentiste', [
    L('u25l1', 'Empieza tu historia', 'En la cocina, contando lo de anoche',
      'Anoche ibas a casa y oíste un ruido. Di one day o last night y suddenly: así tu historia empieza clara y todos quieren oír más.',
      [['early that morning', 'temprano esa mañana', 'ÉR-li dat MÓR-ning'], ['years ago', 'hace años, mucho tiempo atrás', 'YÍARS a-GÓU'], ['suddenly', 'de repente, sin aviso', 'SÁ-den-li'], ['out of nowhere', 'de la nada, apareció sin aviso', 'ÁUT ov NÓU-juer'], ['I was walking', 'yo iba caminando', 'ai UAS UÓ-king'], ['I heard a noise', 'oí un ruido', 'ai JERD a NÓIS'], ['I turned around', 'me di la vuelta para mirar', 'ai TERND a-RÁUND'], ['it turned out', 'resultó que, al final era otra cosa', 'it TERND ÁUT']],
      [['One day I was walking home alone', 'Un día iba caminando a casa solo', 'UAN DÉI ai UAS UÓ-king JÓUM a-LÓUN'], ['Suddenly I heard a loud noise behind me', 'De repente oí un ruido fuerte detrás de mí', 'SÁ-den-li ai JERD a LÁUD NÓIS bi-JÁIND MI'], ['It turned out to be my neighbor', 'Resultó que era mi vecino', 'it TERND ÁUT tu BI mai NÉI-bor']]),
    L('u25l2', 'Sigue sin perderte', 'Contando el viaje a tu hermana',
      'Tu historia se enreda y tu hermana se pierde. Di a few minutes later y at that moment: marcas el tiempo y nadie se pierde en el medio.',
      [['meanwhile', 'mientras tanto, al mismo tiempo', 'MÍN-uail'], ['at that moment', 'en ese momento exacto', 'at DAT MÓU-ment'], ['just then', 'justo en ese instante', 'YAST DEN'], ['a few minutes later', 'unos minutos después', 'a FIÚ MÍ-nits LÉI-ter'], ['in the end', 'al final de todo', 'in di END'], ['before I knew it', 'antes de darme cuenta', 'bi-FOR ai NIÚ IT'], ['later that day', 'más tarde ese mismo día', 'LÉI-ter dat DÉI'], ['without stopping', 'sin parar, seguido', 'ui-DÁUT STÓ-ping']],
      [['A few minutes later the rain stopped', 'Unos minutos después paró la lluvia', 'a FIÚ MÍ-nits LÉI-ter da RÉIN STOPT'], ['At that moment I saw my brother', 'En ese momento vi a mi hermano', 'at DAT MÓU-ment ai SO mai BRÁ-der'], ['Little by little we walked home together', 'Poco a poco caminamos a casa juntos', 'LÍ-tol bai LÍ-tol ui UOKT JÓUM tu-GUÉ-der']]),
    L('u25l3', 'Di cómo te sentiste', 'En el parque, recordando el susto',
      'Cuentas el susto pero no dices cómo te sentiste. Di I could not believe it: el sentimiento hace que tu historia se sienta de verdad.',
      [['I felt scared', 'me sentí asustado', 'ai FELT SKÉARD'], ['relieved', 'aliviado, ya pasó el peligro', 'ri-LÍVD'], ['surprised', 'sorprendido, no lo esperaba', 'ser-PRÁISD'], ['I could not believe it', 'no lo podía creer', 'ai KUD NOT bi-LÍV IT'], ['my heart was beating fast', 'mi corazón latía muy rápido', 'mai JART UAS BÍ-ting FAST'], ['I started to laugh', 'empecé a reírme', 'ai STÁR-ted tu LAF'], ['I will never forget it', 'nunca lo voy a olvidar', 'ai UIL NÉ-ver for-GUÉT IT'], ['what a day', 'qué día, fue un día increíble', 'JUAT a DÉI']],
      [['I could not believe my eyes that day', 'No podía creer lo que veía ese día', 'ai KUD NOT bi-LÍV mai ÁIS dat DÉI'], ['I felt relieved after arriving home', 'Me sentí aliviado después de llegar a casa', 'ai FELT ri-LÍVD ÁF-ter a-RÁI-ving JÓUM'], ['We started to laugh about it later', 'Empezamos a reírnos de eso después', 'ui STÁR-ted tu LAF a-BÁUT IT LÉI-ter']]),
    L('u25l4', 'No pases el rumor', 'En el trabajo, todos hablan de alguien',
      'Todos repiten una historia jugosa de un compañero y nadie sabe si es verdad. Di do not spread a rumor: revisa los hechos primero.',
      [['rumor', 'rumor, historia que nadie ha probado', 'RÚ-mor'], ['gossip', 'chisme, hablar de otros sin prueba', 'GÓ-sip'], ['spread a rumor', 'pasar un rumor a más gente', 'SPRED a RÚ-mor'], ['check the facts', 'revisar los hechos, buscar la verdad', 'CHEK da FAKTS'], ['the whole truth', 'toda la verdad, sin esconder nada', 'da JÓUL TRUZ'], ['make up a story', 'inventar una historia falsa', 'MÉIK AP a STÓ-ri'], ['hurt someone', 'hacer daño a alguien', 'JERT SÁM-uan'], ['say you are sorry', 'pedir perdón de verdad', 'SÉI yu ar SÓ-ri']],
      [['Do not spread a rumor about anyone', 'No pases un rumor sobre nadie', 'du NOT SPRED a RÚ-mor a-BÁUT É-ni-uan'], ['I need to check the facts first', 'Necesito revisar los hechos primero', 'ai NID tu CHEK da FAKTS FÉRST'], ['I am sorry I made up that story', 'Perdón por inventar esa historia', 'ai am SÓ-ri ai MÉID AP dat STÓ-ri']]),
  ], 'B1'),
  // Unidad 26 · B1: dinero y presupuesto, preparación invisible:
  // LISTEN = precios, pagos y ofertas con trampa (B1 Preliminary);
  // SELECT/ASSIST = leer cuentas, correos del banco y ofertas;
  // ORDER = plan de dinero en orden (entra, sale, queda, ahorro);
  // SPEAK = explicar tu plan y decir que no sin pena hablando;
  // WRITE = mensaje corto con tu meta y tu pago de cada mes.
  // Jefe-trampa (u26l4): oferta cero interés que te apura a firmar hoy
  // -> pide el total final, llévalo a casa y piénsalo sin presión.
  U('u26', 'Unidad 26 · Dinero y presupuesto', 'Mira lo que entra y lo que sale, ahorra un poco y no firmes apurado', [
    L('u26l1', 'Tu presupuesto del mes', 'En la mesa, con tus cuentas del mes',
      'Te pagan el viernes y el lunes ya no queda nada. Di my budget helps me: anota lo que entra y lo que sale, y el dinero deja de escaparse.',
      [['budget', 'presupuesto, tu plan para el dinero del mes', 'BÁ-yet'], ['income', 'lo que te entra de dinero cada mes', 'ÍN-kom'], ['monthly expenses', 'gastos de cada mes, como renta y comida', 'MÁNZ-li ex-PÉN-ses'], ['savings goal', 'meta de ahorro, lo que quieres guardar', 'SÉI-vings GÓUL'], ['spending', 'lo que gastas, salida de dinero', 'SPÉN-ding'], ['fixed costs', 'gastos fijos que pagas siempre igual', 'FIXT KOSTS'], ['leftover money', 'dinero que te sobra al final', 'LEFT-ou-ver MÁ-ni'], ['track your money', 'seguir tu dinero, anotar cada gasto', 'TRAK yor MÁ-ni']],
      [['My budget helps me every month', 'Mi presupuesto me ayuda cada mes', 'mai BÁ-yet JELPS mi ÉV-ri MANZ'], ['I track my money every week', 'Sigo mi dinero cada semana', 'ai TRAK mai MÁ-ni ÉV-ri UÍK'], ['My savings goal is five hundred dollars', 'Mi meta de ahorro es quinientos dólares', 'mai SÉI-vings GÓUL is FÁIV JÁN-dred DÓ-lars']]),
    L('u26l2', 'Ahorra sin sufrir', 'En el supermercado, mirando precios',
      'Quieres guardar dinero, pero todo se va en comida de la calle. Di I save a little every payday: un poco cada pago crece sin que duela.',
      [['emergency fund', 'dinero guardado para un problema grande', 'i-MÉR-yen-si FAND'], ['automatic savings', 'ahorro solo, sale sin que lo pienses', 'o-to-MÁ-tik SÉI-vings'], ['cut back', 'recortar un gasto, gastar menos en eso', 'KAT BAK'], ['cook at home', 'cocinar en casa en vez de comprar fuera', 'KUK at JÓUM'], ['wait one day', 'esperar un día antes de comprar', 'UÉIT UAN DÉI'], ['impulse buy', 'compra de impulso, sin pensar antes', 'ÍM-pols BÁI'], ['secondhand', 'de segunda mano, usado pero bueno', 'SÉ-kond-jand'], ['small steps', 'pasos pequeños, poco a poco', 'SMOL STEPS']],
      [['I save a little every payday', 'Ahorro un poco cada día de pago', 'ai SÉIV a LÍ-tol ÉV-ri PÉI-dei'], ['An emergency fund protects my family', 'Un fondo de emergencia protege a mi familia', 'an i-MÉR-yen-si FAND pro-TÉKTS mai FÁ-mi-li'], ['I wait one day before I buy it', 'Espero un día antes de comprarlo', 'ai UÉIT UAN DÉI bi-FOR ai BÁI IT']]),
    L('u26l3', 'Deudas y tarjetas', 'Mirando el correo de tu tarjeta',
      'Pagas solo lo mínimo y la deuda nunca baja. Di I pay my card on time: paga más que el mínimo y la deuda se acaba mucho antes.',
      [['minimum payment', 'pago mínimo, lo menos que aceptan', 'MÍ-ni-mom PÉI-ment'], ['interest rate', 'lo extra que pagas por deber dinero', 'ÍN-te-rest RÉIT'], ['payment deadline', 'fecha límite para pagar sin castigo', 'PÉI-ment DÉD-lain'], ['pay on time', 'pagar a tiempo, antes de la fecha', 'PÉI on TÁIM'], ['late payment charge', 'cargo por pagar tarde, castigo en dinero', 'LÉIT PÉI-ment CHARCH'], ['card balance', 'lo que debes en tu tarjeta hoy', 'KARD BÁ-lans'], ['owe money', 'deber dinero a alguien', 'ÓU MÁ-ni'], ['debt free', 'sin deudas, no debes nada', 'DET FRI']],
      [['I pay my card on time every month', 'Pago mi tarjeta a tiempo cada mes', 'ai PÉI mai KARD on TÁIM ÉV-ri MANZ'], ['The minimum payment is not enough', 'El pago mínimo no es suficiente', 'da MÍ-ni-mom PÉI-ment is NOT i-NÁF'], ['I want to be debt free soon', 'Quiero estar sin deudas pronto', 'ai UANT tu BI DET FRI SUN']]),
    L('u26l4', 'Cero interés con trampa', 'En una tienda, te apuran a firmar hoy',
      'Te dicen cero interés, pero solo si firmas hoy mismo. Di I need to think it over: pide el total final y llévalo a casa sin presión.',
      [['zero percent', 'cero por ciento, dicen que sin extra', 'SÍ-rou per-SÉNT'], ['read the terms', 'leer las reglas del papel antes de firmar', 'RID da TERMS'], ['total cost', 'costo total, todo lo que pagas al final', 'TÓU-tal KOST'], ['monthly payment', 'pago de cada mes', 'MÁNZ-li PÉI-ment'], ['sign here today', 'firma aquí hoy, te apuran a firmar', 'SÁIN JÍAR tu-DÉI'], ['pressure to sign', 'presión para firmar sin pensar', 'PRÉ-shur tu SÁIN'], ['think it over', 'pensarlo con calma antes de decidir', 'ZINK it ÓU-ver'], ['leave without buying', 'irte sin comprar, decir que no', 'LIV ui-DÁUT BÁI-ing']],
      [['I need to think it over first', 'Necesito pensarlo con calma primero', 'ai NID tu ZINK it ÓU-ver FÉRST'], ['Tell me the total cost please', 'Dime el costo total por favor', 'TEL mi da TÓU-tal KOST PLIS'], ['I will leave without buying today', 'Me voy sin comprar hoy', 'ai UIL LIV ui-DÁUT BÁI-ing tu-DÉI']]),
  ], 'B1'),
  // Unidad 27 · B1: tecnología sin miedo, preparación invisible:
  // LISTEN = avisos del teléfono y mensajes de ayuda (B1 Preliminary);
  // SELECT/ASSIST = leer pantallas, ajustes y mensajes cortos;
  // ORDER = pasos en orden (abrir, buscar, tocar, guardar);
  // SPEAK = pedir ayuda con tu teléfono hablando sin pena;
  // WRITE = mensaje corto pidiendo ayuda con un problema.
  // Jefe-trampa (u27l4): mensaje falso que te apura a tocar un enlace
  // -> no toques nada, entra tú por la app oficial y revisa ahí.
  U('u27', 'Unidad 27 · Tecnología sin miedo', 'Usa tu teléfono con calma, cuida tu cuenta y no toques enlaces falsos', [
    L('u27l1', 'Tu teléfono sin miedo', 'En casa, tu teléfono casi sin batería',
      'Tu teléfono se apaga en la calle y no sabes por qué. Di my battery is low: carga tu teléfono en la noche y revisa la batería antes de salir.',
      [['phone settings', 'ajustes de tu teléfono, donde cambias todo', 'FÓUN SÉ-tings'], ['touch screen', 'pantalla que tocas con el dedo', 'TACH SKRIN'], ['low battery', 'poca batería, casi se apaga', 'LÓU BÁ-te-ri'], ['phone charger', 'cargador de tu teléfono', 'FÓUN CHÁR-yer'], ['connect to wi-fi', 'conectarte al internet de la casa', 'ko-NÉKT tu UÁI-fai'], ['airplane mode', 'modo avión, apaga llamadas e internet', 'ÉAR-plein MÓUD'], ['screen brightness', 'qué tan clara se ve tu pantalla', 'SKRIN BRÁIT-nes'], ['volume button', 'botón para subir o bajar el sonido', 'VÓL-ium BÁ-ton']], 
      [['The low battery warning is on my screen', 'El aviso de poca batería está en mi pantalla', 'da LÓU BÁ-te-ri UÓR-ning is on mai SKRIN'], ['Please connect me to the wi-fi', 'Por favor conéctame al wi-fi', 'PLIS ko-NÉKT mi tu da UÁI-fai'], ['I left my phone charger at home', 'Dejé mi cargador de teléfono en casa', 'ai LEFT mai FÓUN CHÁR-yer at JÓUM']]),
    L('u27l2', 'Apps y mensajes', 'Con tu hermana, hablando por video',
      'Tu hermana te llama por video y no sabes contestar. Di video call: toca el botón verde, mira a la cámara y habla como en persona.',
      [['download the app', 'bajar la aplicación a tu teléfono', 'DÁUN-loud di AP'], ['software update', 'mejora nueva para tu teléfono', 'SÓFT-uer ap-DÉIT'], ['video call', 'llamada donde se ven las caras', 'VÍ-deo KOL'], ['voice message', 'mensaje grabado con tu voz', 'VÓIS MÉ-sach'], ['group chat', 'chat con varias personas a la vez', 'GRUP CHAT'], ['mute notifications', 'silenciar los avisos del teléfono', 'MIÚT nou-ti-fi-KÉI-shons'], ['delete old photos', 'borrar fotos viejas que no necesitas', 'di-LÍT ÓULD FÓU-tous'], ['storage is full', 'memoria llena, no cabe nada más', 'STÓ-rich is FUL']], 
      [['I need to download the app today', 'Necesito bajar la aplicación hoy', 'ai NID tu DÁUN-loud di AP tu-DÉI'], ['We have a video call tonight', 'Tenemos una llamada de video esta noche', 'ui JAV a VÍ-deo KOL tu-NÁIT'], ['My storage is full of photos', 'Mi memoria está llena de fotos', 'mai STÓ-rich is FUL ov FÓU-tous']]),
    L('u27l3', 'Tu cuenta segura', 'En la mesa, cuidando tus fotos y tu dinero',
      'Usas la misma clave en todo y un día te la roban. Di strong password: una clave larga y distinta en cada cuenta cuida tu dinero.',
      [['strong password', 'clave fuerte, larga y difícil de adivinar', 'STRONG PÁS-uord'], ['forgot my password', 'olvidé mi clave, no la recuerdo', 'for-GÓT mai PÁS-uord'], ['reset your password', 'hacer una clave nueva para entrar', 'ri-SÉT yor PÁS-uord'], ['two-step code', 'código extra que te llega al teléfono', 'TU-STEP KÓUD'], ['verify your account', 'probar que la cuenta es tuya de verdad', 'VÉ-ri-fai yor a-KÁUNT'], ['share your location', 'compartir dónde estás ahora mismo', 'SHÉAR yor lou-KÉI-shon'], ['back up your photos', 'guardar copia de tus fotos en otro lugar', 'BAK AP yor FÓU-tous'], ['private account', 'cuenta privada, solo tus amigos la ven', 'PRÁI-vet a-KÁUNT']], 
      [['Use a strong password for every account', 'Usa una clave fuerte en cada cuenta', 'IÚS a STRONG PÁS-uord for ÉV-ri a-KÁUNT'], ['I forgot my password yesterday', 'Olvidé mi clave ayer', 'ai for-GÓT mai PÁS-uord YÉS-ter-dei'], ['Never share your two-step code', 'Nunca compartas tu código extra', 'NÉ-ver SHÉAR yor TU-STEP KÓUD']]),
    L('u27l4', 'No toques ese enlace', 'Te llega un mensaje raro a tu teléfono',
      'Un mensaje dice que tu cuenta se cierra hoy si no tocas el enlace. Di do not click: entra tú por la app oficial y revisa ahí con calma.',
      [['suspicious message', 'mensaje raro que huele a trampa', 'sas-PÍ-shos MÉ-sach'], ['fake link', 'enlace falso para robarte la cuenta', 'FÉIK LINK'], ['do not click', 'no toques eso, ni por curiosidad', 'du NOT KLIK'], ['official app', 'aplicación verdadera de la empresa', 'o-FÍ-shal AP'], ['free phone offer', 'oferta de teléfono gratis, casi siempre trampa', 'FRI FÓUN Ó-fer'], ['check the sender', 'revisar quién te mandó el mensaje', 'CHEK da SÉN-der'], ['report the message', 'avisar que ese mensaje es una trampa', 'ri-PÓRT da MÉ-sach'], ['delete the message', 'borrar el mensaje sin tocar nada', 'di-LÍT da MÉ-sach']], 
      [['Do not click that fake link', 'No toques ese enlace falso', 'du NOT KLIK dat FÉIK LINK'], ['This suspicious message looks fake today', 'Este mensaje raro se ve falso hoy', 'dis sas-PÍ-shos MÉ-sach LUKS FÉIK tu-DÉI'], ['I will open the official app myself', 'Yo mismo abriré la aplicación oficial', 'ai UIL ÓU-pen di o-FÍ-shal AP mai-SÉLF']]),
  ], 'B1'),
  // Unidad 28 · B1: trabajo en equipo y reuniones simples, preparación invisible:
  // LISTEN = ideas y tareas dichas en una reunión corta (B1 Preliminary);
  // SELECT/ASSIST = leer notas, listas de tareas y mensajes del equipo;
  // ORDER = reunión en orden (saludo, idea, tarea, fecha, cierre);
  // SPEAK = dar tu idea y pedir tu parte clara hablando sin pena;
  // WRITE = mensaje corto con tu tarea y tu fecha de entrega.
  // Jefe-trampa (u28l4): todos dicen sí pero nadie anota quién hace qué
  // -> pide escribir cada parte con nombre y fecha antes de cerrar.
  U('u28', 'Unidad 28 · Trabajo en equipo', 'Trabaja con otros, di tu idea en la reunión y deja cada tarea clara', [
    L('u28l1', 'Tu equipo de trabajo', 'En el trabajo, empieza el turno con tu equipo',
      'Trabajas solo y terminas cansado y tarde. Di we work as a team: cada quien hace una parte y el trabajo sale más rápido para todos.',
      [['work as a team', 'trabajar en equipo, cada quien ayuda', 'UORK as a TIM'], ['teammate', 'compañero de equipo, trabaja contigo', 'TIM-meit'], ['share the work', 'repartir el trabajo entre todos', 'SHÉAR da UORK'], ['take turns', 'turnarse, hoy tú y mañana yo', 'TÉIK TERNS'], ['help each other', 'ayudarse unos a otros', 'JELP ich Á-der'], ['clear role', 'parte clara, sabes qué te toca hacer', 'KLÍAR RÓUL'], ['fair share', 'parte justa, ni más ni menos que otros', 'FÉAR SHÉAR'], ['finish together', 'terminar juntos, nadie se queda solo', 'FÍ-nish tu-GUÉ-der']],
      [['We work as a team every day', 'Trabajamos en equipo cada día', 'ui UORK as a TIM ÉV-ri DÉI'], ['Let us share the work fairly today', 'Repartamos el trabajo justo hoy', 'let AS SHÉAR da UORK FÉAR-li tu-DÉI'], ['My teammate helps me when I am busy', 'Mi compañero me ayuda cuando estoy ocupado', 'mai TIM-meit JELPS mi uen ai am BÍ-si']]),
    L('u28l2', 'Reunión corta sin miedo', 'Una reunión corta antes de abrir la tienda',
      'En la reunión hablan rápido y te quedas callado. Di can I ask a question: preguntar claro es mejor que salir sin entender tu tarea.',
      [['weekly meeting', 'reunión de cada semana con tu equipo', 'UÍK-li MÍ-ting'], ['meeting notes', 'notas de la reunión, lo que se dijo', 'MÍ-ting NÓUTS'], ['any questions', '¿alguna pregunta?, momento de preguntar', 'É-ni KUÉS-chons'], ['speak up', 'hablar, decir tu idea sin pena', 'SPIK AP'], ['listen first', 'escuchar primero, antes de responder', 'LÍ-sen FÉRST'], ['good point', 'buen punto, buena idea de otro', 'GUD PÓINT'], ['let us start', 'empecemos, vamos a comenzar ya', 'let AS START'], ['on the same page', 'todos entienden lo mismo, sin duda', 'on da SÉIM PÉICH']],
      [['Can I ask a question please', '¿Puedo hacer una pregunta por favor?', 'kan ai ASK a KUÉS-chon PLIS'], ['That is a good point thank you', 'Ese es un buen punto, gracias', 'dat is a GUD PÓINT ZANK YU'], ['Let us start the weekly meeting now', 'Empecemos la reunión semanal ahora', 'let AS START da UÍK-li MÍ-ting NÁU']]),
    L('u28l3', 'Tu idea y tu tarea', 'Con tu equipo, repartiendo el trabajo del día',
      'Tienes una idea buena pero no sabes decirla. Di I have an idea: di tu idea corta, tu razón y qué parte puedes hacer tú.',
      [['I have an idea', 'tengo una idea, quiero decirla', 'ai JAV an ai-DÍ-a'], ['my part is', 'mi parte es, esto me toca a mí', 'mai PART is'], ['your part is', 'tu parte es, esto te toca a ti', 'yor PART is'], ['action plan', 'plan de acción, pasos para hacerlo', 'ÁK-shon PLAN'], ['who does what', 'quién hace qué, cada tarea con nombre', 'JU DAS JUAT'], ['finish date', 'fecha para terminar, día de entrega', 'FÍ-nish DÉIT'], ['check in later', 'revisar después cómo va el trabajo', 'CHEK in LÉI-ter'], ['deliver on time', 'entregar a tiempo, sin llegar tarde', 'di-LÍ-ver on TÁIM']],
      [['I have an idea for our team', 'Tengo una idea para nuestro equipo', 'ai JAV an ai-DÍ-a for ÁU-er TIM'], ['My part is ready for Friday', 'Mi parte está lista para el viernes', 'mai PART is RÉ-di for FRÁI-dei'], ['We will deliver on time together', 'Entregaremos a tiempo juntos', 'ui UIL di-LÍ-ver on TÁIM tu-GUÉ-der']]),
    L('u28l4', 'Que quede por escrito', 'Al final de la reunión, todos dicen que sí',
      'Todos dicen sí, pero nadie anota quién hace qué y luego te culpan a ti. Di let us write it down: nombre, tarea y fecha antes de cerrar.',
      [['write it down', 'escribirlo, dejarlo anotado claro', 'RÁIT it DÁUN'], ['extra work', 'trabajo extra, más de tu parte justa', 'ÉX-tra UORK'], ['take credit', 'llevarse el crédito de tu idea', 'TÉIK KRÉ-dit'], ['not my fault', 'no es mi culpa, yo no lo hice', 'NOT mai FOLT'], ['clear agreement', 'acuerdo claro, todos saben su parte', 'KLÍAR a-GRÍ-ment'], ['say it clearly', 'decirlo claro, sin vueltas ni duda', 'SÉI it KLÍAR-li'], ['respect my time', 'respeta mi tiempo, no me cargues de más', 'ri-SPÉKT mai TÁIM'], ['in writing please', 'por escrito por favor, en papel o mensaje', 'in RÁI-ting PLIS']],
      [['Let us write it down before we leave', 'Escribámoslo antes de irnos', 'let AS RÁIT it DÁUN bi-FOR ui LIV'], ['Please respect my time this week', 'Por favor respeta mi tiempo esta semana', 'PLIS ri-SPÉKT mai TÁIM dis UÍK'], ['I need a clear agreement in writing please', 'Necesito un acuerdo claro por escrito por favor', 'ai NID a KLÍAR a-GRÍ-ment in RÁI-ting PLIS']]),
  ], 'B1'),
  // Unidad 29 · B1: negociar sin pelear, preparación invisible:
  // LISTEN = precios, ofertas y cambios de idea al final (B1 Preliminary);
  // SELECT/ASSIST = leer precios, ofertas y mensajes de trabajo;
  // ORDER = negociar en orden (precio, razón, oferta, acuerdo);
  // SPEAK = pedir mejor precio o mejor pago hablando sin pelear;
  // WRITE = mensaje corto con tu oferta y tu fecha para decidir.
  // Jefe-trampa (u29l4): «hoy o lo pierdes» con cargo escondido
  // -> precio por escrito, decide mañana y vete calmado sin pelear.
  U('u29', 'Unidad 29 · Negociar sin pelear', 'Pide mejor precio y mejor pago con calma, sin gritar y sin perder', [
    L('u29l1', 'Precio justo sin pelear', 'En una tienda, mirando una mesa para tu casa',
      'La mesa te gusta, pero el precio te duele en el bolsillo. Di can you lower the price: pide un poco menos con calma y busca un punto justo para los dos.',
      [['meet in the middle', 'quedar en el medio, mitad y mitad', 'MIT in da MÍ-dol'], ['fair price', 'precio justo, bueno para los dos', 'FÉAR PRÁIS'], ['best offer', 'tu mejor oferta, lo más que puedes dar', 'BEST Ó-fer'], ['lower the price', 'bajar el precio un poco', 'LÓU-er da PRÁIS'], ['too high for me', 'muy alto para mí, no me alcanza', 'TU JÁI for MI'], ['good deal', 'buen trato, ganas tú y gana el otro', 'GUD DIL'], ['final offer', 'oferta final, ya no puedes dar más', 'FÁI-nal Ó-fer'], ['split the difference', 'partir la diferencia entre los dos', 'SPLIT da DÍ-fe-rens']],
      [['Can you lower the price a little?', '¿Puedes bajar el precio un poco?', 'kan yu LÓU-er da PRÁIS a LÍ-tol'], ['That is a fair price for both of us', 'Ese es un precio justo para los dos', 'dat is a FÉAR PRÁIS for BÓUZ ov AS'], ['Let us meet in the middle today', 'Quedemos en el medio hoy', 'let AS MIT in da MÍ-dol tu-DÉI']]),
    L('u29l2', 'Descuento y entrega', 'Comprando una nevera para tu apartamento',
      'La nevera cuesta mucho y llevarla a casa cuesta más. Di ask for a discount: pide descuento o entrega gratis antes de pagar, con una sonrisa.',
      [['ask for a discount', 'pedir un descuento, pagar menos', 'ASK for a DÍS-kaunt'], ['free delivery', 'entrega gratis a tu casa', 'FRI di-LÍ-ve-ri'], ['included in the price', 'incluido en el precio, ya va dentro', 'in-KLÚ-ded in da PRÁIS'], ['pay half today', 'pagar la mitad hoy y el resto después', 'PÉI JAF tu-DÉI'], ['counter offer', 'tu oferta de vuelta, respondes con otro precio', 'KÁUN-ter Ó-fer'], ['trade something', 'cambiar una cosa por otra sin dinero', 'TRÉID SÁM-zing'], ['bulk discount', 'descuento por comprar mucho junto', 'BOLK DÍS-kaunt'], ['price match', 'igualar el precio de otra tienda', 'PRÁIS MACH']],
      [['Can I ask for a discount today?', '¿Puedo pedir un descuento hoy?', 'kan ai ASK for a DÍS-kaunt tu-DÉI'], ['Free delivery would help my family a lot', 'La entrega gratis ayudaría mucho a mi familia', 'FRI di-LÍ-ve-ri UUD JELP mai FÁ-mi-li a LOT'], ['I can pay half today by card', 'Puedo pagar la mitad hoy con tarjeta', 'ai kan PÉI JAF tu-DÉI bai KARD']]),
    L('u29l3', 'Pide mejor pago', 'Con tu jefe, después de un mes de buen trabajo',
      'Trabajas bien y llegas temprano, pero tu pago sigue igual. Di I would like to raise my pay: pide con calma, con ejemplos de tu buen trabajo.',
      [['raise my pay', 'subir mi pago, ganar un poco más', 'RÉIS mai PÉI'], ['more hours', 'más horas de trabajo cada semana', 'MOR ÁU-ers'], ['better schedule', 'mejor horario para tu vida y tu familia', 'BÉ-ter SKÉ-yul'], ['prove my value', 'mostrar tu valor con hechos, no con gritos', 'PRUV mai VÁ-liu'], ['calm voice', 'voz calmada, sin gritar ni pelear', 'KAM VÓIS'], ['win for both', 'ganan los dos, nadie pierde en el trato', 'UIN for BÓUZ'], ['respectful no', 'decir que no con respeto, sin pelear', 'ri-SPÉKT-ful NÓU'], ['shake hands on it', 'darse la mano y cerrar el trato', 'SHÉIK JANDS on IT']],
      [['I would like to raise my pay soon', 'Quisiera subir mi pago pronto', 'ai UUD LÁIK tu RÉIS mai PÉI SUN'], ['I work hard and help every customer', 'Trabajo fuerte y ayudo a cada cliente', 'ai UORK JARD and JELP ÉV-ri KÁS-to-mer'], ['Can we find a win for both sides?', '¿Podemos hallar algo bueno para los dos?', 'kan ui FÁIND a UIN for BÓUZ SÁIDS']]),
    L('u29l4', 'Hoy o lo pierdes', 'En una tienda, te apuran a decidir ya mismo',
      'Te dicen hoy o lo pierdes y hay un cargo escondido en el papel. Di I will decide tomorrow: pide el precio por escrito y vete calmado, sin pelear.',
      [['walk away calmly', 'irte calmado, sin pelear ni gritar', 'UOK a-UÉI KÁM-li'], ['take it or leave it', 'lo tomas o lo dejas, sin negociar nada', 'TÉIK it or LIV it'], ['hidden extra charge', 'cargo extra escondido que no te dijeron', 'JÍ-den ÉX-tra CHARCH'], ['written price quote', 'precio por escrito, en papel o mensaje', 'RÍ-ten PRÁIS KUÓUT'], ['decide tomorrow', 'decidir mañana con la cabeza fría', 'di-SÁID tu-MÓ-rou'], ['listen to the other side', 'escuchar al otro antes de responder', 'LÍ-sen tu di Á-der SÁID'], ['no hard feelings', 'sin rencor, seguimos bien aunque digas no', 'NÓU JARD FÍ-lings'], ['long term customer', 'cliente de mucho tiempo, de confianza', 'LONG TERM KÁS-to-mer']],
      [['I can walk away calmly today', 'Puedo irme calmado hoy', 'ai kan UOK a-UÉI KÁM-li tu-DÉI'], ['Please give me a written price quote', 'Por favor dame el precio por escrito', 'PLIS GIV mi a RÍ-ten PRÁIS KUÓUT'], ['I will decide tomorrow with no hard feelings', 'Decidiré mañana sin rencor', 'ai UIL di-SÁID tu-MÓ-rou uiz NÓU JARD FÍ-lings']]),
  ], 'B1'),
  // Unidad 30 · B1: salud con detalle, preparación invisible:
  // LISTEN = síntomas, costos y avisos de la clínica (B1 Preliminary);
  // SELECT/ASSIST = leer etiquetas, costos de seguro y consejos de salud;
  // ORDER = contar tu salud en orden (qué, desde cuándo, si va a peor);
  // SPEAK = explicar síntomas, seguro y hábitos hablando con calma;
  // WRITE = mensaje corto a la clínica con tu síntoma y tu pregunta.
  // Jefe-trampa (u30l4): cura milagrosa en redes sin doctor ni receta
  // -> pregunta a tu doctor primero, ninguna promesa vale tu salud.
  U('u30', 'Unidad 30 · Salud con detalle', 'Cuenta qué sientes, entiende tu seguro y cuídate sin caer en curas falsas', [
    L('u30l1', 'Cuenta qué sientes', 'En la clínica, contando desde cuándo te sientes mal',
      'Te duele la barriga y respiras corto desde anoche. Di I feel worse today: di qué sientes, desde cuándo y si va a peor, en ese orden simple.',
      [['short of breath', 'respirar corto, te falta el aire', 'SHORT ov BREZ'], ['high fever', 'fiebre alta, cuerpo muy caliente', 'JÁI FÍ-ver'], ['throw up', 'vomitar, devolver la comida', 'ZRÓU AP'], ['feel worse', 'sentirte peor que antes', 'FIL UORS'], ['get better', 'mejorar, sentirte mejor poco a poco', 'GET BÉ-ter'], ['breathing trouble', 'problema para respirar bien', 'BRÍ-ding TRÁ-bol'], ['stomach pain', 'dolor de barriga o estómago', 'STÁ-mak PÉIN'], ['pain gets worse', 'el dolor se pone peor', 'PÉIN GETS UORS']],
      [['I feel worse today than yesterday', 'Me siento peor hoy que ayer', 'ai FIL UORS tu-DÉI dan YÉS-ter-dei'], ['My stomach pain started last night', 'Mi dolor de barriga empezó anoche', 'mai STÁ-mak PÉIN STÁR-ted LAST NÁIT'], ['Please check my breathing trouble now', 'Por favor revisa mi problema para respirar ahora', 'PLIS CHEK mai BRÍ-ding TRÁ-bol NÁU']]),
    L('u30l2', 'Tu seguro y tu bolsillo', 'En la clínica, preguntando cuánto pagas hoy',
      'La clínica acepta tu seguro, pero igual pagas algo hoy. Di is it covered by insurance: pregunta qué cubre y cuánto sale de tu bolsillo.',
      [['health insurance', 'seguro de salud, ayuda a pagar la clínica', 'JELZ in-SHÚ-rans'], ['deductible', 'lo que pagas tú antes de que ayude el seguro', 'di-DÁK-ti-bol'], ['covered by insurance', 'cubierto por el seguro, lo paga el seguro', 'KÁ-verd bai in-SHÚ-rans'], ['out of pocket', 'de tu bolsillo, dinero tuyo directo', 'ÁUT ov PÓ-ket'], ['generic medicine', 'medicina igual pero más barata, sin marca', 'ye-NÉ-rik MÉ-di-sin'], ['pay at the visit', 'pagar en la visita, ese mismo día', 'PÉI at da VÍ-sit'], ['same day clinic', 'clínica que te atiende hoy mismo', 'SÉIM DÉI KLÍ-nik'], ['emergency room', 'sala de emergencias del hospital', 'i-MÉR-yen-si RUM']],
      [['Is it covered by my insurance?', '¿Lo cubre mi seguro?', 'is it KÁ-verd bai mai in-SHÚ-rans'], ['How much do I pay today?', '¿Cuánto pago yo hoy?', 'JÁU MACH du ai PÉI tu-DÉI'], ['Generic medicine costs less money', 'La medicina genérica cuesta menos dinero', 'ye-NÉ-rik MÉ-di-sin KOSTS LES MÁ-ni']]),
    L('u30l3', 'Hábitos que te cuidan', 'En casa, armando tu rutina de la semana',
      'Dormir poco y comer apurado te pasa factura. Di I walk every day: agua, caminar y dormir bien son medicina gratis de todos los días.',
      [['annual checkup', 'chequeo de cada año con tu doctor', 'Á-niu-al CHEK-ap'], ['vaccine', 'vacuna, te protege antes de enfermar', 'vak-SÍN'], ['blood sugar', 'azúcar en la sangre', 'BLAD SHÚ-gar'], ['healthy habits', 'hábitos sanos de todos los días', 'JÉL-zi JÁ-bits'], ['drink more water', 'tomar más agua cada día', 'DRINK MOR UÓ-ter'], ['walk every day', 'caminar todos los días un rato', 'UOK ÉV-ri DÉI'], ['sleep eight hours', 'dormir ocho horas cada noche', 'SLIP ÉIT ÁU-ers'], ['quit smoking', 'dejar de fumar para siempre', 'KUIT SMÓU-king']],
      [['I walk every day after dinner', 'Camino todos los días después de cenar', 'ai UOK ÉV-ri DÉI ÁF-ter DÍ-ner'], ['My annual checkup is next week', 'Mi chequeo anual es la próxima semana', 'mai Á-niu-al CHEK-ap is NEXT UÍK'], ['Healthy habits help my blood sugar', 'Los hábitos sanos ayudan a mi azúcar en la sangre', 'JÉL-zi JÁ-bits JELP mai BLAD SHÚ-gar']]),
    L('u30l4', 'Cura milagrosa en redes', 'En tu teléfono, un video promete curarte en tres días',
      'Un video promete curarte en tres días sin doctor. Di I will ask my doctor first: ninguna cura milagrosa vale tu salud ni tu dinero.',
      [['miracle cure', 'cura milagrosa, promesa demasiado buena', 'MÍ-ra-kol KIUR'], ['no prescription needed', 'sin receta, dicen que no hace falta doctor', 'NÓU pres-KRÍP-shon NÍ-ded'], ['natural remedy', 'remedio natural, de plantas o casa', 'NÁ-chu-ral RÉ-me-di'], ['ask your doctor first', 'pregunta a tu doctor primero', 'ASK yor DÓK-tor FÉRST'], ['second opinion', 'segunda opinión, otro doctor que revisa', 'SÉ-kond o-PÍ-nion'], ['treatment plan', 'plan de cuidado paso a paso', 'TRÍT-ment PLAN'], ['recover slowly', 'recuperarte despacio, sin apuro', 'ri-KÁ-ver SLÓU-li'], ['warning signs', 'señales de aviso de que algo va mal', 'UÓR-ning SÁINS']],
      [['I will ask my doctor first', 'Preguntaré a mi doctor primero', 'ai UIL ASK mai DÓK-tor FÉRST'], ['A miracle cure sounds too easy', 'Una cura milagrosa suena demasiado fácil', 'a MÍ-ra-kol KIUR SÁUNDS TU Í-si'], ['Please explain my treatment plan clearly', 'Por favor explica mi plan de cuidado con claridad', 'PLIS ex-PLÉIN mai TRÍT-ment PLAN KLÍAR-li']]),
  ], 'B1'),
  // Unidad 31 · B1: noticias y opinar con calma, preparación invisible:
  // LISTEN = titulares, clima y tráfico dichos rápido (B1 Preliminary);
  // SELECT/ASSIST = leer titulares y separar hecho de opinión;
  // ORDER = noticia en orden (qué pasó, dónde, fuente, qué sigue);
  // SPEAK = opinar con razón y ejemplo sin pelear;
  // WRITE = mensaje corto con tu opinión y tu razón.
  // Jefe-trampa (u31l4): titular que grita con foto vieja como si fuera hoy
  // -> revisa fecha y fuente antes de compartirlo o enojarte.
  U('u31', 'Unidad 31 · Noticias con calma', 'Entiende qué pasó, separa hecho de opinión y opina sin pelear', [
    L('u31l1', 'Qué pasó hoy', 'En el subway, todos miran la alerta del teléfono',
      'Suena una alerta en tu teléfono y todos miran. Di what happened today: primero el titular, luego dónde fue y si te toca a ti hoy.',
      [['breaking news', 'noticia de ahora mismo, acaba de pasar', 'BRÉI-king NIUS'], ['headline', 'titular, la línea grande de la noticia', 'JED-láin'], ['local news', 'noticias de tu barrio y tu ciudad', 'LÓU-kal NIUS'], ['weather report', 'aviso del clima de hoy y mañana', 'UÉ-der ri-PÓRT'], ['traffic update', 'aviso nuevo del tráfico en la calle', 'TRÁ-fik AP-déit'], ['news source', 'de dónde sale la noticia, quién la cuenta', 'NIUS SORS'], ['main point', 'la idea grande, lo más importante', 'MÉIN PÓINT'], ['update later', 'más datos después, todavía falta saber', 'AP-déit LÉI-ter']],
      [['The breaking news is about our street', 'La noticia de ahora es de nuestra calle', 'da BRÉI-king NIUS is a-BÁUT ÁU-er STRIT'], ['The headline says the train is late', 'El titular dice que el tren va tarde', 'da JED-láin SES da TRÉIN is LÉIT'], ['Please check the traffic update before work', 'Por favor revisa el aviso del tráfico antes del trabajo', 'PLIS CHEK da TRÁ-fik AP-déit bi-FOR UORK']]),
    L('u31l2', 'Hecho u opinión', 'En la barbería, un vecino cuenta lo que oyó',
      'Un vecino dice que cerrarán tu calle, pero nadie sabe. Di is that a fact: un hecho se puede probar, una opinión es solo lo que alguien piensa.',
      [['fact', 'hecho, algo que se puede probar', 'FAKT'], ['opinion', 'opinión, lo que una persona piensa', 'o-PÍ-nion'], ['evidence', 'prueba clara de que algo pasó', 'É-vi-dens'], ['witness', 'testigo, persona que lo vio con sus ojos', 'UÍT-nes'], ['according to', 'según, como dice esa persona o papel', 'a-KÓR-ding TU'], ['report says', 'el reporte dice, eso cuenta el papel', 'ri-PÓRT SES'], ['still unknown', 'todavía no se sabe, falta el dato', 'STIL an-NÓUN'], ['reliable source', 'fuente de confianza, casi siempre dice la verdad', 'ri-LÁI-a-bol SORS']],
      [['Is that a fact or an opinion?', '¿Eso es un hecho o una opinión?', 'is DAT a FAKT or an o-PÍ-nion'], ['The witness saw everything last night', 'El testigo vio todo anoche', 'da UÍT-nes SO ÉV-ri-zing LAST NÁIT'], ['We need evidence before we decide', 'Necesitamos pruebas antes de decidir', 'ui NID É-vi-dens bi-FOR ui di-SÁID']]),
    L('u31l3', 'Opina con calma', 'En la mesa, tu familia habla de la noticia',
      'En la mesa, tu familia piensa distinto de la noticia. Di in my view: di tu idea con voz suave, tu razón y escucha al otro sin pelear.',
      [['in my view', 'en mi opinión, como yo lo veo', 'in mai VIU'], ['I agree with you', 'estoy de acuerdo contigo', 'ai a-GRÍ uiz YU'], ['respect your view', 'respeto tu idea aunque piense distinto', 'ri-SPÉKT yor VIU'], ['both sides', 'los dos lados, las dos ideas', 'BÓUZ SÁIDS'], ['calm debate', 'hablar de ideas sin gritar ni pelear', 'KAM di-BÉIT'], ['change my mind', 'cambiar de idea al oír algo nuevo', 'CHÉINCH mai MÁIND'], ['soft voice', 'voz suave y calmada, sin gritos', 'SOFT VÓIS'], ['agree to disagree', 'quedar bien aunque piensen distinto', 'a-GRÍ tu dis-a-GRÍ']],
      [['In my view, rent is too high here', 'En mi opinión, la renta está muy alta aquí', 'in mai VIU, RENT is TU JÁI JÍAR'], ['I respect your view very much', 'Respeto mucho tu idea', 'ai ri-SPÉKT yor VIU VÉ-ri MACH'], ['Let us listen to both sides calmly', 'Escuchemos los dos lados con calma', 'let AS LÍ-sen tu BÓUZ SÁIDS KÁM-li']]),
    L('u31l4', 'Titular que grita', 'En tu teléfono, una foto vieja parece de hoy',
      'Un titular grita con una foto vieja como si fuera de hoy. Di check the date: revisa fecha y fuente antes de compartirlo o enojarte.',
      [['scary headline', 'titular que asusta para que toques rápido', 'SKÉ-ri JED-láin'], ['click bait', 'trampa para que toques, promete mucho y da poco', 'KLIK BÉIT'], ['old photo', 'foto vieja, no es de hoy', 'ÓULD FÓU-tou'], ['check the date', 'revisar la fecha antes de creer', 'CHEK da DÉIT'], ['read the full story', 'leer toda la historia, no solo el titular', 'RID da FUL STÓ-ri'], ['before you share', 'antes de compartirlo con otros', 'bi-FOR yu SHÉAR'], ['think before you post', 'pensar antes de publicarlo en redes', 'ZINK bi-FOR yu PÓUST'], ['fake news', 'noticia falsa, inventada para engañar', 'FÉIK NIUS']],
      [['Check the date before you share it', 'Revisa la fecha antes de compartirlo', 'CHEK da DÉIT bi-FOR yu SHÉAR IT'], ['That old photo is not from today', 'Esa foto vieja no es de hoy', 'DAT ÓULD FÓU-tou is NOT from tu-DÉI'], ['I will read the full story first', 'Leeré toda la historia primero', 'ai UIL RID da FUL STÓ-ri FÉRST']]),
  ], 'B1'),
  // Unidad 32 · B1: habla de ti sin miedo, CIERRE B1, preparación invisible:
  // LISTEN = preguntas sobre tu vida y tus planes (B1 Preliminary);
  // SELECT/ASSIST = leer perfiles cortos y mensajes sobre metas;
  // ORDER = tu historia en orden (de dónde, qué haces, qué sueñas);
  // SPEAK = contar quién eres en un minuto hablando sin pena;
  // WRITE = mensaje corto con tu historia, tu fuerza y tu meta.
  // Jefe-trampa (u32l4): alguien se burla de tu acento para callarte
  // -> habla igual, pide que te escuchen despacio, tu acento es tu historia.
  U('u32', 'Unidad 32 · Habla de ti sin miedo', 'Cuenta tu historia, di lo que sabes hacer y tu sueño, sin pena por tu acento', [
    L('u32l1', 'Tu historia en un minuto', 'En una clase, te toca presentarte frente a todos',
      'Te preguntan quién eres y la mente se te queda en blanco. Di I grew up in: de dónde vienes, dónde vives hoy y una cosa que te da orgullo.',
      [['grew up in', 'crecí en, ahí fue mi niñez', 'GRU AP IN'], ['hometown', 'tu pueblo o ciudad de origen', 'JÓUM-táun'], ['childhood', 'tu niñez, cuando eras pequeño', 'CHÁILD-jud'], ['moved here', 'me mudé aquí, llegué a vivir aquí', 'MUVD JÍAR'], ['proud of my roots', 'orgulloso de mis raíces y mi gente', 'PRÁUD ov mai RUTS'], ['my journey', 'mi camino, todo lo que he vivido', 'mai YÉR-ni'], ['back home', 'allá en mi tierra, donde nací', 'BAK JÓUM'], ['now I live in', 'ahora vivo en, mi casa de hoy', 'NÁU ai LIV IN']],
      [['I grew up in a small town', 'Crecí en un pueblo pequeño', 'ai GRU AP in a SMOL TÁUN'], ['I moved here five years ago', 'Me mudé aquí hace cinco años', 'ai MUVD JÍAR FÁIV YÍARS a-GÓU'], ['I am proud of my roots', 'Estoy orgulloso de mis raíces', 'ai am PRÁUD ov mai RUTS']]),
    L('u32l2', 'Lo que sabes hacer', 'Con un jefe nuevo, contando por qué eres bueno',
      'Sabes trabajar bien, pero no sabes decirlo en inglés. Di I am good at: una cosa que haces bien, un ejemplo real y listo.',
      [['good at fixing things', 'bueno arreglando cosas con las manos', 'GUD at FÍX-ing ZINGS'], ['hardworking', 'trabajador, no le huyes al trabajo', 'JARD-uór-king'], ['reliable worker', 'trabajador de confianza, siempre cumples', 'ri-LÁI-a-bol UÓR-ker'], ['ready to learn', 'listo para aprender cosas nuevas', 'RÉ-di tu LERN'], ['work with my hands', 'trabajar con mis manos, hacer y arreglar', 'UORK uiz mai JANDS'], ['solve problems fast', 'resolver problemas rápido y con calma', 'SOLV PRÓ-blems FAST'], ['people trust me', 'la gente confía en mí', 'PÍ-pol TRAST MI'], ['years of experience', 'años de experiencia haciendo ese trabajo', 'YÍARS ov ex-PÍ-riens']],
      [['I am good at fixing things', 'Soy bueno arreglando cosas', 'ai am GUD at FÍX-ing ZINGS'], ['People trust me at work every day', 'La gente confía en mí en el trabajo cada día', 'PÍ-pol TRAST mi at UORK ÉV-ri DÉI'], ['I am ready to learn new skills', 'Estoy listo para aprender cosas nuevas', 'ai am RÉ-di tu LERN NIU SKILS']]),
    L('u32l3', 'Tu sueño y tu plan', 'En la mesa, hablando de lo que quieres lograr',
      'Sueñas con tu negocio, pero suena muy lejos. Di my dream is: tu sueño grande y un paso pequeño que harás esta misma semana.',
      [['dream job', 'trabajo de tus sueños, el que quieres', 'DRIM YOB'], ['open my own business', 'abrir mi propio negocio, ser mi jefe', 'ÓU-pen mai ÓUN BÍS-nes'], ['in five years', 'en cinco años, mirando hacia adelante', 'in FÁIV YÍARS'], ['small step today', 'paso pequeño hoy, sin esperar mañana', 'SMOL STEP tu-DÉI'], ['study every night', 'estudiar cada noche un rato', 'STÁ-di ÉV-ri NÁIT'], ['help my family', 'ayudar a mi familia a salir adelante', 'JELP mai FÁ-mi-li'], ['never give up', 'nunca rendirte, seguir aunque cueste', 'NÉ-ver GIV AP'], ['future plans', 'planes para tu futuro, lo que viene', 'FIÚ-cher PLANS']],
      [['My dream job is my own business', 'Mi trabajo soñado es mi propio negocio', 'mai DRIM YOB is mai ÓUN BÍS-nes'], ['I study every night after work', 'Estudio cada noche después del trabajo', 'ai STÁ-di ÉV-ri NÁIT ÁF-ter UORK'], ['In five years I will help my family more', 'En cinco años ayudaré más a mi familia', 'in FÁIV YÍARS ai UIL JELP mai FÁ-mi-li MOR']]),
    L('u32l4', 'Tu acento es tu historia', 'Alguien se ríe de cómo suenas al hablar',
      'Alguien se burla de tu acento y quieres callarte. Di I will speak anyway: tu acento cuenta tu historia y tu voz vale igual que todas.',
      [['my accent', 'mi acento, cómo suena mi voz al hablar', 'mai ÁK-sent'], ['make fun of me', 'burlarse de mí, reírse de cómo hablo', 'MÉIK FAN ov MI'], ['speak anyway', 'hablar igual, aunque te dé pena', 'SPIK É-ni-uei'], ['still learning English', 'todavía aprendiendo inglés, paso a paso', 'STIL LÉR-ning ÍN-glish'], ['my voice matters', 'mi voz importa, lo que digo vale', 'mai VÓIS MÁ-ters'], ['say it slowly please', 'dilo despacio por favor, así entiendo', 'SÉI it SLÓU-li PLIS'], ['not ashamed', 'sin vergüenza, con la frente en alto', 'NOT a-SHÉIMD'], ['brave voice', 'voz valiente, hablas aunque tiemble', 'BRÉIV VÓIS']],
      [['I will speak anyway today', 'Hablaré igual hoy', 'ai UIL SPIK É-ni-uei tu-DÉI'], ['I am still learning English every day', 'Todavía estoy aprendiendo inglés cada día', 'ai am STIL LÉR-ning ÍN-glish ÉV-ri DÉI'], ['My voice matters in this city', 'Mi voz importa en esta ciudad', 'mai VÓIS MÁ-ters in dis SÍ-ti']]),
  ], 'B1'),
  // Unidad 33 · B2: reuniones de trabajo, preparación invisible:
  // LISTEN = agenda, avances y cambios de idea al final de la reunión (B2 First);
  // SELECT/ASSIST/FILL = leer agenda, reporte largo y huecos de Use of English
  // (hueco abierto, familia de palabra, decir lo mismo de otra forma: JUGABLES desde ciclo 32, tipos OPEN_CLOZE/WORD_FORM/TRANSFORM + READ_LONG);
  // ORDER = decisión en orden (tema, opciones, voto, dueño, fecha);
  // SPEAK = comparar 2 fotos 1 min (solo vs equipo) con razón y ejemplo;
  // WRITE = resumen de reunión 140-190 palabras en el portafolio (examen de unidad).
  // Densidad B2: familias NUEVAS MEDIDAS en el contenido por measuredVocabulary()
  // (nada de raíz+familia sin practicar: lo que no se ve en palabras/frases no cuenta).
  // Jefe-trampa (u33l4): reunión larga sin notas donde todos dicen sí callados
  // -> cierra con decisión por escrito, dueño y fecha, y confirma por correo.
  U('u33', 'Unidad 33 · Reuniones de trabajo', 'Abre la reunión, cuenta avances y atrasos, decide en equipo y cierra con todo por escrito', [
    L('u33l1', 'Abre la reunión', 'Sala de reuniones, lunes 9:00 a. m.',
      'En el trabajo te llaman a una reunión y no sabes ni el tema. Di please check the agenda: mira la lista de temas antes, lleva papel y di tu idea sin pena.',
      [['agenda', 'la lista de temas de hoy', 'a-YÉN-da'], ['chair the meeting', 'llevar la reunión, dar la palabra', 'CHÉAR da MÍ-ting'], ['attend the meeting', 'ir a la reunión, estar ahí', 'a-TÉND da MÍ-ting'], ['note down key points', 'anotar los puntos clave en papel', 'NÓUT DÁUN KI PÓINTS'], ['voice your idea', 'decir tu idea en voz alta', 'VÓIS yor ai-DÍ-a'], ['turn to speak', 'tu turno de hablar', 'TERN tu SPIK'], ['meeting room', 'sala de reuniones', 'MÍ-ting RUM'], ['raise a question', 'hacer una pregunta en la reunión', 'RÉIS a KUÉS-chon'], ['participant', 'persona que está en la reunión', 'par-TÍ-si-pant'], ['meeting host', 'quien invita y abre la reunión', 'MÍ-ting JÓUST'], ['send an invitation', 'mandar la invitación a todos', 'SEND an in-vi-TÉI-shon'], ['schedule a meeting', 'poner día y hora a la reunión', 'SKÉ-yul a MÍ-ting'], ['reschedule the meeting', 'cambiar la reunión a otro día', 'ri-SKÉ-yul da MÍ-ting'], ['postpone the meeting', 'pasar la reunión para después', 'pous-PÓUN da MÍ-ting'], ['start on time', 'empezar a la hora exacta', 'START on TÁIM'], ['finish on time', 'terminar a la hora exacta', 'FÍ-nish on TÁIM'], ['break the ice', 'romper el hielo, empezar suave', 'BRÉIK di ÁIS'], ['welcome everyone', 'dar la bienvenida a todos', 'UÉL-kom ÉV-ri-uan'], ['main topic', 'el tema grande de hoy', 'MÉIN TÓ-pik'], ['side topic', 'tema chico, no es el grande', 'SÁID TÓ-pik'], ['question time', 'rato para preguntas al final', 'KUÉS-chon TÁIM'], ['raise your hand', 'levantar la mano para hablar', 'RÉIS yor JAND'], ['listen carefully', 'escuchar con atención, sin teléfono', 'LÍ-sen KÉAR-fu-li'], ['take turns talking', 'hablar por turnos, uno por vez', 'TÉIK TERNS TÓ-king'], ['wrap up the meeting', 'cerrar la reunión con lo acordado', 'RAP AP da MÍ-ting'], ['short summary', 'resumen corto de lo hablado', 'SHORT SÁ-ma-ri'], ['next meeting date', 'fecha de la próxima reunión', 'NEXT MÍ-ting DÉIT'], ['follow up later', 'dar seguimiento después', 'FÁ-lou AP LÉI-ter'], ['send the agenda', 'mandar la lista de temas antes', 'SEND di a-YÉN-da'], ['quiet participant', 'persona callada que escucha todo', 'KUÁI-et par-TÍ-si-pant'], ['loud voice', 'voz fuerte que se oye lejos', 'LÁUD VÓIS'], ['clear voice', 'voz clara que se entiende bien', 'KLÍAR VÓIS'], ['facilitator', 'la persona que ayuda a que la reunión fluya', 'fa-SÍ-li-tei-tor'], ['briefing', 'reunión corta para contar lo importante antes', 'BRÍ-fing'], ['attendance', 'quién vino y quién faltó, la lista de presentes', 'a-TÉN-dans'], ['punctual', 'que llega a la hora exacta, sin tardar', 'PÁNK-chu-al'], ['outline', 'el dibujo simple del plan, los puntos grandes', 'ÁUT-láin'], ['objective', 'la meta clara de la reunión de hoy', 'ob-YÉK-tiv'], ['timeframe', 'el rato o los días que tienes para terminar', 'TÁIM-fréim'], ['introductions', 'cuando cada uno dice su nombre y su trabajo', 'in-tro-DÁK-shons']],
      [['Please check the agenda before we start', 'Por favor revisa la lista de temas antes de empezar', 'PLIS CHEK di a-YÉN-da bi-FOR ui START'], ['Welcome everyone, today we have three topics and one decision', 'Bienvenidos todos, hoy tenemos tres temas y una decisión', 'UÉL-kom ÉV-ri-uan, tu-DÉI ui JAV zri TÓ-piks and uan di-SÍ-shon'], ['Can you speak up a little, please?', '¿Puedes hablar un poco más fuerte, por favor?', 'kan yu SPIK AP a LÍ-tol, PLIS']]),
    L('u33l2', 'Avances y atrasos', 'Tu jefe pregunta cómo va el proyecto',
      'Tu jefe pregunta cómo va el trabajo y vas atrasado. Di we are behind schedule: di la verdad, cuánto falta y qué necesitas para terminar a tiempo.',
      [['work progress', 'cuánto avanzó el trabajo', 'UORK PRÓ-gres'], ['deadline day', 'el día límite, ya no hay más', 'DÉD-láin DÉI'], ['behind schedule', 'atrasado, vas detrás del plan', 'bi-JÁIND SKÉ-yul'], ['on track', 'vas bien, como dice el plan', 'on TRAK'], ['big milestone', 'paso grande ya logrado', 'BIG MÁIL-stoun'], ['update everyone', 'contar las novedades a todos', 'ap-DÉIT ÉV-ri-uan'], ['solve the delay', 'arreglar el atraso con un plan', 'SOLV da di-LÉI'], ['extra help', 'ayuda extra, más manos', 'ÉX-tra JELP'], ['project plan', 'el plan del proyecto paso a paso', 'PRÓ-yekt PLAN'], ['weekly report', 'reporte de la semana para el jefe', 'UÍK-li ri-PÓRT'], ['status update', 'aviso de cómo va todo hoy', 'STÁ-tus ap-DÉIT'], ['halfway done', 'la mitad ya está hecha', 'JAF-uéi DAN'], ['almost done', 'casi terminado, falta poco', 'ÓL-moust DAN'], ['fully done', 'terminado del todo', 'FÚ-li DAN'], ['task list', 'lista de tareas por hacer', 'TASK LIST'], ['top priority', 'lo primero y más importante', 'TOP prai-Ó-ri-ti'], ['urgent task', 'tarea urgente, para ya', 'ÉR-yent TASK'], ['small problem', 'problema chico, se arregla fácil', 'SMOL PRÓ-blem'], ['big risk', 'riesgo grande, puede salir mal', 'BIG RISK'], ['need more time', 'necesitar más tiempo para terminar', 'NID MOR TÁIM'], ['need more hands', 'necesitar más personas ayudando', 'NID MOR JANDS'], ['new deadline', 'fecha límite nueva, ya cambiada', 'NIU DÉD-láin'], ['finish early', 'terminar antes de la fecha', 'FÍ-nish ÉR-li'], ['work overtime', 'trabajar horas extra pagadas', 'UORK ÓU-ver-táim'], ['catch up fast', 'ponerse al día rápido', 'KACH AP FAST'], ['slow down a bit', 'bajar el ritmo un poco', 'SLÓU DÁUN a BIT'], ['speed up safely', 'apurar el paso sin peligro', 'SPID AP SÉIF-li'], ['quality check', 'revisar que quedó bien hecho', 'KUÁ-li-ti CHEK'], ['final check', 'última revisión antes de entregar', 'FÁI-nal CHEK'], ['deliver without delay', 'entregar sin atraso ninguno', 'di-LÍ-ver ui-ZÁUT di-LÉI'], ['long report', 'reporte largo con todos los datos', 'LONG ri-PÓRT'], ['read the report', 'leer el reporte con calma', 'RID da ri-PÓRT'], ['bottleneck', 'el punto lento que atrasa todo el trabajo', 'BÓ-tol-nek'], ['forecast', 'lo que crees que va a pasar, con números de hoy', 'FÓR-kast'], ['quarterly', 'cada tres meses, cuatro veces al año', 'KUÓR-ter-li'], ['revenue', 'todo el dinero que entra por las ventas', 'RÉ-ve-niu'], ['shortage', 'cuando falta algo y no alcanza para todos', 'SHÓR-tich'], ['supplier', 'la empresa que te vende lo que necesitas', 'sa-PLÁI-er'], ['shipment', 'la mercancía que viaja hasta tu puerta', 'SHÍP-ment'], ['inventory', 'la lista de todo lo guardado, contado uno a uno', 'ÍN-ven-to-ri']],
      [['We are behind schedule this week', 'Vamos atrasados esta semana', 'ui ar bi-JÁIND SKÉ-yul dis UÍK'], ['Our team finished half the work and needs two more days', 'Nuestro equipo terminó la mitad del trabajo y necesita dos días más', 'ÁU-er TIM FÍ-nisht JAF da UORK and NIDS TU MOR DÉIS'], ['Please update everyone before Friday noon', 'Por favor cuenta las novedades a todos antes del viernes al mediodía', 'PLIS ap-DÉIT ÉV-ri-uan bi-FOR FRÁI-dei NUN']]),
    L('u33l3', 'Decide y reparte tareas', 'La reunión debe cerrar con un plan claro',
      'Dos fotos: en una trabaja uno solo, en otra un equipo riendo. Di one picture shows: compara en voz alta qué ves en cada una, cuál te gusta más y por qué.',
      [['compare options', 'comparar opciones antes de decidir', 'kom-PÉAR ÓP-shons'], ['vote for the plan', 'votar por el plan que te gusta', 'VÓUT for da PLAN'], ['agree on a plan', 'quedar todos en un mismo plan', 'a-GRÍ on a PLAN'], ['assign the task', 'dar la tarea a una persona', 'a-SÁIN da TASK'], ['person in charge', 'persona encargada de esa tarea', 'PÉR-son in CHARCH'], ['delivery date', 'día de entrega de la tarea', 'di-LÍ-ve-ri DÉIT'], ['first option', 'la primera opción de la lista', 'FÉRST ÓP-shon'], ['second option', 'la segunda opción de la lista', 'SÉ-kond ÓP-shon'], ['make a decision', 'tomar una decisión de una vez', 'MÉIK a di-SÍ-shon'], ['final decision', 'decisión final, ya no cambia', 'FÁI-nal di-SÍ-shon'], ['change the decision', 'cambiar la decisión ya tomada', 'CHÉINCH da di-SÍ-shon'], ['support the idea', 'apoyar la idea, estar a favor', 'sa-PÓRT di ai-DÍ-a'], ['against the idea', 'en contra de la idea', 'a-GUÉNST di ai-DÍ-a'], ['strong point', 'punto fuerte, lo bueno de la idea', 'STRONG PÓINT'], ['weak point', 'punto débil, lo flojo de la idea', 'UÍK PÓINT'], ['clear benefit', 'beneficio claro, lo que ganas', 'KLÍAR BÉ-ne-fit'], ['hidden drawback', 'lo malo escondido de la idea', 'JÍ-den DRÓ-bak'], ['cost of the plan', 'cuánto cuesta el plan en dinero', 'KOST ov da PLAN'], ['time it takes', 'cuánto tiempo toma hacerlo', 'TÁIM it TÉIKS'], ['choose the best one', 'elegir el mejor de todos', 'CHUS da BEST uan'], ['second plan ready', 'plan B listo por si falla', 'SÉ-kond PLAN RÉ-di'], ['try it first', 'probarlo primero en pequeño', 'TRÁI it FÉRST'], ['test the plan', 'poner el plan a prueba', 'TEST da PLAN'], ['measure the results', 'medir qué salió bien y qué no', 'MÉ-shur da ri-SÁLTS'], ['report back soon', 'contar el resultado pronto', 'ri-PÓRT BAK SUN'], ['keep the plan', 'seguir con el plan como está', 'KIP da PLAN'], ['drop the idea', 'dejar esa idea, no va más', 'DROP di ai-DÍ-a'], ['move forward now', 'seguir adelante ahora', 'MUV FÓR-uard NÁU'], ['clear next step', 'siguiente paso claro para todos', 'KLÍAR NEXT STEP'], ['team decision', 'decisión de todo el equipo', 'TIM di-SÍ-shon'], ['fair decision', 'decisión justa para todos', 'FÉAR di-SÍ-shon'], ['quick decision', 'decisión rápida, sin dar vueltas', 'KUÍK di-SÍ-shon'], ['consensus', 'cuando todos llegan al mismo acuerdo', 'kon-SÉN-sus'], ['assignment', 'la tarea que te toca a ti, con tu nombre', 'a-SÁIN-ment'], ['accountable', 'que responde por su tarea, sin esconderse', 'a-KÁUN-ta-bol'], ['compromise', 'ceder un poco cada uno para cerrar el trato', 'KÓM-pro-máis'], ['ballot', 'el papelito o voto secreto para decidir', 'BÁ-lot'], ['unanimous', 'todos de acuerdo, ni uno solo en contra', 'iu-NÁ-ni-mos'], ['delegation', 'repartir tareas a otros con confianza', 'de-le-GÉI-shon'], ['follow-through', 'terminar lo que empezaste, hasta el final', 'FÁ-lou-ZRU']],
      [['Let us compare options before we vote', 'Comparemos opciones antes de votar', 'let AS kom-PÉAR ÓP-shons bi-FOR ui VÓUT'], ['One picture shows lone workers; another presents a cheerful team', 'Una foto muestra trabajadores solos; otra presenta un equipo alegre', 'uan PÍK-cher SHÓUS LÓUN UÓR-kers; a-NÁ-der pri-SÉNTS a CHÍAR-ful TIM'], ['I prefer the team photo because people help each other', 'Prefiero la foto del equipo porque la gente se ayuda', 'ai pri-FÉR da TIM FÓU-tou bi-KÓS PÍ-pol JELP ich Á-der']]),
    L('u33l4', 'Sin notas no hay trato', 'La reunión termina y nadie anotó nada',
      'Reunión larga, todos dicen sí, pero nadie anota nada. Di confirm by email: sin papel, cada quien recuerda otra cosa. Cierra con nombres, tareas y fechas.',
      [['verbal promise', 'promesa solo de palabra, sin papel', 'VÉR-bal PRÓ-mis'], ['written decision', 'decisión por escrito, en papel', 'RÍ-ten di-SÍ-shon'], ['trust your memory', 'confiar solo en tu memoria', 'TRAST yor MÉ-mo-ri'], ['close the meeting', 'cerrar la reunión con lo acordado', 'KLÓUS da MÍ-ting'], ['confirm by email', 'confirmar por correo lo acordado', 'kon-FÉRM bai Í-meil'], ['task owner', 'dueño de la tarea, quien la hace', 'TASK ÓU-ner'], ['read it back', 'leerlo en voz alta para revisar', 'RID it BAK'], ['silent yes', 'decir sí callado, sin estar seguro', 'SÁI-lent YES'], ['notes from the meeting', 'notas que salieron de la reunión', 'NÓUTS from da MÍ-ting'], ['share the notes', 'compartir las notas con todos', 'SHÉAR da NÓUTS'], ['check the names', 'revisar los nombres de cada tarea', 'CHEK da NÉIMS'], ['check the dates', 'revisar las fechas una por una', 'CHEK da DÉITS'], ['each person and their task', 'cada persona y su tarea, claro', 'ICH PÉR-son and DÉAR TASK'], ['by when exactly', 'para cuándo exacto, qué día', 'bai JUEN ex-ÁKT-li'], ['email summary', 'resumen por correo para todos', 'Í-meil SÁ-ma-ri'], ['group chat note', 'nota en el chat del grupo', 'GRUP CHAT NÓUT'], ['shared folder', 'carpeta compartida del equipo', 'SHÉARD FÓUL-der'], ['save the file', 'guardar el archivo sin perderlo', 'SÉIV da FÁIL'], ['print the plan', 'imprimir el plan en papel', 'PRINT da PLAN'], ['sign the plan', 'firmar el plan ya acordado', 'SÁIN da PLAN'], ['approve the plan', 'aprobar el plan, decir que sí', 'a-PRUV da PLAN'], ['reject the plan', 'no aprobar el plan, decir que no', 'ri-YÉKT da PLAN'], ['pause the project', 'pausar el proyecto un rato', 'POS da PRÓ-yekt'], ['restart the work', 'volver a empezar el trabajo', 'ri-STÁRT da UORK'], ['clear any doubt', 'aclarar cualquier duda ahora', 'KLÍAR É-ni DÁUT'], ['ask once again', 'preguntar una vez más sin pena', 'ASK uans a-GUÉN'], ['repeat the plan', 'repetir el plan en voz alta', 'ri-PIT da PLAN'], ['loud and clear', 'fuerte y claro, se entiende todo', 'LÁUD and KLÍAR'], ['quiet agreement', 'acuerdo callado, nadie lo dijo', 'KUÁI-et a-GRÍ-ment'], ['real agreement', 'acuerdo de verdad, todos claros', 'RÍ-al a-GRÍ-ment'], ['fake agreement', 'acuerdo falso, dicen sí sin creer', 'FÉIK a-GRÍ-ment'], ['leave with a plan', 'salir con un plan claro en mano', 'LIV uiz a PLAN'], ['notebook', 'la libreta de papel donde anotas todo', 'NÓUT-buk'], ['highlighter', 'el marcador de color para señalar lo clave', 'JÁI-lái-ter'], ['recording', 'la grabación de la reunión para repasarla', 'ri-KÓR-ding'], ['documentation', 'todos los papeles que prueban lo acordado', 'do-kiu-men-TÉI-shon'], ['archive', 'el lugar ordenado donde guardas papeles viejos', 'ÁR-káiv'], ['transcript', 'todo lo hablado, escrito palabra por palabra', 'TRÁNS-kript'], ['filing', 'guardar cada papel en su carpeta correcta', 'FÁI-ling'], ['distribution', 'repartir copias o cosas entre todos', 'dis-tri-BIÚ-shon']],
      [['Please confirm by email today', 'Por favor confirma por correo hoy', 'PLIS kon-FÉRM bai Í-meil tu-DÉI'], ['Verbal promises disappear fast, written decisions stay forever clear', 'Las promesas de palabra desaparecen rápido, las decisiones por escrito quedan claras para siempre', 'VÉR-bal PRÓ-mi-ses dis-a-PÍAR FAST, RÍ-ten di-SÍ-shons STÉI for-É-ver KLÍAR'], ['Close the meeting with names, tasks and dates', 'Cierra la reunión con nombres, tareas y fechas', 'KLÓUS da MÍ-ting uiz NÉIMS, TASKS and DÉITS']]),
  ], 'B2'),
  // Unidad 34 · B2: negociar en el trabajo, preparación invisible:
  // LISTEN = oferta, contraoferta y cambio de idea al final (B2 First);
  // SELECT/ASSIST/FILL = leer la oferta completa y huecos de Use of English
  // (hueco abierto, familia de palabra, decir lo mismo de otra forma: JUGABLES desde ciclo 32, tipos OPEN_CLOZE/WORD_FORM/TRANSFORM + READ_LONG);
  // ORDER = trato en orden (preparar, pedir, escuchar, cerrar por escrito);
  // SPEAK = comparar 2 fotos 1 min (sueldo alto sin horas vs sueldo justo seguro);
  // WRITE = correo de trato 140-190 palabras en el portafolio (examen de unidad).
  // Densidad B2: familias NUEVAS MEDIDAS en el contenido por measuredVocabulary()
  // (nada de raíz+familia sin practicar: lo que no se ve en palabras/frases no cuenta).
  // Jefe-trampa (u34l4): oferta que suena grande pero sin horas seguras ni extras
  // -> pide todo el paquete por escrito, suma el total real del año y decide mañana.
  U('u34', 'Unidad 34 · Negociar en el trabajo', 'Prepara tu oferta, habla de dinero sin pena, aguanta el no y suma el total real antes de firmar', [
    L('u34l1', 'Prepara tu oferta', 'Antes de la reunión, en tu cocina con papel y lápiz',
      'Vas a pedir un mejor sueldo y te da pena. Di know your bottom line: decide antes tu mínimo, tu meta y qué das a cambio, así no aceptas cualquier cosa.',
      [['negotiate a raise', 'negociar un aumento de sueldo', 'ni-GÓU-shi-eit a RÉIS'],
        ['know your bottom line', 'saber tu mínimo, de ahí no bajas', 'NÓU yor BÓ-tom LÁIN'],
        ['target salary', 'sueldo que buscas, tu meta', 'TÁR-get SÁ-la-ri'],
        ['minimum acceptable', 'lo mínimo que puedes aceptar', 'MÍ-ni-mom ak-SÉP-ta-bol'],
        ['trade something back', 'dar algo a cambio en el trato', 'TRÉID SÁM-zing BAK'],
        ['prepare your case', 'preparar tus razones con datos', 'pri-PÉAR yor KÉIS'],
        ['list your wins', 'hacer lista de tus logros', 'LIST yor UINS'],
        ['bring proof', 'llevar pruebas de tu trabajo', 'BRING PRUF'],
        ['market rate', 'lo que pagan en la calle por ese trabajo', 'MÁR-ket RÉIT'],
        ['fair pay range', 'rango justo de pago, entre tanto y tanto', 'FÉAR PÉI RÉINCH'],
        ['cost of living', 'lo que cuesta vivir aquí', 'KOST ov LÍ-ving'],
        ['recent success', 'logro reciente, de hace poco', 'RÍ-sent sak-SÉS'],
        ['extra duty', 'tarea extra fuera de tu puesto', 'ÉX-tra DIÚ-ti'],
        ['cover for others', 'cubrir a otros cuando faltan', 'KÁ-ver for Á-ders'],
        ['train new staff', 'enseñar a los nuevos del equipo', 'TRÉIN NIU STAF'],
        ['save the company money', 'ahorrar dinero a la empresa', 'SÉIV da KÁM-pa-ni MÁ-ni'],
        ['cut waste at work', 'cortar desperdicios en el trabajo', 'KAT UÉIST at UORK'],
        ['happy clients', 'clientes contentos que vuelven', 'JÁ-pi KLÁI-ents'],
        ['repeat customers', 'clientes que repiten y compran otra vez', 'ri-PIT KÁS-to-mers'],
        ['on time record', 'historial de llegar siempre a tiempo', 'on TÁIM RÉ-kord'],
        ['zero mistakes', 'cero errores en tu trabajo', 'SÍ-rou mis-TÉIKS'],
        ['strong skills', 'habilidades fuertes que ya dominas', 'STRONG SKILS'],
        ['rare skill', 'habilidad rara, pocos la tienen', 'RÉAR SKIL'],
        ['years on this job', 'años en este mismo trabajo', 'YÍARS on dis YOB'],
        ['busy season ahead', 'temporada de mucho trabajo que viene', 'BÍ-si SÍ-son a-JED'],
        ['hiring is hard', 'contratar gente nueva cuesta mucho', 'JÁI-ring is JARD'],
        ['replacement cost', 'lo que cuesta reemplazarte por otro', 'ri-PLÉIS-ment KOST'],
        ['your leverage', 'tu fuerza en el trato, tu ventaja', 'yor LÉ-ve-rich'],
        ['walk away point', 'punto donde te levantas y te vas', 'UOK a-UÉI PÓINT'],
        ['stay calm and kind', 'quedarte calmado y amable siempre', 'STÉI KAM and KÁIND'],
        ['write your numbers', 'escribir tus números en papel', 'RÁIT yor NÁM-bers'],
        ['practice out loud', 'practicar en voz alta antes', 'PRÁK-tis ÁUT LÁUD'], ['counteroffer', 'tu respuesta con un precio o trato distinto', 'KÁUN-ter-ó-fer'], ['bargaining', 'hablar y ajustar el trato entre los dos', 'BÁR-ge-ning'], ['concession', 'lo que cedes tú para que el trato siga', 'kon-SÉ-shon'], ['clause', 'una parte chica del contrato, con su regla', 'KLOS'], ['pension', 'el dinero guardado para cuando dejas de trabajar', 'PÉN-shon'], ['deadlock', 'cuando nadie cede y el trato se tranca', 'DÉD-lok'], ['mediator', 'la persona de en medio que ayuda a acordar', 'MÍ-di-éi-tor'], ['goodwill', 'la buena voluntad de ayudar sin obligarte', 'GUD-uíl']],
      [['Please know your bottom line before we start', 'Por favor conoce tu mínimo antes de empezar', 'PLIS NÓU yor BÓ-tom LÁIN bi-FOR ui START'],
        ['Bring proof of your wins to the meeting', 'Lleva pruebas de tus logros a la reunión', 'BRING PRUF ov yor UINS tu da MÍ-ting'],
        ['My target salary is fair for this city', 'Mi sueldo meta es justo para esta ciudad', 'mai TÁR-get SÁ-la-ri is FÉAR for dis SÍ-ti']]),
    L('u34l2', 'Habla de dinero sin pena', 'En la oficina, frente a tu jefe',
      'Hablar de dinero te da pena y bajas la voz. Di based on my results: habla de tu trabajo y tus números, no de tu pena. El dinero se habla claro y sin disculpas.',
      [['talk about money', 'hablar de dinero sin pena', 'TOK a-BÁUT MÁ-ni'],
        ['based on my results', 'según mis resultados, con datos', 'BÉIST on mai ri-SÁLTS'],
        ['salary increase', 'aumento de sueldo, más pago', 'SÁ-la-ri in-KRÍS'],
        ['percent raise', 'aumento en porcentaje, tanto por ciento', 'per-SÉNT RÉIS'],
        ['hourly rate', 'pago por hora, tu tarifa', 'ÁU-er-li RÉIT'],
        ['monthly pay', 'pago del mes completo', 'MÁNTH-li PÉI'],
        ['yearly pay', 'pago de todo el año junto', 'YÍAR-li PÉI'],
        ['pay review', 'revisión de tu pago con tu jefe', 'PÉI ri-VIÚ'],
        ['performance review', 'revisión de cómo trabajaste', 'per-FÓR-mans ri-VIÚ'],
        ['deserve a raise', 'merecer un aumento por tu trabajo', 'di-SÉRV a RÉIS'],
        ['earned a raise', 'ganarte un aumento, ya lo hiciste', 'ERND a RÉIS'],
        ['since last year', 'desde el año pasado hasta hoy', 'SINS LAST YÍAR'],
        ['prices went up', 'los precios subieron en todo', 'PRÁI-ses UENT AP'],
        ['rent went up', 'la renta subió este año', 'RENT UENT AP'],
        ['bills went up', 'las cuentas subieron, pagas más', 'BILS UENT AP'],
        ['support my family', 'mantener a mi familia con mi pago', 'sa-PÓRT mai FÁ-mi-li'],
        ['value my work', 'valorar mi trabajo, saber lo que vale', 'VÁ-liu mai UORK'],
        ['compare salaries', 'comparar sueldos del mismo puesto', 'kom-PÉAR SÁ-la-ris'],
        ['same job more pay', 'mismo trabajo, más pago en otro lado', 'SÉIM YOB MOR PÉI'],
        ['less than others', 'menos que los demás del equipo', 'LES dan Á-ders'],
        ['equal pay', 'pago igual por trabajo igual', 'Í-kual PÉI'],
        ['pay gap', 'diferencia de pago entre unos y otros', 'PÉI GAP'],
        ['ask directly', 'preguntar directo, sin rodeos', 'ASK dai-RÉKT-li'],
        ['no apologies needed', 'sin pedir perdón por preguntar', 'NÓU a-PÓ-lo-yis NÍ-ded'],
        ['speak clearly', 'hablar claro, que se entienda', 'SPIK KLÍAR-li'],
        ['look them in the eye', 'mirar a los ojos al hablar', 'LUK dem in di ÁI'],
        ['pause and wait', 'hacer pausa y esperar respuesta', 'POS and UÉIT'],
        ['let them answer', 'dejar que ellos respondan primero', 'LET dem ÁN-ser'],
        ['do not rush', 'no apurarte al hablar de dinero', 'DU NOT RASH'],
        ['avoid nervous laughter', 'evitar la risa nerviosa al pedir', 'a-VÓID NÉR-vos LÁF-ter'],
        ['serious tone', 'tono serio y tranquilo', 'SÍ-ri-os TÓUN'],
        ['professional tone', 'tono de trabajo, con respeto', 'pro-FÉ-sho-nal TÓUN'], ['bonus', 'un pago extra por buen trabajo', 'BÓU-nus'], ['payroll', 'la lista de pagos de todos los trabajadores', 'PÉI-roul'], ['workload', 'todo el trabajo que llevas encima', 'UÉRK-lóud'], ['underpaid', 'que te pagan menos de lo justo', 'án-der-PÉID'], ['overworked', 'con tanto trabajo que ya no puedes más', 'óu-ver-UÉRKT'], ['deduction', 'el dinero que te quitan del pago, como impuestos', 'di-DÁK-shon'], ['commission', 'un pago extra por cada venta que haces', 'ko-MÍ-shon'], ['severance', 'el pago al irte de un trabajo por cierre', 'SÉ-ve-rans']],
      [['Based on my results, I deserve a raise this year', 'Según mis resultados, merezco un aumento este año', 'BÉIST on mai ri-SÁLTS, ai di-SÉRV a RÉIS dis YÍAR'],
        ['Rent went up so bills feel heavier now', 'La renta subió y las cuentas pesan más ahora', 'RENT UENT AP SÓU BILS FIL JÉ-vi-er NÁU'],
        ['Let them answer before you speak again', 'Deja que respondan antes de hablar otra vez', 'LET dem ÁN-ser bi-FOR yu SPIK a-GUÉN']]),
    L('u34l3', 'Cuando dicen que no', 'Tu jefe dice que no hay dinero este mes',
      'Tu jefe dice que no y quieres salir corriendo. Di what would it take: pregunta qué falta para el sí, pide fecha nueva y que quede por escrito.',
      [['they said no', 'dijeron que no esta vez', 'DÉI SED NÓU'],
        ['not this month', 'este mes no, quizá después', 'NOT dis MÁNTH'],
        ['budget is frozen', 'el dinero está parado, no hay aumentos', 'BÁ-yet is FRÓU-sen'],
        ['come back later', 'volver después a pedirlo', 'KAM BAK LÉI-ter'],
        ['what would it take', 'qué haría falta para que sí', 'JUAT UUD it TÉIK'],
        ['what is missing', 'qué falta para llegar al sí', 'JUAT is MÍ-sing'],
        ['set a new date', 'poner una fecha nueva para hablar', 'SET a NIU DÉIT'],
        ['put it in writing', 'ponerlo por escrito, en papel', 'PUT it in RÁI-ting'],
        ['ask for reasons', 'pedir las razones del no', 'ASK for RÍ-sons'],
        ['real reason', 'la razón de verdad, no la excusa', 'RÍ-al RÍ-son'],
        ['excuse or truth', 'excusa o verdad, hay que saber', 'ex-KIÚS or TRUZ'],
        ['stay polite', 'seguir amable aunque digan no', 'STÉI po-LÁIT'],
        ['do not beg', 'no rogar, pedir con dignidad', 'DU NOT BEG'],
        ['do not threaten', 'no amenazar, hablar con calma', 'DU NOT ZRÉ-ten'],
        ['ask for training', 'pedir capacitación para crecer', 'ASK for TRÉI-ning'],
        ['ask for more hours', 'pedir más horas de trabajo', 'ASK for MOR ÁU-ers'],
        ['ask for a bonus', 'pedir un bono extra una vez', 'ASK for a BÓU-nos'],
        ['one time bonus', 'bono de una sola vez', 'UAN TÁIM BÓU-nos'],
        ['extra day off', 'un día libre extra como parte del trato', 'ÉX-tra DÉI OF'],
        ['flexible schedule option', 'opción de horario flexible para tu vida', 'FLÉX-si-bol SKÉ-yul ÓP-shon'],
        ['work from home day', 'un día de trabajo desde casa', 'UORK from JÓUM DÉI'],
        ['new title', 'un puesto con nombre nuevo y mejor', 'NIU TÁI-tol'],
        ['more responsibility', 'más responsabilidad y más respeto', 'MOR ri-spon-sa-BÍ-li-ti'],
        ['clear goal to hit', 'meta clara que debes cumplir', 'KLÍAR GÓUL tu JIT'],
        ['measurable goal', 'meta que se puede medir con números', 'MÉ-shu-ra-bol GÓUL'],
        ['review in three months', 'revisarlo en tres meses, con fecha', 'ri-VIÚ in ZRI MÁNTHS'],
        ['keep the door open', 'dejar la puerta abierta para después', 'KIP da DOR ÓU-pen'],
        ['thank them anyway', 'dar las gracias de todos modos', 'ZANK dem É-ni-uei'],
        ['learn from the no', 'aprender del no para la próxima', 'LERN from da NÓU'],
        ['plan your next step', 'planear tu siguiente paso con calma', 'PLAN yor NEXT STEP'],
        ['other offers exist', 'hay otras ofertas, no es el único trabajo', 'Á-der Ó-fers ex-ÍST'],
        ['ask what changed', 'preguntar qué cambió desde antes', 'ASK JUAT CHÉINCHD'], ['handshake', 'apretón de manos al cerrar un trato', 'JÁND-shéik'], ['honesty', 'decir la verdad siempre, sin vueltas', 'Ó-nes-ti'], ['patience', 'esperar con calma, sin enojarte', 'PÉI-shens'], ['fairness', 'que el trato sea justo para los dos lados', 'FÉAR-nes'], ['courage', 'valor para decir lo que piensas con calma', 'KÁ-rich'], ['wisdom', 'saber elegir bien por tu experiencia', 'UÍS-dom'], ['body language', 'lo que dice tu cuerpo sin hablar', 'BÓ-di LÁN-guich'], ['trustworthy', 'persona en la que sí puedes confiar', 'TRÁST-uér-di']],
      [['What would it take to get a yes in June?', '¿Qué haría falta para un sí en junio?', 'JUAT UUD it TÉIK tu GET a YES in YUN'],
        ['Please put that promise in writing today', 'Por favor pon esa promesa por escrito hoy', 'PLIS PUT DAT PRÓ-mis in RÁI-ting tu-DÉI'],
        ['Thank them anyway and keep the door open', 'Da las gracias de todos modos y deja la puerta abierta', 'ZANK dem É-ni-uei and KIP da DOR ÓU-pen']]),
    L('u34l4', 'Oferta grande que esconde poco', 'Te ofrecen más sueldo pero sin horas seguras',
      'Te ofrecen un sueldo que suena grande, pero sin horas seguras ni pago extra. Di show me the full package: pide todo por escrito y suma el total real del año.',
      [['big offer sounds great', 'la oferta grande suena bonita', 'BIG Ó-fer SÁUNDS GRÉIT'],
        ['show me the full package', 'muéstrame todo el paquete completo', 'SHÓU mi da FUL PÁ-kach'],
        ['total pay per year', 'pago total de todo el año', 'TÓU-tal PÉI per YÍAR'],
        ['guaranteed hours', 'horas seguras, escritas en el papel', 'ga-ran-TÍD ÁU-ers'],
        ['no guaranteed hours', 'sin horas seguras, una semana sí y otra no', 'NÓU ga-ran-TÍD ÁU-ers'],
        ['overtime pay rate', 'cuánto pagan cada hora extra', 'ÓU-ver-táim PÉI RÉIT'],
        ['weekend pay', 'pago extra por fin de semana', 'UÍK-end PÉI'],
        ['holiday pay', 'pago de días de fiesta trabajados', 'JÓ-li-dei PÉI'],
        ['health coverage cost', 'lo que pagas tú por el seguro de salud', 'JELZ KÁ-ve-rich KOST'],
        ['paid vacation days', 'días de vacaciones pagados al año', 'PÉID vei-KÉI-shon DÉIS'],
        ['paid sick days', 'días de enfermedad pagados', 'PÉID SIK DÉIS'],
        ['retirement plan', 'plan para tu retiro, dinero guardado', 'ri-TÁI-er-ment PLAN'],
        ['sign on bonus', 'bono solo por firmar el contrato', 'SÁIN on BÓU-nos'],
        ['bonus conditions', 'condiciones del bono, la letra chica', 'BÓU-nos kon-DÍ-shons'],
        ['tiny letters trap', 'trampa de las letras chiquitas', 'TÁI-ni LÉ-ters TRAP'],
        ['probation period', 'primeros meses a prueba, con menos pago', 'pro-BÉI-shon PÍ-ri-od'],
        ['lower starting pay', 'pago más bajo al empezar', 'LÓU-er STÁR-ting PÉI'],
        ['commission only', 'pago solo si vendes, nada seguro', 'ko-MÍ-shon ÓUN-li'],
        ['tips not guaranteed', 'propinas sin garantía, un día sí y otro no', 'TIPS NOT ga-ran-TÍD'],
        ['schedule changes weekly', 'el horario cambia cada semana', 'SKÉ-yul CHÉIN-yes UÍK-li'],
        ['on call without pay', 'de guardia sin pago, esperando la llamada', 'on KOL ui-ZÁUT PÉI'],
        ['unpaid training', 'capacitación sin pago, tu tiempo gratis', 'an-PÉID TRÉI-ning'],
        ['pay for your uniform', 'pagar tú el uniforme de trabajo', 'PÉI for yor IÚ-ni-form'],
        ['tool costs', 'costos de tus herramientas de trabajo', 'TUL KOSTS'],
        ['travel costs unpaid', 'gastos de viaje sin pagar por la empresa', 'TRÁ-vel KOSTS an-PÉID'],
        ['compare total to total', 'comparar total con total, año con año', 'kom-PÉAR TÓU-tal tu TÓU-tal'],
        ['do the math first', 'hacer las cuentas primero, con calma', 'DU da MAZ FÉRST'],
        ['sleep on it', 'dormirlo, decidir mañana con cabeza fría', 'SLIP on IT'],
        ['never sign today', 'nunca firmar hoy mismo bajo presión', 'NÉ-ver SÁIN tu-DÉI'],
        ['take the offer home', 'llevarte la oferta a casa para leerla', 'TÉIK di Ó-fer JÓUM'],
        ['ask a trusted friend', 'preguntar a un amigo de confianza', 'ASK a TRÁS-ted FREND'],
        ['real yearly total', 'total real del año, todo sumado', 'RÍ-al YÍAR-li TÓU-tal'], ['notary', 'la persona oficial que mira tu firma y pone su sello', 'NÓU-ta-ri'], ['initials', 'las primeras letras de tu nombre en cada página', 'i-NÍ-shols'], ['appendix', 'las páginas extra al final del contrato', 'a-PÉN-diks'], ['photocopy', 'la copia en papel de tu contrato firmado', 'FÓU-tou-kó-pi'], ['envelope', 'el sobre grande donde guardas tus papeles', 'ÉN-ve-lóup'], ['binder', 'la carpeta dura que guarda todo tu contrato', 'BÁIN-der'], ['calculator', 'la maquinita para sumar los números del trato', 'KÁL-kiu-léi-tor'], ['highlight', 'señalar con color la parte importante del papel', 'JÁI-láit']],
      [['Please show me the full package in writing', 'Por favor muéstrame todo el paquete por escrito', 'PLIS SHÓU mi da FUL PÁ-kach in RÁI-ting'],
        ['Do the math first and compare both totals carefully', 'Haz las cuentas primero y compara ambos totales con cuidado', 'DU da MAZ FÉRST and kom-PÉAR BÓUZ TÓU-tals KÉAR-fu-li'],
        ['A big offer sounds great, but guaranteed hours matter more', 'Una oferta grande suena bien, pero las horas seguras importan más', 'a BIG Ó-fer SÁUNDS GRÉIT, bat ga-ran-TÍD ÁU-ers MÁ-ter MOR']])
  ], 'B2'),
];


// ---------------------------------------------------------------------------
// Ruta densa A1→C1 (orden fundador 2026-12-15): cada lección clasificada por
// nivel y explicada como para un niño de 8 años, aunque el contenido sea C1.
// Meta interna honesta: densidad para una ruta de 6 meses con práctica diaria
// intensa (app + directo + hablar + leer). Sin promesas garantizadas.
// ---------------------------------------------------------------------------
export const LEVELS = [
  // hours/gameHours = horas REALES del juego hoy por nivel (lecciones x 12 min, medido en el contenido).
  // cambridgeHours = meta guiada ACUMULADA del ecosistema completo (juego + podcast + directo + hablar),
  // la oficial de Cambridge: NO es lo que trae el juego solo y la app lo dice así, sin disfrazarla.
  // words/phrases = meta de vocabulario del nivel (Cambridge), no el conteo de hoy: el conteo real y medido vive en measuredVocabulary().
  { id: 'A1', name: 'Primeros pasos', units: 10, words: 500, phrases: 300, hours: 8, gameHours: 8, cambridgeHours: 100, weeks: 'Semanas 1-4', gate: 'Examen de nivel: 40 preguntas de escuchar, leer, escribir y hablar. Pasas con 8 de cada 10 bien.' },
  { id: 'A2', name: 'Ya me defiendo', units: 10, words: 1200, phrases: 700, hours: 8, gameHours: 8, cambridgeHours: 200, weeks: 'Semanas 5-8', gate: 'Examen de nivel: 40 preguntas y una conversación corta de tu día. Pasas con 8 de cada 10 bien.' },
  { id: 'B1', name: 'Hablo sin miedo', units: 12, words: 2500, phrases: 1400, hours: 9.6, gameHours: 9.6, cambridgeHours: 400, weeks: 'Semanas 9-14', gate: 'Examen de nivel: 40 preguntas, un audio de tu trabajo y un texto corto. Pasas con 8 de cada 10 bien.' },
  { id: 'B2', name: 'Trabajo en inglés', units: 12, words: 4500, phrases: 2400, hours: 1.6, gameHours: 1.6, cambridgeHours: 600, weeks: 'Semanas 15-20', gate: 'Examen de nivel: 40 preguntas, entrevista de trabajo y defender tu idea hablando. Pasas con 8 de cada 10 bien.' },
  { id: 'C1', name: 'Pienso en inglés', units: 12, words: 8000, phrases: 4000, hours: 0, gameHours: 0, cambridgeHours: 800, weeks: 'Semanas 21-26', gate: 'Examen de nivel: 40 preguntas, explicar un tema difícil con palabras simples y escribir con orden. Pasas con 8 de cada 10 bien.' },
  { id: 'C2', name: 'Hablo como maestro', units: 12, words: 8000, phrases: 5000, hours: 0, gameHours: 0, cambridgeHours: 1100, weeks: 'Semanas 27-34', gate: 'Examen de nivel estilo Proficiency: leer y usar el inglés, dos textos largos, escuchar y hablar defendiendo tu idea. Pasas con 8 de cada 10 bien. Todavía no jugable: no se vende hasta que exista.' },
];
export const LEVEL_IDS = LEVELS.map(l => l.id);
/** Palabras que nunca salen en una explicación KELO: si hace falta diccionario, se reescribe. */
export const JARGON = ['sustantivo', 'adjetivo', 'adverbio', 'preposición', 'conjugación', 'pretérito', 'subjuntivo', 'participio', 'infinitivo', 'cláusula', 'sintaxis', 'fonema', 'morfología', 'gramática'];

// ---------------------------------------------------------------------------
// Constructores de ejercicios (deterministas: mismos ids y opciones siempre)
// ---------------------------------------------------------------------------

const TYPES = ['SELECT', 'ASSIST', 'LISTEN_SELECT', 'LISTEN_WRITE', 'TRANSLATE_WRITE', 'MATCH', 'FILL', 'ORDER', 'TRUE_FALSE', 'SPEAK'];
export const B2_TYPES = ['OPEN_CLOZE', 'WORD_FORM', 'TRANSFORM', 'READ_LONG', 'WRITE_LONG', 'SPEAK_LONG'];
const ALL_TYPES = [...TYPES, ...B2_TYPES];

/** Opciones de opción múltiple: la correcta + 3 distractores deterministas. */
function optionsFor(lesson, wordIdx, field, seedKey) {
  const words = lesson.words;
  const correct = words[wordIdx];
  const pool = words.filter((_, i) => i !== wordIdx);
  const distractors = shuffled(pool, seedKey).slice(0, 3);
  return shuffled([correct, ...distractors], seedKey + ':ord')
    .map(w => ({ text: w[field], correct: w === correct }));
}

/** Construye los 11 ejercicios de una lección. Orden fijo, tipos variados; cierra hablando (SPEAK). */
export function buildExercises(lesson) {
  const W = lesson.words, P = lesson.phrases, id = n => `${lesson.id}-x${n}`;
  const ex = [];
  ex.push({ id: id(1), type: 'SELECT', question: lesson.id === 'u4l1' ? 'Buscas un empleo. Completa «I am looking for a ___».'
    : `¿Cómo se dice «${W[0].es}»?`, say: W[0].en, fon: W[0].fon, options: optionsFor(lesson, 0, 'en', id(1)) });
  ex.push({ id: id(2), type: 'ASSIST', question: W[1].en, say: W[1].en, fon: W[1].fon, options: optionsFor(lesson, 1, 'es', id(2)) });
  ex.push({ id: id(3), type: 'LISTEN_SELECT', question: 'Escucha y elige el significado correcto', say: W[2].en, fon: W[2].fon, options: optionsFor(lesson, 2, 'es', id(3)) });
  const fillPhrase = P[0];
  // La palabra del hueco sale de la propia frase: primero una palabra del vocabulario
  // que aparezca en ella; si ninguna aparece, una palabra larga de la frase.
  const inPhrase = W.find(w => fillPhrase.en.toLowerCase().includes(w.en.toLowerCase()));
  const fillTarget = inPhrase ? inPhrase.en : (fillPhrase.en.replace(/[?.!,]/g, '').split(' ').filter(t => t.length > 3).pop() || fillPhrase.en.split(' ')[0]);
  const fillOptions = shuffled([fillTarget, ...shuffled(W.filter(w => w.en !== fillTarget), id(4)).slice(0, 3).map(w => w.en)], id(4) + ':ord')
    .map(text => ({ text, correct: text === fillTarget }));
  ex.push({ id: id(4), type: 'FILL', question: `Completa la frase: «${fillPhrase.en.replace(new RegExp(fillTarget.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'), '_____')}» (${fillPhrase.es})`, say: fillPhrase.en, fon: fillPhrase.fon, options: fillOptions });
  ex.push({ id: id(5), type: 'SELECT', question: `¿Cómo se dice «${W[4].es}»?`, say: W[4].en, fon: W[4].fon, options: optionsFor(lesson, 4, 'en', id(5)) });
  const orderPhrase = P[1];
  ex.push({ id: id(6), type: 'ORDER', question: `Ordena las palabras: «${orderPhrase.es}»`, say: orderPhrase.en, fon: orderPhrase.fon, answer: orderPhrase.en, tokens: shuffled(orderPhrase.en.replace(/[?.!,]/g, '').split(' '), id(6)) });
  ex.push({ id: id(7), type: 'LISTEN_WRITE', question: 'Escucha y escribe la palabra en inglés', say: W[5].en, fon: W[5].fon, hint: W[5].es, answer: W[5].en, accept: [W[5].en] });
  const pairs = [W[0], W[2], W[4], W[6]].map(w => ({ en: w.en, es: w.es, fon: w.fon }));
  ex.push({ id: id(8), type: 'MATCH', question: 'Empareja cada palabra con su significado', pairs, rightOrder: shuffled(pairs.map(p => p.es), id(8)) });
  const tfWord = W[7]; const tfWrong = W[0].es; const isTrue = hash(id(9)) % 2 === 0;
  ex.push({ id: id(9), type: 'TRUE_FALSE', question: `¿Verdadero o falso? «${tfWord.en}» significa «${isTrue ? tfWord.es : tfWrong}»`, say: tfWord.en, fon: tfWord.fon, answer: isTrue });
  const trPhrase = P[2];
  ex.push({ id: id(10), type: 'TRANSLATE_WRITE', question: `Escribe en inglés: «${trPhrase.es}»`, say: trPhrase.en, fon: trPhrase.fon, answer: trPhrase.en, accept: [trPhrase.en, trPhrase.en.replace(/[?.!,]/g, '')] });
  if (lesson.id === 'u4l1') ex[9].accept.push('Is this a full-time job?', 'Is the job full time?');
  ex.push({ id: id(11), type: 'SPEAK', question: `Dilo en voz alta: «${trPhrase.es}»`, say: trPhrase.en, fon: trPhrase.fon, answer: trPhrase.en, accept: [trPhrase.en] });
  return ex;
}

// Reparación 1 auditoría académica 2026-12-17: tipos B2 reales (hueco abierto sin opciones,
// familia de palabra, transformación) en cada lección B2 de U33/U34 + 1 lectura larga jugable
// (180-250 palabras, 5 decisiones) por unidad, en la lección de cierre. No es texto de mapeo:
// son ejercicios jugables con checkAnswer y render propios.
const B2_EXTRA = {
 "u33l1": [
  {
   "id": "u33l1-x12",
   "type": "OPEN_CLOZE",
   "question": "Escribe la palabra que falta, sin opciones para tocar: «Please check the _____ before we start»",
   "answer": "agenda",
   "accept": [
    "agenda"
   ],
   "why": "Agenda es la lista de temas de la reunión. Sin mirar la lista, llegas sin saber de qué hablar."
  },
  {
   "id": "u33l1-x13",
   "type": "WORD_FORM",
   "base": "invite",
   "question": "Usa la familia de «invite» (invitar): «She sent an _____ to everyone on Friday»",
   "answer": "invitation",
   "accept": [
    "invitation"
   ],
   "why": "De invite sale invitation: el papel o correo que invita a la reunión."
  },
  {
   "id": "u33l1-x14",
   "type": "TRANSFORM",
   "question": "Di lo mismo de otra forma. Empieza con «It is time»: «Let's start the meeting now»",
   "answer": "It is time to start the meeting",
   "accept": [
    "It is time to start the meeting",
    "It is time to start the meeting now"
   ],
   "why": "Cambias las palabras, pero la idea es la misma: ya toca empezar."
  }
 ],
 "u33l2": [
  {
   "id": "u33l2-x12",
   "type": "OPEN_CLOZE",
   "question": "Escribe la palabra que falta, sin opciones para tocar: «We are behind _____ this week»",
   "answer": "schedule",
   "accept": [
    "schedule"
   ],
   "why": "Behind schedule es ir atrasado contra el plan de fechas."
  },
  {
   "id": "u33l2-x13",
   "type": "WORD_FORM",
   "base": "deliver",
   "question": "Usa la familia de «deliver» (entregar): «The _____ date is Friday»",
   "answer": "delivery",
   "accept": [
    "delivery"
   ],
   "why": "De deliver sale delivery: el día en que se entrega el trabajo."
  },
  {
   "id": "u33l2-x14",
   "type": "TRANSFORM",
   "question": "Di lo mismo de otra forma. Empieza con «We need two more days so that»: «We need two more days to finish»",
   "answer": "We need two more days so that we can finish",
   "accept": [
    "We need two more days so that we can finish",
    "We need two more days so that we finish"
   ],
   "why": "Dices lo mismo con otras palabras: dos días más para poder terminar."
  }
 ],
 "u33l3": [
  {
   "id": "u33l3-x12",
   "type": "OPEN_CLOZE",
   "question": "Escribe la palabra que falta, sin opciones para tocar: «Let us compare _____ before we vote»",
   "answer": "options",
   "accept": [
    "options"
   ],
   "why": "Options son las choices que comparas antes de votar."
  },
  {
   "id": "u33l3-x13",
   "type": "WORD_FORM",
   "base": "decide",
   "question": "Usa la familia de «decide» (decidir): «The final _____ was fair for everyone»",
   "answer": "decision",
   "accept": [
    "decision"
   ],
   "why": "De decide sale decision: lo que el equipo ya eligió."
  },
  {
   "id": "u33l3-x14",
   "type": "TRANSFORM",
   "question": "Di lo mismo de otra forma. Empieza con «In the team photo»: «People help each other in the team photo»",
   "answer": "In the team photo, people help each other",
   "accept": [
    "In the team photo, people help each other",
    "In the team photo people help each other"
   ],
   "why": "Mueves el lugar al frente y la idea queda igual."
  }
 ],
 "u33l4": [
  {
   "id": "u33l4-x12",
   "type": "OPEN_CLOZE",
   "question": "Escribe la palabra que falta, sin opciones para tocar: «Please confirm by _____ today»",
   "answer": "email",
   "accept": [
    "email"
   ],
   "why": "Confirmar by email deja todo por escrito, no solo en la memoria."
  },
  {
   "id": "u33l4-x13",
   "type": "WORD_FORM",
   "base": "agree",
   "question": "Usa la familia de «agree» (estar de acuerdo): «A quiet _____ is not a real one»",
   "answer": "agreement",
   "accept": [
    "agreement"
   ],
   "why": "De agree sale agreement: el trato al que llegaron todos."
  },
  {
   "id": "u33l4-x14",
   "type": "TRANSFORM",
   "question": "Di lo mismo de otra forma. Empieza con «Names, tasks and dates are needed»: «Close the meeting with names, tasks and dates»",
   "answer": "Names, tasks and dates are needed to close the meeting",
   "accept": [
    "Names, tasks and dates are needed to close the meeting"
   ],
   "why": "La misma idea con otra forma: sin nombres, tareas y fechas no hay cierre de verdad."
  },
  {
   "id": "u33l4-r1",
   "type": "READ_LONG",
   "passage": "On Monday morning, the team at a small Bronx warehouse company sat down for its weekly meeting. Maria, the manager, opened the agenda on the big screen and welcomed everyone. The first topic was the new delivery plan. Carlos said the team was behind schedule because two trucks had broken down the week before. He showed a short report with clear numbers: half the work was done, and the team needed two more days and one extra driver to finish on time. Nobody spoke at first. Then Ana raised her hand and asked a simple question: who is in charge of calling the repair shop today? That question changed the meeting. The group compared two options. They could pay for a fast repair, or rent one truck for three days and fix their own trucks slowly. Renting was cheaper, but the fast repair gave them their trucks back for the busy weekend. They voted, and the fast repair won by one vote. Before closing, Maria read every decision out loud: names, tasks and dates. She asked each person to repeat their task, and she sent a short summary by email the same morning. Nobody left with doubts, because nothing stayed only in the air.",
   "question": "¿Cuál es la idea grande del texto?",
   "options": [
    {
     "text": "Carlos deja su trabajo en la empresa",
     "correct": false
    },
    {
     "text": "Un equipo decide con calma y deja todo por escrito",
     "correct": true
    },
    {
     "text": "El equipo compra dos camiones nuevos el lunes",
     "correct": false
    },
    {
     "text": "Maria cancela la reunión de la semana",
     "correct": false
    }
   ],
   "why": "El texto cuenta una reunión donde se decide y todo queda por escrito."
  },
  {
   "id": "u33l4-r2",
   "type": "READ_LONG",
   "passage": "On Monday morning, the team at a small Bronx warehouse company sat down for its weekly meeting. Maria, the manager, opened the agenda on the big screen and welcomed everyone. The first topic was the new delivery plan. Carlos said the team was behind schedule because two trucks had broken down the week before. He showed a short report with clear numbers: half the work was done, and the team needed two more days and one extra driver to finish on time. Nobody spoke at first. Then Ana raised her hand and asked a simple question: who is in charge of calling the repair shop today? That question changed the meeting. The group compared two options. They could pay for a fast repair, or rent one truck for three days and fix their own trucks slowly. Renting was cheaper, but the fast repair gave them their trucks back for the busy weekend. They voted, and the fast repair won by one vote. Before closing, Maria read every decision out loud: names, tasks and dates. She asked each person to repeat their task, and she sent a short summary by email the same morning. Nobody left with doubts, because nothing stayed only in the air.",
   "question": "¿Por qué va atrasado el equipo?",
   "options": [
    {
     "text": "Porque el jefe no mandó la agenda",
     "correct": false
    },
    {
     "text": "Porque Ana llegó tarde el lunes",
     "correct": false
    },
    {
     "text": "Porque dos camiones se dañaron la semana pasada",
     "correct": true
    },
    {
     "text": "Porque nadie llegó a la reunión",
     "correct": false
    }
   ],
   "why": "El texto lo dice claro: dos camiones dañados."
  },
  {
   "id": "u33l4-r3",
   "type": "READ_LONG",
   "passage": "On Monday morning, the team at a small Bronx warehouse company sat down for its weekly meeting. Maria, the manager, opened the agenda on the big screen and welcomed everyone. The first topic was the new delivery plan. Carlos said the team was behind schedule because two trucks had broken down the week before. He showed a short report with clear numbers: half the work was done, and the team needed two more days and one extra driver to finish on time. Nobody spoke at first. Then Ana raised her hand and asked a simple question: who is in charge of calling the repair shop today? That question changed the meeting. The group compared two options. They could pay for a fast repair, or rent one truck for three days and fix their own trucks slowly. Renting was cheaper, but the fast repair gave them their trucks back for the busy weekend. They voted, and the fast repair won by one vote. Before closing, Maria read every decision out loud: names, tasks and dates. She asked each person to repeat their task, and she sent a short summary by email the same morning. Nobody left with doubts, because nothing stayed only in the air.",
   "question": "¿Qué opción ganó la votación?",
   "options": [
    {
     "text": "Rent un camión por tres días",
     "correct": false
    },
    {
     "text": "No trabajar el fin de semana",
     "correct": false
    },
    {
     "text": "Esperar un mes sin hacer nada",
     "correct": false
    },
    {
     "text": "Arreglar rápido los camiones propios",
     "correct": true
    }
   ],
   "why": "La reparación rápida ganó por un voto."
  },
  {
   "id": "u33l4-r4",
   "type": "READ_LONG",
   "passage": "On Monday morning, the team at a small Bronx warehouse company sat down for its weekly meeting. Maria, the manager, opened the agenda on the big screen and welcomed everyone. The first topic was the new delivery plan. Carlos said the team was behind schedule because two trucks had broken down the week before. He showed a short report with clear numbers: half the work was done, and the team needed two more days and one extra driver to finish on time. Nobody spoke at first. Then Ana raised her hand and asked a simple question: who is in charge of calling the repair shop today? That question changed the meeting. The group compared two options. They could pay for a fast repair, or rent one truck for three days and fix their own trucks slowly. Renting was cheaper, but the fast repair gave them their trucks back for the busy weekend. They voted, and the fast repair won by one vote. Before closing, Maria read every decision out loud: names, tasks and dates. She asked each person to repeat their task, and she sent a short summary by email the same morning. Nobody left with doubts, because nothing stayed only in the air.",
   "question": "En el texto, «read every decision out loud» quiere decir…",
   "options": [
    {
     "text": "leyó cada decisión en voz alta",
     "correct": true
    },
    {
     "text": "escribió cada decisión en secreto",
     "correct": false
    },
    {
     "text": "borró cada decisión de la pantalla",
     "correct": false
    },
    {
     "text": "mandó cada decisión a otro equipo",
     "correct": false
    }
   ],
   "why": "Out loud es en voz alta, para que todos oigan lo mismo."
  },
  {
   "id": "u33l4-r5",
   "type": "READ_LONG",
   "passage": "On Monday morning, the team at a small Bronx warehouse company sat down for its weekly meeting. Maria, the manager, opened the agenda on the big screen and welcomed everyone. The first topic was the new delivery plan. Carlos said the team was behind schedule because two trucks had broken down the week before. He showed a short report with clear numbers: half the work was done, and the team needed two more days and one extra driver to finish on time. Nobody spoke at first. Then Ana raised her hand and asked a simple question: who is in charge of calling the repair shop today? That question changed the meeting. The group compared two options. They could pay for a fast repair, or rent one truck for three days and fix their own trucks slowly. Renting was cheaper, but the fast repair gave them their trucks back for the busy weekend. They voted, and the fast repair won by one vote. Before closing, Maria read every decision out loud: names, tasks and dates. She asked each person to repeat their task, and she sent a short summary by email the same morning. Nobody left with doubts, because nothing stayed only in the air.",
   "question": "¿Qué hizo Maria antes de cerrar para que nadie saliera con dudas?",
   "options": [
    {
     "text": "Pidió a todos que adivinaran su tarea",
     "correct": false
    },
    {
     "text": "Repitió nombres, tareas y fechas y mandó el resumen por correo",
     "correct": true
    },
    {
     "text": "Apagó la pantalla y se fue rápido",
     "correct": false
    },
    {
     "text": "Cambió la fecha de la próxima reunión",
     "correct": false
    }
   ],
   "why": "Esa es la lección de la unidad: sin papel, cada quien recuerda otra cosa."
  }
 ],
 "u34l1": [
  {
   "id": "u34l1-x12",
   "type": "OPEN_CLOZE",
   "question": "Escribe la palabra que falta, sin opciones para tocar: «Please know your bottom _____ before we start»",
   "answer": "line",
   "accept": [
    "line"
   ],
   "why": "Bottom line es tu mínimo: de ahí no bajas en el trato."
  },
  {
   "id": "u34l1-x13",
   "type": "WORD_FORM",
   "base": "prepare",
   "question": "Usa la familia de «prepare» (preparar): «Good _____ helps you ask with calm»",
   "answer": "preparation",
   "accept": [
    "preparation"
   ],
   "why": "De prepare sale preparation: llegar listo, con tus números en papel."
  },
  {
   "id": "u34l1-x14",
   "type": "TRANSFORM",
   "question": "Di lo mismo de otra forma. Empieza con «You should»: «Bring proof of your wins to the meeting»",
   "answer": "You should bring proof of your wins to the meeting",
   "accept": [
    "You should bring proof of your wins to the meeting",
    "You should bring proof of your wins"
   ],
   "why": "You should es la forma suave de decir lo que toca hacer."
  }
 ],
 "u34l2": [
  {
   "id": "u34l2-x12",
   "type": "OPEN_CLOZE",
   "question": "Escribe la palabra que falta, sin opciones para tocar: «Based on my _____, I deserve a raise this year»",
   "answer": "results",
   "accept": [
    "results"
   ],
   "why": "Results son tus números y logros: con eso pides, no con pena."
  },
  {
   "id": "u34l2-x13",
   "type": "WORD_FORM",
   "base": "compare",
   "question": "Usa la familia de «compare» (comparar): «A fair _____ of salaries helps your case»",
   "answer": "comparison",
   "accept": [
    "comparison"
   ],
   "why": "De compare sale comparison: mirar dos sueldos lado a lado."
  },
  {
   "id": "u34l2-x14",
   "type": "TRANSFORM",
   "question": "Di lo mismo de otra forma. Empieza con «This year»: «Rent went up this year»",
   "answer": "This year, rent went up",
   "accept": [
    "This year, rent went up",
    "This year rent went up"
   ],
   "why": "El tiempo va al frente y la idea no cambia."
  }
 ],
 "u34l3": [
  {
   "id": "u34l3-x12",
   "type": "OPEN_CLOZE",
   "question": "Escribe la palabra que falta, sin opciones para tocar: «What would it _____ to get a yes in June?»",
   "answer": "take",
   "accept": [
    "take"
   ],
   "why": "What would it take pregunta qué falta para llegar al sí."
  },
  {
   "id": "u34l3-x13",
   "type": "WORD_FORM",
   "base": "write",
   "question": "Usa la familia de «write» (escribir): «Please put that promise in _____ today»",
   "answer": "writing",
   "accept": [
    "writing"
   ],
   "why": "In writing es por escrito: la promesa queda en papel."
  },
  {
   "id": "u34l3-x14",
   "type": "TRANSFORM",
   "question": "Di lo mismo de otra forma. Empieza con «You should»: «Thank them anyway and keep the door open»",
   "answer": "You should thank them anyway and keep the door open",
   "accept": [
    "You should thank them anyway and keep the door open"
   ],
   "why": "Aunque digan no, das las gracias y dejas la puerta abierta."
  }
 ],
 "u34l4": [
  {
   "id": "u34l4-x12",
   "type": "OPEN_CLOZE",
   "question": "Escribe la palabra que falta, sin opciones para tocar: «Please show me the full _____ in writing»",
   "answer": "package",
   "accept": [
    "package"
   ],
   "why": "Full package es todo el trato junto: sueldo, horas, extras y letra chica."
  },
  {
   "id": "u34l4-x13",
   "type": "WORD_FORM",
   "base": "guarantee",
   "question": "Usa la familia de «guarantee» (asegurar): «His hours are not _____ in this offer»",
   "answer": "guaranteed",
   "accept": [
    "guaranteed"
   ],
   "why": "De guarantee sale guaranteed: horas seguras de verdad, no de palabra."
  },
  {
   "id": "u34l4-x14",
   "type": "TRANSFORM",
   "question": "Di lo mismo de otra forma. Empieza con «You should»: «Do the math first and compare both totals»",
   "answer": "You should do the math first and compare both totals",
   "accept": [
    "You should do the math first and compare both totals",
    "You should do the math first and compare both totals carefully"
   ],
   "why": "Antes de firmar: cuentas primero, comparas totales y decides con calma."
  },
  {
   "id": "u34l4-r1",
   "type": "READ_LONG",
   "passage": "Luis works nights cleaning offices in Manhattan, and last week his boss offered him a new contract. The offer sounded great at first: two dollars more per hour and a new title on his badge. Luis smiled, but he did not sign. At home, he read the full package slowly with his wife. The new contract paid more per hour, but it did not guarantee his forty hours each week. Some weeks he might work only twenty hours, and weekend work paid the same as normal days. There was no holiday pay, and his paid vacation days dropped from ten to five. When Luis did the math for the whole year, the big offer was actually worth less money than his old contract. On Friday, he went back to his boss with his numbers on paper. He stayed calm and kind. He said he wanted the raise, but he also needed guaranteed hours and weekend pay in writing. His boss listened, checked the numbers, and asked for one week to think. A week later, the company offered the raise with thirty-five guaranteed hours and a new review in three months. Luis read it twice, took it home, and signed the next day with a clear head.",
   "question": "¿Cuál es la idea grande del texto?",
   "options": [
    {
     "text": "Luis ganó más dinero sin leer el contrato",
     "correct": false
    },
    {
     "text": "Una oferta que suena grande puede valer menos al sumar todo el año",
     "correct": true
    },
    {
     "text": "Luis firmó rápido porque el título era bonito",
     "correct": false
    },
    {
     "text": "El jefe de Luis le quitó el trabajo",
     "correct": false
    }
   ],
   "why": "Al sumar el año completo, la oferta grande valía menos."
  },
  {
   "id": "u34l4-r2",
   "type": "READ_LONG",
   "passage": "Luis works nights cleaning offices in Manhattan, and last week his boss offered him a new contract. The offer sounded great at first: two dollars more per hour and a new title on his badge. Luis smiled, but he did not sign. At home, he read the full package slowly with his wife. The new contract paid more per hour, but it did not guarantee his forty hours each week. Some weeks he might work only twenty hours, and weekend work paid the same as normal days. There was no holiday pay, and his paid vacation days dropped from ten to five. When Luis did the math for the whole year, the big offer was actually worth less money than his old contract. On Friday, he went back to his boss with his numbers on paper. He stayed calm and kind. He said he wanted the raise, but he also needed guaranteed hours and weekend pay in writing. His boss listened, checked the numbers, and asked for one week to think. A week later, the company offered the raise with thirty-five guaranteed hours and a new review in three months. Luis read it twice, took it home, and signed the next day with a clear head.",
   "question": "¿Por qué no firmó Luis el primer día?",
   "options": [
    {
     "text": "Porque su esposa no estaba en casa",
     "correct": false
    },
    {
     "text": "Porque el jefe le pidió esperar un mes",
     "correct": false
    },
    {
     "text": "Porque quería leer todo el paquete con calma en casa",
     "correct": true
    },
    {
     "text": "Porque no sabía leer el contrato",
     "correct": false
    }
   ],
   "why": "Luis se llevó la oferta a casa y la leyó despacio: eso lo salvó."
  },
  {
   "id": "u34l4-r3",
   "type": "READ_LONG",
   "passage": "Luis works nights cleaning offices in Manhattan, and last week his boss offered him a new contract. The offer sounded great at first: two dollars more per hour and a new title on his badge. Luis smiled, but he did not sign. At home, he read the full package slowly with his wife. The new contract paid more per hour, but it did not guarantee his forty hours each week. Some weeks he might work only twenty hours, and weekend work paid the same as normal days. There was no holiday pay, and his paid vacation days dropped from ten to five. When Luis did the math for the whole year, the big offer was actually worth less money than his old contract. On Friday, he went back to his boss with his numbers on paper. He stayed calm and kind. He said he wanted the raise, but he also needed guaranteed hours and weekend pay in writing. His boss listened, checked the numbers, and asked for one week to think. A week later, the company offered the raise with thirty-five guaranteed hours and a new review in three months. Luis read it twice, took it home, and signed the next day with a clear head.",
   "question": "¿Qué problema escondía el contrato nuevo?",
   "options": [
    {
     "text": "El sueldo por hora era más bajo",
     "correct": false
    },
    {
     "text": "El trabajo quedaba mucho más lejos",
     "correct": false
    },
    {
     "text": "Tenía que pagar su uniforme cada mes",
     "correct": false
    },
    {
     "text": "Más pago por hora, pero sin horas seguras y con menos vacaciones",
     "correct": true
    }
   ],
   "why": "Sin horas seguras, el total del año bajaba aunque la hora subiera."
  },
  {
   "id": "u34l4-r4",
   "type": "READ_LONG",
   "passage": "Luis works nights cleaning offices in Manhattan, and last week his boss offered him a new contract. The offer sounded great at first: two dollars more per hour and a new title on his badge. Luis smiled, but he did not sign. At home, he read the full package slowly with his wife. The new contract paid more per hour, but it did not guarantee his forty hours each week. Some weeks he might work only twenty hours, and weekend work paid the same as normal days. There was no holiday pay, and his paid vacation days dropped from ten to five. When Luis did the math for the whole year, the big offer was actually worth less money than his old contract. On Friday, he went back to his boss with his numbers on paper. He stayed calm and kind. He said he wanted the raise, but he also needed guaranteed hours and weekend pay in writing. His boss listened, checked the numbers, and asked for one week to think. A week later, the company offered the raise with thirty-five guaranteed hours and a new review in three months. Luis read it twice, took it home, and signed the next day with a clear head.",
   "question": "En el texto, «did the math» quiere decir…",
   "options": [
    {
     "text": "hizo las cuentas con números",
     "correct": true
    },
    {
     "text": "firmó sin mirar los números",
     "correct": false
    },
    {
     "text": "pidió un préstamo en el banco",
     "correct": false
    },
    {
     "text": "contó los días de vacaciones",
     "correct": false
    }
   ],
   "why": "Did the math es sumar todo con calma antes de decidir."
  },
  {
   "id": "u34l4-r5",
   "type": "READ_LONG",
   "passage": "Luis works nights cleaning offices in Manhattan, and last week his boss offered him a new contract. The offer sounded great at first: two dollars more per hour and a new title on his badge. Luis smiled, but he did not sign. At home, he read the full package slowly with his wife. The new contract paid more per hour, but it did not guarantee his forty hours each week. Some weeks he might work only twenty hours, and weekend work paid the same as normal days. There was no holiday pay, and his paid vacation days dropped from ten to five. When Luis did the math for the whole year, the big offer was actually worth less money than his old contract. On Friday, he went back to his boss with his numbers on paper. He stayed calm and kind. He said he wanted the raise, but he also needed guaranteed hours and weekend pay in writing. His boss listened, checked the numbers, and asked for one week to think. A week later, the company offered the raise with thirty-five guaranteed hours and a new review in three months. Luis read it twice, took it home, and signed the next day with a clear head.",
   "question": "¿Cómo terminó la historia?",
   "options": [
    {
     "text": "El jefe nunca volvió a hablar con Luis",
     "correct": false
    },
    {
     "text": "La empresa mejoró la oferta y Luis firmó al día siguiente de leerla",
     "correct": true
    },
    {
     "text": "Luis aceptó la primera oferta sin cambios",
     "correct": false
    },
    {
     "text": "Luis dejó el trabajo esa misma noche",
     "correct": false
    }
   ],
   "why": "Negociar con calma y con números le dio un trato mejor y seguro."
  }
 ]
};

// Reparación 2 auditoría académica 2026-12-17: Writing largo DENTRO de cada unidad B2
// (1 texto de 140-190 palabras puntuado con el writeCheck de las puertas y guardado en
// portafolio) + SPEAK de ~1 minuto comparando 2 fotos con la pareja simulada de las
// puertas (Kelffren escucha, 5 marcos, sin parar). PLANTILLA OBLIGATORIA: toda unidad
// B2 nueva nace con su WRITE_LONG y su SPEAK_LONG; validateCourse lo bloquea si falta.
const B2_LONG = {
 "u33l3": [
  {
   "id": "u33l3-x15",
   "type": "SPEAK_LONG",
   "question": "Habla un minuto comparando las dos fotos, como en el examen B2. Kelffren es tu pareja simulada: él escucha y no te corta. Usa los 5 marcos de abajo, en orden, sin parar: si falta una palabra, descríbela y sigue.",
   "photoA": "Photo A: a small team sits around a table in an office. They look at one big screen with the agenda, and the manager points at the first topic.",
   "photoB": "Photo B: two workers talk next to a delivery truck outside a warehouse. One holds a paper list, and the other points at the open truck door.",
   "frames": [
    "In the first photo, …",
    "In the second photo, …",
    "Both photos show …, but …",
    "The big difference is …",
    "I prefer the … photo because …"
   ],
   "mustSay": [
    [
     "first"
    ],
    [
     "second"
    ],
    [
     "both"
    ],
    [
     "difference"
    ],
    [
     "prefer"
    ]
   ],
   "speakCheck": {
    "seconds": 60
   },
   "answer": "In the first photo, a small team sits around a table and looks at a big screen with the agenda. The manager points at the first topic, and everybody listens with calm faces. In the second photo, two workers stand next to a delivery truck and talk about a paper list. Both photos show people at work, but the first group is planning, and the second group is doing the physical job. The big difference is the place and the moment: one team decides first, and the other team acts after. I prefer the first photo because a clear plan saves time, money, and stress for everyone later.",
   "accept": [
    "In the first photo, a small team sits around a table and looks at a big screen with the agenda. The manager points at the first topic, and everybody listens with calm faces. In the second photo, two workers stand next to a delivery truck and talk about a paper list. Both photos show people at work, but the first group is planning, and the second group is doing the physical job. The big difference is the place and the moment: one team decides first, and the other team acts after. I prefer the first photo because a clear plan saves time, money, and stress for everyone later."
   ],
   "why": "Un minuto comparando dos fotos: qué se ve en cada una, qué tienen igual, la diferencia grande y tu favorita con su razón."
  }
 ],
 "u33l4": [
  {
   "id": "u33l4-x20",
   "type": "WRITE_LONG",
   "question": "Escribe el correo-resumen de la reunión para tu equipo, como en el examen B2: de 140 a 190 palabras. Cuenta en orden: 1) el problema, 2) las dos opciones, 3) la decisión, 4) quién hace qué y cuándo. Incluye las palabras agenda, decision y email. Tu texto queda guardado en tu portafolio.",
   "answer": "Dear team, thank you for a clear and calm meeting this morning. First, our main problem is simple: we are behind schedule because two trucks broke down last week, and half of the delivery work is still waiting. We compared two options on the agenda. We can pay for a fast repair, or we can rent one truck for three days and fix our trucks slowly. Renting is cheaper, but the fast repair gives us our trucks back for the busy weekend. Our final decision is the fast repair, and we voted for it together. Carlos will call the repair shop today and ask for the total price in writing. Ana will call our customers and explain the new delivery dates with calm words. I will send this email summary today and check every task again on Friday morning. Please read your task, do it on time, and tell me early if you see a problem. Thank you all for your hard work and for helping each other every day.",
   "accept": [
    "Dear team, thank you for a clear and calm meeting this morning. First, our main problem is simple: we are behind schedule because two trucks broke down last week, and half of the delivery work is still waiting. We compared two options on the agenda. We can pay for a fast repair, or we can rent one truck for three days and fix our trucks slowly. Renting is cheaper, but the fast repair gives us our trucks back for the busy weekend. Our final decision is the fast repair, and we voted for it together. Carlos will call the repair shop today and ask for the total price in writing. Ana will call our customers and explain the new delivery dates with calm words. I will send this email summary today and check every task again on Friday morning. Please read your task, do it on time, and tell me early if you see a problem. Thank you all for your hard work and for helping each other every day."
   ],
   "writeCheck": {
    "minWords": 140,
    "must": [
     "agenda",
     "decision",
     "email"
    ]
   },
   "why": "Un resumen de verdad no es una frase: problema, opciones, decisión y tareas con nombre y fecha, en 140-190 palabras."
  }
 ],
 "u34l3": [
  {
   "id": "u34l3-x15",
   "type": "SPEAK_LONG",
   "question": "Habla un minuto comparando las dos fotos, como en el examen B2. Kelffren es tu pareja simulada: él escucha y no te corta. Usa los 5 marcos de abajo, en orden, sin parar: si falta una palabra, descríbela y sigue.",
   "photoA": "Photo A: a worker sits alone at a kitchen table at night, reading a contract slowly with a pen in his hand and his phone next to the paper.",
   "photoB": "Photo B: the same worker shakes hands with his boss in a bright office. Both men smile, and the signed contract is on the desk between them.",
   "frames": [
    "In the first photo, …",
    "In the second photo, …",
    "Both photos show …, but …",
    "The big difference is …",
    "I prefer the … photo because …"
   ],
   "mustSay": [
    [
     "first"
    ],
    [
     "second"
    ],
    [
     "both"
    ],
    [
     "difference"
    ],
    [
     "prefer"
    ]
   ],
   "speakCheck": {
    "seconds": 60
   },
   "answer": "In the first photo, a worker sits alone at his kitchen table at night. He reads a contract slowly, pen in hand, because he wants to understand every line before he signs. In the second photo, the same worker shakes hands with his boss in a bright office, and the signed contract is on the desk. Both photos show the same man and the same contract, but the feelings are very different. The big difference is time and calm: first he thinks alone, and later he agrees with a clear head. I prefer the second photo because it shows the happy end of a fair deal for both sides.",
   "accept": [
    "In the first photo, a worker sits alone at his kitchen table at night. He reads a contract slowly, pen in hand, because he wants to understand every line before he signs. In the second photo, the same worker shakes hands with his boss in a bright office, and the signed contract is on the desk. Both photos show the same man and the same contract, but the feelings are very different. The big difference is time and calm: first he thinks alone, and later he agrees with a clear head. I prefer the second photo because it shows the happy end of a fair deal for both sides."
   ],
   "why": "Un minuto comparando dos fotos: el mismo hombre antes y después de negociar; la diferencia es pensar primero y firmar tranquilo."
  }
 ],
 "u34l4": [
  {
   "id": "u34l4-x20",
   "type": "WRITE_LONG",
   "question": "Escribe tu correo al jefe para negociar la oferta, como en el examen B2: de 140 a 190 palabras. Cuenta en orden: 1) gracias por la oferta, 2) el problema del paquete completo, 3) tus tres pedidos claros, 4) tu cierre tranquilo. Incluye las palabras package, guaranteed y writing. Tu texto queda guardado en tu portafolio.",
   "answer": "Dear Mr. Parker, thank you for the new offer and for thinking of me for this job. I am happy about the higher pay per hour, and I want to do this work well for a long time. Before I sign, I need to see the full package in writing, please. In the new contract, my hours are not guaranteed, and weekend work pays the same as normal days. My vacation days also go down from ten to five. When I did the math for the whole year, the new offer gives me less money than my old contract. I ask for three things: thirty-five guaranteed hours every week, extra pay for weekend work, and my ten vacation days in the contract. With those changes in writing, I can sign with a clear head and start on Monday with energy. I stay calm and I respect your time, but a good deal must be good for both sides. Thank you for reading my email and for your answer this week.",
   "accept": [
    "Dear Mr. Parker, thank you for the new offer and for thinking of me for this job. I am happy about the higher pay per hour, and I want to do this work well for a long time. Before I sign, I need to see the full package in writing, please. In the new contract, my hours are not guaranteed, and weekend work pays the same as normal days. My vacation days also go down from ten to five. When I did the math for the whole year, the new offer gives me less money than my old contract. I ask for three things: thirty-five guaranteed hours every week, extra pay for weekend work, and my ten vacation days in the contract. With those changes in writing, I can sign with a clear head and start on Monday with energy. I stay calm and I respect your time, but a good deal must be good for both sides. Thank you for reading my email and for your answer this week."
   ],
   "writeCheck": {
    "minWords": 140,
    "must": [
     "package",
     "guaranteed",
     "writing"
    ]
   },
   "why": "Negociar por escrito deja huella: gracias, problema con números, pedidos claros y cierre con calma, en 140-190 palabras."
  }
 ]
};

/** Curso completo ya construido: unidades → lecciones → ejercicios. */
export const COURSE = {
  id: 'kelolingo-nyc', title: 'Inglés para vivir en Nueva York', lang: 'en-US',
  units: CURRICULUM.map(u => ({
    ...u,
    lessons: u.lessons.map(l => ({ ...l, level: u.level, explica: l.tip, exercises: [...buildExercises(l), ...(B2_EXTRA[l.id] || []), ...(B2_LONG[l.id] || [])] })),
  })),
};

/** Texto de la explicación en español simple (lo lee la voz clonada del fundador).
 *  Ejemplo primero, regla en palabras de todos los días. Sin jerga, sea A1 o C1. */
export function explanationText(lesson) {
  return `Nivel ${lesson.level || 'A1'}. ${lesson.title}. ${lesson.explica || lesson.tip} Ahora mira el ejemplo de la lección y dilo en voz alta, sin prisa. Tú puedes.`;
}

/** Familia medida de una palabra: su raíz simple (minúsculas, sin signos y sin
 *  terminaciones -ing/-ed/-es/-s/-ies). Solo cuenta lo que el alumno VE y practica
 *  en words/phrases: nada de «raíz+familia» declarada sin aparecer en el contenido. */
export function wordFamily(token) {
  let t = String(token || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z']/g, '').replace(/'s$/, '');
  if (t.length > 4 && t.endsWith('ies')) t = t.slice(0, -3) + 'y';
  else if (t.length > 5 && t.endsWith('ing')) t = t.slice(0, -3);
  else if (t.length > 4 && t.endsWith('ed')) t = t.slice(0, -2);
  else if (t.length > 4 && t.endsWith('es')) t = t.slice(0, -2);
  else if (t.length > 3 && t.endsWith('s')) t = t.slice(0, -1);
  return t;
}

/** Vocabulario MEDIDO en el contenido real (reparación 3 de la auditoría académica
 *  2026-12-17): entradas únicas, tokens únicos, familias medidas y cuántas familias
 *  NUEVAS trae cada unidad y cada lección (primera vez que se ven en todo el curso). */
export function measuredVocabulary(course = COURSE) {
  const families = new Set(), tokens = new Set(), entries = new Set();
  const newFamiliesByUnit = {}, newFamiliesByLesson = {};
  let entryCount = 0;
  for (const u of course.units) {
    let unitNew = 0;
    for (const l of u.lessons) {
      let lessonNew = 0;
      for (const e of [...(l.words || []), ...(l.phrases || [])]) {
        entryCount += 1; entries.add(e.en.toLowerCase());
        for (const raw of e.en.toLowerCase().split(/\s+/)) {
          const tk = raw.replace(/[^a-z']/g, ''); if (tk) tokens.add(tk);
          const f = wordFamily(raw);
          if (f && !families.has(f)) { families.add(f); lessonNew += 1; unitNew += 1; }
        }
      }
      newFamiliesByLesson[l.id] = lessonNew;
    }
    newFamiliesByUnit[u.id] = unitNew;
  }
  return { entries: entries.size, entryCount, tokens: tokens.size, families: families.size, newFamiliesByUnit, newFamiliesByLesson };
}

/** Banco de horas de podcast (fuente: BANCO-HORAS-PODCAST.md, línea base verificada
 *  2026-12-17: Rose 8,4 h + Alberson 4,5 h + Familia 1,3 h + Historias 1,0 h).
 *  Escuchar sin responder cuenta mitad en la app; aquí el banco se muestra tal cual:
 *  horas únicas y exposición con 3 repasos en días distintos. */
export const PODCAST_BANK = { uniqueMinutes: 912, uniqueHours: 15.2, replays: 3, exposureMinutes: 2736, exposureHours: 45.6, source: 'BANCO-HORAS-PODCAST.md línea base 2026-12-17' };

/** Horas por nivel, medidas y honestas: lo que trae el JUEGO por nivel (lecciones x 12 min),
 *  el banco de podcast del ecosistema y la meta guiada acumulada de Cambridge por nivel. */
export function hoursStats(course = COURSE) {
  const byLevel = {};
  let gameMinutes = 0;
  for (const u of course.units) for (const l of u.lessons) {
    const lv = l.level || u.level || 'A1';
    byLevel[lv] = byLevel[lv] || { lessons: 0, gameMinutes: 0, gameHours: 0 };
    byLevel[lv].lessons += 1; byLevel[lv].gameMinutes += 12; gameMinutes += 12;
  }
  for (const lv of Object.values(byLevel)) lv.gameHours = Math.round((lv.gameMinutes / 60) * 10) / 10;
  return { byLevel, gameMinutes, gameHours: Math.round((gameMinutes / 60) * 10) / 10, bank: PODCAST_BANK, exposureMinutes: gameMinutes + PODCAST_BANK.exposureMinutes };
}

/** Densidad real del curso hoy: palabras y frases únicas, lecciones, ejercicios y minutos. */
export function densityStats(course = COURSE) {
  const words = new Set(), phrases = new Set();
  let lessons = 0, exercises = 0;
  const byLevel = {};
  for (const u of course.units) for (const l of u.lessons) {
    lessons += 1; exercises += l.exercises.length;
    byLevel[l.level] = (byLevel[l.level] || 0) + 1;
    for (const w of l.words) words.add(w.en.toLowerCase());
    for (const p of l.phrases) phrases.add(p.en.toLowerCase());
  }
  const mv = measuredVocabulary(course); const hs = hoursStats(course);
  return { words: words.size, phrases: phrases.size, lessons, exercises, byLevel, minutes: lessons * 12,
    entries: mv.entries, tokens: mv.tokens, families: mv.families,
    newFamiliesByUnit: mv.newFamiliesByUnit, newFamiliesByLesson: mv.newFamiliesByLesson,
    gameHours: hs.gameHours, byLevelHours: hs.byLevel };
}

export const ALL_LESSONS = COURSE.units.flatMap(u => u.lessons.map(l => ({ ...l, unitId: u.id, unitTitle: u.title })));
export const ALL_EXERCISES = ALL_LESSONS.flatMap(l => l.exercises.map(e => ({ ...e, lessonId: l.id })));
/** Examen de unidad: 16 preguntas mezcladas (4 por lección: leer, escuchar,
 *  ordenar y hablar). Se abre al cerrar la unidad; pasas con 8 de cada 10. */
export const UNIT_EXAMS = COURSE.units.map(u => ({
  unitId: u.id, level: u.level, pass: 13,
  exercises: u.lessons.flatMap(l => [0, 2, 5, 10].map(i => ({ ...l.exercises[i], lessonId: l.id })))
    .map((e, n) => ({ ...e, id: `${u.id}-exam-${n + 1}`, exam: true })),
}));
export const ALL_EXAM_EXERCISES = UNIT_EXAMS.flatMap(x => x.exercises);

export const EXERCISE_TYPES = TYPES;

/** Horas reales del juego en un nivel (lecciones x 12 min, en horas con 1 decimal). */
function hsGameHours(course, levelId) {
  let n = 0; for (const u of course.units) for (const l of u.lessons) if ((l.level || u.level) === levelId) n += 1;
  return Math.round(((n * 12) / 60) * 10) / 10;
}

/** Valida el curso completo. Devuelve la lista de problemas (vacía = válido). */
export function validateCourse(course = COURSE) {
  const problems = [], ids = new Set();
  for (const u of course.units) for (const l of u.lessons) {
    if (!LEVEL_IDS.includes(l.level)) problems.push(`Lección ${l.id}: sin nivel válido (${l.level})`);
    if (!l.explica || l.explica.length > 240) problems.push(`Lección ${l.id}: explicación larga o vacía`);
    for (const j of JARGON) if ((l.explica || '').toLowerCase().includes(j)) problems.push(`Lección ${l.id}: jerga en la explicación (${j})`);
    if (!l.words || l.words.length < 8) problems.push(`Lección ${l.id}: menos de 8 palabras`);
    if (!l.phrases || l.phrases.length < 3) problems.push(`Lección ${l.id}: menos de 3 frases`);
    for (const w of [...(l.words || []), ...(l.phrases || [])]) if (!w.en || !w.es || !w.fon) problems.push(`Lección ${l.id}: entrada sin en/es/fon`);
    for (const e of l.exercises) {
      if (ids.has(e.id)) problems.push(`Id repetido: ${e.id}`); ids.add(e.id);
      if (!ALL_TYPES.includes(e.type)) problems.push(`${e.id}: tipo desconocido ${e.type}`);
      if (e.options) {
        const ok = e.options.filter(o => o.correct);
        if (ok.length !== 1) problems.push(`${e.id}: ${ok.length} respuestas correctas`);
        if (e.options.length < 3) problems.push(`${e.id}: menos de 3 opciones`);
      }
      if (e.type === 'LISTEN_WRITE' || e.type === 'TRANSLATE_WRITE' || e.type === 'SPEAK' || e.type === 'OPEN_CLOZE' || e.type === 'WORD_FORM' || e.type === 'TRANSFORM') { if (!e.answer || !e.accept?.length) problems.push(`${e.id}: sin respuesta válida`); }
      if (e.type === 'READ_LONG') { const wc = (e.passage || '').split(/\s+/).filter(Boolean).length; if (wc < 180 || wc > 250) problems.push(`${e.id}: lectura de ${wc} palabras, fuera de 180-250`); if (!e.passage || !e.question) problems.push(`${e.id}: READ_LONG sin texto o pregunta`); }
      if (e.type === 'ORDER') { if ([...e.tokens].sort().join(' ') !== e.answer.replace(/[?.!,]/g, '').split(' ').sort().join(' ')) problems.push(`${e.id}: tokens no coinciden con la respuesta`); }
      if (e.type === 'MATCH') { if (!e.pairs || e.pairs.length !== 4) problems.push(`${e.id}: MATCH sin 4 pares`); }
      if (e.type === 'TRUE_FALSE' && typeof e.answer !== 'boolean') problems.push(`${e.id}: TRUE_FALSE sin respuesta booleana`);
      if (e.type === 'WRITE_LONG') { const wc = (e.answer || '').split(/\s+/).filter(Boolean).length; if (!e.writeCheck || e.writeCheck.minWords !== 140) problems.push(`${e.id}: WRITE_LONG sin writeCheck de 140`); if (wc < 140 || wc > 190) problems.push(`${e.id}: ejemplo de Writing de ${wc} palabras, fuera de 140-190`); const norm = normalizeAnswer(e.answer); for (const mst of (e.writeCheck?.must || [])) if (!norm.split(' ').includes(mst)) problems.push(`${e.id}: el ejemplo no incluye «${mst}»`); }
      if (e.type === 'SPEAK_LONG') { const wc = (e.answer || '').split(/\s+/).filter(Boolean).length; if (!e.photoA || !e.photoB) problems.push(`${e.id}: SPEAK_LONG sin las 2 fotos`); if (!e.frames || e.frames.length < 5 || (e.mustSay || []).length !== e.frames.length) problems.push(`${e.id}: SPEAK_LONG sin sus 5 marcos`); if (e.speakCheck?.seconds !== 60) problems.push(`${e.id}: SPEAK_LONG sin su minuto`); if (wc < 90 || wc > 140) problems.push(`${e.id}: guion de Speaking de ${wc} palabras, fuera de ~1 minuto (90-140)`); }
      if (e.type === 'FILL' && !e.question.includes('_____')) problems.push(`${e.id}: FILL sin hueco _____`);
    }
  }
  for (const u of course.units) {
    if (u.lessons?.[0]?.level !== 'B2') continue;
    const types = u.lessons.flatMap(l => l.exercises.map(e => e.type));
    if (!types.includes('WRITE_LONG')) problems.push(`${u.id}: unidad B2 sin Writing largo (plantilla B2, reparación 2)`);
    if (!types.includes('SPEAK_LONG')) problems.push(`${u.id}: unidad B2 sin Speaking de 1 minuto (plantilla B2, reparación 2)`);
  }
  { // Plantilla densidad B2 (reparación 3): >=20 entradas por lección y >=20 familias nuevas MEDIDAS por lección.
    const mv = measuredVocabulary(course);
    for (const u of course.units) for (const l of u.lessons) {
      if (l.level !== 'B2') continue;
      if ((l.words || []).length < 20) problems.push(`${l.id}: lección B2 con ${(l.words || []).length} entradas, plantilla pide >=20 (reparación 3)`);
      if ((mv.newFamiliesByLesson[l.id] || 0) < 20) problems.push(`${l.id}: lección B2 con ${mv.newFamiliesByLesson[l.id] || 0} familias nuevas medidas, plantilla pide >=20 (reparación 3)`);
    }
    for (const lv of LEVELS) {
      const real = hsGameHours(course, lv.id);
      if (lv.gameHours !== real || lv.hours !== real) problems.push(`LEVELS ${lv.id}: horas declaradas ${lv.hours} != horas reales del juego ${real} (reparación 3)`);
    }
  }
  return problems;
}

/** Puntuación de lo dicho (0-1): palabras de la frase que el micrófono reconoció.
 *  Generosa con el acento: basta el 60% para darlo por dicho; nunca castiga. */
export function scoreSpeech(exercise, transcript) {
  const target = normalizeAnswer(exercise?.answer || exercise?.say || '').split(' ').filter(Boolean);
  const heard = new Set(normalizeAnswer(transcript || '').split(' ').filter(Boolean));
  if (!target.length || !heard.size) return 0;
  return target.filter(w => heard.has(w)).length / target.length;
}

/** Cobertura de marcos del SPEAK_LONG (0-1): cuántos de los grupos de palabras
 *  obligadas aparecen en lo que dijiste. Hablar un minuto no es repetir una
 *  frase: es cubrir los 5 marcos comparando las dos fotos. */
export function scoreSpeakLong(exercise, transcript) {
  const groups = exercise?.mustSay || [];
  if (!groups.length) return 0;
  const heard = new Set(normalizeAnswer(transcript || '').split(' ').filter(Boolean));
  if (!heard.size) return 0;
  return groups.filter(g => g.some(w => heard.has(normalizeAnswer(w)))).length / groups.length;
}

/** Comprueba una respuesta según el tipo de ejercicio. Pura y reutilizable. */
export function checkAnswer(exercise, given) {
  switch (exercise.type) {
    case 'SELECT': case 'ASSIST': case 'LISTEN_SELECT': case 'FILL': case 'READ_LONG': {
      const opt = exercise.options?.[given];
      return !!opt?.correct;
    }
    case 'TRUE_FALSE': return given === exercise.answer;
    case 'LISTEN_WRITE': case 'TRANSLATE_WRITE': case 'OPEN_CLOZE': case 'WORD_FORM': case 'TRANSFORM': case 'WRITE_LONG': {
      if (exercise.writeCheck) {
        const text = normalizeAnswer(given), words = text.split(' ').filter(Boolean);
        const wc = exercise.writeCheck;
        return words.length >= wc.minWords && wc.must.every(m => words.includes(m)) && (!wc.time || /\d/.test(String(given || '')));
      }
      return (exercise.accept || [exercise.answer]).some(a => normalizeAnswer(a) === normalizeAnswer(given));
    }
    case 'ORDER': return normalizeAnswer((given || []).map(i => exercise.tokens[i]).join(' ')) === normalizeAnswer(exercise.answer.replace(/[?.!,]/g, ''));
    case 'MATCH': return Array.isArray(given) && given.length === exercise.pairs.length && given.every((es, i) => es === exercise.pairs[i].es);
    case 'SPEAK': return given === true || scoreSpeech(exercise, given) >= 0.6;
    case 'SPEAK_LONG': return given === true || scoreSpeakLong(exercise, given) >= 0.5;
    default: return false;
  }
}

/** Texto que se lee en voz alta al acertar (regla KELO: leer la respuesta correcta). */
export function spokenAnswer(exercise) {
  if (exercise.say) return exercise.say;
  if (exercise.options) return exercise.options.find(o => o.correct)?.text || '';
  if (exercise.answer && typeof exercise.answer === 'string') return exercise.answer;
  return '';
}


// ---------------------------------------------------------------------------
// Puerta de nivel: simulado estilo Cambridge (orden 2026-12-15 05:03/05:10).
// Tareas ORIGINALES KELO (simulado-a1.json + puerta A2 ciclo 16 + puerta B1 ciclo 29), motor reutilizable por nivel:
// partes con tiempo amable, nota por parte, aprobado 8/10 y ninguna parte
// bajo 6/10, error con explicación simple y unidad que lo repara.
// ---------------------------------------------------------------------------
export const LEVEL_GATES = [{
 "level": "A1",
 "name": "Puerta A1 · Simulado estilo Cambridge",
 "note": "Tareas originales KELO, no es certificación oficial Cambridge. Escuchar se puede oír 2 veces. Pasas con 8 de cada 10 y ninguna parte bajo 6 de cada 10. Si pasas: estás listo para presentarte, nunca es promesa de aprobar el real.",
 "parts": [
  {
   "id": "listening",
   "name": "Escuchar",
   "minutes": 10,
   "exercises": [
    {
     "id": "gate-a1-listen-1",
     "type": "LISTEN_SELECT",
     "question": "What time does the train leave?",
     "say": "The train to Queens leaves at 6:30.",
     "options": [
      {
       "text": "6:00",
       "correct": false
      },
      {
       "text": "6:30",
       "correct": true
      },
      {
       "text": "7:30",
       "correct": false
      }
     ],
     "reviewUnit": "u7",
     "why": "Escucha hasta el final: el dato bueno suele venir al final."
    },
    {
     "id": "gate-a1-listen-2",
     "type": "LISTEN_SELECT",
     "question": "Where do you pay?",
     "say": "Please pay at the front desk. Cash or card.",
     "options": [
      {
       "text": "At the door",
       "correct": false
      },
      {
       "text": "At the front desk",
       "correct": true
      },
      {
       "text": "Outside",
       "correct": false
      }
     ],
     "reviewUnit": "u2",
     "why": "Escucha hasta el final: el dato bueno suele venir al final."
    },
    {
     "id": "gate-a1-listen-3",
     "type": "LISTEN_SELECT",
     "question": "When does work start?",
     "say": "My shift starts at nine in the morning.",
     "options": [
      {
       "text": "9 a.m.",
       "correct": true
      },
      {
       "text": "9 p.m.",
       "correct": false
      },
      {
       "text": "Noon",
       "correct": false
      }
     ],
     "reviewUnit": "u7",
     "why": "Escucha hasta el final: el dato bueno suele venir al final."
    },
    {
     "id": "gate-a1-listen-4",
     "type": "LISTEN_SELECT",
     "question": "How much is the soup?",
     "say": "The soup is five dollars today.",
     "options": [
      {
       "text": "$15",
       "correct": false
      },
      {
       "text": "$50",
       "correct": false
      },
      {
       "text": "$5",
       "correct": true
      }
     ],
     "reviewUnit": "u7",
     "why": "Escucha hasta el final: el dato bueno suele venir al final."
    },
    {
     "id": "gate-a1-listen-5",
     "type": "LISTEN_SELECT",
     "question": "When is it closed?",
     "say": "Sorry, we are closed on Sunday.",
     "options": [
      {
       "text": "Saturday",
       "correct": false
      },
      {
       "text": "Sunday",
       "correct": true
      },
      {
       "text": "Monday",
       "correct": false
      }
     ],
     "reviewUnit": "u7",
     "why": "Escucha hasta el final: el dato bueno suele venir al final."
    },
    {
     "id": "gate-a1-listen-6",
     "type": "LISTEN_SELECT",
     "question": "Who does she live with?",
     "say": "I live in the Bronx with my sister.",
     "options": [
      {
       "text": "Her mother",
       "correct": false
      },
      {
       "text": "Her sister",
       "correct": true
      },
      {
       "text": "Alone",
       "correct": false
      }
     ],
     "reviewUnit": "u1",
     "why": "Escucha hasta el final: el dato bueno suele venir al final."
    },
    {
     "id": "gate-a1-listen-7",
     "type": "LISTEN_SELECT",
     "question": "What does he want?",
     "say": "Can I have water, please? No ice.",
     "options": [
      {
       "text": "Water with ice",
       "correct": false
      },
      {
       "text": "Coffee",
       "correct": false
      },
      {
       "text": "Water, no ice",
       "correct": true
      }
     ],
     "reviewUnit": "u2",
     "why": "Escucha hasta el final: el dato bueno suele venir al final."
    },
    {
     "id": "gate-a1-listen-8",
     "type": "LISTEN_SELECT",
     "question": "Where is the bus stop?",
     "say": "The bus stop is next to the bank.",
     "options": [
      {
       "text": "Next to the bank",
       "correct": true
      },
      {
       "text": "In the park",
       "correct": false
      },
      {
       "text": "Far away",
       "correct": false
      }
     ],
     "reviewUnit": "u3",
     "why": "Escucha hasta el final: el dato bueno suele venir al final."
    },
    {
     "id": "gate-a1-listen-9",
     "type": "LISTEN_SELECT",
     "question": "Which day does she work?",
     "say": "I work on Monday, Wednesday and Friday.",
     "options": [
      {
       "text": "Tuesday",
       "correct": false
      },
      {
       "text": "Thursday",
       "correct": false
      },
      {
       "text": "Friday",
       "correct": true
      }
     ],
     "reviewUnit": "u7",
     "why": "Escucha hasta el final: el dato bueno suele venir al final."
    },
    {
     "id": "gate-a1-listen-10",
     "type": "LISTEN_SELECT",
     "question": "When is the appointment?",
     "say": "Your appointment is on May 3 at 10.",
     "options": [
      {
       "text": "May 3, 10 o'clock",
       "correct": true
      },
      {
       "text": "March 3",
       "correct": false
      },
      {
       "text": "May 13",
       "correct": false
      }
     ],
     "reviewUnit": "u7",
     "why": "Escucha hasta el final: el dato bueno suele venir al final."
    }
   ]
  },
  {
   "id": "reading_writing",
   "name": "Leer y escribir",
   "minutes": 15,
   "exercises": [
    {
     "id": "gate-a1-read-1",
     "type": "SELECT",
     "question": "Sign: 'No food inside.' You can eat…",
     "options": [
      {
       "text": "inside",
       "correct": false
      },
      {
       "text": "outside",
       "correct": true
      },
      {
       "text": "at the desk",
       "correct": false
      }
     ],
     "reviewUnit": "u2",
     "why": "La respuesta buena dice lo mismo con otras palabras, no copia una palabra."
    },
    {
     "id": "gate-a1-read-2",
     "type": "SELECT",
     "question": "Message: 'Ana, call me at 5. — Luis' Who must call?",
     "options": [
      {
       "text": "Luis",
       "correct": false
      },
      {
       "text": "Ana",
       "correct": true
      },
      {
       "text": "Nobody",
       "correct": false
      }
     ],
     "reviewUnit": "u1",
     "why": "La respuesta buena dice lo mismo con otras palabras, no copia una palabra."
    },
    {
     "id": "gate-a1-read-3",
     "type": "SELECT",
     "question": "Notice: 'Open 8–6, Monday to Saturday.' Sunday it is…",
     "options": [
      {
       "text": "open",
       "correct": false
      },
      {
       "text": "closed",
       "correct": true
      },
      {
       "text": "free",
       "correct": false
      }
     ],
     "reviewUnit": "u7",
     "why": "La respuesta buena dice lo mismo con otras palabras, no copia una palabra."
    },
    {
     "id": "gate-a1-read-4",
     "type": "SELECT",
     "question": "Maria is a cook. She works in a…",
     "options": [
      {
       "text": "school",
       "correct": false
      },
      {
       "text": "kitchen",
       "correct": true
      },
      {
       "text": "bank",
       "correct": false
      }
     ],
     "reviewUnit": "u4",
     "why": "La respuesta buena dice lo mismo con otras palabras, no copia una palabra."
    },
    {
     "id": "gate-a1-read-5",
     "type": "SELECT",
     "question": "I ___ from Cuba. (complete)",
     "options": [
      {
       "text": "is",
       "correct": false
      },
      {
       "text": "am",
       "correct": true
      },
      {
       "text": "are",
       "correct": false
      }
     ],
     "reviewUnit": "u1",
     "why": "La respuesta buena dice lo mismo con otras palabras, no copia una palabra."
    },
    {
     "id": "gate-a1-read-6",
     "type": "SELECT",
     "question": "She ___ coffee every morning.",
     "options": [
      {
       "text": "drink",
       "correct": false
      },
      {
       "text": "drinks",
       "correct": true
      },
      {
       "text": "drinking",
       "correct": false
      }
     ],
     "reviewUnit": "u5",
     "why": "La respuesta buena dice lo mismo con otras palabras, no copia una palabra."
    },
    {
     "id": "gate-a1-read-7",
     "type": "SELECT",
     "question": "We have ___ children: a boy and a girl.",
     "options": [
      {
       "text": "two",
       "correct": true
      },
      {
       "text": "to",
       "correct": false
      },
      {
       "text": "too",
       "correct": false
      }
     ],
     "reviewUnit": "u6",
     "why": "La respuesta buena dice lo mismo con otras palabras, no copia una palabra."
    },
    {
     "id": "gate-a1-read-8",
     "type": "SELECT",
     "question": "The keys are ___ the table.",
     "options": [
      {
       "text": "on",
       "correct": true
      },
      {
       "text": "in the sky",
       "correct": false
      },
      {
       "text": "under water",
       "correct": false
      }
     ],
     "reviewUnit": "u3",
     "why": "La respuesta buena dice lo mismo con otras palabras, no copia una palabra."
    },
    {
     "id": "gate-a1-read-9",
     "type": "SELECT",
     "question": "Email: 'Hi boss, I am sick today. I cannot work. See you tomorrow.' Why can't he work?",
     "options": [
      {
       "text": "He is on vacation",
       "correct": false
      },
      {
       "text": "He is sick",
       "correct": true
      },
      {
       "text": "He is late",
       "correct": false
      }
     ],
     "reviewUnit": "u4",
     "why": "La respuesta buena dice lo mismo con otras palabras, no copia una palabra."
    },
    {
     "id": "gate-a1-read-10",
     "type": "SELECT",
     "question": "Price tag: shoes $40, shirt $15. Together?",
     "options": [
      {
       "text": "$55",
       "correct": true
      },
      {
       "text": "$45",
       "correct": false
      },
      {
       "text": "$65",
       "correct": false
      }
     ],
     "reviewUnit": "u7",
     "why": "La respuesta buena dice lo mismo con otras palabras, no copia una palabra."
    },
    {
     "id": "gate-a1-read-11",
     "type": "SELECT",
     "question": "Choose the correct sentence:",
     "options": [
      {
       "text": "I no like rice.",
       "correct": false
      },
      {
       "text": "I don't like rice.",
       "correct": true
      },
      {
       "text": "Me no rice.",
       "correct": false
      }
     ],
     "reviewUnit": "u5",
     "why": "La respuesta buena dice lo mismo con otras palabras, no copia una palabra."
    },
    {
     "id": "gate-a1-read-12",
     "type": "SELECT",
     "question": "Yesterday I ___ to work by bus.",
     "options": [
      {
       "text": "go",
       "correct": false
      },
      {
       "text": "went",
       "correct": true
      },
      {
       "text": "goes",
       "correct": false
      }
     ],
     "reviewUnit": "u5",
     "why": "La respuesta buena dice lo mismo con otras palabras, no copia una palabra."
    },
    {
     "id": "gate-a1-read-13",
     "type": "SELECT",
     "question": "Text: 'The library is quiet and free. You can read there.' The library costs…",
     "options": [
      {
       "text": "$5",
       "correct": false
      },
      {
       "text": "nothing",
       "correct": true
      },
      {
       "text": "$10",
       "correct": false
      }
     ],
     "reviewUnit": "u3",
     "why": "La respuesta buena dice lo mismo con otras palabras, no copia una palabra."
    },
    {
     "id": "gate-a1-read-14",
     "type": "SELECT",
     "question": "Complete: 'Can you help ___ , please?'",
     "options": [
      {
       "text": "me",
       "correct": true
      },
      {
       "text": "I",
       "correct": false
      },
      {
       "text": "my",
       "correct": false
      }
     ],
     "reviewUnit": "u2",
     "why": "La respuesta buena dice lo mismo con otras palabras, no copia una palabra."
    },
    {
     "id": "gate-a1-write-1",
     "type": "TRANSLATE_WRITE",
     "question": "Escribe un mensaje corto a tu jefe: saluda, di que llegas tarde hoy y di la hora. 25 palabras o más. Incluye la palabra late y la hora en cifras. Puedes empezar con «Hi Alex, I am sorry…».",
     "answer": "Hi Alex, I am sorry, but I will be late today because my train is delayed. I expect to arrive at 9:30 this morning. Thank you for understanding.",
     "accept": [
      "Hi Alex, I am sorry, but I will be late today because my train is delayed. I expect to arrive at 9:30 this morning. Thank you for understanding."
     ],
     "writeCheck": {
      "minWords": 25,
      "must": [
       "late"
      ],
      "time": true
     },
     "reviewUnit": "u4",
     "why": "Cubre los puntos: saluda, di que llegas tarde hoy y di la hora. 25 palabras o más."
    }
   ]
  },
  {
   "id": "speaking",
   "name": "Hablar con frases",
   "minutes": 6,
   "exercises": [
    {
     "id": "gate-a1-speak-1",
     "type": "SPEAK",
     "question": "Tell me about you. Where do you live? Marco: My name is… I live in… I work as a… Respuesta + razón + ejemplo. Si falta una palabra, descríbela y sigue: el silencio cuesta más que un error.",
     "say": "My name is Ana. I live in the Bronx. I work as a cook.",
     "answer": "My name is Ana. I live in the Bronx. I work as a cook.",
     "accept": [
      "My name is Ana. I live in the Bronx. I work as a cook."
     ],
     "reviewUnit": "u1",
     "why": "Respuesta + razón + ejemplo. Si falta una palabra, descríbela y sigue: el silencio cuesta más que un error."
    },
    {
     "id": "gate-a1-speak-2",
     "type": "SPEAK",
     "question": "What food do you like? Why? Marco: I like… because… I eat it with… Respuesta + razón + ejemplo. Si falta una palabra, descríbela y sigue: el silencio cuesta más que un error.",
     "say": "I like rice because it is good. I eat it with my family.",
     "answer": "I like rice because it is good. I eat it with my family.",
     "accept": [
      "I like rice because it is good. I eat it with my family."
     ],
     "reviewUnit": "u5",
     "why": "Respuesta + razón + ejemplo. Si falta una palabra, descríbela y sigue: el silencio cuesta más que un error."
    },
    {
     "id": "gate-a1-speak-3",
     "type": "SPEAK",
     "question": "Look: bus or train to work? Which do you like? Marco: I like the… because it is fast / cheap / easy. Respuesta + razón + ejemplo. Si falta una palabra, descríbela y sigue: el silencio cuesta más que un error.",
     "say": "I like the train because it is fast and easy.",
     "answer": "I like the train because it is fast and easy.",
     "accept": [
      "I like the train because it is fast and easy."
     ],
     "reviewUnit": "u3",
     "why": "Respuesta + razón + ejemplo. Si falta una palabra, descríbela y sigue: el silencio cuesta más que un error."
    },
    {
     "id": "gate-a1-speak-4",
     "type": "SPEAK",
     "question": "What do you do on Sunday? Marco: On Sunday I… with my family. I like it because… Respuesta + razón + ejemplo. Si falta una palabra, descríbela y sigue: el silencio cuesta más que un error.",
     "say": "On Sunday I cook with my family. I like it because we talk a lot.",
     "answer": "On Sunday I cook with my family. I like it because we talk a lot.",
     "accept": [
      "On Sunday I cook with my family. I like it because we talk a lot."
     ],
     "reviewUnit": "u6",
     "why": "Respuesta + razón + ejemplo. Si falta una palabra, descríbela y sigue: el silencio cuesta más que un error."
    }
   ]
  }
 ]
}, {
 "level": "A2",
 "name": "Puerta A2 · Simulado estilo A2 Key",
 "note": "Tareas originales KELO, no es certificación oficial Cambridge. Escuchar se puede oír 2 veces. Pasas con 8 de cada 10 y ninguna parte bajo 6 de cada 10. Si pasas: estás listo para presentarte, nunca es promesa de aprobar el real.",
 "parts": [
  {
   "id": "reading_writing",
   "name": "Leer y escribir",
   "minutes": 20,
   "exercises": [
    {
     "id": "gate-a2-read-1",
     "type": "SELECT",
     "question": "Notice at work: 'Friday shift starts at 7, not 6. Come at 6:45 with your card.' What time do you come?",
     "options": [
      {
       "text": "6:00",
       "correct": false
      },
      {
       "text": "6:45",
       "correct": true
      },
      {
       "text": "7:45",
       "correct": false
      }
     ],
     "reviewUnit": "u15",
     "why": "Lee hasta el final: el dato bueno suele venir al final, no en la primera línea."
    },
    {
     "id": "gate-a2-read-2",
     "type": "SELECT",
     "question": "Message: 'Hi Ana, the meeting is on Tuesday now, not Monday. See you at 3.' The meeting is on…",
     "options": [
      {
       "text": "Monday",
       "correct": false
      },
      {
       "text": "Tuesday",
       "correct": true
      },
      {
       "text": "Friday",
       "correct": false
      }
     ],
     "reviewUnit": "u13",
     "why": "Lee hasta el final: el dato bueno suele venir al final, no en la primera línea."
    },
    {
     "id": "gate-a2-read-3",
     "type": "SELECT",
     "question": "Sign at the clinic: 'Bring your card and come 15 minutes early.' You must bring…",
     "options": [
      {
       "text": "money only",
       "correct": false
      },
      {
       "text": "your card",
       "correct": true
      },
      {
       "text": "a friend",
       "correct": false
      }
     ],
     "reviewUnit": "u13",
     "why": "La respuesta buena dice lo mismo con otras palabras, no copia una palabra del texto."
    },
    {
     "id": "gate-a2-read-4",
     "type": "SELECT",
     "question": "Email: 'Dear Mr. Lee, I cannot work on Sunday because my daughter is sick. I can work on Saturday.' He can work on…",
     "options": [
      {
       "text": "Sunday",
       "correct": false
      },
      {
       "text": "Saturday",
       "correct": true
      },
      {
       "text": "Monday",
       "correct": false
      }
     ],
     "reviewUnit": "u15",
     "why": "Lee hasta el final: el dato bueno suele venir al final, no en la primera línea."
    },
    {
     "id": "gate-a2-read-5",
     "type": "SELECT",
     "question": "Yesterday we ___ to the park with my family.",
     "options": [
      {
       "text": "go",
       "correct": false
      },
      {
       "text": "went",
       "correct": true
      },
      {
       "text": "goes",
       "correct": false
      }
     ],
     "reviewUnit": "u11",
     "why": "Ayer ya pasó: usa la forma de ayer, como went, worked o was."
    },
    {
     "id": "gate-a2-read-6",
     "type": "SELECT",
     "question": "Tomorrow I ___ my mother at the station.",
     "options": [
      {
       "text": "meet",
       "correct": true
      },
      {
       "text": "met",
       "correct": false
      },
      {
       "text": "meets yesterday",
       "correct": false
      }
     ],
     "reviewUnit": "u11",
     "why": "Mañana todavía no pasa: habla de mañana con will o con el plan simple."
    },
    {
     "id": "gate-a2-read-7",
     "type": "SELECT",
     "question": "This jacket is $40. That jacket is $55. This jacket is…",
     "options": [
      {
       "text": "more expensive",
       "correct": false
      },
      {
       "text": "cheaper",
       "correct": true
      },
      {
       "text": "the biggest",
       "correct": false
      }
     ],
     "reviewUnit": "u12",
     "why": "Compara las dos cosas y elige con una razón clara."
    },
    {
     "id": "gate-a2-read-8",
     "type": "SELECT",
     "question": "Of the three stores, this one has the ___ price.",
     "options": [
      {
       "text": "best",
       "correct": true
      },
      {
       "text": "better",
       "correct": false
      },
      {
       "text": "good yesterday",
       "correct": false
      }
     ],
     "reviewUnit": "u12",
     "why": "Compara las dos cosas y elige con una razón clara."
    },
    {
     "id": "gate-a2-read-9",
     "type": "SELECT",
     "question": "Bank notice: 'Free account. Monthly fee: $12.' The account costs…",
     "options": [
      {
       "text": "nothing every month",
       "correct": false
      },
      {
       "text": "$12 every month",
       "correct": true
      },
      {
       "text": "$12 one time only",
       "correct": false
      }
     ],
     "reviewUnit": "u14",
     "why": "Mira el total completo: precio, cargos y letra pequeña antes de decidir."
    },
    {
     "id": "gate-a2-read-10",
     "type": "SELECT",
     "question": "Medicine label: 'Take one pill in the morning and one at night. Do not take more.' In one day you take…",
     "options": [
      {
       "text": "one pill",
       "correct": false
      },
      {
       "text": "two pills",
       "correct": true
      },
      {
       "text": "four pills",
       "correct": false
      }
     ],
     "reviewUnit": "u16",
     "why": "La dosis es la dosis: no se dobla. Lee la etiqueta y pregunta si no entiendes."
    },
    {
     "id": "gate-a2-read-11",
     "type": "SELECT",
     "question": "Apartment ad: '$900 a month. Heat included. No pets.' The heat is…",
     "options": [
      {
       "text": "extra money",
       "correct": false
      },
      {
       "text": "in the price",
       "correct": true
      },
      {
       "text": "not in the house",
       "correct": false
      }
     ],
     "reviewUnit": "u17",
     "why": "La respuesta buena dice lo mismo con otras palabras, no copia una palabra del texto."
    },
    {
     "id": "gate-a2-read-12",
     "type": "SELECT",
     "question": "School note: 'Only people on your list can pick up your child.' A new person says 'I am family.' The school must…",
     "options": [
      {
       "text": "give the child fast",
       "correct": false
      },
      {
       "text": "call your emergency contact",
       "correct": true
      },
      {
       "text": "open the door",
       "correct": false
      }
     ],
     "reviewUnit": "u18",
     "why": "Solo personas de tu lista. Si alguien nuevo viene, la escuela te llama primero."
    },
    {
     "id": "gate-a2-read-13",
     "type": "SELECT",
     "question": "Flight: '$120. Bag: $60. No changes.' With a bag, the total is…",
     "options": [
      {
       "text": "$120",
       "correct": false
      },
      {
       "text": "$180",
       "correct": true
      },
      {
       "text": "$60",
       "correct": false
      }
     ],
     "reviewUnit": "u19",
     "why": "Mira el total completo: precio, cargos y letra pequeña antes de decidir."
    },
    {
     "id": "gate-a2-read-14",
     "type": "SELECT",
     "question": "Choose the correct sentence:",
     "options": [
      {
       "text": "I worked yesterday and I was tired.",
       "correct": true
      },
      {
       "text": "I work yesterday and I am tired last night.",
       "correct": false
      },
      {
       "text": "Yesterday I working and tired.",
       "correct": false
      }
     ],
     "reviewUnit": "u20",
     "why": "Ayer ya pasó: usa la forma de ayer, como went, worked o was."
    },
    {
     "id": "gate-a2-read-15",
     "type": "SELECT",
     "question": "Text: 'The library class is free, but you must sign up first.' To join the class you must…",
     "options": [
      {
       "text": "pay first",
       "correct": false
      },
      {
       "text": "sign up first",
       "correct": true
      },
      {
       "text": "bring a bag",
       "correct": false
      }
     ],
     "reviewUnit": "u18",
     "why": "La respuesta buena dice lo mismo con otras palabras, no copia una palabra del texto."
    },
    {
     "id": "gate-a2-read-16",
     "type": "SELECT",
     "question": "My brother is taller ___ me.",
     "options": [
      {
       "text": "then",
       "correct": false
      },
      {
       "text": "than",
       "correct": true
      },
      {
       "text": "that yesterday",
       "correct": false
      }
     ],
     "reviewUnit": "u12",
     "why": "Compara las dos cosas y elige con una razón clara."
    },
    {
     "id": "gate-a2-read-17",
     "type": "SELECT",
     "question": "Notice: 'The train to Queens is slow today. Take the bus at the corner.' Today it is better to take…",
     "options": [
      {
       "text": "the train",
       "correct": false
      },
      {
       "text": "the bus",
       "correct": true
      },
      {
       "text": "a plane",
       "correct": false
      }
     ],
     "reviewUnit": "u13",
     "why": "Lee hasta el final: el dato bueno suele venir al final, no en la primera línea."
    },
    {
     "id": "gate-a2-read-18",
     "type": "SELECT",
     "question": "Boss message: 'Can you stay two more hours today? I will write the hours for you.' Your extra hours will be…",
     "options": [
      {
       "text": "only in your head",
       "correct": false
      },
      {
       "text": "written down",
       "correct": true
      },
      {
       "text": "free",
       "correct": false
      }
     ],
     "reviewUnit": "u15",
     "why": "Horas extra con papel: horas anotadas y por escrito, siempre."
    },
    {
     "id": "gate-a2-write-1",
     "type": "TRANSLATE_WRITE",
     "question": "Escribe un correo corto a la maestra de tu hijo: saluda, di que mañana tu hijo llega tarde porque tiene cita, y da las gracias. 25 palabras o más. Incluye las palabras sorry y tomorrow. Puedes empezar con «Dear teacher, I am sorry…».",
     "answer": "Dear teacher, I am sorry, but tomorrow my son will arrive late because he has a doctor appointment in the morning. He will come to school after the appointment. Thank you very much for your help.",
     "accept": [
      "Dear teacher, I am sorry, but tomorrow my son will arrive late because he has a doctor appointment in the morning. He will come to school after the appointment. Thank you very much for your help."
     ],
     "writeCheck": {
      "minWords": 25,
      "must": [
       "sorry",
       "tomorrow"
      ]
     },
     "reviewUnit": "u14",
     "why": "Cubre los tres puntos: saluda, di el problema de mañana y da las gracias. 25 palabras o más."
    },
    {
     "id": "gate-a2-write-2",
     "type": "TRANSLATE_WRITE",
     "question": "Escribe una historia corta de tu ayer en 3 escenas: qué hiciste, qué pasó después y cómo terminó. 35 palabras o más. Incluye las palabras yesterday, then y finally. Puedes empezar con «Yesterday I…».",
     "answer": "Yesterday I worked in the morning and then I cooked lunch for my family at home. Then we walked to the park and my children played with their friends for one hour. Finally, we went home, watched a movie together, and I slept early because I was very tired.",
     "accept": [
      "Yesterday I worked in the morning and then I cooked lunch for my family at home. Then we walked to the park and my children played with their friends for one hour. Finally, we went home, watched a movie together, and I slept early because I was very tired."
     ],
     "writeCheck": {
      "minWords": 35,
      "must": [
       "yesterday",
       "then",
       "finally"
      ]
     },
     "reviewUnit": "u20",
     "why": "Tres escenas en orden: primero, después y al final. 35 palabras o más."
    }
   ]
  },
  {
   "id": "listening",
   "name": "Escuchar",
   "minutes": 12,
   "exercises": [
    {
     "id": "gate-a2-listen-1",
     "type": "LISTEN_SELECT",
     "question": "What time is the appointment now?",
     "say": "Your appointment was at ten, but the doctor changed it. Please come at eleven thirty.",
     "options": [
      {
       "text": "10:00",
       "correct": false
      },
      {
       "text": "11:30",
       "correct": true
      },
      {
       "text": "12:30",
       "correct": false
      }
     ],
     "reviewUnit": "u13",
     "why": "Escucha hasta la última palabra: a veces cambian de idea al final."
    },
    {
     "id": "gate-a2-listen-2",
     "type": "LISTEN_SELECT",
     "question": "How much does he pay in total?",
     "say": "The phone is eighty dollars, plus ten dollars tax. The total is ninety dollars.",
     "options": [
      {
       "text": "$80",
       "correct": false
      },
      {
       "text": "$90",
       "correct": true
      },
      {
       "text": "$10",
       "correct": false
      }
     ],
     "reviewUnit": "u12",
     "why": "Mira el total completo: precio, cargos y letra pequeña antes de decidir."
    },
    {
     "id": "gate-a2-listen-3",
     "type": "LISTEN_SELECT",
     "question": "Where do they meet?",
     "say": "Let's meet at the park... no, wait, it is raining. Let's meet at the library at four.",
     "options": [
      {
       "text": "the park",
       "correct": false
      },
      {
       "text": "the library",
       "correct": true
      },
      {
       "text": "the station",
       "correct": false
      }
     ],
     "reviewUnit": "u11",
     "why": "Escucha hasta la última palabra: a veces cambian de idea al final."
    },
    {
     "id": "gate-a2-listen-4",
     "type": "LISTEN_SELECT",
     "question": "What must she bring?",
     "say": "For your new account, bring your ID and a letter with your address.",
     "options": [
      {
       "text": "only money",
       "correct": false
      },
      {
       "text": "ID and address letter",
       "correct": true
      },
      {
       "text": "a photo of your house",
       "correct": false
      }
     ],
     "reviewUnit": "u14",
     "why": "La respuesta buena dice lo mismo con otras palabras, no copia una palabra del texto."
    },
    {
     "id": "gate-a2-listen-5",
     "type": "LISTEN_SELECT",
     "question": "When does his shift end?",
     "say": "Today you start at six and finish at two. Tomorrow you finish at three.",
     "options": [
      {
       "text": "at 2 today",
       "correct": true
      },
      {
       "text": "at 3 today",
       "correct": false
      },
      {
       "text": "at 6 today",
       "correct": false
      }
     ],
     "reviewUnit": "u15",
     "why": "Escucha hasta la última palabra: a veces cambian de idea al final."
    },
    {
     "id": "gate-a2-listen-6",
     "type": "LISTEN_SELECT",
     "question": "How does he feel?",
     "say": "I had a headache yesterday, but today I feel much better, thank you.",
     "options": [
      {
       "text": "sick today",
       "correct": false
      },
      {
       "text": "better today",
       "correct": true
      },
      {
       "text": "tired yesterday only",
       "correct": false
      }
     ],
     "reviewUnit": "u16",
     "why": "Escucha hasta la última palabra: a veces cambian de idea al final."
    },
    {
     "id": "gate-a2-listen-7",
     "type": "LISTEN_SELECT",
     "question": "What is wrong in the kitchen?",
     "say": "The kitchen is clean, but water is coming from under the sink. We need help today.",
     "options": [
      {
       "text": "the door is open",
       "correct": false
      },
      {
       "text": "water under the sink",
       "correct": true
      },
      {
       "text": "no food in the kitchen",
       "correct": false
      }
     ],
     "reviewUnit": "u17",
     "why": "La respuesta buena dice lo mismo con otras palabras, no copia una palabra del texto."
    },
    {
     "id": "gate-a2-listen-8",
     "type": "LISTEN_SELECT",
     "question": "Who can pick up the child?",
     "say": "Only Maria and your brother can pick up your daughter. Nobody else.",
     "options": [
      {
       "text": "any family member",
       "correct": false
      },
      {
       "text": "Maria and your brother",
       "correct": true
      },
      {
       "text": "the teacher",
       "correct": false
      }
     ],
     "reviewUnit": "u18",
     "why": "La respuesta buena dice lo mismo con otras palabras, no copia una palabra del texto."
    },
    {
     "id": "gate-a2-listen-9",
     "type": "LISTEN_SELECT",
     "question": "What does the ticket include?",
     "say": "This ticket is cheap, but the bag is not included. A bag costs fifty dollars more.",
     "options": [
      {
       "text": "bag included",
       "correct": false
      },
      {
       "text": "bag costs more",
       "correct": true
      },
      {
       "text": "free hotel",
       "correct": false
      }
     ],
     "reviewUnit": "u19",
     "why": "Mira el total completo: precio, cargos y letra pequeña antes de decidir."
    },
    {
     "id": "gate-a2-listen-10",
     "type": "LISTEN_SELECT",
     "question": "What are her plans?",
     "say": "Last year I studied at night. Next year I want a better job in a hospital.",
     "options": [
      {
       "text": "study last year only",
       "correct": false
      },
      {
       "text": "a better job next year",
       "correct": true
      },
      {
       "text": "sleep at night",
       "correct": false
      }
     ],
     "reviewUnit": "u20",
     "why": "Escucha hasta la última palabra: a veces cambian de idea al final."
    },
    {
     "id": "gate-a2-listen-11",
     "type": "LISTEN_SELECT",
     "question": "Which train does he take?",
     "say": "The downtown train is very slow today, so I take the bus to work.",
     "options": [
      {
       "text": "the downtown train",
       "correct": false
      },
      {
       "text": "the bus",
       "correct": true
      },
      {
       "text": "the uptown train",
       "correct": false
      }
     ],
     "reviewUnit": "u13",
     "why": "Escucha hasta la última palabra: a veces cambian de idea al final."
    },
    {
     "id": "gate-a2-listen-12",
     "type": "LISTEN_SELECT",
     "question": "What does the boss promise?",
     "say": "Stay two more hours today and I will write your extra hours on paper for you.",
     "options": [
      {
       "text": "free hours",
       "correct": false
      },
      {
       "text": "extra hours on paper",
       "correct": true
      },
      {
       "text": "a day off today",
       "correct": false
      }
     ],
     "reviewUnit": "u15",
     "why": "Horas extra con papel: horas anotadas y por escrito, siempre."
    }
   ]
  },
  {
   "id": "speaking",
   "name": "Hablar en pareja simulada",
   "minutes": 8,
   "exercises": [
    {
     "id": "gate-a2-speak-1",
     "type": "SPEAK",
     "question": "Parte 1 · Tell me about your day yesterday. Marco: Yesterday I… Then I… Finally I… Respuesta + razón + ejemplo. Si falta una palabra, descríbela y sigue: el silencio cuesta más que un error.",
     "say": "Yesterday I worked in the morning. Then I cooked with my family. Finally I walked in the park.",
     "answer": "Yesterday I worked in the morning. Then I cooked with my family. Finally I walked in the park.",
     "accept": [
      "Yesterday I worked in the morning. Then I cooked with my family. Finally I walked in the park."
     ],
     "reviewUnit": "u20",
     "why": "Respuesta + razón + ejemplo. Si falta una palabra, descríbela y sigue: el silencio cuesta más que un error."
    },
    {
     "id": "gate-a2-speak-2",
     "type": "SPEAK",
     "question": "Parte 1 · What are your plans for next year? Marco: Next year I want to… because… For example… Respuesta + razón + ejemplo. Si falta una palabra, descríbela y sigue: el silencio cuesta más que un error.",
     "say": "Next year I want to get a better job because I want to help my family. For example, I study English every night.",
     "answer": "Next year I want to get a better job because I want to help my family. For example, I study English every night.",
     "accept": [
      "Next year I want to get a better job because I want to help my family. For example, I study English every night."
     ],
     "reviewUnit": "u20",
     "why": "Respuesta + razón + ejemplo. Si falta una palabra, descríbela y sigue: el silencio cuesta más que un error."
    },
    {
     "id": "gate-a2-speak-3",
     "type": "SPEAK",
     "question": "Parte 1 · What do you like doing with your family? Why? Marco: I like… because… We usually… Respuesta + razón + ejemplo. Si falta una palabra, descríbela y sigue: el silencio cuesta más que un error.",
     "say": "I like cooking with my family because we talk and laugh. We usually cook rice and chicken on Sunday.",
     "answer": "I like cooking with my family because we talk and laugh. We usually cook rice and chicken on Sunday.",
     "accept": [
      "I like cooking with my family because we talk and laugh. We usually cook rice and chicken on Sunday."
     ],
     "reviewUnit": "u18",
     "why": "Respuesta + razón + ejemplo. Si falta una palabra, descríbela y sigue: el silencio cuesta más que un error."
    },
    {
     "id": "gate-a2-speak-4",
     "type": "SPEAK",
     "question": "Parte 2 · Foto-gustos con Kelffren: park or beach? Which do you like more? Marco: I like the… more because… What about you? Respuesta + razón + ejemplo. Si falta una palabra, descríbela y sigue: el silencio cuesta más que un error.",
     "say": "I like the park more because it is near my house and my children can play. What about you?",
     "answer": "I like the park more because it is near my house and my children can play. What about you?",
     "accept": [
      "I like the park more because it is near my house and my children can play. What about you?"
     ],
     "reviewUnit": "u19",
     "why": "Respuesta + razón + ejemplo. Si falta una palabra, descríbela y sigue: el silencio cuesta más que un error."
    },
    {
     "id": "gate-a2-speak-5",
     "type": "SPEAK",
     "question": "Parte 2 · Kelffren dice: 'I like the beach.' Reacciona e invita a decidir: Marco: That sounds good, but… How about…? Respuesta + razón + ejemplo. Si falta una palabra, descríbela y sigue: el silencio cuesta más que un error.",
     "say": "That sounds good, but the beach is far today. How about the park this Sunday and the beach next month?",
     "answer": "That sounds good, but the beach is far today. How about the park this Sunday and the beach next month?",
     "accept": [
      "That sounds good, but the beach is far today. How about the park this Sunday and the beach next month?"
     ],
     "reviewUnit": "u19",
     "why": "Respuesta + razón + ejemplo. Si falta una palabra, descríbela y sigue: el silencio cuesta más que un error."
    },
    {
     "id": "gate-a2-speak-6",
     "type": "SPEAK",
     "question": "Parte 2 · Decidan juntos y cierra: Marco: So, we go to… on… because… See you there! Respuesta + razón + ejemplo. Si falta una palabra, descríbela y sigue: el silencio cuesta más que un error.",
     "say": "So, we go to the park on Sunday because it is near and free. See you there!",
     "answer": "So, we go to the park on Sunday because it is near and free. See you there!",
     "accept": [
      "So, we go to the park on Sunday because it is near and free. See you there!"
     ],
     "reviewUnit": "u18",
     "why": "Respuesta + razón + ejemplo. Si falta una palabra, descríbela y sigue: el silencio cuesta más que un error."
    }
   ]
  }
 ]
}, {
 "level": "B1",
 "name": "Puerta B1 · Simulado estilo B1 Preliminary",
 "note": "Tareas originales KELO, no es certificación oficial Cambridge. Leer 16 + escribir 2 textos de unas 100 palabras, escuchar 12 (se puede oír 2 veces) y hablar en 4 partes en pareja simulada con Kelffren. Pasas con 8 de cada 10 y ninguna parte bajo 6 de cada 10. Si pasas: estás listo para presentarte, nunca es promesa de aprobar el real.",
 "parts": [
  {
   "id": "reading_writing",
   "name": "Leer y escribir",
   "minutes": 30,
   "exercises": [
    {
     "id": "gate-b1-read-1",
     "type": "SELECT",
     "question": "Email from your boss: 'The meeting moved from Monday 9 to Tuesday 10. Please bring your hours list.' When is the meeting?",
     "options": [
      {
       "text": "Monday 9",
       "correct": false
      },
      {
       "text": "Tuesday 10",
       "correct": true
      },
      {
       "text": "Tuesday 9",
       "correct": false
      }
     ],
     "reviewUnit": "u28",
     "why": "Lee hasta el final: el cambio bueno viene después de la primera hora."
    },
    {
     "id": "gate-b1-read-2",
     "type": "SELECT",
     "question": "Notice: 'Free repair this week. Visit and parts are not free.' What is free?",
     "options": [
      {
       "text": "The visit",
       "correct": false
      },
      {
       "text": "The parts",
       "correct": false
      },
      {
       "text": "Only the repair work",
       "correct": true
      }
     ],
     "reviewUnit": "u22",
     "why": "Letra pequeña: gratis una cosa no es gratis todo. Mira el total."
    },
    {
     "id": "gate-b1-read-3",
     "type": "SELECT",
     "question": "Ana writes: 'I wanted the morning job, but the night job pays more, so I took the night job.' Why did Ana take the night job?",
     "options": [
      {
       "text": "It is easier",
       "correct": false
      },
      {
       "text": "It pays more",
       "correct": true
      },
      {
       "text": "It is near home",
       "correct": false
      }
     ],
     "reviewUnit": "u21",
     "why": "Busca la razón después de because o so: ahí vive la respuesta."
    },
    {
     "id": "gate-b1-read-4",
     "type": "SELECT",
     "question": "Text: 'Do not share the code we sent you. We will never ask for it by phone.' A caller asks for your code. What do you do?",
     "options": [
      {
       "text": "Give it fast",
       "correct": false
      },
      {
       "text": "Hang up and call the official number",
       "correct": true
      },
      {
       "text": "Send a photo of it",
       "correct": false
      }
     ],
     "reviewUnit": "u23",
     "why": "Nunca compartas tu código secreto. Cuelga y llama tú al número oficial."
    },
    {
     "id": "gate-b1-read-5",
     "type": "SELECT",
     "question": "Job post: 'Pay $200 first for your uniform and start tomorrow.' What is the safe answer?",
     "options": [
      {
       "text": "Pay today",
       "correct": false
      },
      {
       "text": "Never pay first for a job",
       "correct": true
      },
      {
       "text": "Pay half now",
       "correct": false
      }
     ],
     "reviewUnit": "u24",
     "why": "Un trabajo real te paga a ti. Nunca pagues primero para empezar."
    },
    {
     "id": "gate-b1-read-6",
     "type": "SELECT",
     "question": "Story: 'Luis lost his keys at the park. A woman found them near the bench and gave them to the guard.' Where were the keys found?",
     "options": [
      {
       "text": "In the car",
       "correct": false
      },
      {
       "text": "Near the bench",
       "correct": true
      },
      {
       "text": "At home",
       "correct": false
      }
     ],
     "reviewUnit": "u25",
     "why": "Sigue la historia en orden: dónde pasó cada cosa."
    },
    {
     "id": "gate-b1-read-7",
     "type": "SELECT",
     "question": "Offer: 'Zero interest today only! Final total with fees: $1,450 for a $900 phone.' What should you ask?",
     "options": [
      {
       "text": "Only the monthly price",
       "correct": false
      },
      {
       "text": "The final total, and time to think",
       "correct": true
      },
      {
       "text": "Nothing, sign today",
       "correct": false
      }
     ],
     "reviewUnit": "u26",
     "why": "Pide el total final y piénsalo sin presión. Hoy o nunca es trampa."
    },
    {
     "id": "gate-b1-read-8",
     "type": "SELECT",
     "question": "Message: 'Your bank account is locked. Touch this link now!' What is safe?",
     "options": [
      {
       "text": "Touch the link fast",
       "correct": false
      },
      {
       "text": "Open the official app yourself",
       "correct": true
      },
      {
       "text": "Reply with your password",
       "correct": false
      }
     ],
     "reviewUnit": "u27",
     "why": "No toques enlaces que te apuran. Entra tú por la app oficial."
    },
    {
     "id": "gate-b1-read-9",
     "type": "SELECT",
     "question": "Team note: 'We agreed: Maria orders food, Jose brings chairs, Ana calls guests on Friday.' Who calls the guests?",
     "options": [
      {
       "text": "Maria",
       "correct": false
      },
      {
       "text": "Jose",
       "correct": false
      },
      {
       "text": "Ana",
       "correct": true
      }
     ],
     "reviewUnit": "u28",
     "why": "Nombre, tarea y fecha por escrito: así nadie se confunde."
    },
    {
     "id": "gate-b1-read-10",
     "type": "SELECT",
     "question": "Seller: 'Last one! Pay now or lose it. Extra fee $80 at the end.' What do you do?",
     "options": [
      {
       "text": "Pay now, no questions",
       "correct": false
      },
      {
       "text": "Ask the price in writing and decide tomorrow",
       "correct": true
      },
      {
       "text": "Argue and shout",
       "correct": false
      }
     ],
     "reviewUnit": "u29",
     "why": "Precio por escrito y decide mañana. Irte calmado también negocia."
    },
    {
     "id": "gate-b1-read-11",
     "type": "SELECT",
     "question": "Post: 'This tea cures everything in one day! Doctors hate it!' What do you do first?",
     "options": [
      {
       "text": "Buy ten boxes",
       "correct": false
      },
      {
       "text": "Ask your doctor first",
       "correct": true
      },
      {
       "text": "Stop your medicine",
       "correct": false
      }
     ],
     "reviewUnit": "u30",
     "why": "Cura milagrosa en redes: pregunta a tu doctor primero."
    },
    {
     "id": "gate-b1-read-12",
     "type": "SELECT",
     "question": "Headline with an old photo: 'City flooded today!' The photo is from 2019. What do you check before sharing?",
     "options": [
      {
       "text": "Only the headline",
       "correct": false
      },
      {
       "text": "The date and the source",
       "correct": true
      },
      {
       "text": "The comments",
       "correct": false
      }
     ],
     "reviewUnit": "u31",
     "why": "Revisa fecha y fuente antes de compartir o enojarte."
    },
    {
     "id": "gate-b1-read-13",
     "type": "SELECT",
     "question": "Email: 'Thank you for the interview. Please send two references by Friday.' What must you send?",
     "options": [
      {
       "text": "Money",
       "correct": false
      },
      {
       "text": "Two references",
       "correct": true
      },
      {
       "text": "Your password",
       "correct": false
      }
     ],
     "reviewUnit": "u24",
     "why": "Lee el pedido exacto y la fecha. Eso es lo que te piden."
    },
    {
     "id": "gate-b1-read-14",
     "type": "SELECT",
     "question": "Plan: 'I save $20 every week. In ten weeks I can buy the course without a card.' How much will he save?",
     "options": [
      {
       "text": "$20",
       "correct": false
      },
      {
       "text": "$100",
       "correct": false
      },
      {
       "text": "$200",
       "correct": true
      }
     ],
     "reviewUnit": "u26",
     "why": "Cuenta con calma: veinte por diez semanas son doscientos."
    },
    {
     "id": "gate-b1-read-15",
     "type": "SELECT",
     "question": "Review: 'The food was good, but the music was so loud we could not talk.' What was the problem?",
     "options": [
      {
       "text": "The food",
       "correct": false
      },
      {
       "text": "The loud music",
       "correct": true
      },
      {
       "text": "The price",
       "correct": false
      }
     ],
     "reviewUnit": "u21",
     "why": "Opina con razón: lo bueno y lo malo, sin pelear."
    },
    {
     "id": "gate-b1-read-16",
     "type": "SELECT",
     "question": "Note: 'Your accent is your story. Speak anyway, people understand more than you think.' What is the main idea?",
     "options": [
      {
       "text": "Hide your accent",
       "correct": false
      },
      {
       "text": "Speak anyway with pride",
       "correct": true
      },
      {
       "text": "Never speak",
       "correct": false
      }
     ],
     "reviewUnit": "u32",
     "why": "Habla igual: tu acento es tu historia, no tu vergüenza."
    },
    {
     "id": "gate-b1-write-1",
     "type": "TRANSLATE_WRITE",
     "question": "Escribe un correo a tu jefe respondiendo 4 notas: 1) gracias por el turno nuevo, 2) aceptas trabajar el sábado, 3) preguntas la hora de entrada, 4) pides el horario por escrito. 80 palabras o más. Incluye las palabras thank, Saturday y schedule. Puedes empezar con «Dear boss, thank you…».",
     "answer": "Dear boss, thank you very much for the new schedule and for thinking of me for this Saturday. I accept the Saturday shift and I will be ready to work with the team. Could you please tell me what time I should arrive in the morning? I want to arrive early and prepare everything before we open. Also, could you send me the full schedule in writing, please? That way I can plan my family time and I will not make mistakes. Thank you again for your help.",
     "accept": [
      "Dear boss, thank you very much for the new schedule and for thinking of me for this Saturday. I accept the Saturday shift and I will be ready to work with the team. Could you please tell me what time I should arrive in the morning? I want to arrive early and prepare everything before we open. Also, could you send me the full schedule in writing, please? That way I can plan my family time and I will not make mistakes. Thank you again for your help."
     ],
     "writeCheck": {
      "minWords": 80,
      "must": [
       "thank",
       "saturday",
       "schedule"
      ]
     },
     "reviewUnit": "u23",
     "why": "Cubre las 4 notas en orden: gracias, aceptas el sábado, preguntas la hora y pides el horario por escrito."
    },
    {
     "id": "gate-b1-write-2",
     "type": "TRANSLATE_WRITE",
     "question": "Escribe un artículo corto o historia: un día difícil en el trabajo y cómo lo resolviste. 80 palabras o más. Incluye las palabras because, then y finally. Puedes empezar con «Last month, I had a difficult day…».",
     "answer": "Last month, I had a very difficult day at work because two people were sick and many customers arrived at the same time. At first, I felt nervous, but then I made a simple plan with my team. Maria helped the customers, Jose prepared the orders, and I answered the phone and cleaned the tables. We worked slowly and helped each other, and nobody shouted. Finally, the day ended well and my boss thanked us. I learned that a calm plan and a good team can solve almost any problem.",
     "accept": [
      "Last month, I had a very difficult day at work because two people were sick and many customers arrived at the same time. At first, I felt nervous, but then I made a simple plan with my team. Maria helped the customers, Jose prepared the orders, and I answered the phone and cleaned the tables. We worked slowly and helped each other, and nobody shouted. Finally, the day ended well and my boss thanked us. I learned that a calm plan and a good team can solve almost any problem."
     ],
     "writeCheck": {
      "minWords": 80,
      "must": [
       "because",
       "then",
       "finally"
      ]
     },
     "reviewUnit": "u25",
     "why": "Historia en orden: problema, qué hiciste después y cómo terminó. Ochenta palabras o más."
    }
   ]
  },
  {
   "id": "listening",
   "name": "Escuchar",
   "minutes": 15,
   "exercises": [
    {
     "id": "gate-b1-listen-1",
     "type": "LISTEN_SELECT",
     "question": "What time does the class start now?",
     "say": "The class was at six, but the teacher changed it. Now we start at seven thirty.",
     "options": [
      {
       "text": "6:00",
       "correct": false
      },
      {
       "text": "7:30",
       "correct": true
      },
      {
       "text": "8:30",
       "correct": false
      }
     ],
     "reviewUnit": "u28",
     "why": "Escucha hasta el final: cambian de idea y la última hora manda."
    },
    {
     "id": "gate-b1-listen-2",
     "type": "LISTEN_SELECT",
     "question": "How much is the final total?",
     "say": "The phone is nine hundred dollars, and with fees the final total is one thousand four hundred fifty.",
     "options": [
      {
       "text": "$900",
       "correct": false
      },
      {
       "text": "$1,450",
       "correct": true
      },
      {
       "text": "$80",
       "correct": false
      }
     ],
     "reviewUnit": "u26",
     "why": "El total final con cargos es el precio de verdad."
    },
    {
     "id": "gate-b1-listen-3",
     "type": "LISTEN_SELECT",
     "question": "What does the woman decide?",
     "say": "I wanted the beach, but it is far and expensive today. Let's go to the park with the children.",
     "options": [
      {
       "text": "The beach",
       "correct": false
      },
      {
       "text": "The park",
       "correct": true
      },
      {
       "text": "Stay home",
       "correct": false
      }
     ],
     "reviewUnit": "u21",
     "why": "Cambian de idea al final: escucha la última decisión."
    },
    {
     "id": "gate-b1-listen-4",
     "type": "LISTEN_SELECT",
     "question": "Why is the man late?",
     "say": "Sorry, the train stopped for twenty minutes because of the rain, so I arrived late.",
     "options": [
      {
       "text": "He slept late",
       "correct": false
      },
      {
       "text": "The train stopped",
       "correct": true
      },
      {
       "text": "Traffic",
       "correct": false
      }
     ],
     "reviewUnit": "u22",
     "why": "Busca la razón: because te dice el porqué."
    },
    {
     "id": "gate-b1-listen-5",
     "type": "LISTEN_SELECT",
     "question": "What must you never share?",
     "say": "This is your bank. Never share the secret code we send to your phone, not even with us.",
     "options": [
      {
       "text": "Your name",
       "correct": false
      },
      {
       "text": "Your secret code",
       "correct": true
      },
      {
       "text": "Your address",
       "correct": false
      }
     ],
     "reviewUnit": "u23",
     "why": "Tu código secreto no se comparte con nadie."
    },
    {
     "id": "gate-b1-listen-6",
     "type": "LISTEN_SELECT",
     "question": "When is the interview?",
     "say": "Your interview is not on Monday. Please come on Wednesday at ten in the morning.",
     "options": [
      {
       "text": "Monday 10",
       "correct": false
      },
      {
       "text": "Wednesday 10",
       "correct": true
      },
      {
       "text": "Wednesday 9",
       "correct": false
      }
     ],
     "reviewUnit": "u24",
     "why": "La primera fecha es la trampa; la segunda es la buena."
    },
    {
     "id": "gate-b1-listen-7",
     "type": "LISTEN_SELECT",
     "question": "How did the story end?",
     "say": "He lost his wallet on the bus, but the driver found it and called him that night.",
     "options": [
      {
       "text": "He never found it",
       "correct": false
      },
      {
       "text": "The driver found it",
       "correct": true
      },
      {
       "text": "He bought a new one",
       "correct": false
      }
     ],
     "reviewUnit": "u25",
     "why": "El final de la historia guarda la respuesta."
    },
    {
     "id": "gate-b1-listen-8",
     "type": "LISTEN_SELECT",
     "question": "What does the message ask you to do?",
     "say": "Your account is locked. Touch the link now and write your password.",
     "options": [
      {
       "text": "Touch the link",
       "correct": false
      },
      {
       "text": "Write your password",
       "correct": false
      },
      {
       "text": "It is a trap: do not touch it",
       "correct": true
      }
     ],
     "reviewUnit": "u27",
     "why": "Mensaje que te apura a tocar un enlace: trampa. Entra por la app oficial."
    },
    {
     "id": "gate-b1-listen-9",
     "type": "LISTEN_SELECT",
     "question": "Who brings the chairs?",
     "say": "Maria orders the food, Jose brings the chairs, and Ana calls the guests.",
     "options": [
      {
       "text": "Maria",
       "correct": false
      },
      {
       "text": "Jose",
       "correct": true
      },
      {
       "text": "Ana",
       "correct": false
      }
     ],
     "reviewUnit": "u28",
     "why": "Nombre con tarea: escucha quién hace qué."
    },
    {
     "id": "gate-b1-listen-10",
     "type": "LISTEN_SELECT",
     "question": "What does the buyer ask for?",
     "say": "That price sounds good, but please put the final price in writing. I will decide tomorrow.",
     "options": [
      {
       "text": "A discount today",
       "correct": false
      },
      {
       "text": "The price in writing",
       "correct": true
      },
      {
       "text": "Free delivery",
       "correct": false
      }
     ],
     "reviewUnit": "u29",
     "why": "Precio por escrito y decide mañana, sin pelear."
    },
    {
     "id": "gate-b1-listen-11",
     "type": "LISTEN_SELECT",
     "question": "What does the doctor say?",
     "say": "This tea is not medicine. Please ask me before you stop your real medicine.",
     "options": [
      {
       "text": "Stop your medicine",
       "correct": false
      },
      {
       "text": "Drink more tea",
       "correct": false
      },
      {
       "text": "Ask before stopping medicine",
       "correct": true
      }
     ],
     "reviewUnit": "u30",
     "why": "Nunca pares tu medicina por un video. Pregunta a tu doctor."
    },
    {
     "id": "gate-b1-listen-12",
     "type": "LISTEN_SELECT",
     "question": "Is the photo from today?",
     "say": "The headline says today, but the photo is old, from two thousand nineteen.",
     "options": [
      {
       "text": "Yes, today",
       "correct": false
      },
      {
       "text": "No, it is from 2019",
       "correct": true
      },
      {
       "text": "Nobody knows",
       "correct": false
      }
     ],
     "reviewUnit": "u31",
     "why": "Foto vieja con titular de hoy: revisa fecha y fuente."
    }
   ]
  },
  {
   "id": "speaking",
   "name": "Hablar en pareja simulada",
   "minutes": 12,
   "exercises": [
    {
     "id": "gate-b1-speak-1",
     "type": "SPEAK",
     "question": "Parte 1 · Entrevista: Tell me about yourself and your work. What are you good at? Marco: respuesta + razón + ejemplo. Si falta una palabra, descríbela y sigue: el silencio cuesta más que un error.",
     "say": "I am from my country and I live in New York. I work hard and I am good with people because I listen and I help. For example, at my job customers ask for me by name.",
     "answer": "I am from my country and I live in New York. I work hard and I am good with people because I listen and I help. For example, at my job customers ask for me by name.",
     "accept": [
      "I am from my country and I live in New York. I work hard and I am good with people because I listen and I help. For example, at my job customers ask for me by name."
     ],
     "reviewUnit": "u32",
     "why": "Respuesta + razón + ejemplo. Si falta una palabra, descríbela y sigue: el silencio cuesta más que un error."
    },
    {
     "id": "gate-b1-speak-2",
     "type": "SPEAK",
     "question": "Parte 2 · Describe la foto de tu trabajo por un minuto: In the photo, a man is working with his team. What do you see? How do you feel at work? Marco: respuesta + razón + ejemplo. Si falta una palabra, descríbela y sigue: el silencio cuesta más que un error.",
     "say": "In the photo, I see a man working with his team in a busy kitchen. They look tired but happy because they help each other. At my work I feel the same: busy, but proud.",
     "answer": "In the photo, I see a man working with his team in a busy kitchen. They look tired but happy because they help each other. At my work I feel the same: busy, but proud.",
     "accept": [
      "In the photo, I see a man working with his team in a busy kitchen. They look tired but happy because they help each other. At my work I feel the same: busy, but proud."
     ],
     "reviewUnit": "u28",
     "why": "Respuesta + razón + ejemplo. Si falta una palabra, descríbela y sigue: el silencio cuesta más que un error."
    },
    {
     "id": "gate-b1-speak-3",
     "type": "SPEAK",
     "question": "Parte 3 · Decidan en pareja con Kelffren: a class on Saturday or Sunday? Talk about price and time, and decide together. Marco: respuesta + razón + ejemplo. Si falta una palabra, descríbela y sigue: el silencio cuesta más que un error.",
     "say": "Saturday is cheaper, but I work on Saturday morning. Sunday is better for my family because we are free. How about Sunday at ten? We can decide together.",
     "answer": "Saturday is cheaper, but I work on Saturday morning. Sunday is better for my family because we are free. How about Sunday at ten? We can decide together.",
     "accept": [
      "Saturday is cheaper, but I work on Saturday morning. Sunday is better for my family because we are free. How about Sunday at ten? We can decide together."
     ],
     "reviewUnit": "u29",
     "why": "Respuesta + razón + ejemplo. Si falta una palabra, descríbela y sigue: el silencio cuesta más que un error."
    },
    {
     "id": "gate-b1-speak-4",
     "type": "SPEAK",
     "question": "Parte 4 · Conversación: Do you think learning English as an adult is hard? Why? Give an example from your life. Marco: respuesta + razón + ejemplo. Si falta una palabra, descríbela y sigue: el silencio cuesta más que un error.",
     "say": "I think it is hard at first, but it is possible because we practice every day. For example, now I can talk with my boss and help my children at school.",
     "answer": "I think it is hard at first, but it is possible because we practice every day. For example, now I can talk with my boss and help my children at school.",
     "accept": [
      "I think it is hard at first, but it is possible because we practice every day. For example, now I can talk with my boss and help my children at school."
     ],
     "reviewUnit": "u32",
     "why": "Respuesta + razón + ejemplo. Si falta una palabra, descríbela y sigue: el silencio cuesta más que un error."
    }
   ]
  }
 ]
}];
export const ALL_GATE_EXERCISES = LEVEL_GATES.flatMap(g => g.parts.flatMap(p => p.exercises.map(e => ({ ...e, level: g.level, part: p.id, partName: p.name, gate: true }))));
/** Nota de la puerta: results = {exerciseId: true/false} de primer intento. */
export function gateScore(gate, results) {
  const parts = gate.parts.map(p => {
    const ok = p.exercises.filter(e => results[e.id]).length;
    return { id: p.id, name: p.name, ok, total: p.exercises.length, pct: Math.round(100 * ok / p.exercises.length) };
  });
  const ok = parts.reduce((a, p) => a + p.ok, 0), total = parts.reduce((a, p) => a + p.total, 0);
  const pct = Math.round(100 * ok / total);
  return { parts, ok, total, pct, pass: pct >= 80 && parts.every(p => p.pct >= 60) };
}
/** Auditoría de cobertura (preparación invisible): cada tipo de tarea del
 *  examen ya se practicó jugando, >=6 veces en >=3 unidades, antes del simulado. */
export function examCoverage(level = 'A1') {
  const map = { escuchar: ['LISTEN_SELECT', 'LISTEN_WRITE'], leer: ['SELECT', 'ASSIST', 'FILL', 'TRUE_FALSE', 'MATCH'], escribir: ['TRANSLATE_WRITE', 'LISTEN_WRITE'], hablar: ['SPEAK'], ordenar: ['ORDER'] };
  const out = {};
  for (const [task, types] of Object.entries(map)) {
    const units = new Set(); let count = 0;
    for (const u of COURSE.units.filter(u => u.level === level)) for (const l of u.lessons) for (const e of l.exercises)
      if (types.includes(e.type)) { count += 1; units.add(u.id); }
    out[task] = { count, units: units.size, ok: count >= 6 && units.size >= 3 };
  }
  return out;
}

/** 89 rondas de memoria: una palabra real del curso, tres señuelos, siempre las mismas. */
export const MEMORY_COUNT = 89;
export const MEMORY_ROUNDS = (() => {
  const bank = [];
  const seen = new Set();
  for (const lesson of ALL_LESSONS) {
    for (const word of lesson.words) {
      const key = word.en.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      bank.push({ ...word, lessonId: lesson.id });
    }
  }
  const rounds = [];
  for (let i = 0; i < MEMORY_COUNT; i++) {
    const word = bank[i % bank.length];
    const decoys = [];
    let step = 1;
    while (decoys.length < 3) {
      const other = bank[(i + step * 5) % bank.length];
      if (other.es !== word.es && !decoys.some(item => item.es === other.es)) decoys.push(other);
      step += 1;
    }
    const options = shuffled([
      { text: word.es, correct: true },
      ...decoys.map(item => ({ text: item.es, correct: false })),
    ], `memoria-${i + 1}-${word.en}`);
    rounds.push({
      id: `mem-${String(i + 1).padStart(3, '0')}`,
      type: 'SELECT',
      lessonId: word.lessonId,
      question: `Memoria ${i + 1} de ${MEMORY_COUNT}. ¿Qué significa «${word.en}»?`,
      say: word.en,
      fon: word.fon,
      options,
    });
  }
  return rounds;
})();
