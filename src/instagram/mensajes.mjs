/**
 * KELO Instagram — biblioteca de mensajes humanos (editable por el fundador).
 *
 * Filosofía (orden del fundador, 2026-12-11): KELO no es una empresa ni un
 * robot que distribuye enlaces; es el amigo que sabe inglés, explica con
 * cariño y celebra tus avances. Cada comentario es una oportunidad de
 * iniciar una conversación y hacer sentir a la persona bienvenida a una
 * comunidad, no un cliente más en un embudo.
 *
 * Guía rápida (60 segundos):
 * - Este archivo es SOLO texto y reglas de conversación. Para cambiar el
 *   tono, edita las listas de abajo; la lógica de envío vive en gate.mjs.
 * - Respuesta pública = cariño (con nombre si se conoce) + confirmación
 *   del regalo + UNA pregunta fácil de responder.
 * - DM de bienvenida (gate): cálido, con botones «Ver perfil» / «Ya te
 *   sigo 👍» que añade gate.mjs. NUNCA lleva el link: el link solo sale
 *   en el DM de desbloqueo, tras confirmar que la persona sigue la cuenta.
 * - DM de desbloqueo: celebra, entrega el regalo y hace una pregunta de
 *   conexión. El regalo no depende de que responda la pregunta.
 * - Continuidad: si la persona responde (país, motivo, oficio, dificultad,
 *   nivel), `continuidad()` contesta con valor real (una frase útil) y una
 *   siguiente pregunta natural. Máximo 4 turnos automáticos y cierre
 *   cálido; si no responde, no se insiste.
 * - Sin IA de pago: componentes combinables + rotación determinista.
 *   `crearRotador()` evita repetir la misma respuesta dentro de una
 *   publicación y repetirle la misma pregunta a la misma persona
 *   (memoria del proceso; un reinicio la olvida, límite honesto).
 * - No se inventa nombre, país ni género: sin nombre claro se saluda sin
 *   nombre y las plantillas son neutras.
 * - Modo prueba sin enviar nada: node scripts/simular-instagram.mjs
 * - Pruebas: node --test tests/instagram-100-gate.test.mjs
 */

/** Frases robóticas prohibidas en todo mensaje saliente (orden del fundador). */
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
 * Preguntas fáciles de responder, por categoría. Nada de encuesta
 * comercial: son las que surgirían entre dos personas conociéndose.
 * Máximo una por mensaje.
 */
export const PREGUNTAS_POR_CATEGORIA = {
  conocernos: [
    '¿De qué país eres? Me encanta conocer a las personas que aprenden conmigo',
    '¿Desde dónde me estás viendo?',
    '¿Cómo empezaste a interesarte por el inglés?',
    '¿En qué ciudad estás viviendo ahora?',
    '¿Llevas mucho tiempo fuera de tu país o llegaste hace poco?',
    '¿Quién te animó a aprender inglés?',
    '¿Aprendes inglés solo o con alguien de tu familia?',
    '¿Qué es lo que más extrañas de tu tierra?',
    '¿Cuál es tu comida favorita de tu país?',
    '¿Me ves desde el trabajo, desde casa o en el camino?',
    '¿Tienes hijos en la escuela aquí? A veces ellos son los mejores maestros',
    '¿Qué música escuchas cuando quieres practicar inglés sin darte cuenta?',
    '¿Cuál fue la primera palabra en inglés que aprendiste?',
    '¿Hay alguien en tu familia que ya hable inglés y te ayude?',
  ],
  suenos: [
    'Si mañana despertaras hablando inglés, ¿qué sería lo primero que harías?',
    '¿A qué país te gustaría viajar hablando inglés?',
    '¿Qué cambiaría en tu vida si dominaras el inglés?',
    '¿Qué trabajo te gustaría tener cuando hables inglés con confianza?',
    '¿A quién te gustaría sorprender hablando inglés?',
    '¿Qué es lo primero que te gustaría aprender a decir?',
    '¿Cuál película verías primero en inglés sin subtítulos?',
    'Si pudieras pedir un deseo para tu inglés, ¿cuál sería?',
    '¿Qué lugar de Estados Unidos sueñas con visitar hablando inglés?',
    '¿Te gustaría estudiar algo nuevo cuando domines el idioma?',
    '¿Qué conversación sueñas con tener en inglés algún día?',
    '¿Cómo te sentirías el día que entiendas todo en tu trabajo?',
    '¿Qué puerta sientes que el inglés te va a abrir?',
    '¿Hay algún sueño que llevas guardado esperando por el inglés?',
  ],
  dificultades: [
    '¿Qué es lo que más se te dificulta del inglés? Quizás pueda preparar un video para ayudarte',
    '¿Entiendes inglés, pero te cuesta hablarlo?',
    '¿Te da vergüenza equivocarte cuando hablas?',
    '¿Qué palabra nunca consigues pronunciar bien?',
    '¿Te pasa que entiendes todo pero al responder te quedas en blanco?',
    '¿Qué te cuesta más: escuchar, hablar o leer en inglés?',
    '¿Hay alguna frase que necesitas decir en tu trabajo y todavía no sabes cómo?',
    '¿Cuánto tiempo llevas intentando aprender inglés?',
    '¿Estás empezando desde cero o ya sabes un poquito?',
    '¿Qué fue lo que más te frustró cuando empezaste con el inglés?',
    '¿Te cuesta más el inglés del trabajo o el de la calle?',
    '¿Hay algún sonido del inglés que se te hace imposible?',
    '¿Prefieres aprender con videos cortos o practicando en voz alta?',
    '¿Qué tema te gustaría que te explicara despacito, paso a paso?',
  ],
  amistad: [
    '¿Aprendemos inglés juntos?',
    '¿Qué te gustaría que te enseñara en el próximo video?',
    '¿Te animas a practicar conmigo?',
    '¿Te gustaría que practiquemos una frase nueva cada semana?',
    '¿Quieres que te corrija con cariño cuando practiques por aquí?',
    '¿Te unes a nuestra familia KELO para aprender sin miedo?',
    '¿Practicamos tu primera frase juntos hoy?',
    '¿Qué frase quieres dominar esta semana? La practicamos entre los dos',
    '¿Te gustaría conocer a más latinos que están aprendiendo como tú?',
    '¿Me ayudas a elegir el tema del próximo video?',
    '¿Quieres que celebremos juntos tu primer avance en inglés?',
    '¿Te animas a decir tu primera frase en voz alta hoy?',
    '¿Seguimos hablando por aquí mientras aprendes?',
    '¿Quieres que dentro de un tiempo hablemos por aquí, pero en inglés?',
  ],
};

