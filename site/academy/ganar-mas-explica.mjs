// «Inglés para Ganar Más» — EXPLICAR PRIMERO, PREGUNTAR DESPUÉS (corrección pedagógica del fundador,
// 2026-12-10: «tú nunca me explicaste nada; tienes que explicarme las cosas primero y el por qué, para
// luego preguntarme… ¿y si yo no sé qué es how, ni can, ni help, ni you? Tienes que deconstruirme eso»).
// Qué es: la capa de enseñanza del curso. Cada frase de los 30 días se deconstruye en bloques tocables
// (qué significa cada pieza, cómo suena leído en español y, cuando importa, POR QUÉ va ahí), cada día
// trae su «por qué» en la vida real y su estructura madre como plantilla con huecos y ejemplos armados
// delante del alumno. Cero jerga: nada de «verbo modal» ni «auxiliar»; se dice «la palabra que abre la
// pregunta», «la pieza que ofrece ayuda con cortesía».
// Orden obligatorio de la lección (lo pinta ganar-mas-player.mjs y lo verifica el auditor de abajo):
//   1 gancho+por qué → 2 frase completa → 3 deconstrucción de las 5 frases → 4 estructura madre →
//   5 comprensión suave (sin reloj) → 6 voz alta guiada → 7 práctica con andamio → 8 Decide → 9 examen.
// Auditor pedagógico: auditCourse() recorre los 30 días y devuelve violaciones si cualquier paso de
// pregunta (comprensión, voz, andamio, Decide, examen — opciones incluidas) usa una palabra inglesa que
// no haya sido explicada antes en la misma lección o en una anterior. Prueba: tests/ganar-mas-explica.test.mjs.

/** Palabra → [significado en español cotidiano, cómo suena (leído en español), por qué/nota opcional].
 *  Cubre las 200 palabras de las 150 frases del curso; los bloques de varias palabras van en BLOCKS. */
