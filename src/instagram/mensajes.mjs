/**
 * KELO Instagram — biblioteca de mensajes (editable por el fundador).
 *
 * REGLA DE TONO (orden del fundador, 2026-12-11): tiene que sonar como
 * escrito por un humano, Kelffren escribiendo rápido desde el teléfono.
 * Nada de folleto ni de marketing pulido:
 * - Frases cortas, ritmo irregular. A veces una sola línea y ya.
 * - Lenguaje de todos los días: «mira», «oye», «cuéntame algo»,
 *   «poquito a poco», «ahí vamos». Sin caricatura ni faltas fingidas.
 * - Emoji solo a veces, como escribe la gente. No es firma obligatoria.
 * - Variedad de verdad: unas empiezan con el nombre, otras con la
 *   pregunta, otras reaccionando («¡eso!», «jaja»), otras brevísimas.
 *   Dos respuestas seguidas en un post no deben parecer el mismo molde.
 * - Una sola pregunta por mensaje, de las que hace un amigo.
 *
 * Guía rápida (60 segundos):
 * - Este archivo es SOLO texto y reglas de conversación. Para cambiar el
 *   tono, edita las listas; la lógica de envío vive en gate.mjs.
 * - Respuesta pública: se confirma el regalo solo si el DM salió, y va
 *   una pregunta fácil. El rotador no repite molde en la misma
 *   publicación ni la misma pregunta a la misma persona.
 * - DM de bienvenida (gate): botones «Ver perfil» / «Ya te sigo 👍» que
 *   añade gate.mjs. NUNCA lleva el link: el link solo sale en el DM de
 *   desbloqueo, tras confirmar que la persona sigue la cuenta.
 * - Desbloqueo: se entrega el regalo y se pregunta algo. El regalo no
 *   depende de que responda.
 * - Continuidad: si responde (país, motivo, oficio, dificultad, nivel),
 *   `continuidad()` reacciona como amigo, deja una frase útil y hace la
 *   siguiente pregunta. Máximo 4 turnos; si no responde, no se insiste.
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

/**
 * Frases de folleto prohibidas: suenan a marketing, no a una persona
 * escribiendo desde el teléfono (orden del fundador, 2026-12-11).
 */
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
 * Preguntas como las hace un amigo, por categoría. Cortas, fáciles,
 * máximo una por mensaje. Algunas con «jaja» o minúscula relajada,
 * como se escribe de verdad.
 */
export const PREGUNTAS_POR_CATEGORIA = {
  conocernos: [
    '¿de dónde eres tú?',
    '¿desde dónde me estás viendo?',
    'cuéntame, ¿cómo empezaste con el inglés?',
    '¿en qué ciudad estás ahora?',
    '¿llevas mucho aquí o llegaste hace poco?',
    '¿quién te metió en esto del inglés? jaja',
    '¿aprendes sola o con alguien más?',
    '¿qué es lo que más extrañas de tu tierra?',
    '¿cuál es la comida que más extrañas?',
    '¿me estás viendo del trabajo o de la casa?',
    '¿tus hijos ya hablan inglés?',
    '¿qué música escuchas tú?',
    '¿te acuerdas de la primera palabra que aprendiste en inglés?',
    '¿hay alguien en tu familia que ya se defienda en inglés?',
  ],
  suenos: [
    'si mañana amanecieras hablando inglés, ¿qué harías primero? jaja',
    '¿a qué país te gustaría viajar ya hablando inglés?',
    '¿qué cambiaría en tu vida si hablaras inglés bien?',
    '¿qué trabajo quieres cuando ya te defiendas en inglés?',
    '¿a quién quieres sorprender hablando inglés?',
    '¿qué es lo primero que quieres aprender a decir?',
    '¿qué película verías en inglés sin subtítulos?',
    'si pudieras pedir un deseo para tu inglés, ¿cuál sería?',
    '¿qué lugar de aquí sueñas con visitar?',
    '¿quieres estudiar algo cuando domines el inglés?',
    '¿con quién sueñas tener una conversación en inglés?',
    '¿cómo te vas a sentir el día que entiendas todo en el trabajo?',
    '¿qué puerta crees que te va a abrir el inglés?',
    '¿tienes algún sueño guardado esperando por el inglés?',
  ],
  dificultades: [
    '¿qué es lo que más te cuesta, entender o hablar?',
    '¿entiendes pero a la hora de hablar te trabas?',
    '¿te da pena equivocarte hablando?',
    '¿qué palabra nunca te sale bien?',
    '¿te pasa que entiendes todo y al responder te quedas en blanco?',
    '¿qué te cuesta más, escuchar o hablar?',
    '¿hay alguna frase del trabajo que todavía no sabes decir?',
    '¿cuánto llevas intentando aprender?',
    '¿estás empezando de cero o ya te defiendes un poquito?',
    '¿qué fue lo que más te frustró al principio?',
    '¿te cuesta más el inglés del trabajo o el de la calle?',
    '¿hay algún sonido que se te hace imposible?',
    '¿prefieres videos cortitos o practicar en voz alta?',
    '¿qué tema quieres que te explique despacito?',
  ],
  amistad: [
    '¿aprendemos juntos o qué?',
    '¿qué quieres que te enseñe en el próximo video?',
    '¿te animas a practicar conmigo?',
    '¿practicamos una frase nueva cada semana?',
    '¿quieres que te corrija cuando practiques por aquí?',
    '¿practicamos tu primera frase hoy mismo?',
    '¿qué frase quieres dominar esta semana?',
    '¿me ayudas a elegir el tema del próximo video?',
    '¿te animas a decir una frase en voz alta hoy?',
    '¿seguimos hablando por aquí mientras aprendes?',
    '¿quieres que un día hablemos por aquí pero en inglés? jaja',
    '¿te gustaría conocer a más gente que está aprendiendo igual que tú?',
    '¿celebramos tu primer avance juntos?',
    '¿me cuentas cuando uses tu primera frase en la calle?',
  ],
};

