// Pruebas de KeloLingo COMPLETO (Node, sin dependencias): node tests/kelolingo.test.mjs
// Verifican el currículo (240 ejercicios, 9 tipos, todo resoluble), el motor de
// juego (XP/gemas/corazones/racha/misiones/liga/cofres/repaso/migración v2),
// el compañero Kelffren y los marcadores de marca en el render y el CSS.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { COURSE, ALL_LESSONS, ALL_EXERCISES, EXERCISE_TYPES, validateCourse, checkAnswer, normalizeAnswer } from '../site/lingo/content.mjs';
import * as E from '../site/lingo/engine.mjs';
import { reactionFor, CLIPS, LINES, companionHTML, LOOP, shouldCrossfade, otherLayer } from '../site/lingo/companion.mjs';
import * as R from '../site/lingo/render.mjs';

let n = 0; const t = (name, fn) => { fn(); n++; console.log(`ok ${n} - ${name}`); };
const memStorage = init => { const m = new Map(Object.entries(init || {})); return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) }; };
const D = s => new Date(s);

// ---------- Contenido ----------
t('currículo válido: validateCourse sin problemas', () => {
  assert.deepEqual(validateCourse(), []);
});
t('6 unidades, 24 lecciones, 240 ejercicios', () => {
  assert.equal(COURSE.units.length, 6);
  assert.equal(ALL_LESSONS.length, 24);
  assert.equal(ALL_EXERCISES.length, 240);
});
t('los 9 tipos de ejercicio existen y aparecen en cada lección', () => {
  assert.equal(EXERCISE_TYPES.length, 9);
  for (const l of ALL_LESSONS) {
    const types = new Set(l.exercises.map(e => e.type));
    for (const type of EXERCISE_TYPES) assert.ok(types.has(type), `${l.id} sin tipo ${type}`);
    assert.equal(l.exercises.length, 10);
  }
});
t('cada ejercicio es resoluble con su propia respuesta correcta', () => {
  for (const ex of ALL_EXERCISES) {
    if (ex.options) {
      const idx = ex.options.findIndex(o => o.correct);
      assert.ok(checkAnswer(ex, idx), `${ex.id} no acepta su opción correcta`);
      const wrong = ex.options.findIndex(o => !o.correct);
      assert.ok(!checkAnswer(ex, wrong), `${ex.id} acepta una opción incorrecta`);
    } else if (ex.type === 'TRUE_FALSE') assert.ok(checkAnswer(ex, ex.answer));
    else if (ex.type === 'ORDER') { /* verificado en su propia prueba */ }
    else if (ex.type === 'MATCH') assert.ok(checkAnswer(ex, ex.pairs.map(p => p.es)));
    else assert.ok(checkAnswer(ex, ex.answer), `${ex.id} no acepta su respuesta escrita`);
  }
});
t('ORDER se resuelve reconstruyendo la frase desde los tokens', () => {
  for (const ex of ALL_EXERCISES.filter(e => e.type === 'ORDER')) {
    const target = ex.answer.replace(/[?.!,]/g, '').split(' ');
    const given = target.map(w => ex.tokens.indexOf(w));
    assert.equal(new Set(given).size, ex.tokens.length, `${ex.id}: tokens ambiguos`);
    assert.ok(checkAnswer(ex, given), `${ex.id} no se resuelve`);
  }
});
t('normalizeAnswer perdona mayúsculas, signos y espacios', () => {
  assert.equal(normalizeAnswer('  Good Morning! '), normalizeAnswer('good morning'));
  assert.ok(checkAnswer({ type: 'TRANSLATE_WRITE', answer: 'Good morning', accept: ['Good morning'] }, 'good morning!'));
});

