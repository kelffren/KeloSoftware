// DOM player for a kelo-learn lesson, mobile-first (390×844). It only draws; grading, hearts and XP come from
// runner.js. Sounds and voice are injected so each app reuses its own (Academy: sfx.mjs + kelo-visual speech).
//
//   import { mountLesson } from '../shared/kelo-learn/src/ui.js';
//   mountLesson(document.querySelector('#app'), lessonJson, {
//     sound: id => sfx(id),                       // 'kelo.sfx.correct' | 'kelo.sfx.wrong' | 'kelo.sfx.finish' | 'kelo.sfx.heart-lost' | 'kelo.sfx.tap'
//     speak: (text, lang, {rate}) => Promise<boolean>, // plays the pre-generated clip or a browser voice
//
// Lesson "pace": "rapid" (owner rule: a decision every ~3 s): single-tap engines (def.instant) submit on the tap,
// a correct answer shows a compact toast and auto-advances after RAPID_MS (< 0.5 s); a wrong answer keeps the full
// sheet with the explanation, because that is where learning happens.
//     onFinish: summary => saveProgress(summary), // called once with runner.summary()
//     onExit: () => history.back(),
//   });
import { createRunner } from './runner.js';
import { getExercise } from './registry.js';
import './exercises/index.js';

export const RAPID_MS = 450;
const CATEGORY_LABEL = { comprension: 'COMPRENSIÓN', visual: 'INTERACCIÓN VISUAL', simulacion: 'SIMULACIÓN', auditivo: 'AUDICIÓN', avanzado: 'DOMINIO' };

