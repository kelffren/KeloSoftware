// KELO · Kelffren animado — máquina de reacciones, pools y Modo Compañero.
// Verifica: (1) el catálogo de 25 estados y que sus archivos web existen en
// site/assets/ con peso de clip <1 MB (anima/triste/campeon/baile YA tienen
// clip: el de anima se generó tras dos fallos del servidor en el PR #195);
// (2) los pools: integridad, rotación sin repetir consecutivamente y las
// elecciones «primera vez» (primer acierto celebra, primera pregunta piensa,
// primera victoria campeón, primer fallo SIEMPRE triste); (3) el cerebro
// puro de Time Rush ante eventos reales y de compañero (escucha, tardanza,
// mitad de partida, saludo, resultado con datos); (4) kfGreeting y
// kfResultComment puros; (5) el bloque espejo de Word Rush en un vm con DOM
// mínimo; (6) los enganches en game.mjs y en ambos HTML; (7) la evidencia
// MEDIBLE de tamaño sin caja: alturas del personaje en CSS y ausencia de
// border-radius/box-shadow de tarjeta en sus contenedores (máscara CSS sí).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, statSync } from 'node:fs';
import vm from 'node:vm';
import { KF_STATES, KF_LINES, KF_POOLS, kfAsset, createKelffrenBrain, createPoolPicker, kfGreeting, kfResultComment } from '../site/academy/time-rush/kelffren.mjs';

const asset = p => new URL('../site/assets/' + p, import.meta.url);
const wr = readFileSync(new URL('../site/word-rush/index.html', import.meta.url), 'utf8');
const trGame = readFileSync(new URL('../site/academy/time-rush/game.mjs', import.meta.url), 'utf8');
const trHtml = readFileSync(new URL('../site/academy/time-rush/index.html', import.meta.url), 'utf8');
const trCss = readFileSync(new URL('../site/academy/time-rush/ui-apple.css', import.meta.url), 'utf8');