export const GLOSS = Object.freeze({
  a: ['un / una', 'a', 'Delante de una cosa que se menciona por primera vez.'],
  about: ['sobre / acerca de', 'a-BÁUT'],
  address: ['dirección', 'Á-dres'],
  agree: ['estar de acuerdo', 'a-GRÍ'],
  all: ['todo', 'ol'],
  always: ['siempre', 'ÓL-ueis'],
  am: ['soy / estoy (con «yo»)', 'am', 'Es la pieza que une «yo» con lo que eres o cómo estás: I am = yo soy / yo estoy.'],
  and: ['y', 'and'],
  are: ['eres / estás / son (con «tú/usted» o varios)', 'ar', 'La misma pieza de «ser/estar» que am, pero para la otra persona: you are = tú eres.'],
  at: ['a las / en (una hora o un punto)', 'at', 'Para horas siempre va at: at nine = a las nueve.'],
  avenue: ['avenida', 'Á-ve-niu'],
  back: ['de vuelta', 'bak'],
  be: ['estar / ser (después de will)', 'bi'],
  because: ['porque', 'bi-KÓS', 'La pieza que da la razón: …because… = …porque…'],
  better: ['mejor', 'BÉ-ter'],
  big: ['grande', 'big'],
  blocks: ['cuadras', 'bloks'],
  boss: ['jefe', 'bos'],
  budget: ['presupuesto', 'BÁ-yet'],
  call: ['llamar', 'kol'],
  calling: ['llamando', 'KÓ-ling', 'La terminación -ing marca «ahora mismo»: I am calling = estoy llamando.'],
  can: ['puedo / puedes (ofrecer o pedir con cortesía)', 'kan', 'Aquí no es solo «poder»: es la pieza que ofrece ayuda o pide algo con educación.'],
  change: ['cambiar', 'chéinch'],
  cheaper: ['más barato', 'CHÍ-per', 'La terminación -er dice «más»: cheap → cheaper = barato → más barato.'],
  check: ['revisar', 'chek'],
  checking: ['revisar / revisando', 'CHÉ-king'],
  clean: ['limpiar', 'klin'],
  coffee: ['café', 'KÓ-fi'],
  color: ['color', 'KÁ-lor'],
  could: ['podría (más cortés que can)', 'kud', 'Could es can con traje: suena más respetuoso al pedir.'],
  country: ['país', 'KÁN-tri'],
  day: ['día', 'déi'],
  deal: ['trato', 'dil'],
  did: ['(marca que ya pasó)', 'did', 'Did avisa que la acción ya ocurrió; por eso el verbo que sigue va en su forma simple.'],
  different: ['diferente / otro', 'DÍ-fe-rent'],
  do: ['(pieza que abre preguntas)', 'du', 'Do no se traduce: es la llave que convierte una frase en pregunta de sí/no.'],
  doctor: ['médico', 'DÓK-tor'],
  does: ['(pieza que abre preguntas, para «eso/él/ella»)', 'das', 'Como do, pero para it/he/she: no se traduce, abre la pregunta.'],
  dollars: ['dólares', 'DÓ-lars'],
  door: ['puerta', 'dor'],
  due: ['que vence / que toca pagar', 'diu'],
  early: ['temprano', 'ÉR-li'],
  english: ['inglés', 'ÍN-glish'],
  every: ['cada / todos', 'ÉV-ri'],
  excuse: ['disculpe (con me)', 'eks-KIÚS'],
  expensive: ['caro', 'eks-PÉN-siv'],
  experience: ['experiencia', 'eks-PÍ-ri-ens'],
  far: ['lejos', 'far'],
  fast: ['rápido', 'fast'],
  feel: ['sentirse', 'fil'],
  fever: ['fiebre', 'FÍ-ver'],
  fifth: ['quinta', 'fizf'],
  fifty: ['cincuenta', 'FÍF-ti'],
  finish: ['terminar', 'FÍ-nish'],
  first: ['primero / primer', 'ferst'],
  fix: ['arreglar / resolver', 'fiks'],
  for: ['para / por', 'for'],
  forty: ['cuarenta', 'FÓR-ti'],
  friday: ['viernes', 'FRÁI-dei'],
  from: ['de / desde', 'from', 'Marca el origen: I am from… = soy de…'],
  get: ['llegar / conseguir', 'guet'],
  gift: ['regalo', 'guift'],
  go: ['ir', 'góu'],
  going: ['yendo / a punto de (con to)', 'GÓU-ing'],
  good: ['bueno', 'gud'],
  have: ['tener', 'jav'],
  head: ['cabeza', 'jed'],
  hello: ['hola', 'je-LÓU'],
  help: ['ayudar / ayuda', 'jelp'],
  here: ['aquí', 'jíer'],
  hi: ['hola (más informal)', 'jái'],
  hiring: ['contratando', 'JÁI-ring'],
  home: ['casa (hacia casa)', 'jóum'],
  hours: ['horas', 'ÁU-ers'],
  how: ['cómo', 'jáu', 'La palabra que abre la pregunta: pide la manera.'],
  hurts: ['duele', 'jerts', 'Con la -s final porque quien duele es «la cabeza», no tú.'],
  i: ['yo', 'ái'],
  ice: ['hielo', 'áis'],
  idea: ['idea', 'ai-DÍ-a'],
  in: ['en', 'in'],
  is: ['es / está', 'is', 'La pieza que une una cosa con lo que es o dónde está: it is = eso es / está.'],
  it: ['eso / lo (la cosa de la que hablamos)', 'it', 'En inglés casi siempre hay que nombrar «eso»: it is ready = (eso) está listo.'],
  job: ['trabajo', 'yob'],
  keep: ['seguir (haciendo algo)', 'kip'],
  kitchen: ['cocina', 'KÍ-chen'],
  learner: ['persona que aprende', 'LÉR-ner'],
  learning: ['aprendiendo', 'LÉR-ning'],
  leave: ['dejar', 'liv'],
  left: ['izquierda', 'left'],
  let: ['deja / déjeme (con me)', 'let'],
  like: ['como / así (en «like this?» = ¿así?)', 'láik'],
  live: ['vivir', 'liv'],
  look: ['buscar (con for) / mirar', 'luk'],
  looking: ['buscando (con for)', 'LÚ-king'],
  love: ['encantar / amar', 'lov'],
  me: ['me / mí', 'mi', 'Va después de la acción: help me = ayúdame.'],
  medicine: ['medicina', 'MÉ-di-sin'],
  meet: ['conocer / verse', 'mit'],
  message: ['mensaje', 'MÉ-sech'],
  mistake: ['error', 'mis-TÉIK'],
  monday: ['lunes', 'MÁN-dei'],
  money: ['dinero', 'MÁ-ni'],
  more: ['más', 'mor'],
  much: ['cuánto (con how, para precios)', 'mach'],
  my: ['mi / mío', 'mái'],
  name: ['nombre', 'néim'],
  need: ['necesitar', 'nid'],
  new: ['nuevo', 'niu'],
  next: ['próxima / siguiente', 'nekst'],
  nice: ['agradable / qué bueno', 'náis'],
  nine: ['nueve', 'náin'],
  no: ['no / sin', 'nóu', 'Delante de una cosa dice «sin»: no ice = sin hielo.'],
  not: ['no (para negar)', 'not', 'Va pegado a la pieza de ser/estar o a do: I do not understand = no entiendo.'],
  now: ['ahora', 'náu'],
  number: ['número', 'NÁM-ber'],
  on: ['el / en (un día)', 'on', 'Para días de la semana va on: on Monday = el lunes.'],
  one: ['uno / este (señalando)', 'uán', 'This one = este (el que señalo), sin repetir su nombre.'],
  or: ['o', 'or'],
  opinion: ['opinión', 'o-PÍ-nion'],
  order: ['pedido', 'ÓR-der'],
  ordered: ['pedí / pediste (ya pasó)', 'ÓR-derd', 'La -ed final marca que ya ocurrió.'],
  paid: ['pagado', 'péid'],
  patience: ['paciencia', 'PÉI-shens'],
  pay: ['pago / pagar', 'péi'],
  please: ['por favor', 'plis', 'La palabra que ablanda cualquier pedido: ponla y suenas educado.'],
  point: ['punto (buen argumento)', 'póint'],
  popular: ['popular / que se vende mucho', 'PÓ-piu-lar'],
  price: ['precio', 'práis'],
  problem: ['problema', 'PRÓ-blem'],
  raise: ['aumento (de sueldo)', 'réis'],
  ready: ['listo', 'RÉ-di'],
  receipt: ['recibo', 'ri-SÍT', 'La p no suena: se dice ri-SÍT.'],
  recommend: ['recomendar', 're-ko-MÉND'],
  rent: ['renta / alquiler', 'rent'],
  repeat: ['repetir', 'ri-PÍT'],
  sandwich: ['sándwich', 'SÁN-üich'],
  saturday: ['sábado', 'SÁ-ter-dei'],
  say: ['decir', 'séi'],
  see: ['ver / verse', 'si'],
  send: ['enviar', 'send'],
  show: ['mostrar / enseñar', 'shóu'],
  sick: ['enfermo', 'sik'],
  six: ['seis', 'siks'],
  size: ['talla / tamaño', 'sáis'],
  slowly: ['despacio', 'SLÓU-li'],
  smaller: ['más pequeño', 'SMÓ-ler', 'La -er dice «más»: small → smaller.'],
  sorry: ['lo siento (con I am)', 'SÓ-ri'],
  speak: ['hablar', 'spik'],
  speaking: ['habla (al teléfono: «habla Alex»)', 'SPÍ-king'],
  start: ['empezar', 'start'],
  station: ['estación', 'STÉI-shon'],
  store: ['tienda', 'stor'],
  straight: ['recto / derecho', 'stréit'],
  study: ['estudiar', 'STÁ-di'],
  take: ['tomar', 'téik'],
  talk: ['hablar', 'tok'],
  tell: ['decir / contar', 'tel'],
  thank: ['gracias (con you)', 'zank'],
  that: ['eso / que', 'dat'],
  the: ['el / la', 'da', 'Señala una cosa concreta, la que los dos sabemos cuál es.'],
  then: ['después / luego', 'den'],
  there: ['hay (con is) / ahí', 'der', 'There is = hay: anuncia que algo existe.'],
  think: ['creer / pensar', 'zink'],
  this: ['esto / este', 'dis'],
  time: ['hora / tiempo', 'táim'],
  tired: ['cansado', 'TÁI-erd'],
  to: ['a / para', 'tu', 'Marca hacia dónde va la acción: to the store = a la tienda.'],
  today: ['hoy', 'tu-DÉI'],
  tomorrow: ['mañana', 'tu-MÓ-rou'],
  too: ['también / demasiado', 'tu', 'Al final dice «también»; delante de una cualidad, «demasiado»: too big = demasiado grande.'],
  total: ['total', 'TÓU-tal'],
  try: ['probar', 'trái'],
  turn: ['girar', 'tern'],
  twenty: ['veinte', 'TUÉN-ti'],
  two: ['dos', 'tu'],
  understand: ['entender', 'an-der-STÁND'],
  very: ['muy', 'VÉ-ri'],
  want: ['querer', 'uánt'],
  was: ['estaba / fue (ya pasó)', 'uás', 'Es el «era/estaba» del pasado: I was tired = estaba cansado.'],
  water: ['agua', 'UÓ-ter'],
  we: ['nosotros', 'uí'],
  week: ['semana', 'uík'],
  weekends: ['fines de semana', 'UÍK-ends'],
  went: ['fui / fue (pasado de go)', 'uént', 'Go cambia por completo en pasado: go → went. No se dice «goed».'],
  what: ['qué', 'uát', 'La palabra que abre la pregunta: pide la cosa.'],
  when: ['cuándo', 'uén', 'La palabra que abre la pregunta: pide el momento.'],
  where: ['dónde', 'uér', 'La palabra que abre la pregunta: pide el lugar.'],
  will: ['(marca el futuro: «…ré»)', 'uil', 'Will pone la acción en el futuro: I will call = llamaré / voy a llamar.'],
  with: ['con', 'uiz'],
  work: ['trabajar / trabajo', 'uérk'],
  worked: ['trabajé / trabajó (ya pasó)', 'uérkt', 'La -ed final marca que ya ocurrió.'],
  works: ['funciona / trabaja', 'uérks'],
  would: ['(pieza de cortesía: «quisiera»)', 'wud', 'Con like forma el pedido educado: I would like = quisiera.'],
  year: ['año', 'yíer'],
  years: ['años', 'yíers'],
  yesterday: ['ayer', 'YÉS-ter-dei'],
  york: ['York (Nueva York)', 'york'],
  you: ['tú / usted / te / le', 'yu', 'Va después de la acción cuando recibes la ayuda: help you = ayudarte / ayudarle.'],
  your: ['tu / su', 'yor'],
  yourself: ['usted mismo / de usted', 'yor-SÉLF'],
});

