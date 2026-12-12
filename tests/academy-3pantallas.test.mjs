// 3 pantallas aprobadas (2026-12-12): menú Academia, listado «Cursos» con un solo curso
// activo e interior «Inglés para Ganar Más». Modelo de curso activo + contratos de texto.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { PAID_COURSE, readActiveCourse, writeActiveCourse } from '../site/academy/my-courses.mjs';

const mem = () => { const m = new Map(); return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) }; };
const read = f => fs.readFile(new URL('../site/academy/' + f, import.meta.url), 'utf8');

test('curso activo: por defecto Ganar Más, cambiarlo sustituye sin tocar inscripciones', () => {
  const s = mem();
  assert.equal(readActiveCourse(s), PAID_COURSE.id);
  assert.equal(writeActiveCourse(s, 'otro-curso'), true);
  assert.equal(readActiveCourse(s), 'otro-curso');
  assert.equal(writeActiveCourse(s, 'MAL ID'), false);
  assert.equal(readActiveCourse(s), 'otro-curso');
  s.setItem('kelo-curso-activo-v1', '***');
  assert.equal(readActiveCourse(s), PAID_COURSE.id);
});

test('las 3 pantallas conservan los textos y destinos aprobados', async () => {
  const [explore, ui, app, css, index] = await Promise.all([
    read('explore.mjs'), read('ganar-mas-ui.mjs'), read('app.mjs'),
    read('academy-3pantallas.css'), read('index.html'),
  ]);
  for (const t of ['Tu clase', 'Buscar en la academia', 'Práctica', 'La escuela', 'Mis cursos',
    'Elige tu curso. Solo uno activo a la vez.', 'CURSO ACTIVO', 'Muy pronto', 'Buscar un curso'])
    assert.ok(explore.includes(t), 'explore: ' + t);
  for (const t of ['Inglés para la vida real', 'Empezar lección', 'FRASE DEL DÍA', 'Curso', 'Repaso', 'Método'])
    assert.ok(ui.includes(t), 'ganar-mas-ui: ' + t);
  assert.ok(app.includes('writeActiveCourse(storage,PAID_COURSE.id)'), 'entrar activa el curso');
  assert.ok(css.includes('--k3-vino') && css.includes('fondo-atenas.webp'), 'estilo vino + asset real');
  assert.ok(index.includes('academy-3pantallas.css'), 'css enlazado');
  assert.ok(css.includes('body:has(.k3-course-nav) nav.bottom-nav.knw{display:none}'), 'interior: una sola barra inferior');
  assert.ok(css.includes('.knw-item{color:#4a3823'), 'laterales de la rueda legibles');
});
