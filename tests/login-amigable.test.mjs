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
 *   5. El personaje es un héroe LIBRE fundido con el fondo (sin caja):
 *      máscaras de degradado, encuadre 4:5 con la cara completa, burbuja
 *      debajo del héroe y chips que no se enciman ni tapan la cara; el
 *      form#login permanece byte a byte idéntico a su línea base.
 *
 * Cómo correrlo:  node --test tests/login-amigable.test.mjs
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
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
    'login-fog.css?v=login-light-2', 'login-amigable.js?v=login-light-1',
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

test('el form#login es byte a byte el de la línea base (PR #197)', () => {
  // Huella del formulario tal como quedó en main tras el PR #197 y antes de
  // la corrección de encuadre: la presentación cambia, el acceso NO.
  const start = index.indexOf('<form id="login">');
  const end = index.indexOf('</form>', start) + '</form>'.length;
  assert.ok(start >= 0 && end > start, 'no se encontró el form#login');
  const hash = createHash('sha256').update(index.slice(start, end)).digest('hex');
  assert.equal(hash, '08b3a24004fbefb7816d16af6e1ce4a6d02d5f5e6e615ec889fb9cdbb6b5fbcc');
});

/* Corrección 2026-12-10 (fundador, desde su iPhone): el personaje no va
 * encerrado en una tarjeta panorámica que le corta la cara y el movimiento,
 * sino LIBRE y fundido con el fondo («el efecto que tiene Muse»), con los
 * chips sin tapar la cara ni la burbuja. */
test('héroe libre: la envolvente del personaje no es una caja', () => {
  const media = css.match(/\.kelo-char-media\{([^}]*)\}/);
  assert.ok(media, 'falta la regla .kelo-char-media');
  for (const caja of ['border-radius', 'box-shadow', 'background', 'overflow']) {
    assert.ok(!media[1].includes(caja), `.kelo-char-media no debe ser caja: sobra ${caja}`);
  }
  // La envolvente funde los laterales del video en el fondo de la página.
  assert.match(media[1], /mask-image:linear-gradient\(to right,transparent,#000 8%,#000 92%,transparent\)/);
});

test('héroe libre: video casi nativo, cara completa y fundido vertical', () => {
  const video = css.match(/\.kelo-char-media video\{([^}]*)\}/);
  assert.ok(video, 'falta la regla del video del héroe');
  assert.match(video[1], /aspect-ratio:4\/5/);
  assert.match(video[1], /object-fit:cover/);
  assert.match(video[1], /object-position:center top/);
  // El video funde su parte alta (cielo) y su base (calle) en el fondo.
  assert.match(video[1], /mask-image:linear-gradient\(to bottom,transparent,#000 6%,#000 80%,transparent 98%\)/);
  const anima = css.match(/img#keloCharAnima\{([^}]*)\}/);
  assert.ok(anima, 'falta la regla de la imagen de ánimo');
  assert.match(anima[1], /aspect-ratio:4\/5/);
  assert.match(anima[1], /object-position:center top/);
});

test('la burbuja vive debajo del héroe, en flujo y siempre legible', () => {
  const segStart = index.indexOf('kelo-char-card');
  const seg = index.slice(segStart, index.indexOf('<h1>', segStart));
  // Estructura: media → chips → burbuja (la burbuja ya no está dentro del video).
  assert.ok(seg.indexOf('kelo-char-media') < seg.indexOf('kelo-chip c1'), 'los chips van tras la media');
  assert.ok(seg.indexOf('kelo-chip c3') < seg.indexOf('id="keloBubble"'), 'la burbuja va tras los chips, debajo del héroe');
  const bubble = css.match(/\.kelo-bubble\{([^}]*)\}/);
  assert.ok(bubble, 'falta la regla .kelo-bubble');
  assert.ok(!bubble[1].includes('position:absolute'), 'la burbuja no debe flotar sobre el video');
  assert.match(bubble[1], /position:relative/);
});

test('chips reposicionados: sin encimarse ni tapar la cara en 390px', () => {
  const chip = css.match(/\.kelo-chip\{([^}]*)\}/);
  assert.ok(chip, 'falta la regla .kelo-chip');
  assert.match(chip[1], /max-width:47%/);
  const top = (cls) => {
    const m = css.match(new RegExp(`\\.kelo-chip\\.${cls}\\{[^}]*top:(\\d+)%`));
    assert.ok(m, `falta top porcentual en .kelo-chip.${cls}`);
    return Number(m[1]);
  };
  const [t1, t2, t3] = [top('c1'), top('c2'), top('c3')];
  // La cara ocupa ~8–29% del alto del héroe: el primer chip nace bajo la barbilla.
  assert.ok(t1 >= 30, `c1 debe empezar bajo la cara (>=30%), está en ${t1}%`);
  // Escalonados con separación vertical real entre ellos.
  assert.ok(t2 > t1 && t3 > t2 + 15, `chips encimados: c1=${t1}% c2=${t2}% c3=${t3}%`);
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
