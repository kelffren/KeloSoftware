// «Inglés para Ganar Más» (t66u): ONE English course that groups every English lesson KELO already has, in learning
// order. Pure model, no DOM and no storage writes: progress is DERIVED from the existing Academy guest state
// (kelo-academy-guest-v1: lessons, learn.lessons, episodes), so nothing is migrated and no saved progress is lost.
// Titles and minutes mirror the real lesson files; tests/ganar-mas.test.mjs fails if they drift.

export const COURSE_ID = 'ingles-para-ganar-mas';
export const COURSE_TITLE = 'Inglés para Ganar Más';
/** Checkout link for the «$1» call to action. There is no payment system in this site: empty = the button only starts
 *  the course and charges nothing. Put a real checkout URL here only when one exists. */
export const CHECKOUT_URL = '';
/** Separate key (not inside the Academy state) for the cover and the 30-day start date. */
export const COURSE_KEY = 'kelo-ganar-mas-v1';

/** Owner's text (t66u), verbatim. Do not edit or add figures. */
export const COVER = Object.freeze({
  eyebrow: 'KELO ACADEMY PRESENTA',
  title: 'INGLÉS PARA GANAR MÁS',
  tagline: 'Tu esfuerzo merece un mejor salario.',
  promise: '30 días para empezar a comunicarte en inglés y abrirte camino hacia mejores oportunidades laborales.',
  story: Object.freeze([
    '¿Cuántos años más vas a vivir así?',
    'Levantándote temprano.',
    'Llegando a casa agotado.',
    'Trabajando horas extras para poder pagar las cuentas.',
    'Viendo oportunidades laborales que no puedes aprovechar porque te piden inglés.',
    'Llegaste a Estados Unidos buscando una vida mejor. No renuncies a ese objetivo.',
    'Dentro de un año puedes seguir teniendo las mismas dificultades o puedes haber desarrollado una habilidad que te abra nuevas puertas.',
    'El tiempo va a pasar de todas formas.',
    'Inglés para Ganar Más.',
    'Aprende desde cero el inglés que necesitas para trabajar, comunicarte, negociar y buscar mejores oportunidades.',
  ]),
  cta: 'Comienza hoy por solo $1.',
  closing: 'Tu esfuerzo merece un mejor futuro.',
});

const academy = (course, lesson, title, minutes = 5) => ({ kind: 'academy', id: 'academy:' + course + '/' + lesson, course, lesson, title, minutes });
const learn = (lesson, title, minutes) => ({ kind: 'learn', id: 'learn:' + lesson, lesson, title, minutes, href: './learn/#' + lesson });
const episode = (episodeId, title, minutes) => ({ kind: 'episode', id: 'episode:' + episodeId, episode: episodeId, title, minutes, href: './cinematic-english/' });
const video = (id, title, minutes, href) => ({ kind: 'video', id: 'video:' + id, title, minutes, href, tracked: false });

/** Learning order: first contact → unit 1 chapters (boss in ch. 10) → unit 1 review + exam → sounds → real jobs → series.
 *  The «extra» module is Spanish-language sales practice: shown, but outside the English progress and the 30-day plan. */