/** Lista plana de preguntas con su categoría (56). */
export const PREGUNTAS = Object.entries(PREGUNTAS_POR_CATEGORIA)
  .flatMap(([categoria, textos]) => textos.map((texto) => ({ categoria, texto })));

/**
 * Moldes de respuesta pública (72). Variedad estructural a propósito:
 * nombre primero, pregunta primero, reacción, brevísimas, con salto de
 * línea. {nombre} = «¡Brenda! » o nada; {nombreComa} = «Brenda, » o
 * nada; {pregunta} la pone el rotador. Emoji solo en algunas.
 */
export const PLANTILLAS_PUBLICAS = [
  '{nombre}ya te mandé tu regalito 🎁 {pregunta}',
  '¡eso! ya te lo envié {nombreComa}{pregunta}',
  '{nombre}listo, ahí te dejé tu libro ❤️ {pregunta}',
  '{pregunta} ah, y ya te mandé tu regalito',
  'oye {nombreComa}ya te lo pasé. {pregunta}',
  '{nombre}te acabo de mandar el libro 🎁 {pregunta}',
  'jaja me encanta esa energía. ya te envié tu regalito, {pregunta}',
  '{nombre}ya es tuyo el libro 🫂 {pregunta}',
  'mira, ya te lo dejé listo 🎁 {pregunta}',
  '{nombre}qué bueno verte por aquí, ya te mandé tu regalito. {pregunta}',
  'listo {nombreComa}regalito enviado 🎁 {pregunta}',
  'ahí va tu libro {nombreComa}mira. {pregunta}',
  '¡vamos! ya te mandé tu regalito ❤️ {pregunta}',
  '{pregunta} por cierto, ya te envié tu libro',
  'ya te lo dejé {nombreComa}cuéntame algo, {pregunta}',
  'de verdad me alegra verte aprendiendo. ya te mandé tu regalito, {pregunta}',
  '{nombre}tu libro ya salió ❤️ {pregunta}',
  'ahí te lo mandé {nombreComa}disfrútalo. {pregunta}',
  '{nombre}regalito enviado 🎁 {pregunta}',
  'qué bueno esto. ya tienes tu libro 🎁 {pregunta}',
  'ya te envié el libro {nombreComa}poquito a poco vamos. {pregunta}',
  'oye, ya te lo mandé. {pregunta}',
  '{nombre}listo lo tuyo. {pregunta}',
  'me alegra eso, de verdad. ya te pasé tu regalito. {pregunta}',
  '{nombre}ya te dejé tu regalito guardado ❤️ {pregunta}',
  '{pregunta} y tu libro ya te lo mandé',
  '{nombre}ahí está tu libro ❤️ {pregunta}',
  'ya te lo envié {nombreComa}ahora a practicar. {pregunta}',
  'qué alegría {nombreComa}ya te mandé tu libro. {pregunta}',
  'listo, regalito en tus manos. {pregunta}',
  'ya te lo pasé {nombreComa}ahí vamos. {pregunta}',
  'jaja ese 100 vino con ganas. ya te mandé tu libro, {pregunta}',
  '{nombre}tu regalito ya va. {pregunta}',
  'mira {nombreComa}ya te envié el libro. {pregunta}',
  '{nombre}ya quedó lo tuyo 🎁 {pregunta}',
  'qué bueno verte por aquí. ya te mandé tu regalito, {pregunta}',
  '{nombre}ahí te dejé el libro, léelo con calma. {pregunta}',
  '{pregunta} ah, tu regalito ya te lo envié',
  '{nombre}ya te lo mandé, como prometí 🎁 {pregunta}',
  'eso, así me gusta. ya tienes tu libro ❤️ {pregunta}',
  '{nombre}libro enviado 🎁 {pregunta}',
  'oye {nombreComa}tu regalito ya salió. {pregunta}',
  'ya te envié tu libro {nombreComa}empieza hoy si puedes. {pregunta}',
  'de una vez te lo mandé 🎁 {pregunta}',
  '{nombre}qué bonito verte en esto. ya te pasé tu regalito. {pregunta}',
  'ahí va {nombreComa}tu libro. {pregunta}',
  '{nombre}ya está, regalito tuyo ❤️ {pregunta}',
  '{pregunta} por cierto ya te mandé el libro ❤️',
  '{nombre}te lo dejé listo 🎁 {pregunta}',
  'me encanta. ya te envié tu regalito ❤️ {pregunta}',
  'ya te mandé el libro {nombreComa}ahí me cuentas qué tal. {pregunta}',
  'listo {nombreComa}ya te lo envié 🎁 {pregunta}',
  '{nombre}tu libro ya te espera 🎁 {pregunta}',
  'oye, qué bueno que comentaste. ya te mandé tu regalito. {pregunta}',
  'ya va tu regalito ❤️ {nombreComa}mira. {pregunta}',
  'ahí te lo dejé {nombreComa}sin prisa pero empieza. {pregunta}',
  'ya te lo envié {nombreComa}vamos poquito a poco. {pregunta}',
  '{pregunta} y sí, ya te mandé tu regalito',
  'regalo enviado {nombreComa}ahora cuéntame. {pregunta}',
  'qué alegría verte aprendiendo. tu libro ya te lo mandé, {pregunta}',
  '{nombre}ya quedó tu libro 🎁 {pregunta}',
  'mira, de una te lo pasé ❤️ {pregunta}',
  '{nombre}ahí tienes tu regalito 🫂 {pregunta}',
  'ya te mandé el libro {nombreComa}de verdad espero que te sirva. {pregunta}',
  '{nombre}listo, libro en camino 🎁 {pregunta}',
  'eso me gusta, gente que quiere aprender. ya te envié tu regalito. {pregunta}',
  'ya te lo dejé {nombreComa}ahora sí a darle. {pregunta}',
  '{pregunta} tu libro ya salió, por cierto',
  '{nombre}ya te envié tu regalito, ahí vamos aprendiendo. {pregunta}',
  'oye {nombreComa}ya es tuyo el libro. {pregunta}',
  '{nombre}te mandé tu libro ❤️ {pregunta}',
  'ya está {nombreComa}regalito enviado. {pregunta}',
  'ahí te va tu libro {nombreComa}disfrútalo. {pregunta}',
];

