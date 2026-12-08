/**
 * Realizador gramatical de KULE.
 *
 * Qué hace: convierte una estructura (sujeto, verbo, complemento, tiempo, polaridad)
 * en una oración y en tokens con sentido. Rechaza combinaciones que no sabe construir
 * y combinaciones semánticas absurdas. No pega palabras al azar.
 * Entrada: spec. Salida: { ok, text, tokens, status } o { ok:false, code, detail }.
 */
import { VERBS, NOUNS, PRONOUNS, isThirdSingular, contextualGloss } from './lexicon.mjs';

const token = (text, extra) => ({ text, ...extra });

function subjectToken(id, initial) {
  const p = PRONOUNS[id];
  if (!p) return null;
  const text = !initial ? p.text : id === 'i' ? 'I' : p.text.charAt(0).toUpperCase() + p.text.slice(1);
  return token(text, { lemma: id, senseId: 'pronoun.' + id, role: 'subject', gloss: p.gloss });
}

function nounPhrase(object) {
  const noun = NOUNS[object?.lemma];
  if (!noun) return { error: 'unknown-noun' };
  const words = [];
  if (object.article || noun.article) {
    const art = object.article || noun.article;
    if (art !== 'a') return { error: 'unsupported-article' };
    words.push(token('a', { lemma: 'a', senseId: 'det.a', role: 'determiner', gloss: 'un / una' }));
  }
  words.push(token(noun.lemma, { lemma: noun.lemma.toLowerCase(), senseId: 'noun.' + object.lemma, role: 'object', gloss: noun.gloss, semanticType: noun.type }));
  return { tokens: words, type: noun.type };
}

/**
 * Comprueba sujeto, marco verbal y tipo del complemento.
 * No publica «beber una mesa»: el objeto no es una bebida.
 */
export function checkSemantic(spec) {
  if (spec.pattern === 'because') {
    const left = checkSemantic(spec.left);
    if (!left.ok) return left;
    const right = checkSemantic(spec.right);
    if (!right.ok) return right;
    return { ok: true };
  }
  if (spec.pattern === 'know-wh') {
    if (!PRONOUNS[spec.subject] || !PRONOUNS[spec.embeddedSubject]) return fail('unknown-subject');
    if (spec.tense !== 'present' || spec.polarity !== 'positive') return fail('unsupported', 'know-wh solo en presente afirmativo');
    return { ok: true };
  }
  const verb = VERBS[spec.predicate];
  if (!verb || !PRONOUNS[spec.subject]) return fail('unknown-word');
  const complement = spec.complement;
  if (!complement) {
    if (verb.frames.requiresObject) return fail('missing-object', verb.lemma);
    return { ok: true };
  }
  if (complement.type === 'infinitive') {
    if (!verb.frames.infinitive) return fail('frame', verb.lemma + ' no lleva infinitivo');
    const inner = VERBS[complement.lemma];
    if (!inner) return fail('unknown-word', complement.lemma);
    if (complement.object) {
      const phrase = nounPhrase(complement.object);
      if (phrase.error) return fail(phrase.error);
      if (!inner.frames.noun.includes(phrase.type)) return fail('semantic-mismatch', inner.lemma + ' no admite ' + phrase.type);
    } else if (inner.frames.requiresObject) return fail('missing-object', inner.lemma);
    return { ok: true };
  }
  if (complement.type === 'noun') {
    const phrase = nounPhrase(complement);
    if (phrase.error) return fail(phrase.error);
    if (!verb.frames.noun.includes(phrase.type)) return fail('semantic-mismatch', verb.lemma + ' no admite ' + phrase.type);
    return { ok: true };
  }
  return fail('unsupported', 'complemento');
}

function fail(code, detail) {
  return { ok: false, code, detail: detail || code };
}

function supportedTense(spec) {
  if (spec.pattern) return true;
  const okTense = ['present', 'past', 'presentPerfect', 'goingTo'].includes(spec.tense);
  const okType = ['declarative', 'yesNo', 'wh'].includes(spec.sentenceType);
  if (!okTense || !okType) return false;
  if (spec.sentenceType === 'wh') {
    return spec.wh === 'what' && spec.tense === 'present' && spec.polarity === 'positive' && !spec.complement
      && ['want', 'need', 'like'].includes(spec.predicate);
  }
  if ((spec.tense === 'presentPerfect' || spec.tense === 'goingTo') && spec.polarity === 'negative') return false;
  return spec.polarity === 'positive' || spec.polarity === 'negative';
}

function verbToken(verb, form, text, subject) {
  return token(text, { lemma: verb.lemma, senseId: verb.sense, role: 'verb', form, gloss: contextualGloss(verb, form, subject) });
}

function complementTokens(complement, subject) {
  if (!complement) return [];
  if (complement.type === 'noun') return nounPhrase(complement).tokens;
  const inner = VERBS[complement.lemma];
  const out = [
    token('to', { lemma: 'to', senseId: 'grammar.infinitive', role: 'marker', gloss: 'marca de infinitivo; en español va dentro del verbo' }),
    verbToken(inner, 'base', inner.forms.base, subject),
  ];
  if (complement.object) out.push(...nounPhrase(complement.object).tokens);
  return out;
}

function finish(tokens, question) {
  const copy = tokens.map(item => ({ ...item }));
  const first = copy[0].text;
  copy[0].text = first === 'I' ? 'I' : first.charAt(0).toUpperCase() + first.slice(1);
  const text = copy.map(item => item.text).join(' ') + (question ? '?' : '.');
  return { ok: true, text, tokens: copy, status: ['GrammarValidated', 'SemanticallyValidated'] };
}

/**
 * Realiza una estructura ya filtrada. Si la semántica falla, no devuelve oración.
 * @param {object} spec
 */
