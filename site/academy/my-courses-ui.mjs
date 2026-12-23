// Pantalla «Mis cursos» de KELO Academy — experiencia del estudiante, no panel de administración.
//
// Principio KELO (orden del fundador, 2026-12-18): UN BOTÓN PRIMERO. El estudiante entra a
// aprender, no a administrar: la primera acción visible es empezar o continuar aprendiendo.
//
// Qué pinta, en este orden:
// 1. Encabezado mínimo: «Mis cursos» y una línea de impulso. Nada de tarjetas de estadísticas.
// 2. EL CURSO PROTAGONISTA, inmediatamente: portada, título, descripción breve, progreso REAL
//    (leído del estado de Academy vía my-courses.mjs; nada decorativo ni inventado), la
//    siguiente lección con su duración cuando el dato existe, y UN botón grande según estado:
//    EMPEZAR A APRENDER / CONTINUAR APRENDIENDO / REPASAR CURSO.
//    El protagonista es: el curso en curso tocado hace menos tiempo; si ninguno está en curso,
//    el primero sin empezar (fijados primero); si todos están completados, el último completado.
//    Sin inscripciones: se recomienda «Inglés para Ganar Más» con su progreso real (puede tener
//    avance aunque aún no esté inscrito) y una salida secundaria a Explorar.
// 3. Tira compacta de progreso (solo si hay inscripciones): cursos · completados · días de
//    racha. Indicadores pequeños, no tarjetas gigantes. La racha sale de los días de actividad
//    reales del estado (learning-tools.activityStreak).
// 4. El resto de cursos, adaptado a la cantidad (regla del fundador):
//    - 2–5 cursos en total: tarjetas compactas, SIN buscador ni filtros (no aportan).
//    - Más de 5: aparece UN único control secundario «Filtrar y ordenar» que despliega el
//      buscador, las pestañas de filtro y el orden (la funcionalidad de siempre, recogida).
//    Fijar/desfijar y quitar viven en el menú contextual (⋯) de cada tarjeta; quitar NO borra
//    el progreso, que vive en Academy (my-courses.mjs).
//
// Sonido: KELO Sound Engine vía sfx.mjs (discreto: toque al elegir y al empezar/continuar;
// silencio durante la clase, que ocurre fuera de esta pantalla). Respeta el mute compartido.
// Datos: inscripciones en `kelo-mis-cursos-v1` (my-courses.mjs) y progreso en el estado de
// Academy. Esta pantalla no cobra nada: «De pago» describe el tipo de curso.

import { el, button as btn, icon } from './ui.mjs';
import { courseCoverElement } from './course-cover.mjs';
import {
  PAID_COURSE, readEnrollments, writeEnrollments, unenroll, togglePin,
  organize, filterRows, progressFor, lastActivityLabel,
} from './my-courses.mjs?v=ruta30';
import {routeProgress} from './progreso-ruta.mjs';
import { nextItem as ganarMasNextItem } from './ganar-mas-model.mjs';
import { resumeLesson, activityStreak, calendarDay } from './learning-tools.mjs';

const FILTERS = Object.freeze([
  ['all', 'Todos'],
  ['in-progress', 'En curso'],
  ['not-started', 'Sin empezar'],
  ['completed', 'Completados'],
  ['free', 'Gratis'],
  ['paid', 'De pago'],
]);
/** Con más de este total de cursos, el buscador y los filtros empiezan a aportar. */
const MANY = 5;
let ui = { query: '', filter: 'all', sort: 'recent', toolsOpen: false };

const actionLabel = status => status === 'completed' ? 'Repasar curso' : status === 'in-progress' ? 'Continuar aprendiendo' : 'Empezar a aprender';

/** Barra de progreso que se anima al pintarse (Motion: crece hasta su % real). */
function animatedBar(percent, label) {
  const track = el('div', undefined, 'mc-bar');
  track.setAttribute('role', 'progressbar');
  track.setAttribute('aria-label', label);
  track.setAttribute('aria-valuemin', '0');
  track.setAttribute('aria-valuemax', '100');
  track.setAttribute('aria-valuenow', String(percent));
  const fill = el('span', undefined, 'mc-bar-fill');
  track.append(fill);
  requestAnimationFrame(() => requestAnimationFrame(() => { fill.style.width = percent + '%'; }));
  return track;
}