/** Fragmentos cortos de apertura (compatibilidad / edición rápida). */
export const APERTURAS_PUBLICAS = [
  '{nombre}qué bueno verte por aquí.',
  '¡eso!',
  'oye {nombreComa}mira.',
  'jaja me encanta esa energía.',
  '{nombre}qué alegría.',
  'mira {nombreComa}de verdad.',
  'eso, así me gusta.',
  '{nombre}ahí vamos.',
];

/** Confirmaciones cortas del regalo (solo si el DM salió). */
export const CONFIRMACIONES_REGALO = [
  'ya te mandé tu regalito',
  'ya te lo envié',
  'ahí te dejé tu libro',
  'tu libro ya es tuyo',
  'regalito enviado',
  'ya te lo pasé',
  'ahí va tu libro',
  'ya quedó lo tuyo',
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
 * DM de bienvenida (gate), 50 textos completos y variados. {conexion}
 * es una línea desde una señal explícita (oficio/país/tema/tono) o una
 * línea corta genérica; en algunos no va, como escribe la gente.
 * Sin link nunca: el link sale solo en el desbloqueo.
 */
export const MENSAJES_BIENVENIDA_DM = [
  '{holaNombre} {conexion} mira, te quiero regalar mi libro, solo sígueme y toca «Ya te sigo» y te lo paso',
  'oye {nombreComa}qué bueno que comentaste. {conexion} sígueme y toca «Ya te sigo» y te mando tu libro de una',
  '{holaNombre}, ahí te tengo tu regalito guardado 🎁 solo sígueme y pulsa «Ya te sigo»',
  '{conexion} {holaNombre}, sígueme y toca «Ya te sigo» y te paso el libro',
  '{holaNombre} me alegra verte en esto. tu libro está listo, sígueme y toca «Ya te sigo» y es tuyo',
  'mira {nombreComa}te aparté «El código del inglés». sígueme, toca «Ya te sigo» y te lo envío',
  '{holaNombre} {conexion}\noye, sígueme y toca «Ya te sigo» y te paso tu regalito',
  'qué bueno verte por aquí {nombreComa}de verdad. sígueme y pulsa «Ya te sigo» y te mando el libro',
  '{holaNombre}, ya casi. sígueme y toca «Ya te sigo» y te dejo tu libro por aquí',
  '{conexion} sígueme y toca «Ya te sigo» {nombreComa}y te paso tu regalito hoy mismo',
  '{holaNombre}, te tengo una sorpresa guardada 🎁 sígueme y toca «Ya te sigo» para abrirla',
  'oye, tu libro ya está listo 🎁 solo sígueme y pulsa «Ya te sigo»',
  '{holaNombre} {conexion} quiero que tengas el libro, sígueme y toca «Ya te sigo»',
  'mira, esto es rápido: sígueme, toca «Ya te sigo» y te paso tu regalito ❤️',
  '{holaNombre}, qué alegría ❤️ tu regalito te espera, sígueme y toca «Ya te sigo»',
  '{conexion}\n{holaNombre}, sígueme y pulsa «Ya te sigo» y te mando el libro',
  '{holaNombre} ahí vamos aprendiendo. sígueme y toca «Ya te sigo» y te dejo tu libro',
  'oye {nombreComa}ya te tengo el libro apartado. sígueme y toca «Ya te sigo»',
  '{holaNombre}, de verdad quiero que lo tengas. sígueme, pulsa «Ya te sigo» y te lo paso',
  '{conexion} tu regalito está a un toque: sígueme y toca «Ya te sigo»',
  '{holaNombre} qué bonito verte aprendiendo. sígueme y toca «Ya te sigo» y te envío el libro ❤️',
  'mira {nombreComa}sin vueltas: sígueme, toca «Ya te sigo» y tu libro es tuyo',
  '{holaNombre}, te guardé «El código del inglés». sígueme y pulsa «Ya te sigo»',
  '{conexion} {holaNombre}, solo falta que me sigas y toques «Ya te sigo»',
  '{holaNombre} ya casi lo tienes. sígueme y toca «Ya te sigo» y celebramos con tu libro',
  'oye, me encanta que quieras aprender ❤️ sígueme y toca «Ya te sigo» y te paso tu regalito',
  '{holaNombre} {conexion}\nsígueme y pulsa «Ya te sigo» y te lo mando de una vez',
  'qué bueno esto {nombreComa}tu libro te espera 🎁 sígueme y toca «Ya te sigo»',
  '{holaNombre}, ahí te tengo tu regalito. solo sígueme y toca «Ya te sigo» 🎁',
  '{conexion} mira {nombreComa}sígueme y toca «Ya te sigo» y te dejo el libro por aquí',
  '{holaNombre} vamos poquito a poco. sígueme y pulsa «Ya te sigo» y te paso tu libro',
  'mira {nombreComa}tu regalito ya está listo, solo sígueme y toca «Ya te sigo»',
  '{holaNombre}, qué bueno conocerte. sígueme y toca «Ya te sigo» y te envío tu libro',
  '{conexion}\noye, sígueme y toca «Ya te sigo» y es tuyo el libro',
  '{holaNombre}, te quiero pasar mi libro hoy. sígueme, pulsa «Ya te sigo» y listo',
  'oye {nombreComa}ahí está tu regalito esperando. sígueme y toca «Ya te sigo»',
  '{holaNombre} {conexion} sígueme y toca «Ya te sigo», te paso el libro enseguida',
  'qué alegría verte por aquí ❤️ sígueme y pulsa «Ya te sigo» y te mando tu regalito',
  '{holaNombre}, tu libro está apartado con tu nombre jaja. sígueme y toca «Ya te sigo»',
  '{conexion} {holaNombre}, toca «Ver perfil», sígueme y luego «Ya te sigo» y te lo paso',
  '{holaNombre} de verdad me alegra esto. sígueme y toca «Ya te sigo» y tu libro llega',
  'mira, ya te tengo el regalito 🎁 solo sígueme y pulsa «Ya te sigo»',
  '{holaNombre} {conexion}\ncuando me sigas toca «Ya te sigo» y te paso el libro',
  'oye, qué bueno que llegaste. sígueme y toca «Ya te sigo» y te dejo tu regalito ❤️',
  '{holaNombre}, ahí vamos. tu libro te espera, sígueme y pulsa «Ya te sigo»',
  '{conexion} sígueme {nombreComa}toca «Ya te sigo» y te mando tu libro hoy',
  '{holaNombre}, te aparté tu regalito. sígueme y toca «Ya te sigo» para pasártelo',
  'mira {nombreComa}esto te va a servir mucho. sígueme, toca «Ya te sigo» y te lo envío',
  '{holaNombre}, ya casi eres de los míos jaja. sígueme y pulsa «Ya te sigo» y te paso el libro',
  '{conexion}\n{holaNombre}, sígueme y toca «Ya te sigo» y ahí te dejo tu regalito',
];

/** Aperturas DM cortas (compatibilidad / edición rápida). */
export const APERTURAS_DM = [
  '{holaNombre}, qué bueno verte por aquí. {conexion}',
  'oye {nombreComa}mira. {conexion}',
  '{holaNombre}, me alegra esto. {conexion}',
  'qué bueno que comentaste. {conexion}',
];

/** Cierres del gate cortos (compatibilidad / edición rápida). */
export const CIERRES_GATE = [
  'sígueme y toca «Ya te sigo» y te lo paso',
  'solo sígueme y pulsa «Ya te sigo»',
  'sígueme, toca «Ya te sigo» y es tuyo',
  'cuando me sigas toca «Ya te sigo» y te lo mando',
];

/** Reacciones cortas del desbloqueo: ya sigue, se lo paso y ya. */
export const CELEBRACIONES_DESBLOQUEO = [
  '{holaNombre}, listo',
  '¡eso {nombreComa}ya estás dentro',
  'listo {nombreComa}ahí te lo dejo',
  '{holaNombre}, ya quedó',
  'oye, ya te lo paso',
  '{nombre}ya estás con nosotros',
  'listo, como prometí',
  '{holaNombre}, ahí va',
  '¡vamos {nombreComa}ya empezamos',
  'ya está {nombreComa}disfrútalo',
  '{holaNombre}, qué bueno',
  'listo lo tuyo',
  'ahí te lo dejé {nombreComa}mira',
  '{nombre}ya es tuyo',
  'oye {nombreComa}listo tu libro',
  '{holaNombre}, de una te lo paso',
];

/** Entrega del regalo. {link} solo aquí, nunca en el gate. */
export const ENTREGAS_REGALO = [
  'aquí tienes tu libro: {link}\nahí dejas tu nombre y correo y entras al grupo, de ahí lo bajas',
  'te dejo «El código del inglés» por aquí: {link} deja tu nombre y correo y únete al grupo para descargarlo',
  'mira, este es tu regalito 🎁 {link} ábrelo hoy, deja tus datos y entra al grupo de estudiantes',
  'tu libro es este: {link}\ndeja tu nombre y correo y en el grupo lo descargas',
  'ahí va: {link} regístrate con nombre y correo y baja el libro desde el grupo',
  'este es para ti: {link} ábrelo con calma, deja tus datos y únete al grupo',
  'aquí está tu libro {link} deja nombre y correo y descárgalo del grupo hoy si puedes',
  'te lo dejo por aquí: {link}\nentra, deja tus datos y en el grupo está la descarga',
];

/** DM de desbloqueo completos (48): reacción + regalo + pregunta. */
export const MENSAJES_DESBLOQUEO_DM = Array.from({ length: 48 }, (_, i) => {
  const reaccion = CELEBRACIONES_DESBLOQUEO[i % CELEBRACIONES_DESBLOQUEO.length];
  const entrega = ENTREGAS_REGALO[(i * 3) % ENTREGAS_REGALO.length];
  const conectores = ['oye, cuéntame algo. ', 'por cierto, ', 'mira, te pregunto algo. ', '', 'cuéntame, ', 'oye, '];
  const conector = conectores[i % conectores.length];
  return `${reaccion}. ${entrega}\n${conector}{pregunta}`;
});

/** Aún no sigue: como lo diría uno, sin regaño. */
export const MENSAJES_NO_SIGUE = [
  '{holaNombre}, casi casi jaja. todavía no me sigues, toca «Ver perfil», sígueme y luego «Ya te sigo»',
  'oye {nombreComa}ya casi. sígueme y vuelve a tocar «Ya te sigo» y te paso tu libro',
  '{holaNombre}, sin prisa, aquí te espero ❤️ sígueme y toca «Ya te sigo» cuando puedas',
  'mira {nombreComa}todavía no me apareces. sígueme y pulsa «Ya te sigo» otra vez',
  '{holaNombre}, estás a un pasito. sígueme y toca «Ya te sigo» y listo tu regalito',
  'tu libro sigue guardado para ti, solo sígueme y toca «Ya te sigo»',
  '{holaNombre}, quiero pasártelo ya. sígueme y pulsa «Ya te sigo»',
  'oye, a veces Instagram tarda un poquito. confirma que me sigues y toca «Ya te sigo» otra vez',
  '{holaNombre}, ya casi eres de los míos jaja. sígueme desde «Ver perfil» y toca «Ya te sigo»',
  'mira, tu regalito te espera. sígueme y toca «Ya te sigo» y te lo dejo por aquí',
  '{holaNombre}, casi. solo sígueme y pulsa «Ya te sigo»',
  'aquí sigo {nombreComa}esperándote. sígueme y toca «Ya te sigo» y te paso tu libro',
];

/** No se pudo verificar el seguimiento: fail-closed, sin link. */
export const MENSAJES_REINTENTO = [
  '{holaNombre}, Instagram no me dejó confirmar todavía. revisa mi perfil y escríbeme «Ya te sigo» por aquí',
  'oye, algo se trabó al verificar, cosas de Instagram jaja. confirma que me sigues y mándame «Ya te sigo» por este chat',
  '{holaNombre}, no pude ver si me sigues ahorita. revisa mi perfil y dime «Ya te sigo» y lo intentamos otra vez',
  'la verificación se quedó pensando jaja. confírmalo en mi perfil y escríbeme «Ya te sigo»',
  '{holaNombre}, quiero pasarte tu libro ya. confirma que me sigues y mándame «Ya te sigo» por aquí',
  'Instagram está lento hoy. revisa que me sigues y escríbeme «Ya te sigo» por este chat',
  '{holaNombre}, casi lo logramos. confirma en mi perfil y dime «Ya te sigo» y te paso tu regalito',
  'mira, no te dejo sin tu libro. confirma que me sigues y escríbeme «Ya te sigo»',
];

/**
 * Continuidad: países latinos comunes con su bandera. Solo se usa
 * cuando la persona lo dice; jamás se infiere.
 */
export const PAISES = [
  { claves: ['republica dominicana', 'dominicana', 'dominicano', 'santo domingo'], pais: 'República Dominicana', bandera: '🇩🇴' },
  { claves: ['mexico', 'mexicana', 'mexicano'], pais: 'México', bandera: '🇲🇽' },
  { claves: ['colombia', 'colombiana', 'colombiano'], pais: 'Colombia', bandera: '🇨🇴' },
  { claves: ['venezuela', 'venezolana', 'venezolano'], pais: 'Venezuela', bandera: '🇻🇪' },
  { claves: ['puerto rico', 'boricua', 'puertorriquena', 'puertorriqueno'], pais: 'Puerto Rico', bandera: '🇵🇷' },
  { claves: ['cuba', 'cubana', 'cubano'], pais: 'Cuba', bandera: '🇨🇺' },
  { claves: ['guatemala', 'guatemalteca', 'guatemalteco'], pais: 'Guatemala', bandera: '🇬🇹' },
  { claves: ['honduras', 'hondurena', 'hondureno'], pais: 'Honduras', bandera: '🇭🇳' },
  { claves: ['el salvador', 'salvadorena', 'salvadoreno'], pais: 'El Salvador', bandera: '🇸🇻' },
  { claves: ['nicaragua', 'nicaraguense'], pais: 'Nicaragua', bandera: '🇳🇮' },
  { claves: ['costa rica', 'costarricense', 'tica', 'tico'], pais: 'Costa Rica', bandera: '🇨🇷' },
  { claves: ['panama', 'panamena', 'panameno'], pais: 'Panamá', bandera: '🇵🇦' },
  { claves: ['ecuador', 'ecuatoriana', 'ecuatoriano'], pais: 'Ecuador', bandera: '🇪🇨' },
  { claves: ['peru', 'peruana', 'peruano'], pais: 'Perú', bandera: '🇵🇪' },
  { claves: ['bolivia', 'boliviana', 'boliviano'], pais: 'Bolivia', bandera: '🇧🇴' },
  { claves: ['chile', 'chilena', 'chileno'], pais: 'Chile', bandera: '🇨🇱' },
  { claves: ['argentina', 'argentina', 'argentino'], pais: 'Argentina', bandera: '🇦🇷' },
  { claves: ['uruguay', 'uruguaya', 'uruguayo'], pais: 'Uruguay', bandera: '🇺🇾' },
  { claves: ['paraguay', 'paraguaya', 'paraguayo'], pais: 'Paraguay', bandera: '🇵🇾' },
  { claves: ['espana', 'espanola', 'espanol'], pais: 'España', bandera: '🇪🇸' },
  { claves: ['estados unidos', 'usa', 'eeuu'], pais: 'Estados Unidos', bandera: '🇺🇸' },
  { claves: ['brasil', 'brasilena', 'brasileno'], pais: 'Brasil', bandera: '🇧🇷' },
];

/** Reacciones cuando dice su país: primero reaccionar, después preguntar. */
export const REACCIONES_PAIS = [
  '¡{pais}! un abrazo hasta allá {bandera} ¿estás aprendiendo por trabajo o porque siempre has querido hablarlo?',
  'ah mira, de {pais} {bandera} qué bueno. ¿el inglés es por trabajo o por gusto?',
  '¡{pais}! mi gente {bandera} cuéntame, ¿lo necesitas para el trabajo o es una meta tuya?',
  'de {pais}, qué bonito {bandera} ¿y el inglés, por trabajo o porque te gusta?',
];

/** Motivos para aprender: consejo de amigo y siguiente pregunta. */
export const MOTIVOS = [
  { claves: ['trabajo', 'empleo', 'chamba', 'job'], tipo: 'trabajo',
    respuesta: 'ah ok, entonces nos enfocamos en el inglés que sí usas trabajando. ¿a qué te dedicas?' },
  { claves: ['viaje', 'viajar', 'vacaciones', 'turismo'], tipo: 'viaje',
    respuesta: 'qué bonito eso. mira, para viajar te salva esta: “Where is the bathroom?” es ¿dónde está el baño? ¿a dónde sueñas viajar?' },
  { claves: ['familia', 'hijos', 'hijo', 'hija', 'escuela'], tipo: 'familia',
    respuesta: 'eso dice mucho de ti. una frase bonita para ellos: “I am so proud of you”, estoy muy orgulloso de ti. ¿tus hijos ya hablan inglés?' },
  { claves: ['gusto', 'gusta', 'quiero aprender', 'sueno', 'meta'], tipo: 'gusto',
    respuesta: 'me encanta eso, cuando es por gusto se llega lejos. ¿estás de cero o ya te defiendes un poquito?' },
  { claves: ['negocio', 'emprend', 'clientes', 'vender'], tipo: 'negocio',
    respuesta: '¡eso! con inglés eso crece. mira esta que vas a usar mucho: “How can I help you?” ¿cómo puedo ayudarte? ¿qué vendes tú?' },
  { claves: ['estudiar', 'estudio', 'universidad', 'escuela', 'curso'], tipo: 'estudio',
    respuesta: 'qué buena meta. esta te va a servir estudiando: “Could you repeat that, please?” ¿podría repetir eso, por favor? ¿qué quieres estudiar?' },
];

/** Oficios comunes con una frase útil, dicha como consejo de amigo. */
export const OFICIOS = [
  { claves: ['restaurante', 'cocina', 'cocinero', 'cocinera', 'mesero', 'mesera', 'chef'], oficio: 'restaurante',
    respuesta: 'ah perfecto, mira esta que te va a servir muchísimo: “How can I help you?” es ¿cómo puedo ayudarte?' },
  { claves: ['construccion', 'albanil', 'obrero', 'obra'], oficio: 'construcción',
    respuesta: 'respeto por ese trabajo, de verdad. en la obra esta te ayuda: “Where do you want this?” ¿dónde quiere esto?' },
  { claves: ['limpieza', 'limpiar', 'housekeeping'], oficio: 'limpieza',
    respuesta: 'ese trabajo vale mucho, créeme. con clientes usa esta: “I will take care of it”, yo me encargo de eso' },
  { claves: ['delivery', 'repartidor', 'reparto', 'doordash', 'uber eats'], oficio: 'delivery',
    respuesta: 'jaja a darle. esta te salva en cada entrega: “I am outside”, estoy afuera' },
  { claves: ['tienda', 'cajero', 'cajera', 'ventas', 'vendedor', 'vendedora'], oficio: 'tienda',
    respuesta: 'ah bueno, en tienda esta es oro: “Let me check for you”, déjeme verificar para usted' },
  { claves: ['salud', 'enfermera', 'enfermero', 'hospital', 'clinica', 'cuidado', 'cuidadora', 'cuidador'], oficio: 'salud',
    respuesta: 'qué trabajo tan bonito ese. mira esta: “How are you feeling today?” ¿cómo se siente hoy?' },
  { claves: ['transporte', 'conductor', 'chofer', 'taxi', 'uber', 'camionero', 'driver'], oficio: 'transporte',
    respuesta: 'ah ok, manejando esta la vas a usar diario: “Where are you going?” ¿hacia dónde va?' },
  { claves: ['barbero', 'barberia', 'peluqueria', 'salon', 'unas', 'manicurista'], oficio: 'belleza',
    respuesta: '¡eso! con clientes en inglés creces rápido. usa esta: “How would you like it?” ¿cómo lo quiere?' },
  { claves: ['almacen', 'warehouse', 'fabrica', 'empacador'], oficio: 'almacén',
    respuesta: 'ahí esta te ayuda mucho: “I need help with this”, necesito ayuda con esto' },
  { claves: ['seguridad', 'guardia', 'security'], oficio: 'seguridad',
    respuesta: 'trabajo de responsabilidad ese. esta te sirve: “Can I help you?” ¿puedo ayudarle?' },
  { claves: ['mecanico', 'electricista', 'plomero', 'carpintero', 'pintor', 'soldador'], oficio: 'oficio técnico',
    respuesta: 'manos que valen oro, como digo yo. esta te abre clientes: “I can fix it”, yo puedo repararlo' },
  { claves: ['musica', 'musico', 'cantante', 'baterista', 'dj'], oficio: 'música',
    respuesta: 'qué bonito eso. para tu público esta: “Thank you for coming”, gracias por venir' },
  { claves: ['maestra', 'maestro', 'profesor', 'profesora', 'docente'], oficio: 'enseñanza',
    respuesta: 'enseñar es de lo más bonito que hay. a tus alumnos diles: “Great job!” ¡buen trabajo!' },
  { claves: ['oficina', 'administrativo', 'administrativa', 'secretaria', 'secretario'], oficio: 'oficina',
    respuesta: 'ah perfecto, en oficina esta diario: “Let me check my schedule”, déjeme revisar mi horario' },
];

/** Preguntas de práctica tras la frase de oficio (rotan). */
export const PREGUNTAS_PRACTICA = [
  '¿quieres que practiquemos una frase de tu trabajo cada semana?',
  '¿la repetimos en voz alta un par de veces?',
  '¿te mando otra frase de tu trabajo la próxima?',
  '¿quieres que practiquemos así, poquito a poco?',
];

/** Dificultades frecuentes: primero empatía, después consejo corto. */
export const DIFICULTADES = [
  { claves: ['verguenza', 'pena', 'miedo', 'timido', 'timida'], tipo: 'vergüenza',
    respuesta: 'te entiendo, a todos nos pasó eso. aquí equivocarse no pasa nada, de verdad. ¿practicamos una frase cortita, sin pena?' },
  { claves: ['pronunciar', 'pronunciacion', 'suena mal', 'no me entienden'], tipo: 'pronunciación',
    respuesta: 'eso se suelta hablando en voz alta, poquito a poco. ¿qué palabra es la que más se te enreda?' },
  { claves: ['entiendo pero no hablo', 'entiendo pero', 'no puedo hablar', 'me quedo en blanco'], tipo: 'entender sin hablar',
    respuesta: 'eso le pasa a casi todo el mundo, no eres tú solo. entender ya es la mitad, ahora toca soltar la lengua con frases cortitas. ¿probamos una hoy?' },
  { claves: ['no entiendo', 'no comprendo', 'hablan muy rapido', 'muy rapido'], tipo: 'comprensión',
    respuesta: 'cuando hablan rápido uno se pierde, lo sé. esta te salva: “Could you speak slowly, please?” ¿podría hablar despacio, por favor?' },
  { claves: ['gramatica', 'verbos', 'tiempos'], tipo: 'gramática',
    respuesta: 'olvida la gramática complicada por ahora, en serio. mejor frases que sí usas en la calle. ¿empezamos con una de tu día?' },
  { claves: ['memoria', 'se me olvida', 'olvido todo'], tipo: 'memoria',
    respuesta: 'jaja a todos se nos olvida al principio. por eso es poquito cada día. ¿quieres una frase nueva cada semana?' },
  { claves: ['edad', 'muy viejo', 'muy vieja', 'ya estoy grande'], tipo: 'edad',
    respuesta: 'nunca es tarde, te lo digo de verdad. he visto gente aprender a cualquier edad. ¿empezamos despacito, a tu ritmo?' },
  { claves: ['tiempo', 'no tengo tiempo', 'trabajo mucho'], tipo: 'tiempo',
    respuesta: 'te creo, la vida aquí es corrida. por eso los videos son cortitos, 10 minutos y ya. ¿lo intentamos esta semana?' },
];

/** Nivel declarado: cero o un poquito, siempre celebrando. */
export const NIVELES = [
  { claves: ['desde cero', 'cero', 'nada', 'no se nada', 'principiante'], tipo: 'cero',
    respuesta: 'perfecto, de cero empezamos bien. mira tu primera: “I need” es yo necesito. I need water, I need help. ¿la dices en voz alta conmigo?' },
  { claves: ['un poquito', 'un poco', 'algo', 'basico', 'mas o menos'], tipo: 'un poco',
    respuesta: '¡eso ya es ventaja! con práctica diaria te sueltas rápido, ya verás. ¿qué frase quieres dominar esta semana?' },
  { claves: ['intermedio', 'me defiendo', 'ya hablo algo'], tipo: 'intermedio',
    respuesta: 'ah bueno, ya te defiendes. ahora es confianza y palabras de tu vida real. ¿dónde sientes que te trabas?' },
];

/** Cierre tras el máximo de turnos: como quien se despide, sin insistir. */
export const CIERRES_CONVERSACION = [
  'bueno, me encantó hablar contigo. sigue con tu libro y nos vemos en los videos, ¿ok? un abrazo',
  'te dejo practicar con calma, nos seguimos viendo por aquí. vas bien, de verdad',
  'me voy feliz de haberte conocido un poquito. practica tu frase de hoy y nos vemos en el grupo',
  'bueno, hasta aquí por hoy jaja. sigue con el libro y ojalá pronto hablemos en inglés',
  'ha sido un gusto, de verdad. poquito cada día y ya verás. aquí estoy para lo que necesites',
  'te dejo con tu libro y buena energía. nos vemos en los comentarios',
];

/** Honestidad si preguntan si es un robot: directo y con cariño. */
export const RESPUESTAS_ROBOT = [
  'te hablo claro: soy el asistente de KELO, ayudo a Kelffren a responder para que nadie se quede esperando. él lee los comentarios y hace los videos pensando en ustedes. ¿seguimos practicando?',
  'buena pregunta jaja. soy el asistente de KELO, Kelffren me dejó encargado de darte la bienvenida y tu libro. él está detrás de todo esto. ¿aprendemos juntos o qué?',
  'sin mentiras: soy el asistente de KELO. Kelffren no alcanza a responder a todos al instante y por eso estoy yo, para acompañarte desde el principio. ¿practicamos tu primera frase?',
];

/** Si el texto no encaja en ninguna regla: reaccionar y pregunta fácil. */
export const RESPUESTAS_GENERALES = [
  'me encanta leerte. cuéntame, ¿de dónde eres tú?',
  'qué bueno que me escribas. ¿estás de cero o ya te defiendes un poquito?',
  'te leo. ¿qué es lo que más te cuesta del inglés?',
  'me alegra hablar contigo. ¿desde dónde me estás viendo?',
  'qué bueno tenerte por aquí. ¿aprendemos juntos o qué?',
  'cuéntame algo, si mañana amanecieras hablando inglés, ¿qué harías primero? jaja',
  'te leo con calma. ¿cuánto llevas intentando aprender?',
  'qué alegría. ¿qué quieres que te enseñe en el próximo video?',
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
 * Rellena marcadores conservando saltos de línea naturales.
 * {nombre} → «¡Brenda! » o ''; {nombreComa} → «Brenda, » o '';
 * {holaNombre} → «hola Brenda» o «hola»; {saludo} → «¡Hola, Brenda! »;
 * {conexion}, {link} y {pregunta} según contexto. Máximo 2 emojis.
 */
export function rellenar(plantilla, { nombre = '', conexion = '', link = '', pregunta = '' } = {}) {
  const limpio = String(nombre).startsWith('@') ? String(nombre) : nombreVisible(nombre);
  const base = conexion && !String(plantilla).includes('{conexion}')
    ? `${conexion.trim()}\n${plantilla}`
    : String(plantilla);
  let texto = base
    .replaceAll('{nombre}', limpio ? `¡${limpio}! ` : '')
    .replaceAll('{nombreComa}', limpio ? `${limpio}, ` : '')
    .replaceAll('{holaNombre}', limpio ? `hola ${limpio}` : 'hola')
    .replaceAll('{saludo}', limpio ? `¡Hola, ${limpio}! ` : '¡Hola! ')
    .replaceAll('{conexion}', conexion ? conexion.trim() : '')
    .replaceAll('{link}', link)
    .replaceAll('{pregunta}', pregunta || '¿de dónde eres tú?')
    .replace(/[ \t]+/g, ' ')
    .replace(/ +\n/g, '\n')
    .replace(/\n +/g, '\n')
    .replace(/ ([,.!?])/g, '$1')
    .replace(/\s+([,.!?])(\s|$)/g, '$1$2')
    .trim();
  // Capitaliza solo si el texto empieza con minúscula tras un marcador
  // vacío; las minúsculas intencionales de plantilla se conservan porque
  // empiezan con palabra propia («oye», «mira», «listo»…).
  let vistos = 0;
  texto = texto.replace(/\p{Extended_Pictographic}/gu, (emoji) => {
    vistos++;
    return vistos <= 2 ? emoji : '';
  }).replace(/[ \t]+/g, ' ').replace(/ +\n/g, '\n').trim();
  return texto;
}

/**
 * Rotador en memoria del proceso: no repite el mismo molde de respuesta
 * pública dentro de una publicación si hay alternativas, ni la misma
 * pregunta a la misma persona. Un reinicio lo olvida (límite honesto).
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

/** DM de bienvenida (gate): corto y humano, sin link; botones en gate.mjs. */
export function mensajeBienvenida({ nombre = '', conexion = '', seed = '' } = {}) {
  const plantilla = MENSAJES_BIENVENIDA_DM[indiceDeterminista(seed, MENSAJES_BIENVENIDA_DM.length)];
  return rellenar(plantilla, { nombre, conexion });
}

/** DM de «aún no sigues»: amable, sin link. */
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
 * DM de desbloqueo: reacción corta + regalo con link + una pregunta
 * que no se le haya hecho antes a esta persona (rotador).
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
 * Continuidad por reglas, como amigo: reacciona primero, deja algo
 * útil y hace la siguiente pregunta. Máximo MAX_TURNOS_CONTINUIDAD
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
 * suena a humano antes de activar en producción. Incluye tres
 * respuestas públicas seguidas del mismo post para ver que no parecen
 * el mismo molde.
 */
export function simular() {
  const rotador = crearRotador();
  const lineas = [];
  const mostrar = (titulo, texto) => lineas.push(`\n— ${titulo} —\n${texto}`);

  const personas = [
    { nombre: 'Brenda', personaId: 'brenda', seed: 'comentario-1' },
    { nombre: 'Carlos', personaId: 'carlos', seed: 'comentario-2' },
    { nombre: '', personaId: 'anon', seed: 'comentario-3' },
  ];
  personas.forEach((persona, i) => {
    mostrar(`Respuesta pública ${i + 1} de 3, mismo post`,
      rotador.respuestaPublica({ ...persona, mediaId: 'reel-trabajo' }).texto);
  });
  mostrar('DM de bienvenida con botones (gate, sin link)',
    mensajeBienvenida({ nombre: 'Brenda', conexion: 'eso de querer aprender ya dice mucho de ti.', seed: 'brenda' })
      + '\n[Botones: Ver perfil · Ya te sigo 👍]');
  mostrar('DM si aún no sigue (sin link)',
    mensajeNoSigue({ nombre: 'Brenda', seed: 'brenda' }) + '\n[Botones: Ver perfil · Ya te sigo 👍]');
  mostrar('DM de desbloqueo (ya sigue: regalo + pregunta)',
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
