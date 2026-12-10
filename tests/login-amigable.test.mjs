/* Invariantes de la portada amigable de KELO Business OS (login claro).
 *
 * Qué protege este test:
 *   1. El rediseño es SOLO presentación: los IDs y nombres que usan
 *      site/app.js y site/live.js para el acceso siguen en site/index.html,
 *      y el form#login permanece byte a byte idéntico a su línea base.
 *   2. No quedan restos de la portada oscura (niebla, hero congelado,
 *      píldora Supabase, «Control absoluto»).
 *   3. La maqueta aprobada está presente (personaje, burbuja, chips,
 *      titular, «Desliza para entrar»).
 *   4. El héroe es el PUENTE temporal del fundador (2026-12-10): un solo
 *      video de escena completa en loop fijo (tarjeta 3:4 centrada,
 *      variante B ~306×408 a 390px), sin recorte transparente, sin
 *      sombra de suelo, sin escalas por clip y sin máscaras; el login ya
 *      no referencia el pack kelffren-alfa (que sigue vivo en KeloLingo
 *      y los juegos).
 *   5. login-amigable.js ya no tiene reproductor alfa: solo burbuja por
 *      estado, pausa del video al ocultar #welcome, reduced-motion con
 *      póster y partículas; y no intercepta el submit (sin preventDefault).
 *
 * Cómo correrlo:  node --test tests/login-amigable.test.mjs
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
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

test('app.js sigue referenciando los mismos IDs de login', (t) => {
  const appPath = join(root, 'site/app.js');
  if (!existsSync(appPath)) return t.skip('site/app.js no está en esta copia parcial');
  const app = readFileSync(appPath, 'utf8');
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
    'id="keloCharVideo"', 'id="keloBubble"', 'id="keloParticlesCanvas"',
    'kelo-access-pill', 'Acceso al equipo',
    'Tu negocio.',
    'Convierte conversaciones en clientes. Clientes en dinero.',
    'Desliza para entrar',
    '¡Hola! Soy Kelffren, entra a tu negocio.',
    'Nuevo mensaje', 'Venta +$55', 'Nuevo alumno',
    'login-fog.css?v=login-puente-2', 'login-amigable.js?v=login-puente-2',
  ]) {
    assert.ok(index.includes(marker), `index.html no contiene: ${marker}`);
  }
  // Puente: fuera el recorte transparente del login.
  for (const fuera of ['id="keloCharImg"', 'kelo-char-shadow', 'data-clip']) {
    assert.ok(!index.includes(fuera), `index.html aún contiene ${fuera}`);
  }
});

test('el form#login es byte a byte el de la línea base (PR #197)', () => {
  // Huella del formulario tal como quedó en main tras el PR #197: la
  // presentación cambia (personaje alfa incluido), el acceso NO.
  const start = index.indexOf('<form id="login">');
  const end = index.indexOf('</form>', start) + '</form>'.length;
  assert.ok(start >= 0 && end > start, 'no se encontró el form#login');
  const hash = createHash('sha256').update(index.slice(start, end)).digest('hex');
  assert.equal(hash, '08b3a24004fbefb7816d16af6e1ce4a6d02d5f5e6e615ec889fb9cdbb6b5fbcc');
});

test('el HTML lleva la escena puente: un solo video en loop con póster', () => {
  const media = index.match(/<div class="kelo-char-media">(.*?)<\/div>/);
  assert.ok(media, 'falta .kelo-char-media');
  const video = media[1].match(/<video[^>]*>/);
  assert.ok(video, 'falta el video de escena');
  assert.match(video[0], /id="keloCharVideo"/);
  assert.match(video[0], /src="\.\/assets\/login-escena\/kelffren-login-escena-loop-v2\.mp4"/);
  assert.match(video[0], /poster="\.\/assets\/login-escena\/kelffren-login-escena-poster-v2\.webp"/);
  for (const attr of ['autoplay', 'muted', 'loop', 'playsinline', 'preload="auto"']) {
    assert.ok(video[0].includes(attr), `al video le falta ${attr}`);
  }
  assert.match(video[0], /aria-label="Kelffren, tu anfitrión en KELO"/);
  // Sin img de respaldo ni referencias al pack alfa desde el login.
  assert.ok(!media[1].includes('<img'), 'la escena no lleva <img> de respaldo');
  assert.ok(!index.includes('kelffren-alfa'), 'index.html ya no debe referenciar kelffren-alfa');
  assert.ok(!js.includes('kelffren-alfa'), 'login-amigable.js ya no debe referenciar kelffren-alfa');
  assert.ok(!css.includes('kelffren-alfa'), 'login-fog.css ya no debe referenciar kelffren-alfa');
});

test('los assets de escena del puente existen y son ligeros (si están en la copia)', (t) => {
  const dir = join(root, 'site/assets/login-escena');
  if (!existsSync(dir)) return t.skip('assets login-escena no están en esta copia parcial');
  // Asset v2 firmado por el auditor (2026-12-10): loop 369.841 B y
  // póster lossless 243.070 B idéntico píxel a píxel al frame 0 (el v1
  // pesaba menos pero no se firmó: cola congelada/pop). Topes con aire.
  const expected = {
    'kelffren-login-escena-loop-v2.mp4': 400_000,
    'kelffren-login-escena-poster-v2.webp': 260_000,
  };
  // El v1 se retiró del repo: sin peso muerto ni referencias.
  for (const gone of ['kelffren-login-escena-loop-v1.mp4', 'kelffren-login-escena-poster-v1.webp']) {
    assert.ok(!existsSync(join(dir, gone)), `${gone} debía estar retirado`);
    assert.ok(!index.includes(gone), `index.html aún referencia ${gone}`);
  }
  for (const [file, max] of Object.entries(expected)) {
    const st = statSync(join(dir, file));
    assert.ok(st.size > 0 && st.size < max, `${file} pesa ${st.size} (tope ${max})`);
  }
});

test('el tema es claro estilo Apple y sin píldora de versión en portada', () => {
  assert.match(css, /#FAF7F0/);
  assert.match(css, /\.kelo-version\{display:none!important\}/);
  assert.ok(!css.includes('login-hero'), 'el CSS no debe cargar el hero oscuro');
  assert.match(css, /prefers-reduced-motion/);
});

/* Héroe puente (2026-12-10): escena completa en tarjeta 3:4 centrada.
   Fuera máscaras, elipse de sombra, escalas por clip y transform del
   personaje; cover en 3:4 no recorta porque el asset ya es 3:4 (en la
   huella 1:1 anterior recortaría gorro y zapatos). */
