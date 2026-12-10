// KELO · Kelffren animado — máquina de reacciones, pools y Modo Compañero.
// Verifica: (1) el catálogo de 25 estados del PACK ALFA (8 clips sin fondo
// + 17 expresiones fijas lite) y que sus archivos existen en
// site/assets/kelffren-alfa/ con pesos web (WebM <700 KB, lite <1 MB);
// (2) los pools: integridad, rotación sin repetir consecutivamente y las
// elecciones «primera vez» (primer acierto celebra, primera pregunta piensa,
// primera victoria campeón, primer fallo SIEMPRE triste); (3) el cerebro
// puro de Time Rush ante eventos reales y de compañero (escucha, tardanza,
// mitad de partida, saludo, resultado con datos); (4) kfGreeting y
// kfResultComment puros; (5) el bloque espejo de Word Rush en un vm con DOM
// mínimo; (6) los enganches en game.mjs y en ambos HTML; (7) la evidencia
// MEDIBLE de tamaño sin caja: alturas del personaje en CSS, ausencia de
// border-radius/box-shadow/máscara CSS (alfa real) y escala de compensación.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, statSync } from 'node:fs';
import vm from 'node:vm';
import { KF_BASE, KF_ALFA_BASE, KF_STATES, KF_LINES, KF_POOLS, kfAsset, kfUseWebm, createKelffrenBrain, createPoolPicker, kfGreeting, kfResultComment } from '../site/academy/time-rush/kelffren.mjs';

const asset = p => new URL('../site/assets/kelffren-alfa/' + p, import.meta.url);
const wr = readFileSync(new URL('../site/word-rush/index.html', import.meta.url), 'utf8');
// game.mjs y los assets alfa viven en el repo completo; en un checkout
// parcial esos dos chequeos se saltan (en el repo siempre corren).
const trGameUrl = new URL('../site/academy/time-rush/game.mjs', import.meta.url);
const trGame = existsSync(trGameUrl) ? readFileSync(trGameUrl, 'utf8') : null;
const alfaDir = existsSync(asset('manifest.json')) || existsSync(asset('videos/kelffren-idle-loop-alfa.webm'));
const trHtml = readFileSync(new URL('../site/academy/time-rush/index.html', import.meta.url), 'utf8');
const trCss = readFileSync(new URL('../site/academy/time-rush/ui-apple.css', import.meta.url), 'utf8');

test('catálogo alfa: 25 estados (8 clips + 17 expresiones lite) con archivos y pesos web', () => {
  const states = Object.keys(KF_STATES);
  assert.equal(states.length, 25, 'el catálogo completo son 25 estados');
  assert.equal(KF_BASE, '../../assets/', 'KF_BASE compartida: el PvP cuelga fighters/ de ella');
  assert.equal(KF_ALFA_BASE, '../../assets/kelffren-alfa/');
  const clips = states.filter(st => KF_STATES[st].clip);
  assert.deepEqual(clips.sort(), ['anima', 'apura', 'baile', 'campeon', 'celebra', 'idle', 'piensa', 'triste']);
  assert.equal(KF_STATES.idle.clip, 'idle-loop', 'idle usa el clip idle-loop del pack');
  for (const [state, a] of Object.entries(KF_STATES)) {
    assert.ok((KF_LINES[state] || []).length >= 3 || state === 'idle', state + ' tiene 3+ burbujas');
    const chrome = kfAsset(state, KF_ALFA_BASE, { webm: true, reduced: false });
    const safari = kfAsset(state, KF_ALFA_BASE, { webm: false, reduced: false });
    assert.doesNotMatch(chrome.src + safari.src, /\.mp4|kelffren-3d/, state + ' sin assets viejos con fondo');
    assert.doesNotMatch(safari.src, /videos\/kelffren-.*-alfa\.webp/, state + ' Safari nunca baja el máster WebP');
    if (!alfaDir) continue; // checkout parcial: se validó el patrón de rutas
    for (const rel of [chrome.src, safari.src, chrome.poster]) {
      const p = rel.replace(KF_ALFA_BASE, '');
      assert.ok(existsSync(asset(p)), state + ' existe ' + p);
      const size = statSync(asset(p)).size;
      assert.ok(size > 1000 && size < 1000000, state + ' peso web ' + p + ' (' + size + ' B)');
    }
    if (a.clip) {
      const webm = statSync(asset('videos/kelffren-' + a.clip + '-alfa.webm')).size;
      assert.ok(webm < 700000, state + ' WebM alfa ligero (' + webm + ' B)');
    }
  }
});