/** Lista plana de preguntas con su categoría (56). */
export const PREGUNTAS = Object.entries(PREGUNTAS_POR_CATEGORIA)
  .flatMap(([categoria, textos]) => textos.map((texto) => ({ categoria, texto })));

/**
 * Aperturas públicas cariñosas. {nombre} se reemplaza por «¡Brenda! » o
 * desaparece si no conocemos el nombre. Sin género inventado.
 */
export const APERTURAS_PUBLICAS = [
  '{nombre}❤️ ¡Qué alegría tenerte por aquí!',
  '{nombre}🫂 ¡Ya eres parte de la familia KELO!',
  '{nombre}❤️ ¡Bienvenido a esta casa!',
  '{nombre}🤝 ¡Tenemos una misión juntos: que aprendas inglés!',
  '{nombre}❤️ ¡Un abrazo enorme!',
  '{nombre}😂❤️ ¡Espero que dentro de un tiempo volvamos a hablar por aquí, pero en inglés!',
  '{nombre}❤️ ¡Qué bonito verte aprendiendo!',
  '{nombre}🫂 ¡Aquí nadie aprende solo!',
  '{nombre}❤️ ¡Me encanta tu energía!',
  '{nombre}🤝 ¡Vamos a lograrlo juntos, paso a paso!',
  '{nombre}❤️ ¡Qué bueno que llegaste!',
  '{nombre}❤️ ¡Esta comunidad crece contigo!',
  '{nombre}🫂 ¡Aquí se aprende sin miedo a equivocarse!',
  '{nombre}❤️ ¡Tu inglés empieza hoy y yo te acompaño!',
  '{nombre}❤️ ¡Qué alegría sumar una persona más a la familia!',
  '{nombre}🤝 ¡Cuenta conmigo en este camino!',
  '{nombre}❤️ ¡Me hace feliz verte por aquí!',
  '{nombre}🫂 ¡Un abrazo de bienvenida!',
  '{nombre}❤️ ¡Vamos a celebrar cada avance tuyo!',
  '{nombre}❤️ ¡Qué valiente dar este primer paso!',
  '{nombre}🤝 ¡Juntos es más fácil, ya verás!',
  '{nombre}❤️ ¡Aquí tu esfuerzo vale muchísimo!',
  '{nombre}🫂 ¡Bienvenido a aprender entre amigos!',
  '{nombre}❤️ ¡Me encanta que quieras salir adelante!',
  '{nombre}❤️ ¡Hoy es un buen día para empezar!',
  '{nombre}🤝 ¡Tu futuro en inglés empieza con este paso!',
  '{nombre}❤️ ¡Qué gusto conocerte!',
  '{nombre}🫂 ¡Aquí te esperamos siempre con cariño!',
  '{nombre}❤️ ¡Vamos a reírnos y aprender mucho!',
  '{nombre}❤️ ¡Tu constancia va a dar frutos!',
  '{nombre}🤝 ¡Estoy contigo en cada frase nueva!',
  '{nombre}❤️ ¡Qué bonito es aprender en comunidad!',
  '{nombre}🫂 ¡Siéntete en casa!',
  '{nombre}❤️ ¡Este es tu espacio para practicar sin pena!',
  '{nombre}❤️ ¡Me alegra muchísimo tu visita!',
  '{nombre}🤝 ¡A echarle ganas, que sí se puede!',
];