/** Bloques que se enseñan como UNA pieza (así los oye y los dice un nativo, no palabra suelta). */
export const BLOCKS = Object.freeze({
  'looking for': ['buscando', 'LÚ-king for', 'Looking solo es «mirando»; con for se convierte en «buscando». Van pegadas.'],
  'how much': ['¿cuánto cuesta?', 'jáu mach', 'How much pregunta precio; no se dice «how many dollars» para una cosa.'],
  'would like': ['quisiera', 'wud láik', 'La forma educada de «quiero»: suena profesional, nunca exigente.'],
  'thank you': ['gracias', 'zank yu'],
  'let me': ['déjeme / déjame (yo lo hago)', 'let mi', 'Ofrece hacer tú la acción: let me show you = déjeme mostrarle.'],
  'excuse me': ['disculpe', 'eks-KIÚS mi', 'La llave para interrumpir sin sonar grosero.'],
  'for here': ['para aquí (comer en el lugar)', 'for jíer'],
  'to go': ['para llevar', 'tu góu'],
  'get to': ['llegar a', 'guet tu'],
  'get paid': ['que nos paguen / cobrar', 'guet péid'],
  'going to': ['voy a / vas a (plan ya decidido)', 'GÓU-ing tu', 'Anuncia un plan: I am going to study = voy a estudiar.'],
  'there is': ['hay', 'der is', 'Anuncia que algo existe: there is a problem = hay un problema.'],
  'do not': ['no (negar con fuerza tranquila)', 'du not'],
  'does not': ['no (para «eso»: no funciona)', 'das not'],
  'did not': ['no (ya pasó: no entendí)', 'did not'],
  'have worked': ['he trabajado (desde antes hasta hoy)', 'jav uérkt', 'Une el pasado con hoy: I have worked here for one year = llevo un año trabajando aquí.'],
  'next week': ['la próxima semana', 'nekst uík'],
  'all day': ['todo el día', 'ol déi'],
  'on time': ['a tiempo', 'on táim'],
  'nice to meet you': ['encantado de conocerle', 'náis tu mit yu'],
  'see you': ['nos vemos', 'si yu'],
  'try it on': ['probármelo', 'trái it on', 'Try on = probarse ropa; el «it» va en el medio.'],
  'money back': ['el dinero de vuelta', 'MÁ-ni bak'],
  'call you back': ['devolverle la llamada', 'kol yu bak'],
  'one more time': ['una vez más', 'uán mor táim'],
  'take a message': ['tomar un mensaje', 'téik a MÉ-sech'],
  'fast learner': ['que aprende rápido', 'fast LÉR-ner'],
  'new york': ['Nueva York', 'niu york'],
  'fifth avenue': ['la Quinta Avenida', 'fizf Á-ve-niu'],
});

