/**
 * KELO Instagram — biblioteca de mensajes (editable por el fundador).
 *
 * REGLA DE TONO (orden del fundador, 2026-12-11): nada de lenguaje
 * profesional. Español hablado simple, como un mensaje de WhatsApp
 * entre amigos. Ejemplo patrón suyo:
 *   «Brenda ya te lo mandé oye de donde eres tú?»
 * - Sin mayúscula inicial obligatoria, sin signos de apertura ¡ ¿ en
 *   la mayoría, puntuación mínima, frases pegadas como se habla.
 * - Palabras simples de todos los días: «ya te lo mandé», «oye»,
 *   «mira», «dime algo», «y tú», «de verdad», «poquito a poco»,
 *   «ahí vamos», «jaja». Nada de academia ni de marketing.
 * - Emoji casi nunca en públicas, en DM solo de vez en cuando.
 * - Una sola pregunta por mensaje, como la haría un amigo.
 * - REGLA DE PREGUNTAS (orden del fundador, 2026-12-11): preguntas
 *   imposibles de NO responder. Obvias, generales, binarias o de
 *   respuesta de 1-3 palabras, que todo el mundo puede contestar.
 *   Lo que se busca es un comentario obligatorio de vuelta. La de
 *   nivel (empezando o ya tienes experiencia) es la que más sale,
 *   porque hay un libro para los que están más avanzados.
 *
 * Guía rápida (60 segundos):
 * - Este archivo es SOLO texto y reglas de conversación. Para cambiar
 *   el tono, edita las listas; la lógica de envío vive en gate.mjs.
 * - Respuesta pública (orden del fundador, 2026-12-17; tono corregido
 *   2026-12-22: cálida pero profesional, sin «con cariño»): literal,
 *   siempre dice que se lo dejé en los mensajes privados de
 *   Instagram, en el DM, donde se envían los mensajes directos, y
 *   explica cómo encontrarlo (inicio → icono de mensajes/avioncito
 *   arriba a la derecha → buscar @keloacademy → Solicitudes si no
 *   aparece). Se confirma solo si el DM salió, y va una pregunta
 *   fácil. El rotador no repite molde en la misma publicación ni la
 *   misma pregunta a la misma persona.
 * - DM de bienvenida (gate): botones «Ver perfil» / «Ya te sigo 👍»
 *   que añade gate.mjs. NUNCA lleva el link: el link solo sale en el
 *   DM de desbloqueo, tras confirmar que la persona sigue la cuenta.
 * - Desbloqueo: se entrega el libro y se pregunta algo. El libro no
 *   depende de que responda.
 * - Continuidad: si responde (país, motivo, oficio, dificultad,
 *   nivel), `continuidad()` le contesta simple, deja una frase útil
 *   y hace la siguiente pregunta. Máximo 4 turnos; si no responde,
 *   no se insiste.
 * - Sin IA de pago: plantillas combinables + rotación determinista
 *   (memoria del proceso; un reinicio la olvida, límite honesto).
 * - No se inventa nombre, país ni género.
 * - Modo prueba sin enviar nada: node scripts/simular-instagram.mjs
 * - Pruebas: node --test tests/instagram-100-gate.test.mjs
 */

/** Frases robóticas prohibidas en todo mensaje saliente. */
export const FRASES_PROHIBIDAS = [
  'gracias por comentar',
  'revisa tu bandeja',
  'todo listo para desbloquearlo',
  'te hemos enviado información',
  'te hemos enviado informacion',
  'gracias por tu interés',
  'gracias por tu interes',
  'paso siguiente',
];

/** Frases de folleto prohibidas: suenan a marketing, no a una persona. */
export const FRASES_FOLLETO = [
  'cambia el juego',
  'familia kelo',
  'sin miedo a equivocarse',
  'sin miedo',
  'bienvenido a esta casa',
  'tu futuro en inglés empieza',
  'celebrar cada avance',
  'comunidad crece',
  'aprender en comunidad',
  'espacio para practicar',
  'tu esfuerzo vale',
  'constancia va a dar frutos',
  'misión juntos',
  'nadie aprende solo',
  'nadie te juzga',
  'lugar correcto',
  'abrazo incluido',
  'regalo ya está envuelto',
  'estás en el lugar',
];

/**
 * Lenguaje profesional prohibido (orden del fundador, 2026-12-11):
 * suena escrito, de academia o de marketing. Aquí se habla simple.
 */
export const FRASES_PROFESIONALES = [
  'regalito',
  'te aparté',
  'te lo aparté',
  'apartado para ti',
  'cuéntame',
  'me alegra',
  'qué bueno verte',
  'que bueno verte',
  'ahí va tu libro',
  'te animas a',
  'en voz alta',
  'meta tuya',
  'nos enfocamos',
  'te va a servir muchísimo',
  'te va a servir muchisimo',
  'qué alegría',
  'que alegría',
  'qué bonito',
  'me encanta',
  'disfrútalo',
  'espero que te sirva',
  'bienvenido',
  'bienvenida',
  'comunidad',
  'de una vez te lo',
  'como prometí',
  'libro en camino',
  'tu libro te espera',
  'ya es tuyo el libro',
  'quiero que tengas',
  'te quiero regalar',
  'sin vueltas',
  'a un toque',
  'echar pa’lante',
  'echando pa’lante',
];

/** Normaliza para comparar: minúsculas y sin acentos. */
export function normalizar(texto) {
  return String(texto || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '');
}

/** ¿El texto contiene alguna frase robótica prohibida? */
export function contieneFraseProhibida(texto) {
  const limpio = normalizar(texto);
  return FRASES_PROHIBIDAS.some((frase) => limpio.includes(normalizar(frase)));
}

/** ¿El texto suena a folleto de marketing? */
export function contieneFraseFolleto(texto) {
  const limpio = normalizar(texto);
  return FRASES_FOLLETO.some((frase) => limpio.includes(normalizar(frase)));
}

/** ¿El texto suena profesional/escrito en vez de hablado simple? */
export function contieneFraseProfesional(texto) {
  const limpio = normalizar(texto);
  return FRASES_PROFESIONALES.some((frase) => limpio.includes(normalizar(frase)));
}

/**
 * Preguntas débiles prohibidas (orden del fundador, 2026-12-11):
 * nicho, emocionales o abstractas; nadie las responde. Solo entran
 * preguntas obvias que todo el mundo puede contestar en 1-3 palabras.
 */
export const PREGUNTAS_DEBILES = [
  'del trabajo o de la casa',
  'viendo del trabajo',
  'extrañas de tu tierra',
  'extranas de tu tierra',
  'hablemos por aqui pero en ingles',
  'amanecieras hablando ingles',
  'que cambiaria en tu vida',
  'que pelicula verias',
  'sin subtitulos',
  'primera palabra que aprendiste',
  'comida de tu tierra',
  'que musica escuchas',
  'sueño esperando',
  'sueno esperando',
  'aprendemos juntos o que',
  'escoger el tema',
  'en que ciudad estas',
  'quien te metio',
  'quieres estudiar algo',
  'sorprender hablando ingles',
  'como te vas a sentir',
];

