/**
 * Validador de oraciones del fragmento.
 *
 * Qué hace: acepta solo lo que el realizador puede reconstruir igual, y nombra
 * el error cuando la forma verbal no concuerda (She want, Does she wants, didn't wanted).
 * Una oración desconocida no se da por buena.
 */
import { VERBS, NOUNS, PRONOUNS, classifyForm } from './lexicon.mjs';
import { realize } from './realize.mjs';

const PRON = new Set(Object.keys(PRONOUNS));
const AUX = new Set(['do', 'does', 'did', "don't", "doesn't", "didn't"]);

function norm(text) {
  return String(text || '').trim().replace(/[’]/g, "'").replace(/\s+/g, ' ');
}

function findVerb(surface) {
  const lower = surface.toLowerCase();
  for (const lemma of Object.keys(VERBS)) {
    const form = classifyForm(lemma, lower);
    if (form) return { lemma, form, surface: lower };
  }
  return null;
}

function readObject(words, index) {
  if (index >= words.length) return { object: null, index };
  if (words[index].toLowerCase() === 'a') {
    const noun = words[index + 1]?.toLowerCase();
    if (!NOUNS[noun]) return { error: 'unknown-word', detail: words[index + 1] || 'a' };
    return { object: { lemma: noun, article: 'a' }, index: index + 2 };
  }
  const noun = words[index].toLowerCase() === 'english' ? 'english' : words[index].toLowerCase();
  if (NOUNS[noun]) return { object: { lemma: noun }, index: index + 1 };
  return { object: null, index };
}

function complementAfter(words, index) {
  if (index >= words.length) return { complement: null, index };
  if (words[index].toLowerCase() === 'to') {
    const inner = findVerb(words[index + 1] || '');
    if (!inner || inner.form !== 'base') return { error: 'aux-form', detail: 'infinitivo' };
    const obj = readObject(words, index + 2);
    if (obj.error) return obj;
    return { complement: { type: 'infinitive', lemma: inner.lemma, object: obj.object || undefined }, index: obj.index };
  }
  const obj = readObject(words, index);
  if (obj.error) return obj;
  if (!obj.object) return { error: 'unknown-word', detail: words[index] };
  return { complement: { type: 'noun', ...obj.object }, index: obj.index };
}

/**
 * @param {string} text
 * @returns {{ok:boolean, code?:string, text?:string, spec?:object, tokens?:object[]}}
 */
export function validateSentence(text) {
  const clean = norm(text);
  if (!clean) return { ok: false, code: 'empty' };
  const question = clean.endsWith('?');
  const body = clean.replace(/[.?!]$/, '');
  const words = body.split(' ');
  const lower = words.map(w => w.toLowerCase());

  const becauseAt = lower.indexOf('because');
  if (becauseAt > 0) {
    const left = validateSentence(words.slice(0, becauseAt).join(' ') + '.');
    if (!left.ok) return left;
    const rightRaw = words.slice(becauseAt + 1).join(' ');
    const rightText = rightRaw.charAt(0).toUpperCase() + rightRaw.slice(1);
    const right = validateSentence(rightText + '.');
    if (!right.ok) return right;
    return canonical({ pattern: 'because', left: left.spec, right: right.spec }, clean, question);
  }

  const spec = parseClause(lower, question);
  if (!spec.ok) return spec;
  return canonical(spec.spec, clean, question);
}

function canonical(spec, clean, question) {
  const made = realize(spec);
  if (!made.ok) return made;
  const expected = question ? made.text : made.text;
  const got = question ? (clean.endsWith('?') ? clean : clean + '?') : (clean.endsWith('.') ? clean : clean + '.');
  if (got !== expected) return { ok: false, code: 'not-canonical', detail: expected, spec };
  return { ok: true, code: 'accepted', text: made.text, spec, tokens: made.tokens, status: made.status };
}