/** Confirmación del regalo: solo se usa si el DM realmente salió. */
export const CONFIRMACIONES_REGALO = [
  'Ya te envié tu regalito 🎁',
  'Te mandé tu regalo con mucho cariño 🎁',
  'Tu regalito ya va en camino 🎁',
  'Ya tienes tu regalo esperándote 🎁',
  'Te preparé un regalito y ya te lo envié 🎁',
  'Tu libro ya es tuyo, te lo acabo de enviar 🎁',
  'Ya te dejé tu regalito listo 🎁',
  'Te envié el libro con todo el cariño 🎁',
  'Tu regalo ya salió para ti 🎁',
  'Ya te mandé el libro para que empieces hoy 🎁',
  'Te dejé tu regalito guardado 🎁',
  'Tu libro va con un abrazo incluido 🎁',
  'Ya te envié el regalo que te prometí 🎁',
  'Te mandé tu libro, disfrútalo mucho 🎁',
  'Tu regalito ya te está esperando 🎁',
  'Ya va tu libro en camino 🎁',
  'Te envié tu regalo para aprender sin miedo 🎁',
  'Tu libro ya está contigo 🎁',
];

/**
 * Biblioteca de respuestas públicas: combinaciones coherentes de
 * apertura + confirmación + pregunta (144). El motor elige componentes
 * con el rotador; esta lista es el catálogo revisable por el fundador.
 */
export const RESPUESTAS_PUBLICAS = Array.from({ length: 144 }, (_, i) => {
  const apertura = APERTURAS_PUBLICAS[i % APERTURAS_PUBLICAS.length];
  const confirmacion = CONFIRMACIONES_REGALO[(i * 5) % CONFIRMACIONES_REGALO.length];
  const pregunta = PREGUNTAS[(i * 7) % PREGUNTAS.length].texto;
  return `${apertura} ${confirmacion}. ${pregunta}`;
});

/**
 * Aperturas del DM de bienvenida (gate). {saludo} = «¡Hola, Brenda! ❤️ »
 * o «¡Hola! ❤️ ». {conexion} = una línea desde una señal explícita
 * (oficio/país/tema/tono) o una línea cálida genérica.
 */
export const APERTURAS_DM = [
  '{saludo}Qué alegría que estés aquí. {conexion}',
  '{saludo}Me encanta que quieras aprender inglés. {conexion}',
  '{saludo}Bienvenido a la familia KELO. {conexion}',
  '{saludo}Qué bonito verte dando este paso. {conexion}',
  '{saludo}Aquí vas a aprender sin miedo a equivocarte. {conexion}',
  '{saludo}Me alegra muchísimo conocerte. {conexion}',
  '{saludo}Este es tu espacio para practicar con calma. {conexion}',
  '{saludo}Qué buena energía traes. {conexion}',
  '{saludo}Vamos a aprender juntos, paso a paso. {conexion}',
  '{saludo}Me hace feliz que estés aquí. {conexion}',
  '{saludo}Tu esfuerzo ya merece celebración. {conexion}',
  '{saludo}Aquí nadie te juzga, aquí te acompañamos. {conexion}',
  '{saludo}Qué valiente empezar, en serio. {conexion}',
  '{saludo}Siéntete en casa desde ya. {conexion}',
  '{saludo}Me encanta sumar personas como tú a la comunidad. {conexion}',
  '{saludo}Tu inglés va a crecer con práctica y cariño. {conexion}',
  '{saludo}Qué gusto saludarte por aquí. {conexion}',
  '{saludo}Estás en el lugar correcto para aprender sin pena. {conexion}',
  '{saludo}Me alegra que confíes en nosotros. {conexion}',
  '{saludo}Cada frase nueva te acerca a tus metas. {conexion}',
  '{saludo}Qué bonito es aprender en comunidad. {conexion}',
  '{saludo}Aquí celebramos hasta el avance más pequeño. {conexion}',
  '{saludo}Tu constancia va a dar frutos, ya verás. {conexion}',
  '{saludo}Me encanta tu decisión de salir adelante. {conexion}',
  '{saludo}Un abrazo de bienvenida. {conexion}',
];

/** Cierres del DM de bienvenida: piden seguir y tocar el botón, con cariño. */
export const CIERRES_GATE = [
  'Te preparé tu regalito 🎁 Solo sígueme y toca «Ya te sigo» y te lo paso por aquí.',
  'Tu libro ya está listo 🎁 Sígueme, toca «Ya te sigo» y te lo envío de una vez.',
  'Quiero regalarte «El código del inglés» 🎁 Sígueme y pulsa «Ya te sigo» para pasártelo.',
  'Tu regalito te espera 🎁 Solo falta que me sigas y toques «Ya te sigo».',
  'Te aparté tu libro con cariño 🎁 Sígueme y toca «Ya te sigo» y es tuyo.',
  'El regalo ya está envuelto 🎁 Sígueme primero y toca «Ya te sigo» para abrirlo.',
  'Quiero que tengas tu libro hoy 🎁 Sígueme y pulsa «Ya te sigo» y te lo mando.',
  'Tu regalito está a un toque 🎁 Sígueme y toca «Ya te sigo» y celebramos juntos.',
  'Te guardé «El código del inglés» 🎁 Solo sígueme y toca «Ya te sigo».',
  'Tu libro te espera con un abrazo 🎁 Sígueme y toca «Ya te sigo» para recibirlo.',
];

/** DM de bienvenida completos (50 combinaciones apertura + cierre). */
export const MENSAJES_BIENVENIDA_DM = Array.from({ length: 50 }, (_, i) =>
  `${APERTURAS_DM[i % APERTURAS_DM.length]} ${CIERRES_GATE[(i * 3) % CIERRES_GATE.length]}`);