test('reproductor alfa: WebM solo Chrome/Android; Safari/iOS va a WebP lite; reduced-motion a póster', () => {
  const chromeUA = 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/130.0 Mobile Safari/537.36';
  const iphoneUA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Version/17.0 Mobile/15E148 Safari/604.1';
  const macSafariUA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0) AppleWebKit/605.1.15 Version/17.0 Safari/605.1.15';
  const criosUA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 CriOS/130.0 Mobile/15E148 Safari/604.1';
  assert.equal(kfUseWebm(chromeUA, 'probably'), true);
  assert.equal(kfUseWebm(iphoneUA, 'probably'), false, 'iOS no renderiza el alfa en <video>');
  assert.equal(kfUseWebm(macSafariUA, 'probably'), false);
  assert.equal(kfUseWebm(criosUA, 'probably'), false, 'Chrome en iOS es WebKit: tampoco');
  assert.equal(kfUseWebm(chromeUA, ''), false, 'sin VP9 no hay WebM');
  assert.deepEqual(kfAsset('idle', KF_ALFA_BASE, { webm: true, reduced: false }),
    { kind: 'video', src: '../../assets/kelffren-alfa/videos/kelffren-idle-loop-alfa.webm', poster: '../../assets/kelffren-alfa/videos-lite/kelffren-idle-loop-poster.webp', scale: 1.07, y: 0 });
  assert.equal(kfAsset('celebra', KF_ALFA_BASE, { webm: false, reduced: false }).src,
    '../../assets/kelffren-alfa/videos-lite/kelffren-celebra-alfa.webp');
  assert.equal(kfAsset('celebra', KF_ALFA_BASE, { webm: false, reduced: false }).scale, 1.40);
  const reduced = kfAsset('celebra', KF_ALFA_BASE, { webm: true, reduced: true });
  assert.equal(reduced.kind, 'poster');
  assert.match(reduced.src, /videos-lite\/kelffren-celebra-poster\.webp$/);
  const saludo = kfAsset('saludo', KF_ALFA_BASE, { webm: true, reduced: false });
  assert.equal(saludo.kind, 'image');
  assert.equal(saludo.src, '../../assets/kelffren-alfa/expresiones-lite/kelffren-saludo.webp');
  // Escalas de compensación del SPEC (presencia sin encoger):
  assert.equal(KF_STATES.campeon.scale, 1.28);
  assert.equal(KF_STATES.baile.scale, 1.05);
  for (const st of ['idle', 'piensa', 'anima', 'apura', 'triste']) assert.equal(KF_STATES[st].scale, 1.07, st);
});

test('pools: integridad y rotación sin repetir el mismo estado dos veces seguidas', () => {
  for (const [pool, members] of Object.entries(KF_POOLS)) {
    assert.ok(members.length >= 2, pool + ' tiene variedad');
    for (const st of members) assert.ok(KF_STATES[st], pool + ' → ' + st + ' existe en el catálogo');
  }
  const picker = createPoolPicker();
  for (const pool of Object.keys(KF_POOLS)) {
    let prev = null;
    for (let i = 0; i < 12; i++) {
      const st = picker.pick(pool);
      assert.notEqual(st, prev, pool + ' no repite consecutivamente');
      prev = st;
    }
  }
  // Elecciones «primera vez» (compatibilidad con la conducta clásica):
  const p2 = createPoolPicker();
  assert.equal(p2.pick('acierto'), 'celebra');
  assert.equal(p2.pick('pregunta'), 'piensa');
  assert.equal(p2.pick('victoria'), 'campeon');
  assert.equal(p2.pick('derrota'), 'triste');
  assert.equal(p2.pick('timeout'), 'preocupado');
  assert.equal(p2.pick('escucha'), 'escucha');
  assert.equal(p2.pick('entrada'), 'saludo');
});

