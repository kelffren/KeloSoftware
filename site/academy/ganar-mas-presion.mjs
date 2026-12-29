// Presión y tensión sana en «Inglés para Ganar Más» (cero servidor pago, sin bloqueos ni corazones).
// La presión recae SOLO sobre XP, combo y récords, nunca sobre el avance del alumno.
// Reutiliza kelo-haptics.mjs (#914) y kelo-celebrate.mjs (#914) sin duplicarlos.

import { haptic } from './kelo-haptics.mjs';
import { celebrateAcademy } from './kelo-celebrate.mjs';
import { habitPhrase } from './ganar-mas-habito.mjs?v=habito-3';

export const RELAXED_KEY = 'kelo-ganar-mas-relajado-v1';
export const LIGHTNING_KEY = 'kelo-ganar-mas-relampago-v1';

const reducedMotion = () => {
  try { return !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches; } catch { return false; }
};

const soundMuted = (storage = globalThis.localStorage) => {
  try { return storage?.getItem('kelo-ganar-mas-cine-sound') === 'off'; } catch { return false; }
};

/* ——— 6. Toggle «Modo relajado (sin tiempo)» (apagado por defecto) ——— */
export function isRelaxedMode(storage = globalThis.localStorage) {
  try { return storage?.getItem(RELAXED_KEY) === 'on'; } catch { return false; }
}

export function setRelaxedMode(on, storage = globalThis.localStorage) {
  try { storage?.setItem(RELAXED_KEY, on ? 'on' : 'off'); return true; } catch { return false; }
}

/** Fila abierta (sin tarjeta) para la pestaña «Yo», con el mismo estilo de renderHapticsToggle. */
export function renderRelaxedToggle(storage = globalThis.localStorage) {
  const doc = globalThis.document;
  const row = doc.createElement('div');
  row.className = 'kh-toggle-row gmp-relaxed-row';
  const copy = doc.createElement('div');
  copy.className = 'kh-toggle-copy';
  const title = doc.createElement('strong');
  title.textContent = 'Modo relajado (sin tiempo)';
  const sub = doc.createElement('span');
  sub.textContent = 'Apaga el reloj por pregunta y las sacudidas al fallar';
  copy.append(title, sub);

  const sw = doc.createElement('button');
  sw.type = 'button';
  sw.className = 'kh-toggle gmp-relaxed-toggle';
  sw.setAttribute('role', 'switch');
  sw.setAttribute('aria-label', 'Modo relajado sin tiempo');
  const knob = doc.createElement('span'); knob.className = 'kh-toggle-knob'; knob.setAttribute('aria-hidden', 'true');
  const state = doc.createElement('span'); state.className = 'kh-toggle-state';
  sw.append(knob, state);

  const paint = () => {
    const on = isRelaxedMode(storage);
    sw.classList.toggle('is-on', on);
    sw.setAttribute('aria-checked', String(on));
    state.textContent = on ? 'Sí' : 'No';
  };
  paint();
  sw.addEventListener('click', () => {
    const next = !isRelaxedMode(storage);
    setRelaxedMode(next, storage);
    paint();
    haptic('tap');
  });
  row.append(copy, sw);
  return row;
}

/* ——— 1. Tiempo adaptativo + 3. Multiplicador de combo ——— */
export function computeQuestionSeconds({ dayN = 1, isAudio = false, recentAccuracy = 0.75 } = {}) {
  let secs = dayN <= 3 ? 18 : 12;
  if (isAudio) secs += 4;
  if (recentAccuracy < 0.6) secs += 3;
  else if (recentAccuracy >= 0.85 && dayN > 3) secs -= 2;
  return Math.max(8, Math.min(24, Math.round(secs)));
}

export function comboMultiplier(combo = 0) {
  if (combo >= 5) return 5;
  if (combo >= 3) return 3;
  if (combo >= 2) return 2;
  return 1;
}

