/**
 * Primeras 20 clases. La oración inglesa no está escrita aquí: la produce realize().
 * El español sí está escrito y revisado por el autor del motor. No es un dictamen de un lingüista externo.
 * Estado de publicación: reviewed-author. No se marca Approved.
 */
const inf = lemma => ({ type: 'infinitive', lemma });
const infObj = (lemma, object) => ({ type: 'infinitive', lemma, object: { lemma: object } });
const noun = lemma => ({ type: 'noun', lemma });
const clause = (subject, predicate, complement, tense, polarity, sentenceType) => ({
  subject, predicate, complement, tense, polarity, sentenceType,
});

export const SEEDS = [
  {
    id: 'kule-01', title: 'Quiero trabajar', minutes: 4, focus: 'want',
    contextEs: 'Imagina que es tu primer día y te preguntan qué quieres. Dices que quieres trabajar.',
    naturalEs: 'Quiero trabajar.',
    spec: clause('i', 'want', inf('work'), 'present', 'positive', 'declarative'),
    tip: 'Después de want, «to» no se traduce como «a». Want to work = querer trabajar.',
  },
  {
    id: 'kule-02', title: 'Ella quiere trabajar', minutes: 4, focus: 'wants',
    contextEs: 'Tu compañera dice lo que ella quiere en el trabajo. Escucha la -s de wants.',
    naturalEs: 'Ella quiere trabajar.',
    spec: clause('she', 'want', inf('work'), 'present', 'positive', 'declarative'),
    tip: 'Con she, he o it, en presente se añade -s: wants. No se dice she want.',
  },
  {
    id: 'kule-03', title: 'No quiero trabajar', minutes: 4, focus: "don't",
    contextEs: 'Hoy no te toca esa tarea. Lo dices con calma, sin la forma larga do not.',
    naturalEs: 'No quiero trabajar.',
    spec: clause('i', 'want', inf('work'), 'present', 'negative', 'declarative'),
    tip: "don't es la forma corta de do not. Se usa con I, you, we y they.",
  },
  {
    id: 'kule-04', title: '¿Quieres trabajar?', minutes: 4, focus: 'want',
    contextEs: 'El encargado te pregunta si quieres trabajar. La pregunta usa el verbo en base.',
    naturalEs: '¿Quieres trabajar?',
    spec: clause('you', 'want', inf('work'), 'present', 'positive', 'yesNo'),
    tip: 'En la pregunta se dice Do you want, no Do you wants.',
  },
  {
    id: 'kule-05', title: 'Ella quería trabajar', minutes: 4, focus: 'wanted',
    contextEs: 'Ayer tu compañera sí quería trabajar. El pasado wanted vale para todas las personas.',
    naturalEs: 'Ella quería trabajar.',
    spec: clause('she', 'want', inf('work'), 'past', 'positive', 'declarative'),
    tip: 'Wanted es el pasado de want. No cambia con she.',
  },
  {
    id: 'kule-06', title: '¿Ella quería trabajar?', minutes: 4, focus: 'want',
    contextEs: 'Preguntas por lo que ella quería ayer. Después de did, el verbo vuelve a la base.',
    naturalEs: '¿Ella quería trabajar?',
    spec: clause('she', 'want', inf('work'), 'past', 'positive', 'yesNo'),
    tip: 'Se dice Did she want, no Did she wanted.',
  },
  {
    id: 'kule-07', title: 'Ella ha querido trabajar', minutes: 4, focus: 'wanted',
    contextEs: 'Hablas de un deseo que ella ya ha tenido. Has va con el participio, no con la base.',
    naturalEs: 'Ella ha querido trabajar.',
    spec: clause('she', 'want', inf('work'), 'presentPerfect', 'positive', 'declarative'),
    tip: 'Has wanted usa el participio. No se dice has want.',
  },
  {
    id: 'kule-08', title: 'Ella va a trabajar', minutes: 4, focus: 'going',
    contextEs: 'Tu compañera ya tiene el plan de hoy. Is going to anuncia lo que va a hacer.',
    naturalEs: 'Ella va a trabajar.',
    spec: clause('she', 'work', null, 'goingTo', 'positive', 'declarative'),
    tip: 'Is going to va seguido del verbo en base: work, no works.',
  },
  {
    id: 'kule-09', title: '¿Qué quieres?', minutes: 4, focus: 'what',
    contextEs: 'Alguien te pregunta qué quieres. What, en esta pregunta, significa qué.',
    naturalEs: '¿Qué quieres?',
    spec: { subject: 'you', predicate: 'want', complement: null, tense: 'present', polarity: 'positive', sentenceType: 'wh', wh: 'what' },
    tip: 'What do you want? significa ¿Qué quieres? What aquí no es porque.',
  },
  {
    id: 'kule-10', title: 'Necesito dinero', minutes: 4, focus: 'need',
    contextEs: 'Dices la razón práctica, sin rodeos: hace falta dinero.',
    naturalEs: 'Necesito dinero.',
    spec: clause('i', 'need', noun('money'), 'present', 'positive', 'declarative'),
    tip: 'Need puede ir con una cosa. I need money = Necesito dinero.',
  },
  {
    id: 'kule-11', title: 'Porque necesito dinero', minutes: 4, focus: 'because',
    contextEs: 'Unes el deseo y la razón en una sola frase, como lo dirías en el trabajo.',
    naturalEs: 'Quiero trabajar porque necesito dinero.',
    spec: { pattern: 'because', left: clause('i', 'want', inf('work'), 'present', 'positive', 'declarative'), right: clause('i', 'need', noun('money'), 'present', 'positive', 'declarative') },
    tip: 'Because une la razón. Aquí significa porque, no por qué.',
  },
  {
    id: 'kule-12', title: 'Quiero aprender', minutes: 4, focus: 'learn',
    contextEs: 'Te preguntan qué quieres hacer con el inglés. Respondes que quieres aprender.',
    naturalEs: 'Quiero aprender.',
    spec: clause('i', 'want', inf('learn'), 'present', 'positive', 'declarative'),
    tip: 'En esta frase learn significa aprender, no el sustantivo aprendizaje.',
  },
  {
    id: 'kule-13', title: 'Quiero hablar inglés', minutes: 4, focus: 'speak',
    contextEs: 'Dices el objetivo con una frase corta. English siempre lleva mayúscula en inglés.',
    naturalEs: 'Quiero hablar inglés.',
    spec: clause('i', 'want', infObj('speak', 'english'), 'present', 'positive', 'declarative'),
    tip: 'English lleva mayúscula. En español, inglés va en minúscula.',
  },
  {
    id: 'kule-14', title: 'Quiero beber agua', minutes: 4, focus: 'drink',
    contextEs: 'En la cocina del trabajo pides agua. Drink, aquí, es beber.',
    naturalEs: 'Quiero beber agua.',
    spec: clause('i', 'want', infObj('drink', 'water'), 'present', 'positive', 'declarative'),
    tip: 'Drink pide una bebida. I want to drink a table no se acepta: una mesa no se bebe.',
  },
  {
    id: 'kule-15', title: 'Ella no quiere agua', minutes: 4, focus: "doesn't",
    contextEs: 'Tu compañera no quiere agua. Doesn\'t va con she, y el verbo vuelve a la base.',
    naturalEs: 'Ella no quiere beber agua.',
    spec: clause('she', 'want', infObj('drink', 'water'), 'present', 'negative', 'declarative'),
    tip: "Se dice doesn't want, no doesn't wants.",
  },
  {
    id: 'kule-16', title: 'Necesitamos ir', minutes: 4, focus: 'need',
    contextEs: 'El equipo tiene que salir. We need usa la forma base, no needs.',
    naturalEs: 'Necesitamos ir.',
    spec: clause('we', 'need', inf('go'), 'present', 'positive', 'declarative'),
    tip: 'Con we se dice need, no needs. Needs es solo para he, she o it.',
  },
  {
    id: 'kule-17', title: 'Él quiere agua', minutes: 4, focus: 'wants',
    contextEs: 'Un compañero quiere agua, sin verbo detrás. Want también acepta una cosa.',
    naturalEs: 'Él quiere agua.',
    spec: clause('he', 'want', noun('water'), 'present', 'positive', 'declarative'),
    tip: 'Want no siempre lleva to. He wants water = Él quiere agua.',
  },
  {
    id: 'kule-18', title: 'Me gusta trabajar', minutes: 4, focus: 'like',
    contextEs: 'Te preguntan si el trabajo te gusta. En español no se dice yo gusto.',
    naturalEs: 'Me gusta trabajar.',
    spec: clause('i', 'like', inf('work'), 'present', 'positive', 'declarative'),
    tip: 'I like to work se dice Me gusta trabajar. No se traduce yo gusto trabajar.',
  },
  {
    id: 'kule-19', title: 'Sé lo que quieres', minutes: 4, focus: 'know',
    contextEs: 'Le dices a alguien que entiendes lo que quiere, sin traducir what palabra por palabra.',
    naturalEs: 'Sé lo que quieres.',
    spec: { pattern: 'know-wh', subject: 'i', embeddedSubject: 'you', tense: 'present', polarity: 'positive' },
    tip: 'I know what you want = Sé lo que quieres. What aquí forma parte de lo que, no de una pregunta suelta.',
  },
  {
    id: 'kule-20', title: 'Ellos no quieren ir', minutes: 4, focus: "don't",
    contextEs: 'El grupo no se va. Con they se usa don\'t, nunca doesn\'t.',
    naturalEs: 'Ellos no quieren ir.',
    spec: clause('they', 'want', inf('go'), 'present', 'negative', 'declarative'),
    tip: "Con they se dice don't want. Doesn't es solo para he, she o it.",
  },
];