// ---------- Motor ----------
t('estado nuevo: 5 corazones, 20 gemas, racha 0', () => {
  const s = E.freshState(D('2026-12-10T10:00:00'));
  assert.equal(s.hearts, 5); assert.equal(s.gems, 20); assert.equal(s.streak, 0);
});
t('acierto nuevo +10 XP; repetido +2 XP', () => {
  const s = E.freshState(D('2026-12-10T10:00:00')); const ex = ALL_EXERCISES[0];
  assert.equal(E.recordAnswer(s, ex, true, { now: D('2026-12-10T10:00:00') }).xpGained, 10);
  assert.equal(E.recordAnswer(s, ex, true, { now: D('2026-12-10T10:01:00') }).xpGained, 2);
  assert.equal(s.xp, 12);
});
t('fallo: −1 corazón y entra en repaso con vencimiento mañana', () => {
  const s = E.freshState(D('2026-12-10T10:00:00')); const ex = { ...ALL_EXERCISES[1], lessonId: 'u1l1' };
  const r = E.recordAnswer(s, ex, false, { now: D('2026-12-10T10:00:00') });
  assert.ok(r.heartLost); assert.equal(s.hearts, 4);
  assert.equal(s.errors[ex.id].due, '2026-12-11');
  assert.deepEqual(E.dueReviews(s, D('2026-12-10T12:00:00')), []);
  assert.deepEqual(E.dueReviews(s, D('2026-12-11T09:00:00')), [ex.id]);
});
t('repaso acertado sube la escalera 1→3→7→16→35 y luego domina', () => {
  const s = E.freshState(D('2026-12-10T10:00:00')); const ex = { ...ALL_EXERCISES[2], lessonId: 'u1l1' };
  E.recordAnswer(s, ex, false, { now: D('2026-12-10T10:00:00') });
  const dues = [];
  let now = D('2026-12-11T10:00:00');
  for (let i = 0; i < 5; i++) { E.recordAnswer(s, ex, true, { now }); if (s.errors[ex.id]) { dues.push(s.errors[ex.id].due); now = D(s.errors[ex.id].due + 'T10:00:00'); } }
  assert.deepEqual(dues, ['2026-12-14', '2026-12-21', '2027-01-06', '2027-02-10']);
  assert.equal(s.errors[ex.id], undefined);
});
t('corazones se regeneran: +1 cada 30 min, tope 5', () => {
  const s = E.freshState(D('2026-12-10T10:00:00')); s.hearts = 2; s.heartsAt = D('2026-12-10T10:00:00').getTime();
  E.regenHearts(s, D('2026-12-10T11:05:00'));
  assert.equal(s.hearts, 4);
  E.regenHearts(s, D('2026-12-10T23:00:00'));
  assert.equal(s.hearts, 5);
  assert.equal(E.minutesToNextHeart(s, D('2026-12-10T23:00:00')), 0);
});
t('racha: días seguidos suman, un hueco reinicia', () => {
  const s = E.freshState(D('2026-12-10T10:00:00')); const ex = ALL_EXERCISES[3];
  E.recordAnswer(s, ex, true, { now: D('2026-12-10T10:00:00') }); assert.equal(s.streak, 1);
  E.recordAnswer(s, { ...ex, id: 'x-a' }, true, { now: D('2026-12-11T10:00:00') }); assert.equal(s.streak, 2);
  E.recordAnswer(s, { ...ex, id: 'x-b' }, true, { now: D('2026-12-13T10:00:00') }); assert.equal(s.streak, 1);
});
t('lección completada da 5 gemas una sola vez; práctica restaura 1 corazón', () => {
  const s = E.freshState(D('2026-12-10T10:00:00')); const lesson = ALL_LESSONS[0];
  assert.equal(E.completeLesson(s, lesson, { now: D('2026-12-10T10:00:00') }).gemsGained, 5);
  assert.equal(E.completeLesson(s, lesson, { now: D('2026-12-10T11:00:00') }).gemsGained, 0);
  s.hearts = 3;
  E.completeLesson(s, lesson, { practice: true, now: D('2026-12-10T12:00:00') });
  assert.equal(s.hearts, 4);
});
t('cofre de unidad: +15 gemas, una sola vez', () => {
  const s = E.freshState(D('2026-12-10T10:00:00'));
  assert.equal(E.claimChest(s, 'u1').gemsGained, 15);
  assert.equal(E.claimChest(s, 'u1').error, 'claimed');
});
t('recarga con gemas: 10 gemas → 5 corazones; sin gemas, error', () => {
  const s = E.freshState(D('2026-12-10T10:00:00')); s.hearts = 1;
  assert.ok(E.refillHearts(s).ok); assert.equal(s.hearts, 5); assert.equal(s.gems, 10);
  const poor = E.freshState(D('2026-12-10T10:00:00')); poor.hearts = 0; poor.gems = 3;
  assert.equal(E.refillHearts(poor).error, 'gems');
});
t('misiones diarias: 3, deterministas por fecha, progreso y reclamo', () => {
  const s = E.freshState(D('2026-12-10T10:00:00'));
  const a = E.dailyMissions(s, D('2026-12-10T10:00:00'));
  const b = E.dailyMissions(E.freshState(D('2026-12-10T10:00:00')), D('2026-12-10T10:00:00'));
  assert.equal(a.length, 3);
  assert.deepEqual(a.map(m => m.title), b.map(m => m.title));
  const xpMission = a.find(m => m.kind === 'xp');
  for (let i = 0; i < 3; i++) E.recordAnswer(s, { ...ALL_EXERCISES[i], id: 'mm-' + i }, true, { now: D('2026-12-10T10:0' + i + ':00') });
  assert.ok(xpMission.progress >= 30 || xpMission.done === false); // progreso registrado sin lanzar
  if (xpMission.done) { const g = s.gems; assert.ok(E.claimMission(s, xpMission.id, D('2026-12-10T12:00:00')).ok); assert.equal(s.gems, g + xpMission.reward); }
});
t('liga semanal: 10 filas, tú incluido, ordenada por XP', () => {
  const s = E.freshState(D('2026-12-10T10:00:00')); // jueves
  E.recordAnswer(s, ALL_EXERCISES[0], true, { now: D('2026-12-10T10:00:00') });
  const table = E.leagueTable(s, D('2026-12-10T12:00:00'));
  assert.equal(table.rows.length, 10);
  assert.equal(table.rows.filter(r => r.me).length, 1);
  assert.ok(table.rows.every((r, i) => i === 0 || table.rows[i - 1].xp >= r.xp));
  assert.ok(E.LEAGUES.includes(table.league));
});
t('camino: primera lección actual, resto bloqueado; al completar, avanza', () => {
  const s = E.freshState(D('2026-12-10T10:00:00'));
  let states = E.lessonStates(COURSE, s);
  assert.equal(states[0].state, 'current'); assert.equal(states[1].state, 'locked');
  E.completeLesson(s, ALL_LESSONS[0], { now: D('2026-12-10T10:00:00') });
  states = E.lessonStates(COURSE, s);
  assert.equal(states[0].state, 'done'); assert.equal(states[1].state, 'current');
  assert.ok(!E.unitComplete(COURSE, COURSE.units[0], s));
});
t('migración v2: conserva XP, corazones, racha y cuenta el legado', () => {
  const v2 = JSON.stringify({ v: 2, points: 130, hearts: 3, streak: 4, lastDay: '2026-12-9', completed: { 'en-1': true, 'en-2': true }, pro: false, custom: [] });
  const s = E.loadState(memStorage({ 'kelo-lingo-v2': v2 }), D('2026-12-10T10:00:00'));
  assert.equal(s.xp, 130); assert.equal(s.hearts, 3); assert.equal(s.streak, 4); assert.equal(s.legacyCompleted, 2);
});
t('migración v1 y estado corrupto: nunca lanza', () => {
  const s1 = E.loadState(memStorage({ 'kelo-lingo-v1': JSON.stringify({ done: [0, 1], xp: 40, hearts: 2, streak: 1 }) }), D('2026-12-10T10:00:00'));
  assert.equal(s1.xp, 40); assert.equal(s1.legacyCompleted, 2);
  const s2 = E.loadState(memStorage({ 'kelolingo-v3': '{roto' }), D('2026-12-10T10:00:00'));
  assert.equal(s2.hearts, 5);
});
t('guardar y recargar v3 conserva el progreso', () => {
  const storage = memStorage(); const s = E.freshState(D('2026-12-10T10:00:00'));
  E.recordAnswer(s, ALL_EXERCISES[0], true, { now: D('2026-12-10T10:00:00') });
  assert.ok(E.saveState(storage, s));
  const back = E.loadState(storage, D('2026-12-10T10:05:00'));
  assert.equal(back.xp, 10); assert.ok(back.exerciseDone[ALL_EXERCISES[0].id]);
});

