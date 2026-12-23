// Cada línea contiene la frase, la traducción, la pieza a practicar y la explicación.
export const lessons = [
  {
    slug: 'in-vs-on-en-ingles', title: 'IN vs. ON', place: 'Nueva York', topic: 'En el transporte',
    intro: 'Te doy un truco. En bus o tren, usa ON. En coche o taxi, usa IN.',
    art: 'nueva-york.webp', options: ['in', 'on'],
    tip: 'Para viajar en autobús, tren o avión usa ON. En coche o taxi usa IN. En bici también es ON porque vas encima.',
    explain: {
      onText: 'ON es encima de una superficie, donde te puedes parar o apoyar.',
      onExamples: ['on the bus', 'on the table', 'on Monday'],
      inText: 'IN es dentro de un espacio cerrado, o en un periodo largo.',
      inExamples: ['in the car', 'in the room', 'in June'],
      taps: [
        ['the bus', 'on', 'En el bus te levantas y caminas por el pasillo.'],
        ['the car', 'in', 'En el coche vas dentro, sentado.'],
        ['the table', 'on', 'El libro va encima de la mesa, sobre la superficie.'],
        ['June', 'in', 'Junio es un periodo largo: todo el mes.'],
        ['Monday', 'on', 'Los días de la semana van con ON.'],
        ['the room', 'in', 'La habitación es un espacio cerrado: estás dentro.']
      ]
    },
    chat: 'Tu amiga te pregunta en qué vas. Dile que vas en taxi.',
    lines: [
      ["Mom! I'm on the bus!", '¡Mamá! Estoy en el autobús.', 'on', 'Vas a bordo del autobús. Di «on the bus».'],
      ["I'm in the car.", 'Estoy en el coche.', 'in', 'En coche se dice «in the car».'],
      ["We are on the train.", 'Estamos en el tren.', 'on', 'Para viajar en tren usa «on the train».'],
      ["I'm in a taxi.", 'Voy en taxi.', 'in', 'En taxi usamos IN, como en coche.'],
      ["She is on a bike.", 'Ella va en bicicleta.', 'on', 'En una bici vas encima. Usa ON.'],
      ["They are on the plane.", 'Están en el avión.', 'on', 'Al viajar en avión decimos «on the plane».'],
      ["He is in a helicopter.", 'Él está en un helicóptero.', 'in', 'Para un helicóptero se suele usar IN.']
    ]
  },
  {
    slug: 'at-vs-in-lugares', title: 'AT vs. IN', place: 'Manhattan', topic: 'Dónde estás',
    intro: 'Piensa en el mapa. Para un punto exacto usa AT. Para una ciudad usa IN.',
    art: '../../academy/assets/ganar-mas-espacio/thumb-dia-6.webp', options: ['at', 'in'],
    tip: 'Usa AT para un punto de encuentro o una dirección exacta. Usa IN para una ciudad, un barrio o un país.',
    chat: 'Tu hermano quiere recogerte. Dile que estás en casa.',
    lines: [
      ["I'm in New York.", 'Estoy en Nueva York.', 'in', 'Las ciudades llevan IN.'],
      ["Meet me at the bus stop.", 'Nos vemos en la parada de autobús.', 'at', 'La parada es un punto de encuentro.'],
      ["We live in Brooklyn.", 'Vivimos en Brooklyn.', 'in', 'Para una zona o un barrio usa IN.'],
      ["I'm at home.", 'Estoy en casa.', 'at', '«At home» es la expresión habitual para estar en casa.'],
      ["She lives in Mexico.", 'Ella vive en México.', 'in', 'Con países se usa IN.'],
      ["Meet me at 25 Main Street.", 'Nos vemos en el 25 de la calle Main.', 'at', 'Una dirección con número es un punto exacto.'],
      ["They live in Chicago.", 'Viven en Chicago.', 'in', 'Chicago es una ciudad. Usa IN.']
    ]
  },
  {
    slug: 'a-vs-an-en-la-cafeteria', title: 'A vs. AN', place: 'Cafetería', topic: 'Pedir el desayuno',
    intro: 'Escucha el primer sonido. Si es vocal, usa AN. Si es consonante, usa A.',
    art: '../../academy/assets/ganar-mas-espacio/thumb-dia-13.webp', options: ['a', 'an'],
    tip: 'Escucha el primer sonido de la palabra siguiente. Antes de un sonido de vocal va AN. Antes de un sonido de consonante va A.',
    chat: 'Estás en la caja. Pide un café con hielo.',
    lines: [
      ["Can I have an apple?", '¿Me das una manzana?', 'an', 'Apple empieza con sonido de vocal.'],
      ["I want a sandwich.", 'Quiero un sándwich.', 'a', 'Sandwich empieza con el sonido de la S.'],
      ["I need an egg.", 'Necesito un huevo.', 'an', 'Egg comienza con sonido de vocal.'],
      ["An iced coffee, please.", 'Un café con hielo, por favor.', 'an', 'Lo que importa es el sonido de «iced», antes de «coffee».'],
      ["He wants a hot coffee.", 'Él quiere un café caliente.', 'a', 'La H de «hot» sí suena. Usa A.'],
      ["I have an hour.", 'Tengo una hora.', 'an', 'La H de «hour» es muda. El primer sonido es una vocal.'],
      ["Can I get a muffin?", '¿Me das una magdalena?', 'a', 'Muffin empieza con el sonido de la M.']
    ]
  },
  {
    slug: 'some-vs-any-en-la-tienda', title: 'SOME vs. ANY', place: 'La tienda', topic: 'Hacer la compra',
    intro: 'Te doy una pista. Para afirmar usa SOME. Para negar o preguntar si hay, prueba con ANY.',
    art: '../../academy/assets/ganar-mas-espacio/thumb-dia-3.webp', options: ['some', 'any'],
    tip: 'Para afirmar que hay algo, suele usarse SOME. Para negar o preguntar si hay, suele usarse ANY. Para ofrecer algo se suele usar SOME.',
    chat: 'Un cliente pide pan. Dile que no queda nada de pan.',
    lines: [
      ["We have some milk.", 'Tenemos algo de leche.', 'some', 'Confirmas que sí hay leche.'],
      ["Do you have any rice?", '¿Tienes arroz?', 'any', 'Preguntas si queda arroz, sin darlo por hecho.'],
      ["I bought some apples.", 'Compré unas manzanas.', 'some', 'Afirmas que compraste una cantidad sin precisar cuántas.'],
      ["We don't have any bread.", 'No tenemos nada de pan.', 'any', 'La frase es negativa. Después de «don’t have» usa ANY.'],
      ["Would you like some tea?", '¿Quieres un poco de té?', 'some', 'Es una oferta. Aunque sea una pregunta, aquí es natural usar SOME.'],
      ["There isn't any sugar.", 'No queda azúcar.', 'any', 'La negación «isn’t» pide ANY en este ejemplo.'],
      ["She needs some water.", 'Necesita un poco de agua.', 'some', 'Es una afirmación sobre una cantidad indeterminada.']
    ]
  },
  {
    slug: 'el-so-en-ingles', title: 'El SO en inglés', place: 'El aula', topic: 'Una palabra, diez salidas',
    intro: 'Te doy el truco. SO solo es «entonces». Con compañía cambia: so-so es «más o menos». Y cuando alguien pregunta, cierras con «I hope so»: espero que sí.',
    art: 'nueva-york.webp', options: ['so', 'so-so'],
    tip: 'SO a secas = entonces. SO-SO = más o menos, ni bien ni mal. Y la compañía manda: I hope so = espero que sí; I think so = creo que sí.',
    chat: 'Tu amigo te pregunta si la comida estaba buena. Dile que más o menos.',
    lines: [
      ["So let's go to work.", 'Entonces, vámonos a trabajar.', 'so', 'SO a secas = entonces. Arranca la frase y manda.'],
      ["The food is so-so today.", 'La comida está más o menos hoy.', 'so-so', 'SO-SO = más o menos, ni bien ni mal.'],
      ["I hope so because class ends early.", 'Espero que sí, porque la clase termina temprano.', 'so', 'I HOPE SO = espero que sí. El SO va después de «hope».'],
      ["I think so too.", 'Yo también creo que sí.', 'so', 'I THINK SO = creo que sí. La que más pedían en los comentarios.'],
      ["The hotel was so-so this time.", 'El hotel estuvo más o menos esta vez.', 'so-so', 'SO-SO otra vez: ni bueno ni malo.'],
      ["So we take the train today.", 'Entonces hoy tomamos el tren.', 'so', 'SO = entonces también sirve para decidir el plan.'],
      ["Her English is so-so but improving.", 'Su inglés es más o menos, pero va mejorando.', 'so-so', 'SO-SO sirve para casi todo: la comida, el hotel y hasta tu inglés.']
    ]
  },
  {
    slug: 'borrow-vs-lend-en-el-trabajo', title: 'BORROW vs. LEND', place: 'El trabajo', topic: 'Pedir prestado',
    intro: 'Piensa en la flecha. Si la cosa viene hacia ti, es BORROW. Si sale de ti hacia otro, es LEND.',
    art: '../../academy/assets/ganar-mas-espacio/thumb-dia-1.webp', options: ['borrow', 'lend'],
    tip: 'BORROW es pedir prestado: la cosa viene hacia ti (borrow from). LEND es prestar: la cosa sale de ti hacia otro (lend to).',
    chat: 'Tu compañero necesita cargar el teléfono. Dile que le prestas tu cargador.',
    lines: [
      ["Can I borrow your charger today?", '¿Me prestas tu cargador hoy?', 'borrow', 'La cosa viene hacia ti: BORROW.'],
      ["Please lend me your jacket tonight", 'Préstame tu chaqueta esta noche, por favor.', 'lend', 'La chaqueta sale de él hacia ti: él presta, LEND.'],
      ["I borrow money from my brother", 'Yo pido dinero prestado a mi hermano.', 'borrow', 'Pedir prestado es BORROW, y va con FROM.'],
      ["Don't lend money to strangers", 'No prestes dinero a extraños.', 'lend', 'Prestar es LEND, y va con TO.'],
      ["She will lend you her car", 'Ella te prestará su carro.', 'lend', 'Ella presta: LEND.'],
      ["We borrow books from the library", 'Pedimos libros prestados en la biblioteca.', 'borrow', 'La biblioteca presta y tú pides: BORROW FROM.'],
      ["Can you lend me fifty dollars?", '¿Me prestas cincuenta dólares?', 'lend', 'Le pides que preste él: LEND.']
    ]
  },
  {
    slug: 'me-too-vs-me-neither', title: 'ME TOO vs. ME NEITHER', place: 'El café', topic: 'Estar de acuerdo',
    intro: 'Escucha si la frase es sí o no. Si es positiva, ME TOO. Si lleva don’t, can’t o never, ME NEITHER.',
    art: '../../academy/assets/ganar-mas-espacio/thumb-dia-2.webp', options: ['too', 'neither'],
    tip: 'ME TOO es «yo también» para frases positivas. ME NEITHER es «yo tampoco» para frases negativas.',
    chat: 'Tu amiga dice que no le gusta el frío. Dile que a ti tampoco.',
    lines: [
      ["I'm tired — me too", 'Estoy cansado — yo también.', 'too', 'Frase positiva: ME TOO.'],
      ["I don't like coffee — me neither", 'No me gusta el café — a mí tampoco.', 'neither', 'Frase negativa con don’t: ME NEITHER.'],
      ["I love this song — me too", 'Me encanta esta canción — a mí también.', 'too', 'Positiva: ME TOO.'],
      ["I can't swim — me neither", 'No sé nadar — yo tampoco.', 'neither', 'Negativa con can’t: ME NEITHER.'],
      ["I'm hungry — me too", 'Tengo hambre — yo también.', 'too', 'Positiva: ME TOO.'],
      ["I never wake up early — me neither", 'Nunca me levanto temprano — yo tampoco.', 'neither', 'Negativa con never: ME NEITHER.'],
      ["I want to go home — me too", 'Quiero irme a casa — yo también.', 'too', 'Positiva: ME TOO.']
    ]
  },
  {
    slug: 'sensible-vs-sensitive-en-ingles', title: 'SENSIBLE vs. SENSITIVE', place: 'La oficina', topic: 'Falsos amigos',
    intro: 'Cuidado, es una trampa. SENSIBLE en inglés es sensato, el que piensa bien. SENSITIVE es el sensible, el que siente todo.',
    art: '../../academy/assets/ganar-mas-espacio/thumb-dia-4.webp', options: ['sensible', 'sensitive'],
    tip: 'SENSIBLE = sensato, razonable. SENSITIVE = sensible, delicado (la piel, un tema, una persona).',
    chat: 'Tu jefe tomó una decisión inteligente. Dile que fue sensata.',
    lines: [
      ["She has sensitive skin in summer", 'Ella tiene la piel sensible en verano.', 'sensitive', 'La piel que siente todo: SENSITIVE.'],
      ["Saving money is a sensible plan today", 'Ahorrar dinero es un plan sensato hoy.', 'sensible', 'Un plan con cabeza: SENSIBLE.'],
      ["He is sensitive about his accent", 'Él es sensible con su acento.', 'sensitive', 'Le duele el tema: SENSITIVE.'],
      ["That was a sensible decision for us", 'Esa fue una decisión sensata para nosotros.', 'sensible', 'Decisión con juicio: SENSIBLE.'],
      ["This is sensitive information at work", 'Esto es información delicada en el trabajo.', 'sensitive', 'Información delicada: SENSITIVE.'],
      ["Wear a sensible jacket for the snow", 'Ponte una chaqueta adecuada para la nieve.', 'sensible', 'Lo práctico y razonable: SENSIBLE.'],
      ["My teeth are sensitive to cold", 'Mis dientes son sensibles al frío.', 'sensitive', 'Los dientes sienten el frío: SENSITIVE.']
    ]
  },
  {
    slug: 'carpet-vs-folder-en-la-oficina', title: 'CARPET vs. FOLDER', place: 'La oficina', topic: 'Falsos amigos',
    intro: 'Otro falso amigo. CARPET se pisa: es la alfombra. La carpeta de papeles es FOLDER.',
    art: '../../academy/assets/ganar-mas-espacio/thumb-dia-5.webp', options: ['carpet', 'folder'],
    tip: 'CARPET = alfombra (la que se pisa). FOLDER = carpeta (la que guarda papeles o archivos).',
    chat: 'Tu jefe busca un papel. Dile que está en la carpeta.',
    lines: [
      ["The baby crawls on the carpet", 'El bebé gatea en la alfombra.', 'carpet', 'Lo que se pisa: CARPET.'],
      ["Put the papers in the folder please", 'Pon los papeles en la carpeta, por favor.', 'folder', 'La carpeta de papeles: FOLDER.'],
      ["We need to clean the carpet today", 'Tenemos que limpiar la alfombra hoy.', 'carpet', 'La alfombra del piso: CARPET.'],
      ["Save the file in a new folder", 'Guarda el archivo en una carpeta nueva.', 'folder', 'La carpeta del ordenador también es FOLDER.'],
      ["The office carpet is gray and old", 'La alfombra de la oficina es gris y vieja.', 'carpet', 'Alfombra: CARPET.'],
      ["Check the spam folder in your email", 'Revisa la carpeta de spam en tu correo.', 'folder', 'Carpeta de correo: FOLDER.'],
      ["It's in the folder on my desk", 'Está en la carpeta de mi escritorio.', 'folder', 'Guarda papeles: FOLDER.']
    ]
  },
  {
    slug: 'turn-on-off-up-down-en-casa', title: 'TURN ON, OFF, UP, DOWN', place: 'La casa', topic: 'Encender y bajar',
    intro: 'En inglés la luz no se abre: se gira. TURN ON enciende, TURN OFF apaga, TURN UP sube y TURN DOWN baja.',
    art: '../../academy/assets/ganar-mas-espacio/thumb-dia-7.webp', options: ['on', 'off', 'up', 'down'],
    tip: 'TURN ON = encender. TURN OFF = apagar. TURN UP = subir el volumen o el calor. TURN DOWN = bajarlo, y también rechazar una oferta.',
    chat: 'Tu hijo tiene la música altísima. Dile que la baje.',
    lines: [
      ["Turn on the light please", 'Enciende la luz, por favor.', 'on', 'Encender: TURN ON.'],
      ["Turn off your phone in the meeting", 'Apaga tu teléfono en la reunión.', 'off', 'Apagar: TURN OFF.'],
      ["Turn up the heat a little", 'Sube la calefacción un poco.', 'up', 'Subir el calor: TURN UP.'],
      ["Turn down the music please", 'Baja la música, por favor.', 'down', 'Bajar el volumen: TURN DOWN.'],
      ["Can you turn on the TV?", '¿Puedes encender la tele?', 'on', 'Encender la tele: TURN ON.'],
      ["She turned down the job offer", 'Ella rechazó la oferta de trabajo.', 'down', 'TURN DOWN también es rechazar una oferta.'],
      ["Please turn off the fan", 'Apaga el ventilador, por favor.', 'off', 'Apagar: TURN OFF.']
    ]
  },
  {
    slug: 'since-vs-for-en-ingles', title: 'SINCE vs. FOR', place: 'La entrevista', topic: 'Desde cuándo',
    intro: 'Pregunta qué es. Si es una fecha o un punto, SINCE. Si es una cantidad de tiempo, FOR.',
    art: '../../academy/assets/ganar-mas-espacio/thumb-dia-8.webp', options: ['since', 'for'],
    tip: 'SINCE marca el punto donde empezó (since 2019, since Monday). FOR mide el tramo (for six years, for five minutes).',
    chat: 'El jefe pregunta desde cuándo trabajas aquí. Dile que desde 2021.',
    lines: [
      ["I've lived here since 2019", 'Vivo aquí desde 2019.', 'since', '2019 es el punto de inicio: SINCE.'],
      ["I've lived here for six years", 'Vivo aquí desde hace seis años.', 'for', 'Seis años es un tramo: FOR.'],
      ["He's been sick since Monday morning", 'Él está enfermo desde el lunes por la mañana.', 'since', 'El lunes es el punto: SINCE.'],
      ["Wait here for five minutes", 'Espera aquí cinco minutos.', 'for', 'Cinco minutos es un tramo: FOR.'],
      ["I haven't seen him since last summer", 'No lo veo desde el verano pasado.', 'since', 'El verano pasado es el punto: SINCE.'],
      ["We worked for twelve hours yesterday", 'Ayer trabajamos doce horas.', 'for', 'Doce horas es un tramo: FOR.'],
      ["She has worked here since June", 'Ella trabaja aquí desde junio.', 'since', 'Junio es el punto de inicio: SINCE.']
    ]
  },
  {
    slug: 'actually-vs-currently-en-ingles', title: 'ACTUALLY vs. CURRENTLY', place: 'El trabajo', topic: 'Falsos amigos',
    intro: 'La trampa más famosa. ACTUALLY no es actualmente: es «en realidad». Actualmente se dice CURRENTLY.',
    art: '../../academy/assets/ganar-mas-espacio/thumb-dia-9.webp', options: ['actually', 'currently'],
    tip: 'ACTUALLY = en realidad, de hecho (corrige o sorprende). CURRENTLY = actualmente, ahora mismo.',
    chat: 'Alguien cree que vives en Manhattan. Corrige: en realidad vives en el Bronx.',
    lines: [
      ["Actually I live in the Bronx", 'En realidad vivo en el Bronx.', 'actually', 'Corrige lo que creían: ACTUALLY.'],
      ["I'm currently looking for a job", 'Actualmente estoy buscando trabajo.', 'currently', 'Ahora mismo: CURRENTLY.'],
      ["It looks expensive but actually it's cheap", 'Parece caro, pero en realidad es barato.', 'actually', 'Sorprende con la verdad: ACTUALLY.'],
      ["She currently works at night", 'Ella actualmente trabaja de noche.', 'currently', 'Su situación de ahora: CURRENTLY.'],
      ["Actually that's a great idea", 'En realidad es una gran idea.', 'actually', 'De hecho: ACTUALLY.'],
      ["We are currently at work", 'Actualmente estamos en el trabajo.', 'currently', 'Ahora mismo: CURRENTLY.'],
      ["Actually can I ask you something?", 'En realidad, ¿puedo preguntarte algo?', 'actually', 'Para abrir una corrección suave: ACTUALLY.']
    ]
  }
];
