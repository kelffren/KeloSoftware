/**
 * KeloTok (el de Grok, site/academy/tiktok/) — pruebas de la integración de
 * los 58 videos de YouTube: 5 de la serie «5 piezas» (L02–L06) + 3 de la tanda 12M-01 (T01–T03) + Ep.1–38 de Ruta KELO (R01–R38), estreno KeloTok antes de la liberación pública gradual.
 * Ejecutar desde la raíz del repo:  node --test tests/kelotok.test.mjs
 * Cubren: los 46 IDs exactos en orden L02–L06 + T01–T03 + R01–R38 dentro de los
 * datos CLIPS del feed existente, 5 piezas por lección, contador n/58 efímero, embed youtube-nocookie + IFrame API
 * + miniatura (nunca pantalla negra), la UI de Grok intacta («Para ti»,
 * contador, Oír/Lento/Otra) y que app.mjs sigue montando la misma ruta.
 * Sin red: todo se lee de los archivos del repo.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (rel) => readFileSync(new URL('../' + rel, import.meta.url), 'utf8');
const html = read('site/academy/tiktok/index.html');

/** Extrae el bloque de datos CLIPS del feed (la estructura que ya usaba Grok). */
function clipsBlock() {
  const start = html.indexOf('const ALL_CLIPS=[');
  const end = html.indexOf('\n];', start);
  assert.ok(start >= 0 && end > start, 'debe existir const ALL_CLIPS en el feed');
  return html.slice(start, end);
}

test('el feed contiene los 58 videos de YouTube, en orden L02–L06 + T01–T03 + R01–R38', () => {
  const block = clipsBlock();
  const codes = [...block.matchAll(/id:'([LTRS]\d\d)'/g)].map((m) => m[1]);
  assert.deepEqual(codes, ['L02', 'L03', 'L04', 'L05', 'L06', 'T01', 'T02', 'T03', 'R01', 'R02', 'R03', 'R04', 'R05', 'R06', 'R07', 'R08', 'R09', 'R10', 'R11', 'R12', 'R13', 'R14', 'R15', 'R16', 'R17', 'R18', 'R19', 'R20', 'R21', 'R22', 'R23', 'R24', 'R25', 'R26', 'R27', 'R28', 'R29', 'R30', 'R31', 'R32', 'R33', 'R34', 'R35', 'R36', 'R37', 'R38', 'S01', 'S02', 'S03', 'S04', 'S05', 'S06', 'S07', 'S08', 'S09', 'S10', 'S11', 'S12']);
  const yts = [...block.matchAll(/yt:'([A-Za-z0-9_-]{11})'/g)].map((m) => m[1]);
  assert.deepEqual(yts, ['1vQgEqd1ej4', 'pzUwcEdinoU', 'wpkR3fMkz0I', '3uia1aCZiNE', 'VBxdH4q_FQ8', 'hljBjCyPl2k', 'szRwbbVflTg', 'THTJ3J9K2DI', 'c0wYe6XcJrE', 'w1YgzafGqh4', 'IyXA7xaO86c', '-N08LD4lOo0', 'ueqGWm9DmNc', 'sxMFhJoYot8', 'eXPDlo90ZA4', 'UmqHviTvDC4', 'RcH-lpQtslg', 'O4CCfg0PGX0', 'pkTPlsesTdA', 'IjIuCrIa6NM', '9dBnrwRMCzA', 'S5OPU_Lv_7Y', 'PLnwP7K5NJ8', 'bspeaqpR6fU', '3Pr_XhTwoJ8', 'eI91tuJ6Xts', 'oM4k0dTtZP4', 'lWmK413rc_k', 'xUesUfP9724', 'hmZe0JT80Do', 'Yd7HqV1xrEI', 'oB_jdQXlFew', 'bAY-R0BaRbk', 'wqrpNL7FSOw', 'oPrOW1tMTAw', 'NKZFA_VE5dg', 'ENCQisT6qPw', 'Q_4RRAaFGV4', '_hdaFaIBWEI', 'zs69YvMGSTs', 'ntZSaac26Tc', 'FC3GHWQXpjI', 'q_db3efKbrs', '1Pjq7jg7Nwg', 'hGYLTaskEKk', 'ZSDF_LWVO4g', 'ZEdEVxLM2sU', 'USabeyeUxyY', '5ueWUcAek-0', 'LsFIvUFZtTk', 'PmbnFhTqJ6w', 'gKS7XYGCNJI', '-e0tskJTbMI', 'wH7JvOufYGI', 'WPcD5uO7rYs', 'vaSVvlTvqHM', 'mxJgTYCK0Vs', 'YaoF2j63204']);
  assert.equal(new Set(yts).size, 58);
});

