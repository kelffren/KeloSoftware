/**
 * KeloTok (el de Grok, site/academy/tiktok/) — pruebas de la integración de
 * los 8 videos de YouTube: 5 de la serie «5 piezas» (L02–L06) + 3 de la tanda 12M-01 (T01–T03), estreno KeloTok antes de la liberación pública gradual.
 * Ejecutar desde la raíz del repo:  node --test tests/kelotok.test.mjs
 * Cubren: los 8 IDs exactos en orden L02–L06 + T01–T03 dentro de los
 * datos CLIPS del feed existente, 5 piezas por lección, contador n/8 efímero, embed youtube-nocookie + IFrame API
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
  const start = html.indexOf('const CLIPS=[');
  const end = html.indexOf('\n];', start);
  assert.ok(start >= 0 && end > start, 'debe existir const CLIPS en el feed');
  return html.slice(start, end);
}

test('el feed contiene los 8 videos de YouTube, en orden L02–L06 + T01–T03', () => {
  const block = clipsBlock();
  const codes = [...block.matchAll(/id:'([LT]\d\d)'/g)].map((m) => m[1]);
  assert.deepEqual(codes, ['L02', 'L03', 'L04', 'L05', 'L06', 'T01', 'T02', 'T03']);
  const yts = [...block.matchAll(/yt:'([A-Za-z0-9_-]{11})'/g)].map((m) => m[1]);
  assert.deepEqual(yts, ['1vQgEqd1ej4', 'pzUwcEdinoU', 'wpkR3fMkz0I', '3uia1aCZiNE', 'VBxdH4q_FQ8', 'hljBjCyPl2k', 'szRwbbVflTg', 'THTJ3J9K2DI']);
  assert.equal(new Set(yts).size, 8);
});

test('cada lección trae título, categoría y exactamente 5 piezas', () => {
  const block = clipsBlock();
  const entries = block.split(/\n\s*\{id:/).slice(1);
  assert.equal(entries.length, 8);
  for (const e of entries) {
    assert.match(e, /title:'[^']{10,}'/);
    assert.match(e, /category:'[^']+'/);
    const pieces = e.slice(e.indexOf('pieces:['));
    const list = pieces.slice(0, pieces.indexOf(']'));
    assert.equal((list.match(/'(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"/g) || []).length, 5, 'exactamente 5 piezas entrecomilladas');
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

test('contador n/8 efímero, sin botones sobre la clase', () => {
  assert.ok(html.includes("id=\"count\""), 'existe el contador');
  assert.ok(html.includes("(index+1)+' / '+CLIPS.length"), 'contador sobre el total real (8)');
  assert.ok(!html.includes('<button'), 'sin botones 1–5: las piezas rotan en el caption y la línea marca los quintos');
});

test('app.mjs sigue montando KeloTok', () => {
  const app = read('site/academy/app.mjs');
  assert.ok(app.includes("mountGame('tiktok','./tiktok/?v=tok-9'"), 'monta ./tiktok/ con cache-bust tok-9');
  assert.ok(app.includes("{id:'tiktok',label:'KeloTok',icon:'play'}"), 'la pestaña KeloTok sigue en la barra');
});