export function mountLesson(root, lesson, { sound = () => {}, speak = async () => false, onFinish = () => {}, onExit = () => {}, win = globalThis.window, runnerOptions, assetBase } = {}) {
  const doc = root.ownerDocument;
  const reduced = !!win?.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const runner = createRunner(lesson, runnerOptions);
  const el = (tag, text, cls) => { const n = doc.createElement(tag); if (text !== undefined) n.textContent = text; if (cls) n.className = cls; return n; };
  const button = (text, onClick, cls) => { const b = el('button', text, cls); b.type = 'button'; b.addEventListener('click', onClick); return b; };

  /* ---- static chrome: top bar with close, progress, hearts ---- */
  const shell = el('div', undefined, 'kl-shell'); shell.dataset.lesson = lesson.id;
  const top = el('header', undefined, 'kl-top');
  const close = button(undefined, () => onExit(runner.summary()), 'kl-icon'); close.setAttribute('aria-label', 'Salir de la lección'); close.append(svg('M6 6l12 12M18 6L6 18'));
  const bar = el('div', undefined, 'kl-bar'); bar.setAttribute('role', 'progressbar'); bar.setAttribute('aria-label', 'Progreso de la lección'); bar.setAttribute('aria-valuemin', '0'); bar.setAttribute('aria-valuemax', '100');
  const fill = el('span'); bar.append(fill);
  const hearts = el('span', undefined, 'kl-hearts'); hearts.setAttribute('role', 'status');
  top.append(close, bar, hearts);
  const meta = el('div', undefined, 'kl-meta');
  const stage = el('main', undefined, 'kl-stage'); stage.tabIndex = -1;
  const foot = el('footer', undefined, 'kl-foot');
  const check = button('Comprobar', () => trySubmit(), 'kl-btn wide'); check.disabled = true;
  foot.append(check);
  const sheet = el('section', undefined, 'kl-sheet'); sheet.hidden = true; sheet.setAttribute('role', 'alert');
  const live = el('p', undefined, 'kl-sr'); live.setAttribute('aria-live', 'polite');
  shell.append(top, meta, stage, foot, sheet, live);
  root.replaceChildren(shell);

  let view = null, def = null, autoplayed = false;
  const rapid = lesson.pace === 'rapid';
  if (rapid) shell.classList.add('kl-rapid');
  const ctx = {
    el, button, sound, reduced,
    speak: (text, lang, opts) => { if (text) speak(text, lang || lesson.lang, opts)?.catch?.(() => {}); },
    change: () => { check.disabled = !(view?.ready()); if (rapid && def?.instant && view?.ready()) trySubmit(); },
    rapid,
    // Lesson media paths ("media/car-parts.webp") resolve against assetBase (the folder of lessons/ parent).
    asset: path => { try { return new URL(path, assetBase || doc.baseURI).href; } catch { return path; } },
    trySubmit: () => trySubmit(),
    submit: answer => grade(answer),
    speakButton(text, lang, label = 'Escuchar', size = '') {
      const b = button(undefined, () => { speak(text, lang || lesson.lang).catch?.(() => {}); b.classList.remove('pulse'); void b.offsetWidth; b.classList.add('pulse'); }, 'kl-speak' + (size ? ' ' + size : ''));
      b.setAttribute('aria-label', label + ' «' + text + '»'); b.append(svg('M4 9v6h4l5 4V5L8 9H4zM16 8.5a5 5 0 010 7M18.5 6a8.5 8.5 0 010 12'));
      if (size === 'big') b.append(el('span', label));
      return b;
    },
    autoplay(text, lang) { if (!autoplayed) { autoplayed = true; setTimeout(() => speak(text, lang || lesson.lang).catch?.(() => {}), reduced ? 0 : 450); } },
  };

  function paintChrome() {
    const s = runner.state();
    const pct = Math.round((s.done / s.total) * 100);
    fill.style.width = pct + '%'; bar.setAttribute('aria-valuenow', String(pct));
    hearts.replaceChildren(svg('M12 21s-7-4.6-9.3-9A5.3 5.3 0 0112 6.6 5.3 5.3 0 0121.3 12C19 16.4 12 21 12 21z', true), el('span', String(s.hearts)));
    hearts.setAttribute('aria-label', s.hearts + (s.hearts === 1 ? ' vida' : ' vidas'));
  }

  function show() {
    const s = runner.state();
    paintChrome();
    if (s.finished) return finish();
    const ex = s.exercise; def = getExercise(ex.type); autoplayed = false;
    meta.replaceChildren(el('span', lesson.course + ' · ' + lesson.section, 'kl-eyebrow'), el('span', s.step + '/' + s.total, 'kl-count'));
    const card = el('article', undefined, 'kl-card-main' + (reduced ? '' : ' enter')); card.dataset.ex = ex.id; card.dataset.type = ex.type;
    const label = el('p', undefined, 'kl-label');
    label.append(el('span', (ex.scene || CATEGORY_LABEL[def.category] || def.title.toUpperCase()), 'kl-tag'), el('span', ' · ' + (ex.title || lesson.title)));
    if (s.isRetry) label.append(el('span', ' · Repaso', 'kl-retry'));
    card.append(label);
    if (s.done === 0 && lesson.adaptive?.skipped) card.append(el('p', 'Sesión adaptada a ti: ' + s.total + ' de ' + (s.total + lesson.adaptive.skipped) + ' ejercicios. Saltamos los que ya dominas.', 'kl-adaptive'));
    if (ex.headline) card.append(el('h2', ex.headline, 'kl-headline'));
    view = def.render({ ...ex, lang: ex.lang || lesson.lang }, ctx);
    card.append(view.node);
    if (ex.hint) {
      const hint = el('details', undefined, 'kl-hint'); hint.append(el('summary', 'Pista'), el('p', ex.hint));
      hint.addEventListener('toggle', () => { if (hint.open) hintsUsed = 1; });
      card.append(hint);
    }
    stage.replaceChildren(card);
    hintsUsed = 0;
    // Adaptive scaffolding: weak item (planLesson assist) or 2 misses in a row → start with the hint open.
    const helper = card.querySelector('.kl-hint');
    if (helper && (ex.assist || s.misses >= 2)) { helper.open = true; hintsUsed = 1; helper.querySelector('summary').textContent = 'Pista (te ayudo con esta)'; }
    foot.hidden = !!def.autoSubmit || (rapid && !!def.instant);
    check.textContent = 'Comprobar'; check.disabled = true;
    stage.focus({ preventScroll: true });
    stage.scrollTop = 0;
  }
  let hintsUsed = 0;

  function trySubmit() { if (!view?.ready() || runner.state().awaitingNext) return; grade(view.answer()); }

  function grade(answer) {
    if (runner.state().awaitingNext) return;
    const r = runner.submit(answer, { hints: hintsUsed });
    view.reveal(r);
    sound(r.correct ? 'kelo.sfx.correct' : r.heartLost ? 'kelo.sfx.heart-lost' : 'kelo.sfx.wrong');
    paintChrome();
    if (r.heartLost && !reduced) { hearts.classList.remove('hit'); void hearts.offsetWidth; hearts.classList.add('hit'); }
    sheet.className = 'kl-sheet ' + (r.correct ? 'ok' : 'ko') + (reduced ? '' : ' rise');
    const title = r.correct ? (r.near ? 'Casi perfecto' : pick(['¡Correcto!', '¡Bien hecho!', '¡Exacto!'])) : (def.graded === false ? 'La verás otra vez' : 'No exactamente');
    const body = el('div', undefined, 'kl-sheet-body');
    body.append(el('strong', title, 'kl-sheet-title'));
    if (r.feedback) body.append(el('p', r.feedback, 'kl-consequence'));
    if (!r.correct || r.near) body.append(el('p', 'Respuesta: ' + r.expected, 'kl-expected'));
    body.append(el('p', r.explain, 'kl-explain'));
    const meta2 = el('p', undefined, 'kl-gain');
    meta2.textContent = (r.xpGained ? '+' + r.xpGained + ' XP' : '') + (r.requeued ? (r.xpGained ? ' · ' : '') + 'Volverá al final para repasar' : '') + (r.failed ? ' · Te quedaste sin vidas' : '');
    if (meta2.textContent) body.append(meta2);
    let advanced = false;
    const advance = () => { if (advanced) return; advanced = true; clearTimeout(timer); sheet.hidden = true; runner.next(); show(); };
    let timer = 0;
    if (rapid && r.correct && !r.near && !r.failed) {
      // Rapid pace: compact toast, then the next micro-step in RAPID_MS (feedback < 0.5 s). Tap skips the wait.
      sheet.className = 'kl-sheet ok kl-toast' + (reduced ? '' : ' rise');
      const t = el('button', title + (r.xpGained ? '  +' + r.xpGained + ' XP' : ''), 'kl-toast-btn'); t.type = 'button'; t.addEventListener('click', advance);
      sheet.replaceChildren(t); sheet.hidden = false; foot.hidden = true;
      live.textContent = title;
      timer = setTimeout(advance, RAPID_MS);
      return;
    }
    const go = button(r.failed ? 'Ver resultado' : 'Continuar', advance, 'kl-btn wide');
    sheet.replaceChildren(body, go); sheet.hidden = false; foot.hidden = true;
    live.textContent = title + '. ' + (r.correct ? '' : 'Respuesta: ' + r.expected);
    go.focus({ preventScroll: true });
  }

  let reported = false;
  function finish() {
    const s = runner.summary();
    if (!reported) { reported = true; sound(s.failed ? 'kelo.sfx.wrong' : 'kelo.sfx.finish'); onFinish(s); }
    foot.hidden = true; sheet.hidden = true;
    meta.replaceChildren(el('span', lesson.course + ' · ' + lesson.section, 'kl-eyebrow'));
    const card = el('article', undefined, 'kl-card-main kl-finish' + (reduced ? '' : ' enter'));
    const pct = Math.round(s.mastery * 100);
    card.append(
      el('p', s.failed ? 'SIN VIDAS' : s.passed ? 'LECCIÓN DOMINADA' : 'LECCIÓN COMPLETADA', 'kl-tag'),
      el('h2', s.failed ? 'Casi lo tienes' : s.passed ? '¡Lo dominas!' : 'Buen entrenamiento', 'kl-headline'),
      el('p', lesson.goal, 'kl-goal'),
    );
    // Course chapters (KELO English) end on a cliffhanger: the next chapter, to bring the learner back.
    // Boss lessons carry a certificate: shown only when the lesson is really mastered (no fake awards).
    if (lesson.certificate && s.passed && !s.failed) {
      const c = el('div', undefined, 'kl-cert'); c.setAttribute('role', 'img'); c.setAttribute('aria-label', lesson.certificate.title);
      c.append(el('span', '🏆', 'kl-cert-icon'), el('strong', lesson.certificate.title), el('p', lesson.certificate.skill), el('span', new Date().toLocaleDateString('es'), 'kl-cert-date'));
      card.append(c);
    } else if (lesson.certificate) card.append(el('p', 'El certificado se gana dominando este jefe (≥ ' + Math.round((lesson.passMastery ?? 0.8) * 100) + ' % al primer intento).', 'kl-sub'));
    if (lesson.chapter?.next) card.append(el('p', lesson.chapter.next, 'kl-next'));
    const stats = el('div', undefined, 'kl-stats');
    for (const [v, l] of [[s.xp + ' XP', 'ganados'], [pct + ' %', 'al primer intento'], [s.hearts + '/' + s.maxHearts, 'vidas']]) { const x = el('div', undefined, 'kl-stat'); x.append(el('strong', v), el('span', l)); stats.append(x); }
    card.append(stats);
    if (s.weak.length) {
      card.append(el('p', 'Para repasar:', 'kl-sub'));
      const ul = el('ul', undefined, 'kl-weak');
      for (const id of s.weak) { const ex = lesson.exercises.find(e => e.id === id); ul.append(el('li', ex.explain)); }
      card.append(ul);
    }
    const row = el('div', undefined, 'kl-actions');
    row.append(button('Repetir lección', () => mountLesson(root, lesson, { sound, speak, onFinish, onExit, win, runnerOptions, assetBase }), 'kl-btn ghost'), button('Terminar', () => onExit(s), 'kl-btn'));
    card.append(row);
    stage.replaceChildren(card);
    live.textContent = (s.passed ? 'Lección dominada. ' : 'Lección terminada. ') + s.xp + ' XP.';
  }

  function svg(d, filled = false) {
    const ns = 'http://www.w3.org/2000/svg', s = doc.createElementNS(ns, 'svg'), p = doc.createElementNS(ns, 'path');
    s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); s.setAttribute('width', '22'); s.setAttribute('height', '22');
    p.setAttribute('d', d); p.setAttribute('fill', filled ? 'currentColor' : 'none'); p.setAttribute('stroke', 'currentColor'); p.setAttribute('stroke-width', '2'); p.setAttribute('stroke-linecap', 'round'); p.setAttribute('stroke-linejoin', 'round');
    s.append(p); return s;
  }
  const pick = list => list[runner.state().done % list.length];

  show();
  return { runner, destroy() { root.replaceChildren(); } };
}