test('cerebro: el primer fallo SIEMPRE es triste; la rotación de fallos empuja a seguir', () => {
  const b = createKelffrenBrain();
  assert.equal(b.event('wrong').state, 'triste'); // primera vez: le duele (clip), nunca burla
  b.event('correct'); // acierto: se resetea la racha de fallos
  assert.equal(b.event('wrong').state, 'anima'); // ya no es la primera: rota al ánimo
  assert.equal(b.event('wrong').state, 'preocupado'); // 2+ seguidos: pool fallo2
  const b2 = createKelffrenBrain();
  assert.equal(b2.event('timeout').state, 'preocupado'); // timeout de tarjeta → pool timeout
  assert.equal(b2.event('win').state, 'campeon'); // victoria → pool victoria
  assert.equal(b2.event('lose').state, 'triste'); // derrota → pool derrota
});

test('cerebro: secuencia de partida con pools (pregunta, acierto, combo, escucha, jefe, logro)', () => {
  const b = createKelffrenBrain();
  assert.equal(b.state, 'idle');
  assert.equal(b.event('enter').state, 'saludo'); // entrada → pool entrada
  assert.equal(b.event('question').state, 'piensa'); // primera pregunta piensa
  let r = b.event('correct'); // primer acierto celebra
  assert.equal(r.state, 'celebra');
  assert.ok(KF_LINES.celebra.includes(r.line), 'burbuja de celebración válida');
  assert.equal(b.event('question', { combo: 3 }).state, 'celebra'); // combo ≥3: se mantiene
  r = b.event('correct', { fast: true }); // acierto rápido → pool combo
  assert.ok(KF_POOLS.combo.includes(r.state), 'combo: ' + r.state);
  assert.equal(b.event('listen').state, 'escucha'); // ronda de escucha → pose escucha
  assert.ok(KF_POOLS.jefe.includes(b.event('boss').state), 'jefe → concentrado/fuego');
  assert.ok(KF_POOLS.logro.includes(b.event('logro').state), 'logro → corazon/orgulloso/campeon');
  assert.ok(KF_POOLS.espera.includes(b.event('slow').state), 'tardanza → compañía suave (guino/explica)');
  assert.ok(KF_POOLS.mitadBien.includes(b.event('mid', { well: true }).state), 'mitad bien → orgulloso/fuego');
  assert.ok(KF_POOLS.mitadMal.includes(b.event('mid', { well: false }).state), 'mitad mal → preocupado/anima');
});

test('cerebro: lowtime no pisa celebra ni triste; clip-ended solo relaja estados de pregunta; las líneas rotan', () => {
  const b = createKelffrenBrain();
  b.event('correct');
  assert.equal(b.event('lowtime').state, 'celebra');
  b.event('wrong'); // triste (primer fallo)
  assert.equal(b.event('lowtime').state, 'triste');
  const c = createKelffrenBrain();
  c.event('question');
  assert.equal(c.event('clip-ended').state, 'idle'); // el momento de pregunta acabó
  c.event('correct');
  assert.equal(c.event('clip-ended').state, 'celebra'); // no toca otros estados
  const d = createKelffrenBrain();
  const l1 = d.event('correct').line; // celebra, línea 1
  const l2 = d.event('question', { combo: 5 }).line; // celebra otra vez (combo), línea 2
  assert.notEqual(l1, l2, 'las burbujas rotan variantes');
});