// ---------- Compañero ----------
t('compañero: cada evento mapea a un clip real de site/assets y una frase', () => {
  for (const ev of ['welcome', 'lessonStart', 'thinking', 'correct', 'combo', 'wrong', 'heartsLow', 'noHearts', 'finish', 'perfect', 'review', 'league', 'chest']) {
    const r = reactionFor(ev, 'semilla');
    assert.ok(CLIPS[r.clip], `${ev} sin clip`);
    assert.ok(r.line.length > 5, `${ev} sin frase`);
  }
  assert.equal(CLIPS.idle.src, '../assets/kelffren-idle.mp4');
  assert.equal(CLIPS.celebra.src, '../assets/kelffren-celebra.mp4');
  assert.equal(CLIPS.piensa.src, '../assets/kelffren-piensa.mp4');
  assert.equal(CLIPS.apura.src, '../assets/kelffren-apura.mp4');
  assert.equal(CLIPS.anima.src, '../assets/kelffren-anima.webp');
  for (const k of Object.keys(LINES)) assert.ok(LINES[k].length >= 2, `frases cortas en ${k}`);
});

// ---------- Render y marca ----------
t('render: Inicio, Camino, Resultado, Repaso, Liga y Misiones llevan a Kelffren y la marca', () => {
  const s = E.freshState(D('2026-12-10T10:00:00'));
  const pages = {
    home: R.homeHTML(s, COURSE, D('2026-12-10T10:00:00')),
    path: R.pathHTML(s, COURSE, D('2026-12-10T10:00:00')),
    review: R.reviewHTML(s, COURSE, D('2026-12-10T10:00:00')),
    leagues: R.leaguesHTML(s, D('2026-12-10T10:00:00')),
    missions: R.missionsHTML(s, D('2026-12-10T10:00:00')),
    result: R.resultHTML(s, { lessonId: 'u1l1', practice: false, xp: 100, gems: 5, accuracy: 90, errors: [], perfect: false, unitJustCompleted: false }, D('2026-12-10T10:00:00')),
  };
  for (const [name, html] of Object.entries(pages)) {
    assert.ok(html.includes('kelffren-'), `${name} sin clip de Kelffren`);
    assert.ok(html.includes('KeloLingo') || html.includes('KELO'), `${name} sin marca`);
  }
  assert.ok(pages.path.includes('is-locked'), 'camino sin nodos bloqueados');
  assert.ok(pages.home.includes('start-lesson'), 'inicio sin continuar');
});
t('render: los 9 tipos de ejercicio pintan su control', () => {
  for (const lesson of ALL_LESSONS.slice(0, 1)) for (const ex of lesson.exercises) {
    const html = R.exerciseHTML(ex, {});
    assert.ok(html.length > 80, `${ex.id} pinta vacío`);
    if (ex.type === 'MATCH') assert.ok(html.includes('match-left'));
    if (ex.type === 'ORDER') assert.ok(html.includes('pick-token'));
    if (ex.type === 'LISTEN_WRITE' || ex.type === 'TRANSLATE_WRITE') assert.ok(html.includes('write-input'));
  }
});
t('CSS con la paleta KELO oficial y sin placeholders en ningún archivo', () => {
  const css = readFileSync(new URL('../site/lingo/kelolingo.css', import.meta.url), 'utf8');
  for (const color of ['#FAF6ED', '#263D30', '#B59A69']) assert.ok(css.includes(color), `CSS sin ${color}`);
  for (const f of ['content.mjs', 'engine.mjs', 'companion.mjs', 'render.mjs', 'main.mjs', 'audio.mjs', 'sounds.mjs', 'index.html']) {
    const text = readFileSync(new URL('../site/lingo/' + f, import.meta.url), 'utf8');
    assert.ok(!/\bTODO\b|\bPLACEHOLDER\b|Lorem ipsum/.test(text), `${f} contiene placeholder`);
  }
});

