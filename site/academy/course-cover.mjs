// Portadas de curso KELO — patrón reutilizable (orden del fundador, 2026-12-18).
//
// Regla de la casa: una portada es ARTE, nunca un degradado con la primera letra del título
// ni un icono suelto sobre color. Cada curso declara su imagen en `course.cover`
// (ruta relativa a academy/) y este módulo la pinta igual en el héroe y en las tarjetas:
// imagen real sobre fondo de mármol marfil con filo dorado (el fondo CSS queda debajo
// mientras carga la imagen y también si un día falta el archivo: nunca un hueco roto).
//
// Para dar portada a un curso nuevo: genera su arte (mármol/dorado, sin texto, sin letras,
// sin caras), guárdalo en assets/ y añade `cover: './assets/<archivo>.webp'` a su ficha.

import { el } from './ui.mjs';

/** Arte oficial de la ruta principal. Los demás cursos usan el mismo mármol hasta tener el suyo. */
export const DEFAULT_COVER = './assets/course-cover-ganar-mas.webp';

const COVERS = Object.freeze({
  'ingles-para-ganar-mas': DEFAULT_COVER,
});

/** Ruta de la portada de un curso: la suya si la declara, la del mapa, o el mármol KELO. */
export function coverSrcFor(course) {
  return course?.cover || COVERS[course?.id] || DEFAULT_COVER;
}

/**
 * Elemento de portada listo para héroe o tarjeta.
 * @param {object} course ficha del curso
 * @param {'hero'|'card'} variant tamaño/forma
 */
export function courseCoverElement(course, variant = 'hero') {
  const wrap = el('div', undefined, 'kc-cover kc-cover-' + variant);
  wrap.setAttribute('aria-hidden', 'true');
  const img = el('img', undefined, 'kc-cover-img');
  img.src = coverSrcFor(course);
  img.alt = '';
  img.loading = variant === 'hero' ? 'eager' : 'lazy';
  img.decoding = 'async';
  // Si el asset faltara, se retira la imagen y queda el mármol CSS: nunca icono de roto.
  img.onerror = () => img.remove();
  wrap.append(img);
  return wrap;
}