test('compañero: saludo con memoria (kfGreeting) y comentario con datos reales (kfResultComment)', () => {
  assert.match(kfGreeting({ first: true, hour: 10 }), /Soy Kelffren/);
  assert.match(kfGreeting({ first: false, daysAway: 2, hour: 10 }), /Te estaba esperando/);
  const hoy = kfGreeting({ first: false, daysAway: 0, hour: 10, mastered: 12 });
  assert.match(hoy, /Buenos días/); assert.match(hoy, /Seguimos/); assert.match(hoy, /12 palabras/);
  assert.match(kfGreeting({ first: false, daysAway: 0, hour: 21 }), /Buenas noches/);
  // El ejemplo del fundador, con los datos de una partida simulada:
  assert.equal(
    kfResultComment({ ok: 6, bad: 2, best: 5, earlyBad: 2, lateRun: 5 }),
    'Fallaste 2 veces al principio pero cerraste con racha de 5. Así se hace.');
  assert.match(kfResultComment({ ok: 7, bad: 3, best: 6, earlyBad: 0, lateRun: 2 }), /mejor racha: 6/);
  assert.match(kfResultComment({ ok: 3, bad: 4, best: 2, earlyBad: 0, lateRun: 1 }), /Aciertos: 3 de 7/);
  assert.match(kfResultComment({ ok: 2, bad: 5, best: 1, earlyBad: 3, lateRun: 0, early: true }), /La próxima es tuya/);
});

function wrKelffrenBlock() {
  const start = wr.indexOf('// ---- Kelffren ANIMADO');
  const end = wr.indexOf('// ---- Utilidades ----');
  assert.ok(start > 0 && end > start, 'bloque Kelffren localizable');
  return wr.slice(start, end);
}