/** Celebraciones del desbloqueo: ya sigue, ya es de la casa. */
export const CELEBRACIONES_DESBLOQUEO = [
  '{saludo}¡Ya eres de la casa!',
  '{saludo}¡Qué alegría, ya somos familia KELO!',
  '{saludo}¡Eso! Me encanta tenerte aquí.',
  '{saludo}¡Bienvenido oficialmente a la comunidad!',
  '{saludo}¡Qué bonito, ya estamos juntos en esto!',
  '{saludo}¡Celebremos este primer paso!',
  '{saludo}¡Ya empezamos nuestro camino juntos!',
  '{saludo}¡Me hace feliz que estés aquí!',
  '{saludo}¡Un abrazo enorme de bienvenida!',
  '{saludo}¡Qué bueno verte en la familia!',
  '{saludo}¡Hoy empieza algo bonito para tu inglés!',
  '{saludo}¡Ya tienes tu lugar en esta comunidad!',
  '{saludo}¡Me encanta tu energía!',
  '{saludo}¡Vamos a aprender mucho juntos!',
  '{saludo}¡Qué alegría saludarte ya como familia!',
  '{saludo}¡Este es solo el comienzo!',
];

/** Entrega del regalo en el desbloqueo. {link} solo aquí, nunca en el gate. */
export const ENTREGAS_REGALO = [
  'Aquí tienes tu regalito 🎁 {link} Ábrelo hoy, deja tu nombre y correo, y únete al grupo de estudiantes que indica la página para descargarlo.',
  'Tu libro ya es tuyo 🎁 {link} Entra hoy, regístrate con nombre y correo y descárgalo desde el grupo de estudiantes.',
  'Te dejo «El código del inglés» con mucho cariño 🎁 {link} Ábrelo hoy y sigue el paso del grupo para bajarlo y practicar con nosotros.',
  'Aquí va tu regalo 🎁 {link} Deja tu nombre y correo y únete al grupo que indica la página para descargarlo hoy.',
  'Tu regalito está listo 🎁 {link} Ábrelo con calma hoy y entra al grupo de estudiantes para descargarlo.',
  'Este libro es para ti 🎁 {link} Regístrate con nombre y correo y descárgalo desde el grupo, donde practicamos juntos.',
  'Aquí tienes el libro que te prometí 🎁 {link} Ábrelo hoy, deja tus datos y únete al grupo de estudiantes.',
  'Tu regalo llegó 🎁 {link} Entra hoy, deja tu nombre y correo, y descárgalo desde el grupo para empezar a practicar.',
];

/** DM de desbloqueo completos (48): celebración + regalo + pregunta. */
export const MENSAJES_DESBLOQUEO_DM = Array.from({ length: 48 }, (_, i) => {
  const celebracion = CELEBRACIONES_DESBLOQUEO[i % CELEBRACIONES_DESBLOQUEO.length];
  const entrega = ENTREGAS_REGALO[(i * 3) % ENTREGAS_REGALO.length];
  const pregunta = PREGUNTAS[(i * 11) % PREGUNTAS.length].texto;
  return `${celebracion} ${entrega} Por cierto, tengo curiosidad por conocerte un poquito mejor. ${pregunta}`;
});

/** Aún no sigue: amable, sin regaño, con los botones que añade gate.mjs. */
export const MENSAJES_NO_SIGUE = [
  '{saludo}Casi, casi ❤️ Todavía no me apareces en la familia: toca «Ver perfil», sígueme y luego «Ya te sigo» y te paso tu regalito.',
  '{saludo}Ya casi lo tienes 🫂 Solo falta que me sigas; cuando lo hagas, toca «Ya te sigo» y te mando tu libro.',
  '{saludo}Sin prisa, aquí te espero ❤️ Sígueme desde «Ver perfil» y vuelve a tocar «Ya te sigo» para recibir tu regalo.',
  '{saludo}Me falta verte en la comunidad ❤️ Sígueme y pulsa «Ya te sigo» otra vez, y tu regalito es tuyo.',
  '{saludo}Estás a un pasito 🫂 Sígueme y toca «Ya te sigo» y celebramos con tu libro.',
  '{saludo}Tu regalito sigue guardado para ti 🎁 Solo sígueme y toca «Ya te sigo».',
  '{saludo}Quiero darte la bienvenida como se debe ❤️ Sígueme y pulsa «Ya te sigo».',
  '{saludo}No te preocupes, a veces Instagram tarda ❤️ Confirma que me sigues y toca «Ya te sigo» otra vez.',
  '{saludo}Ya quiero verte en la familia KELO 🫂 Sígueme desde «Ver perfil» y toca «Ya te sigo».',
  '{saludo}Tu libro te espera con cariño 🎁 Sígueme y toca «Ya te sigo» para abrirlo.',
  '{saludo}Casi eres de la casa ❤️ Solo sígueme y pulsa «Ya te sigo».',
  '{saludo}Aquí sigo esperándote 🫂 Sígueme y toca «Ya te sigo» y te paso tu regalo.',
];