test('catálogo: 25 estados, cada uno con su archivo en site/assets y clips <1 MB', () => {
  const states = Object.keys(KF_STATES);
  assert.equal(states.length, 25, 'el catálogo completo son 25 estados');
  for (const [state, a] of Object.entries(KF_STATES)) {
    assert.ok(existsSync(asset(a.poster)), state + ' póster ' + a.poster);
    assert.ok((KF_LINES[state] || []).length >= 3 || state === 'idle', state + ' tiene 3+ burbujas');
    if (a.video) {
      assert.ok(existsSync(asset(a.video)), state + ' clip ' + a.video);
      const size = statSync(asset(a.video)).size;
      assert.ok(size > 10000 && size < 1000000, state + ' clip con peso web (' + size + ' B)');
    }
  }
  // Los clips que faltaban o son nuevos en este PR:
  for (const st of ['anima', 'triste', 'campeon', 'baile'])
    assert.equal(KF_STATES[st].video, 'kelffren-' + st + '.mp4', st + ' ya es clip');
  assert.deepEqual(kfAsset('anima'), { kind: 'video', src: '../../assets/kelffren-anima.mp4', poster: '../../assets/kelffren-anima.webp' });
  assert.equal(kfAsset('celebra').kind, 'video');
  assert.equal(kfAsset('celebra').src, '../../assets/kelffren-celebra.mp4');
  assert.equal(kfAsset('idle').poster, '../../assets/kelffren-3d.webp');
  assert.equal(kfAsset('saludo').kind, 'image'); // los estados nuevos sin clip son póster vivo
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
    document: {
      getElementById: id => (id === 'daniel' ? danielEl : null),
      querySelector: sel => (sel === '.stage .bubble' ? bubble : null),
      addEventListener: () => {}, createElement: () => ({ rel: '', as: '', href: '' }),
      head: { appendChild: () => {} },
    },
  };
  vm.createContext(sandbox);
  vm.runInContext(block + '\n;this.__kf = { kfSet, react, reactPool, reactFail, reactCorrect, daniel, kfPick, kfGreeting, kfResultComment, KF_STATES, KF_POOLS, get state(){ return kfState; } };', sandbox);
  const kf = sandbox.__kf;
  assert.equal(Object.keys(kf.KF_STATES).length, 25, 'Word Rush espejo: 25 estados');
  assert.deepEqual(Object.keys(kf.KF_STATES).sort(), Object.keys(KF_STATES).sort(), 'ambos juegos comparten catálogo');
  // reposo → idle (clip)
  kf.kfSet('idle');
  assert.match(danielEl.innerHTML, /kelffren-idle\.mp4/);
  // pregunta nueva → piensa (clip) con su póster
  kf.kfSet('piensa');
  assert.match(danielEl.innerHTML, /kelffren-piensa\.mp4/);
  assert.match(danielEl.innerHTML, /poster="..\/assets\/kelffren-piensa\.webp"/);
  // acierto → celebra (clip) y la burbuja dice una línea de celebración
  kf.react('celebra');
  assert.match(danielEl.innerHTML, /kelffren-celebra\.mp4/);
  assert.ok(KF_LINES.celebra.includes(bubbleText.textContent), 'burbuja: ' + bubbleText.textContent);
  // PRIMER fallo → triste (clip nuevo), como mandó el fundador
  kf.reactFail(false);
  assert.equal(kf.state, 'triste');
  assert.match(danielEl.innerHTML, /kelffren-triste\.mp4/);
  // anima ya es clip también (dejó de ser póster vivo)
  kf.react('anima');
  assert.match(danielEl.innerHTML, /kelffren-anima\.mp4/);
  // estados de póster vivo: saludo entra como imagen con la misma máscara/tamaño
  assert.match(kf.daniel('saludo'), /kelffren-saludo\.webp/);
  assert.doesNotMatch(kf.daniel('saludo'), /\.mp4/);
  // victoria por pool → campeón (clip)
  assert.match(kf.daniel(kf.kfPick('victoria')), /kelffren-campeon\.mp4/);
  // compañero puro, espejo del módulo
  assert.match(kf.kfGreeting({ first: false, daysAway: 3, hour: 9 }), /Te estaba esperando/);
  assert.match(kf.kfResultComment({ ok: 6, bad: 2, best: 5, earlyBad: 2, lateRun: 5 }), /racha de 5/);
});

test('Word Rush: enganches con eventos reales, compañero y lo anterior intacto', () => {
  assert.match(wr, /daniel\(kfPick\('entrada'\)\)/); // portada: saludo con memoria por pool
  assert.match(wr, /S\.visit=Date\.now\(\)/); // clave de última visita (saludo con memoria)
  assert.match(wr, /kfGreeting\(\{first:/); // saludo construido con contexto real
  assert.match(wr, /stage\('piensa','¡Palabra nueva!/); // presentación = piensa/escucha
  assert.match(wr, /stage\('apura','¡JEFE FINAL!/); // antesala del jefe = apura
  assert.match(wr, /daniel\(early\?kfPick\('derrota'\):kfPick\('victoria'\)\)/); // resultado por pools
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
  assert.match(base, /mask-image/); // bordes fundidos con máscara CSS
  assert.doesNotMatch(base, /box-shadow/); // sin sombra de caja
  assert.doesNotMatch(base, /border-radius/); // sin radio de tarjeta
  assert.doesNotMatch(base, /background:/); // sin fondo de foto enmarcada
  const mini = wr.match(/\.stage\.mini \.kelffren\{([^}]*)\}/)[1];
  assert.match(mini, /height:152px/); // rondas: ~150-170px, antes 52px
  const heroStage = wr.match(/\.stage\.hero\{([^}]*)\}/)[1];
  assert.match(heroStage, /height:332px/); // bloque de escenario 300-340px
});

test('Time Rush: enganches con eventos reales en game.mjs y montajes en el HTML', () => {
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
  assert.match(trCss, /\.kf-free\{[^}]*mask-image/); // la fusión es máscara de ALFA: vale en claro y en Dark
});
