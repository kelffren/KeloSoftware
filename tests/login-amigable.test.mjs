/* Invariantes de la portada amigable de KELO Business OS (login claro).
 *
 * Qué protege este test:
 *   1. El rediseño es SOLO presentación: los IDs y nombres que usan
 *      site/app.js y site/live.js para el acceso siguen en site/index.html.
 *   2. No quedan restos de la portada oscura (niebla, hero congelado,
 *      píldora Supabase, «Control absoluto»).
 *   3. La maqueta aprobada está presente (personaje, burbuja, chips,
 *      titular) y los clips reutilizados existen en el repo y son ligeros.
 *   4. login-amigable.js no intercepta el submit (sin preventDefault) y
 *      respeta prefers-reduced-motion.
 *
 * Cómo correrlo:  node --test tests/login-amigable.test.mjs
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const index = readFileSync(join(root, 'site/index.html'), 'utf8');
const css = readFileSync(join(root, 'site/login-fog.css'), 'utf8');
const js = readFileSync(join(root, 'site/login-amigable.js'), 'utf8');

test('los IDs y nombres del acceso real siguen presentes e intactos', () => {
  for (const id of ['welcome', 'login', 'email', 'key', 'toggleKey', 'remember', 'socialToast', 'workspace', 'status']) {
    assert.match(index, new RegExp(`id="${id}"`), `falta #${id}`);
  }
  assert.match(index, /<form id="login">/);
  assert.match(index, /name="username"/);
  assert.match(index, /name="password"/);
  assert.match(index, /type="submit"/);
  for (const social of ['Apple', 'Google', 'Microsoft']) {
    assert.match(index, new RegExp(`data-social="${social}"`), `falta social ${social}`);
  }
});

test('app.js sigue referenciando los mismos IDs de login', () => {
  const app = readFileSync(join(root, 'site/app.js'), 'utf8');
  for (const id of ['login', 'email', 'key', 'remember', 'welcome', 'workspace', 'status']) {
    assert.ok(app.includes(`$('${id}')`), `app.js ya no usa $('${id}')`);
    assert.match(index, new RegExp(`id="${id}"`), `index.html perdió #${id}`);
  }
});

test('sin restos de la portada oscura congelada', () => {
  for (const dead of ['keloFogCanvas', 'kelo-fog', 'login-hero', 'kelo-supabase', 'Control absoluto', 'Supabase']) {
    assert.ok(!index.includes(dead), `index.html aún contiene ${dead}`);
  }
});

test('la maqueta aprobada está construida', () => {
  for (const marker of [
    'id="keloCharVideo"', 'id="keloCharAnima"', 'id="keloBubble"', 'id="keloParticlesCanvas"',
    'kelo-access-pill', 'Acceso al equipo',
    'Tu negocio,', 'en un solo lugar.',
    'Convierte conversaciones en clientes. Clientes en dinero.',
    '¡Hola! Soy Kelffren, entra a tu negocio.',
    'Nuevo mensaje', 'Venta +$55', 'Nuevo alumno',
    'login-fog.css?v=login-light-1', 'login-amigable.js?v=login-light-1',
  ]) {
    assert.ok(index.includes(marker), `index.html no contiene: ${marker}`);
  }
});

test('los clips reutilizados existen y son ligeros', () => {
  const expected = {
    'kelffren-idle.mp4': 101566,
    'kelffren-piensa.mp4': 78122,
    'kelffren-celebra.mp4': 199715,
    'kelffren-apura.mp4': 174900,
    'kelffren-anima.webp': 348022,
    'kelffren-3d.webp': 285870,
  };
  for (const [file, size] of Object.entries(expected)) {
    const st = statSync(join(root, 'site/assets', file));
    assert.equal(st.size, size, `${file} cambió de peso (${st.size} != ${size})`);
    assert.ok(st.size < 400_000, `${file} demasiado pesado`);
  }
  assert.match(index, /kelffren-idle\.mp4/);
  assert.match(index, /kelffren-anima\.webp/);
});

test('el tema es claro estilo Apple y sin píldora de versión en portada', () => {
  assert.match(css, /#FAF7F0/);
  assert.match(css, /\.kelo-version\{display:none!important\}/);
  assert.ok(!css.includes('login-hero'), 'el CSS no debe cargar el hero oscuro');
  assert.match(css, /prefers-reduced-motion/);
});

test('login-amigable.js: reacciones sin tocar el flujo de acceso', () => {
  for (const clip of ['kelffren-idle.mp4', 'kelffren-piensa.mp4', 'kelffren-celebra.mp4']) {
    assert.ok(js.includes(clip), `falta ${clip}`);
  }
  assert.ok(js.includes('login-error'), 'debe enganchar el error en .login-error');
  assert.ok(js.includes('prefers-reduced-motion'));
  assert.ok(!js.includes('preventDefault('), 'no debe interceptar el submit');
  assert.ok(!js.includes('auth/v1'), 'no debe tocar endpoints de autenticación');
});