/* ——— Web Audio corto y ligero: latido + cristal roto (sin archivos) ——— */
let audioCtx = null;
function getCtx() {
  const w = globalThis.window;
  if (!w) return null;
  const AC = w.AudioContext || w.webkitAudioContext;
  if (!AC) return null;
  audioCtx ??= new AC();
  if (audioCtx.state === 'suspended') audioCtx.resume?.().catch?.(() => {});
  return audioCtx;
}

export function playHeartbeat(urgency = 1, storage = globalThis.localStorage) {
  if (soundMuted(storage)) return;
  try {
    const ctx = getCtx();
    if (!ctx) return;
    const now = ctx.currentTime + 0.005;
    const gainPeak = Math.min(0.16, 0.07 + urgency * 0.025);
    const freqs = [62 + urgency * 8, 50 + urgency * 6];
    freqs.forEach((f, idx) => {
      const t = now + idx * 0.11;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f * 1.3, t);
      osc.frequency.exponentialRampToValueAtTime(f, t + 0.07);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(gainPeak, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
      osc.connect(g); g.connect(ctx.destination);
      osc.start(t); osc.stop(t + 0.1);
    });
  } catch {}
}

export function playGlassBreak(storage = globalThis.localStorage) {
  if (soundMuted(storage)) return;
  try {
    const ctx = getCtx();
    if (!ctx) return;
    const now = ctx.currentTime + 0.004;
    // Ruido corto filtrado (chasquido de cristal)
    const len = Math.floor(ctx.sampleRate * 0.12);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.35));
    const noise = ctx.createBufferSource();
    noise.buffer = buf;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(2400, now);
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.11, now);
    ng.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);
    noise.connect(hp); hp.connect(ng); ng.connect(ctx.destination);
    noise.start(now);
    // 3 fragmentos agudos descendentes
    [[2350, 0.0], [1820, 0.025], [1390, 0.055]].forEach(([f, off]) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now + off);
      osc.frequency.exponentialRampToValueAtTime(f * 0.62, now + off + 0.09);
      g.gain.setValueAtTime(0.0001, now + off);
      g.gain.exponentialRampToValueAtTime(0.075, now + off + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, now + off + 0.095);
      osc.connect(g); g.connect(ctx.destination);
      osc.start(now + off); osc.stop(now + off + 0.11);
    });
  } catch {}
}

/* ——— 1. Barra de tiempo por pregunta + 3. Aviso «¡No lo pierdas!» ——— */
export function mountQuestionTimer({
  host,
  totalSeconds = 12,
  storage = globalThis.localStorage,
  getCombo = () => 0,
  onCriticalChange = () => {},
  onTimeout = () => {},
}) {
  if (!host || isRelaxedMode(storage)) {
    return { stop() {}, getLeft: () => totalSeconds, active: false };
  }
  const doc = globalThis.document;
  const wrap = doc.createElement('div');
  wrap.className = 'gmp-tbar';
  wrap.setAttribute('data-zone', 'green');

  const top = doc.createElement('div');
  top.className = 'gmp-tbar-top';
  const secsEl = doc.createElement('span');
  secsEl.className = 'gmp-tbar-secs';
  secsEl.textContent = totalSeconds + ' s';
  const warnEl = doc.createElement('span');
  warnEl.className = 'gmp-tbar-warn';
  warnEl.hidden = true;
  warnEl.textContent = '🔥 ¡No lo pierdas!';
  top.append(secsEl, warnEl);

  const track = doc.createElement('div');
  track.className = 'gmp-tbar-track';
  const fill = doc.createElement('span');
  fill.className = 'gmp-tbar-fill';
  fill.style.width = '100%';
  track.append(fill);
  wrap.append(top, track);
  host.append(wrap);

  let left = totalSeconds;
  let stopped = false;
  let lastBeatAt = 0;
  let wasCritical = false;

  const paint = () => {
    const ratio = Math.max(0, Math.min(1, left / totalSeconds));
    fill.style.width = (ratio * 100).toFixed(1) + '%';
    const zone = left <= 3 || ratio <= 0.25 ? 'red' : ratio <= 0.55 ? 'orange' : 'green';
    wrap.setAttribute('data-zone', zone);
    secsEl.textContent = Math.max(0, Math.ceil(left)) + ' s';
    const comboNow = Number(getCombo?.() || 0);
    const critical = left <= 3 && left > 0;
    warnEl.hidden = !(critical && comboNow >= 2);
    if (critical !== wasCritical) {
      wasCritical = critical;
      onCriticalChange(critical && comboNow >= 2);
    }
  };
  paint();

  const iv = globalThis.setInterval(() => {
    if (stopped) return;
    if (!wrap.isConnected) { stop(); return; }
    if (doc.hidden || doc.querySelector('dialog[open]')) return;
    left = Math.max(0, left - 0.1);
    paint();
    if (left <= 3 && left > 0) {
      const now = Date.now();
      const beatGap = left <= 1 ? 360 : left <= 2 ? 520 : 720;
      if (now - lastBeatAt >= beatGap) {
        lastBeatAt = now;
        const urgency = left <= 1 ? 3 : left <= 2 ? 2 : 1;
        playHeartbeat(urgency, storage);
        const c = Number(getCombo?.() || 0);
        if (c >= 2) haptic('combo', { n: Math.min(5, c) });
        else haptic('error');
      }
    }
    if (left <= 0) {
      stop();
      onTimeout();
    }
  }, 100);

  function stop() {
    if (stopped) return;
    stopped = true;
    globalThis.clearInterval(iv);
    onCriticalChange(false);
    wrap.classList.add('is-stopped');
  }

  return { stop, getLeft: () => left, active: true, node: wrap };
}

