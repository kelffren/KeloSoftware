// Mecánicas de hábito sano para «Inglés para Ganar Más» (cero servidor pago, cero datos falsos, diseño abierto sin tarjetas).
// Implementa 5 mejoras del catálogo /workspace/kelo-valor/habito/50-mejoras.md:
// #1 Sesión Express de 60 s | #2 Ancla de rutina diaria | #21 Banco de frases con shadowing 1-toque
// #22 Medidor de fuerza de memoria (Strength Meter) | #23 Contador real de frases dichas en voz alta

export const HABIT_KEY = 'kelo-ganar-mas-habito-v1';

export const ROUTINE_ANCHORS = Object.freeze([
  { id: 'bus', icon: '🚌', label: 'En el bus', cue: 'Tu momento en el bus' },
  { id: 'break', icon: '☕', label: 'En el break', cue: 'Tu momento en el break' },
  { id: 'night', icon: '🌙', label: 'Antes de dormir', cue: 'Tu momento antes de dormir' },
]);

export function readHabit(storage) {
  const empty = { anchor: '', spokenCount: 0, phraseMemory: {}, expressDoneDate: '' };
  try {
    const v = JSON.parse(storage.getItem(HABIT_KEY) || 'null');
    if (!v || typeof v !== 'object') return empty;
    return {
      anchor: typeof v.anchor === 'string' ? v.anchor : '',
      spokenCount: Number.isFinite(v.spokenCount) ? Math.max(0, Math.floor(v.spokenCount)) : 0,
      phraseMemory: v.phraseMemory && typeof v.phraseMemory === 'object' ? v.phraseMemory : {},
      expressDoneDate: typeof v.expressDoneDate === 'string' ? v.expressDoneDate : '',
    };
  } catch {
    return empty;
  }
}