/** ¿La pregunta es débil/nicho y nadie la va a responder? */
export function esPreguntaDebil(texto) {
  const limpio = normalizar(texto);
  return PREGUNTAS_DEBILES.some((frase) => limpio.includes(normalizar(frase)));
}

/**
 * Primer nombre presentable desde el nombre visible; '' si no hay uno
 * claro. No se inventa: un username tipo «fan.01» no es un nombre.
 */
export function nombreVisible(nombre = '') {
  const primero = String(nombre || '').trim().split(/\s+/)[0] || '';
  const limpio = primero.replace(/[^\p{L}'-]/gu, '');
  if (limpio.length < 2) return '';
  return limpio.charAt(0).toUpperCase() + limpio.slice(1).toLowerCase();
}

/** Hash determinista (FNV-1a): mismo seed, misma elección; sin azar. */
export function indiceDeterminista(seed, total) {
  const texto = String(seed || 'kelo');
  let hash = 0x811c9dc5;
  for (let i = 0; i < texto.length; i++) {
    hash ^= texto.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return total > 0 ? hash % total : 0;
}

/**
 * Preguntas imposibles de NO responder (orden del fundador,
 * 2026-12-11): obvias, generales, binarias o de 1-3 palabras.
 * Todo el mundo tiene respuesta y se busca el comentario de vuelta.
 * La categoría nivel pesa más en la rotación (PESO_POR_CATEGORIA)
 * porque hay un libro para los que están más avanzados.
 */
export const PREGUNTAS_POR_CATEGORIA = {
  nivel: [
    'oye tu estas empezando a hablar ingles o ya tienes experiencia?',
    'tu estas de cero o ya sabes algo de ingles?',
    'estas empezando o ya hablas un poquito?',
    'tu nivel es de cero o ya te defiendes?',
    'oye estas empezando o ya tienes experiencia con el ingles?',
    'de cero o ya sabes algo dime?',
    'tu ya hablas algo o estas empezando ahora?',
    'estas en cero o ya sabes un chin?',
    'oye de cero o ya hablas algo dime?',
    'tu sabes algo de ingles o nada todavia?',
  ],
  pais: [
    'oye de donde eres tú?',
    'de que pais eres tú?',
    'dime algo de donde eres?',
    'y tu de donde eres?',
    'oye tu eres de donde?',
    'de donde eres dime?',
    'oye y tu pais cual es?',
  ],
  donde_vives: [
    'tu vives en estados unidos o en tu pais?',
    'estas aqui en estados unidos o en tu pais?',
    'vives aqui o todavia en tu pais?',
    'oye tu estas aqui o en tu pais?',
    'ya vives aqui o sigues en tu pais?',
    'estas en estados unidos si o no?',
  ],
  motivo: [
    'lo quieres para el trabajo o para viajar?',
    'el ingles es por trabajo o por gusto?',
    'oye es para el trabajo o para tu familia?',
    'lo necesitas para trabajar o para viajar?',
    'es por el trabajo o porque quieres aprender?',
    'para el trabajo o para viajar dime?',
    'oye lo necesitas en el trabajo si o no?',
  ],
  entender_hablar: [
    'tu entiendes pero no hablas o ni entiendes todavia?',
    'que te cuesta mas entender o hablar?',
    'entiendes algo o todavia nada?',
    'oye entiendes cuando te hablan si o no?',
    'te cuesta mas hablar o entender dime?',
    'cuando te hablan en ingles entiendes algo?',
  ],
  verguenza: [
    'te da verguenza hablar ingles si o no?',
    'oye te da pena hablar o no te da pena?',
    'te da miedo equivocarte hablando?',
    'hablas sin pena o te da verguenza?',
    'te trabas por pena o por no saber?',
  ],
  tiempo: [
    'cuanto tiempo llevas intentando aprender?',
    'llevas mucho tratando o empezaste ahora?',
    'oye llevas años en esto o empezaste hace poco?',
    'cuanto llevas con el ingles dime?',
    'empezaste ahora o llevas tiempo?',
  ],
  con_quien: [
    'en tu trabajo hablas con gringos o no?',
    'oye trabajas con gente que habla ingles?',
    'en tu casa alguien habla ingles si o no?',
    'tu hablas ingles con alguien o con nadie?',
    'prefieres aprender hablando o escribiendo?',
    'aprendes mejor escuchando o hablando dime?',
  ],
};

/** Peso en la rotación: nivel sale mucho más, segmenta el libro. */
export const PESO_POR_CATEGORIA = { nivel: 5 };

/** Lista plana de preguntas con categoría y peso (52). */
export const PREGUNTAS = Object.entries(PREGUNTAS_POR_CATEGORIA)
  .flatMap(([categoria, textos]) => textos.map((texto) => ({
    categoria, texto, peso: PESO_POR_CATEGORIA[categoria] || 1,
  })));

/** Índices repetidos según peso, para elegir con la nivel primero. */
export const PREGUNTAS_PONDERADAS = PREGUNTAS
  .flatMap((pregunta, indice) => Array(pregunta.peso).fill(indice));

/**
 * Dónde quedó el libro, literal (orden del fundador, 2026-12-17):
 * toda respuesta pública lo dice así, sin rodeos, para que nadie se
 * pierda buscando dónde está.
 */
export const DONDE_ESTA_EL_LIBRO =
  'te dejé tu libro en los mensajes privados de Instagram, en el DM, donde se envían los mensajes directos';

/** Preguntas de cierre de la respuesta pública: rotación de 3 en orden
 * (orden del fundador, 2026-12-22). Una por respuesta, alternando:
 * 1 → 2 → 3 → 1… Sin «con cariño» en ningún texto de la secuencia. */
export const PREGUNTAS_CIERRE = [
  '¿De dónde nos estás viendo?',
  '¿De qué país eres?',
  '¿Cuánto tiempo llevas aprendiendo inglés?',
];

/** Categoría de cada pregunta de cierre (compatibilidad del rotador). */
export const CATEGORIAS_CIERRE = ['pais', 'pais', 'tiempo'];

/**
 * Cómo encontrar el DM, explicado simple paso a paso. Si la persona
 * no seguía la cuenta, el mensaje puede caer en Solicitudes.
 */
export const COMO_ENCONTRAR_EL_DM = [
  'para encontrarlo ve a tu inicio, toca arriba a la derecha el avioncito de mensajes y busca @keloacademy, y si no aparece entra a Solicitudes',
  'para encontrarlo entra a tu inicio, toca el avioncito de mensajes arriba a la derecha y busca @keloacademy, y si no sale mira en Solicitudes',
  'lo encuentras en tu inicio, toca arriba a la derecha el avioncito de mensajes, busca @keloacademy y si no aparece revisa Solicitudes',
  'para verlo ve a tu inicio, toca el avioncito de mensajes arriba a la derecha y abre mi chat @keloacademy, y si no lo ves entra a Solicitudes',
  'búscalo en tu inicio, toca arriba a la derecha el avioncito de los mensajes directos y busca @keloacademy, y si no sale está en Solicitudes',
  'para encontrarlo toca el avioncito de mensajes arriba a la derecha en tu inicio y busca @keloacademy, y si no aparece entra a Solicitudes',
];

/** Aperturas amables, habladas como un amigo que quiere ayudar
 * (cálidas pero profesionales: sin «con cariño», orden 2026-12-22). */
export const APERTURAS_AMABLES = [
  '{nombre}',
  'oye {nombre}',
  'mira {nombre}',
  'listo {nombre}',
  'claro {nombre}',
  'con gusto {nombre}',
  'de verdad {nombre}',
  'para ti {nombre}',
  'vamos {nombre}',
  'eso {nombre}',
  'ahí va {nombre}',
  'quiero ayudarte {nombre}',
];

/**
 * Moldes de respuesta pública (72 = 12 aperturas amables × 6 formas
 * de explicar cómo encontrar el DM). TODOS dicen literal dónde quedó:
 * mensajes privados de Instagram, en el DM, donde se envían los
 * mensajes directos, y cómo encontrarlo. {nombre} = «Brenda » o nada;
 * {pregunta} la pone el rotador. La confirmación va solo si el DM
 * salió (lo garantiza gate.mjs: la pública sale después del DM).
 */
export const PLANTILLAS_PUBLICAS = APERTURAS_AMABLES.flatMap((apertura) =>
  COMO_ENCONTRAR_EL_DM.map((como) =>
    `${apertura} ya ${DONDE_ESTA_EL_LIBRO}, ${como}. {pregunta}`));

/** Fragmentos cortos de apertura (compatibilidad / edición rápida). */
export const APERTURAS_PUBLICAS = [
  'oye {nombre}',
  'mira {nombre}',
  'listo {nombre}',
  'eso {nombre}',
  '{nombre}oye',
  'dime algo {nombre}',
];

/** Confirmaciones cortas del libro (solo si el DM salió). */
export const CONFIRMACIONES_REGALO = [
  'ya te dejé tu libro en los mensajes privados de Instagram, en el DM, donde se envían los mensajes directos',
];

/**
 * Catálogo revisable de respuestas públicas (144): molde + pregunta.
 * En vivo el rotador elige molde y pregunta sin repetir en el post.
 */
export const RESPUESTAS_PUBLICAS = Array.from({ length: 144 }, (_, i) => {
  const molde = PLANTILLAS_PUBLICAS[i % PLANTILLAS_PUBLICAS.length];
  const pregunta = PREGUNTAS_CIERRE[i % PREGUNTAS_CIERRE.length];
  return molde.replace('{pregunta}', pregunta);
});

/**
 * DM de bienvenida (gate), 50 textos hablados y simples. {conexion}
 * es una línea corta desde una señal clara (oficio/país/tema/tono) o
 * genérica; a veces no va, como escribe la gente. Sin link nunca: el
 * link sale solo en el desbloqueo, tras confirmar que sigue. Todos
 * cierran cálidos pero profesionales y claros (órdenes 2026-12-17 y
 * 2026-12-22: sin «con cariño»): el libro se deja
 * aquí mismo, en este DM, donde se envían los mensajes directos.
 */
export const MENSAJES_BIENVENIDA_DM = [
  'oye {nombre}ya casi sigue la cuenta y toca ya te sigo y te mando el libro',
  '{conexion} oye {nombre}sigue la cuenta toca ya te sigo y te paso el libro',
  'mira {nombre}te voy a mandar mi libro solo sigue la cuenta y toca ya te sigo',
  '{nombre}ya casi sigue la cuenta y toca el boton ya te sigo y te lo paso',
  'oye {nombre}sigue la cuenta y toca ya te sigo y te mando el libro de una',
  '{conexion} mira {nombre}solo falta que sigas la cuenta y toques ya te sigo',
  '{nombre}te tengo el libro listo sigue la cuenta toca ya te sigo y te lo mando',
  'oye {nombre}esto es rapido sigue la cuenta toca ya te sigo y listo tu libro',
  '{conexion} {nombre}sigue la cuenta y toca ya te sigo y te paso el libro hoy',
  'mira {nombre}ya casi sigue la cuenta y toca ya te sigo y te mando eso',
  '{nombre}oye sigue la cuenta toca ya te sigo y te paso el libro',
  '{conexion} oye {nombre}solo sigue la cuenta y toca ya te sigo y te lo mando',
  'oye {nombre}tu libro esta listo sigue la cuenta y toca ya te sigo',
  '{nombre}mira sigue la cuenta toca el boton ya te sigo y te mando el libro',
  '{conexion} ya casi {nombre}sigue la cuenta toca ya te sigo y listo',
  'oye {nombre}te quiero pasar el libro sigue la cuenta y toca ya te sigo',
  '{nombre}ya casi ya casi sigue la cuenta toca ya te sigo y te lo paso',
  '{conexion} mira {nombre}sigue la cuenta toca ya te sigo y te mando tu libro',
  'mira {nombre}solo sigue la cuenta y toca ya te sigo y te paso eso',
  'oye {nombre}mira sigue la cuenta toca ya te sigo y te mando el libro hoy mismo',
  '{conexion} {nombre}ya casi sigue la cuenta y toca ya te sigo',
  '{nombre}sigue la cuenta toca ya te sigo y te mando el libro asi de simple',
  'oye mira {nombre}sigue la cuenta y toca ya te sigo y te paso el libro',
  '{conexion} oye {nombre}tu libro ya esta sigue la cuenta toca ya te sigo',
  '{nombre}ya casi te lo mando sigue la cuenta y toca ya te sigo',
  'mira oye {nombre}sigue la cuenta toca el boton ya te sigo y te paso el libro',
  '{conexion} {nombre}mira solo sigue la cuenta toca ya te sigo y listo',
  'oye {nombre}ya tu libro esta aqui sigue la cuenta toca ya te sigo y te lo paso',
  '{nombre}esto es facil sigue la cuenta toca ya te sigo y te mando eso',
  '{conexion} ya casi {nombre}sigue la cuenta toca ya te sigo y te paso tu libro',
  'oye sigue la cuenta {nombre}toca ya te sigo y te mando el libro',
  '{nombre}mira ya casi sigue la cuenta y toca ya te sigo y te lo mando',
  '{conexion} oye mira {nombre}sigue la cuenta toca ya te sigo y listo tu libro',
  'mira {nombre}te paso el libro ahorita solo sigue la cuenta y toca ya te sigo',
  'oye {nombre}ya casi sigue la cuenta toca ya te sigo y te lo paso hoy',
  '{conexion} {nombre}oye sigue la cuenta toca ya te sigo y te mando eso',
  '{nombre}tu libro te lo mando ya sigue la cuenta y toca ya te sigo',
  'oye mira {nombre}sigue la cuenta toca ya te sigo y te paso el libro',
  '{conexion} ya casi ya casi {nombre}sigue la cuenta toca ya te sigo',
  '{nombre}oye tu libro esta listo sigue la cuenta toca ya te sigo y te lo mando',
  'mira sigue la cuenta y toca ya te sigo {nombre}y te paso el libro',
  '{conexion} oye {nombre}ya casi sigue la cuenta toca el boton ya te sigo',
  'oye {nombre}solo falta seguir la cuenta toca ya te sigo y te mando el libro',
  '{nombre}ya casi sigue la cuenta toca ya te sigo y ahi te mando eso',
  '{conexion} mira {nombre}tu libro esta listo sigue la cuenta toca ya te sigo',
  'oye {nombre}te paso el libro ya solo sigue la cuenta y toca ya te sigo',
  '{nombre}mira esto es rapido sigue la cuenta toca ya te sigo y listo',
  '{conexion} {nombre}ya casi te lo paso sigue la cuenta toca ya te sigo',
  'oye {nombre}mira ya casi sigue la cuenta y toca ya te sigo y te mando el libro',
  '{conexion} oye {nombre}sigue la cuenta toca ya te sigo y te paso tu libro',
].map((texto) =>
  `${texto}, aquí mismo en este DM, donde se envían los mensajes directos, te dejo tu libro`);

/** Aperturas DM cortas (compatibilidad / edición rápida). */
export const APERTURAS_DM = [
  'oye {nombre}',
  'mira {nombre}',
  '{nombre}oye mira',
  'oye mira {nombre}',
];

/** Cierres del gate cortos (compatibilidad / edición rápida). */
export const CIERRES_GATE = [
  'sigue la cuenta y toca ya te sigo y te lo paso',
  'sigue la cuenta toca ya te sigo y te mando el libro',
  'solo sigue la cuenta y toca ya te sigo',
  'cuando sigas la cuenta toca ya te sigo y te lo mando',
];

/** Reacciones cortas del desbloqueo: ya sigue, se lo paso y ya. */
export const CELEBRACIONES_DESBLOQUEO = [
  'listo {nombre}',
  'oye {nombre}listo',
  '{nombre}ya listo',
  'listo ya',
  'oye listo {nombre}',
  '{nombre}listo ya',
  'ya listo {nombre}',
  'mira {nombre}listo',
  'listo {nombre}ya',
  'oye ya listo',
  '{nombre}ya esta listo',
  'listo eso {nombre}',
  'ya {nombre}listo',
  'oye {nombre}ya',
  'listo mira {nombre}',
  '{nombre}oye listo',
];

/** Entrega del libro, cálida pero profesional y clara (sin «con cariño»,
 * orden 2026-12-22): aquí mismo en este DM. {link} solo aquí, nunca en gate. */
export const ENTREGAS_REGALO = [
  'aquí mismo en este DM, donde se envían los mensajes directos, te dejo tu libro {link} entra deja tu nombre y correo y lo bajas del grupo',
  'aquí en este DM te dejo tu libro {link} deja tu nombre y correo y entras al grupo y de ahí lo bajas',
  'este es tu libro y te lo dejo aquí mismo en el DM {link} entra deja tus datos y lo bajas del grupo',
  'mi gente aquí en tus mensajes privados de Instagram te dejo el libro {link} deja nombre y correo y en el grupo lo bajas',
  'te lo dejo aquí mismo en este DM {link} entra deja tu nombre y correo y bajas el libro del grupo',
  'aquí mismo en el DM, donde se envían los mensajes directos, va tu libro {link} ábrelo deja tus datos y entra al grupo',
  'aquí te dejo tu libro en este DM {link} deja tu nombre y correo y lo descargas del grupo',
  'quiero ayudarte de verdad, aquí en este DM te dejo tu libro {link} entra deja tus datos y en el grupo está para bajarlo',
];

/** DM de desbloqueo completos (48): listo + libro con link + pregunta. */
export const MENSAJES_DESBLOQUEO_DM = Array.from({ length: 48 }, (_, i) => {
  const reaccion = CELEBRACIONES_DESBLOQUEO[i % CELEBRACIONES_DESBLOQUEO.length];
  const entrega = ENTREGAS_REGALO[(i * 3) % ENTREGAS_REGALO.length];
  const conectores = ['dime algo ', 'mira dime algo ', '', 'dime algo ', 'y tu dime ', ''];
  const conector = conectores[i % conectores.length];
  return `${reaccion} ${entrega} ${conector}{pregunta}`;
});

/** Aún no sigue: simple, sin regaño. */
export const MENSAJES_NO_SIGUE = [
  'oye {nombre}ya casi todavia no me sigues toca ver perfil sigue la cuenta y despues toca ya te sigo',
  '{nombre}casi casi sigue la cuenta y toca ya te sigo otra vez y te paso el libro',
  'mira {nombre}todavia no me apareces sigue la cuenta y toca ya te sigo',
  'oye ya casi sigue la cuenta toca ya te sigo y te mando el libro',
  '{nombre}sin prisa aqui te espero sigue la cuenta cuando puedas y toca ya te sigo',
  'tu libro sigue aqui solo sigue la cuenta y toca ya te sigo',
  'oye {nombre}quiero pasartelo ya sigue la cuenta y toca ya te sigo',
  'a veces instagram tarda un poquito confirma que sigues la cuenta y toca ya te sigo otra vez',
  '{nombre}ya casi toca ver perfil sigue la cuenta y despues ya te sigo',
  'mira tu libro esta aqui sigue la cuenta toca ya te sigo y te lo dejo',
  'oye {nombre}casi solo sigue la cuenta y toca ya te sigo',
  'aqui sigo {nombre}sigue la cuenta toca ya te sigo y te paso tu libro',
];

/** No se pudo verificar el seguimiento: fail-closed, sin link. */
export const MENSAJES_REINTENTO = [
  'oye {nombre}instagram no me dejo ver si me sigues revisa mi perfil y escribeme ya te sigo por aqui',
  'mira algo se trabo al revisar cosas de instagram jaja confirma que sigues la cuenta y mandame ya te sigo por este chat',
  '{nombre}no pude ver si me sigues ahorita revisa mi perfil y dime ya te sigo y lo intentamos otra vez',
  'eso se quedo pensando jaja confirma en mi perfil y escribeme ya te sigo',
  'oye {nombre}quiero pasarte tu libro ya confirma que sigues la cuenta y mandame ya te sigo por aqui',
  'instagram esta lento hoy revisa que sigues la cuenta y escribeme ya te sigo por este chat',
  '{nombre}casi lo logramos confirma en mi perfil y dime ya te sigo y te paso tu libro',
  'mira no te dejo sin tu libro confirma que sigues la cuenta y escribeme ya te sigo',
];

/**
 * Continuidad: países latinos comunes con su bandera. Solo se usa
 * cuando la persona lo dice; jamás se infiere.
 */
export const PAISES = [
  { claves: ['republica dominicana', 'dominicana', 'dominicano', 'santo domingo'], pais: 'Republica Dominicana', bandera: '🇩🇴' },
  { claves: ['mexico', 'mexicana', 'mexicano'], pais: 'Mexico', bandera: '🇲🇽' },
  { claves: ['colombia', 'colombiana', 'colombiano'], pais: 'Colombia', bandera: '🇨🇴' },
  { claves: ['venezuela', 'venezolana', 'venezolano'], pais: 'Venezuela', bandera: '🇻🇪' },
  { claves: ['puerto rico', 'boricua', 'puertorriquena', 'puertorriqueno'], pais: 'Puerto Rico', bandera: '🇵🇷' },
  { claves: ['cuba', 'cubana', 'cubano'], pais: 'Cuba', bandera: '🇨🇺' },
  { claves: ['guatemala', 'guatemalteca', 'guatemalteco'], pais: 'Guatemala', bandera: '🇬🇹' },
  { claves: ['honduras', 'hondurena', 'hondureno'], pais: 'Honduras', bandera: '🇭🇳' },
  { claves: ['el salvador', 'salvadorena', 'salvadoreno'], pais: 'El Salvador', bandera: '🇸🇻' },
  { claves: ['nicaragua', 'nicaraguense'], pais: 'Nicaragua', bandera: '🇳🇮' },
  { claves: ['costa rica', 'costarricense', 'tica', 'tico'], pais: 'Costa Rica', bandera: '🇨🇷' },
  { claves: ['panama', 'panamena', 'panameno'], pais: 'Panama', bandera: '🇵🇦' },
  { claves: ['ecuador', 'ecuatoriana', 'ecuatoriano'], pais: 'Ecuador', bandera: '🇪🇨' },
  { claves: ['peru', 'peruana', 'peruano'], pais: 'Peru', bandera: '🇵🇪' },
  { claves: ['bolivia', 'boliviana', 'boliviano'], pais: 'Bolivia', bandera: '🇧🇴' },
  { claves: ['chile', 'chilena', 'chileno'], pais: 'Chile', bandera: '🇨🇱' },
  { claves: ['argentina', 'argentino'], pais: 'Argentina', bandera: '🇦🇷' },
  { claves: ['uruguay', 'uruguaya', 'uruguayo'], pais: 'Uruguay', bandera: '🇺🇾' },
  { claves: ['paraguay', 'paraguaya', 'paraguayo'], pais: 'Paraguay', bandera: '🇵🇾' },
  { claves: ['espana', 'espanola', 'espanol'], pais: 'España', bandera: '🇪🇸' },
  { claves: ['estados unidos', 'usa', 'eeuu'], pais: 'Estados Unidos', bandera: '🇺🇸' },
  { claves: ['brasil', 'brasilena', 'brasileno'], pais: 'Brasil', bandera: '🇧🇷' },
];

/** Cuando dice su país: reaccionar simple y preguntar. */
export const REACCIONES_PAIS = [
  '{pais} mi gente {bandera} oye tu vives alla o aqui en estados unidos?',
  'ah mira de {pais} {bandera} y tu estas aqui o todavia en tu pais?',
  '{pais} que bueno {bandera} dime algo vives aqui o en tu pais?',
  'de {pais} mi gente {bandera} oye estas de cero o ya sabes algo de ingles?',
];

/** Motivos para aprender: simple y siguiente pregunta. */
export const MOTIVOS = [
  { claves: ['trabajo', 'empleo', 'chamba', 'job'], tipo: 'trabajo',
    respuesta: 'ah ok y en que trabajas?' },
  { claves: ['viaje', 'viajar', 'vacaciones', 'turismo'], tipo: 'viaje',
    respuesta: 'que bueno eso mira para viajar esta te salva where is the bathroom eso es donde esta el baño a donde quieres viajar?' },
  { claves: ['familia', 'hijos', 'hijo', 'hija', 'escuela'], tipo: 'familia',
    respuesta: 'eso esta bien mira esta para ellos i am so proud of you eso es estoy muy orgulloso de ti tus hijos ya hablan ingles?' },
  { claves: ['gusto', 'gusta', 'quiero aprender', 'sueno', 'meta'], tipo: 'gusto',
    respuesta: 'eso me gusta cuando es por gusto uno llega lejos estas de cero o ya sabes un poquito?' },
  { claves: ['negocio', 'emprend', 'clientes', 'vender'], tipo: 'negocio',
    respuesta: 'eso con ingles eso crece mira esta how can i help you eso es como puedo ayudarte que vendes tú?' },
  { claves: ['estudiar', 'estudio', 'universidad', 'curso'], tipo: 'estudio',
    respuesta: 'que bueno mira esta te sirve could you repeat that please eso es podria repetir eso por favor que quieres estudiar?' },
];

/** Oficios comunes con una frase útil, dicha simple. */
export const OFICIOS = [
  { claves: ['restaurante', 'cocina', 'cocinero', 'cocinera', 'mesero', 'mesera', 'chef'], oficio: 'restaurante',
    respuesta: 'restaurante perfecto mira esta frase how can i help you eso es como puedo ayudarte te sirve full ahi' },
  { claves: ['construccion', 'albanil', 'obrero', 'obra'], oficio: 'construcción',
    respuesta: 'construccion respeto por ese trabajo mira esta where do you want this eso es donde quiere esto' },
  { claves: ['limpieza', 'limpiar', 'housekeeping'], oficio: 'limpieza',
    respuesta: 'ese trabajo vale mucho mira esta i will take care of it eso es yo me encargo de eso' },
  { claves: ['delivery', 'repartidor', 'reparto', 'doordash', 'uber eats'], oficio: 'delivery',
    respuesta: 'jaja a darle mira esta i am outside eso es estoy afuera te sirve en cada entrega' },
  { claves: ['tienda', 'cajero', 'cajera', 'ventas', 'vendedor', 'vendedora'], oficio: 'tienda',
    respuesta: 'ah bueno en tienda esta es oro let me check for you eso es dejeme verificar para usted' },
  { claves: ['salud', 'enfermera', 'enfermero', 'hospital', 'clinica', 'cuidado', 'cuidadora', 'cuidador'], oficio: 'salud',
    respuesta: 'que trabajo tan bueno ese mira esta how are you feeling today eso es como se siente hoy' },
  { claves: ['transporte', 'conductor', 'chofer', 'taxi', 'uber', 'camionero', 'driver'], oficio: 'transporte',
    respuesta: 'ah ok manejando esta la usas diario where are you going eso es hacia donde va' },
  { claves: ['barbero', 'barberia', 'peluqueria', 'salon', 'unas', 'manicurista'], oficio: 'belleza',
    respuesta: 'eso con clientes en ingles creces rapido mira esta how would you like it eso es como lo quiere' },
  { claves: ['almacen', 'warehouse', 'fabrica', 'empacador'], oficio: 'almacén',
    respuesta: 'ahi esta te ayuda mucho i need help with this eso es necesito ayuda con esto' },
  { claves: ['seguridad', 'guardia', 'security'], oficio: 'seguridad',
    respuesta: 'ese trabajo es de responsabilidad mira esta can i help you eso es puedo ayudarle' },
  { claves: ['mecanico', 'electricista', 'plomero', 'carpintero', 'pintor', 'soldador'], oficio: 'oficio técnico',
    respuesta: 'eso vale mucho mira esta i can fix it eso es yo puedo repararlo te trae clientes' },
  { claves: ['musica', 'musico', 'cantante', 'baterista', 'dj'], oficio: 'música',
    respuesta: 'que bueno eso mira esta thank you for coming eso es gracias por venir' },
  { claves: ['maestra', 'maestro', 'profesor', 'profesora', 'docente'], oficio: 'enseñanza',
    respuesta: 'enseñar es bonito mira esta great job eso es buen trabajo diles eso a tus alumnos' },
  { claves: ['oficina', 'administrativo', 'administrativa', 'secretaria', 'secretario'], oficio: 'oficina',
    respuesta: 'ah perfecto en oficina esta diario let me check my schedule eso es dejeme revisar mi horario' },
];

/** Preguntas despues de la frase de oficio (rotan). */
export const PREGUNTAS_PRACTICA = [
  'quieres que te mande otra frase de tu trabajo despues?',
  'la dices conmigo un par de veces o que?',
  'te mando otra frase de tu trabajo la proxima?',
  'practicamos asi poquito a poco quieres?',
];

/** Dificultades frecuentes: simple, sin discurso. */
export const DIFICULTADES = [
  { claves: ['verguenza', 'pena', 'miedo', 'timido', 'timida'], tipo: 'vergüenza',
    respuesta: 'te entiendo a todos nos paso eso aqui si te equivocas no pasa nada practicamos una frase cortita sin pena?' },
  { claves: ['pronunciar', 'pronunciacion', 'suena mal', 'no me entienden'], tipo: 'pronunciación',
    respuesta: 'eso se suelta hablando poquito a poco que palabra es la que mas se te enreda?' },
  { claves: ['entiendo pero no hablo', 'entiendo pero', 'no puedo hablar', 'me quedo en blanco'], tipo: 'entender sin hablar',
    respuesta: 'eso le pasa a casi todo el mundo no eres tú solo entender ya es la mitad ahora toca hablar con frases cortitas probamos una hoy?' },
  { claves: ['no entiendo', 'no comprendo', 'hablan muy rapido', 'muy rapido'], tipo: 'comprensión',
    respuesta: 'cuando hablan rapido uno se pierde lo se mira esta could you speak slowly please eso es podria hablar despacio por favor' },
  { claves: ['gramatica', 'verbos', 'tiempos'], tipo: 'gramática',
    respuesta: 'olvida la gramatica complicada por ahora de verdad mejor frases que si usas en la calle empezamos con una de tu dia?' },
  { claves: ['memoria', 'se me olvida', 'olvido todo'], tipo: 'memoria',
    respuesta: 'jaja a todos se nos olvida al principio por eso es poquito cada dia quieres una frase nueva cada semana?' },
  { claves: ['edad', 'muy viejo', 'muy vieja', 'ya estoy grande'], tipo: 'edad',
    respuesta: 'nunca es tarde te lo digo de verdad he visto gente aprender a cualquier edad empezamos despacito a tu ritmo?' },
  { claves: ['tiempo', 'no tengo tiempo', 'trabajo mucho'], tipo: 'tiempo',
    respuesta: 'te creo la vida aqui es corrida por eso los videos son cortitos 10 minutos y ya lo intentamos esta semana?' },
];

/** Nivel declarado: cero o un poquito. */
export const NIVELES = [
  { claves: ['experiencia', 'avanzado', 'avanzada', 'ya hablo', 'hablo ingles', 'ya se', 'ya sé', 'intermedio', 'me defiendo', 'ya tengo'], tipo: 'avanzado',
    respuesta: 'ah ok tu ya tienes experiencia eso esta bien mira el libro que te mande es el de empezar y el de avanzados te lo apartamos oye que es lo que mas quieres mejorar?' },
  { claves: ['desde cero', 'cero', 'nada', 'no se nada', 'principiante', 'empezando', 'empece ahora', 'empecé ahora'], tipo: 'cero',
    respuesta: 'perfecto de cero empezamos bien mira tu primera i need eso es yo necesito i need water i need help la dices conmigo?' },
  { claves: ['un poquito', 'un poco', 'algo', 'basico', 'mas o menos', 'un chin'], tipo: 'un poco',
    respuesta: 'eso ya es ventaja con practica diaria te sueltas rapido ya veras que frase quieres aprender esta semana?' },
];

/** Cierre tras el máximo de turnos: simple, sin insistir. */
export const CIERRES_CONVERSACION = [
  'bueno me gusto hablar contigo sigue con tu libro y nos vemos en los videos ok',
  'te dejo practicar con calma nos vemos por aqui vas bien de verdad',
  'me voy contento de hablar contigo practica tu frase de hoy y nos vemos en el grupo',
  'bueno hasta aqui por hoy jaja sigue con el libro y ojala pronto hablemos en ingles',
  'poquito cada dia y ya veras aqui estoy para lo que necesites',
  'te dejo con tu libro nos vemos en los comentarios',
];

/** Honestidad si preguntan si es un robot: claro y simple. */
export const RESPUESTAS_ROBOT = [
  'te hablo claro soy el asistente de KELO ayudo a Kelffren a responder pa que nadie se quede esperando el lee los comentarios y hace los videos pensando en ustedes seguimos practicando?',
  'buena pregunta jaja soy el asistente de KELO Kelffren me dejo encargado de pasarte tu libro y hablar contigo el esta detras de todo esto aprendemos juntos o que?',
  'sin mentiras soy el asistente de KELO Kelffren no alcanza a responder a todos al instante y por eso estoy yo practicamos tu primera frase?',
];

/** Si el texto no encaja en ninguna regla: simple y pregunta fácil. */
export const RESPUESTAS_GENERALES = [
  'oye tu estas empezando a hablar ingles o ya tienes experiencia?',
  'dime algo de donde eres tú?',
  'tu vives en estados unidos o en tu pais?',
  'lo quieres para el trabajo o para viajar?',
  'tu entiendes pero no hablas o ni entiendes todavia?',
  'te da verguenza hablar ingles si o no?',
  'cuanto tiempo llevas intentando aprender?',
  'en tu trabajo hablas con gringos o no?',
];

/** Total de continuaciones disponibles. */
export const TOTAL_CONTINUACIONES =
  PAISES.length + REACCIONES_PAIS.length + MOTIVOS.length + OFICIOS.length +
  PREGUNTAS_PRACTICA.length + DIFICULTADES.length + NIVELES.length +
  CIERRES_CONVERSACION.length + RESPUESTAS_ROBOT.length +
  RESPUESTAS_GENERALES.length;

/** Máximo de turnos automáticos de continuidad por conversación. */
export const MAX_TURNOS_CONTINUIDAD = 4;

/**
 * Rellena marcadores como se habla: {nombre} y {nombreComa} →
 * «Brenda » o nada; {holaNombre} → «oye Brenda» o «oye»;
 * {saludo} → «oye Brenda » o «oye »; {conexion}, {link} y
 * {pregunta} según contexto. Máximo 2 emojis.
 */
export function rellenar(plantilla, { nombre = '', conexion = '', link = '', pregunta = '' } = {}) {
  const limpio = String(nombre).startsWith('@') ? String(nombre) : nombreVisible(nombre);
  const base = conexion && !String(plantilla).includes('{conexion}')
    ? `${conexion.trim()} ${plantilla}`
    : String(plantilla);
  let texto = base
    .replaceAll('{nombre}', limpio ? `${limpio} ` : '')
    .replaceAll('{nombreComa}', limpio ? `${limpio} ` : '')
    .replaceAll('{holaNombre}', limpio ? `oye ${limpio}` : 'oye')
    .replaceAll('{saludo}', limpio ? `oye ${limpio} ` : 'oye ')
    .replaceAll('{conexion}', conexion ? conexion.trim() : '')
    .replaceAll('{link}', link)
    .replaceAll('{pregunta}', pregunta || '¿De dónde nos estás viendo?')
    .replace(/[ \t]+/g, ' ')
    .replace(/ +\n/g, '\n')
    .replace(/\n +/g, '\n')
    .replace(/ ([,.!?])/g, '$1')
    .trim();
  let vistos = 0;
  texto = texto.replace(/\p{Extended_Pictographic}/gu, (emoji) => {
    vistos++;
    return vistos <= 2 ? emoji : '';
  }).replace(/[ \t]+/g, ' ').replace(/ +\n/g, '\n').trim();
  return texto;
}

/**
 * Rotador en memoria del proceso: no repite el mismo molde de
 * respuesta pública dentro de una publicación si hay alternativas,
 * ni la misma pregunta a la misma persona. Un reinicio lo olvida
 * (límite honesto).
 */
export function crearRotador() {
  let indiceCierre = 0; // rotación de cierre en orden: 1 → 2 → 3 → 1…
  const moldesPorMedia = new Map(); // mediaId -> Set de índices de molde
  const preguntasPorPersona = new Map(); // personaId -> Set de índices
  const preguntasPorMedia = new Map(); // mediaId -> Set de índices

  function elegirIndice(seed, total, usados) {
    let indice = indiceDeterminista(seed, total);
    for (let intento = 0; intento < total && usados.has(indice); intento++) {
      indice = (indice + 1) % total;
    }
    return indice;
  }

  return {
    /** Pregunta no repetida para esta persona, determinista por seed. */
    elegirPregunta(personaId, seed, excluir = null) {
      const usadas = preguntasPorPersona.get(String(personaId)) || new Set();
      // Ponderada: la de nivel sale mucho más (segmenta el libro).
      let indice = PREGUNTAS_PONDERADAS[
        indiceDeterminista(seed, PREGUNTAS_PONDERADAS.length)];
      for (let intento = 0; intento < PREGUNTAS.length
        && (usadas.has(indice) || (excluir && excluir.has(indice))); intento++) {
        indice = (indice + 1) % PREGUNTAS.length;
      }
      usadas.add(indice);
      preguntasPorPersona.set(String(personaId), usadas);
      return { indice, ...PREGUNTAS[indice] };
    },
    /**
     * Respuesta pública sin repetir molde en la misma publicación.
     * Contexto: {nombre, mediaId, personaId, seed}.
     */
    respuestaPublica({ nombre = '', mediaId = '', personaId = '', seed = '' } = {}) {
      const claveMedia = String(mediaId || 'sin-media');
      const usados = moldesPorMedia.get(claveMedia) || new Set();
      const molde = elegirIndice(seed + ':molde', PLANTILLAS_PUBLICAS.length, usados);
      usados.add(molde);
      moldesPorMedia.set(claveMedia, usados);
      // Orden del fundador 2026-12-22: la pregunta de cierre de la
      // pública sale de la rotación de 3 en orden, no de elegirPregunta
      // (que queda intacta para el DM de desbloqueo y la continuidad).
      const preguntaTexto = PREGUNTAS_CIERRE[indiceCierre % PREGUNTAS_CIERRE.length];
      const categoria = CATEGORIAS_CIERRE[indiceCierre % CATEGORIAS_CIERRE.length];
      indiceCierre += 1;
      const texto = rellenar(PLANTILLAS_PUBLICAS[molde], { nombre, pregunta: preguntaTexto });
      return { texto, pregunta: preguntaTexto, categoria, molde };
    },
  };
}

/** DM de bienvenida (gate): hablado simple, sin link; botones en gate.mjs. */
export function mensajeBienvenida({ nombre = '', conexion = '', seed = '' } = {}) {
  const plantilla = MENSAJES_BIENVENIDA_DM[indiceDeterminista(seed, MENSAJES_BIENVENIDA_DM.length)];
  return rellenar(plantilla, { nombre, conexion });
}

/** DM de «aún no sigue»: simple, sin link. */
export function mensajeNoSigue({ nombre = '', seed = '' } = {}) {
  const plantilla = MENSAJES_NO_SIGUE[indiceDeterminista(seed, MENSAJES_NO_SIGUE.length)];
  return rellenar(plantilla, { nombre });
}

/** DM de reintento de verificación: fail-closed, sin link. */
export function mensajeReintento({ nombre = '', seed = '' } = {}) {
  const plantilla = MENSAJES_REINTENTO[indiceDeterminista(seed, MENSAJES_REINTENTO.length)];
  return rellenar(plantilla, { nombre });
}

/**
 * DM de desbloqueo: listo + libro con link + una pregunta que no se
 * le haya hecho antes a esta persona (rotador). El libro no depende
 * de que responda.
 */
export function mensajeDesbloqueo({ nombre = '', link = '', seed = '', personaId = '', rotador = null } = {}) {
  const plantilla = MENSAJES_DESBLOQUEO_DM[indiceDeterminista(seed + ':desbloqueo', MENSAJES_DESBLOQUEO_DM.length)];
  const pregunta = rotador
    ? rotador.elegirPregunta(personaId || seed, seed + ':desbloqueo').texto
    : PREGUNTAS[PREGUNTAS_PONDERADAS[indiceDeterminista(seed + ':pregunta', PREGUNTAS_PONDERADAS.length)]].texto;
  return rellenar(plantilla, { nombre, link, pregunta });
}

/** Estado inicial de una conversación de continuidad. */
export function estadoInicial(nombre = '') {
  return { turnos: 0, etapa: 'inicio', nombre, pais: '', motivo: '', oficio: '', cerrada: false };
}

function buscarEn(lista, textoNormalizado) {
  return lista.find((item) =>
    item.claves.some((clave) => textoNormalizado.includes(normalizar(clave))));
}

/**
 * Continuidad por reglas, hablada simple: reacciona, deja algo útil
 * y hace la siguiente pregunta. Máximo MAX_TURNOS_CONTINUIDAD
 * respuestas; la última es la despedida. Una pregunta por respuesta.
 */
export function continuidad(texto, estado = estadoInicial()) {
  if (estado.cerrada) return null;
  const limpio = normalizar(texto);
  const nuevo = { ...estado, turnos: estado.turnos + 1 };
  const cerrarSiToca = (respuesta, etapa) => {
    if (nuevo.turnos >= MAX_TURNOS_CONTINUIDAD) {
      nuevo.cerrada = true;
      nuevo.etapa = 'cierre';
      const cierre = CIERRES_CONVERSACION[indiceDeterminista(respuesta, CIERRES_CONVERSACION.length)];
      return { respuesta: cierre, estado: nuevo };
    }
    nuevo.etapa = etapa;
    return { respuesta, estado: nuevo };
  };

  // Honestidad ante todo: si pregunta si es un robot, se dice la verdad.
  if (/\brobot\b|automatico|automática|eres (una )?(ia|inteligencia)|eres humano|eres real/.test(limpio)) {
    const respuesta = RESPUESTAS_ROBOT[indiceDeterminista(limpio, RESPUESTAS_ROBOT.length)];
    return cerrarSiToca(respuesta, 'robot');
  }

  const pais = buscarEn(PAISES, limpio);
  if (pais && !nuevo.pais) {
    nuevo.pais = pais.pais;
    const plantilla = REACCIONES_PAIS[indiceDeterminista(pais.pais + nuevo.turnos, REACCIONES_PAIS.length)];
    return cerrarSiToca(
      plantilla.replace('{pais}', pais.pais).replace('{bandera}', pais.bandera),
      'motivo',
    );
  }

  const oficio = buscarEn(OFICIOS, limpio);
  if (oficio) {
    nuevo.oficio = oficio.oficio;
    const pregunta = PREGUNTAS_PRACTICA[indiceDeterminista(oficio.oficio + nuevo.turnos, PREGUNTAS_PRACTICA.length)];
    return cerrarSiToca(`${oficio.respuesta} ${pregunta}`, 'practica');
  }

  const motivo = buscarEn(MOTIVOS, limpio);
  if (motivo) {
    nuevo.motivo = motivo.tipo;
    return cerrarSiToca(motivo.respuesta, motivo.tipo === 'trabajo' ? 'oficio' : 'siguiente');
  }

  const dificultad = buscarEn(DIFICULTADES, limpio);
  if (dificultad) return cerrarSiToca(dificultad.respuesta, 'dificultad');

  const nivel = buscarEn(NIVELES, limpio);
  if (nivel) return cerrarSiToca(nivel.respuesta, 'nivel');

  // Respuestas típicas a las preguntas obvias: valor + siguiente fácil.
  if (/en mi pais|todavia en|aun en|sigo en/.test(limpio)) {
    return cerrarSiToca('ah ok estas en tu pais mira este libro te sirve igual desde alla oye lo quieres para el trabajo o para viajar?', 'motivo');
  }
  if (/estados unidos|aqui en usa|ya estoy aqui|vivo aqui|estoy aqui/.test(limpio) && !nuevo.pais) {
    return cerrarSiToca('ah bueno ya estas aqui eso ayuda mucho oye en tu trabajo hablas con gringos o no?', 'con_quien');
  }
  if (/con gringos|si hablo con|trabajo con gringos|si con ellos/.test(limpio)) {
    return cerrarSiToca('eso es lo mejor practicas todos los dias mira esta can you help me please eso es puedes ayudarme por favor oye te da verguenza hablar o no?', 'verguenza');
  }
  if (/con nadie|nadie habla|no hablo con nadie|en mi casa no/.test(limpio)) {
    return cerrarSiToca('no pasa nada aqui practicamos tu y yo mira esta i need help eso es necesito ayuda oye tu entiendes algo o todavia nada?', 'entender');
  }
  if (/hablando|escuchando/.test(limpio) && !/escribiendo/.test(limpio)) {
    return cerrarSiToca('eso hablando es como se aprende de verdad mira esta i need water eso es necesito agua la dices conmigo?', 'practica');
  }
  if (/escribiendo|leyendo/.test(limpio)) {
    return cerrarSiToca('esta bien cada quien a su manera pero hablando poquito tambien toca mira esta thank you eso es gracias oye te da pena hablar o no?', 'verguenza');
  }
  if (/\b(meses|anos|años|mucho tiempo|hace poco|empece|empecé)\b/.test(limpio) && !nuevo.motivo) {
    return cerrarSiToca('ah ok poquito a poco se llega mira lo importante es no parar oye tu estas de cero o ya sabes algo?', 'nivel');
  }

  const general = RESPUESTAS_GENERALES[indiceDeterminista(limpio + nuevo.turnos, RESPUESTAS_GENERALES.length)];
  return cerrarSiToca(general, 'conocernos');
}

/**
 * Simulación sin enviar nada: ejemplos para que el fundador revise si
 * suena hablado simple antes de activar en producción. Incluye
 * cuatro respuestas públicas seguidas del mismo post.
 */
export function simular() {
  const rotador = crearRotador();
  const lineas = [];
  const mostrar = (titulo, texto) => lineas.push(`\n— ${titulo} —\n${texto}`);

  const personas = [
    { nombre: 'Brenda', personaId: 'brenda', seed: 'comentario-1' },
    { nombre: 'Carlos', personaId: 'carlos', seed: 'comentario-2' },
    { nombre: 'Ana', personaId: 'ana', seed: 'comentario-3' },
    { nombre: '', personaId: 'anon', seed: 'comentario-4' },
  ];
  personas.forEach((persona, i) => {
    mostrar(`Respuesta pública ${i + 1} de 4, mismo post`,
      rotador.respuestaPublica({ ...persona, mediaId: 'reel-trabajo' }).texto);
  });
  mostrar('DM de bienvenida con botones (gate, sin link)',
    mensajeBienvenida({ nombre: 'Brenda', conexion: 'oye eso de querer aprender esta bien', seed: 'brenda' })
      + '\n[Botones: Ver perfil · Ya te sigo 👍]');
  mostrar('DM si aún no sigue (sin link)',
    mensajeNoSigue({ nombre: 'Brenda', seed: 'brenda' }) + '\n[Botones: Ver perfil · Ya te sigo 👍]');
  mostrar('DM de desbloqueo (ya sigue: libro + pregunta)',
    mensajeDesbloqueo({ nombre: 'Brenda', link: 'https://ejemplo.kelo/libro', seed: 'brenda', personaId: 'brenda', rotador }));

  let estado = estadoInicial('Brenda');
  for (const respuestaPersona of ['Soy de Colombia', 'Por trabajo', 'Trabajo en un restaurante', '¡Gracias!']) {
    const paso = continuidad(respuestaPersona, estado);
    if (!paso) { mostrar(`Persona: «${respuestaPersona}»`, '(conversación cerrada: no se insiste)'); break; }
    estado = paso.estado;
    mostrar(`Persona: «${respuestaPersona}» → KELO`, paso.respuesta);
  }
  mostrar('Si pregunta si es un robot',
    continuidad('¿Eres un robot?', estadoInicial()).respuesta);

  lineas.push(`\nBiblioteca: ${RESPUESTAS_PUBLICAS.length} respuestas públicas, ` +
    `${MENSAJES_BIENVENIDA_DM.length} DM de bienvenida, ${PREGUNTAS.length} preguntas, ` +
    `${TOTAL_CONTINUACIONES} continuaciones.`);
  return lineas.join('\n');
}