test('héroe puente: tarjeta 3:4 variante B sin sombra, escalas ni máscaras', () => {
  assert.ok(!css.includes('mask'), 'no debe quedar ninguna máscara de fundido');
  assert.ok(!css.includes('kelo-char-shadow'), 'fuera la elipse de sombra');
  assert.ok(!css.includes('data-clip'), 'fuera las escalas por clip');
  assert.ok(!css.includes('keloCharImg'), 'fuera la img alfa');
  const hero = css.match(/\.kelo-hero\{([^}]*)\}/);
  assert.ok(hero && /position:relative/.test(hero[1]), '.kelo-hero debe ser relative (chips en %)');
  const media = css.match(/\.kelo-char-media\{([^}]*)\}/);
  assert.ok(media && /position:relative/.test(media[1]), '.kelo-char-media debe ser relative');
  const video = css.match(/\.kelo-char-media video\{([^}]*)\}/);
  assert.ok(video, 'falta la regla del video de escena');
  // Variante B: 86,5% de la columna de 354px = ~306px, alto 3:4 = ~408px.
  assert.match(video[1], /width:min\(86\.5%,340px\)/);
  assert.match(video[1], /aspect-ratio:3\/4/);
  assert.match(video[1], /margin:0 auto/);
  assert.match(video[1], /object-fit:cover/);
  assert.match(video[1], /border-radius:28px/);
  assert.match(video[1], /box-shadow:/);
  assert.match(video[1], /border:1px solid/);
  assert.ok(!video[1].includes('transform'), 'sin transform del personaje');
  assert.ok(!video[1].includes('transition'), 'sin transition del personaje');
  assert.ok(!video[1].includes('aspect-ratio:1/1'), 'la huella 1:1 recortaría la escena');
});

test('la burbuja vive debajo del héroe de escena', () => {
  const segStart = index.indexOf('kelo-char-card');
  const seg = index.slice(segStart, index.indexOf('<h1>', segStart));
  assert.ok(seg.indexOf('kelo-char-media') < seg.indexOf('kelo-chip c1'), 'los chips van tras la media');
  assert.ok(seg.indexOf('kelo-chip c3') < seg.indexOf('id="keloBubble"'), 'la burbuja va tras los chips, debajo del héroe');
  const bubble = css.match(/\.kelo-bubble\{([^}]*)\}/);
  assert.ok(bubble, 'falta la regla .kelo-bubble');
  assert.ok(!bubble[1].includes('position:absolute'), 'la burbuja no debe flotar sobre el personaje');
  assert.match(bubble[1], /position:relative/);
  // Margen -4px conservado: la tarjeta de escena queda pegada a la
  // burbuja sin solaparla.
  assert.match(bubble[1], /margin:-4px 6px 0/);
});

