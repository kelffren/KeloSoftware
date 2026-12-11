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
 *
 * Guía rápida (60 segundos):
 * - Este archivo es SOLO texto y reglas de conversación. Para cambiar
 *   el tono, edita las listas; la lógica de envío vive en gate.mjs.
 * - Respuesta pública: se confirma el libro solo si el DM salió, y va
 *   una pregunta fácil. El rotador no repite molde en la misma
 *   publicación ni la misma pregunta a la misma persona.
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
  'revisa tu dm',
  'revisa tus mensajes',
  'revisa tu bandeja',
  'todo listo para desbloquearlo',
  'te hemos enviado información',
  'te hemos enviado informacion',
  'gracias por tu interés',
  'gracias por tu interes',
  'te lo mandé por dm',
  'te escribí por dm',
  'mensaje directo',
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
  'con mucho cariño',
  'con todo el cariño',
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
 * Preguntas como las hace un amigo, por categoría. Habladas, cortas,
 * sin signo de apertura en casi todas. Máximo una por mensaje.
 */
export const PREGUNTAS_POR_CATEGORIA = {
  conocernos: [
    'oye de donde eres tú?',
    'de donde me estas viendo?',
    'dime algo como empezaste con el ingles?',
    'en que ciudad estas ahora?',
    'llevas mucho aqui o llegaste hace poco?',
    'quien te metio en esto del ingles jaja?',
    'estas aprendiendo solo o con alguien?',
    'que es lo que mas extrañas de tu tierra?',
    'y la comida de tu tierra la extrañas?',
    'me estas viendo del trabajo o de la casa?',
    'tus hijos ya hablan ingles?',
    'que musica escuchas tú?',
    'te acuerdas la primera palabra que aprendiste?',
    'en tu familia alguien ya habla ingles?',
  ],
  suenos: [
    'si mañana amanecieras hablando ingles que harias primero jaja?',
    'a que pais quieres viajar hablando ingles?',
    'que cambiaria en tu vida si hablaras ingles bien?',
    'que trabajo quieres cuando ya hables ingles?',
    'a quien quieres sorprender hablando ingles?',
    'que es lo primero que quieres aprender a decir?',
    'que pelicula verias en ingles sin subtitulos?',
    'dime algo que quieres hacer cuando hables ingles?',
    'que lugar de aqui quieres visitar?',
    'quieres estudiar algo cuando sepas ingles?',
    'con quien quieres hablar en ingles un dia?',
    'como te vas a sentir cuando entiendas todo en el trabajo?',
    'y tu para que quieres el ingles de verdad?',
    'tienes algun sueño esperando por el ingles?',
  ],
  dificultades: [
    'que es lo que mas te cuesta entender o hablar?',
    'entiendes pero a la hora de hablar te trabas?',
    'te da pena equivocarte hablando?',
    'que palabra nunca te sale bien?',
    'te pasa que entiendes todo y al responder te quedas en blanco?',
    'que te cuesta mas escuchar o hablar?',
    'hay alguna frase del trabajo que no sabes decir todavia?',
    'cuanto llevas tratando de aprender?',
    'tu estas empezando de cero o ya sabes un poquito?',
    'que fue lo que mas te costo al principio?',
    'te cuesta mas el ingles del trabajo o el de la calle?',
    'hay algun sonido que no te sale?',
    'prefieres videos cortitos o practicar hablando?',
    'que tema quieres que te explique despacito?',
  ],
  amistad: [
    'aprendemos juntos o que?',
    'que quieres que te enseñe en el proximo video?',
    'practicamos una frase hoy o que?',
    'quieres que te mande una frase nueva cada semana?',
    'si practicas por aqui te corrijo quieres?',
    'que frase quieres aprender esta semana?',
    'me ayudas a escoger el tema del proximo video?',
    'seguimos hablando por aqui mientras aprendes?',
    'quieres que un dia hablemos por aqui pero en ingles jaja?',
    'conoces mas gente aprendiendo igual que tú?',
    'me cuentas cuando uses tu primera frase en la calle?',
    'practicamos poquito a poco tu y yo?',
    'dime algo te gusta aprender asi con videos cortitos?',
    'y tu ya viste los otros videos o este es el primero?',
  ],
};

/** Lista plana de preguntas con su categoría (56). */
export const PREGUNTAS = Object.entries(PREGUNTAS_POR_CATEGORIA)
  .flatMap(([categoria, textos]) => textos.map((texto) => ({ categoria, texto })));

/**
 * Moldes de respuesta pública (72), hablados y cortos. {nombre} =
 * «Brenda » o nada; {pregunta} la pone el rotador. Emoji casi nunca.
 * La confirmación del libro va solo si el DM salió (lo garantiza
 * gate.mjs: la pública sale después del DM).
 */
