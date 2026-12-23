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
  }
];