/** No se pudo verificar el seguimiento: fail-closed, sin link, con cariño. */
export const MENSAJES_REINTENTO = [
  '{saludo}Instagram no me dejó confirmar todavía, pero no te preocupes ❤️ Confírmalo en mi perfil y escríbeme «Ya te sigo» por aquí y te paso tu regalito.',
  '{saludo}Algo se trabó al verificar, cosas de Instagram 😂 Confirma que me sigues y mándame «Ya te sigo» por este chat para recibir tu libro.',
  '{saludo}No pude ver tu seguimiento en este momento ❤️ Revisa mi perfil y escríbeme «Ya te sigo» y lo intentamos otra vez.',
  '{saludo}La verificación se quedó pensando 😂 Confírmalo en mi perfil y dime «Ya te sigo» por aquí.',
  '{saludo}Quiero pasarte tu regalito ya 🎁 Confirma que me sigues y escríbeme «Ya te sigo» para verificarlo de nuevo.',
  '{saludo}Instagram está lento hoy ❤️ Confírmalo en mi perfil y mándame «Ya te sigo» por este chat.',
  '{saludo}Casi lo logramos 🫂 Revisa que me sigues y escríbeme «Ya te sigo» y te paso tu libro.',
  '{saludo}No te dejo sin tu regalo 🎁 Confirma tu seguimiento en mi perfil y dime «Ya te sigo».',
];

/**
 * Continuidad: países latinos comunes con su bandera. Solo se usa cuando
 * la persona lo dice; jamás se infiere.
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

/** Motivos para aprender: respuesta con valor y siguiente pregunta. */
export const MOTIVOS = [
  { claves: ['trabajo', 'empleo', 'chamba', 'job'], tipo: 'trabajo',
    respuesta: 'Entonces vamos a enfocarnos en inglés que realmente puedas utilizar trabajando. ¿A qué te dedicas?' },
  { claves: ['viaje', 'viajar', 'vacaciones', 'turismo'], tipo: 'viaje',
    respuesta: '¡Qué bonito! Para viajar, una frase que te salva en cualquier lugar es “Where is the bathroom?”, que significa “¿Dónde está el baño?”. ¿A qué país sueñas con viajar?' },
  { claves: ['familia', 'hijos', 'hijo', 'hija', 'escuela'], tipo: 'familia',
    respuesta: 'Eso dice mucho de ti ❤️ Una frase hermosa para la familia es “I am so proud of you”, que significa “Estoy muy orgulloso de ti”. ¿Tus hijos ya hablan inglés?' },
  { claves: ['gusto', 'gusta', 'quiero aprender', 'sueno', 'meta'], tipo: 'gusto',
    respuesta: 'Me encanta esa actitud ❤️ Cuando se aprende por gusto, se llega lejos. ¿Estás empezando desde cero o ya sabes un poquito?' },
  { claves: ['negocio', 'emprend', 'clientes', 'vender'], tipo: 'negocio',
    respuesta: '¡Eso! Con inglés tu negocio puede crecer muchísimo. Una frase clave es “How can I help you?”, que significa “¿Cómo puedo ayudarte?”. ¿Qué vendes o qué servicio ofreces?' },
  { claves: ['estudiar', 'estudio', 'universidad', 'escuela', 'curso'], tipo: 'estudio',
    respuesta: 'Qué buena meta ❤️ Una frase que te va a servir estudiando es “Could you repeat that, please?”, que significa “¿Podría repetir eso, por favor?”. ¿Qué te gustaría estudiar?' },
];

