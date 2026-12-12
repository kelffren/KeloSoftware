import {checkoutTarget} from './ganar-mas-model.mjs';
// Pantalla «Mis cursos» de KELO Academy: el organizador del estudiante.
//
// Qué pinta, en este orden (diseñado para que el estudiante siga sin pensar):
// 1. «Sigue donde ibas»: el curso en curso tocado hace menos tiempo, con su % y botón Continuar.
// 2. Cifras: cuántos cursos tiene, cuántos completó y su % global (lecciones reales dominadas).
// 3. Buscador + pestañas (Todos / En curso / Sin empezar / Completados / Gratis / De pago)
//    + orden (Recientes / A–Z / Progreso). Todo filtra la misma lista real, sin recargar.
// 4. Grupos: Fijados → En curso → Sin empezar → Completados. Cada tarjeta: portada por tono,
//    insignia Gratis/De pago, barra de progreso real, última actividad y acciones
//    (fijar/desfijar y quitar de Mis cursos; quitar NO borra el progreso, que vive en Academy).
// 5. Estado vacío honesto con dos salidas: Explorar e ir a Cursos.
//
// El dato viene de my-courses.mjs (inscripciones) + el estado invitado de Academy (progreso).
// Esta pantalla no cobra nada: «De pago» describe el tipo de curso, no un cargo hecho aquí.

import { el, button as btn, icon, progressBar, toneForSeed, coverGradient } from './ui.mjs';
import {
  PAID_COURSE, readEnrollments, writeEnrollments, unenroll, togglePin,
  organize, filterRows, lastActivityLabel,
} from './my-courses.mjs';

const FILTERS = Object.freeze([
  ['all', 'Todos'],
  ['in-progress', 'En curso'],
  ['not-started', 'Sin empezar'],
  ['completed', 'Completados'],
  ['free', 'Gratis'],
  ['paid', 'De pago'],
]);
let ui = { query: '', filter: 'all', sort: 'recent' };

function sectionHead(title, sub) {
  const head = el('div', undefined, 'ac-sec');
  head.append(el('h2', title, 'ac-h2'));
  if (sub) head.append(el('p', sub, 'ac-sec-sub'));
  return head;
}
function group(title, sub, body) {
  const block = el('section', undefined, 'ac-block');
  block.append(sectionHead(title, sub), body);
  return block;
}