export function realize(spec) {
  const semantic = checkSemantic(spec);
  if (!semantic.ok) return semantic;
  if (spec.pattern === 'because') {
    const left = realize(spec.left);
    const right = realize(spec.right);
    if (!left.ok) return left;
    if (!right.ok) return right;
    const leftText = left.text.replace(/\.$/, '');
    const rightText = right.text.replace(/\.$/, '');
    const rightClause = rightText.startsWith('I ') ? rightText : rightText.charAt(0).toLowerCase() + rightText.slice(1);
    const because = token('because', { lemma: 'because', senseId: 'conn.because', role: 'connector', gloss: 'porque' });
    return finish([...left.tokens, because, ...right.tokens.map((item, i) => i === 0 ? { ...item, text: rightClause.split(' ')[0] } : item)], false);
  }
  if (spec.pattern === 'know-wh') {
    const knower = VERBS.know;
    const wanted = VERBS.want;
    const third = isThirdSingular(spec.subject);
    const embeddedThird = isThirdSingular(spec.embeddedSubject);
    const tokens = [
      subjectToken(spec.subject, true),
      verbToken(knower, third ? 'third' : 'base', third ? knower.forms.third : knower.forms.base, spec.subject),
      token('what', { lemma: 'what', senseId: 'expr.what-clause', role: 'expression', gloss: 'lo que' }),
      subjectToken(spec.embeddedSubject, false),
      verbToken(wanted, embeddedThird ? 'third' : 'base', embeddedThird ? wanted.forms.third : wanted.forms.base, spec.embeddedSubject),
    ];
    return finish(tokens, false);
  }
  if (!supportedTense(spec)) return fail('unsupported', spec.tense + '/' + spec.sentenceType + '/' + spec.polarity);
  const verb = VERBS[spec.predicate];
  const third = isThirdSingular(spec.subject);
  const question = spec.sentenceType === 'yesNo' || spec.sentenceType === 'wh';
  const tail = complementTokens(spec.complement, spec.subject);

  if (spec.sentenceType === 'wh') {
    const aux = third ? 'does' : 'do';
    return finish([
      token('What', { lemma: 'what', senseId: 'wh.what', role: 'wh', gloss: 'qué' }),
      token(aux, { lemma: 'do', senseId: 'aux.do', role: 'auxiliary', gloss: aux === 'does' ? 'marca de pregunta' : 'marca de pregunta' }),
      subjectToken(spec.subject, false),
      verbToken(verb, 'base', verb.forms.base, spec.subject),
    ], true);
  }

  if (spec.tense === 'goingTo') {
    if (spec.complement?.type === 'infinitive') return fail('unsupported', 'going-to con otro infinitivo');
    const be = spec.subject === 'i' ? 'am' : third ? 'is' : 'are';
    const head = question
      ? [token(be, { lemma: 'be', senseId: 'aux.be', role: 'auxiliary', gloss: 'verbo de apoyo' }), subjectToken(spec.subject, false)]
      : [subjectToken(spec.subject, true), token(be, { lemma: 'be', senseId: 'aux.be', role: 'auxiliary', gloss: 'verbo de apoyo' })];
    return finish([
      ...head,
      token('going', { lemma: 'go', senseId: 'future.goingTo', role: 'construction', gloss: 'va a' }),
      token('to', { lemma: 'to', senseId: 'grammar.infinitive', role: 'marker', gloss: 'marca de infinitivo' }),
      verbToken(verb, 'base', verb.forms.base, spec.subject),
      ...tail.filter(item => item.role !== 'marker' && !(item.role === 'verb' && item.form === 'base' && item.lemma === verb.lemma)),
    ], question);
  }

  if (spec.tense === 'presentPerfect') {
    const have = third ? 'has' : 'have';
    const head = question
      ? [token(have, { lemma: 'have', senseId: 'aux.have', role: 'auxiliary', gloss: 'verbo de apoyo' }), subjectToken(spec.subject, false)]
      : [subjectToken(spec.subject, true), token(have, { lemma: 'have', senseId: 'aux.have', role: 'auxiliary', gloss: 'verbo de apoyo' })];
    return finish([...head, verbToken(verb, 'participle', verb.forms.participle, spec.subject), ...tail], question);
  }

  if (spec.tense === 'past' && spec.polarity === 'positive' && !question) {
    return finish([subjectToken(spec.subject, true), verbToken(verb, 'past', verb.forms.past, spec.subject), ...tail], false);
  }

  if (spec.tense === 'present' && spec.polarity === 'positive' && !question) {
    const form = third ? 'third' : 'base';
    return finish([
      subjectToken(spec.subject, true),
      verbToken(verb, form, third ? verb.forms.third : verb.forms.base, spec.subject),
      ...tail,
    ], false);
  }

  const aux = spec.tense === 'past' ? (spec.polarity === 'negative' ? "didn't" : 'did')
    : spec.polarity === 'negative' ? (third ? "doesn't" : "don't")
    : (third ? 'does' : 'do');
  if (question) {
    const auxBase = spec.tense === 'past' ? 'did' : third ? 'does' : 'do';
    return finish([
      token(auxBase, { lemma: 'do', senseId: 'aux.do', role: 'auxiliary', gloss: 'marca de pregunta' }),
      subjectToken(spec.subject, false),
      verbToken(verb, 'base', verb.forms.base, spec.subject),
      ...tail,
    ], true);
  }
  return finish([
    subjectToken(spec.subject, true),
    token(aux, { lemma: 'do', senseId: 'aux.do', role: 'auxiliary', gloss: aux.includes("n't") ? 'no' : 'marca' }),
    verbToken(verb, 'base', verb.forms.base, spec.subject),
    ...tail,
  ], false);
}