export const MODULES = Object.freeze([
  { id: 'primer-contacto', title: 'Módulo 1 · Primer contacto', subtitle: 'Saludar, preguntar, precio y entrega', items: [
    academy('english-sales', 'greeting', 'Saludar y preguntar'),
    academy('english-sales', 'delivery', 'Precio y entrega'),
  ] },
  { id: 'unidad-1a', title: 'Módulo 2 · Presentarte', subtitle: 'KELO English · capítulos 1 a 5', items: [
    learn('en-cap-01', 'Hola, me llamo…', 5),
    learn('en-cap-02', '¿De dónde eres?', 5),
    learn('en-cap-03', 'Números del 0 al 20', 5),
    learn('en-cap-04', 'Deletrear tu nombre', 5),
    learn('en-cap-05', 'Repaso + mini-jefe: la escalera', 6),
  ] },
  { id: 'unidad-1b', title: 'Módulo 3 · Moverte y comprar', subtitle: 'KELO English · capítulos 6 a 10', items: [
    learn('en-cap-06', 'En la bodega', 8),
    learn('en-cap-07', '¿Cuánto cuesta?', 7),
    learn('en-cap-08', '¿Dónde está…?', 6),
    learn('en-cap-09', '¿Qué hora es?', 7),
    learn('en-cap-10', 'JEFE: tu primera conversación real', 7),
  ] },
  { id: 'unidad-1-dominio', title: 'Módulo 4 · Repaso y examen', subtitle: 'Unidad 1: repaso visual, repaso hablado y examen de dominio', items: [
    learn('en-repaso-u1-visual', 'Ver y recordar', 4),
    learn('en-repaso-u1-habla', 'Habla y resuelve', 5),
    learn('en-examen-u1', 'Demuestra tu dominio', 7),
  ] },
  { id: 'sonidos', title: 'Módulo 5 · Oído y pronunciación', subtitle: 'Los sonidos que más cuestan', items: [
    learn('pronunciacion-errores-comunes', 'Sonidos y errores que delatan al hispanohablante', 5),
  ] },
  { id: 'trabajo', title: 'Módulo 6 · Inglés en el trabajo', subtitle: 'Situaciones reales', items: [
    learn('taller-mecanico', 'En el taller mecánico', 6),
    learn('hotel-llamada-whatsapp', 'Hotel: WhatsApp, llamada y queja', 8),
  ] },
  { id: 'serie', title: 'Módulo 7 · Serie: atiende a un cliente', subtitle: 'Cinematic English · temporada 1', items: [
    episode('t1e01', 'Episodio 1 · El cliente que entra', 4),
    learn('en-cine-ep01', 'El cliente que entra', 4),
    video('ep01', 'Episodio 1 en video', 2, './cinematic-english/video/'),
    video('ep02', 'Episodio 2 en video', 1, './cinematic-english/video/episodio-02/'),
  ] },
  { id: 'kule', title: 'Módulo 8 · Frases del motor', subtitle: '20 oraciones generadas por KULE y revisadas por el autor', items: [
    learn('kule-01', 'Quiero trabajar', 4),
    learn('kule-02', 'Ella quiere trabajar', 4),
    learn('kule-03', 'No quiero trabajar', 4),
    learn('kule-04', '¿Quieres trabajar?', 4),
    learn('kule-05', 'Ella quería trabajar', 4),
    learn('kule-06', '¿Ella quería trabajar?', 4),
    learn('kule-07', 'Ella ha querido trabajar', 4),
    learn('kule-08', 'Ella va a trabajar', 4),
    learn('kule-09', '¿Qué quieres?', 4),
    learn('kule-10', 'Necesito dinero', 4),
    learn('kule-11', 'Porque necesito dinero', 4),
    learn('kule-12', 'Quiero aprender', 4),
    learn('kule-13', 'Quiero hablar inglés', 4),
    learn('kule-14', 'Quiero beber agua', 4),
    learn('kule-15', 'Ella no quiere agua', 4),
    learn('kule-16', 'Necesitamos ir', 4),
    learn('kule-17', 'Él quiere agua', 4),
    learn('kule-18', 'Me gusta trabajar', 4),
    learn('kule-19', 'Sé lo que quieres', 4),
    learn('kule-20', 'Ellos no quieren ir', 4),
  ] },
  { id: 'extra-ventas', extra: true, title: 'Extra · Vender y negociar (en español)', subtitle: 'Técnica de ventas en español: no cuenta en el progreso de inglés', items: [
    learn('ventas-objecion-precio', '«Está muy caro»', 6),
    learn('ventas-cierre-whatsapp', 'Del WhatsApp al cierre', 8),
    learn('ventas-mision-primera-visita', 'Misión: primera visita a un cliente', 5),
  ] },
]);

export const allItems = (modules = MODULES) => modules.flatMap(m => m.items.map(i => ({ ...i, module: m.id, extra: !!m.extra })));
/** English items in order (the course path). */
export const pathItems = (modules = MODULES) => allItems(modules).filter(i => !i.extra);