/** Oficios comunes con una frase útil en inglés para cada uno. */
export const OFICIOS = [
  { claves: ['restaurante', 'cocina', 'cocinero', 'cocinera', 'mesero', 'mesera', 'chef'], oficio: 'restaurante',
    respuesta: '¡Perfecto! Una frase que te puede servir muchísimo es “How can I help you?”, que significa “¿Cómo puedo ayudarte?”. ❤️' },
  { claves: ['construccion', 'albanil', 'obrero', 'obra'], oficio: 'construcción',
    respuesta: '¡Respeto total por ese trabajo! 💪 Una frase clave en la obra es “Where do you want this?”, que significa “¿Dónde quiere esto?”.' },
  { claves: ['limpieza', 'limpiar', 'housekeeping'], oficio: 'limpieza',
    respuesta: 'Tu trabajo vale muchísimo ❤️ Una frase que te ayuda con clientes es “I will take care of it”, que significa “Yo me encargo de eso”.' },
  { claves: ['delivery', 'repartidor', 'reparto', 'doordash', 'uber eats'], oficio: 'delivery',
    respuesta: '¡A darle! Una frase que te salva en cada entrega es “I am outside”, que significa “Estoy afuera”.' },
  { claves: ['tienda', 'cajero', 'cajera', 'ventas', 'vendedor', 'vendedora'], oficio: 'tienda',
    respuesta: '¡Perfecto! Una frase de oro en una tienda es “Let me check for you”, que significa “Déjeme verificar para usted”.' },
  { claves: ['salud', 'enfermera', 'enfermero', 'hospital', 'clinica', 'cuidado', 'cuidadora', 'cuidador'], oficio: 'salud',
    respuesta: 'Qué trabajo tan humano ❤️ Una frase que da confianza es “How are you feeling today?”, que significa “¿Cómo se siente hoy?”.' },
  { claves: ['transporte', 'conductor', 'chofer', 'taxi', 'uber', 'camionero', 'driver'], oficio: 'transporte',
    respuesta: '¡Buena ruta! Una frase clave manejando es “Where are you going?”, que significa “¿Hacia dónde va?”.' },
  { claves: ['barbero', 'barberia', 'peluqueria', 'salon', 'unas', 'manicurista'], oficio: 'belleza',
    respuesta: '¡Eso! Con clientes en inglés creces rapidísimo. Una frase clave es “How would you like it?”, que significa “¿Cómo lo quiere?”.' },
  { claves: ['almacen', 'warehouse', 'fabrica', 'empacador'], oficio: 'almacén',
    respuesta: '¡A echarle ganas! Una frase útil ahí es “I need help with this”, que significa “Necesito ayuda con esto”.' },
  { claves: ['seguridad', 'guardia', 'security'], oficio: 'seguridad',
    respuesta: 'Trabajo de mucha responsabilidad 💪 Una frase clave es “Can I help you?”, que significa “¿Puedo ayudarle?”.' },
  { claves: ['mecanico', 'electricista', 'plomero', 'carpintero', 'pintor', 'soldador'], oficio: 'oficio técnico',
    respuesta: '¡Manos que valen oro! Una frase que te abre clientes es “I can fix it”, que significa “Yo puedo repararlo”.' },
  { claves: ['musica', 'musico', 'cantante', 'baterista', 'dj'], oficio: 'música',
    respuesta: '¡Qué bonito! En la música el inglés conecta mundos. Una frase para tu público es “Thank you for coming”, que significa “Gracias por venir”.' },
  { claves: ['maestra', 'maestro', 'profesor', 'profesora', 'docente'], oficio: 'enseñanza',
    respuesta: 'Enseñar es de lo más bonito que hay ❤️ Una frase para tus alumnos es “Great job!”, que significa “¡Buen trabajo!”.' },
  { claves: ['oficina', 'administrativo', 'administrativa', 'secretaria', 'secretario'], oficio: 'oficina',
    respuesta: '¡Perfecto! Una frase de oficina que usarás diario es “Let me check my schedule”, que significa “Déjeme revisar mi horario”.' },
];

/** Dificultades frecuentes: consejo con cariño y frase para practicar. */
export const DIFICULTADES = [
  { claves: ['verguenza', 'pena', 'miedo', 'timido', 'timida'], tipo: 'vergüenza',
    respuesta: 'Te entiendo perfecto, a todos nos pasó ❤️ Aquí equivocarse es parte del camino, nadie te juzga. ¿Practicamos tu primera frase juntos, sin pena?' },
  { claves: ['pronunciar', 'pronunciacion', 'suena mal', 'no me entienden'], tipo: 'pronunciación',
    respuesta: 'La pronunciación se suelta practicando en voz alta, poquito a poco ❤️ ¿Qué palabra es la que más se te enreda?' },
  { claves: ['entiendo pero no hablo', 'entiendo pero', 'no puedo hablar', 'me quedo en blanco'], tipo: 'entender sin hablar',
    respuesta: 'Eso es más común de lo que crees: entender ya es la mitad del camino ❤️ Ahora toca soltar la lengua con frases cortitas. ¿Te animas a practicar una hoy?' },
  { claves: ['no entiendo', 'no comprendo', 'hablan muy rapido', 'muy rapido'], tipo: 'comprensión',
    respuesta: 'Cuando hablan rápido se siente imposible, lo sé ❤️ Una frase que te salva es “Could you speak slowly, please?”, que significa “¿Podría hablar despacio, por favor?”.' },
  { claves: ['gramatica', 'verbos', 'tiempos'], tipo: 'gramática',
    respuesta: 'Olvídate de la gramática complicada por ahora ❤️ Aquí aprendemos piezas que sí usas en la calle y el trabajo. ¿Empezamos con una frase de tu día a día?' },
  { claves: ['memoria', 'se me olvida', 'olvido todo'], tipo: 'memoria',
    respuesta: 'A todos se nos olvida al principio ❤️ Por eso practicamos poquito cada día, como un juego. ¿Te gustaría una frase nueva cada semana?' },
  { claves: ['edad', 'muy viejo', 'muy vieja', 'ya estoy grande'], tipo: 'edad',
    respuesta: 'Nunca es tarde, en serio ❤️ He visto personas aprender a cualquier edad con constancia y cariño. ¿Empezamos despacito, a tu ritmo?' },
  { claves: ['tiempo', 'no tengo tiempo', 'trabajo mucho'], tipo: 'tiempo',
    respuesta: 'Te creo, la vida aquí es corrida ❤️ Por eso nuestros videos son cortitos: 10 minutos al día hacen la diferencia. ¿Te animas a intentarlo esta semana?' },
];