export function writeHabit(storage, state) {
  try {
    storage.setItem(HABIT_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export function setRoutineAnchor(storage, anchorId) {
  const st = readHabit(storage);
  st.anchor = ROUTINE_ANCHORS.some(a => a.id === anchorId) ? anchorId : '';
  writeHabit(storage, st);
  return st;
}

export function getRoutineAnchor(storage) {
  const id = readHabit(storage).anchor;
  return ROUTINE_ANCHORS.find(a => a.id === id) || null;
}

export function recordSpokenPhrase(storage, phraseKey, now = Date.now()) {
  const st = readHabit(storage);
  st.spokenCount = (st.spokenCount || 0) + 1;
  if (phraseKey) {
    const prev = st.phraseMemory[phraseKey] || { reps: 0, lastAt: 0 };
    st.phraseMemory[phraseKey] = { reps: (prev.reps || 0) + 1, lastAt: now };
  }
  writeHabit(storage, st);
  return st;
}

/**
 * Medidor de fuerza de memoria (Strength Meter, inspirado en Half-Life Regression de Duolingo):
 * - Repasada hace < 2 días: 100% (Fresca)
 * - 2 a 4 días: 70% (Bien)
 * - 5+ días o nunca repasada en shadowing: 45% (Refrescar hoy)
 */
export function phraseStrength(memoryEntry, now = Date.now()) {
  if (!memoryEntry || !memoryEntry.lastAt) {
    return { pct: 50, label: 'Por practicar', tone: 'due' };
  }
  const days = Math.max(0, (now - memoryEntry.lastAt) / 86400000);
  if (days < 2) return { pct: 100, label: 'Fresca 100%', tone: 'fresh' };
  if (days < 5) return { pct: 70, label: 'Firme 70%', tone: 'mid' };
  return { pct: 40, label: 'Refrescar hoy', tone: 'due' };
}

const FALLBACK_PHRASES = {
  'My name is {name}.': 'Nice to meet you.',
  'Me llamo {name}.': 'Mucho gusto.',
  'Hello! My name is {name}.': 'Hello! Nice to meet you.',
  '¡Hola! Me llamo {name}.': '¡Hola! Mucho gusto.',
  'Hello, this is {name}.': 'Hello, good morning.',
  'Hola, soy {name}.': 'Hola, buenos días.',
  'Hello, this is {name} speaking.': 'Hello, how can I help you?',
  'Hola, habla {name}.': 'Hola, ¿cómo puedo ayudarle?',
  'I am from {country}.': 'I am new here.',
  'Soy de {countryEs}.': 'Acabo de llegar.',
  'I am from {country}. Now I work in New York.': 'I am new here. Now I work in New York.',
  'Soy de {countryEs}. Ahora trabajo en Nueva York.': 'Acabo de llegar. Ahora trabajo en Nueva York.',
};

/** Sustituye los datos reales del alumno; si faltan, usa una frase natural sin variables. */
export function habitPhrase(text, profile, lang = 'en') {
  const s = String(text ?? '');
  const clean = v => typeof v === 'string' ? v.replace(/[{}]/g, '').trim() : '';
  const values = { name: clean(profile?.name), country: clean(profile?.country), countryEs: clean(profile?.countryEs) };
  const tokens = [...s.matchAll(/\{([^{}]*)\}/g)].map(m => m[1]);
  if (tokens.some(k => !Object.hasOwn(values, k) || !values[k]) || /[{}]/.test(s.replace(/\{[^{}]*\}/g, ''))) {
    if (Object.hasOwn(FALLBACK_PHRASES, s)) return FALLBACK_PHRASES[s];
    return lang === 'es' ? 'Mucho gusto.' : 'Nice to meet you.';
  }
  return s.replace(/\{([^{}]*)\}/g, (_, k) => values[k]);
}

// Conserva la práctica que se guardó con la frase original antes de este arreglo.
function previousPhraseMemory(storage, item) {
  const st = readHabit(storage);
  const keys = [...new Set([item.en, item.rawEn])].filter(k => k && Object.hasOwn(st.phraseMemory, k));
  return { st, keys };
}

function phraseMemoryFor(storage, item) {
  const { st, keys } = previousPhraseMemory(storage, item);
  const entries = keys.map(k => st.phraseMemory[k]).filter(Boolean);
  if (!entries.length) return null;
  if (entries.length === 1) return entries[0];
  return {
    reps: entries.reduce((n, e) => n + (e.reps || 0), 0),
    lastAt: Math.max(...entries.map(e => e.lastAt || 0)),
  };
}

/**
 * Mejora #1 · Sesión Express de 60 segundos («Solo tengo 60 segundos · 1 frase ahora»).
 * Diseño abierto sin tarjetas; relieve 3D solo en botones tocables.
 */
export function renderExpress60s({ storage, dayObj, distractors = [], profile = null, onSpeak, onComplete }) {
  const wrap = document.createElement('section');
  wrap.className = 'gmh-express';
  wrap.setAttribute('aria-label', 'Sesión rápida de 60 segundos');

  const todayStr = new Date().toDateString();
  const st = readHabit(storage);
  const doneToday = st.expressDoneDate === todayStr;

  const anchor = getRoutineAnchor(storage);
  if (anchor) {
    const cue = document.createElement('p');
    cue.className = 'gmh-anchor-cue';
    cue.textContent = anchor.icon + ' ' + anchor.cue + ' · 60 segundos o lección completa';
    wrap.append(cue);
  }

  const toggleBtn = document.createElement('button');
  toggleBtn.type = 'button';
  toggleBtn.className = 'gmh-express-btn' + (doneToday ? ' is-done' : '');
  toggleBtn.textContent = doneToday
    ? '✓ Express de 60 s hecho hoy · Repetir 1 frase'
    : '⚡ Solo tengo 60 segundos · 1 frase ahora';

  const body = document.createElement('div');
  body.className = 'gmh-express-body';
  body.hidden = true;

  const phrase = dayObj?.phrases?.[0] || ['Hello! How can I help you today?', '¡Hola! ¿Cómo puedo ayudarle hoy?'];
  const en = habitPhrase(phrase[0], profile, 'en');
  const es = habitPhrase(phrase[1], profile, 'es');

  const head = document.createElement('div');
  head.className = 'gmh-express-head';
  const enEl = document.createElement('strong');
  enEl.lang = 'en';
  enEl.textContent = en;
  const audioBtns = document.createElement('div');
  audioBtns.className = 'gmh-audio-pair';
  const bNorm = document.createElement('button');
  bNorm.type = 'button';
  bNorm.className = 'gmh-mini-btn';
  bNorm.setAttribute('aria-label', 'Escuchar frase');
  bNorm.textContent = '🔊';
  bNorm.onclick = () => onSpeak?.(en, 0.95);
  const bSlow = document.createElement('button');
  bSlow.type = 'button';
  bSlow.className = 'gmh-mini-btn';
  bSlow.setAttribute('aria-label', 'Escuchar lento');
  bSlow.textContent = '🐢';
  bSlow.onclick = () => onSpeak?.(en, 0.65);
  audioBtns.append(bNorm, bSlow);
  head.append(enEl, audioBtns);

  const prompt = document.createElement('p');
  prompt.className = 'gmh-express-prompt';
  prompt.textContent = 'Escúchala, dila en voz alta y elige qué significa:';

  const optsWrap = document.createElement('div');
  optsWrap.className = 'gmh-express-opts';

  const fb = document.createElement('p');
  fb.className = 'gmh-express-fb';
  fb.setAttribute('role', 'status');

  const safeDistractors = distractors.filter(Boolean).map(x => habitPhrase(x, profile, 'es'));
  const pool = [es, ...[...new Set(safeDistractors.filter(x => x !== es))].slice(0, 2)];
  for (const extra of ['¿Cuánto cuesta esto?', 'Necesito ayuda con mi turno.', 'Hasta mañana.']) {
    if (pool.length >= 3) break;
    if (!pool.includes(extra)) pool.push(extra);
  }
  // Orden determinista por día para evitar saltos pero no siempre en posición 0
  const rot = (dayObj?.n || 1) % 3;
  const ordered = pool.map((_, i) => pool[(i + rot) % pool.length]);

  for (const optText of ordered) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'gmh-opt-btn';
    b.textContent = optText;
    b.onclick = () => {
      if (optText === es) {
        const curSt = readHabit(storage);
        const firstToday = curSt.expressDoneDate !== todayStr;
        curSt.expressDoneDate = todayStr;
        writeHabit(storage, curSt);
        recordSpokenPhrase(storage, en);
        b.classList.add('is-right');
        fb.className = 'gmh-express-fb is-ok';
        fb.textContent = firstToday
          ? '✓ ¡Listo en 60 s! Racha de hoy activa (+10 XP).'
          : '✓ ¡Bien! Frase fresca y lista para usar hoy.';
        toggleBtn.textContent = '✓ Express de 60 s hecho hoy · Repetir 1 frase';
        toggleBtn.classList.add('is-done');
        onComplete?.({ firstToday, phrase: en });
      } else {
        b.classList.add('is-wrong');
        fb.className = 'gmh-express-fb is-try';
        fb.textContent = 'Casi — escúchala una vez más y prueba otra opción (aquí equivocarse es gratis).';
      }
    };
    optsWrap.append(b);
  }

  body.append(head, prompt, optsWrap, fb);
  toggleBtn.onclick = () => {
    body.hidden = !body.hidden;
    if (!body.hidden) onSpeak?.(en, 0.95);
  };

  wrap.append(toggleBtn, body);
  return wrap;
}

/**
 * Mejoras #21, #22 y #23 · Banco de frases listas para usar hoy (shadowing 1-toque) + Medidor de fuerza de memoria.
 */
export function renderPhraseBank({ storage, days = [], doneDayNums = [], curDay = 1, profile = null, onSpeak, onPractice }) {
  const sec = document.createElement('section');
  sec.className = 'gmh-bank';
  sec.setAttribute('aria-label', 'Frases listas para usar hoy');

  const st = readHabit(storage);
  // Tomar las frases clave de los últimos días completados (o las 3 primeras del día actual si es alumno nuevo)
  const items = [];
  const sourceDays = doneDayNums.length
    ? doneDayNums.slice(-4).reverse()
    : [Math.min(Math.max(1, curDay), days.length || 1)];

  for (const dn of sourceDays) {
    const dObj = days[dn - 1];
    if (!dObj?.phrases?.length) continue;
    const take = doneDayNums.length ? dObj.phrases.slice(0, 1) : dObj.phrases.slice(0, 3);
    for (const [en, es] of take) {
      items.push({ day: dn, rawEn: en, en: habitPhrase(en, profile, 'en'), es: habitPhrase(es, profile, 'es') });
    }
  }

  const head = document.createElement('div');
  head.className = 'gmh-bank-head';
  const title = document.createElement('strong');
  title.textContent = doneDayNums.length
    ? '🗣️ Frases que ya dominas (' + (doneDayNums.length * 5) + ')'
    : '🗣️ Empieza repitiendo estas 3 frases';
  const spokenBadge = document.createElement('span');
  spokenBadge.className = 'gmh-spoken-count';
  const paintSpoken = () => {
    const c = readHabit(storage).spokenCount;
    spokenBadge.textContent = c > 0 ? c + (c === 1 ? ' vez hablada' : ' veces habladas') : 'Shadowing 1-toque';
  };
  paintSpoken();
  head.append(title, spokenBadge);
  sec.append(head);

  const list = document.createElement('div');
  list.className = 'gmh-bank-list';

  for (const item of items.slice(0, 4)) {
    const row = document.createElement('div');
    row.className = 'gmh-bank-row';

    const copy = document.createElement('div');
    copy.className = 'gmh-bank-copy';
    const enEl = document.createElement('strong');
    enEl.lang = 'en';
    enEl.textContent = item.en;
    const esEl = document.createElement('span');
    esEl.className = 'gmh-bank-es';
    esEl.textContent = item.es;

    const memEl = document.createElement('span');
    const paintMem = () => {
      const entry = phraseMemoryFor(storage, item);
      const str = phraseStrength(entry);
      memEl.className = 'gmh-mem gmh-mem--' + str.tone;
      memEl.textContent = str.label + (entry?.reps ? ' · ×' + entry.reps : '');
    };
    paintMem();
    copy.append(enEl, esEl, memEl);

    const actions = document.createElement('div');
    actions.className = 'gmh-bank-actions';
    const bAudio = document.createElement('button');
    bAudio.type = 'button';
    bAudio.className = 'gmh-mini-btn';
    bAudio.setAttribute('aria-label', 'Escuchar ' + item.en);
    bAudio.textContent = '🔊';
    bAudio.onclick = () => onSpeak?.(item.en, 0.95);

    const bSlow = document.createElement('button');
    bSlow.type = 'button';
    bSlow.className = 'gmh-mini-btn';
    bSlow.setAttribute('aria-label', 'Escuchar lento ' + item.en);
    bSlow.textContent = '🐢';
    bSlow.onclick = () => onSpeak?.(item.en, 0.65);

    const bSay = document.createElement('button');
    bSay.type = 'button';
    bSay.className = 'gmh-say-btn';
    bSay.textContent = 'La dije';
    bSay.onclick = () => {
      if (item.rawEn !== item.en) {
        const previous = phraseMemoryFor(storage, item);
        if (previous) {
          const { st, keys } = previousPhraseMemory(storage, item);
          for (const k of keys) delete st.phraseMemory[k];
          st.phraseMemory[item.en] = previous;
          writeHabit(storage, st);
        }
      }
      recordSpokenPhrase(storage, item.en);
      paintMem();
      paintSpoken();
      bSay.textContent = '✓ ¡Bien!';
      bSay.classList.add('is-said');
      onPractice?.(item.en);
    };

    actions.append(bAudio, bSlow, bSay);
    row.append(copy, actions);
    list.append(row);
  }

  sec.append(list);
  return sec;
}

/**
 * Mejora #2 · Selector de ancla de rutina diaria en el cierre («¿En qué momento de tu día practicas mejor?»).
 */
export function renderRoutineAnchor(storage, { onPick } = {}) {
  const sec = document.createElement('section');
  sec.className = 'gmh-anchor';
  sec.setAttribute('aria-label', 'Tu momento diario para estudiar');

  const lbl = document.createElement('strong');
  lbl.textContent = '¿En qué momento del día te queda más fácil practicar?';
  const note = document.createElement('span');
  note.className = 'gmh-anchor-note';

  const row = document.createElement('div');
  row.className = 'gmh-anchor-row';

  const paint = () => {
    const cur = readHabit(storage).anchor;
    const found = ROUTINE_ANCHORS.find(a => a.id === cur);
    note.textContent = found
      ? 'Guardado: ' + found.icon + ' ' + found.label + '. Repetir en el mismo momento vuelve el hábito automático.'
      : 'Elige 1 momento fijo de tu día (sin spam ni notificaciones molestas):';
    row.replaceChildren();
    for (const a of ROUTINE_ANCHORS) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'gmh-anchor-btn' + (cur === a.id ? ' is-on' : '');
      b.setAttribute('aria-pressed', String(cur === a.id));
      b.textContent = a.icon + ' ' + a.label;
      b.onclick = () => {
        setRoutineAnchor(storage, a.id);
        paint();
        onPick?.(a);
      };
      row.append(b);
    }
  };

  paint();
  sec.append(lbl, note, row);
  return sec;
}