const obj = v => v && typeof v === 'object' ? v : {};
/** true / false for tracked items; null for items whose progress the site does not record (videos). */
export function itemDone(state, item) {
  const s = obj(state);
  if (item.kind === 'academy') return !!obj(s.lessons)[item.course + '/' + item.lesson]?.mastered;
  if (item.kind === 'learn') return !!obj(obj(s.learn).lessons)[item.lesson]?.mastered;
  if (item.kind === 'episode') return !!obj(s.episodes)[item.episode]?.passed;
  return null;
}
export function itemStarted(state, item) {
  const s = obj(state);
  if (item.kind === 'academy') { const k = item.course + '/' + item.lesson; return !!(obj(s.lessons)[k] || obj(s.bookmarks)[k] || s.last === k); }
  if (item.kind === 'learn') return !!obj(obj(s.learn).lessons)[item.lesson];
  if (item.kind === 'episode') return !!obj(s.episodes)[item.episode];
  return false;
}
/** One progress bar for the whole course: mastered English items / tracked English items. */
export function courseProgress(state, modules = MODULES) {
  const tracked = pathItems(modules).filter(i => i.tracked !== false);
  const done = tracked.filter(i => itemDone(state, i)).length;
  return { done, total: tracked.length, percent: tracked.length ? Math.round(done * 100 / tracked.length) : 0, started: tracked.some(i => itemStarted(state, i)) };
}
export function moduleProgress(state, module) {
  const tracked = module.items.filter(i => i.tracked !== false);
  const done = tracked.filter(i => itemDone(state, i)).length;
  return { done, total: tracked.length };
}
/** First tracked English item not mastered yet (where «Continuar» goes); null when everything is done. */
export function nextItem(state, modules = MODULES) {
  return pathItems(modules).find(i => i.tracked !== false && !itemDone(state, i)) || null;
}

export const PLAN_DAYS = 30;
/** 30-day path from the real lessons: item i goes to day ⌊i·30/n⌋+1, keeping the learning order; the days left over
 *  are review days (spaced review of what was already seen). Minutes come from the lesson files. No result is promised. */
export function plan30(modules = MODULES) {
  const items = pathItems(modules), n = items.length;
  const days = Array.from({ length: PLAN_DAYS }, (_, d) => ({ day: d + 1, items: [], review: false, minutes: 0 }));
  items.forEach((item, i) => { const d = days[Math.min(PLAN_DAYS - 1, Math.floor(i * PLAN_DAYS / n))]; d.items.push(item); d.minutes += item.minutes; });
  for (const d of days) if (!d.items.length) { d.review = true; d.minutes = 5; }
  const total = days.reduce((t, d) => t + d.minutes, 0);
  return { days, totalMinutes: total, averageMinutes: Math.round(total / PLAN_DAYS) };
}
/** Today's plan day (1–30) counted from the saved start date, or 1 when the course has not been started. */
export function planDay(startedAt, now = Date.now()) {
  if (!Number.isFinite(startedAt) || startedAt > now) return 1;
  return Math.min(PLAN_DAYS, Math.floor((now - startedAt) / 86400000) + 1);
}
/** Cover/plan memory kept apart from the Academy state. Corrupt or missing data → defaults. */
export function readCourseMeta(storage) {
  try { const v = JSON.parse(storage.getItem(COURSE_KEY) || 'null'); return { introSeen: v?.introSeen === true, startedAt: Number.isFinite(v?.startedAt) ? v.startedAt : null }; }
  catch { return { introSeen: false, startedAt: null }; }
}
export function writeCourseMeta(storage, meta) {
  try { storage.setItem(COURSE_KEY, JSON.stringify({ introSeen: !!meta.introSeen, startedAt: Number.isFinite(meta.startedAt) ? meta.startedAt : null })); return true; } catch { return false; }
}
/** Where the «$1» button goes: the configured checkout, or null = start the course directly (no charge). */
export const checkoutTarget = (url = CHECKOUT_URL) => (typeof url === 'string' && /^https:\/\//.test(url.trim())) ? url.trim() : null;