/** Nivel declarado: cero o un poquito, siempre celebrando. */
export const NIVELES = [
  { claves: ['desde cero', 'cero', 'nada', 'no se nada', 'principiante'], tipo: 'cero',
    respuesta: 'Perfecto, empezar desde cero con nosotros es lo mejor ❤️ Tu primera pieza es “I need”, que significa “Yo necesito”: I need water, I need help. ¿La repetimos juntos en voz alta?' },
  { claves: ['un poquito', 'un poco', 'algo', 'basico', 'mas o menos'], tipo: 'un poco',
    respuesta: '¡Eso ya es ventaja! ❤️ Con lo que sabes y práctica diaria vas a soltarte rapidísimo. ¿Qué frase te gustaría dominar esta semana?' },
  { claves: ['intermedio', 'me defiendo', 'ya hablo algo'], tipo: 'intermedio',
    respuesta: '¡Qué bueno, ya te defiendes! 💪 Ahora toca ganar confianza y vocabulario de tu vida real. ¿En qué situaciones sientes que te trabas?' },
];

/** Cierre cálido tras el máximo de turnos automáticos: sin insistir. */
export const CIERRES_CONVERSACION = [
  'Me encantó conocerte un poquito ❤️ Sigue practicando con los videos y en el grupo de estudiantes, que ahí nos vemos. ¡Un abrazo enorme!',
  'Qué bonita conversación 🫂 Te dejo practicar con tu libro y nos seguimos viendo en los videos. ¡Vas a lograrlo!',
  'Gracias por abrirme tu corazón un ratito ❤️ Practica tu frase de hoy y nos vemos en la comunidad. ¡Un abrazo!',
  'Me voy feliz de haberte conocido ❤️ Sigue con tu libro y en los comentarios nos seguimos hablando, ojalá pronto en inglés 😂',
  'Ha sido un gusto enorme 🫂 Practica poquito cada día y celebra cada avance. ¡Aquí siempre tienes tu casa!',
  'Te dejo con tu regalito y mucha energía bonita ❤️ Nos vemos en los videos y en el grupo. ¡A echarle ganas!',
];

/** Honestidad si preguntan si es un robot: asistente de KELO, con cariño. */
export const RESPUESTAS_ROBOT = [
  'Te hablo con honestidad ❤️ Soy el asistente de KELO, el que ayuda a Kelffren a responder a la comunidad para que nadie se quede esperando. Él lee los comentarios y prepara los videos pensando en ustedes. ¿Seguimos practicando juntos?',
  'Buena pregunta, y te respondo de frente ❤️ Soy el asistente de KELO; Kelffren me dejó encargado de darte la bienvenida y tu regalito. Él está detrás de cada video y de esta comunidad. ¿Aprendemos juntos?',
  'Sin mentiras: soy el asistente de KELO 🫂 Kelffren no alcanza a responder a todos al instante y por eso existo, para que te sientas acompañado desde el primer momento. ¿Practicamos tu primera frase?',
];

/** Si el texto no encaja en ninguna regla: reconocer y pregunta fácil. */
export const RESPUESTAS_GENERALES = [
  'Me encanta leerte ❤️ Cuéntame, ¿de qué país eres?',
  'Qué bonito que me escribas 🫂 ¿Estás empezando desde cero o ya sabes un poquito de inglés?',
  'Te leo con cariño ❤️ ¿Qué es lo que más se te dificulta del inglés?',
  'Me alegra esta conversación ❤️ ¿Desde dónde me estás viendo?',
  'Qué bueno tenerte por aquí 🫂 ¿Aprendemos inglés juntos?',
  'Me encanta conocerte ❤️ Si mañana despertaras hablando inglés, ¿qué sería lo primero que harías?',
  'Te leo y te acompaño ❤️ ¿Cuánto tiempo llevas intentando aprender inglés?',
  'Qué alegría hablar contigo 🫂 ¿Qué te gustaría que te enseñara en el próximo video?',
];

/** Total de continuaciones disponibles (países+motivos+oficios+…). */
export const TOTAL_CONTINUACIONES =
  PAISES.length + MOTIVOS.length + OFICIOS.length + DIFICULTADES.length +
  NIVELES.length + CIERRES_CONVERSACION.length + RESPUESTAS_ROBOT.length +
  RESPUESTAS_GENERALES.length;

/** Máximo de turnos automáticos de continuidad por conversación. */
export const MAX_TURNOS_CONTINUIDAD = 4;

/**
 * Rellena marcadores y limita emojis a 2. {nombre} → «¡Brenda! » o '';
 * {saludo} → «¡Hola, Brenda! ❤️ » o «¡Hola! ❤️ »; {conexion} y {link}
 * según contexto.
 */
export function rellenar(plantilla, { nombre = '', conexion = '', link = '' } = {}) {
  const limpio = String(nombre).startsWith('@') ? String(nombre) : nombreVisible(nombre);
  let texto = String(plantilla)
    .replaceAll('{nombre}', limpio ? `¡${limpio}! ` : '')
    .replaceAll('{saludo}', limpio ? `¡Hola, ${limpio}! ❤️ ` : '¡Hola! ❤️ ')
    .replaceAll('{conexion}', conexion ? conexion.trim() + ' ' : '')
    .replaceAll('{link}', link)
    .replace(/\s+/g, ' ')
    .trim();
  // Máximo dos emojis por mensaje: conserva los dos primeros.
  let vistos = 0;
  texto = texto.replace(/\p{Extended_Pictographic}/gu, (emoji) => {
    vistos++;
    return vistos <= 2 ? emoji : '';
  }).replace(/\s+/g, ' ').trim();
  return texto;
}

