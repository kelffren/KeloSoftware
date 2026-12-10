// KELO · Kelffren animado — máquina de reacciones del personaje 3D.
// Verifica: (1) el mapa estado→asset y que los archivos web existen en
// site/assets/ con peso de clip <1 MB; (2) el cerebro puro de Time Rush
// (kelffren.mjs) ante la secuencia pregunta→acierto→combo→fallo→tiempo
// bajo→resultado; (3) el bloque espejo de Word Rush ejecutado en un vm con
// DOM mínimo: el medio activo (#daniel) es el clip correcto en cada paso;
// (4) los puntos de enganche con eventos reales en game.mjs y en el HTML
// de Word Rush (incl. que la presión adaptativa y las voces v6.2 siguen).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, statSync } from 'node:fs';
import vm from 'node:vm';
import { KF_STATES, KF_LINES, kfAsset, createKelffrenBrain } from '../site/academy/time-rush/kelffren.mjs';

const asset = p => new URL('../site/assets/' + p, import.meta.url);
const wr = readFileSync(new URL('../site/word-rush/index.html', import.meta.url), 'utf8');
const trGame = readFileSync(new URL('../site/academy/time-rush/game.mjs', import.meta.url), 'utf8');
const trHtml = readFileSync(new URL('../site/academy/time-rush/index.html', import.meta.url), 'utf8');

test('assets: cada estado tiene su archivo en site/assets y los clips pesan <1 MB', () => {
  for (const [state, a] of Object.entries(KF_STATES)) {
    assert.ok(existsSync(asset(a.poster)), state + ' póster ' + a.poster);
    if (a.video) {
      assert.ok(existsSync(asset(a.video)), state + ' clip ' + a.video);
      const size = statSync(asset(a.video)).size;
      assert.ok(size > 10000 && size < 1000000, state + ' clip con peso web (' + size + ' B)');
    }
  }
  // El clip de anima NO existe todavía: su estado debe declararse sin video
  // (póster vivo) y enchufarse poniendo el nombre en el mapa, nada más.
  assert.equal(KF_STATES.anima.video, null);
  assert.equal(KF_STATES.anima.poster, 'kelffren-anima.webp');
  assert.deepEqual(kfAsset('anima'), { kind: 'image', src: '../../assets/kelffren-anima.webp', poster: '../../assets/kelffren-anima.webp' });
  assert.equal(kfAsset('celebra').kind, 'video');
  assert.equal(kfAsset('celebra').src, '../../assets/kelffren-celebra.mp4');
  assert.equal(kfAsset('idle').poster, '../../assets/kelffren-3d.webp');
});

test('cerebro Time Rush: secuencia pregunta→acierto→combo→fallo→tiempo bajo→resultado', () => {
  const b = createKelffrenBrain();
  assert.equal(b.state, 'idle');
  assert.equal(b.event('question').state, 'piensa');            // pregunta nueva
  let r = b.event('correct');                                    // acierto
  assert.equal(r.state, 'celebra');
  assert.ok(KF_LINES.celebra.includes(r.line), 'burbuja de celebración válida');
  assert.equal(b.event('question', { combo: 3 }).state, 'celebra'); // combo ≥3: se mantiene
  assert.equal(b.event('question', { combo: 7 }).state, 'celebra');
  r = b.event('wrong');                                          // fallo
  assert.equal(r.state, 'anima');
  assert.ok(KF_LINES.anima.includes(r.line), 'burbuja de ánimo válida, nunca burla');
  assert.equal(b.event('question').state, 'piensa');             // siguiente pregunta
  assert.equal(b.event('lowtime').state, 'apura');               // últimos ~25% del reloj
  assert.equal(b.event('correct').state, 'celebra');             // responde a tiempo
  assert.equal(b.event('win').state, 'celebra');                 // resultado: victoria
  const b2 = createKelffrenBrain();
  b2.event('question');
  assert.equal(b2.event('timeout').state, 'anima');              // reloj agotado = ánimo
  assert.equal(b2.event('lose').state, 'anima');                 // resultado sin victoria
});

test('cerebro: lowtime no pisa celebra ni anima; clip-ended solo relaja piensa; las líneas rotan', () => {
  const b = createKelffrenBrain();
  b.event('correct');
  assert.equal(b.event('lowtime').state, 'celebra');
  b.event('wrong');
  assert.equal(b.event('lowtime').state, 'anima');
  const c = createKelffrenBrain();
  c.event('question');
  assert.equal(c.event('clip-ended').state, 'idle');             // el clip de piensa acabó
  c.event('correct');
  assert.equal(c.event('clip-ended').state, 'celebra');          // no toca otros estados
  const d = createKelffrenBrain();
  const l1 = d.event('correct').line;
  d.event('question'); const l2 = d.event('correct').line;
  assert.notEqual(l1, l2, 'las burbujas rotan variantes');
});

