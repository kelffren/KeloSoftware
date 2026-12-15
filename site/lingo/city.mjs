// Una fiesta en el Bronx. Cada capítulo tiene dos rutas elegibles, una conversación
// común, una pregunta que cambia según la ruta y un cierre. Los diálogos son de KELO.
import { recordAnswer, collectRewards } from './engine.mjs?v=city-1';

// La respuesta correcta se guarda por texto. El orden visible cambia en cada vuelta.
function line(prompt, goal, good, wrong, other, clue) {
  return { prompt, goal, good, choices: [good, wrong, other], clue };
}

export const chapters = [
  {
    title: 'La bodega de Rosa', speaker: 'Rosa', time: '7:00 a. m.', stamp: 'Invitación',
    setup: 'El sábado hay una fiesta en tu calle. Entra a la bodega y consigue una invitación.',
    start: line('Good morning! How are you?', 'Devuelve el saludo y di que estás bien.',
      'Good morning! I’m fine, thanks.', 'Good night. See you tomorrow.', 'Good morning! What time is it?',
      'Por la mañana se saluda con morning. I’m fine significa «estoy bien».'),
    fork: '¿A quién vas a llevar?',
    routes: [
      ['A mi hermana', line('Who’s coming with you?', 'Presenta a tu hermana.',
        'This is my sister.', 'I’m her brother.', 'This is my neighbor.', 'Sister significa hermana.')],
      ['A mi vecino', line('Is that your brother?', 'Aclara que es tu vecino.',
        'No, he’s my neighbor.', 'Yes, that’s my brother.', 'I live with my family.', 'Neighbor es alguien que vive cerca.')]
    ],
    end: line('Two tickets for Saturday. See you then!', 'Dale las gracias y confirma el día.',
      'Thanks! See you Saturday!', 'Thanks, see you Sunday!', 'Two more, please.', 'Saturday es sábado. Sunday es domingo.'),
    payoff: 'Rosa te da dos entradas. Falta encontrar el parque.'
  },
  {
    title: 'El tren equivocado', speaker: 'Jay', time: '8:15 a. m.', stamp: 'Mapa',
    setup: 'Vas al Bronx para ayudar con la fiesta. En el andén, el tren está a punto de salir.',
    start: line('This train goes downtown. Where are you going?', 'Pregunta si este tren va al Bronx.',
      'Does this train go to the Bronx?', 'When does the train leave?', 'I’m going downtown.', 'Does this train go to…? sirve para confirmar el destino.'),
    fork: 'Jay te ofrece dos rutas para ir al norte.',
    routes: [
      ['Metro directo', line('Take the uptown train across the platform.', 'Confirma que debes cruzar el andén.',
        'On the other side?', 'Down the stairs?', 'Outside the station?', 'Across significa al otro lado.')],
      ['Autobús', line('The bus stop is outside, on the left.', 'Comprueba dónde girar al salir.',
        'So I turn left?', 'Do I turn right?', 'Do I stay inside?', 'Left es izquierda. Right es derecha.')]
    ],
    end: line('Get off at the third stop.', 'Confirma cuántas paradas tienes que viajar.',
      'Three stops, right?', 'Two stops, right?', 'At three o’clock?', 'Third significa tercera, no una hora.'),
    payoff: 'Llegaste a la entrada del parque. El equipo necesita provisiones.'
  },
  {
    title: 'El pedido del deli', speaker: 'Sam', time: '10:30 a. m.', stamp: 'Desayuno',
    setup: 'Tienes diez dólares para comprar el desayuno de dos voluntarios.',
    start: line('What can I get you?', 'Pide dos sándwiches con cortesía.',
      'Two sandwiches, please.', 'How much is one?', 'Two coffees, please.', 'Sandwiches es el plural de sandwich.'),
    fork: 'Elige el pedido para los dos.',
    routes: [
      ['Sin queso', line('Do you want cheese on both?', 'Que ninguno lleve queso.',
        'No cheese on either, please.', 'Extra cheese on both.', 'Only on mine.', 'Not on either significa en ninguno de los dos.')],
      ['Con queso', line('Cheese on one or both?', 'Pide queso en los dos.',
        'On both, please.', 'Just one, please.', 'Neither, thanks.', 'Both significa ambos.')]
    ],
    end: line('That’s eight dollars. You gave me ten.', 'Te faltan dos dólares de cambio. Pídelos.',
      'Can I get my two dollars back?', 'Here are two more dollars.', 'Keep the change.', 'Get back es recuperar. Keep the change deja el cambio como propina.'),
    payoff: 'Dos sándwiches y el cambio exacto. Ahora te esperan en la cocina.'
  },
  {
    title: 'Tu turno en la cocina', speaker: 'Alex', time: '12:00 p. m.', stamp: 'Delantal',
    setup: 'La cocina está llena. El encargado busca a alguien para cubrir el turno de esta tarde.',
    start: line('Have you worked in a kitchen before?', 'Di que tienes experiencia en cocina.',
      'Yes, I’ve worked in a kitchen.', 'I’d like to try it someday.', 'I work from home.', 'Have you worked pregunta por experiencia previa.'),
    fork: 'Elige un puesto para el servicio.',
    routes: [
      ['Preparar comida', line('Can you chop the onions before lunch?', 'Acepta y pregunta dónde está la tabla.',
        'Sure. Where’s the cutting board?', 'Do you need more plates?', 'I’ll do it after lunch.', 'Cutting board es la tabla de cortar.')],
      ['Atender mesas', line('Table six is waiting for water.', 'Confirma que llevarás el agua enseguida.',
        'I’ll bring it right away.', 'I brought the check.', 'They can wait until six.', 'Right away significa enseguida.')]
    ],
    end: line('Can you stay until five?', 'Solo puedes quedarte hasta las cuatro.',
      'I can stay until four, but not five.', 'I’ll be here at four.', 'I can start at five.', 'Until señala la hora en que terminas.'),
    payoff: 'El encargado ajustó tu turno. Tienes tiempo de pasar por casa.'
  },
  {
    title: 'La llave del patio', speaker: 'Maya', time: '4:20 p. m.', stamp: 'Llave',
    setup: 'Las sillas de la fiesta están en el patio de tu edificio. Tu vecina puede abrirlo.',
    start: line('Are you looking for something?', 'Pregunta por la llave del patio.',
      'Do you have the key to the yard?', 'Can I pay the rent?', 'Did you lock your apartment?', 'Yard significa patio. Key es la llave.'),
    fork: '¿Cómo vas a mover las sillas?',
    routes: [
      ['En ascensor', line('The elevator is at the end of the hall.', 'Confirma que está al fondo del pasillo.',
        'All the way down the hall?', 'Across the street?', 'Right here by the door?', 'At the end indica el extremo más lejano.')],
      ['Por las escaleras', line('Those chairs are heavy!', 'Pide ayuda para bajarlas.',
        'Could you help me carry them downstairs?', 'I’ll take them upstairs.', 'Let’s leave them here.', 'Downstairs es hacia abajo. Upstairs es hacia arriba.')]
    ],
    end: line('Please bring the key back by six.', 'Promete devolverla antes de las seis.',
      'I’ll return it before six.', 'I’ll keep it overnight.', 'I’ll be back after six.', 'By six fija una hora límite. Before es antes.'),
    payoff: 'Ya hay sitio para todos. Una nube negra se acerca al parque.'
  },
  {
    title: 'Cambio de planes', speaker: 'Chris', time: '5:40 p. m.', stamp: 'Paraguas',
    setup: 'Empieza a llover. Tienes que avisar al equipo y proteger a los invitados.',
    start: line('What’s the weather like outside?', 'Explica que está lloviendo fuerte.',
      'It’s raining hard.', 'It might rain tomorrow.', 'It stopped raining.', 'It’s raining describe lo que ocurre ahora.'),
    fork: 'Elige dónde esperar la lluvia con el equipo.',
    routes: [
      ['En el centro comunitario', line('Is the community center open?', 'Confirma que abre hasta las ocho.',
        'Yes, it’s open until eight.', 'It opens at eight.', 'It closed at eight.', 'Open until significa abierto hasta.')],
      ['Bajo la carpa', line('Is there room for everyone under the tent?', 'Confirma que todos caben.',
        'Yes, there’s enough space.', 'Only two people fit.', 'We need another tent.', 'Enough significa suficiente.')]
    ],
    end: line('Should we cancel the party?', 'Propón retrasarla media hora sin cancelarla.',
      'Let’s start half an hour later.', 'Let’s call it off.', 'Let’s start half an hour earlier.', 'Later es más tarde. Call it off significa cancelar.'),
    payoff: 'Dejó de llover. Los músicos ya están aquí y te pasan el micrófono.'
  }
];