/**
 * Rotador inteligente en memoria del proceso: no repite la misma
 * respuesta pública dentro de una publicación si hay alternativas, ni
 * la misma pregunta a la misma persona en interacciones posteriores.
 * Un reinicio del servidor olvida esta memoria (límite honesto).
 */
export function crearRotador() {
  const usadasPorMedia = new Map(); // mediaId -> Set de claves apertura|confirmacion|pregunta
  const preguntasPorPersona = new Map(); // personaId -> Set de índices de pregunta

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
     * Respuesta pública completa sin repetir combinación en la misma
     * publicación. Contexto: {nombre, mediaId, personaId, seed}.
     */
    respuestaPublica({ nombre = '', mediaId = '', personaId = '', seed = '' } = {}) {
      const claveMedia = String(mediaId || 'sin-media');
      const usadas = usadasPorMedia.get(claveMedia) || new Set();
      let apertura = indiceDeterminista(seed + ':apertura', APERTURAS_PUBLICAS.length);
      let confirmacion = indiceDeterminista(seed + ':regalo', CONFIRMACIONES_REGALO.length);
      const pregunta = this.elegirPregunta(personaId || seed, seed + ':pregunta');
      // Avanza la apertura hasta una combinación no usada en esta publicación.
      for (let intento = 0; intento < APERTURAS_PUBLICAS.length; intento++) {
        const clave = `${apertura}|${confirmacion}|${pregunta.indice}`;
        if (!usadas.has(clave)) { usadas.add(clave); break; }
        apertura = (apertura + 1) % APERTURAS_PUBLICAS.length;
        if (intento === APERTURAS_PUBLICAS.length - 1) usadas.add(clave);
      }
      usadasPorMedia.set(claveMedia, usadas);
      const texto = rellenar(
        `${APERTURAS_PUBLICAS[apertura]} ${CONFIRMACIONES_REGALO[confirmacion]}. ${pregunta.texto}`,
        { nombre },
      );
      return { texto, pregunta: pregunta.texto, categoria: pregunta.categoria };
    },
  };
}

/** DM de bienvenida (gate): cálido, sin link; los botones los añade gate.mjs. */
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
 * DM de desbloqueo: celebración + regalo con link + una pregunta de
 * conexión que no se le haya hecho antes a esta persona (rotador).
 */
export function mensajeDesbloqueo({ nombre = '', link = '', seed = '', personaId = '', rotador = null } = {}) {
  const celebracion = CELEBRACIONES_DESBLOQUEO[indiceDeterminista(seed + ':celebra', CELEBRACIONES_DESBLOQUEO.length)];
  const entrega = ENTREGAS_REGALO[indiceDeterminista(seed + ':entrega', ENTREGAS_REGALO.length)];
  const pregunta = rotador
    ? rotador.elegirPregunta(personaId || seed, seed + ':desbloqueo').texto
    : PREGUNTAS[indiceDeterminista(seed + ':pregunta', PREGUNTAS.length)].texto;
  return rellenar(
    `${celebracion} ${entrega} Por cierto, tengo curiosidad por conocerte un poquito mejor. ${pregunta}`,
    { nombre, link },
  );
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
 * Continuidad de la conversación por reglas, con valor real.
 * Entrada: texto de la persona y estado previo. Salida: {respuesta,
 * estado} o null si la conversación ya cerró (no insistir).
 * Máximo MAX_TURNOS_CONTINUIDAD respuestas automáticas; la última es
 * el cierre cálido. Una sola pregunta por respuesta.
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
    return cerrarSiToca(
      `¡Un abrazo hasta ${pais.pais}! ${pais.bandera}❤️ ¿Estás aprendiendo inglés por trabajo o porque siempre has querido hablarlo?`,
      'motivo',
    );
  }

  const oficio = buscarEn(OFICIOS, limpio);
  if (oficio) {
    nuevo.oficio = oficio.oficio;
    return cerrarSiToca(
      `${oficio.respuesta} ¿Quieres que practiquemos una frase de tu trabajo cada semana?`,
      'practica',
    );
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
 * Simulación sin enviar nada: ejemplos para que el fundador revise el
 * tono antes de activar en producción. Devuelve texto en español.
 */
export function simular() {
  const rotador = crearRotador();
  const lineas = [];
  const mostrar = (titulo, texto) => lineas.push(`\n— ${titulo} —\n${texto}`);

  mostrar('Respuesta pública (con nombre, reel de trabajo)',
    rotador.respuestaPublica({ nombre: 'Brenda', mediaId: 'reel-trabajo', personaId: 'brenda', seed: 'comentario-1' }).texto);
  mostrar('Respuesta pública (sin nombre conocido)',
    rotador.respuestaPublica({ mediaId: 'reel-trabajo', personaId: 'anon', seed: 'comentario-2' }).texto);
  mostrar('Respuesta pública (otra persona, mismo reel: no se repite)',
    rotador.respuestaPublica({ nombre: 'Carlos', mediaId: 'reel-trabajo', personaId: 'carlos', seed: 'comentario-3' }).texto);
  mostrar('DM de bienvenida con botones (gate, sin link)',
    mensajeBienvenida({ nombre: 'Brenda', conexion: 'Aprender inglés aquí cambia el juego, paso a paso.', seed: 'brenda' })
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
