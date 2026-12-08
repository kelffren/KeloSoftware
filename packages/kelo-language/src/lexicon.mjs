/**
 * Léxico cerrado del fragmento que KULE sabe realizar.
 *
 * Qué hace: guarda formas, sentidos y marcos. No adivina irregulares.
 * Una palabra que no esté aquí no se conjuga. El rango NGSL se consulta aparte
 * y queda null si el archivo no lo trae.
 */

const verb = (base, third, past, participle, gloss, frames) => ({
  lemma: base,
  partOfSpeech: ['verb'],
  forms: { base, third, past, participle, gerund: base.endsWith('e') ? base.slice(0, -1) + 'ing' : base + 'ing' },
  sense: base === 'want' ? 'want.desire'
    : base === 'work' ? 'work.labor'
    : base === 'need' ? 'need.necessity'
    : base === 'drink' ? 'drink.consume'
    : base === 'learn' ? 'learn.acquire'
    : base === 'speak' ? 'speak.talk'
    : base === 'go' ? 'go.move'
    : base === 'like' ? 'like.enjoy'
    : base === 'know' ? 'know.fact'
    : base + '.sense',
  gloss,
  frames,
});

/** Verbos con formas explícitas. know solo entra en el patrón «know what». */
export const VERBS = {
  want: verb('want', 'wants', 'wanted', 'wanted', { base: 'quiero', third: 'quiere', past: 'quería', participle: 'querido', question: 'quieres' }, { infinitive: true, noun: ['beverage', 'money', 'thing'] }),
  work: verb('work', 'works', 'worked', 'worked', { base: 'trabajar', third: 'trabaja', past: 'trabajó', participle: 'trabajado' }, { infinitive: false, noun: [] }),
  need: verb('need', 'needs', 'needed', 'needed', { base: 'necesito', third: 'necesita', past: 'necesitaba', participle: 'necesitado', question: 'necesitas' }, { infinitive: true, noun: ['money', 'thing'] }),
  drink: verb('drink', 'drinks', 'drank', 'drunk', { base: 'beber', third: 'bebe', past: 'bebió', participle: 'bebido' }, { infinitive: false, noun: ['beverage'], requiresObject: true }),
  learn: verb('learn', 'learns', 'learned', 'learned', { base: 'aprender', third: 'aprende', past: 'aprendió', participle: 'aprendido' }, { infinitive: false, noun: [] }),
  speak: verb('speak', 'speaks', 'spoke', 'spoken', { base: 'hablar', third: 'habla', past: 'habló', participle: 'hablado' }, { infinitive: false, noun: ['language'] }),
  go: verb('go', 'goes', 'went', 'gone', { base: 'ir', third: 'va', past: 'fue', participle: 'ido' }, { infinitive: false, noun: [] }),
  like: verb('like', 'likes', 'liked', 'liked', { base: 'me gusta', third: 'le gusta', past: 'le gustaba', participle: 'gustado' }, { infinitive: true, noun: ['thing', 'beverage', 'money'] }),
  know: verb('know', 'knows', 'knew', 'known', { base: 'sé', third: 'sabe', past: 'sabía', participle: 'sabido' }, { infinitive: false, noun: [] }),
};

export const NOUNS = {
  water: { lemma: 'water', type: 'beverage', gloss: 'agua', article: null },
  money: { lemma: 'money', type: 'money', gloss: 'dinero', article: null },
  table: { lemma: 'table', type: 'furniture', gloss: 'mesa', article: 'a' },
  english: { lemma: 'English', type: 'language', gloss: 'inglés', article: null, proper: true, externalToNgsl: true },
};

export const PRONOUNS = {
  i: { lemma: 'i', text: 'I', person: 1, number: 'singular', gloss: 'yo' },
  you: { lemma: 'you', text: 'you', person: 2, number: 'singular', gloss: 'tú' },
  he: { lemma: 'he', text: 'he', person: 3, number: 'singular', gloss: 'él' },
  she: { lemma: 'she', text: 'she', person: 3, number: 'singular', gloss: 'ella' },
  we: { lemma: 'we', text: 'we', person: 1, number: 'plural', gloss: 'nosotros' },
  they: { lemma: 'they', text: 'they', person: 3, number: 'plural', gloss: 'ellos' },
};

export const isThirdSingular = id => PRONOUNS[id]?.person === 3 && PRONOUNS[id]?.number === 'singular';

const BY_SUBJECT = {
  want: { i: 'quiero', you: 'quieres', we: 'queremos', they: 'quieren', he: 'quiere', she: 'quiere' },
  need: { i: 'necesito', you: 'necesitas', we: 'necesitamos', they: 'necesitan', he: 'necesita', she: 'necesita' },
  like: { i: 'me gusta', you: 'te gusta', we: 'nos gusta', they: 'les gusta', he: 'le gusta', she: 'le gusta' },
  know: { i: 'sé', you: 'sabes', we: 'sabemos', they: 'saben', he: 'sabe', she: 'sabe' },
};

/** Significado contextual de una forma, según la persona. No es una traducción fija del lema. */
export function contextualGloss(verb, form, subject) {
  if (form === 'base' && BY_SUBJECT[verb.lemma]?.[subject]) return BY_SUBJECT[verb.lemma][subject];
  if (form === 'past' && verb.lemma === 'want') return 'quería';
  if (form === 'participle' && verb.lemma === 'want') return 'querido';
  return verb.gloss[form] || verb.gloss.base;
}
export function classifyForm(lemma, surface) {
  const verb = VERBS[lemma];
  if (!verb) return null;
  const hit = Object.entries(verb.forms).find(([, value]) => value === surface);
  return hit ? hit[0] : null;
}