/** «Siguiente: …» real del curso: Ganar Más usa su ruta (nextItem); el catálogo, resumeLesson. */
function nextLessonLabel(row, state) {
  if (row.course.id === PAID_COURSE.id) {
    if (row.status === 'completed') return 'Ruta completada. Repasa el día que quieras.';
    if(row.progress.next)return 'Siguiente · '+row.progress.next;
    const next = ganarMasNextItem(state || {});
    if (!next) return '';
    return 'Siguiente: ' + next.title + (next.minutes ? ' · ' + next.minutes + ' min' : '');
  }
  if (row.status === 'completed') return 'Curso completado. Repasa la lección que quieras.';
  const lesson = resumeLesson(row.course, state || {});
  return lesson ? 'Siguiente: ' + (lesson.title || ('Lección ' + lesson.id)) : '';
}

export function myCoursesScreen(box, { storage, state, courses, openCourse, openGanarMas, onExplore, onCourses }) {
  // El curso de pago se organiza con la misma ficha que los del catálogo.
  state={...state,academyRoute:routeProgress(storage)};
  const catalog = [...courses, PAID_COURSE];
  const page = el('div', undefined, 'ac-explore mc-page');
  box.append(page);
  page.append(el('h1', 'Mis cursos', 'ac-title'), el('p', 'Elige un curso para continuar.', 'ac-lead mc-lead'));

  const heroSlot = el('div'); page.append(heroSlot);
  const stripSlot = el('div'); page.append(stripSlot);
  const toolsSlot = el('div'); page.append(toolsSlot);
  const stack = el('div', undefined, 'ac-stack'); page.append(stack);
  const count = el('p', undefined, 'sr-only'); count.setAttribute('role', 'status'); page.append(count);

  const buzz = () => { try { navigator.vibrate?.(10); } catch { /* sin háptica disponible */ } };
  const openRow = row => { buzz(); (row.course.id === PAID_COURSE.id ? openGanarMas : () => openCourse(row.course))(); };
  const read = () => readEnrollments(storage);
  const save = items => writeEnrollments(storage, items);

  function heroCard(row) {
    const { course, progress, status } = row;
    const paid = (course.access || 'free') === 'paid';
    const card = el('article', undefined, 'mc-hero');
    if(course.id===PAID_COURSE.id)card.append(el('div',undefined,'at-art at-mountain'));
    else card.append(courseCoverElement(course, 'hero'));
    const body = el('div', undefined, 'mc-hero-body');
    const owned = !!row.entry;
    const eyebrow = !owned ? 'Recomendado para ti' : status === 'completed' ? 'Curso completado' : status === 'in-progress' ? 'Sigue donde ibas' : 'Tu próximo objetivo';
    body.append(el('p', eyebrow, 'ac-eyebrow'));
    body.append(el('h2', course.title, 'mc-hero-title'));
    if (course.description) body.append(el('p', course.description, 'mc-hero-sub'));
    const steps = course.id === PAID_COURSE.id
      ? progress.done + ' de ' + progress.total + ' días completados'
      : progress.done + ' de ' + progress.total + ' lecciones dominadas';
    const meta = el('p', undefined, 'mc-hero-meta');
    meta.append(el('strong', steps), el('span', ' · ' + progress.percent + ' %'));
    body.append(meta, animatedBar(progress.percent, 'Progreso de ' + course.title));
    const next = nextLessonLabel(row, state);
    if (next) body.append(el('p', next, 'mc-hero-next'));
    const badges = el('div', undefined, 'mc-badges');
    badges.append(el('span', owned ? 'Tuyo' : 'Recomendado', 'mc-badge ' + (owned ? 'is-owned' : 'is-rec')));
    badges.append(el('span', course.id===PAID_COURSE.id ? 'Tiempo de estudio' : paid ? 'De pago' : 'Gratis', 'mc-badge ' + (paid ? 'is-paid' : 'is-free')));
    if (row.entry?.pinned) badges.append(el('span', 'Fijado', 'mc-badge is-pin'));
    if (status === 'completed') badges.append(el('span', 'Completado', 'mc-badge is-done'));
    body.append(badges);
    const cta = btn(undefined, () => openRow(row), 'mc-hero-cta');
    cta.append(icon(status === 'completed' ? 'refresh' : 'play', 18), el('span', actionLabel(status)));
    body.append(cta);
    card.append(body);
    return card;
  }

  function compactRow(row) {
    const { course, progress, entry } = row;
    const owned = !!entry; // las tarjetas compactas siempre son de cursos adquiridos
    const paid = (course.access || 'free') === 'paid';
    const card = el('article', undefined, 'mc-card');
    const top = el('div', undefined, 'mc-top');
    const cover = courseCoverElement(course, 'card');
    const copy = el('div', undefined, 'mc-copy');
    copy.append(el('strong', course.title, 'mc-title'));
    const badges = el('div', undefined, 'mc-badges');
    badges.append(el('span', owned ? 'Tuyo' : 'Recomendado', 'mc-badge ' + (owned ? 'is-owned' : 'is-rec')));
    badges.append(el('span', course.id===PAID_COURSE.id ? 'Tiempo de estudio' : paid ? 'De pago' : 'Gratis', 'mc-badge ' + (paid ? 'is-paid' : 'is-free')));
    if (entry.pinned) badges.append(el('span', 'Fijado', 'mc-badge is-pin'));
    if (row.status === 'completed') badges.append(el('span', 'Completado', 'mc-badge is-done'));
    copy.append(badges);
    top.append(cover, copy);
    const menuBtn = btn(undefined, () => toggleMenu(), 'mc-iconbtn');
    menuBtn.setAttribute('aria-label', 'Opciones de ' + course.title);
    menuBtn.setAttribute('aria-haspopup', 'menu');
    menuBtn.append(icon('t-dots', 18));
    top.append(menuBtn);
    card.append(top);
    const menu = el('div', undefined, 'mc-menu'); menu.hidden = true; menu.setAttribute('role', 'menu');
    const pinItem = btn(entry.pinned ? 'Desfijar' : 'Fijar arriba', () => { save(togglePin(read(), course.id)); paint(); }, 'mc-menu-item');
    const removeItem = btn('Quitar de Mis cursos', () => { save(unenroll(read(), course.id)); paint(); }, 'mc-menu-item is-danger');
    removeItem.title = 'Tu progreso se guarda';
    menu.append(pinItem, removeItem);
    card.append(menu);
    function toggleMenu() {
      const opening = menu.hidden;
      for (const m of stack.querySelectorAll('.mc-menu')) m.hidden = true;
      menu.hidden = !opening;
      if (opening) menuBtn.setAttribute('aria-expanded', 'true'); else menuBtn.removeAttribute('aria-expanded');
    }
    const meta = el('p', undefined, 'mc-meta');
    meta.textContent = course.id === PAID_COURSE.id
      ? progress.done + ' de ' + progress.total + ' días completados · ' + lastActivityLabel(entry.lastAt)
      : progress.done + ' de ' + progress.total + ' lecciones dominadas · ' + lastActivityLabel(entry.lastAt);
    card.append(meta, animatedBar(progress.percent, 'Progreso de ' + course.title));
    const actions = el('div', undefined, 'mc-actions');
    actions.append(btn(actionLabel(row.status), () => openRow(row), 'primary'));
    actions.append(el('span', progress.percent + ' %', 'mc-pct'));
    card.append(actions);
    return card;
  }

  function paint() {
    const view = organize(read(), catalog, state, { sort: ui.sort });
    const rows = view.rows;
    // Protagonista: en curso > fijado/sin empezar > completado. organize ya ordena los grupos.
    const hero = view.hero || view.pinned[0] || view.notStarted[0] || view.completed[0] || null;

    heroSlot.replaceChildren();
    if (hero) {
      heroSlot.append(heroCard(hero));
    } else {
      // Sin inscripciones: recomendar el curso principal con su progreso real.
      const gmCourse = catalog.find(c => c.id === PAID_COURSE.id);
      const progress = progressFor(gmCourse, state);
      const gmRow = { course: gmCourse, entry: null, progress, status: progress.completed ? 'completed' : progress.started ? 'in-progress' : 'not-started' };
      heroSlot.append(heroCard(gmRow));
      heroSlot.append(el('p', 'Cuando empieces un curso, podrás retomarlo aquí.', 'mc-empty-note'));
    }

    // Tira compacta de progreso: solo cifras reales y solo si hay algo que contar.
    stripSlot.replaceChildren();
    if (rows.length) {
      let streak = 0;
      try { streak = activityStreak(state?.activityDays, calendarDay()); } catch { streak = 0; }
      const strip = el('div', undefined, 'mc-strip');
      const item = (value, label, iconName) => {
        const it = el('div', undefined, 'mc-strip-item');
        it.append(icon(iconName, 16), el('strong', String(value)), el('span', label));
        return it;
      };
      strip.append(
        item(view.stats.courses, view.stats.courses === 1 ? 'curso' : 'cursos', 'cap'),
        item(view.stats.completed, 'completados', 'trophy'),
        item(streak, streak === 1 ? 'día de racha' : 'días de racha', 'flame'),
      );
      stripSlot.append(strip);
    }

    // Herramientas (buscar/filtrar/ordenar): solo con muchos cursos, en UN único control.
    toolsSlot.replaceChildren();
    const many = rows.length > MANY;
    if (many) {
      const toggle = btn(undefined, () => { ui.toolsOpen = !ui.toolsOpen; paint(); }, 'mc-tools-toggle');
      toggle.setAttribute('aria-expanded', String(ui.toolsOpen));
      toggle.append(icon('search', 16), el('span', 'Filtrar y ordenar'), icon('next', 14));
      toolsSlot.append(toggle);
      if (ui.toolsOpen) {
        const panel = el('div', undefined, 'mc-tools');
        const search = el('div', undefined, 'ac-search');
        const input = el('input'); input.type = 'text'; input.enterKeyHint = 'search'; input.placeholder = 'Buscar en mis cursos'; input.setAttribute('aria-label', 'Buscar en mis cursos'); input.autocomplete = 'off'; input.value = ui.query;
        input.oninput = () => { ui.query = input.value; paintList(); };
        search.append(icon('search', 18), input);
        const chips = el('div', undefined, 'ac-chips'); chips.setAttribute('role', 'group'); chips.setAttribute('aria-label', 'Filtrar mis cursos');
        for (const [value, label] of FILTERS) {
          const n = value === 'all' ? rows.length : filterRows(rows, value).length;
          const b = btn(label + ' · ' + n, () => { ui.filter = value; paint(); }, 'ac-chip' + (ui.filter === value ? ' on' : ''));
          b.setAttribute('aria-pressed', String(ui.filter === value));
          chips.append(b);
        }
        const sortRow = el('div', undefined, 'mc-sortrow');
        sortRow.append(el('span', 'Ordenar por', 'ac-sec-sub'));
        const sort = el('select'); sort.setAttribute('aria-label', 'Ordenar mis cursos');
        for (const [v, t] of [['recent', 'Recientes'], ['az', 'Título (A–Z)'], ['progress', 'Progreso']]) { const o = el('option', t); o.value = v; sort.append(o); }
        sort.value = ui.sort;
        sort.onchange = () => { ui.sort = sort.value; paint(); };
        sortRow.append(sort);
        panel.append(search, chips, sortRow);
        toolsSlot.append(panel);
      }
    }

    paintList();

    function paintList() {
      const fold = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
      const q = fold(ui.query).trim();
      const matches = r => !q || fold(r.course.title + ' ' + (r.course.category || '')).includes(q);
      const rest = rows.filter(r => r !== hero);
      const filtered = filterRows(rest, ui.filter).filter(matches);
      stack.replaceChildren();
      if (!rows.length) {
        const acts = el('div', undefined, 'mc-actions mc-explore-row');
        acts.append(btn('Inicio', () => { onExplore(); }, 'ac-link'), btn('Explorar cursos', () => { onCourses(); }, 'ac-link'));
        stack.append(acts);
      } else if (many && ui.filter !== 'all' || many && q) {
        if (!filtered.length) {
          const empty = el('div', undefined, 'ac-empty');
          empty.append(el('strong', 'Nada con este filtro.'), el('p', 'Prueba con «Todos» u otra palabra.'));
          stack.append(empty);
        } else {
          const list = el('div', undefined, 'mc-list');
          for (const r of filtered) list.append(compactRow(r));
          stack.append(list);
        }
      } else if (filtered.length) {
        const list = el('div', undefined, 'mc-list');
        for (const r of filtered) list.append(compactRow(r));
        stack.append(el('h2', 'Tus cursos adquiridos', 'ac-h2 mc-list-head'), list);
      }
      count.textContent = rows.length + (rows.length === 1 ? ' curso' : ' cursos');
    }
  }

  // Tocar fuera de una tarjeta cierra cualquier menú contextual abierto.
  page.addEventListener('pointerdown', e => {
    if (!e.target.closest('.mc-card')) for (const m of stack.querySelectorAll('.mc-menu')) m.hidden = true;
  });
  paint();
}