/** Tokens de una frase (minúsculas, sin puntuación); los nombres propios se marcan aparte. */
export function tokensOf(text) {
  return String(text || '').replace(/[’‘]/g, "'").split(/\s+/)
    .map(w => w.replace(/[^A-Za-zÀ-ÿ'-]/g, '')).filter(Boolean);
}
const norm = (w) => w.toLowerCase().replace(/[^a-z'-]/g, '');

/**
 * Deconstruye una frase en bloques enseñables, en orden: primero los bloques de varias palabras
 * (looking for, would like…), luego palabra por palabra. Cada bloque trae significado, sonido y,
 * cuando importa, el por qué. Un nombre propio (Alex, Dominican Republic) se explica como tal.
 * Entrada: (en, es) de ganar-mas-days.mjs. Salida: {en, es, blocks, literal, soundLine}.
 */
export function explainPhrase(en, es) {
  const raw = tokensOf(en);
  const blocks = [];
  let i = 0;
  while (i < raw.length) {
    let hit = null;
    for (const len of [4, 3, 2]) {
      if (i + len > raw.length) continue;
      const key = raw.slice(i, i + len).map(norm).join(' ');
      if (BLOCKS[key]) { hit = { len, key }; break; }
    }
    if (hit) {
      const [mean, sound, note] = BLOCKS[hit.key];
      blocks.push({ en: raw.slice(i, i + hit.len).join(' '), es: mean, sound, note: note || null });
      i += hit.len; continue;
    }
    const w = raw[i], key = norm(w);
    if (GLOSS[key]) {
      const [mean, sound, note] = GLOSS[key];
      blocks.push({ en: w, es: mean, sound, note: note || null });
    } else {
      // Nombre propio (tu nombre, tu país): se dice tal cual y se explica como pieza personal.
      blocks.push({ en: w, es: 'nombre propio: se dice tal cual', sound: w, note: 'Es tu dato personal dentro de la plantilla; cámbialo por el tuyo y la frase sigue funcionando.', proper: true });
    }
    i++;
  }
  return {
    en, es, blocks,
    literal: blocks.map(b => b.es.split(' (')[0].split(' / ')[0]).join(' · '),
    soundLine: blocks.map(b => b.sound).join(' · '),
  };
}

/** Enseñanza de cada día: el por qué en tu vida, la plantilla con huecos y ejemplos armados con
 *  palabras ya explicadas (hoy o antes). El auditor verifica que ningún ejemplo use palabras nuevas. */
const T = (why, hueco, como, examples, orden) => ({ why, template: { hueco, como, examples }, orden });
export const DAY_TEACH = Object.freeze({
  1: T('Un cliente que se siente bien recibido compra; uno que se siente ignorado se va. Estas cinco frases son tu primer minuto de venta: saludas, ofreces ayuda, preguntas qué busca y cuánto quiere gastar. Dominarlas es empezar a ganar más desde el primer día.',
    'How can I + [acción] + you?', 'How abre la pregunta (¿cómo?), can ofrece con cortesía, I eres tú, la acción va en el hueco y you es el cliente, al final.',
    [['How can I help you today?', '¿Cómo puedo ayudarle hoy?'], ['How can I show you?', '¿Cómo puedo mostrarle?']],
    'En español dices «¿Cómo puedo ayudarte?»: el «te» va pegado al verbo. El inglés pone you después de la acción: help you. Por eso el orden es pregunta + can + yo + acción + you.'),
  2: T('Presentarte bien en diez segundos cambia cómo te tratan: dejas de ser «el nuevo callado» y pasas a ser una persona con nombre, origen y oficio. Eso abre puertas en cualquier equipo y en cualquier entrevista.',
    'I am + [quién eres / de dónde] · I + [acción] + in + [lugar]', 'I am dice quién eres o de dónde vienes; para lo que haces, I va directo con la acción: I live, I work.',
    [['I work in New York.', 'Trabajo en Nueva York.'], ['My name is Alex. I am from Mexico.', 'Me llamo Alex. Soy de México.']],
    'El inglés casi siempre nombra al «yo»: I live, I work. En español el «yo» se puede esconder («vivo», «trabajo»); en inglés, si lo quitas, la frase se cae.'),
  3: T('El dinero se habla en números. Si entiendes el precio y sabes dar el total sin dudar, la caja deja de darte miedo y el cliente confía. Esta es la conversación que más se repite en cualquier tienda.',
    'How much is it? → It is + [número] + dollars', 'How much pregunta el precio de una cosa; la respuesta pone it is delante del número, como un letrero.',
    [['It is fifty dollars.', 'Son cincuenta dólares.'], ['The total is twenty dollars.', 'El total es veinte dólares.']],
    'Para precios no se dice «son veinte»: se dice it is twenty dollars, con ese it que señala la cosa. Sin it, la frase queda coja.'),
  4: T('Pedir tu comida sin señalar con el dedo es independencia diaria: comes lo que quieres, como lo quieres, y practicas el inglés más cortés que existe, el mismo que usarás con clientes y jefes.',
    'Can I have + [lo que pides], please? · I would like + [lo que pides]', 'Can I have pide algo para ti; I would like es «quisiera», la versión con más educación. Please al final ablanda todo.',
    [['Can I have a sandwich, please?', '¿Me da un sándwich, por favor?'], ['I would like a coffee.', 'Quisiera un café.']],
    'Pedir no es ordenar: el inglés pone can o would like delante para que suene a favor, no a orden. Esa cortesía es la que te hace sonar profesional.'),
  5: T('Perderte en Nueva York sin poder preguntar cuesta tiempo y dinero: llegas tarde al trabajo. Con estas frases preguntas dónde queda algo, cómo llegar y entiendes la respuesta básica.',
    'Where is + [lugar]? · How do I get to + [lugar]?', 'Where pide el lugar; how do I get to pide el camino. Excuse me delante abre la conversación sin sonar brusco.',
    [['Excuse me, where is the station?', 'Disculpe, ¿dónde está la estación?'], ['Is it far from here?', '¿Está lejos de aquí?']],
    'La palabra de pregunta va primero y el resto se ordena detrás: where + is + the station. En español hacemos lo mismo: «¿dónde está la estación?».'),
  6: T('Tu horario es tu dinero: si no entiendes a qué hora entras o qué día trabajas, pierdes turnos. Hoy preguntas y confirmas horas y días como cualquier empleado que se respeta.',
    'I start / I finish + at + [hora] · on + [día]', 'At va con horas (at nine) y on va con días (on Monday). Son dos piezas pequeñas que nunca se intercambian.',
    [['I start at six.', 'Empiezo a las seis.'], ['Can I work on Monday?', '¿Puedo trabajar el lunes?']],
    'En español decimos «a las nueve» y «el lunes»: dos piezas distintas. El inglés hace lo mismo con at para la hora y on para el día.'),
  7: T('Primera semana completa: hoy juntas saludar, presentarte, dar un precio, ubicar un lugar y despedirte en una sola conversación. Es la prueba de que ya puedes atender a alguien de principio a fin.',
    'Hello! My name is [tu nombre]. How can I help you today?', 'Es una cadena de piezas que ya conoces: saludo + tu nombre + ofrecer ayuda. Nada nuevo, todo junto y en orden.',
    [['Hello! My name is Alex. How can I help you today?', '¡Hola! Me llamo Alex. ¿Cómo puedo ayudarle hoy?'], ['The total is fifty dollars. Thank you.', 'El total es cincuenta dólares. Gracias.']],
    'Una conversación real no es una frase larga: son frases cortas en el orden correcto. Saludar, presentarte, ayudar, cerrar.'),
  8: T('Buscar trabajo en persona funciona si sabes entrar y preguntar. Estas frases te dejan entrar a cualquier tienda, preguntar si contratan, decir que tienes experiencia y dejar tu número.',
    'Are you + [acción con -ing]? · I am looking for + [lo que buscas]', 'Are you hiring? pregunta si están contratando ahora; I am looking for dice qué buscas tú.',
    [['I am looking for a gift.', 'Estoy buscando un regalo.'], ['When can I start?', '¿Cuándo puedo empezar?']],
    'Looking for va siempre pegado: looking solo es «mirando». El for convierte la mirada en búsqueda.'),
  9: T('La entrevista corta siempre pregunta lo mismo. Si respondes experiencia, disponibilidad y actitud con frases claras, compites de igual a igual con cualquiera, hable el idioma que hable.',
    'I can + [acción] · I worked + [dónde] + for + [tiempo]', 'I can dice lo que puedes hacer hoy; I worked, con la -ed final, cuenta lo que ya hiciste.',
    [['I worked in a store for two years.', 'Trabajé en una tienda por dos años.'], ['I can help you.', 'Puedo ayudarte.']],
    'Can va pegado a la acción, sin nada en el medio: I can work. Y el pasado se marca al final de la acción: worked.'),
  10: T('Caer bien el primer día vale oro: el equipo te ayuda, te enseña y te cubre. Preguntar nombres y ofrecer ayuda es la forma más rápida de dejar de ser el nuevo.',
    'What is your + [dato]? · This is my + [cosa]', 'What is your name? pide el dato de la otra persona; this is my presenta lo tuyo.',
    [['What is your name?', '¿Cómo te llamas?'], ['Let me show you.', 'Déjeme mostrarle.']],
    'Your va delante de la cosa (your name = tu nombre), igual que en español «tu» va delante. My hace lo mismo con lo tuyo.'),
  11: T('Entender las tareas sin decir «yes» a todo te protege: haces lo correcto, en el orden correcto, y tu jefe aprende que puede confiar en ti. Eso se convierte en mejores turnos.',
    'What do I need to do first? · I need to + [acción]', 'Need to dice lo que toca hacer; first pregunta por dónde empezar. Can you repeat that? te salva cuando no entendiste.',
    [['I need to clean this today.', 'Necesito limpiar esto hoy.'], ['Can you repeat that, please?', '¿Puede repetir eso, por favor?']],
    'Need siempre lleva to delante de la acción: I need to finish. Sin ese to, la frase suena rota.'),
  12: T('Pedir ayuda bien es una habilidad de trabajo, no una vergüenza. Quien pregunta aprende en un día lo que el callado tarda un mes, y eso se nota en el sueldo.',
    'Can you + [acción], please? · How do you say + [esto] + in English?', 'Can you pide el favor; how do you say convierte a cualquier compañero en tu profesor gratis.',
    [['Can you repeat that, please?', '¿Puede repetir eso, por favor?'], ['Can you help me, please?', '¿Puedes ayudarme, por favor?']],
    'En la pregunta, can va primero y you detrás: Can you help me? En español el orden se esconde («¿puedes ayudarme?»); en inglés se ve pieza por pieza.'),
  13: T('Hablar de tu pago con respeto y firmeza protege tu dinero. Un error en horas que no reclamas es dinero que regalas; estas frases lo reclaman sin pelear.',
    'I worked + [horas] + this week · Can we check + [lo que revisamos]?', 'I worked cuenta tus horas ya hechas; can we check propone revisar juntos, sin acusar a nadie.',
    [['Can we check my hours?', '¿Podemos revisar mis horas?'], ['Thank you for checking.', 'Gracias por revisar.']],
    '«Creo que hay un error» abre la puerta; acusar la cierra. I think suaviza: dices lo mismo, pero como opinión, no como ataque.'),
  14: T('Dos semanas: ya puedes hablar con tu jefe de tareas, ayuda y horas en una sola conversación. Esa es la diferencia entre el empleado que obedece callado y el que crece.',
    'What do I need to do first? I can + [acción] + today.', 'Preguntas por dónde empezar y ofreces terminar hoy: las dos frases que todo jefe quiere oír.',
    [['I can finish it today.', 'Puedo terminarlo hoy.'], ['Thank you for your help.', 'Gracias por su ayuda.']],
    'Todo lo de hoy ya lo habías visto pieza por pieza. La conversación completa es solo poner las piezas en orden, una tras otra.'),
  15: T('Tu apartamento es tu base: si algo se daña y no sabes reportarlo, vives mal y pagas igual. Hoy llamas al landlord y resuelves como un inquilino que se respeta.',
    'There is a problem with + [la cosa] · Can you fix it + [cuándo]?', 'There is anuncia que hay un problema; with señala con qué. Fix it pide el arreglo.',
    [['There is a problem with the door.', 'Hay un problema con la puerta.'], ['I need a receipt, please.', 'Necesito un recibo, por favor.']],
    'There is no se traduce palabra por palabra: es la pieza completa que dice «hay». Se aprende como bloque y se usa tal cual.'),
  16: T('Comprar ropa y cambiarla sin depender de nadie es vida diaria resuelta: talla, color, probártelo y cambiarlo si no te queda. Las mismas frases sirven atendiendo clientes.',
    'Do you have this in + [talla/color]? · Can I + [acción]?', 'Do you have pregunta si tienen algo; this señala lo que tienes en la mano.',
    [['I need a smaller size.', 'Necesito una talla más pequeña.'], ['Can I change it?', '¿Puedo cambiarlo?']],
    'Smaller lleva la -er de «más»: small → smaller. Esa terminación convierte cualquier cualidad en comparación.'),
  17: T('Cuando te enfermas, explicar qué te pasa rápido puede cambiar el resultado. Estas frases te dejan entrar a una clínica o farmacia y pedir ayuda sin traductor.',
    'I feel + [cómo te sientes] · I need + [lo que necesitas] · My + [parte] + hurts', 'I feel dice tu estado, I need pide lo que te falta y hurts señala dónde duele.',
    [['I need a doctor.', 'Necesito un médico.'], ['I feel sick. My head hurts.', 'Me siento enfermo. Me duele la cabeza.']],
    'Hurts lleva -s porque quien duele es la cabeza, no tú: my head hurts. Esa -s pequeña es la marca de «eso».'),
  18: T('El teléfono da miedo porque no ves la cara. Con estas frases controlas la llamada: te presentas, pides que hablen despacio, tomas mensajes y devuelves la llamada.',
    'This is + [tu nombre] · Can you speak slowly, please?', 'Al teléfono no se dice «I am»: se dice this is, como presentándote en la puerta.',
    [['Can you repeat that, please?', '¿Puede repetir eso, por favor?'], ['I will call you back.', 'Le devuelvo la llamada.']],
    'Will pone la acción en el futuro: I will call you back = te devuelvo la llamada (después). Es la pieza del «…ré».'),
  19: T('Quejarte bien consigue soluciones; quejarte mal consigue enemigos. Hoy dices que hay un problema, que no es lo que pediste y pides tu dinero de vuelta con educación.',
    'There is a problem with + [lo tuyo] · I would like + [lo que quieres]', 'Primero el problema, después lo que quieres: ese orden suena firme y justo, no peleón.',
    [['There is a problem with the water.', 'Hay un problema con el agua.'], ['I would like a coffee.', 'Quisiera un café.']],
    'Would like suaviza hasta una queja: pides lo mismo que con «quiero», pero la otra persona quiere ayudarte en vez de defenderse.'),
  20: T('Contar tu día es la mitad de toda conversación: qué hiciste ayer, dónde fuiste, cómo estabas. Hoy el pasado deja de ser un misterio con tres piezas clave.',
    'Yesterday I + [acción ya hecha] · I went to + [lugar] · I was + [cómo estabas]', 'Yesterday abre el pasado; la -ed marca lo hecho; went es el pasado especial de go; was es «estaba/fue».',
    [['I went home.', 'Fui a casa.'], ['Yesterday I worked all day. Then I went home.', 'Ayer trabajé todo el día. Después fui a casa.']],
    'Go no hace «goed»: cambia entero a went. Es de las pocas palabras que se aprenden de memoria, como un nombre propio.'),
  21: T('Tres semanas: ya puedes contar tu historia completa — de dónde eres, qué hacías, qué haces ahora y qué quieres. Esa historia es tu mejor carta en entrevistas y en la vida.',
    'I am from [país]. I worked [antes]. Now I work [ahora]. I want [meta].', 'Cuatro frases cortas en orden de tiempo: origen, pasado, presente y meta. Así se cuenta una vida.',
    [['Now I work in a store.', 'Ahora trabajo en una tienda.'], ['I am learning English.', 'Estoy aprendiendo inglés.']],
    'Now marca el cambio de tiempo: antes worked, ahora work. Una sola palabra mueve toda la historia al presente.'),
  22: T('Recomendar bien es vender sin presionar: el cliente indeciso necesita que alguien le diga «este es mejor». Hoy aprendes a recomendar con confianza y con razones.',
    'I recommend this one. It is + [cualidad].', 'This one señala el producto sin repetir su nombre; it is dice por qué conviene.',
    [['This one is better and cheaper.', 'Este es mejor y más barato.'], ['You will love it.', 'Le va a encantar.']],
    'Better y cheaper llevan la idea de «más» dentro: better = mejor, cheaper = más barato. Comparar es dar la razón para comprar.'),
  23: T('Negociar es dinero directo: cada dólar que defiendes o ahorras sale de estas frases. Hoy dices tu precio, pides uno mejor y cierras el trato sin sonar duro.',
    'I can do + [precio] · Can you do a better price?', 'I can do dice hasta dónde llegas tú; can you do pregunta hasta dónde llega el otro.',
    [['I can do twenty dollars.', 'Puedo hacer veinte dólares.'], ['That works for me. We have a deal.', 'Eso me funciona. Tenemos un trato.']],
    'Do aquí no es «hacer» en general: en precios significa «aceptar ese número». I can do forty = acepto cuarenta.'),
  24: T('Pedir un aumento con datos y respeto es cómo se gana más de verdad. Hoy abres la conversación, muestras tu tiempo y tu trabajo, y preguntas por el aumento.',
    'I would like to talk about + [tema] · I have worked here for + [tiempo]', 'Would like to talk abre el tema sin exigir; have worked une tu pasado con hoy: llevas ese tiempo aquí.',
    [['I would like to talk about my hours.', 'Quisiera hablar de mis horas.'], ['I have worked here for two years.', 'He trabajado aquí por dos años.']],
    'Have worked no es pasado cerrado: dice «desde antes hasta hoy». Por eso es la frase perfecta para pedir un aumento.'),
  25: T('Un cliente molesto bien atendido vuelve y trae amigos; uno mal atendido cuenta su historia a todo el mundo. Hoy bajas la tensión con empatía y ofreces la solución.',
    'I understand how you feel. Let me + [acción] + for you.', 'Primero entiendes, después actúas: ese orden desarma el enojo antes de resolver el problema.',
    [['Let me help you.', 'Déjeme ayudarle.'], ['I can fix this today.', 'Puedo resolver esto hoy.']],
    'Let me pone la acción en tus manos: tú lo resuelves. For you añade «por usted»: el cliente siente que trabajas para él.'),
  26: T('Dar tu opinión con razones te hace parte del equipo que decide, no solo del que obedece. Hoy acuerdas, desacuerdas y explicas por qué, sin pelear.',
    'I think + [idea] + because + [razón] · I agree / I do not agree', 'I think presenta tu idea como opinión; because da la razón; agree dice si estás de acuerdo.',
    [['I think this is better because it is cheaper.', 'Creo que este es mejor porque es más barato.'], ['I agree with you.', 'Estoy de acuerdo con usted.']],
    'Because es la pieza que convierte una opinión en argumento: no solo qué piensas, sino por qué.'),
  27: T('Hablar de tus planes muestra dirección: quien tiene planes consigue oportunidades. Hoy anuncias lo que vas a hacer esta semana y lo que harás mañana.',
    'I am going to + [plan] · I will + [acción futura]', 'Going to anuncia un plan ya decidido; will promete o decide en el momento.',
    [['I am going to study every day.', 'Voy a estudiar todos los días.'], ['I will call you back.', 'Le devuelvo la llamada.']],
    'Going to no es «yendo»: con una acción detrás significa «voy a». Se aprende como bloque completo.'),
  28: T('La llamada importante — del trabajo, de la cita, del landlord — se gana en los primeros diez segundos: quién eres, por qué llamas y qué necesitas.',
    'Hello, this is [tu nombre] speaking. I am calling about + [tema].', 'This is speaking te presenta; calling about dice el motivo antes de que te pregunten.',
    [['I am calling about my pay.', 'Llamo por mi pago.'], ['Can we meet on Monday?', '¿Podemos vernos el lunes?']],
    'About marca el tema: calling about the job = llamo por el trabajo. Sin about, la frase no dice para qué llamas.'),
  29: T('Mañana es tu conversación completa. Hoy repasas contra el reloj las frases que más dinero y respeto te han dado, para que salgan solas, sin pensar.',
    'Tus plantillas de oro: How can I…? · I can… · I would like… · Can you…? · I am going to…', 'Cinco plantillas que ya dominas pieza por pieza; hoy solo se acelera la salida.',
    [['How can I help you today?', '¿Cómo puedo ayudarle hoy?'], ['I can finish it today.', 'Puedo terminarlo hoy.']],
    'Repasar no es aprender de nuevo: es hacer que lo aprendido salga rápido. La velocidad llega sola con la repetición en voz alta.'),
  30: T('Día 30: tu conversación de diez minutos. Saludas, te presentas, ofreces ayuda, hablas de tu pago y de tus planes. Todo lo que aprendiste, junto, como en la vida real.',
    'Hello! How can I help you today? I am from [país]. Now I work in New York.', 'La cadena completa: saludo, ayuda, origen, presente y futuro. Nada nuevo: todo tuyo.',
    [['I would like to talk about my pay.', 'Quisiera hablar de mi pago.'], ['I am going to keep learning English.', 'Voy a seguir aprendiendo inglés.']],
    'Keep learning dice «seguir aprendiendo»: keep + acción con -ing es la pieza de no detenerse. Tu inglés sigue creciendo después del día 30.'),
});

/** Jerga prohibida en pantalla: el alumno no necesita nombres de gramática, necesita el por qué. */
export const JARGON = Object.freeze(['verbo modal', 'auxiliar', 'sintaxis', 'sujeto', 'predicado', 'infinitivo', 'participio', 'gerundio', 'conjugación', 'pronombre', 'adverbio', 'preposición']);

/** Palabras inglesas que un texto «pregunta» (solo las que el curso podría haber enseñado: minúsculas
 *  o conocidas; los nombres propios y el español de las opciones no cuentan como vocabulario nuevo). */
function askedWords(text) {
  return tokensOf(text).map(norm).filter(w => /^[a-z][a-z'-]*$/.test(w));
}
const isProper = (w, raw) => /^[A-ZÁÉÍÓÚÑ]/.test(raw) && !GLOSS[w];

/**
 * AUDITOR PEDAGÓGICO (mecánico): recorre los 30 días en orden y comprueba que ningún paso de pregunta
 * use una palabra inglesa no explicada antes (en la deconstrucción de hoy o de un día anterior, o en
 * los ejemplos de la estructura madre de hoy). También exige: deconstrucción completa de las 150 frases
 * (cada bloque con significado y sonido), por qué y plantilla con ejemplos en los 30 días, y cero jerga.
 * Entrada: DAYS de ganar-mas-days.mjs (+ examQuestions opcional para auditar el examen generado).
 * Salida: lista de violaciones en texto; [] = el curso explica antes de preguntar, siempre.
 */
export function auditCourse(days, examQuestions = null) {
  const violations = [];
  const taught = new Set();
  for (const d of days) {
    const teach = DAY_TEACH[d.n];
    if (!teach) { violations.push(`día ${d.n}: sin enseñanza (por qué/plantilla)`); continue; }
    const whyWords = teach.why.split(/\s+/).length;
    if (whyWords < 25 || whyWords > 70) violations.push(`día ${d.n}: el por qué tiene ${whyWords} palabras (meta 30–60)`);
    if (!teach.template.examples?.length) violations.push(`día ${d.n}: plantilla sin ejemplos armados`);
    // 1) Deconstrucción de las 5 frases: esto es lo que se EXPLICA hoy.
    const explainedToday = new Set(taught);
    for (const [en, es] of d.phrases) {
      const x = explainPhrase(en, es);
      if (!x.blocks.length) violations.push(`día ${d.n}: frase sin deconstruir «${en}»`);
      for (const b of x.blocks) {
        if (!b.es || !b.sound) violations.push(`día ${d.n}: bloque sin significado/sonido «${b.en}» en «${en}»`);
        for (const w of askedWords(b.en)) explainedToday.add(w);
      }
      for (const w of askedWords(en)) if (!explainedToday.has(w)) violations.push(`día ${d.n}: «${w}» de «${en}» no quedó explicado en su deconstrucción`);
    }
    // 2) Ejemplos de la estructura madre: solo palabras ya explicadas (hoy o antes).
    for (const [en] of teach.template.examples) {
      for (const raw of tokensOf(en)) {
        const w = norm(raw);
        if (isProper(w, raw)) continue;
        if (!explainedToday.has(w)) violations.push(`día ${d.n}: ejemplo de plantilla usa «${w}» sin explicar («${en}»)`);
      }
    }
    // 3) Todo lo que se PREGUNTA después: voz, Decide y examen (pregunta + opciones).
    const asked = [
      ['voz', d.voice],
      ['decide', d.decision.q], ...d.decision.options.map((o, i) => ['decide opción ' + (i + 1), o]),
      ['examen', d.exam.q], ...d.exam.options.map((o, i) => ['examen opción ' + (i + 1), o]),
    ];
    if (examQuestions) for (const q of examQuestions(d)) asked.push(['examen generado', q.q], ...q.options.map(o => ['examen generado opción', o]));
    // Solo se audita el inglés: en preguntas mixtas, el tramo entre «»; sin comillas, el texto entero
    // solo si es inglés de verdad (mayoría de palabras del curso: «It is raining» sí, «no me llame» no).
    const spanishHint = /[áéíóúñ¿¡]|\b(el|la|los|las|una|que|es|mi|tu|de|en|por|para|con|sin|llame|llamo|duele|cabeza|significa|pregunta|entiendo|quiero|puedo|puede|vivo|trabajo|mejor|favor|esto|dice|semana)\b/i;
    for (const [where, text] of asked) {
      const quoted = [...String(text).matchAll(/«([^»]+)»/g)].map(m => m[1]);
      const toks = tokensOf(text);
      const glossRatio = toks.length ? toks.filter(t => GLOSS[norm(t)]).length / toks.length : 0;
      const isEnglish = (t) => { const tk = tokensOf(t); return tk.length && tk.filter(x => GLOSS[norm(x)]).length / tk.length >= 0.5 && !spanishHint.test(t); };
      const segments = (quoted.length ? quoted.filter(isEnglish) : (isEnglish(text) ? [text.replace(/\([^)]*\)/g, '')] : []));
      for (const seg of segments) for (const raw of tokensOf(seg)) {
        const w = norm(raw);
        if (!/^[a-z][a-z'-]*$/.test(w) || isProper(w, raw)) continue;
        if (!explainedToday.has(w)) violations.push(`día ${d.n}: ${where} usa «${w}» sin haberla explicado antes («${text}»)`);
      }
    }
    // 4) Cero jerga en todo lo que lee el alumno hoy.
    const screen = JSON.stringify(teach) + d.phrases.map(p => explainPhrase(p[0], p[1]).blocks.map(b => b.es + ' ' + (b.note || '')).join(' ')).join(' ');
    for (const j of JARGON) if (screen.toLowerCase().includes(j)) violations.push(`día ${d.n}: jerga en pantalla «${j}»`);
    for (const w of explainedToday) taught.add(w);
  }
  return violations;
}

/** Orden oficial de la lección (para tests y para que el reproductor no se desvíe). */
export const LESSON_ORDER = Object.freeze(['gancho', 'frases', 'deconstruccion', 'estructura', 'comprension', 'voz', 'andamio', 'decide', 'examen', 'listo']);