// La segunda ruta de cada escena lleva a una conversación y una consecuencia distintas.
const alternate = [
  [line('Does your neighbor need directions?', 'Pide la dirección del parque para tu vecino.',
    'Yes, what’s the address?', 'No, he knows the way.', 'Yes, what time is it?', 'Address es dirección. Directions son indicaciones.'),
    'Tu vecino guarda la dirección de Rosa en el teléfono. Siguiente paso, llegar al parque.'],
  [line('The bus is here! Do you need a transfer?', 'Pide un transbordo para continuar el viaje.',
    'Yes, a transfer, please.', 'No, I’m getting off here.', 'Just a map, please.', 'A transfer te permite pasar de una línea a otra.'),
    'El conductor te deja en la parada del mercado. El deli está justo enfrente.'],
  [line('With cheese it’s ten dollars. Cash or card?', 'Paga los diez dólares en efectivo.',
    'Cash. Here’s a ten.', 'I’ll use my card.', 'Here’s a five.', 'A ten es un billete de diez. Cash es efectivo.'),
    'Los dos sándwiches con queso costaron justo diez dólares. Sam te lleva a la cocina.'],
  [line('Table six wants to pay separately. Can you help?', 'Ofrece traer dos cuentas separadas.',
    'I’ll bring two separate checks.', 'Here’s one check for everyone.', 'Do you want more water?', 'En un restaurante de Nueva York, check es la cuenta.'),
    'Cada cliente pagó su parte. La mesa seis te agradece el servicio y terminas a tiempo.'],
  [line('I can help. How many chairs do we need?', 'Pide que cada uno lleve tres sillas.',
    'Let’s carry three each.', 'Only three in total.', 'I’ll carry all six alone.', 'Each significa cada uno.'),
    'Entre los dos bajaron seis sillas. Maya te avisa de que viene lluvia.'],
  [line('The tent is ready. Should we move the speakers?', 'Pide que pongan los altavoces bajo la carpa.',
    'Yes, put them under the tent.', 'Leave them in the rain.', 'Let’s turn up the music.', 'Under significa debajo de algo.'),
    'Los altavoces se quedaron secos y empieza la música. Rosa te ofrece el micrófono.']
];
chapters.forEach((chapter, i) => {
  chapter.routes[0].push(chapter.end, chapter.payoff);
  chapter.routes[1].push(...alternate[i]);
});