export function myCoursesScreen(box, { storage, state, courses, openCourse, openGanarMas, onExplore, onCourses }) {
  // El curso de pago se organiza con la misma ficha que los del catálogo.
  const catalog = [...courses, checkoutTarget() ? PAID_COURSE : {...PAID_COURSE, access: 'free', priceLabel: ''}];
  const page = el('div', undefined, 'ac-explore mc-page');
  box.append(page);
  page.append(el('h1', 'Mis cursos', 'ac-title'), el('p', 'Tus cursos, en orden. Lo que añades o empiezas aparece aquí solo.', 'ac-lead'));

  const heroSlot = el('div'); page.append(heroSlot);
  const statsSlot = el('div'); page.append(statsSlot);

  const search = el('div', undefined, 'ac-search');
  const input = el('input'); input.type = 'text'; input.enterKeyHint = 'search'; input.placeholder = 'Buscar en mis cursos'; input.setAttribute('aria-label', 'Buscar en mis cursos'); input.autocomplete = 'off'; input.value = ui.query;
  search.append(icon('search', 18), input); page.append(search);

  const chips = el('div', undefined, 'ac-chips'); chips.setAttribute('role', 'group'); chips.setAttribute('aria-label', 'Filtrar mis cursos');
  page.append(chips);
  const sortRow = el('div', undefined, 'mc-sortrow');
  sortRow.append(el('span', 'Ordenar por', 'ac-sec-sub'));
  const sort = el('select'); sort.setAttribute('aria-label', 'Ordenar mis cursos');
  for (const [v, t] of [['recent', 'Recientes'], ['az', 'Título (A–Z)'], ['progress', 'Progreso']]) { const o = el('option', t); o.value = v; sort.append(o); }
  sort.value = ui.sort; sortRow.append(sort); page.append(sortRow);

  const stack = el('div', undefined, 'ac-stack'); page.append(stack);
  const count = el('p', undefined, 'sr-only'); count.setAttribute('role', 'status'); page.append(count);

  const openRow = row => { (row.course.id === PAID_COURSE.id ? openGanarMas : () => openCourse(row.course))(); };

  function courseRow(row, { inHero = false } = {}) {
    const { course, progress, entry } = row;
    const paid = (course.access || 'free') === 'paid';
    const card = el('article', undefined, 'mc-card' + (inHero ? ' is-hero' : ''));
    const top = el('div', undefined, 'mc-top');
    const cover = el('span', undefined, 'mc-cover');
    cover.style.background = coverGradient(toneForSeed(course.category || course.title));
    cover.append(icon(course.id === PAID_COURSE.id ? 'cap' : 'book-open', 22));
    const copy = el('div', undefined, 'mc-copy');
    copy.append(el('strong', course.title, 'mc-title'));
    const badges = el('div', undefined, 'mc-badges');
    badges.append(el('span', paid ? 'De pago' : 'Gratis', 'mc-badge ' + (paid ? 'is-paid' : 'is-free')));
    if (entry.pinned) badges.append(el('span', 'Fijado', 'mc-badge is-pin'));
    if (row.status === 'completed') badges.append(el('span', 'Completado', 'mc-badge is-done'));
    copy.append(badges);
    top.append(cover, copy);
    card.append(top);
    const meta = el('p', undefined, 'mc-meta');
    meta.textContent = course.id === PAID_COURSE.id
      ? progress.done + ' de ' + progress.total + ' pasos de la ruta de 30 días · ' + lastActivityLabel(entry.lastAt)
      : progress.done + ' de ' + progress.total + ' lecciones dominadas · ' + lastActivityLabel(entry.lastAt);
    card.append(meta, progressBar(progress.percent, { label: 'Progreso de ' + course.title }));
    const pct = el('p', undefined, 'mc-pct'); pct.textContent = progress.percent + ' %'; card.append(pct);
    const actions = el('div', undefined, 'mc-actions');
    actions.append(btn(progress.done ? 'Continuar' : (progress.started ? 'Continuar' : 'Empezar'), () => openRow(row), 'primary'));
    const pin = btn(undefined, () => { save(togglePin(read(), course.id)); paint(); }, 'mc-iconbtn');
    pin.setAttribute('aria-label', (entry.pinned ? 'Desfijar ' : 'Fijar ') + course.title);
    pin.setAttribute('aria-pressed', String(!!entry.pinned));
    pin.append(icon('star', 18)); pin.title = entry.pinned ? 'Desfijar' : 'Fijar arriba';
    const remove = btn(undefined, () => { save(unenroll(read(), course.id)); paint(); }, 'mc-iconbtn');
    remove.setAttribute('aria-label', 'Quitar ' + course.title + ' de Mis cursos');
    remove.append(icon('t-x', 18)); remove.title = 'Quitar de Mis cursos (tu progreso se guarda)';
    actions.append(pin, remove);
    card.append(actions);
    return card;
  }

  const read = () => readEnrollments(storage);
  const save = items => writeEnrollments(storage, items);

  function paint() {
    const view = organize(read(), catalog, state, { sort: ui.sort });
    // «Sigue donde ibas» solo sin filtros activos: con filtros, la lista manda.
    const plain = !ui.query && ui.filter === 'all';
    heroSlot.replaceChildren();
    if (plain && view.hero) heroSlot.append(group('Sigue donde ibas', 'Tu curso más reciente, a un toque.', courseRow(view.hero, { inHero: true })));
    statsSlot.replaceChildren();
    if (view.stats.courses) {
      const stats = el('div', undefined, 'mc-stats');
      const chip = (value, label) => { const c = el('div', undefined, 'mc-stat'); c.append(el('strong', String(value)), el('span', label)); return c; };
      stats.append(
        chip(view.stats.courses, view.stats.courses === 1 ? 'curso' : 'cursos'),
        chip(view.stats.inProgress, 'en curso'),
        chip(view.stats.completed, 'completados'),
        chip(view.stats.percent + ' %', 'de avance total'),
      );
      statsSlot.append(stats);
    }
    chips.replaceChildren(...FILTERS.map(([value, label]) => {
      const n = value === 'all' ? view.rows.length : filterRows(view.rows, value).length;
      const b = btn(label + ' · ' + n, () => { ui.filter = value; paint(); }, 'ac-chip' + (ui.filter === value ? ' on' : ''));
      b.setAttribute('aria-pressed', String(ui.filter === value));
      return b;
    }));
    const fold = s => String(s || '').normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
    const q = fold(ui.query).trim();
    const matches = r => !q || fold(r.course.title + ' ' + (r.course.category || '')).includes(q);
    let rows = filterRows(view.rows, ui.filter).filter(matches);
    stack.replaceChildren();
    if (!view.rows.length) {
      const empty = el('div', undefined, 'ac-empty');
      empty.append(
        el('strong', 'Todavía no tienes cursos aquí.'),
        el('p', 'Cuando añadas un curso gratis, entres en uno de pago o empieces tu primera lección, aparecerá en esta pantalla, organizado y con tu progreso.'),
      );
      const acts = el('div', undefined, 'actions');
      acts.append(btn('Explorar', () => onExplore(), 'primary'), btn('Ver cursos', () => onCourses(), 'ac-link'));
      empty.append(acts); stack.append(empty);
    } else if (!rows.length) {
      const empty = el('div', undefined, 'ac-empty');
      empty.append(el('strong', 'Nada con este filtro.'), el('p', 'Prueba con «Todos» u otra palabra.'));
      stack.append(empty);
    } else if (plain) {
      // Sin filtros: grupos del organizador. El héroe no se repite en su grupo.
      const inGroup = (list, title, sub) => {
        const items = list.filter(r => r !== view.hero);
        if (items.length) stack.append(group(title, sub, listOf(items)));
      };
      const listOf = list => { const w = el('div', undefined, 'mc-list'); for (const r of list) w.append(courseRow(r)); return w; };
      inGroup(view.pinned, 'Fijados', 'Tus cursos importantes, siempre arriba.');
      inGroup(view.inProgress, 'En curso', 'Sigue donde ibas.');
      inGroup(view.notStarted, 'Sin empezar', 'Añadidos y listos para cuando quieras.');
      inGroup(view.completed, 'Completados', 'Terminados. Puedes repasarlos cuando quieras.');
      // Si todo quedó dentro del héroe (un solo curso en curso), muéstralo también en su grupo.
      if (!stack.children.length && view.hero) stack.append(group('En curso', 'Sigue donde ibas.', listOf([view.hero])));
    } else {
      const w = el('div', undefined, 'mc-list');
      for (const r of rows) w.append(courseRow(r));
      stack.append(w);
    }
    count.textContent = rows.length + (rows.length === 1 ? ' curso' : ' cursos');
  }

  input.oninput = () => { ui.query = input.value; paint(); };
  sort.onchange = () => { ui.sort = sort.value; paint(); };
  paint();
}