/* ——— 2. Fallo con impacto (respeta Día 1 error suave, Modo relajado y reduced-motion) ——— */
export function triggerFailImpact({
  root,
  host,
  dayN = 2,
  hadCombo = false,
  storage = globalThis.localStorage,
}) {
  const softDay1 = dayN === 1;
  const relaxed = isRelaxedMode(storage);
  const reduced = reducedMotion();

  if (softDay1) return { mode: 'soft-day1', glass: false, shook: false };

  haptic('error');
  let glass = false;
  if (hadCombo && !relaxed) {
    playGlassBreak(storage);
    glass = true;
  }

  let shook = false;
  if (root) {
    root.classList.remove('gmp-impact-color', 'gmp-impact-shake');
    void root.offsetWidth;
    root.classList.add('gmp-impact-color');
    if (!relaxed && !reduced) {
      root.classList.add('gmp-impact-shake');
      shook = true;
    }
    globalThis.setTimeout(() => {
      root.classList.remove('gmp-impact-color', 'gmp-impact-shake');
    }, 420);
  }

  if (host && hadCombo) {
    const note = globalThis.document.createElement('p');
    note.className = 'gmp-combo-broken';
    note.setAttribute('role', 'status');
    note.textContent = '💥 Combo roto · se perdió el bonus de esta pregunta';
    host.prepend(note);
  }

  return { mode: reduced ? 'reduced' : relaxed ? 'relaxed' : 'impact', glass, shook };
}

/* ——— 5. «Salva tu puntuación» (preguntas falladas vuelven al final) ——— */
export function createMissedQueue() {
  const items = [];
  const seen = new Set();
  return {
    add(q) {
      if (!q || !q.prompt || !Array.isArray(q.options) || seen.has(q.prompt)) return false;
      seen.add(q.prompt);
      items.push({ ...q, xpRecover: q.xpRecover || 5 });
      return true;
    },
    list() { return items.slice(); },
    get size() { return items.length; },
  };
}