/** Busca la siguiente escena pendiente en el orden de la historia. */
export function nextStop(state, after) {
  const scores = stamps(state);
  for (let n = 1; n <= chapters.length; n++) {
    const i = (after + n) % chapters.length;
    if (!scores[i]) return i;
  }
  return 6;
}

/** Mezcla independiente por pregunta, estable al recargar y al pedir una pista. */
export function choiceOrder(t) {
  let seed = (t.seed ^ Math.imul(t.step + 1, 0x9e3779b9) ^ (t.route ?? 3)) >>> 0;
  const list = [0, 1, 2];
  for (let i = 2; i > 0; i--) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const j = Math.floor((seed / 4294967296) * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

// El cierre usa frases nuevas que reúnen las habilidades de los seis capítulos.
const finale = {
  title: 'La fiesta del Bronx', speaker: 'Rosa', time: '6:30 p. m.', stamp: 'Micrófono',
  setup: 'La calle está lista. Ayuda a los últimos invitados y abre la fiesta en inglés.',
  lines: [
    line('It’s evening. Can you welcome our guests?', 'Saluda a quienes acaban de llegar.',
      'Good evening, everyone!', 'Good night, everyone!', 'See you next time!', 'Al llegar, good evening. Al despedirse, good night.'),
    line('I’m at the station. How do I get there?', 'Indica que camine dos cuadras y gire a la derecha.',
      'Walk two blocks and turn right.', 'Turn left in two blocks.', 'Take the second train.', 'Block es cuadra. Right es derecha.'),
    line('How much is the food?', 'Explica que la comida es gratis.',
      'The food is free.', 'It’s three dollars.', 'Cash only.', 'Free significa gratis en este contexto.'),
    line('Who’s covering the next shift?', 'Ofrécete para cubrir el próximo turno.',
      'I can take the next shift.', 'My shift just ended.', 'I need the day off.', 'Take a shift significa encargarse de un turno.'),
    line('Where should I put the chairs?', 'Indica que las deje junto a la puerta.',
      'Leave them by the door.', 'Put them behind the building.', 'Take them back home.', 'By the door significa junto a la puerta.'),
    line('What if it rains again?', 'Invita a todos a pasar adentro si llueve.',
      'If it rains, let’s go inside.', 'We can stay outside in the rain.', 'The party is over.', 'Inside es adentro. Outside es afuera.')
  ],
  payoff: '¡Lo lograste! Llegaste con dos entradas y terminaste dando la bienvenida a todo el barrio.'
};
export const city = [...chapters, finale];

/** Las escenas se pueden jugar en paralelo. El cierre exige los seis sellos. */
export const stamps = state => city.map((_, i) => [1, 2, 3].includes(state.passport?.[i]) ? state.passport[i] : 0);
export function suggested(state) {
  const i = stamps(state).indexOf(0);
  return i < 0 ? 6 : i;
}

/** Una escena activa por capítulo, sin borrar la lección en curso. */
export function begin(state, id) {
  if (!city[id] || !Number.isInteger(id) || (id === 6 && suggested(state) !== 6)) return false;
  const old = state.trips?.[id];
  if (!state.trips || typeof state.trips !== 'object') state.trips = {};
  if (!old || !Number.isInteger(old.step) || old.step < 0 || old.step >= (id === 6 ? 6 : 3)
    || ![0, 1, null].includes(old.route) || !Array.isArray(old.misses) || !Number.isInteger(old.seed)) {
    state.trips[id] = { step: 0, route: null, misses: [], xp: 0, gems: 0, seed: Math.floor(Math.random() * 4294967296) };
  }
  return true;
}

/** Una bifurcación no puntúa. Todas las demás respuestas se validan por índice. */
export function turn(state, id) {
  const t = state.trips[id], c = city[id];
  if (id === 6) return c.lines[t.step];
  if (t.step === 1 && t.route == null) return null;
  return t.step === 0 ? c.start : c.routes[t.route ?? 0][t.step];
}

/** Confirma cada respuesta una sola vez. Repetir permite mejorar estrellas sin duplicar gemas. */
export function play(state, id, choice, now = new Date()) {
  const t = state.trips?.[id];
  if (!t || !Number.isInteger(choice)) return;
  const q = turn(state, id);
  if (!q) {
    if (choice !== 0 && choice !== 1) return;
    t.route = choice;
    return { fork: true };
  }
  if (!q.choices[choice]) return;
  if (q.choices[choice] !== q.good) {
    if (!t.misses.includes(t.step)) t.misses.push(t.step);
    return { wrong: true, clue: q.clue };
  }
  const key = 'city-' + id + '-' + t.step + (t.step > 0 && id !== 6 ? '-' + t.route : '');
  // Las decisiones narrativas no dan XP. Solo cuenta la primera resolución de cada frase.
  const xp = state.exerciseDone[key] ? 0 : recordAnswer(state, { id: key }, true, { now }).xpGained;
  t.xp += xp;
  t.gems += collectRewards(state, now);
  t.step++;
  if (t.step < (id === 6 ? 6 : 3)) return { xp };
  const stars = Math.max(1, 3 - t.misses.length);
  const previous = stamps(state)[id];
  const bonus = previous ? 0 : id === 6 ? 15 : 5;
  state.gems += bonus;
  state.passport = { ...state.passport, [id]: Math.max(previous, stars) };
  if (id !== 6) state.routes = { ...state.routes, [id]: (state.routes?.[id] || 0) | (1 << t.route) };
  delete state.trips[id];
  return { complete: true, stars, bonus, xp: t.xp, gems: t.gems + bonus, route: t.route };
}