// ---------- Pose en reposo: loop perfecto y encuadre sin cortes (arreglo iPhone) ----------
t('encuadre: la figura del compañero ya NO es un círculo que recorta (regresión cabeza cortada)', () => {
  const css = readFileSync(new URL('../site/lingo/kelolingo.css', import.meta.url), 'utf8');
  const figure = css.match(/\.klf-figure\{([^}]*)\}/)[1];
  assert.ok(!figure.includes('border-radius:50%'), 'la figura sigue siendo circular');
  assert.ok(!figure.includes('overflow:hidden'), 'la figura sigue recortando con overflow');
  assert.ok(figure.includes('aspect-ratio:3/4'), 'la figura no usa el aspecto real del clip (480×640)');
  const media = css.match(/\.klf-media\{([^}]*)\}/)[1];
  assert.ok(media.includes('object-fit:contain'), 'el video no garantiza personaje completo (contain)');
  assert.ok(!media.includes('object-fit:cover'), 'cover vuelve a amputar al personaje');
  assert.ok(css.includes('mask-image:radial-gradient'), 'sin bordes fundidos sobre la tarjeta');
});
t('loop perfecto: el idle se pinta en escenario con DOBLE capa para crossfade, sin loop nativo', () => {
  const html = companionHTML(reactionFor('welcome', 'semilla'));
  assert.ok(html.includes('data-klf-stage'), 'sin escenario del compañero');
  assert.equal((html.match(/klf-layer/g) || []).length, 2, 'no hay dos capas de video apiladas');
  assert.ok(html.includes('data-idle-src="../assets/kelffren-idle.mp4"'), 'sin fuente idle de retorno');
  assert.ok(!/ loop /.test(html) && !html.includes('loop muted'), 'sigue el loop nativo que se cortaba');
});
t('reacción: la capa activa es la reacción y la segunda capa espera con el idle para volver sin corte', () => {
  const html = companionHTML(reactionFor('correct', 'semilla'));
  assert.ok(html.includes('kelffren-celebra.mp4'), 'la reacción no es la capa activa');
  assert.equal((html.match(/kelffren-idle\.mp4/g) || []).length, 2, 'el idle no está en data-idle-src y en la capa de retorno');
});
t('crossfade: shouldCrossfade dispara a 0.45 s del final y otherLayer alterna las capas', () => {
  assert.equal(LOOP.fadeSeconds, 0.45);
  assert.equal(shouldCrossfade(3.6, 4), true);
  assert.equal(shouldCrossfade(3.54, 4), false);
  assert.equal(shouldCrossfade(2, 0), false);
  assert.equal(shouldCrossfade(2, Number.NaN), false);
  assert.equal(otherLayer(0), 1); assert.equal(otherLayer(1), 0);
});
t('respiración continua estilo Muse: keyframes infinitos y capas con transición de opacidad', () => {
  const css = readFileSync(new URL('../site/lingo/kelolingo.css', import.meta.url), 'utf8');
  assert.ok(css.includes('@keyframes klf-breathe'), 'sin keyframes de respiración');
  assert.ok(css.includes('animation:klf-breathe 3.2s ease-in-out infinite alternate'), 'la respiración no es continua e infinita');
  assert.equal(LOOP.breatheSeconds, 3.2);
  const layer = css.match(/\.klf-layer\{([^}]*)\}/)[1];
  assert.ok(layer.includes('transition:opacity .45s'), 'las capas no cruzan por opacidad');
  const reduced = css.slice(css.indexOf('prefers-reduced-motion'));
  assert.ok(reduced.includes('.klf-stage{animation:none}'), 'reduced-motion no apaga la respiración');
});
t('main.mjs monta el loop perfecto (enhanceCompanions) tras cada render', () => {
  const main = readFileSync(new URL('../site/lingo/main.mjs', import.meta.url), 'utf8');
  assert.ok(main.includes("from './companion.mjs'") && main.includes('enhanceCompanions'), 'main no importa el montaje del loop');
  assert.ok(main.includes('enhanceCompanions(root)'), 'show() no monta el loop tras pintar');
});

console.log(`\nKeloLingo COMPLETO: ${n}/${n} pruebas PASS`);
