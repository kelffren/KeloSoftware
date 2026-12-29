// «Inglés para Ganar Más» — PRONUNCIACIÓN PALABRA POR PALABRA + HISTORIAL LOCAL.
// Compara la transcripción reconocida contra la frase objetivo (normalizando mayúsculas,
// puntuación y contracciones, con tolerancia difusa por palabra) y pinta cada palabra
// en verde (acertada) o coral suave (faltante). Guarda mejores puntajes en localStorage.

export const PRON_KEY = 'kelo-ganar-mas-pronuncia-v1';

const CONTRACTIONS = Object.freeze({
  "i'm": 'i am', "you're": 'you are', "he's": 'he is', "she's": 'she is', "it's": 'it is',
  "we're": 'we are', "they're": 'they are', "that's": 'that is', "what's": 'what is',
  "where's": 'where is', "there's": 'there is', "here's": 'here is', "who's": 'who is',
  "don't": 'do not', "doesn't": 'does not', "didn't": 'did not', "can't": 'can not',
  "cannot": 'can not', "won't": 'will not', "i'll": 'i will', "you'll": 'you will',
  "i'd": 'i would', "i've": 'i have', "let's": 'let us',
});

function cleanToken(raw) {
  return String(raw || '').toLowerCase().replace(/[’‘]/g, "'").replace(/[^a-z0-9']/g, '');
}

function expandTokens(text) {
  const parts = String(text || '').toLowerCase().replace(/[’‘]/g, "'").replace(/[^a-z0-9\s']/g, ' ').split(/\s+/).filter(Boolean);
  const out = [];
  for (const p of parts) {
    if (CONTRACTIONS[p]) out.push(...CONTRACTIONS[p].split(' '));
    else out.push(p.replace(/'/g, ''));
  }
  return out.filter(Boolean);
}

function levenshtein(a, b) {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
    }
    prev = cur;
  }
  return prev[b.length];
}

function fuzzyMatch(want, got) {
  if (!want || !got) return false;
  if (want === got) return true;
  const dist = levenshtein(want, got);
  const maxLen = Math.max(want.length, got.length);
  if (maxLen <= 3) return dist === 0;
  if (maxLen <= 6) return dist <= 1;
  return dist <= 2;
}

/**
 * Compara la frase objetivo palabra por palabra contra la transcripción reconocida.
 * Devuelve { words: [{ display, clean, matched, got }], matchedCount, totalCount, accuracy, missed }.
 */
export function matchWords(target, transcript) {
  const displayTokens = String(target || '').trim().split(/\s+/).filter(Boolean);
  const gotPool = expandTokens(transcript).map(w => ({ w, used: false }));
  const words = [];

  for (const display of displayTokens) {
    const rawClean = cleanToken(display);
    const expanded = CONTRACTIONS[rawClean] ? CONTRACTIONS[rawClean].split(' ') : [rawClean.replace(/'/g, '')];
    const clean = expanded.join(' ');
    if (!clean) continue;

    let allMatched = true;
    const matchedGot = [];
    const tentativelyUsed = [];

    for (const part of expanded) {
      let best = null;
      let bestDist = Infinity;
      for (const cand of gotPool) {
        if (cand.used) continue;
        if (fuzzyMatch(part, cand.w)) {
          const d = levenshtein(part, cand.w);
          if (d < bestDist) { bestDist = d; best = cand; }
        }
      }
      if (best) {
        best.used = true;
        tentativelyUsed.push(best);
        matchedGot.push(best.w);
      } else {
        allMatched = false;
      }
    }

    if (!allMatched) {
      for (const c of tentativelyUsed) c.used = false;
    }

    words.push({
      display,
      clean,
      matched: allMatched,
      got: allMatched ? matchedGot.join(' ') : null,
    });
  }

  const totalCount = words.length;
  const matchedCount = words.filter(w => w.matched).length;
  const accuracy = totalCount ? Math.round((matchedCount / totalCount) * 100) : 0;
  const missed = words.filter(w => !w.matched).map(w => w.display.replace(/[^a-zA-Z0-9'’-]/g, '') || w.display);
  return { words, matchedCount, totalCount, accuracy, missed };
}

export function readPronunciationStats(storage) {
  try {
    const v = JSON.parse(storage?.getItem?.(PRON_KEY) || 'null');
    return v && typeof v === 'object' ? v : {};
  } catch { return {}; }
}

/** Guarda el mejor resultado por frase en localStorage. */
export function recordPronunciation(storage, { day, phrase, accuracy, missed = [] } = {}) {
  if (!phrase) return null;
  const key = String(phrase).trim().toLowerCase();
  const all = readPronunciationStats(storage);
  const prev = all[key] || { day, phrase, best: 0, attempts: 0 };
  const next = {
    day: day ?? prev.day ?? 1,
    phrase,
    best: Math.max(prev.best || 0, Number(accuracy) || 0),
    last: Number(accuracy) || 0,
    attempts: (prev.attempts || 0) + 1,
    missed: Array.isArray(missed) ? missed.slice(0, 8) : [],
    updatedAt: Date.now(),
  };
  all[key] = next;
  try { storage?.setItem?.(PRON_KEY, JSON.stringify(all)); } catch {}
  return next;
}

/** Habla una frase despacio (~0.7) con SpeechSynthesis (o callback de respaldo). */
export function speakSlow(text, fallbackSpeak) {
  try {
    const ss = globalThis.speechSynthesis;
    if (ss && typeof globalThis.SpeechSynthesisUtterance === 'function') {
      ss.cancel();
      const u = new globalThis.SpeechSynthesisUtterance(String(text || ''));
      u.lang = 'en-US';
      u.rate = 0.7;
      const voices = ss.getVoices?.() || [];
      const en = voices.find(v => /^en[-_]US/i.test(v.lang)) || voices.find(v => /^en/i.test(v.lang));
      if (en) u.voice = en;
      ss.speak(u);
      return;
    }
  } catch {}
  if (typeof fallbackSpeak === 'function') fallbackSpeak(text, 0.7);
}

/** Pinta el feedback palabra por palabra + botones «Escúchalo lento» e «Intentar otra vez». */
export function renderWordFeedback(container, target, transcript, { onSlow, onRetry } = {}) {
  const res = matchWords(target, transcript);
  const wrap = document.createElement('div');
  wrap.className = 'gm-pron-feedback';
  wrap.setAttribute('aria-live', 'polite');

  const label = document.createElement('p');
  label.className = 'gm-pron-label';
  label.textContent = res.matchedCount === res.totalCount
    ? 'Pronunciación palabra por palabra · ¡Todas claras!'
    : 'Pronunciación palabra por palabra · ' + res.matchedCount + ' de ' + res.totalCount + ' claras';
  wrap.append(label);

  const row = document.createElement('div');
  row.className = 'gm-pron-words';
  row.lang = 'en';
  for (const w of res.words) {
    const span = document.createElement('span');
    span.className = 'gm-pron-word ' + (w.matched ? 'is-ok' : 'is-miss');
    span.textContent = w.display;
    span.setAttribute('aria-label', w.display + (w.matched ? ', bien pronunciada' : ', falta pulir'));
    row.append(span);
  }
  wrap.append(row);

  if (onSlow || onRetry) {
    const actions = document.createElement('div');
    actions.className = 'gm-pron-actions';
    if (onSlow) {
      const slowBtn = document.createElement('button');
      slowBtn.type = 'button';
      slowBtn.className = 'gm-pron-btn';
      slowBtn.textContent = '🐢 Escúchalo lento';
      slowBtn.addEventListener('click', () => onSlow(target));
      actions.append(slowBtn);
    }
    if (onRetry) {
      const retryBtn = document.createElement('button');
      retryBtn.type = 'button';
      retryBtn.className = 'gm-pron-btn is-retry';
      retryBtn.textContent = '↻ Intentar otra vez';
      retryBtn.addEventListener('click', () => onRetry());
      actions.append(retryBtn);
    }
    wrap.append(actions);
  }

  container.append(wrap);
  return res;
}