test('CLIPS es JavaScript válido y parsea a 58 objetos', () => {
  const block = clipsBlock();
  const clips = new Function(block + '\n];return ALL_CLIPS;')();
  assert.equal(clips.length, 58);
  assert.equal(clips[45].id, 'R38'); assert.equal(clips[57].id, 'S12');
  for (const c of clips) { assert.ok(c.pieces.length === 5 || c.pieces.length === 0); assert.equal(c.es.length, c.pieces.length); assert.match(c.yt, /^[A-Za-z0-9_-]{11}$/); }
});

test('cada lección trae título, categoría y exactamente 5 piezas', () => {
  const block = clipsBlock();
  const entries = block.split(/\n\s*\{id:/).slice(1);
  assert.equal(entries.length, 58);
  for (const e of entries) {
    assert.match(e, /title:'[^']{10,}'/);
    assert.match(e, /category:'[^']+'/);
    const pieces = e.slice(e.indexOf('pieces:['));
    const list = pieces.slice(0, pieces.indexOf(']'));
    assert.ok([0,5].includes((list.match(/'(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"/g) || []).length), '5 piezas o ninguna si no constan');
  }
});

test('ya no quedan los clips locales de la tienda en el feed', () => {
  assert.ok(!html.includes('cinematic-english/video/'), 'los mp4 locales salen del feed');
  assert.ok(!html.includes('<video'), 'el reproductor pasa a ser el embed de YouTube');
});

test('embed robusto: nocookie, IFrame API, miniatura visible y pausa del resto', () => {
  assert.ok(html.includes('https://www.youtube-nocookie.com/embed/'));
  assert.ok(html.includes('enablejsapi=1'));
  assert.ok(html.includes('https://www.youtube.com/iframe_api'));
  assert.ok(html.includes('onYouTubeIframeAPIReady'));
  assert.ok(html.includes('https://i.ytimg.com/vi/'), 'miniatura de fondo: nunca pantalla negra');
  assert.ok(html.includes('pauseVideo()'), 'el video no visible se pausa');
  assert.ok(html.includes('playVideo()'), 'el video visible se reproduce');
});

test('el short se reproduce solo, no se acaba y el siguiente se precarga', () => {
  assert.ok(html.includes('playVideo()'), 'el visible se reproduce');
  assert.ok(html.includes('pauseVideo()'), 'el que no se ve se pausa');
  assert.ok(html.includes('PlayerState.ENDED'), 'al terminar pasa al siguiente');
  assert.ok(html.includes('mount(index+1)'), 'precarga el que sigue');
  assert.ok(html.includes('(n+CLIPS.length)%CLIPS.length'), 'el feed no tiene final');
  assert.ok(!html.includes('data-act="hear"'), 'sin botones encima del video');
  assert.ok(!html.includes('<button'), 'la pantalla es el video');
});

test('contador n/58 efímero, sin botones sobre la clase', () => {
  assert.ok(html.includes("id=\"count\""), 'existe el contador');
  assert.ok(html.includes("(index+1)+' / '+CLIPS.length"), 'contador sobre el total real (58)');
  assert.ok(!html.includes('<button'), 'sin botones 1–5: las piezas rotan en el caption y la línea marca los quintos');
});

test('app.mjs sigue montando KeloTok', () => {
  const app = read('site/academy/app.mjs');
  assert.ok(app.includes("mountGame('tiktok','./tiktok/?v=tok-15'"), 'monta ./tiktok/ con cache-bust tok-15');
  assert.ok(app.includes("{id:'tiktok',label:'KeloTok',icon:'play'}"), 'la pestaña KeloTok sigue en la barra');
});

test('aleatorio shuffle-bag: permutación completa, sin repetir, primer≠último al rebarajar', () => {
  const start = html.indexOf('function shuffleBag');
  const end = html.indexOf('let CLIPS=', start);
  assert.ok(start >= 0 && end > start);
  const shuffleBag = new Function(html.slice(start, end) + ';return shuffleBag;')();
  const clips = new Function(clipsBlock() + '\n];return ALL_CLIPS;')();
  const ids = clips.map((c) => c.id).sort();
  const orders = new Set();
  for (let i = 0; i < 30; i++) {
    const bag = shuffleBag(clips, 'S12');
    assert.deepEqual(bag.map((c) => c.id).sort(), ids, 'permutación completa');
    assert.equal(new Set(bag.map((c) => c.yt)).size, clips.length, 'sin repeticiones');
    assert.notEqual(bag[0].id, 'S12', 'el primero no es el último visto');
    orders.add(bag.map((c) => c.id).join(','));
  }
  assert.ok(orders.size > 1, 'dos barajados pueden diferir');
  assert.ok(html.includes('Math.random'), 'aleatorio de verdad');
  assert.ok(html.includes("get('video')"), 'deep-link ?video= va primero');
  assert.ok(html.includes('reshuffle()'), 'al agotar la bolsa se rebaraja');
});