export function renderSaveScoreStep({ host, missed = [], onRecoverXp, onDone }) {
  const doc = globalThis.document;
  host.replaceChildren();
  const wrap = doc.createElement('section');
  wrap.className = 'gmp-save';
  wrap.setAttribute('aria-label', 'Salva tu puntuación');

  let idx = 0;
  let recovered = 0;

  const paint = () => {
    wrap.replaceChildren();
    if (idx >= missed.length) {
      const doneTitle = doc.createElement('h3');
      doneTitle.className = 'gmp-save-title';
      doneTitle.textContent = recovered > 0
        ? '🛡️ ¡Puntuación salvada! +' + recovered + ' XP recuperados'
        : 'Repaso rápido terminado';
      const doneSub = doc.createElement('p');
      doneSub.className = 'gmp-save-sub';
      doneSub.textContent = 'Todo lo que repasaste queda más firme para mañana.';
      const go = doc.createElement('button');
      go.type = 'button';
      go.className = 'gm30-cta';
      go.textContent = 'Ver mi resultado final';
      go.onclick = () => onDone?.(recovered);
      wrap.append(doneTitle, doneSub, go);
      return;
    }

    const q = missed[idx];
    const kicker = doc.createElement('p');
    kicker.className = 'gmp-save-kicker';
    kicker.textContent = '🛡️ SALVA TU PUNTUACIÓN · ' + (idx + 1) + ' DE ' + missed.length;
    const title = doc.createElement('h3');
    title.className = 'gmp-save-title';
    title.textContent = q.prompt;
    const sub = doc.createElement('p');
    sub.className = 'gmp-save-sub';
    sub.textContent = 'Si la aciertas ahora recuperas +' + q.xpRecover + ' XP (sin límite de tiempo).';

    const opts = doc.createElement('div');
    opts.className = 'gm30-options';
    const fb = doc.createElement('p');
    fb.className = 'gmp-save-fb';
    fb.setAttribute('role', 'status');

    let answered = false;
    q.options.forEach((optText, i) => {
      const b = doc.createElement('button');
      b.type = 'button';
      b.className = 'gm30-option';
      b.textContent = optText;
      b.onclick = () => {
        if (answered) return;
        answered = true;
        const ok = i === q.correct;
        if (ok) {
          recovered += q.xpRecover;
          onRecoverXp?.(q.xpRecover);
          haptic('acierto');
          b.classList.add('right');
          fb.className = 'gmp-save-fb is-ok';
          fb.textContent = '✓ ¡Recuperaste +' + q.xpRecover + ' XP!';
        } else {
          haptic('error');
          b.classList.add('wrong');
          fb.className = 'gmp-save-fb is-miss';
          fb.textContent = 'La respuesta era: «' + q.options[q.correct] + '». Seguimos sin perder tu avance.';
        }
        const nextBtn = doc.createElement('button');
        nextBtn.type = 'button';
        nextBtn.className = 'gm30-cta';
        nextBtn.textContent = idx + 1 < missed.length ? 'Siguiente oportunidad' : 'Ver mi resultado final';
        nextBtn.onclick = () => { idx++; paint(); };
        wrap.append(nextBtn);
      };
      opts.append(b);
    });

    const skip = doc.createElement('button');
    skip.type = 'button';
    skip.className = 'gmp-save-skip';
    skip.textContent = 'Saltar e ir al resultado';
    skip.onclick = () => onDone?.(recovered);

    wrap.append(kicker, title, sub, opts, fb, skip);
  };

  paint();
  host.append(wrap);
  return wrap;
}

/* ——— 4. Ronda relámpago de 30 s al final de cada lección ——— */
export function readLightningRecord(storage = globalThis.localStorage) {
  try {
    const v = JSON.parse(storage?.getItem(LIGHTNING_KEY) || 'null');
    return v && Number.isFinite(v.best) ? { best: Math.max(0, Math.floor(v.best)), date: v.date || '' } : { best: 0, date: '' };
  } catch { return { best: 0, date: '' }; }
}

export function saveLightningRecord(score, storage = globalThis.localStorage) {
  const prev = readLightningRecord(storage);
  const s = Math.max(0, Math.floor(Number(score) || 0));
  const beaten = s > prev.best && s > 0;
  const best = beaten ? s : prev.best;
  if (beaten) {
    try { storage?.setItem(LIGHTNING_KEY, JSON.stringify({ best, date: new Date().toISOString().slice(0, 10) })); } catch {}
  }
  return { best, prevBest: prev.best, beaten };
}