function parseClause(lower, question) {
  if (lower[0] === 'what' && (lower[1] === 'do' || lower[1] === 'does')) {
    const subject = lower[2];
    const verb = findVerb(lower[3] || '');
    if (!PRON.has(subject) || !verb) return { ok: false, code: 'unknown-word' };
    if (verb.form !== 'base') return { ok: false, code: 'aux-form', detail: lower[3] };
    if (lower.length !== 4) return { ok: false, code: 'unsupported' };
    return { ok: true, spec: { subject, predicate: verb.lemma, tense: 'present', polarity: 'positive', sentenceType: 'wh', wh: 'what' } };
  }

  if (lower.includes('what') && (lower[1] === 'know' || lower[1] === 'knows')) {
    const subject = lower[0];
    const whatAt = lower.indexOf('what');
    const embedded = lower[whatAt + 1];
    const verb = findVerb(lower[whatAt + 2] || '');
    if (!PRON.has(subject) || !PRON.has(embedded) || !verb || verb.lemma !== 'want') return { ok: false, code: 'unsupported' };
    const knowForm = lower[1] === 'knows' ? 'third' : 'base';
    if (classifyForm('know', lower[1]) !== knowForm) return { ok: false, code: 'agreement' };
    const embeddedForm = subjectFormExpected(embedded);
    if (verb.form !== embeddedForm) return { ok: false, code: 'agreement', detail: lower[whatAt + 2] };
    if (lower.length !== whatAt + 3) return { ok: false, code: 'unsupported' };
    return { ok: true, spec: { pattern: 'know-wh', subject, embeddedSubject: embedded, tense: 'present', polarity: 'positive' } };
  }

  let index = 0;
  let subject;
  let tense = 'present';
  let polarity = 'positive';
  let aux = null;

  if (AUX.has(lower[0]) && PRON.has(lower[1])) {
    aux = lower[0];
    subject = lower[1];
    index = 2;
    if (aux === 'did' || aux === "didn't") tense = 'past';
    if (aux.endsWith("n't")) polarity = 'negative';
    if (!question && polarity === 'positive') return { ok: false, code: 'unsupported', detail: 'auxiliar suelto' };
  } else if (PRON.has(lower[0])) {
    subject = lower[0];
    index = 1;
    if (AUX.has(lower[1])) {
      aux = lower[1];
      index = 2;
      if (aux === 'did' || aux === "didn't") tense = 'past';
      if (aux.includes("n't")) polarity = 'negative';
    }
  } else return { ok: false, code: 'unknown-word', detail: lower[0] };

  if (['am', 'is', 'are'].includes(lower[index]) && lower[index + 1] === 'going' && lower[index + 2] === 'to') {
    const verb = findVerb(lower[index + 3] || '');
    if (!verb) return { ok: false, code: 'unknown-word' };
    if (verb.form !== 'base') return { ok: false, code: 'aux-form', detail: lower[index + 3] };
    const rest = complementAfter(lower, index + 4);
    if (rest.error) return { ok: false, code: rest.error, detail: rest.detail };
    if (rest.index !== lower.length) return { ok: false, code: 'unsupported' };
    return { ok: true, spec: { subject, predicate: verb.lemma, complement: rest.complement, tense: 'goingTo', polarity: 'positive', sentenceType: question ? 'yesNo' : 'declarative' } };
  }

  const perfect = findVerb(lower[index + 1] || '');
  if ((lower[index] === 'has' || lower[index] === 'have') && perfect && VERBS[perfect.lemma].forms.participle === perfect.surface) {
    const rest = complementAfter(lower, index + 2);
    if (rest.error) return { ok: false, code: rest.error, detail: rest.detail };
    if (rest.index !== lower.length) return { ok: false, code: 'unsupported' };
    return { ok: true, spec: { subject, predicate: perfect.lemma, complement: rest.complement, tense: 'presentPerfect', polarity: 'positive', sentenceType: question ? 'yesNo' : 'declarative' } };
  }

  const verb = findVerb(lower[index] || '');
  if (!verb) return { ok: false, code: 'unknown-word', detail: lower[index] };
  if (aux && verb.form !== 'base') return { ok: false, code: 'aux-form', detail: lower[index] };
  if (!aux && !question && polarity === 'positive' && verb.form !== 'past' && verb.form !== 'participle') {
    if (verb.form !== subjectFormExpected(subject)) return { ok: false, code: 'agreement', detail: lower[index] };
  }
  if (!aux && verb.form === 'past') tense = 'past';
  if (!aux && verb.form === 'third') tense = 'present';
  const rest = complementAfter(lower, index + 1);
  if (rest.error) return { ok: false, code: rest.error, detail: rest.detail };
  if (rest.index !== lower.length) return { ok: false, code: 'unsupported' };
  return {
    ok: true,
    spec: {
      subject,
      predicate: verb.lemma,
      complement: rest.complement,
      tense,
      polarity,
      sentenceType: question ? 'yesNo' : 'declarative',
    },
  };
}

function subjectFormExpected(subject) {
  return subject === 'he' || subject === 'she' ? 'third' : 'base';
}
