/**
 * KeloTok (el de Grok, site/academy/tiktok/) — pruebas de la integración de
 * los 5 videos de YouTube de la serie «5 piezas» y de la pasada premium
 * «video protagonista» (estilo KELO europeo clásico sofisticado).
 * Ejecutar desde la raíz del repo:  node --test tests/kelotok.test.mjs
 * Cubren: los 5 IDs exactos en orden L02–L06 dentro de los datos CLIPS del
 * feed existente, 5 piezas por lección, embed youtube-nocookie + IFrame API,
 * la técnica de video grande con recorte seguro y fondo ambiente (sin
 * marquesina ni texto gigante de pieza), la paleta KELO y la fila/pila
 * minimalista, y que app.mjs sigue montando la misma ruta con tok-6.
 * La pasada «auto-avance + estética de cine» añade: ENDED→avance con
 * candado anti-doble-salto, loop con pantalla de cierre tras L06, precarga
 * del siguiente reproductor, UN solo sistema de progreso (segmentos tipo
 * stories en la franja superior; fuera la línea inferior), auto-ocultado
 * de la interfaz a los 2,5 s y la regla de no interferir con la clase.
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

test('el feed existente contiene los 5 videos de YouTube, en orden L02–L06', () => {
  const block = clipsBlock();
  const codes = [...block.matchAll(/id:'(L\d\d)'/g)].map((m) => m[1]);
  assert.deepEqual(codes, ['L02', 'L03', 'L04', 'L05', 'L06']);
  const yts = [...block.matchAll(/yt:'([A-Za-z0-9_-]{11})'/g)].map((m) => m[1]);
  assert.deepEqual(yts, ['1vQgEqd1ej4', 'pzUwcEdinoU', 'wpkR3fMkz0I', '3uia1aCZiNE', 'VBxdH4q_FQ8']);
  assert.equal(new Set(yts).size, 5);
});

test('cada lección trae título, categoría y exactamente 5 piezas', () => {
  const block = clipsBlock();
  const entries = block.split(/\n\s*\{id:/).slice(1);
  assert.equal(entries.length, 5);
  for (const e of entries) {
    assert.match(e, /title:'[^']{10,}'/);
    assert.match(e, /category:'[^']+'/);
    const pieces = e.slice(e.indexOf('pieces:['));
    const list = pieces.slice(0, pieces.indexOf(']'));
    assert.equal((list.match(/,/g) || []).length, 4, '5 piezas = 4 comas en la lista');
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
  assert.ok(html.includes('https://i.ytimg.com/vi/'), 'miniatura: nunca pantalla negra');
  assert.ok(html.includes('pauseVideo()'), 'el video no visible se pausa');
  assert.ok(html.includes('playVideo()'), 'el video visible se reproduce');
});

test('video protagonista: fondo ambiente desenfocado y recorte seguro medido', () => {
  // Fondo ambiente con la miniatura del propio video (blur fuerte + tinte verde).
  assert.ok(html.includes('class="amb"'), 'cada slide lleva su fondo ambiente');
  assert.ok(html.includes('blur(42px)'), 'el ambiente va desenfocado, nunca negro plano');
  // Técnica de tamaño: cover limitado por recorte seguro (medido en L02:
  // el texto quemado más ancho ocupa x 15,1 %–84,8 %; el cap es 10 %).
  assert.ok(html.includes('const SAFE_H=0.10, SAFE_V=0.04, RATIO=9/16'), 'caps de recorte seguro');
  assert.ok(html.includes('function fit()'), 'fit() dimensiona el reproductor por slide');
  assert.ok(html.includes("addEventListener('resize'"), 'fit se recalcula al rotar/redimensionar');
});

test('sin marquesina ni texto gigante de pieza: una sola píldora y 5 mini-píldoras', () => {
  assert.ok(!html.includes('ticker'), 'la marquesina horizontal de piezas desaparece');
  assert.ok(!html.includes('class="pieces"'), 'fuera el texto gigante de la pieza');
  assert.ok(html.includes('class="piece"'), 'la pieza actual vive en una sola píldora');
  // Las 5 mini-píldoras se construyen por lección, numeradas, en una fila fija
  // de 5 × 30px + 4 × 6px de gap = 174px: no desborda ni a 360px de ancho.
  assert.ok(html.includes('class="pills"'), 'fila de mini-píldoras presente');
  assert.ok(html.includes('data-act="jump" data-n="${n}"'), 'cada mini-píldora elige su pieza');
  assert.ok(html.includes('.pills button{width:30px;height:30px;flex:0 0 auto'), 'mini-píldoras de tamaño fijo sin desborde');
  assert.ok(html.includes('.pills{margin-top:11px;display:flex;gap:6px}'), 'fila en una sola línea');
});

test('paleta KELO europeo clásico y serif elegante', () => {
  for (const marker of ['--green:#263D30', '--cream:#F5F0E6', '--gold:#B59A69',
    "Georgia,'Iowan Old Style'", 'backdrop-filter:blur(14px)']) {
    assert.ok(html.includes(marker), 'falta: ' + marker);
  }
});

test('UI conservada y pulida: Para ti, contador, Oír/Lento/Otra con etiquetas', () => {
  for (const marker of ['<b>Para ti</b>', "count.textContent=(index+1)+' / '+CLIPS.length",
    'data-act="hear"', 'data-act="slow"', 'data-act="again"', '<em>Oír</em>', '<em>Lento</em>', '<em>Otra</em>',
    'Desliza hacia arriba', '@kelo', 'class="heart']) {
    assert.ok(html.includes(marker), 'falta: ' + marker);
  }
  // Fuera los iconos huérfanos de la versión anterior.
  for (const orphan of ['···', '▣', '↗', 'data-act="note"', 'data-act="save"', 'data-act="share"', 'class="sheet"', 'class="ava"']) {
    assert.ok(!html.includes(orphan), 'sobra: ' + orphan);
  }
});

test('efectos Apple sutiles y reduced-motion respetado', () => {
  assert.ok(html.includes('cubic-bezier(.22,.9,.24,1)'), 'easing tipo Apple');
  assert.ok(html.includes('transform:scale(.985)'), 'el slide entrante escala 0.985→1');
  assert.ok(html.includes('@keyframes breathe'), 'respiración sutil de la pista «Desliza»');
  assert.ok(html.includes('prefers-reduced-motion:reduce'), 'reduced-motion respetado');
  assert.ok(html.includes('radial-gradient(ellipse at center,transparent 58%'), 'viñeta cinematográfica sutil, transparente en el centro');
});

test('app.mjs sigue montando la misma ruta del KeloTok de Grok, con tok-6', () => {
  const app = read('site/academy/app.mjs');
  assert.ok(app.includes("mountGame('tiktok','./tiktok/?v=tok-6'"), 'monta ./tiktok/ con cache-bust tok-6');
  assert.ok(app.includes("{id:'tiktok',label:'KeloTok',icon:'play'}"), 'la pestaña KeloTok sigue en la barra');
});

test('auto-avance: un ENDED del video activo avanza a la siguiente lección', () => {
  assert.ok(html.includes('YT.PlayerState.ENDED'), 'se escucha el estado ENDED de la IFrame API');
  assert.ok(html.includes('advanceFromEnd(n)'), 'el ENDED pasa por advanceFromEnd');
  assert.ok(html.includes('function advanceFromEnd(n){'), 'existe el avance al terminar');
  assert.ok(html.includes('transitionTo(n+1)'), 'avanza a la lección siguiente con la transición del feed');
  assert.ok(html.includes('function transitionTo(next){'), 'el cambio manual y el automático comparten transición');
  assert.ok(html.includes("classList.add('leaving')"), 'el saliente sale con desenfoque de cine');
  assert.ok(html.includes('blur(14px)'), 'desenfoque del saliente durante el fundido cruzado');
  // Pausar NUNCA avanza: el avance solo nace del ENDED, no de PAUSED.
  const st = html.slice(html.indexOf('onStateChange:e=>'));
  assert.ok(st.indexOf('PlayerState.PAUSED') < st.indexOf('PlayerState.ENDED'), 'PAUSED se gestiona aparte (muestra la interfaz), sin avanzar');
});

test('anti-doble-avance y loop con pantalla de cierre tras L06', () => {
  assert.ok(html.includes('if(advancing||n!==index)return'), 'candado: un ENDED = un avance, y solo del video activo');
  assert.ok(html.includes('advancing=true;markSeen(n)'), 'al terminar se marca «vista» y se cierra el candado');
  assert.ok(html.includes('function showFinale(done){'), 'existe la pantalla de cierre del loop');
  assert.ok(html.includes('Has completado las 5 lecciones'), 'la pantalla de cierre felicita en serif');
  assert.ok(html.includes('Comenta 100 · El código del inglés, gratis'), 'la pantalla de cierre lleva el CTA del libro');
  assert.ok(html.includes('reduce?400:1600'), 'la pantalla de cierre dura ~1,6 s (menos con reduced-motion)');
  assert.ok(html.includes('transitionTo(0)'), 'tras el cierre, el feed vuelve a la primera lección');
  assert.ok(html.includes('id="finale"'), 'el cierre es un overlay transitorio, no un slide del contador');
});

test('precarga: todos los reproductores nacen listos y el siguiente queda pausado en 0', () => {
  assert.ok(html.includes('else e.target.pauseVideo()'), 'los no activos quedan pausados desde onReady');
  assert.ok(html.includes('pl.seekTo(0,false);pl.pauseVideo()'), 'el video terminado se rebobina para el loop');
});

test('UN solo sistema de progreso: segmentos tipo stories arriba, fuera la línea inferior', () => {
  assert.ok(html.includes('class="segs" id="segs"'), 'contenedor de segmentos en la franja superior');
  assert.ok(html.includes("querySelectorAll('.seg i')"), 'los segmentos se rellenan por código');
  assert.ok(html.includes("segFills[index].style.width=(t/d*100)+'%'"), 'el segmento actual sigue el progreso real del video');
  assert.ok(html.includes('function paintSegs(){'), 'vistos llenos y futuros tenues, centralizado');
  assert.ok(!html.includes('class="bar"'), 'la antigua línea inferior de progreso desaparece (sin duplicar)');
  assert.ok(!html.includes('function scrub('), 'sin segundo gesto de progreso que compita');
});

test('auto-ocultado a los 2,5 s: la clase se queda sola (regla de no interferir)', () => {
  assert.ok(html.includes('function pokeUI(){'), 'pokeUI programa el fundido');
  assert.ok(html.includes('},2500)'), 'el fundido llega a los 2,5 s sin toques');
  assert.ok(html.includes("document.body.classList.add('uihide')"), 'se aplica el estado oculto');
  assert.ok(html.includes('body.uihide .meta,body.uihide .side{opacity:0'), 'ficha y columna se desvanecen reproduciendo');
  assert.ok(html.includes('body.uihide .count,body.uihide .segs{opacity:.4'), 'quedan contador y progreso al 40 %');
  assert.ok(html.includes('PlayerState.PAUSED&&n===index){isPlaying=false;showUI()}'), 'al pausar, la interfaz vuelve');
});

test('presentación de entrada, motas doradas y reduced-motion completo', () => {
  assert.ok(html.includes('id="intro"'), 'entrada elegante de la vista');
  assert.ok(html.includes('intro-k">K<'), 'la K en serif dorada abre el feed');
  assert.ok(html.includes('reduce?250:800'), 'la entrada dura ~800 ms (saltable con un toque)');
  assert.ok(html.includes("intro.addEventListener('click',hideIntro)"), 'un toque salta la entrada');
  assert.ok(html.includes('className=\'mote\''), 'el doble toque suelta motas doradas mínimas');
  assert.ok(html.includes('@keyframes mote'), 'las motas suben y se desvanecen, sin confeti');
  assert.ok(html.includes('.mote.go,.count.tick{animation:none}'), 'reduced-motion apaga motas y micro-animaciones');
  assert.ok(html.includes('saturate(1.5)'), 'cristal con saturate además de blur');
  assert.ok(html.includes('inset 0 1px 0 rgba(245,240,230,.22)'), 'brillo de borde superior de 1px en los botones');
});
