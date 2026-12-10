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
 *   4. El personaje es el pack ALFA real como capa suelta sobre el crema:
 *      sin máscaras de fundido, cuerpo completo (contain, overflow
 *      visible), sombra de suelo, escala de presencia por clip y burbuja
 *      que no tapa los zapatos.
 *   5. El reproductor alfa: WebM VP9 solo con canPlayType y sin
 *      iOS/Safari; si no, WebP animado lite como <img>; póster lite de
 *      respaldo y con reduced-motion; precarga solo idle en el formato
 *      del navegador (el HTML no lleva src de clip) y reacciones bajo
 *      demanda, sin bajar másters WebP ni los mp4 viejos.
 *   6. login-amigable.js no intercepta el submit (sin preventDefault).
 *
 * Cómo correrlo:  node --test tests/login-amigable.test.mjs
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import vm from 'node:vm';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const index = readFileSync(join(root, 'site/index.html'), 'utf8');
const css = readFileSync(join(root, 'site/login-fog.css'), 'utf8');
const js = readFileSync(join(root, 'site/login-amigable.js'), 'utf8');

/* Carga las funciones puras del reproductor sin DOM (el script se detiene
   tras exportarlas si no hay document). */
function loadPlayer() {
  const sandbox = { module: { exports: {} }, console };
  vm.runInNewContext(js, sandbox);
  return sandbox.module.exports;
}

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
    'id="keloCharVideo"', 'id="keloCharImg"', 'id="keloBubble"', 'id="keloParticlesCanvas"',
    'kelo-char-shadow', 'data-clip="idle-loop"',
    'kelo-access-pill', 'Acceso al equipo',
    'Tu negocio.',
    'Convierte conversaciones en clientes. Clientes en dinero.',
    'Desliza para entrar',
    '¡Hola! Soy Kelffren, entra a tu negocio.',
    'Nuevo mensaje', 'Venta +$55', 'Nuevo alumno',
    'login-fog.css?v=login-alfa-1', 'login-amigable.js?v=login-alfa-1',
  ]) {
    assert.ok(index.includes(marker), `index.html no contiene: ${marker}`);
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

test('el HTML solo precarga el póster lite: ningún clip ni formato ajeno', () => {
  const media = index.match(/<div class="kelo-char-media"[^>]*>(.*?)<\/div>/);
  assert.ok(media, 'falta .kelo-char-media');
  // El <video> no lleva src: lo pone login-amigable.js según el navegador,
  // así Safari no baja el WebM ni Chrome el WebP lite.
  const video = media[1].match(/<video[^>]*>/);
  assert.ok(video && !/\ssrc=/.test(video[0]), 'el video no debe llevar src en el HTML');
  assert.match(video[0], /poster="\.\/assets\/kelffren-alfa\/videos-lite\/kelffren-idle-loop-poster\.webp"/);
  assert.match(media[1], /<img id="keloCharImg" src="\.\/assets\/kelffren-alfa\/videos-lite\/kelffren-idle-loop-poster\.webp"/);
  for (const viejo of ['kelffren-idle.mp4', 'kelffren-piensa.mp4', 'kelffren-celebra.mp4', 'kelffren-anima.webp', 'kelffren-3d.webp']) {
    assert.ok(!index.includes(viejo), `index.html aún referencia ${viejo}`);
    assert.ok(!js.includes(viejo), `login-amigable.js aún referencia ${viejo}`);
  }
});

test('los assets alfa del login existen y son ligeros (si están en la copia)', (t) => {
  const dir = join(root, 'site/assets/kelffren-alfa');
  if (!existsSync(dir)) return t.skip('assets kelffren-alfa no están en esta copia parcial');
  const expected = {
    'videos/kelffren-idle-loop-alfa.webm': 400_000,
    'videos/kelffren-piensa-alfa.webm': 400_000,
    'videos/kelffren-celebra-alfa.webm': 400_000,
    'videos/kelffren-anima-alfa.webm': 500_000,
    'videos-lite/kelffren-idle-loop-alfa.webp': 1_000_000,
    'videos-lite/kelffren-piensa-alfa.webp': 700_000,
    'videos-lite/kelffren-celebra-alfa.webp': 500_000,
    'videos-lite/kelffren-anima-alfa.webp': 700_000,
    'videos-lite/kelffren-idle-loop-poster.webp': 40_000,
    'videos-lite/kelffren-piensa-poster.webp': 40_000,
    'videos-lite/kelffren-celebra-poster.webp': 40_000,
    'videos-lite/kelffren-anima-poster.webp': 40_000,
  };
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

/* Personaje alfa (2026-12-10): capa suelta de cuerpo completo sobre el
   crema. Fuera las dos máscaras de fundido del video con fondo NYC. */
test('héroe alfa: sin máscaras, sin caja y sin recorte', () => {
  assert.ok(!css.includes('mask'), 'no debe quedar ninguna máscara de fundido');
  const media = css.match(/\.kelo-char-media\{([^}]*)\}/);
  assert.ok(media, 'falta la regla .kelo-char-media');
  assert.match(media[1], /overflow:visible/);
  for (const caja of ['border-radius', 'box-shadow', 'background']) {
    assert.ok(!media[1].includes(caja), `.kelo-char-media no debe ser caja: sobra ${caja}`);
  }
});

test('héroe alfa: contain en la huella 1:1 viva y sombra de suelo', () => {
  const medio = css.match(/\.kelo-char-media video,\n\.kelo-char-media img#keloCharImg\{([^}]*)\}/);
  assert.ok(medio, 'falta la regla compartida video/img del héroe');
  assert.match(medio[1], /aspect-ratio:1\/1/);
  assert.match(medio[1], /object-fit:contain/);
  assert.match(medio[1], /object-position:center bottom/);
  assert.match(medio[1], /transform-origin:50% 100%/);
  assert.ok(!medio[1].includes('cover'), 'cover recortaría gorro o zapatos');
  const sombra = css.match(/\.kelo-char-shadow\{([^}]*)\}/);
  assert.ok(sombra, 'falta la sombra de suelo');
  assert.match(sombra[1], /radial-gradient\(ellipse/);
  assert.match(sombra[1], /bottom:1px/);
});

test('héroe alfa: escala de presencia por clip según simulación 390px', () => {
  // idle/piensa/anima ocupan ~93% del alto del fotograma → 1.07;
  // celebra ~71% → 1.30 (1.40 tapaba logo y píldora en la simulación).
  for (const clip of ['idle-loop', 'piensa', 'anima']) {
    assert.ok(css.includes(`[data-clip="${clip}"]`), `falta escala para ${clip}`);
  }
  assert.match(css, /\[data-clip="anima"\] img#keloCharImg\{transform:scale\(1\.07\)\}/);
  assert.match(css, /\[data-clip="celebra"\] img#keloCharImg\{transform:scale\(1\.30\)\}/);
});

test('la burbuja vive debajo del héroe sin tapar los zapatos', () => {
  const segStart = index.indexOf('kelo-char-card');
  const seg = index.slice(segStart, index.indexOf('<h1>', segStart));
  assert.ok(seg.indexOf('kelo-char-media') < seg.indexOf('kelo-chip c1'), 'los chips van tras la media');
  assert.ok(seg.indexOf('kelo-chip c3') < seg.indexOf('id="keloBubble"'), 'la burbuja va tras los chips, debajo del héroe');
  const bubble = css.match(/\.kelo-bubble\{([^}]*)\}/);
  assert.ok(bubble, 'falta la regla .kelo-bubble');
  assert.ok(!bubble[1].includes('position:absolute'), 'la burbuja no debe flotar sobre el personaje');
  assert.match(bubble[1], /position:relative/);
  // Con cuerpo completo las suelas quedan a ~347px del héroe de 354px:
  // el margen -20px de antes las tapaba; -4px las deja enteras.
  assert.match(bubble[1], /margin:-4px 6px 0/);
});

test('chips como en vivo: sin encimarse ni tapar la cara en 390px', () => {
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

test('reproductor: detección WebM solo sin iOS/Safari y con canPlayType', () => {
  const { detectFormat, isSafariOrIOS } = loadPlayer();
  const UA = {
    chromeAndroid: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Mobile Safari/537.36',
    chromeMac: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36',
    safariIphone: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1',
    chromeIphone: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/126.0 Mobile/15E148 Safari/604.1',
    safariMac: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Safari/605.1.15',
    edgeMac: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36 Edg/126.0',
    firefox: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:127.0) Gecko/20100101 Firefox/127.0',
  };
  assert.equal(detectFormat(UA.chromeAndroid, 'probably'), 'webm');
  assert.equal(detectFormat(UA.chromeMac, 'maybe'), 'webm');
  assert.equal(detectFormat(UA.edgeMac, 'probably'), 'webm');
  assert.equal(detectFormat(UA.firefox, 'probably'), 'webm');
  // Safari no renderiza el alfa en <video> aunque canPlayType diga que sí.
  assert.equal(detectFormat(UA.safariIphone, 'probably'), 'webp');
  assert.equal(detectFormat(UA.chromeIphone, 'probably'), 'webp');
  assert.equal(detectFormat(UA.safariMac, 'probably'), 'webp');
  // Sin soporte VP9, WebP lite aunque no sea Safari.
  assert.equal(detectFormat(UA.chromeAndroid, ''), 'webp');
  assert.equal(detectFormat(UA.firefox, ''), 'webp');
  assert.ok(isSafariOrIOS(UA.safariIphone) && !isSafariOrIOS(UA.chromeAndroid));
  assert.ok(js.includes(`canPlayType('video/webm; codecs="vp9"')`));
});

test('reproductor: rutas alfa correctas y nunca másters WebP', () => {
  const { CLIPS, clipUrl, posterUrl } = loadPlayer();
  assert.deepEqual({ ...CLIPS }, { idle: 'idle-loop', piensa: 'piensa', celebra: 'celebra', anima: 'anima' });
  assert.equal(clipUrl('idle', 'webm'), './assets/kelffren-alfa/videos/kelffren-idle-loop-alfa.webm');
  assert.equal(clipUrl('celebra', 'webm'), './assets/kelffren-alfa/videos/kelffren-celebra-alfa.webm');
  assert.equal(clipUrl('idle', 'webp'), './assets/kelffren-alfa/videos-lite/kelffren-idle-loop-alfa.webp');
  assert.equal(clipUrl('anima', 'webp'), './assets/kelffren-alfa/videos-lite/kelffren-anima-alfa.webp');
  assert.equal(posterUrl('piensa'), './assets/kelffren-alfa/videos-lite/kelffren-piensa-poster.webp');
  // El WebP de videos/ es el máster (1,5-3,7 MB): en pantalla solo va el lite.
  assert.ok(!js.includes('"videos/kelffren-" + file + "-alfa.webp"'));
  assert.ok(!js.includes('.mp4'), 'sin mp4 viejos con fondo');
});

test('reproductor: precarga solo idle y reacciones bajo demanda', () => {
  // Nada de precargar todos los clips al inicio como antes.
  assert.ok(!js.includes('Object.keys(CLIPS)'), 'no precargar todos los clips');
  // piensa/celebra al primer foco o toque; anima al enviar.
  assert.match(js, /form\.addEventListener\("focusin", warmFormClips\)/);
  assert.match(js, /form\.addEventListener\("pointerdown", warmFormClips\)/);
  assert.match(js, /warm\("piensa"\);\s*\n\s*warm\("celebra"\);/);
  assert.match(js, /warm\("anima"\);\s*\n\s*react\("celebra"\);/);
  // El cambio de clip espera a estar listo (sin parpadeo) y descarta viejos.
  assert.ok(js.includes('"canplay"') && js.includes('swapToken'));
});

test('login-amigable.js: reacciones sin tocar el flujo de acceso', () => {
  for (const estado of ['idle', 'piensa', 'celebra', 'anima']) {
    assert.ok(js.includes(`"${estado}"`), `falta el estado/clip ${estado}`);
  }
  assert.ok(js.includes('login-error'), 'debe enganchar el error en .login-error');
  assert.ok(js.includes('prefers-reduced-motion'));
  assert.ok(js.includes('showPoster("idle")'), 'reduced-motion = póster fijo');
  assert.ok(!js.includes('preventDefault('), 'no debe interceptar el submit');
  assert.ok(!js.includes('auth/v1'), 'no debe tocar endpoints de autenticación');
});