test('chips como en la simulación B: sin encimarse ni tapar la cara en 390px', () => {
  const chip = css.match(/\.kelo-chip\{([^}]*)\}/);
  assert.ok(chip, 'falta la regla .kelo-chip');
  assert.match(chip[1], /max-width:47%/);
  const top = (cls) => {
    const m = css.match(new RegExp(`\\.kelo-chip\\.${cls}\\{[^}]*top:([\\d.]+)%`));
    assert.ok(m, `falta top porcentual en .kelo-chip.${cls}`);
    return Number(m[1]);
  };
  const [t1, t2, t3] = [top('c1'), top('c2'), top('c3')];
  assert.deepEqual([t1, t2, t3], [38.7, 45, 77.4], 'los chips conservan su posición viva');
  assert.ok(t2 > t1 && t3 > t2 + 15, `chips encimados: c1=${t1}% c2=${t2}% c3=${t3}%`);
});

test('sin reproductor alfa: ni clips, ni formatos, ni calentado', () => {
  for (const fuera of ['CLIPS', 'detectFormat', 'isSafariOrIOS', 'clipUrl', 'posterUrl',
    'showPoster', 'applyClip', 'showClip', 'warmFormClips', 'dataset.clip', 'keloCharImg',
    'canPlayType', 'module.exports']) {
    assert.ok(!js.includes(fuera), `login-amigable.js aún contiene ${fuera}`);
  }
  assert.ok(!/addEventListener\("ended"/.test(js), 'el loop único no necesita listener ended');
});

test('login-amigable.js: burbuja por estado sin tocar el flujo de acceso', () => {
  for (const estado of ['idle', 'piensa', 'celebra', 'error']) {
    assert.ok(js.includes(`"${estado}"`), `falta el estado ${estado}`);
  }
  for (const texto of ['¡Hola! Soy Kelffren, entra a tu negocio.',
    'Te escucho… escribe tu usuario y tu clave.',
    'Casi… inténtalo otra vez.',
    '¡Eso es! Bienvenido a tu negocio.']) {
    assert.ok(js.includes(texto), `falta el texto de burbuja: ${texto}`);
  }
  // Escribir → piensa con vuelta a reposo a los 2,6 s; enviar en captura
  // → celebra, sin interceptar el submit real.
  assert.match(js, /form\.addEventListener\("input"/);
  assert.match(js, /react\("piensa"\)/);
  assert.ok(js.includes('}, 2600);'), 'la vuelta de piensa a idle es a los 2600 ms');
  assert.match(js, /form\.addEventListener\("submit", function \(\) \{[^}]*react\("celebra"\);\s*\}, true\)/);
  assert.ok(js.includes('login-error'), 'debe enganchar el error en .login-error');
  assert.ok(js.includes('checkError'), 'debe observar el error con checkError');
  assert.ok(js.includes('MutationObserver'), 'debe observar error y visibilidad');
  assert.ok(!js.includes('preventDefault('), 'no debe interceptar el submit');
  assert.ok(!js.includes('auth/v1'), 'no debe tocar endpoints de autenticación');
});

test('video único: pausa al ocultar #welcome, reanuda al volver, reduced-motion con póster', () => {
  assert.ok(js.includes('prefers-reduced-motion'));
  // Reduced-motion: sin autoplay efectivo, pausado con el póster.
  assert.match(js, /if \(reduced\) \{[^}]*removeAttribute\("autoplay"\)[^}]*video\.pause\(\)/);
  // Al ocultar #welcome se pausa; al volver se reanuda si no hay reduced.
  assert.match(js, /if \(welcome\.hidden\) \{\s*video\.pause\(\);/);
  assert.match(js, /else if \(!reduced\) \{\s*react\("idle"\);\s*playVideo\(\);/);
  // Error de video: queda el póster, sin romper burbuja ni formulario.
  assert.match(js, /video\.addEventListener\("error"/);
  assert.ok(js.includes('removeAttribute("src")'), 'al fallar el video se deja el póster');
  // Partículas intactas.
  assert.ok(js.includes('keloParticlesCanvas'), 'las partículas siguen');
});