export const PLANTILLAS_PUBLICAS = [
  '{nombre}ya te lo mandé {pregunta}',
  '{nombre}listo revisa tu mensaje {pregunta}',
  'ya te lo pasé {pregunta}',
  'oye {nombre}ya te lo mandé {pregunta}',
  '{nombre}ya va tu libro {pregunta}',
  'listo {nombre}ya te lo envié {pregunta}',
  '{nombre}te lo mandé ahorita {pregunta}',
  'ya te mandé el libro {pregunta}',
  '{nombre}listo ya te lo pasé {pregunta}',
  'oye ya te lo mandé {pregunta}',
  '{nombre}ya te lo dejé en tu mensaje {pregunta}',
  'listo ya te lo mandé {pregunta}',
  '{nombre}ahí te lo mandé {pregunta}',
  'ya salió tu libro {pregunta}',
  '{nombre}ya te envié el libro {pregunta}',
  'mira {nombre}ya te lo mandé {pregunta}',
  '{nombre}listo tu libro {pregunta}',
  'ya te lo envié {pregunta}',
  '{nombre}ya te lo pasé revisa {pregunta}',
  'oye {nombre}listo ya te lo mandé {pregunta}',
  '{nombre}te mandé el libro {pregunta}',
  'listo {nombre}revisa tu mensaje {pregunta}',
  '{nombre}ya quedó tu libro {pregunta}',
  'ya te lo dejé {pregunta}',
  '{nombre}ya te lo mandé de verdad {pregunta}',
  'eso {nombre}ya te lo pasé {pregunta}',
  '{nombre}listo ya va {pregunta}',
  'ya te mandé eso {pregunta}',
  '{nombre}oye ya te lo envié {pregunta}',
  'listo ya salió {pregunta}',
  '{nombre}ya tienes tu libro {pregunta}',
  'mira ya te lo pasé {pregunta}',
  '{nombre}ya te lo mandé ahorita mismo {pregunta}',
  'ya va eso {pregunta}',
  '{nombre}listo te lo mandé {pregunta}',
  'oye listo {nombre}ya te lo pasé {pregunta}',
  '{nombre}ya te envié eso {pregunta}',
  'ya te lo mandé yo {pregunta}',
  '{nombre}ahí va eso {pregunta}',
  'listo {nombre}ya salió tu libro {pregunta}',
  '{nombre}ya te pasé el libro {pregunta}',
  'ya quedó eso {pregunta}',
  '{nombre}oye listo revisa {pregunta}',
  'te lo mandé ya {pregunta}',
  '{nombre}ya te lo dejé listo {pregunta}',
  'listo ya te lo pasé {pregunta}',
  '{nombre}ya va el libro {pregunta}',
  'oye {nombre}ya quedó {pregunta}',
  '{nombre}te lo envié ahorita {pregunta}',
  'ya te lo mandé {nombre}{pregunta}',
  '{nombre}listo ya te envié el libro {pregunta}',
  'ahí te lo pasé {pregunta}',
  '{nombre}ya salió eso {pregunta}',
  'mira {nombre}listo ya te lo mandé {pregunta}',
  '{nombre}ya te mandé tu libro {pregunta}',
  'listo ya va tu libro {pregunta}',
  '{nombre}oye ya te lo pasé {pregunta}',
  'ya te envié eso {pregunta}',
  '{nombre}ya te lo mandé 🎁 {pregunta}',
  'listo {nombre}ya te lo mandé ❤️ {pregunta}',
  '{nombre}ya te lo pasé 🎁 {pregunta}',
  'ya te mandé el libro ❤️ {pregunta}',
  '{nombre}listo ya va tu libro 🎁 {pregunta}',
  'oye ya te lo mandé ❤️ {pregunta}',
  '{nombre}ya te lo envié 🎁 {pregunta}',
  'listo ya te lo envié {pregunta}',
  '{nombre}ya te pasé eso {pregunta}',
  'ya te lo dejé en tu mensaje {pregunta}',
  '{nombre}listo ya quedó {pregunta}',
  'oye {nombre}ya te envié el libro {pregunta}',
  '{nombre}ya te lo mandé y todo {pregunta}',
  'ya va tu libro {nombre}{pregunta}',
];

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
  'ya te lo mandé',
  'ya te lo pasé',
  'ya te lo envié',
  'listo ya va tu libro',
  'ya salió tu libro',
  'te lo mandé ahorita',
  'ya quedó tu libro',
  'ahí te lo mandé',
];

/**
 * Catálogo revisable de respuestas públicas (144): molde + pregunta.
 * En vivo el rotador elige molde y pregunta sin repetir en el post.
 */
