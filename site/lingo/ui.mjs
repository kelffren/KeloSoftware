// KeloLingo UI: courses, learn path, lessons (SELECT / ASSIST), hearts, XP, quests, leaderboard, shop and authoring.
// Behaviour and screens follow sanidhyy/duolingo-clone (MIT, see NOTICE.md); rebuilt as plain DOM on @kelo/ui, @kelo/assets, @kelo/motion.
import { el, button, icon, progressBar, emptyState, lessonNode, optionCard, heartsMeter, xpChip, questCard, leaderboardRow, celebrate } from '../shared/kelo-ui/src/index.js';
import * as E from './engine.mjs';
import { COURSES, LEGACY_CHALLENGES } from './content.mjs';
import { ART, FLAGS, artElement, artSvg, preloadArt } from './art.mjs';
import { createSounds } from './sounds.mjs';

const VIEWS = [['learn', 'Aprender', 'cap'], ['leaderboard', 'Ranking', 'trophy'], ['quests', 'Misiones', 'target'], ['shop', 'Tienda', 'shop'], ['author', 'Crear', 'author']];

export function mountLingo(root, { storage = globalThis.localStorage, win = globalThis.window, doc = globalThis.document, hash = false } = {}) {
  const state = E.loadState(storage, LEGACY_CHALLENGES);
  const courses = () => { const custom = state.custom.filter(c => { try { E.validateCourses([c]); return true; } catch { return false; } }); return [...COURSES, ...custom]; };
  const course = () => courses().find(c => c.id === state.activeCourse) || null;
  const sounds = createSounds(win, { muted: () => state.muted === true });
  let persistent = E.saveState(storage, state);
  const save = () => { persistent = E.saveState(storage, state) && persistent; };
  let view = 'courses', lessonCleanup = null;

  root.classList.add('kl-app');
  const boot = el('p', 'Cargando ilustraciones…', 'kl-note', doc);
  root.replaceChildren(boot);
  preloadArt().then(() => bootApp()).catch(err => { boot.textContent = 'No se pudieron cargar las ilustraciones. ' + (err && err.message ? err.message : ''); });
  function bootApp() {
  const top = el('header', undefined, 'kl-top', doc), main = el('main', undefined, 'kl-main', doc), nav = el('nav', undefined, 'kl-nav', doc);
  nav.setAttribute('aria-label', 'KeloLingo');
  const note = el('p', undefined, 'kl-note', doc); note.setAttribute('role', 'status');
  root.replaceChildren(top, main, nav, note);
  const modals = makeModals();

  function flag(c, size = 34) { const f = artElement(c.flag, 'Curso: ' + c.title, doc, FLAGS) || el('span', undefined, undefined, doc); f.classList?.add('kl-flag'); f.style.width = size + 'px'; return f; }
  function drawTop() {
    const c = course(); top.replaceChildren();
    const brand = button('', () => go('courses'), 'kl-brand', doc); brand.append(c ? flag(c, 30) : icon('cap', 22, doc), el('span', c ? c.title : 'KeloLingo', undefined, doc));
    brand.setAttribute('aria-label', c ? 'Cambiar de curso (actual: ' + c.title + ')' : 'Elegir curso');
    const streak = el('span', undefined, 'ku-game-chip kl-streak', doc); streak.append(icon('flame', 20, doc), el('b', String(state.streak), undefined, doc)); streak.setAttribute('aria-label', `Racha de ${state.streak} días`);
    const mute = button('', () => { state.muted = !state.muted; save(); drawTop(); }, 'kl-icon-btn', doc); mute.append(icon('volume-2', 18, doc)); mute.setAttribute('aria-pressed', state.muted ? 'true' : 'false'); mute.setAttribute('aria-label', state.muted ? 'Activar sonido' : 'Silenciar');
    const stats = el('div', undefined, 'kl-stats', doc); stats.append(streak, xpChip(state.points, { doc, mark: artSvg('points', doc) }), heartsMeter(state.hearts, { unlimited: state.pro, doc, mark: artSvg('heart', doc) }), mute);
    top.append(brand, stats);
  }
  function drawNav() {
    nav.replaceChildren();
    for (const [id, label, ic] of VIEWS) { const b = button('', () => go(id), 'kl-nav-btn', doc); b.append(icon(ic, 20, doc), el('span', label, undefined, doc)); if (view === id) b.setAttribute('aria-current', 'page'); nav.append(b); }
  }
  function go(name, opts = {}) {
    lessonCleanup?.(); lessonCleanup = null;
    if (name === 'learn' && !course()) name = 'courses';
    view = name; root.classList.toggle('kl-in-lesson', name === 'lesson');
    if (hash && name !== 'lesson') { try { win.history.replaceState(null, '', '#' + name); } catch {} }
    drawTop(); drawNav(); main.replaceChildren(); main.scrollTop = 0;
    note.textContent = persistent ? 'Modo invitado: tu progreso se guarda solo en este navegador.' : 'No se pudo guardar en este navegador: el progreso dura solo esta sesión.';
    ({ courses: drawCourses, learn: drawLearn, quests: drawQuests, shop: drawShop, leaderboard: drawBoard, author: drawAuthor, lesson: () => drawLesson(opts.lesson) })[name]?.();
    main.firstElementChild?.classList?.add('kelo-motion-fade-in');
  }

  // Open the same internal call simulator from either the English course or Academy's tab.
  // Same-frame navigation preserves the existing KELO floating window.
  function conversationCard() {
    const box = el('section', undefined, 'kl-card kl-promo', doc);
    const origin = hash ? 'lingo' : 'academy';
    const url = new URL('../academy/conversation/', import.meta.url);
    url.searchParams.set('from', origin);
    const link = el('a', 'Practicar conversación', 'kl-btn kl-btn-primary', doc);
    link.href = url.href;
    box.append(el('strong', 'KELO Call · conversación en inglés (beta)', undefined, doc),
      el('p', 'Llama a un mecánico, pide comida o practica una entrevista. Voz local gratuita, sin IA generativa.', 'kl-muted', doc), link);
    return box;
  }

  /* courses (app/(main)/courses + marketing hero) */
  function drawCourses() {
    const page = el('section', undefined, 'kl-page', doc);
    const hero = el('div', undefined, 'kl-hero', doc);
    const copy = el('div', undefined, undefined, doc); copy.append(el('h1', 'Aprende, practica y domina con KeloLingo', undefined, doc), el('p', 'Lecciones cortas con vidas, XP, rachas y misiones. Gratis y dentro de KELO.', 'kl-muted', doc));
    hero.append(artElement('mascot', 'Kelo', doc), copy);
    const grid = el('div', undefined, 'kl-course-grid', doc);
    for (const c of courses()) {
      const done = E.lessonsOf(c).filter(l => E.lessonDone(l, state)).length, total = E.lessonsOf(c).length;
      const card = button('', () => { state.activeCourse = c.id; save(); go('learn'); }, 'kl-course' + (c.id === state.activeCourse ? ' is-active' : ''), doc);
      card.dataset.course = c.id;
      card.append(flag(c, 64), el('strong', c.title, undefined, doc), el('span', `${done} de ${total} lecciones`, 'kl-muted', doc));
      if (c.id === state.activeCourse) { const chk = el('span', undefined, 'kl-course-check', doc); chk.append(icon('done', 16, doc)); card.append(chk); }
      grid.append(card);
    }
    page.append(hero, conversationCard(), el('h2', 'Cursos', undefined, doc), grid);
    main.append(page);
  }

  /* learn path (app/(main)/learn: unit banners + lesson buttons) */
  function drawLearn() {
    const c = course(), path = E.coursePath(c, state);
    const page = el('section', undefined, 'kl-page kl-learn', doc);
    const feed = el('div', undefined, 'kl-feed', doc), side = el('aside', undefined, 'kl-side', doc);
    if (c.lang === 'en-US') feed.append(conversationCard());
    for (const u of path.units) {
      const banner = el('div', undefined, 'kl-unit', doc), txt = el('div', undefined, undefined, doc);
      txt.append(el('h2', u.title, undefined, doc), el('p', u.description || '', undefined, doc));
      banner.append(txt);
      const current = u.lessons.find(x => x.state === 'current');
      if (current) { const cont = button('', () => start(current.lesson), 'kl-unit-btn', doc); cont.append(icon('book-open', 18, doc), el('span', 'Continuar', undefined, doc)); banner.append(cont); }
      const nodes = el('div', undefined, 'kl-path', doc);
      u.lessons.forEach((x, i) => nodes.append(lessonNode({ index: i, state: x.state, last: i === u.lessons.length - 1, percent: x.percent, label: `${x.lesson.title}${x.state === 'locked' ? ' (bloqueada)' : x.state === 'done' ? ' (completada, practicar)' : ''}`, onClick: () => start(x.lesson), doc })));
      feed.append(banner, nodes);
    }
    if (path.finished) feed.append(emptyState({ illustration: 'trophy', title: '¡Curso completado!', description: 'Practica cualquier lección para recuperar vidas y ganar XP.', doc }));
    side.append(promo(), questsPreview());
    page.append(feed, side); main.append(page);
  }
  function promo() {
    const box = el('div', undefined, 'kl-card kl-promo', doc);
    box.append(el('strong', state.pro ? 'Vidas ilimitadas activas' : 'Vidas ilimitadas', undefined, doc), el('p', state.pro ? 'Modo Pro de prueba activo. Sin pagos.' : 'Prueba el modo Pro: gratis, sin pagos ni suscripciones.', 'kl-muted', doc), button(state.pro ? 'Ver tienda' : 'Probar gratis', () => go('shop'), 'kl-btn kl-btn-primary', doc));
    return box;
  }
  function questsPreview() {
    const box = el('div', undefined, 'kl-card', doc); box.append(el('strong', 'Misiones', undefined, doc));
    for (const q of E.questProgress(state).slice(0, 3)) box.append(questCard({ ...q, doc }));
    box.append(button('Ver todas', () => go('quests'), 'kl-btn', doc)); return box;
  }
  function start(lesson) {
    if (!E.canStart(lesson, state)) { modals.hearts(); return; }
    go('lesson', { lesson });
  }

  /* lesson (app/lesson/quiz.tsx + header/footer/card/question-bubble/result-card) */
  function drawLesson(lesson) {
    const c = course(), challenges = lesson.challenges, practice = E.lessonDone(lesson, state);
    let index = practice ? 0 : Math.max(0, challenges.findIndex(ch => !state.completed[ch.id]));
    let percent = practice ? 0 : E.lessonPercent(lesson, state), selected = -1, status = 'none';
    const shell = el('section', undefined, 'kl-lesson', doc);
    const head = el('div', undefined, 'kl-lesson-head', doc), body = el('div', undefined, 'kl-lesson-body', doc), foot = el('div', undefined, 'kl-lesson-foot', doc);
    shell.append(head, body, foot); main.append(shell);
    const exit = button('', () => modals.exit(() => go('learn')), 'kl-icon-btn', doc); exit.append(icon('t-x', 20, doc)); exit.setAttribute('aria-label', 'Salir de la lección');
    const bar = el('div', undefined, 'kl-lesson-bar', doc), hearts = el('span', undefined, undefined, doc);
    head.append(exit, bar, hearts);
    const paintHead = () => { bar.replaceChildren(progressBar(percent, { label: 'Progreso de la lección', doc })); hearts.replaceChildren(heartsMeter(state.hearts, { unlimited: state.pro, doc })); };
    const onKey = e => {
      if (e.target?.closest?.('input,textarea,select')) return;
      const n = Number(e.key); const ch = challenges[index];
      if (ch && n >= 1 && n <= ch.options.length && status === 'none') { pick(n - 1); e.preventDefault(); }
      else if (e.key === 'Enter' && foot.querySelector('.kl-check:not(:disabled)')) { foot.querySelector('.kl-check').click(); e.preventDefault(); }
    };
    win.addEventListener('keydown', onKey); lessonCleanup = () => win.removeEventListener('keydown', onKey);
    if (practice) modals.practice();
    function pick(i) { if (status !== 'none') return; selected = i; sounds.tap(); const ch = challenges[index]; const opt = ch.options[i]; if (ch.type === 'SELECT' || opt.image) sounds.speak(opt.text, c.answerLang || c.lang, opt.image); paintChallenge(); }
    function paintChallenge() {
      paintHead();
      const ch = challenges[index]; body.replaceChildren();
      if (!ch) { finish(); return; }
      const wrap = el('div', undefined, 'kl-challenge kelo-motion-question-fade', doc);
      wrap.append(el('h1', ch.type === 'ASSIST' ? 'Selecciona el significado correcto' : ch.question, undefined, doc));
      if (lesson.tip && index === 0) { const tip = el('p', lesson.tip, 'kl-tip', doc); wrap.append(tip); }
      if (ch.type === 'ASSIST') {
        const bubble = el('div', undefined, 'kl-bubble', doc), b = el('div', undefined, 'kl-bubble-text', doc);
        const say = button('', () => sounds.speak(ch.say || ch.question, c.lang), 'kl-icon-btn', doc); say.append(icon('volume-2', 18, doc)); say.setAttribute('aria-label', 'Escuchar');
        b.append(el('span', ch.question, undefined, doc), say); bubble.append(artElement('mascot', 'Kelo', doc), b); wrap.append(bubble);
      } else if (ch.say) {
        const say = button('', () => sounds.speak(ch.say, c.lang), 'kl-btn kl-say', doc); say.append(icon('volume-2', 18, doc), el('span', 'Escuchar «' + ch.say + '»', undefined, doc)); wrap.append(say);
      }
      if (c.pronunciation && ch.say) wrap.append(recorder(ch.say));
      const grid = el('div', undefined, 'kl-options' + (ch.type === 'ASSIST' ? ' is-assist' : ch.options.some(o => o.image) ? ' has-art' : ''), doc);
      ch.options.forEach((o, i) => grid.append(optionCard({ text: o.text, shortcut: i + 1, selected: selected === i, status, assist: ch.type === 'ASSIST', disabled: status !== 'none', image: o.image ? artElement(o.image, o.text, doc, ART) : null, onSelect: () => pick(i), doc })));
      wrap.append(grid); body.append(wrap); paintFoot();
    }
    function paintFoot() {
      foot.className = 'kl-lesson-foot' + (status !== 'none' ? ' is-' + status : '');
      foot.replaceChildren();
      const msg = el('div', undefined, 'kl-foot-msg', doc); msg.setAttribute('role', 'status');
      if (status === 'correct') msg.append(icon('done', 26, doc), el('strong', '¡Muy bien!', undefined, doc));
      if (status === 'wrong') msg.append(icon('circle-x', 26, doc), el('strong', 'Inténtalo de nuevo.', undefined, doc));
      const label = status === 'none' ? 'Comprobar' : status === 'correct' ? 'Continuar' : 'Reintentar';
      const check = button(label, onCheck, 'kl-btn kl-btn-primary kl-check' + (status === 'wrong' ? ' is-danger' : ''), doc);
      check.disabled = status === 'none' && selected < 0;
      foot.append(msg, check);
    }
    function onCheck() {
      const ch = challenges[index];
      if (status === 'wrong') { status = 'none'; selected = -1; paintChallenge(); return; }
      if (status === 'correct') { index++; status = 'none'; selected = -1; paintChallenge(); return; }
      if (selected < 0) return;
      if (ch.options[selected].correct) {
        const r = E.answerCorrect(state, ch, new Date());
        if (r.error === 'hearts') { modals.hearts(); return; }
        save(); sounds.correct(); status = 'correct'; percent = Math.min(100, percent + 100 / challenges.length);
      } else {
        const heartsBefore = state.hearts; const r = E.answerWrong(state, ch);
        if (r.error === 'hearts') { modals.hearts(); return; }
        save(); sounds.wrong(); if (state.hearts < heartsBefore) win?.setTimeout?.(() => sounds.heartLost(), 420); status = 'wrong';
      }
      drawTop(); paintChallenge();
    }
    function finish() {
      foot.className = 'kl-lesson-foot'; foot.replaceChildren(button('Continuar', () => go('learn'), 'kl-btn kl-btn-primary kl-check', doc));
      bar.replaceChildren(progressBar(100, { label: 'Progreso de la lección', doc }));
      const done = el('div', undefined, 'kl-finish kelo-motion-pop-in', doc);
      const results = el('div', undefined, 'kl-results', doc);
      const card = (title, value, cls, ic) => { const r = el('div', undefined, 'kl-result ' + cls, doc); const v = el('div', undefined, 'kl-result-v', doc); v.append(icon(ic, 22, doc), el('b', value, undefined, doc)); r.append(el('span', title, undefined, doc), v); return r; };
      results.append(card('XP ganada', String(challenges.length * E.POINTS_PER_CHALLENGE), 'is-points', 'bolt'), card('Vidas', state.pro ? '∞' : String(state.hearts), 'is-hearts', 'heart'));
      done.append(artElement('mascot-cheer', 'Kelo celebra', doc), el('h1', practice ? '¡Práctica completada!' : '¡Buen trabajo! Completaste la lección.', undefined, doc), results);
      body.replaceChildren(done); sounds.finish(); celebrate(shell, { win, doc });
    }
    paintChallenge();
  }
  function recorder(word) {
    const box = el('div', undefined, 'kl-record', doc), out = el('p', undefined, 'kl-muted', doc); out.setAttribute('role', 'status');
    const rec = button('Grabar mi pronunciación', async () => {
      const md = win.navigator?.mediaDevices; if (!md?.getUserMedia || !win.MediaRecorder) { out.textContent = 'Grabación no disponible en este dispositivo.'; return; }
      let stream; try { stream = await md.getUserMedia({ audio: true }); } catch { out.textContent = 'Sin permiso de micrófono.'; return; }
      const r = new win.MediaRecorder(stream), chunks = []; r.ondataavailable = e => chunks.push(e.data);
      r.onstop = () => { stream.getTracks().forEach(t => t.stop()); if (!box.isConnected) return; const a = el('audio', undefined, undefined, doc); a.controls = true; const url = win.URL.createObjectURL(new Blob(chunks, { type: r.mimeType })); a.src = url; box.querySelector('audio')?.remove(); box.append(a); rec.disabled = false; rec.textContent = 'Grabar de nuevo'; out.textContent = `Escucha y compara con «${word}». No es una evaluación automática; el audio no sale de tu equipo.`; };
      r.start(); rec.disabled = true; rec.textContent = 'Grabando 4 segundos…'; win.setTimeout(() => { if (r.state === 'recording') r.stop(); }, 4000);
    }, 'kl-btn', doc);
    box.append(rec, out); return box;
  }

  /* quests, leaderboard, shop */
  function pageWith(title, text, art) { const p = el('section', undefined, 'kl-page kl-narrow', doc); const h = el('div', undefined, 'kl-page-head', doc); h.append(art, el('h1', title, undefined, doc), el('p', text, 'kl-muted', doc)); p.append(h); main.append(p); return p; }
  function drawQuests() { const p = pageWith('Misiones', 'Completa misiones ganando XP.', icon('target', 56, doc)); const card = el('div', undefined, 'kl-card', doc); for (const q of E.questProgress(state)) card.append(questCard({ ...q, doc })); p.append(card); }
  function drawBoard() {
    const p = pageWith('Ranking', 'Mira tu lugar frente a otros estudiantes.', icon('trophy', 56, doc));
    const list = el('ol', undefined, 'kl-card kl-board', doc); for (const r of E.leaderboard(state, { name: 'Tú (este navegador)' })) list.append(leaderboardRow({ ...r, doc }));
    p.append(list, el('p', 'Solo mostramos progreso real. Tu progreso vive en este navegador, así que por ahora apareces tú; cuando el progreso de tu equipo se comparta en la nube, aparecerá aquí.', 'kl-muted kl-small', doc));
  }
  function drawShop() {
    const p = pageWith('Tienda', 'Usa tu XP para recargar vidas.', icon('shop', 56, doc));
    const list = el('div', undefined, 'kl-card', doc);
    const item = (ic, title, text, btn) => { const row = el('div', undefined, 'kl-shop-item', doc); const art = el('span', undefined, 'kl-shop-icon', doc); art.append(ic === 'heart' ? artSvg('heart', doc) : icon(ic, 26, doc)); const t = el('div', undefined, 'kl-shop-text', doc); t.append(el('strong', title, undefined, doc), el('span', text, 'kl-muted', doc)); row.append(art, t, btn); return row; };
    const full = state.hearts === E.MAX_HEARTS, poor = state.points < E.POINTS_TO_REFILL;
    const refill = button(full ? 'Lleno' : `${E.POINTS_TO_REFILL} XP`, () => { const r = E.refillHearts(state); if (r.ok) { save(); sounds.correct(); } go('shop'); }, 'kl-btn kl-btn-primary', doc);
    refill.disabled = full || poor || state.pro; refill.setAttribute('aria-label', full ? 'Vidas llenas' : `Recargar vidas por ${E.POINTS_TO_REFILL} XP`);
    const pro = button(state.pro ? 'Desactivar' : 'Activar gratis', () => { state.pro = !state.pro; save(); go('shop'); }, 'kl-btn', doc);
    list.append(item('heart', 'Recargar vidas', poor && !full ? `Necesitas ${E.POINTS_TO_REFILL} XP` : 'Vuelve a tener 5 vidas', refill), item('crown', 'Vidas ilimitadas (Pro de prueba)', 'Sin pagos ni suscripción: es un interruptor local para probar.', pro));
    p.append(list, el('p', 'KeloLingo no cobra nada. No hay pagos, tarjetas ni suscripciones.', 'kl-muted kl-small', doc));
  }

  /* authoring (app/admin: courses → units → lessons → challenges → options), local and exportable */
  function drawAuthor() {
    const p = pageWith('Crear curso', 'Arma tu propio curso con retos SELECT y ASSIST. Se guarda en este navegador y puedes exportarlo.', icon('author', 56, doc));
    const form = el('form', undefined, 'kl-card kl-author', doc);
    const field = (label, name, ph) => { const l = el('label', undefined, undefined, doc); const i = el('input', undefined, undefined, doc); i.name = name; i.placeholder = ph; i.required = true; l.append(el('span', label, undefined, doc), i); return l; };
    form.append(field('Curso', 'course', 'Ej. Inglés para recepción'), field('Unidad', 'unit', 'Ej. Saludos'), field('Lección', 'lesson', 'Ej. En el mostrador'));
    const rows = el('div', undefined, 'kl-author-rows', doc);
    const addRow = () => {
      const n = rows.children.length, r = el('fieldset', undefined, 'kl-author-row', doc); r.append(el('legend', `Reto ${n + 1}`, undefined, doc));
      const type = el('select', undefined, undefined, doc); type.name = 'type'; type.setAttribute('aria-label', 'Tipo de reto'); for (const [v, t] of [['SELECT', 'Elegir la respuesta'], ['ASSIST', 'Elegir el significado']]) { const o = el('option', t, undefined, doc); o.value = v; type.append(o); }
      const q = el('input', undefined, undefined, doc); q.name = 'q'; q.placeholder = 'Pregunta o palabra'; q.required = true; q.setAttribute('aria-label', 'Pregunta');
      r.append(type, q);
      for (let i = 0; i < 3; i++) { const l = el('label', undefined, 'kl-author-opt', doc); const radio = el('input', undefined, undefined, doc); radio.type = 'radio'; radio.name = `ok${n}`; radio.value = String(i); if (!i) radio.checked = true; radio.setAttribute('aria-label', `Opción ${i + 1} correcta`); const t = el('input', undefined, undefined, doc); t.name = 'opt'; t.placeholder = `Opción ${i + 1}`; t.required = i < 2; t.setAttribute('aria-label', `Opción ${i + 1}`); l.append(radio, t); r.append(l); }
      rows.append(r);
    };
    addRow();
    const msg = el('p', undefined, 'kl-small', doc); msg.setAttribute('role', 'status');
    const actions = el('div', undefined, 'kl-actions', doc);
    actions.append(button('Añadir reto', addRow, 'kl-btn', doc));
    const submit = el('button', 'Guardar curso', 'kl-btn kl-btn-primary', doc); submit.type = 'submit'; actions.append(submit);
    form.append(rows, actions, msg);
    form.onsubmit = e => {
      e.preventDefault(); const f = new win.FormData(form), id = 'custom-' + Date.now().toString(36);
      const challenges = [...rows.children].map((r, n) => { const opts = [...r.querySelectorAll('input[name=opt]')].map(i => i.value.trim()); const ok = Number(r.querySelector(`input[name=ok${n}]:checked`)?.value || 0); return { id: `${id}-c${n}`, type: r.querySelector('select').value, question: r.querySelector('input[name=q]').value.trim(), options: opts.map((t, i) => ({ text: t, correct: i === ok })).filter(o => o.text) }; });
      const c = { id, title: String(f.get('course')).trim(), flag: 'kelo', lang: 'es-ES', answerLang: 'es-ES', custom: true, units: [{ id: id + '-u1', title: String(f.get('unit')).trim(), description: 'Curso propio', lessons: [{ id: id + '-l1', title: String(f.get('lesson')).trim(), challenges }] }] };
      try { E.validateCourses([c]); state.custom.push(c); save(); msg.textContent = 'Curso guardado. Ya aparece en Cursos.'; form.reset(); rows.replaceChildren(); addRow(); drawMine(); } catch (err) { msg.textContent = err.message; }
    };
    const mine = el('div', undefined, 'kl-card', doc);
    function drawMine() {
      mine.replaceChildren(el('strong', 'Mis cursos', undefined, doc));
      if (!state.custom.length) mine.append(el('p', 'Aún no has creado cursos.', 'kl-muted', doc));
      for (const c of state.custom) { const row = el('div', undefined, 'kl-shop-item', doc); row.append(el('span', c.title, 'kl-shop-text', doc), button('Eliminar', () => { state.custom = state.custom.filter(x => x.id !== c.id); if (state.activeCourse === c.id) state.activeCourse = null; save(); drawMine(); }, 'kl-btn', doc)); mine.append(row); }
      const io = el('div', undefined, 'kl-actions', doc);
      io.append(button('Exportar JSON', () => { const a = el('a', undefined, undefined, doc); a.href = win.URL.createObjectURL(new Blob([JSON.stringify(state.custom, null, 1)], { type: 'application/json' })); a.download = 'kelolingo-cursos.json'; a.click(); }, 'kl-btn', doc));
      const imp = el('input', undefined, undefined, doc); imp.type = 'file'; imp.accept = 'application/json'; imp.setAttribute('aria-label', 'Importar cursos JSON');
      imp.onchange = async () => { try { const list = JSON.parse(await imp.files[0].text()); E.validateCourses(list); const known = new Set(state.custom.map(c => c.id)); state.custom.push(...list.filter(c => !known.has(c.id)).map(c => ({ ...c, custom: true }))); save(); drawMine(); } catch (err) { mine.append(el('p', 'No se pudo importar: ' + err.message, 'kl-small', doc)); } };
      io.append(imp); mine.append(io);
    }
    drawMine(); p.append(form, mine);
  }

  /* modals (components/modals: exit, hearts, practice) */
  function makeModals() {
    const dlg = el('dialog', undefined, 'kl-modal', doc); root.append(dlg);
    const open = (art, title, text, actions) => {
      dlg.replaceChildren(); const box = el('div', undefined, 'kl-modal-box kelo-motion-pop-in', doc);
      const h = el('h2', title, undefined, doc); h.id = 'kl-modal-title'; dlg.setAttribute('aria-labelledby', 'kl-modal-title');
      const row = el('div', undefined, 'kl-modal-actions', doc);
      for (const [label, fn, cls] of actions) row.append(button(label, () => { dlg.close(); fn?.(); }, 'kl-btn ' + (cls || ''), doc));
      box.append(artElement(art, title, doc), h, el('p', text, 'kl-muted', doc), row); dlg.append(box);
      if (!dlg.open) dlg.showModal?.(); row.firstElementChild?.focus?.();
    };
    return {
      exit: leave => open('mascot-sad', '¡Espera, no te vayas!', 'Estás a punto de salir de la lección. ¿Seguro?', [['Seguir aprendiendo', null, 'kl-btn-primary'], ['Terminar sesión', leave, 'is-danger-text']]),
      hearts: () => open('mascot-sad', 'Te quedaste sin vidas', 'Recarga tus vidas en la tienda con XP, o practica una lección completada para recuperarlas.', [['Ir a la tienda', () => go('shop'), 'kl-btn-primary'], ['No, gracias', () => go('learn')]]),
      practice: () => open('mascot', 'Lección de práctica', 'Practica para recuperar vidas y ganar XP. En la práctica no pierdes vidas.', [['Entendido', null, 'kl-btn-primary']]),
    };
  }

  if (hash) win.addEventListener('hashchange', () => { const h = String(win.location.hash).slice(1); if (view !== 'lesson' && h !== view && (h === 'courses' || VIEWS.some(v => v[0] === h))) go(h); });
  const initial = hash ? String(win.location?.hash || '').slice(1) : '';
  go(VIEWS.some(v => v[0] === initial) || initial === 'courses' ? initial : course() ? 'learn' : 'courses');
  return { go, state };
  }
}