test('Word Rush (vm): pools y compañero en el bloque espejo', () => {
  const block = wrKelffrenBlock();
  const danielEl = { dataset: {}, innerHTML: '', querySelector: () => null };
  const bubbleText = { nodeType: 3, textContent: 'línea original' };
  const bubble = { firstChild: bubbleText };
  const sandbox = {
    window: {}, setTimeout, clearTimeout, setInterval: () => 0,
    Image: class { set src(v) {} },
    navigator: { userAgent: 'Mozilla/5.0 (Linux; Android 14) Chrome/130.0 Mobile Safari/537.36' },
    matchMedia: () => ({ matches: false }),
    document: {
      getElementById: id => (id === 'daniel' ? danielEl : null),
      querySelector: sel => (sel === '.stage .bubble' ? bubble : null),
      addEventListener: () => {},
      createElement: tag => (tag === 'video' ? { canPlayType: () => 'probably' } : { rel: '', as: '', href: '' }),
      head: { appendChild: () => {} },
    },
  };
  vm.createContext(sandbox);
  vm.runInContext(block + '\n;this.__kf = { kfSet, react, reactPool, reactFail, reactCorrect, daniel, kfPick, kfGreeting, kfResultComment, KF_STATES, KF_POOLS, get state(){ return kfState; } };', sandbox);
  const kf = sandbox.__kf;
  assert.equal(Object.keys(kf.KF_STATES).length, 25, 'Word Rush espejo: 25 estados');
  assert.deepEqual(Object.keys(kf.KF_STATES).sort(), Object.keys(KF_STATES).sort(), 'ambos juegos comparten catálogo');
  // reposo → idle (WebM alfa idle-loop en Chrome/Android)
  kf.kfSet('idle');
  assert.match(danielEl.innerHTML, /<video[^>]*\.\.\/assets\/kelffren-alfa\/videos\/kelffren-idle-loop-alfa\.webm/);
  assert.match(danielEl.innerHTML, /--kf-s:1\.07/);
  // pregunta nueva → piensa (clip) con su póster lite
  kf.kfSet('piensa');
  assert.match(danielEl.innerHTML, /kelffren-piensa-alfa\.webm/);
  assert.match(danielEl.innerHTML, /poster="..\/assets\/kelffren-alfa\/videos-lite\/kelffren-piensa-poster\.webp"/);
  // acierto → celebra (clip, escala 1.40) y la burbuja dice una línea de celebración
  kf.react('celebra');
  assert.match(danielEl.innerHTML, /kelffren-celebra-alfa\.webm/);
  assert.match(danielEl.innerHTML, /--kf-s:1\.4/);
  assert.ok(KF_LINES.celebra.includes(bubbleText.textContent), 'burbuja: ' + bubbleText.textContent);
  // PRIMER fallo → triste (clip nuevo), como mandó el fundador
  kf.reactFail(false);
  assert.equal(kf.state, 'triste');
  assert.match(danielEl.innerHTML, /kelffren-triste-alfa\.webm/);
  // anima también es clip alfa
  kf.react('anima');
  assert.match(danielEl.innerHTML, /kelffren-anima-alfa\.webm/);
  // estados de expresión fija: saludo entra como imagen lite con balanceo
  assert.match(kf.daniel('saludo'), /expresiones-lite\/kelffren-saludo\.webp/);
  assert.match(kf.daniel('saludo'), /kf-still/);
  assert.doesNotMatch(kf.daniel('saludo'), /\.mp4|\.webm/);
  // victoria por pool → campeón (clip, escala 1.28)
  assert.match(kf.daniel(kf.kfPick('victoria')), /kelffren-campeon-alfa\.webm/);
  assert.doesNotMatch(danielEl.innerHTML + kf.daniel('idle'), /\.mp4|kelffren-3d/);
  // Safari/iOS: el mismo bloque sirve WebP animado lite como <img>, sin WebM
  const runAs = (ua, reduced) => {
    const el = { dataset: {}, innerHTML: '', querySelector: () => null };
    const sb = {
      window: {}, setTimeout, clearTimeout, setInterval: () => 0,
      Image: class { set src(v) {} },
      navigator: { userAgent: ua },
      matchMedia: () => ({ matches: reduced }),
      document: {
        getElementById: () => el, querySelector: () => null,
        addEventListener: () => {},
        createElement: tag => (tag === 'video' ? { canPlayType: () => 'probably' } : {}),
        head: { appendChild: () => {} },
      },
    };
    vm.createContext(sb);
    vm.runInContext(block + '\n;this.__kf = { kfSet, daniel };', sb);
    return { el, api: sb.__kf };
  };
  const iphone = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Version/17.0 Mobile/15E148 Safari/604.1';
  const saf = runAs(iphone, false);
  saf.api.kfSet('idle');
  assert.match(saf.el.innerHTML, /<img[^>]*videos-lite\/kelffren-idle-loop-alfa\.webp/);
  assert.match(saf.el.innerHTML, /data-kf-poster="[^"]*kelffren-idle-loop-poster\.webp"/);
  assert.doesNotMatch(saf.el.innerHTML, /\.webm|<video/);
  const red = runAs(iphone, true); // reduced-motion: póster lite fijo
  red.api.kfSet('celebra');
  assert.match(red.el.innerHTML, /<img[^>]*videos-lite\/kelffren-celebra-poster\.webp/);
  assert.doesNotMatch(red.el.innerHTML, /-alfa\.webp|<video/);
  // compañero puro, espejo del módulo
  assert.match(kf.kfGreeting({ first: false, daysAway: 3, hour: 9 }), /Te estaba esperando/);
  assert.match(kf.kfResultComment({ ok: 6, bad: 2, best: 5, earlyBad: 2, lateRun: 5 }), /racha de 5/);
});