test('Word Rush (vm): el medio activo es el clip correcto en cada paso de la secuencia', () => {
  const start = wr.indexOf('// ---- Kelffren ANIMADO');
  const end = wr.indexOf('// ---- Utilidades ----');
  assert.ok(start > 0 && end > start, 'bloque Kelffren localizable');
  const block = wr.slice(start, end);
  // DOM mínimo: #daniel es un contenedor cuyo innerHTML/dataset registramos;
  // la burbuja es un nodo con primer hijo de texto.
  const danielEl = { dataset: {}, innerHTML: '', querySelector: () => null };
  const bubbleText = { nodeType: 3, textContent: 'línea original' };
  const bubble = { firstChild: bubbleText };
  const sandbox = {
    window: {}, setTimeout, clearTimeout,
    document: {
      getElementById: id => (id === 'daniel' ? danielEl : null),
      querySelector: sel => (sel === '.stage .bubble' ? bubble : null),
      addEventListener: () => {}, createElement: () => ({ rel: '', as: '', href: '' }),
      head: { appendChild: () => {} },
    },
  };
  vm.createContext(sandbox);
  vm.runInContext(block + '\n;this.__kf = { kfSet, react, daniel, get state(){ return kfState; } };', sandbox);
  const kf = sandbox.__kf;
  // reposo → idle (clip)
  kf.kfSet('idle');
  assert.equal(kf.state, 'idle');
  assert.match(danielEl.innerHTML, /kelffren-idle\.mp4/);
  // pregunta nueva → piensa (clip)
  kf.kfSet('piensa');
  assert.match(danielEl.innerHTML, /kelffren-piensa\.mp4/);
  assert.match(danielEl.innerHTML, /poster="..\/assets\/kelffren-piensa\.webp"/);
  // acierto → celebra (clip) y la burbuja dice una línea de celebración
  kf.react('celebra');
  assert.match(danielEl.innerHTML, /kelffren-celebra\.mp4/);
  assert.ok(KF_LINES.celebra.includes(bubbleText.textContent), 'burbuja: ' + bubbleText.textContent);
  // fallo → anima: póster webp, SIN mp4 (el clip aún no existe)
  kf.react('anima');
  assert.equal(kf.state, 'anima');
  assert.match(danielEl.innerHTML, /kelffren-anima\.webp/);
  assert.doesNotMatch(danielEl.innerHTML, /\.mp4/);
  assert.ok(KF_LINES.anima.includes(bubbleText.textContent));
  // poco tiempo → apura (clip)
  kf.kfSet('apura');
  assert.match(danielEl.innerHTML, /kelffren-apura\.mp4/);
  // daniel() pinta el estado pedido al renderizar (portada = idle)
  assert.match(kf.daniel('idle'), /kelffren-idle\.mp4/);
  assert.match(kf.daniel('piensa'), /kelffren-piensa\.mp4/);
});

test('Word Rush: enganches con eventos reales y lo anterior intacto', () => {
  assert.match(wr, /daniel\('idle'\)/);                       // portada en reposo
  assert.match(wr, /stage\('piensa','¡Palabra nueva!/);       // presentación = piensa/escucha
  assert.match(wr, /stage\('apura','¡JEFE FINAL!/);           // antesala del jefe = apura
  assert.match(wr, /daniel\(early\?'anima':'celebra'\)/);     // resultado: victoria/anima
  assert.ok((wr.match(/react\('celebra'\)/g) || []).length >= 3, 'aciertos y cofre celebran');
  assert.ok((wr.match(/react\('anima'\)/g) || []).length >= 2, 'fallos animan');
  assert.match(wr, /combo>=3\?'celebra':mood/);               // combo ≥3 se mantiene celebrando
  assert.match(wr, /timeLeft\/total<=0\.25/);                 // últimos ~25% de la tarjeta
  assert.match(wr, /kfSet\('apura'\)/);                       // → apura hasta responder
  assert.match(wr, /paceFactor<=0\.9\)kfSet\('apura'\)/);     // chip «Con presión» → apura
  assert.match(wr, /autoplay muted loop playsinline/);        // video vivo, mudo, en bucle
  assert.doesNotMatch(wr, /KELFFREN_IMG/);                    // la era de la foto quedó atrás
  assert.doesNotMatch(wr, /\.kelffren\.jump/);                // sin saltitos CSS de la foto
  // Lo que no se toca: presión adaptativa, pausa por audio y voces de la v6.2
  assert.match(wr, /paceAt/);
  assert.match(wr, /timerHeld/);
  assert.match(wr, /pickVoice/);
  assert.match(wr, /kelo-word-rush/);                         // misma clave de progreso
});

test('Time Rush: enganches con eventos reales en game.mjs y montajes en el HTML', () => {
  assert.match(trGame, /from '.\/kelffren\.mjs'/);
  assert.match(trGame, /mountKelffren\(\$\('trHero'\)\)/);
  assert.match(trGame, /mountKelffren\(\$\('trBuddy'\)/);
  assert.match(trGame, /mountKelffren\(\$\('trEndBuddy'\)\)/);
  assert.match(trGame, /kelffrenEvent\('question', \{ combo: g\.streak \}\)/);
  assert.match(trGame, /kelffrenEvent\('lowtime'\)/);
  assert.match(trGame, /DURATION \* 0\.25/);
  assert.match(trGame, /'win' : 'lose'/);
  assert.match(trGame, /cls === 'cheer' \? 'correct' : 'wrong'/);
  assert.match(trGame, /kelffrenPreload\(\)/);
  assert.match(trHtml, /id="trHero"/);
  assert.match(trHtml, /id="trBuddy"/);
  assert.match(trHtml, /id="trEndBuddy"/);
  assert.doesNotMatch(trHtml, /<img class="tr-buddy"/);       // el compañero ya no es una foto
  assert.doesNotMatch(trHtml, /<img class="tr-hero"/);
});