export function renderLightningRound({ dayObj, allDays = [], profile = null, storage = globalThis.localStorage, onAwardXp }) {
  const doc = globalThis.document;
  const sec = doc.createElement('section');
  sec.className = 'gmp-lightning';
  sec.setAttribute('aria-label', 'Ronda relámpago de 30 segundos');

  const relaxed = isRelaxedMode(storage);
  const rec = readLightningRecord(storage);

  const head = doc.createElement('div');
  head.className = 'gmp-light-head';
  const title = doc.createElement('strong');
  title.textContent = relaxed ? '⚡ Ronda relámpago (modo relajado)' : '⚡ Ronda relámpago · 30 s';
  const badge = doc.createElement('span');
  badge.className = 'gmp-light-rec';
  badge.textContent = rec.best > 0 ? '🏆 Tu récord: ' + rec.best : '🏆 Sin récord aún';
  head.append(title, badge);

  const sub = doc.createElement('p');
  sub.className = 'gmp-light-sub';
  sub.textContent = relaxed
    ? 'Repasa 6 frases del día a tu ritmo y suma XP extra.'
    : 'Acierta todas las frases del día que puedas en 30 segundos y supera tu récord personal.';

  const startBtn = doc.createElement('button');
  startBtn.type = 'button';
  startBtn.className = 'gmp-light-start';
  startBtn.textContent = relaxed ? '⚡ Empezar ronda rápida' : '⚡ Jugar ronda relámpago · 30 s';

  const arena = doc.createElement('div');
  arena.className = 'gmp-light-arena';
  arena.hidden = true;

  // Preparar frases del día (personalizadas sin {placeholders}) + distractores
  const dayPairs = (dayObj?.phrases || []).map(([en, es]) => [
    habitPhrase(en, profile, 'en'),
    habitPhrase(es, profile, 'es'),
  ]);
  const fallbackPairs = [
    ['Hello! How can I help you today?', '¡Hola! ¿Cómo puedo ayudarle hoy?'],
    ['How much is this?', '¿Cuánto cuesta esto?'],
    ['Could you repeat that slowly?', '¿Puede repetir eso despacio?'],
  ];
  const pairs = dayPairs.length ? dayPairs : fallbackPairs;
  const distractorPool = [
    ...pairs.map(p => p[1]),
    ...allDays.flatMap(x => (x.phrases || []).slice(0, 1).map(p => habitPhrase(p[1], profile, 'es'))),
  ].filter(Boolean);

  let iv = null;

  startBtn.onclick = () => {
    startBtn.hidden = true;
    arena.hidden = false;
    let score = 0, combo = 0, left = 30, qCount = 0, finished = false;
    const maxQuestions = relaxed ? 6 : 999;

    const hud = doc.createElement('div');
    hud.className = 'gmp-light-hud';
    const scoreEl = doc.createElement('strong');
    scoreEl.className = 'gmp-light-score';
    const comboEl = doc.createElement('span');
    comboEl.className = 'gmp-light-combo';
    const timerEl = doc.createElement('span');
    timerEl.className = 'gmp-light-timer';
    hud.append(scoreEl, comboEl, timerEl);

    const barTrack = doc.createElement('div');
    barTrack.className = 'gmp-tbar-track gmp-light-track';
    const barFill = doc.createElement('span');
    barFill.className = 'gmp-tbar-fill';
    barFill.style.width = '100%';
    barTrack.append(barFill);

    const qBox = doc.createElement('div');
    qBox.className = 'gmp-light-qbox';

    arena.replaceChildren(hud, barTrack, qBox);

    const paintHud = () => {
      scoreEl.textContent = score + (score === 1 ? ' acierto' : ' aciertos');
      const m = comboMultiplier(combo);
      comboEl.hidden = m < 2;
      comboEl.textContent = '×' + m;
      timerEl.textContent = relaxed ? (qCount + '/' + maxQuestions) : (Math.max(0, Math.ceil(left)) + ' s');
      if (!relaxed) {
        const ratio = Math.max(0, left / 30);
        barFill.style.width = (ratio * 100).toFixed(1) + '%';
        barTrack.setAttribute('data-zone', left <= 5 ? 'red' : left <= 12 ? 'orange' : 'green');
      } else {
        barFill.style.width = Math.min(100, (qCount / maxQuestions) * 100) + '%';
        barTrack.setAttribute('data-zone', 'green');
      }
    };

    const finishRound = () => {
      if (finished) return;
      finished = true;
      if (iv) { globalThis.clearInterval(iv); iv = null; }
      const res = saveLightningRecord(score, storage);
      badge.textContent = res.best > 0 ? '🏆 Tu récord: ' + res.best : '🏆 Sin récord aún';
      const bonusXp = Math.min(30, score * 2);
      if (bonusXp > 0) onAwardXp?.(bonusXp);
      if (res.beaten) {
        haptic('semana');
        try { celebrateAcademy('racha', { streak: res.best }); } catch {}
      }
      qBox.replaceChildren();
      const endTitle = doc.createElement('strong');
      endTitle.className = 'gmp-light-end';
      endTitle.textContent = res.beaten
        ? '🏆 ¡Nuevo récord personal! ' + score + ' aciertos' + (bonusXp ? ' (+' + bonusXp + ' XP)' : '')
        : '⚡ Ronda terminada: ' + score + ' aciertos' + (bonusXp ? ' (+' + bonusXp + ' XP)' : '');
      const endSub = doc.createElement('p');
      endSub.className = 'gmp-light-sub';
      endSub.textContent = res.beaten
        ? 'Superaste tu marca anterior (' + res.prevBest + ').'
        : 'Tu mejor marca personal sigue en ' + res.best + '.';
      const again = doc.createElement('button');
      again.type = 'button';
      again.className = 'gmp-light-start';
      again.textContent = '↻ Intentar batir mi récord';
      again.onclick = () => startBtn.onclick();
      qBox.append(endTitle, endSub, again);
    };

    const drawQ = () => {
      if (finished) return;
      if (qCount >= maxQuestions) { finishRound(); return; }
      const [en, es] = pairs[qCount % pairs.length];
      const others = [...new Set(distractorPool.filter(x => x !== es))].slice(0, 6);
      // Elegir 2 distractores rotando según qCount
      const d1 = others[qCount % Math.max(1, others.length)] || '¿Cuánto cuesta esto?';
      const d2 = others[(qCount + 1) % Math.max(1, others.length)] || 'Necesito ayuda con mi turno.';
      const opts = [es, d1, d2];
      const rot = (qCount + score) % 3;
      const ordered = opts.map((_, i) => opts[(i + rot) % opts.length]);

      qBox.replaceChildren();
      const phraseEl = doc.createElement('p');
      phraseEl.className = 'gmp-light-en';
      phraseEl.lang = 'en';
      phraseEl.textContent = en;
      const btns = doc.createElement('div');
      btns.className = 'gmp-light-opts';
      ordered.forEach(optText => {
        const b = doc.createElement('button');
        b.type = 'button';
        b.className = 'gmp-light-opt';
        b.textContent = optText;
        b.onclick = () => {
          if (finished) return;
          qCount++;
          if (optText === es) {
            score++;
            combo++;
            haptic(combo >= 2 ? 'combo' : 'acierto', { n: Math.min(5, combo) });
          } else {
            combo = 0;
            haptic('error');
          }
          paintHud();
          drawQ();
        };
        btns.append(b);
      });
      qBox.append(phraseEl, btns);
    };

    paintHud();
    drawQ();

    if (!relaxed) {
      let lastBeat = 0;
      iv = globalThis.setInterval(() => {
        if (finished || !arena.isConnected) { globalThis.clearInterval(iv); iv = null; return; }
        left = Math.max(0, left - 0.1);
        paintHud();
        if (left <= 3 && left > 0 && Date.now() - lastBeat >= 550) {
          lastBeat = Date.now();
          playHeartbeat(left <= 1 ? 3 : 2, storage);
        }
        if (left <= 0) finishRound();
      }, 100);
    }
  };

  sec.append(head, sub, startBtn, arena);
  return sec;
}