test('Word Rush: enganches con eventos reales, compañero y lo anterior intacto', () => {
  assert.match(wr, /daniel\(kfPick\('entrada'\)\)/); // portada: saludo con memoria por pool
  assert.match(wr, /S\.visit=Date\.now\(\)/); // clave de última visita (saludo con memoria)
  assert.match(wr, /kfGreeting\(\{first:/); // saludo construido con contexto real
  assert.match(wr, /roundShell\(kfPick\('escucha'\)/); // ronda de escucha → pool escucha
  assert.match(wr, /roundShell\(kfPick\('jefe'\)/); // jefe → pool jefe (concentrado/fuego)
  assert.match(wr, /reactPool\('logro'\)/); // cofre del resultado → pool logro
  assert.match(wr, /kfResultComment\(\{ok:ses/); // comentario del resultado con datos de la sesión
  assert.match(wr, /daniel\(kfPick\('mapa'\)\)/); // presente en el Mapa
  assert.match(wr, /daniel\(mine\.length\?kfPick\('logro'\)/); // presente en la Colección
  assert.ok((wr.match(/reactPool\(/g) || []).length >= 5, 'las rondas reaccionan por pools');
  assert.ok((wr.match(/reactFail\(/g) || []).length >= 2, 'fallos y jefe usan reactFail');
  assert.match(wr, /combo>=3\?'celebra':mood/); // combo ≥3 se mantiene celebrando
  assert.match(wr, /timeLeft\/total<=0\.25/); // últimos ~25% de la tarjeta
  assert.match(wr, /timeLeft\/total<=0\.40/); // >60% pensando: compañía suave (espera)
  assert.match(wr, /kfSet\('apura'\)/); // → apura hasta responder
  assert.match(wr, /paceFactor<=0\.9\)kfSet\('apura'\)/); // chip «Con presión» → apura
  assert.match(wr, /autoplay muted loop playsinline/); // video vivo, mudo, en bucle
  assert.match(wr, /\.\.\/assets\/kelffren-alfa\//); // pack alfa sin fondo
  assert.doesNotMatch(wr, /kelffren-\w+\.mp4|kelffren-3d\.webp/); // sin clips/póster viejos con fondo
  assert.doesNotMatch(wr, /\.kelffren\{[^}]*mask/); // fuera la máscara CSS del personaje
  assert.doesNotMatch(wr, /KELFFREN_IMG/); // la era de la foto quedó atrás
  assert.doesNotMatch(wr, /\.kelffren\.jump/); // sin saltitos CSS de la foto
  // Lo que no se toca: presión adaptativa, pausa por audio y voces de la v6.2
  assert.match(wr, /paceAt/);
  assert.match(wr, /timerHeld/);
  assert.match(wr, /pickVoice/);
  assert.match(wr, /kelo-word-rush/); // misma clave de progreso
});

test('tamaño sin caja (evidencia medible en CSS): Word Rush héroe 336px y rondas ~152-168px, sin border ni sombra de caja', () => {
  const hero = wr.match(/\.stage\.hero \.kelffren\{([^}]*)\}/)[1];
  assert.match(hero, /height:336px/); // antes: 76×101px en una cajita
  assert.match(hero, /width:252px/);
  const base = wr.match(/\.kelffren\{([^}]*)\}/)[1];
  assert.match(base, /height:168px/); // rondas de presentación/jefe
  assert.doesNotMatch(base, /mask/); // alfa real: sin máscara CSS
  assert.match(base, /overflow:visible/); // la escala no recorta gorro/zapatos
  assert.match(wr, /\.kelffren \.kf-media\{[^}]*object-fit:contain/);
  assert.match(wr, /\.kelffren \.kf-media\{[^}]*scale\(var\(--kf-s/); // compensación por estado
  assert.match(wr, /\.kelffren \.kf-still\{height:94%\}/); // expresiones con aire
  assert.doesNotMatch(base, /box-shadow/); // sin sombra de caja
  assert.doesNotMatch(base, /border-radius/); // sin radio de tarjeta
  assert.doesNotMatch(base, /background:/); // sin fondo de foto enmarcada
  const mini = wr.match(/\.stage\.mini \.kelffren\{([^}]*)\}/)[1];
  assert.match(mini, /height:152px/); // rondas: ~150-170px, antes 52px
  const heroStage = wr.match(/\.stage\.hero\{([^}]*)\}/)[1];
  assert.match(heroStage, /height:332px/); // bloque de escenario 300-340px
});

test('Time Rush: enganches con eventos reales en game.mjs y montajes en el HTML', (t) => {
  if (!trGame) { t.skip('game.mjs no está en este checkout parcial'); return; }
  assert.match(trGame, /from '.\/kelffren\.mjs'/);
  assert.match(trGame, /mountKelffren\(\$\('trHero'\)/);
  assert.match(trGame, /mountKelffren\(\$\('trBuddy'\)/);
  assert.match(trGame, /mountKelffren\(\$\('trEndBuddy'\)/);
  assert.match(trGame, /kelffrenEvent\('question', \{ combo: g\.streak \}\)/);
  assert.match(trGame, /kelffrenEvent\('listen'\)/); // escucha → pose escucha
  assert.match(trGame, /kelffrenEvent\('lowtime'\)/);
  assert.match(trGame, /DURATION \* 0\.25/);
  assert.match(trGame, /kelffrenEvent\('mid'/); // mitad de partida, una vez
  assert.match(trGame, /kelffrenEvent\('slow'\)/); // tardanza → compañía suave
  assert.match(trGame, /kelffrenEvent\('boss'\)/); // aparece el jefe → pool jefe
  assert.match(trGame, /kelffrenEvent\('logro'\)/); // palabra dominada → pool logro
  assert.match(trGame, /won \? 'win' : 'lose'/);
  assert.match(trGame, /kelffrenEvent\('correct', \{ combo: g \? g\.streak : 0, fast:/); // acierto con contexto real
  assert.match(trGame, /kelffrenEvent\('wrong'\)/);
  assert.match(trGame, /kelffrenPreload\(\)/);
  assert.match(trGame, /kelffrenSay\(kfGreeting\(/); // saludo con memoria en portada
  assert.match(trGame, /kfResultComment\(\{ ok: s\.hits/); // comentario del resultado con datos reales
  assert.match(trGame, /lastVisit/); // memoria de visitas para el saludo
  assert.match(trHtml, /id="trHero"/);
  assert.match(trHtml, /id="trBuddy"/);
  assert.match(trHtml, /id="trEndBuddy"/);
  assert.match(trHtml, /id="trHeroLine"/); // burbuja del compañero en portada
  assert.match(trHtml, /id="trEndLine"/); // comentario del compañero en el resultado
  assert.doesNotMatch(trHtml, /<img class="tr-buddy"/); // el compañero ya no es una foto
  assert.doesNotMatch(trHtml, /<img class="tr-hero"/);
  assert.match(trHtml, /ui-apple\.css\?v=alfa1/); // cache-bust del CSS del personaje
});

test('tamaño sin caja (evidencia medible en CSS): Time Rush héroe 200px, compañero 128px, sin caja', () => {
  const hero = trCss.match(/\.tr-hero\{([^}]*)\}/)[1];
  assert.match(hero, /width:150px/); assert.match(hero, /height:200px/); // antes: 92×118 enmarcado
  assert.doesNotMatch(hero, /box-shadow|border-radius|background:/);
  const buddy = trCss.match(/\.tr-buddy\{([^}]*)\}/)[1];
  assert.match(buddy, /width:96px/); assert.match(buddy, /height:128px/); // antes: 44×58
  assert.doesNotMatch(buddy, /box-shadow|border-radius|background:/);
  const end = trCss.match(/\.tr-endbuddy\{([^}]*)\}/)[1];
  assert.match(end, /height:176px/);
  assert.doesNotMatch(end, /box-shadow|border-radius|background:/);
  assert.doesNotMatch(trCss, /\.kf-free\{[^}]*mask/); // alfa real: sin máscara, vale en claro y en Dark
  assert.match(trCss, /\.kf-free\{overflow:visible\}/); // la escala no recorta gorro/zapatos
  assert.match(trCss, /\.kf-media\{[^}]*object-fit:contain/);
  assert.match(trCss, /\.kf-media\{[^}]*scale\(var\(--kf-s/); // compensación por estado
  assert.match(trCss, /\.kf-still\{height:94%/); // expresiones con aire
});

test('regresión PvP: FIGHTER_BASE sigue en site/assets/fighters/ (no en el pack alfa)', async () => {
  const { FIGHTER_BASE, fighterSrc } = await import('../site/academy/time-rush/pvp-kelffren.mjs');
  assert.equal(FIGHTER_BASE, '../../assets/fighters/');
  assert.equal(fighterSrc('me', 'idle'), '../../assets/fighters/kel-idle.webp');
  assert.equal(fighterSrc('rival', 'win'), '../../assets/fighters/riv-win.webp');
});