export const RESPUESTAS_PUBLICAS = Array.from({ length: 144 }, (_, i) => {
  const molde = PLANTILLAS_PUBLICAS[i % PLANTILLAS_PUBLICAS.length];
  const pregunta = PREGUNTAS[(i * 7) % PREGUNTAS.length].texto;
  return molde.replace('{pregunta}', pregunta);
});

/**
 * DM de bienvenida (gate), 50 textos hablados y simples. {conexion}
 * es una línea corta desde una señal clara (oficio/país/tema/tono) o
 * genérica; a veces no va, como escribe la gente. Sin link nunca: el
 * link sale solo en el desbloqueo, tras confirmar que sigue.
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
];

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

/** Entrega del libro, hablada simple. {link} solo aquí, nunca en gate. */
export const ENTREGAS_REGALO = [
  'ahi te va el libro {link} entra deja tu nombre y correo y lo bajas del grupo',
  'te paso el libro {link} deja tu nombre y correo y entras al grupo y de ahi lo bajas',
  'mira este es el libro {link} entra deja tus datos y lo bajas del grupo',
  'ahi esta tu libro {link} deja nombre y correo y en el grupo lo bajas',
  'te lo dejo aqui {link} entra deja tu nombre y correo y bajas el libro del grupo',
  'este es tu libro {link} abrelo deja tus datos y entra al grupo',
  'aqui va el libro {link} deja tu nombre y correo y lo descargas del grupo',
  'toma tu libro {link} entra deja tus datos y en el grupo esta para bajarlo',
];

/** DM de desbloqueo completos (48): listo + libro con link + pregunta. */
export const MENSAJES_DESBLOQUEO_DM = Array.from({ length: 48 }, (_, i) => {
  const reaccion = CELEBRACIONES_DESBLOQUEO[i % CELEBRACIONES_DESBLOQUEO.length];
  const entrega = ENTREGAS_REGALO[(i * 3) % ENTREGAS_REGALO.length];
  const conectores = ['oye dime algo ', 'mira dime algo ', 'oye ', '', 'dime algo ', 'y tu dime '];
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
  '{pais} que bueno {bandera} oye y lo quieres para el trabajo o porque te gusta?',
  'ah mira de {pais} {bandera} y el ingles es por trabajo o por gusto?',
  '{pais} mi gente {bandera} dime algo lo necesitas para el trabajo o es porque quieres?',
  'de {pais} que bueno {bandera} y tu el ingles lo quieres por trabajo o porque te gusta?',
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
  { claves: ['desde cero', 'cero', 'nada', 'no se nada', 'principiante'], tipo: 'cero',
    respuesta: 'perfecto de cero empezamos bien mira tu primera i need eso es yo necesito i need water i need help la dices conmigo?' },
  { claves: ['un poquito', 'un poco', 'algo', 'basico', 'mas o menos', 'un chin'], tipo: 'un poco',
    respuesta: 'eso ya es ventaja con practica diaria te sueltas rapido ya veras que frase quieres aprender esta semana?' },
  { claves: ['intermedio', 'me defiendo', 'ya hablo algo'], tipo: 'intermedio',
    respuesta: 'ah bueno ya te defiendes ahora es confianza y palabras de tu vida real donde sientes que te trabas?' },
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
  'oye dime algo de donde eres tú?',
  'que bueno que me escribas estas de cero o ya sabes un poquito?',
  'te leo que es lo que mas te cuesta del ingles?',
  'oye desde donde me estas viendo?',
  'que bueno tenerte por aqui aprendemos juntos o que?',
  'dime algo si mañana amanecieras hablando ingles que harias primero jaja?',
  'te leo con calma cuanto llevas tratando de aprender?',
  'oye que quieres que te enseñe en el proximo video?',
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
    .replaceAll('{pregunta}', pregunta || 'oye de donde eres tú?')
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
  const moldesPorMedia = new Map(); // mediaId -> Set de índices de molde
  const preguntasPorPersona = new Map(); // personaId -> Set de índices

  function elegirIndice(seed, total, usados) {
    let indice = indiceDeterminista(seed, total);
    for (let intento = 0; intento < total && usados.has(indice); intento++) {
      indice = (indice + 1) % total;
    }
    return indice;
  }

  return {
    /** Pregunta no repetida para esta persona, determinista por seed. */
    elegirPregunta(personaId, seed) {
      const usadas = preguntasPorPersona.get(String(personaId)) || new Set();
      const indice = elegirIndice(seed, PREGUNTAS.length, usadas);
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
      const pregunta = this.elegirPregunta(personaId || seed, seed + ':pregunta');
      const texto = rellenar(PLANTILLAS_PUBLICAS[molde], { nombre, pregunta: pregunta.texto });
      return { texto, pregunta: pregunta.texto, categoria: pregunta.categoria, molde };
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
    : PREGUNTAS[indiceDeterminista(seed + ':pregunta', PREGUNTAS.length)].texto;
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
