// Pruebas de KeloLingo COMPLETO (Node, sin dependencias): node tests/kelolingo.test.mjs
// Verifican el currículo (308 ejercicios, 10 tipos, todo resoluble), el motor de
// juego (XP/gemas/corazones/racha/misiones/liga/cofres/repaso/migración v2),
// el compañero Kelffren y los marcadores de marca en el render y el CSS.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { COURSE, ALL_LESSONS, ALL_EXERCISES, EXERCISE_TYPES, B2_TYPES, validateCourse, checkAnswer, normalizeAnswer, scoreSpeech, scoreSpeakLong, LEVELS, LEVEL_IDS, JARGON, densityStats, measuredVocabulary, wordFamily, hoursStats, PODCAST_BANK, explanationText, UNIT_EXAMS, LEVEL_GATES, ALL_GATE_EXERCISES, gateScore, examCoverage } from '../site/lingo/content.mjs';
import * as E from '../site/lingo/engine.mjs';
import { reactionFor, CLIPS, LINES, companionHTML, clipUrls, alphaFormat, isSafariOrIOS, enhanceCompanions } from '../site/lingo/companion.mjs';
import * as R from '../site/lingo/render.mjs';
import * as P from '../site/lingo/pressure.mjs';
import * as A from '../site/lingo/league-art.mjs';

let n = 0; const t = (name, fn) => { fn(); n++; console.log(`ok ${n} - ${name}`); };
const memStorage = init => { const m = new Map(Object.entries(init || {})); return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) }; };
const D = s => new Date(s);

// ---------- Contenido ----------
t('currículo válido: validateCourse sin problemas', () => {
  assert.deepEqual(validateCourse(), []);
});
t('34 unidades, 136 lecciones, 1534 ejercicios', () => {
  assert.equal(COURSE.units.length, 34);
  assert.equal(ALL_LESSONS.length, 136);
  assert.equal(ALL_EXERCISES.length, 1534);
});
t('ruta densa A1-C1: nivel en cada lección, explicación simple, densidad visible', () => {
  assert.deepEqual(LEVEL_IDS, ['A1','A2','B1','B2','C1','C2']);
  for (const l of ALL_LESSONS) {
    assert.ok(LEVEL_IDS.includes(l.level), `${l.id} sin nivel`);
    assert.ok(l.explica && l.explica.length <= 240, `${l.id} explicación larga`);
    for (const j of JARGON) assert.ok(!l.explica.toLowerCase().includes(j), `${l.id} jerga ${j}`);
    assert.ok(explanationText(l).startsWith(`Nivel ${l.level}.`), `${l.id} texto de voz sin nivel`);
  }
  const d = densityStats();
  assert.equal(d.lessons, 136); assert.ok(d.words >= 1338 && d.phrases >= 408 && d.exercises === 1534);
  assert.equal(d.byLevel.A2, 40, 'A2 sin sus diez unidades'); assert.equal(COURSE.units[19].level, 'A2');
  assert.equal(d.byLevel.B1, 48, 'B1 sin sus doce unidades'); assert.equal(COURSE.units[31].level, 'B1'); assert.equal(COURSE.units[31].id, 'u32');
  assert.equal(d.byLevel.B2, 8, 'B2 sin sus dos primeras unidades'); assert.equal(COURSE.units[32].level, 'B2'); assert.equal(COURSE.units[32].id, 'u33'); assert.equal(COURSE.units[33].level, 'B2'); assert.equal(COURSE.units[33].id, 'u34');
  const s = E.freshState(D('2026-12-15T10:00:00'));
  assert.ok(R.homeHTML(s, COURSE, D('2026-12-15T10:00:00')).includes('Tu ruta de A1 a C2'));
  assert.ok(R.pathHTML(s, COURSE, D('2026-12-15T10:00:00')).includes('kl-level'));
  const main = readFileSync(new URL('../site/lingo/main.mjs', import.meta.url), 'utf8');
  assert.ok(main.includes('assets/voz/') && main.includes("lang: 'es-ES'"), 'voz clonada con respaldo en español');
});
t('los 10 tipos de ejercicio existen y aparecen en cada lección', () => {
  assert.equal(EXERCISE_TYPES.length, 10);
  for (const l of ALL_LESSONS) {
    const types = new Set(l.exercises.map(e => e.type));
    for (const type of EXERCISE_TYPES) assert.ok(types.has(type), `${l.id} sin tipo ${type}`);
    assert.equal(l.exercises.length, l.level === 'B2' ? (l.id.endsWith('l4') ? 20 : l.id.endsWith('l3') ? 15 : 14) : 11);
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
t('reparación B2 (auditoría 2026-12-17): tipos reales en U33/U34, no solo texto', () => {
  assert.deepEqual(B2_TYPES, ['OPEN_CLOZE', 'WORD_FORM', 'TRANSFORM', 'READ_LONG', 'WRITE_LONG', 'SPEAK_LONG']);
  const b2 = ALL_LESSONS.filter(l => l.level === 'B2');
  assert.equal(b2.length, 8);
  for (const l of b2) {
    const types = l.exercises.map(e => e.type);
    for (const type of ['OPEN_CLOZE', 'WORD_FORM', 'TRANSFORM']) assert.equal(types.filter(x => x === type).length, 1, `${l.id} sin ${type} jugable`);
    for (const e of l.exercises.filter(e => ['OPEN_CLOZE', 'WORD_FORM', 'TRANSFORM'].includes(e.type))) {
      assert.ok(!e.options, `${e.id} hueco abierto CON opciones: no es B2 real`);
      assert.ok(checkAnswer(e, e.answer), `${e.id} no acepta su respuesta escrita`);
      assert.ok(!checkAnswer(e, 'palabra que no va'), `${e.id} acepta cualquier cosa`);
    }
  }
  for (const uid of ['u33', 'u34']) {
    const reads = ALL_EXERCISES.filter(e => e.type === 'READ_LONG' && e.lessonId.startsWith(uid));
    assert.equal(reads.length, 5, `${uid} sin sus 5 decisiones de lectura larga`);
    const wc = reads[0].passage.split(/\s+/).filter(Boolean).length;
    assert.ok(wc >= 180 && wc <= 250, `${uid} lectura de ${wc} palabras fuera de 180-250`);
    for (const e of reads) assert.ok(checkAnswer(e, e.options.findIndex(o => o.correct)), `${e.id} lectura no resoluble`);
  }
});
t('reparación 2 B2 (auditoría 2026-12-17): Writing largo puntuado + Speaking 1 min en cada unidad B2', () => {
  for (const uid of ['u33', 'u34']) {
    const writes = ALL_EXERCISES.filter(e => e.type === 'WRITE_LONG' && e.lessonId.startsWith(uid));
    assert.equal(writes.length, 1, `${uid} sin su Writing largo de unidad`);
    const w = writes[0];
    assert.equal(w.writeCheck.minWords, 140, `${w.id} sin writeCheck de 140 (el de las puertas)`);
    const wc = w.answer.split(/\s+/).filter(Boolean).length;
    assert.ok(wc >= 140 && wc <= 190, `${w.id} ejemplo de ${wc} palabras fuera de 140-190`);
    assert.ok(checkAnswer(w, w.answer), `${w.id} no acepta su ejemplo completo`);
    assert.ok(!checkAnswer(w, 'Dear team, the meeting was good and we talked about the agenda.'), `${w.id} acepta un texto corto`);
    const missing = w.answer.replace(new RegExp(w.writeCheck.must[0], 'i'), 'thing');
    assert.ok(!checkAnswer(w, missing), `${w.id} acepta un texto sin una palabra obligada`);
    const speaks = ALL_EXERCISES.filter(e => e.type === 'SPEAK_LONG' && e.lessonId.startsWith(uid));
    assert.equal(speaks.length, 1, `${uid} sin su Speaking de 1 minuto de unidad`);
    const s = speaks[0];
    assert.ok(s.photoA && s.photoB && s.photoA !== s.photoB, `${s.id} sin dos fotos distintas que comparar`);
    assert.equal(s.speakCheck.seconds, 60, `${s.id} sin su minuto`);
    assert.equal(s.frames.length, 5, `${s.id} sin sus 5 marcos`);
    const swc = s.answer.split(/\s+/).filter(Boolean).length;
    assert.ok(swc >= 90 && swc <= 140, `${s.id} guion de ${swc} palabras fuera de ~1 minuto`);
    assert.equal(scoreSpeakLong(s, s.answer), 1, `${s.id} su ejemplo no cubre los 5 marcos`);
    assert.ok(checkAnswer(s, s.answer), `${s.id} no acepta su ejemplo hablado`);
    assert.ok(checkAnswer(s, true), `${s.id} la vía manual (sin micrófono) debe contar, como en SPEAK`);
    assert.ok(!checkAnswer(s, 'hello good morning'), `${s.id} acepta hablar sin comparar fotos`);
  }
  const html = R.exerciseHTML(ALL_EXERCISES.find(e => e.type === 'SPEAK_LONG'), {});
  assert.ok(html.includes('Foto A') && html.includes('Foto B') && html.includes('kl-frames'), 'SPEAK_LONG sin fotos ni marcos en pantalla');
  const whtml = R.exerciseHTML(ALL_EXERCISES.find(e => e.type === 'WRITE_LONG'), {});
  assert.ok(whtml.includes('write-input') && whtml.includes('140'), 'WRITE_LONG sin caja de texto largo ni mínimo visible');
});
t('reparación 3 B2 (auditoría 2026-12-17): vocabulario medido, densidad B2 y horas honestas', () => {
  const mv = measuredVocabulary();
  assert.equal(wordFamily('meetings'), 'meeting'); assert.equal(wordFamily('invitation'), 'invitation');
  assert.ok(mv.families >= 1169 && mv.tokens >= 1266, `familias medidas ${mv.families} / tokens ${mv.tokens}`);
  assert.equal(mv.newFamiliesByUnit.u33, 97, 'U33 familias nuevas medidas (no las +128 declaradas antes)');
  assert.equal(mv.newFamiliesByUnit.u34, 104, 'U34 familias nuevas medidas (no las +128 declaradas antes)');
  for (const l of ALL_LESSONS.filter(x => x.level === 'B2')) {
    assert.ok(l.words.length >= 20, `${l.id} con ${l.words.length} entradas, plantilla B2 pide >=20`);
    assert.ok(mv.newFamiliesByLesson[l.id] >= 20, `${l.id} con ${mv.newFamiliesByLesson[l.id]} familias nuevas medidas, plantilla pide >=20`);
  }
  const hs = hoursStats();
  assert.equal(hs.gameHours, 27.2); assert.equal(hs.byLevel.B2.gameHours, 1.6);
  assert.equal(PODCAST_BANK.uniqueMinutes, 912); assert.equal(PODCAST_BANK.exposureMinutes, 2736);
  for (const lv of LEVELS) {
    assert.equal(lv.hours, lv.gameHours, `LEVELS ${lv.id} horas disfrazadas de meta Cambridge`);
    assert.equal(lv.gameHours, hs.byLevel[lv.id]?.gameHours || 0, `LEVELS ${lv.id} horas != horas reales medidas`);
    assert.ok(lv.cambridgeHours > lv.gameHours, `LEVELS ${lv.id} sin meta Cambridge separada y mayor que el juego`);
  }
  const s = E.freshState(D('2026-12-15T10:00:00'));
  const home = R.homeHTML(s, COURSE, D('2026-12-15T10:00:00'));
  assert.ok(home.includes('Tus horas por nivel') && home.includes('Banco de podcast KELO') && home.includes('15.2 h únicas'), 'contador de horas por nivel sin banco podcast en Inicio');
  assert.ok(home.includes('familias') && home.includes(String(mv.families)), 'Inicio sin familias medidas');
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
  // Escena fondo fijo aprobada: 4 MP4 versionados + póster primer fotograma.
  assert.equal(clipUrls('idle').mp4, '../assets/kelffren-escena/kelffren-idle-escena-v1.mp4');
  assert.equal(clipUrls('idle').poster, '../assets/kelffren-escena/kelffren-escena-poster-v1.webp');
  for (const name of ['saluda', 'piensa', 'celebra']) {
    assert.equal(clipUrls(name).mp4, `../assets/kelffren-escena/kelffren-${name}-escena-v1.mp4`);
    assert.equal(CLIPS[name].durationMs, 4000, `${name} no dura 4 s`);
    assert.equal(CLIPS[name].loop, false);
  }
  assert.equal(CLIPS.idle.durationMs, 6000); assert.equal(CLIPS.idle.loop, true);
  assert.equal(reactionFor('welcome').clip, 'saluda');
  assert.equal(reactionFor('wrong').clip, 'piensa');
  assert.equal(reactionFor('correct').clip, 'idle', 'acierto normal no distrae');
  assert.equal(reactionFor('combo').clip, 'celebra');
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
    assert.ok(/guia-[a-z]+\.webp/.test(html), `${name} sin el guía 3D`);
    assert.ok(html.includes('KeloLingo') || html.includes('KELO'), `${name} sin marca`);
  }
  assert.ok(pages.path.includes('is-locked'), 'camino sin nodos bloqueados');
  assert.ok(pages.home.includes('start-lesson'), 'inicio sin continuar');
});
t('render: los 10 tipos de ejercicio pintan su control', () => {
  for (const lesson of ALL_LESSONS.slice(0, 1)) for (const ex of lesson.exercises) {
    const html = R.exerciseHTML(ex, {});
    assert.ok(html.length > 80, `${ex.id} pinta vacío`);
    if (ex.type === 'MATCH') assert.ok(html.includes('match-left'));
    if (ex.type === 'ORDER') assert.ok(html.includes('pick-token'));
    if (ex.type === 'LISTEN_WRITE' || ex.type === 'TRANSLATE_WRITE') assert.ok(html.includes('write-input'));
    if (ex.type === 'SPEAK') { assert.ok(html.includes('speak-mic') && html.includes('speak-self'), 'SPEAK sin micrófono ni vía manual'); }
  }
});
t('CSS con la paleta KELO oficial y sin placeholders en ningún archivo', () => {
  const css = readFileSync(new URL('../site/lingo/kelolingo.css', import.meta.url), 'utf8');
  for (const color of ['#FFF7E6', '#1F1A14', '#F2B01E']) assert.ok(css.toLowerCase().includes(color.toLowerCase()), `CSS sin ${color}`);
  for (const f of ['content.mjs', 'engine.mjs', 'companion.mjs', 'render.mjs', 'main.mjs', 'audio.mjs', 'sounds.mjs', 'index.html']) {
    const text = readFileSync(new URL('../site/lingo/' + f, import.meta.url), 'utf8');
    assert.ok(!/\bTODO\b|\bPLACEHOLDER\b|Lorem ipsum/.test(text), `${f} contiene placeholder`);
  }
});

// ---------- Escena fondo fijo: tarjeta 3:4, póster y doble buffer ----------
t('encuadre v8: sin tarjeta de video; el guía 3D con bocadillo', () => {
  const css = readFileSync(new URL('../site/lingo/juice.css', import.meta.url), 'utf8');
  assert.ok(css.includes('.klf-bubble{') && css.includes('.klf-guide{'));
  assert.ok(!companionHTML(reactionFor('welcome', 's')).includes('<video'));
});
t('HTML pinta póster escena y el clip correcto por evento', () => {
  const welcome = companionHTML(reactionFor('welcome', 'semilla'));
  assert.ok(welcome.includes('data-clip="saluda"'));
  assert.ok(/guia-[a-z]+\.webp/.test(welcome) && !welcome.includes('kelffren-escena'));
  assert.ok(companionHTML(reactionFor('combo', 'semilla')).includes('data-clip="celebra"'));
  assert.ok(companionHTML(reactionFor('wrong', 'semilla')).includes('data-clip="piensa"'));
});
t('formato escena: MP4 en todos; póster si reduced-motion', () => {
  assert.equal(alphaFormat({}), 'mp4');
  assert.equal(alphaFormat({ reducedMotion: true }), 'poster');
  assert.equal(isSafariOrIOS('Mozilla/5.0 (iPhone) Safari/604.1'), true);
});
t('reproductor compartido: doble buffer, muted/playsinline y regreso a idle', () => {
  const player = readFileSync(new URL('../site/assets/kelffren-escena/scene-player.mjs', import.meta.url), 'utf8');
  assert.match(player, /\[0, 1\]\.map/);
  assert.match(player, /playsInline = true/);
  assert.match(player, /onended.*set\('idle'\)/s);
  assert.match(player, /IntersectionObserver/);
  assert.match(player, /prefers-reduced-motion/);
});
t('main.mjs monta la escena (enhanceCompanions) tras cada render', () => {
  const main = readFileSync(new URL('../site/lingo/main.mjs', import.meta.url), 'utf8');
  assert.ok(main.includes("from './companion.mjs'") && main.includes('enhanceCompanions'), 'main no importa el montaje del compañero');
  assert.ok(main.includes('enhanceCompanions(root)'), 'show() no monta el compañero tras pintar');
});

t('SPEAK: micrófono generoso con el acento y vía manual sin bloqueo', () => {
  const ex = ALL_EXERCISES.find(e => e.type === 'SPEAK');
  assert.ok(checkAnswer(ex, true), 'marcar «ya lo dije» debe contar');
  assert.ok(checkAnswer(ex, ex.answer), 'transcripción exacta debe contar');
  assert.equal(scoreSpeech(ex, ''), 0);
  assert.ok(scoreSpeech(ex, ex.answer) === 1);
  for (const l of ALL_LESSONS) assert.equal(l.exercises.filter(e => e.type === 'SPEAK').length, 1, `${l.id} sin SPEAK de cierre`);
  const main = readFileSync(new URL('../site/lingo/main.mjs', import.meta.url), 'utf8');
  assert.ok(main.includes('SpeechRecognition') && main.includes('speak-self'), 'main sin reconocimiento ni alternativa');
});

t('fin de curso: ceremonia con certificado, resumen y siguiente paso', () => {
  const s = E.freshState(D('2026-12-15T10:00:00'));
  assert.equal(E.courseComplete(COURSE, s), false);
  for (const l of ALL_LESSONS) s.lessonsDone[l.id] = { at: '2026-12-15', perfect: false };
  assert.equal(E.courseComplete(COURSE, s), true);
  const sum = E.courseSummary(COURSE, s); assert.equal(sum.done, 136); assert.equal(sum.total, 136);
  const html = R.graduationHTML(s, COURSE, D('2026-12-15T10:00:00'));
  for (const k of ['Curso completado', 'certifica', '../television/', '../libro/', 'time-rush', 'word-rush', 'data-view="review"']) assert.ok(html.includes(k), `ceremonia sin ${k}`);
  const res = R.resultHTML(s, { lessonId: 'u6l4', practice: false, xp: 10, gems: 5, accuracy: 100, errors: [], perfect: true, unitJustCompleted: true, courseComplete: true }, D('2026-12-15T10:00:00'));
  assert.ok(res.includes('data-view="graduation"'), 'resultado sin salida a ceremonia');
});

t('ecosistema: Inicio, resultado y sin-corazones sin callejón', () => {
  const s = E.freshState(D('2026-12-15T10:00:00')); s.lessonsDone.u1l1 = { at: 'x' };
  const home = R.homeHTML(s, COURSE, D('2026-12-15T10:00:00'));
  for (const k of ['../television/', '../libro/', '../academy/time-rush/', '../word-rush/', '../arbol-palabras/', '../rpg/']) assert.ok(home.includes(k), `inicio sin ${k}`);
  const res = R.resultHTML(s, { lessonId: 'u1l1', practice: false, xp: 10, gems: 5, accuracy: 90, errors: [], perfect: false, unitJustCompleted: false }, D('2026-12-15T10:00:00'));
  assert.ok(res.includes('kl-eco') && res.includes('../television/'), 'resultado sin ecosistema');
  const nh = R.noHeartsHTML({ ...s, hearts: 0, gems: 0 }, D('2026-12-15T10:00:00'));
  assert.ok(nh.includes('data-view="home"') && nh.includes('kl-eco'), 'sin corazones es callejón');
  const rev = R.reviewHTML(s, COURSE, D('2026-12-15T10:00:00'));
  assert.ok(rev.includes('data-view="path"'), 'repaso vacío sin salida');
});

t('respaldo tras hitos: aparece por unidad, se descarga o se pospone', () => {
  const s = E.freshState(D('2026-12-15T10:00:00'));
  assert.equal(E.backupDue(s), null);
  for (const l of ALL_LESSONS.slice(0, 4)) s.lessonsDone[l.id] = { at: 'x' };
  assert.equal(E.backupDue(s).milestone, 4);
  assert.ok(R.backupCardHTML(s).includes('Descargar respaldo'));
  assert.ok(R.homeHTML(s, COURSE, D('2026-12-15T10:00:00')).includes('kl-backup'));
  E.snoozeBackup(s); assert.equal(E.backupDue(s), null); assert.equal(R.backupCardHTML(s), '');
  for (const l of ALL_LESSONS.slice(4, 8)) s.lessonsDone[l.id] = { at: 'x' };
  assert.equal(E.backupDue(s).milestone, 8, 'el siguiente hito vuelve a avisar');
  E.markBackup(s, D('2026-12-15T10:00:00')); assert.equal(E.backupDue(s), null);
  assert.ok(s.lastBackupAt.includes('2026-12-15'));
});

t('liga: cierre de semana asciende, desciende o mantiene y se celebra', () => {
  const mon = D('2026-12-14T10:00:00'), nextMon = D('2026-12-21T10:00:00');
  const s = E.freshState(mon); s.leagueLevel = 1;
  assert.equal(E.settleLeague(s, mon), null); assert.equal(s.leagueWeek, E.weekKey(mon));
  s.xpByWeek[E.weekKey(mon)] = 5000; // top seguro
  const gemsBefore = s.gems;
  const r = E.settleLeague(s, nextMon);
  assert.equal(r.outcome, 'promoted'); assert.equal(s.leagueLevel, 2); assert.equal(s.gems, gemsBefore + 20);
  assert.ok(R.leagueResultHTML(s).includes('Ascendiste'));
  assert.equal(E.settleLeague(s, nextMon), null, 'no cierra dos veces');
  const s2 = E.freshState(mon); s2.leagueLevel = 2; E.settleLeague(s2, mon);
  s2.xpByWeek[E.weekKey(mon)] = 1; // último casi seguro
  const r2 = E.settleLeague(s2, nextMon);
  assert.ok(['relegated', 'stay'].includes(r2.outcome));
  if (r2.outcome === 'relegated') assert.equal(s2.leagueLevel, 1);
  const s3 = E.freshState(mon); s3.leagueLevel = 2; E.settleLeague(s3, mon);
  const r3 = E.settleLeague(s3, nextMon); // sin jugar: no desciende
  assert.equal(r3.outcome, 'stay'); assert.equal(s3.leagueLevel, 2);
  assert.ok(R.leaguesHTML(s, nextMon).includes('Liga semanal'));
});

t('pasada completa de alumno: 136 lecciones, corazones a cero, repaso, tienda, cofre, onboarding', () => {
  const now = D('2026-12-15T10:00:00');
  const s = E.freshState(now);
  assert.ok(E.needsOnboarding(s));
  E.completeOnboarding(s, { goalMin: 10, skipUnits: 0, course: COURSE, now });
  for (const unit of COURSE.units) for (const lesson of unit.lessons) {
    assert.ok(E.canStartLesson(s), `sin corazones en ${lesson.id}`);
    for (const ex of lesson.exercises) {
      let given;
      if (ex.options) given = ex.options.findIndex(o => o.correct);
      else if (ex.type === 'TRUE_FALSE') given = ex.answer;
      else if (ex.type === 'ORDER') given = ex.answer.replace(/[?.!,]/g, '').split(' ').map(w => ex.tokens.indexOf(w));
      else if (ex.type === 'MATCH') given = ex.pairs.map(p => p.es);
      else if (ex.type === 'SPEAK') given = true;
      else given = ex.answer;
      assert.ok(checkAnswer(ex, given), `no resoluble ${ex.id}`);
      assert.ok(R.exerciseHTML(ex, {}).length > 80, `render vacío ${ex.id}`);
      E.recordAnswer(s, { ...ex, lessonId: lesson.id }, true, { now });
    }
    E.completeLesson(s, lesson, { perfect: true, now });
    if (E.unitComplete(COURSE, unit, s)) {
      assert.ok(E.claimChest(s, unit.id).ok, `cofre ${unit.id}`);
      assert.ok(!E.claimChest(s, unit.id).ok, 'cofre reclamable dos veces');
    }
  }
  assert.equal(E.courseSummary(COURSE, s).done, 136);
  assert.ok(R.graduationHTML(s, COURSE, now).includes('Curso completado'));
  // corazones a cero: no completa, pero hay salida y el error entra a repaso de mañana
  const s2 = E.freshState(now); E.completeOnboarding(s2, { goalMin: 10, course: COURSE, now });
  const ex0 = ALL_LESSONS[0].exercises[0];
  for (let i = 0; i < 5; i++) E.recordAnswer(s2, { ...ex0, lessonId: 'u1l1' }, false, { now });
  assert.equal(s2.hearts, 0); assert.equal(E.canStartLesson(s2), false);
  assert.equal(E.sessionOutcome({ outOfHearts: true }).complete, false);
  assert.ok(R.noHeartsHTML(s2, now).includes('data-view="home"'));
  assert.equal(E.dueReviews(s2, now).length, 0);
  assert.equal(E.dueReviews(s2, D('2026-12-16T10:00:00')).length, 1);
  // repaso vacío y tienda sin gemas: siempre salida
  assert.ok(R.reviewHTML(E.freshState(now), COURSE, now).includes('data-view="path"'));
  const s3 = E.freshState(now); s3.gems = 0; s3.hearts = 2;
  const shop = R.shopHTML(s3, now);
  assert.ok(/data-action="refill" disabled/.test(shop) && shop.includes('data-view="missions"') && shop.includes('Practicar'));
  // misiones reclamables una vez
  for (const m of E.dailyMissions(s, now)) if (m.done) assert.ok(E.claimMission(s, m.id, now).ok);
});

t('accesibilidad/móvil: tacto >=44, contraste AA, reduced-motion, cara libre', () => {
  const css = readFileSync(new URL('../site/lingo/kelolingo.css', import.meta.url), 'utf8');
  const juice = readFileSync(new URL('../site/lingo/juice.css', import.meta.url), 'utf8');
  for (const k of ['.kl-icon-btn{width:44px', '.kl-listen{min-height:44px}', '.kl-token{min-height:44px}', '.kl-match-item{min-height:48px}', 'prefers-reduced-motion']) assert.ok(css.includes(k), `CSS sin ${k}`);
  assert.ok(juice.includes('.kl-hero-bubble{position:absolute;z-index:4;top:16px;right:14px;left:40%'), 'burbuja podría tapar la cara');
  assert.ok(juice.includes('.kl-guide{position:absolute') && juice.includes('pointer-events:none'), 'guía del mapa tapa toques');
  const ex = ALL_LESSONS[0].exercises[0];
  assert.ok(R.exerciseHTML(ex, { selected: 0 }).includes('aria-pressed="true"'));
  const idx = readFileSync(new URL('../site/lingo/index.html', import.meta.url), 'utf8');
  assert.ok(!idx.includes('maximum-scale') && !idx.includes('user-scalable=no'), 'zoom bloqueado');
  assert.ok(idx.includes('prueba-45.js'), 'prueba espejo intacta');
});

t('retención: racha cambia de día, aviso en riesgo y vuelve mañana', () => {
  const s = E.freshState(D('2026-12-14T10:00:00'));
  const ex = ALL_LESSONS[0].exercises[0];
  E.recordAnswer(s, ex, true, { now: D('2026-12-14T10:00:00') });
  assert.equal(s.streak, 1);
  E.recordAnswer(s, ex, true, { now: D('2026-12-14T18:00:00') });
  assert.equal(s.streak, 1, 'mismo día no suma dos veces');
  const risk = E.streakStatus(s, D('2026-12-15T09:00:00'));
  assert.ok(risk.atRisk && !risk.doneToday);
  assert.ok(R.homeHTML(s, COURSE, D('2026-12-15T09:00:00')).includes('Salvar mi racha'));
  E.recordAnswer(s, ex, true, { now: D('2026-12-15T09:05:00') });
  assert.equal(s.streak, 2, 'día siguiente suma');
  assert.ok(E.streakStatus(s, D('2026-12-15T10:00:00')).doneToday);
  const broken = E.streakStatus(s, D('2026-12-17T10:00:00'));
  assert.ok(broken.broken && !broken.atRisk);
  E.recordAnswer(s, ex, true, { now: D('2026-12-17T10:00:00') });
  assert.equal(s.streak, 1, 'tras hueco, racha nueva sin castigo extra');
  const res = R.resultHTML(s, { lessonId: 'u1l1', practice: false, xp: 10, gems: 5, accuracy: 90, errors: [], perfect: false, unitJustCompleted: false }, D('2026-12-17T10:00:00'));
  assert.ok(res.includes('Vuelve mañana'));
  const fresh = E.freshState(D('2026-12-15T10:00:00'));
  assert.ok(R.homeHTML(fresh, COURSE, D('2026-12-15T10:00:00')).includes('Empezar ahora'), 'primera lección en un toque');
});

t('examen de unidad: 16 preguntas mezcladas por unidad, resolubles, botón en Camino', () => {
  assert.equal(UNIT_EXAMS.length, COURSE.units.length);
  for (const exam of UNIT_EXAMS) {
    assert.equal(exam.exercises.length, 16, `${exam.unitId} examen sin 16`);
    const types = new Set(exam.exercises.map(e => e.type));
    for (const ty of ['SELECT','LISTEN_SELECT','ORDER','SPEAK']) assert.ok(types.has(ty), `${exam.unitId} examen sin ${ty}`);
    for (const ex of exam.exercises) {
      if (ex.options) assert.ok(checkAnswer(ex, ex.options.findIndex(o => o.correct)), `${ex.id} no resoluble`);
      else if (ex.type === 'ORDER') assert.ok(checkAnswer(ex, ex.answer.replace(/[?.!,]/g, '').split(' ').map(w => ex.tokens.indexOf(w))), `${ex.id} ORDER`);
      else assert.ok(checkAnswer(ex, ex.answer), `${ex.id} no resoluble`);
    }
  }
  const s = E.freshState(D('2026-12-15T10:00:00'));
  for (const l of COURSE.units[0].lessons) s.lessonsDone[l.id] = { at: 'x' };
  assert.ok(R.pathHTML(s, COURSE, D('2026-12-15T10:00:00')).includes('data-action="start-exam"'), 'Camino sin botón de examen');
  const main = readFileSync(new URL('../site/lingo/main.mjs', import.meta.url), 'utf8');
  assert.ok(main.includes('startExam') && main.includes('ALL_EXAM_EXERCISES'), 'main sin examen jugable');
});

t('puerta A1 simulado Cambridge: 29 tareas originales, nota por parte 8/10 y ninguna <6/10, cobertura previa', () => {
  const gate = LEVEL_GATES.find(g => g.level === 'A1'); assert.ok(gate, 'sin puerta A1');
  assert.deepEqual(gate.parts.map(p => [p.id, p.exercises.length]), [['listening', 10], ['reading_writing', 15], ['speaking', 4]]);
  assert.equal(ALL_GATE_EXERCISES.filter(e => e.level === 'A1').length, 29);
  for (const ex of gate.parts.flatMap(p => p.exercises)) {
    assert.ok(ex.reviewUnit && ex.why, `${ex.id} sin repaso/explicación`);
    if (ex.options) { assert.equal(ex.options.filter(o => o.correct).length, 1, ex.id); assert.ok(checkAnswer(ex, ex.options.findIndex(o => o.correct)), ex.id); }
    else if (ex.writeCheck) {
      assert.ok(checkAnswer(ex, 'Hi boss, I am very sorry. Today I arrive late because the train is slow. I arrive at 9:30 in the morning. Thank you very much for your help today.'), 'writing válido rechazado');
      assert.ok(!checkAnswer(ex, 'Hi boss, late.'), 'writing corto aceptado');
    } else assert.ok(checkAnswer(ex, true), `${ex.id} SPEAK bloquea`);
    assert.ok(R.exerciseHTML(ex, {}).length > 80, `render vacío ${ex.id}`);
  }
  const all = Object.fromEntries(gate.parts.flatMap(p => p.exercises).map(e => [e.id, true]));
  assert.ok(gateScore(gate, all).pass, 'perfecto no aprueba');
  const weakSpeak = { ...all }; for (const e of gate.parts[2].exercises.slice(0, 3)) weakSpeak[e.id] = false;
  assert.ok(!gateScore(gate, weakSpeak).pass, 'parte bajo 6/10 aprueba');
  const cov = examCoverage('A1');
  for (const [task, c] of Object.entries(cov)) assert.ok(c.ok, `cobertura ${task}: ${c.count} en ${c.units} unidades`);
  const s = E.freshState(D('2026-12-15T10:00:00'));
  assert.ok(R.pathHTML(s, COURSE, D('2026-12-15T10:00:00')).includes('Puerta A1'), 'Camino sin puerta');
  for (const l of ALL_LESSONS) s.lessonsDone[l.id] = { at: 'x' };
  assert.ok(R.pathHTML(s, COURSE, D('2026-12-15T10:00:00')).includes('data-action="start-gate"'), 'puerta no se abre al cerrar A1');
  const res = R.resultHTML(s, { lessonId: 'gate-A1', practice: true, xp: 0, gems: 0, accuracy: 100, errors: [], perfect: true, gate: { level: 'A1', ...gateScore(gate, all) } }, D('2026-12-15T10:00:00'));
  assert.ok(res.includes('listo para presentarte') && !res.includes('apruebas seguro'), 'resultado puerta sin frase honesta');
  const main = readFileSync(new URL('../site/lingo/main.mjs', import.meta.url), 'utf8');
  assert.ok(main.includes('startGate') && main.includes('ALL_GATE_EXERCISES'), 'main sin puerta jugable');
});

t('puerta A2 simulado estilo A2 Key: 38 tareas originales, nota por parte 8/10 y ninguna <6/10, cobertura previa', () => {
  const gate = LEVEL_GATES.find(g => g.level === 'A2'); assert.ok(gate, 'sin puerta A2');
  assert.deepEqual(gate.parts.map(p => [p.id, p.exercises.length]), [['reading_writing', 20], ['listening', 12], ['speaking', 6]]);
  assert.equal(ALL_GATE_EXERCISES.filter(e => e.level === 'A2').length, 38);
  const writeSamples = {
    'gate-a2-write-1': 'Dear teacher, I am sorry, but tomorrow my son will arrive late because he has a doctor appointment in the morning. He will come to school after the appointment. Thank you very much for your help.',
    'gate-a2-write-2': 'Yesterday I worked in the morning and then I cooked lunch for my family at home. Then we walked to the park and my children played with their friends for one hour. Finally, we went home, watched a movie together, and I slept early because I was very tired.',
  };
  for (const ex of gate.parts.flatMap(p => p.exercises)) {
    assert.ok(ex.reviewUnit && ex.why, `${ex.id} sin repaso/explicación`);
    assert.ok(/^u1[1-9]$|^u20$/.test(ex.reviewUnit), `${ex.id} repaso fuera de A2: ${ex.reviewUnit}`);
    if (ex.options) { assert.equal(ex.options.filter(o => o.correct).length, 1, ex.id); assert.ok(checkAnswer(ex, ex.options.findIndex(o => o.correct)), ex.id); }
    else if (ex.writeCheck) {
      assert.ok(checkAnswer(ex, writeSamples[ex.id]), `${ex.id} writing válido rechazado`);
      assert.ok(!checkAnswer(ex, 'Hi, sorry.'), `${ex.id} writing corto aceptado`);
    } else assert.ok(checkAnswer(ex, true), `${ex.id} SPEAK bloquea`);
    assert.ok(R.exerciseHTML(ex, {}).length > 80, `render vacío ${ex.id}`);
  }
  const all = Object.fromEntries(gate.parts.flatMap(p => p.exercises).map(e => [e.id, true]));
  assert.ok(gateScore(gate, all).pass, 'perfecto no aprueba');
  const weakListen = { ...all }; for (const e of gate.parts[1].exercises.slice(0, 6)) weakListen[e.id] = false;
  assert.ok(!gateScore(gate, weakListen).pass, 'parte bajo 6/10 aprueba');
  const cov = examCoverage('A2');
  for (const [task, c] of Object.entries(cov)) assert.ok(c.ok, `cobertura A2 ${task}: ${c.count} en ${c.units} unidades`);
  const s = E.freshState(D('2026-12-16T09:02:00'));
  assert.ok(R.pathHTML(s, COURSE, D('2026-12-16T09:02:00')).includes('Puerta A2'), 'Camino sin puerta A2');
  for (const l of ALL_LESSONS) s.lessonsDone[l.id] = { at: 'x' };
  const path = R.pathHTML(s, COURSE, D('2026-12-16T09:02:00'));
  assert.ok(path.includes('data-action="start-gate" data-level="A2"'), 'puerta A2 no se abre al cerrar A2');
  const res = R.resultHTML(s, { lessonId: 'gate-A2', practice: true, xp: 0, gems: 0, accuracy: 100, errors: [], perfect: true, gate: { level: 'A2', ...gateScore(gate, all) } }, D('2026-12-16T09:02:00'));
  assert.ok(res.includes('listo para presentarte') && !res.includes('apruebas seguro'), 'resultado puerta A2 sin frase honesta');
});

t('puerta B1 simulado estilo B1 Preliminary: 34 tareas originales, nota por parte 8/10 y ninguna <6/10, cobertura previa', () => {
  const gate = LEVEL_GATES.find(g => g.level === 'B1'); assert.ok(gate, 'sin puerta B1');
  assert.deepEqual(gate.parts.map(p => [p.id, p.exercises.length]), [['reading_writing', 18], ['listening', 12], ['speaking', 4]]);
  assert.equal(ALL_GATE_EXERCISES.length, 101);
  assert.equal(ALL_GATE_EXERCISES.filter(e => e.level === 'B1').length, 34);
  for (const ex of gate.parts.flatMap(p => p.exercises)) {
    assert.ok(ex.reviewUnit && ex.why, `${ex.id} sin repaso/explicación`);
    assert.ok(/^u2[1-9]$|^u3[0-2]$/.test(ex.reviewUnit), `${ex.id} repaso fuera de B1: ${ex.reviewUnit}`);
    if (ex.options) { assert.equal(ex.options.filter(o => o.correct).length, 1, ex.id); assert.ok(checkAnswer(ex, ex.options.findIndex(o => o.correct)), ex.id); }
    else if (ex.writeCheck) {
      assert.ok(checkAnswer(ex, ex.answer), `${ex.id} writing válido rechazado`);
      assert.ok(!checkAnswer(ex, 'Hi, thank you.'), `${ex.id} writing corto aceptado`);
      assert.ok(ex.answer.split(/\s+/).length >= 80, `${ex.id} modelo bajo 80 palabras`);
    } else assert.ok(checkAnswer(ex, true), `${ex.id} SPEAK bloquea`);
    assert.ok(R.exerciseHTML(ex, {}).length > 80, `render vacío ${ex.id}`);
  }
  const all = Object.fromEntries(gate.parts.flatMap(p => p.exercises).map(e => [e.id, true]));
  assert.ok(gateScore(gate, all).pass, 'perfecto no aprueba');
  const weakListen = { ...all }; for (const e of gate.parts[1].exercises.slice(0, 6)) weakListen[e.id] = false;
  assert.ok(!gateScore(gate, weakListen).pass, 'parte bajo 6/10 aprueba');
  const cov = examCoverage('B1');
  for (const [task, c] of Object.entries(cov)) assert.ok(c.ok, `cobertura B1 ${task}: ${c.count} en ${c.units} unidades`);
  const s = E.freshState(D('2026-12-17T11:02:00'));
  assert.ok(R.pathHTML(s, COURSE, D('2026-12-17T11:02:00')).includes('Puerta B1'), 'Camino sin puerta B1');
  for (const l of ALL_LESSONS) s.lessonsDone[l.id] = { at: 'x' };
  const path = R.pathHTML(s, COURSE, D('2026-12-17T11:02:00'));
  assert.ok(path.includes('data-action="start-gate" data-level="B1"'), 'puerta B1 no se abre al cerrar B1');
  const res = R.resultHTML(s, { lessonId: 'gate-B1', practice: true, xp: 0, gems: 0, accuracy: 100, errors: [], perfect: true, gate: { level: 'B1', ...gateScore(gate, all) } }, D('2026-12-17T11:02:00'));
  assert.ok(res.includes('listo para presentarte') && !res.includes('apruebas seguro'), 'resultado puerta B1 sin frase honesta');
});

t('presión 2026-12-17: reloj adaptativo despacito→apretón, idle acelera, colores', () => {
  const sel = { type: 'SELECT' };
  assert.equal(P.decisionSeconds(sel, 0, 11), 12, 'empieza con margen 12s');
  assert.equal(P.decisionSeconds(sel, 10, 11), 5, 'se aprieta a 5s');
  assert.ok(P.decisionSeconds(sel, 10, 11, { bonus: 2 }) === 7, 'bonus rápido +2s');
  assert.ok(P.decisionSeconds({ type: 'MATCH' }, 0, 11) > P.decisionSeconds(sel, 0, 11), 'emparejar pide más');
  assert.equal(P.idleSpeed(1000, 10000), 1, 'con margen no acelera');
  assert.ok(P.idleSpeed(9000, 10000) > 1.8, 'sin tocar acelera sola');
  assert.equal(P.pressureClass(0.9), ''); assert.equal(P.pressureClass(0.3), 'is-warn'); assert.equal(P.pressureClass(0.1), 'is-danger');
  assert.equal(P.paceLabel(12), '🐢 Con calma'); assert.equal(P.paceLabel(4), '🔥 ¡Rápido!');
});

t('presión: corazones fuera de Unidad 1 y primera pasada; dentro al practicar', () => {
  assert.equal(P.heartAtStake({ unitId: 'u1', firstPass: false }), false);
  assert.equal(P.heartAtStake({ unitId: 'u5', firstPass: true }), false);
  assert.equal(P.heartAtStake({ unitId: 'u5', firstPass: false }), true);
  const s = E.freshState(D('2026-12-17T02:30:00')); const ex = ALL_LESSONS[20].exercises[0];
  const r1 = E.recordAnswer(s, ex, false, { practice: false, heartLoss: false });
  assert.equal(r1.heartLost, false); assert.equal(s.hearts, E.MAX_HEARTS, 'primera pasada no quita corazón');
  const r2 = E.recordAnswer(s, ex, false, { practice: true, heartLoss: true });
  assert.equal(r2.heartLost, true); assert.equal(s.hearts, E.MAX_HEARTS - 1, 'practicar sí quita corazón');
});

t('contador promedio + cofre: semilla honesta, entero dentro, mitad fuera, tiempos guardados', () => {
  assert.equal(P.seedTargetSeconds(11), 180, '11 ejercicios ≈ 3:00 como el ejemplo');
  assert.equal(P.targetSeconds({ exercises: Array(11) }, []).source, 'semilla');
  assert.equal(P.targetSeconds({ exercises: Array(11) }, [100, 120, 140, 160, 200]).source, 'real');
  assert.deepEqual(P.chestResult(142, 180), { within: true, base: 10, earned: 10, elapsed: 142, target: 180 });
  assert.deepEqual(P.chestResult(214, 180), { within: false, base: 10, earned: 5, elapsed: 214, target: 180 });
  const s = E.freshState(D('2026-12-17T02:30:00')); const lesson = ALL_LESSONS[20];
  const gems0 = s.gems;
  const res = E.completeLesson(s, lesson, { chest: P.chestResult(214, 180), elapsedSecs: 214, now: D('2026-12-17T02:30:00') });
  assert.equal(res.gemsGained, 5); assert.equal(s.gems, gems0 + 5); assert.equal(res.chestClaimed, true);
  assert.deepEqual(s.lessonTimes[lesson.id], [214], 'tiempo guardado para el promedio futuro');
  const res2 = E.completeLesson(s, lesson, { practice: true, chest: P.chestResult(100, 180), elapsedSecs: 100, now: D('2026-12-17T03:30:00') });
  assert.equal(res2.gemsGained, 0, 'cofre una vez al día por lección'); assert.equal(res2.chestClaimed, false);
  const html = R.chestResultHTML({ ...P.chestResult(214, 180), claimed: true });
  assert.ok(html.includes('<s>🪙 10</s>') && html.includes('🪙 5 gemas') && html.includes('Cofre a la mitad'), 'cofre mitad enseña lo que hubiera tocado');
  assert.ok(R.averageHTML(180).includes('Objetivo') && !R.averageHTML(180).includes('90%'), 'sin inventar 90% de alumnos');
  assert.ok(R.pressureHTML(12).includes('Con calma') && R.teachHTML(lesson).includes('sin reloj, sin corazones'));
  const main = readFileSync(new URL('../site/lingo/main.mjs', import.meta.url), 'utf8');
  assert.ok(main.includes('doCheck(true)') && main.includes('idleSpeed') && main.includes('chestResult'), 'main sin cableado de presión');
  const css = readFileSync(new URL('../site/lingo/kelolingo.css', import.meta.url), 'utf8');
  assert.ok(css.includes('.kl-ring.is-danger') && css.includes('prefers-reduced-motion'), 'css presión/reduced-motion');
  // número del reloj derecho: el rotate(-90deg) es solo del anillo SVG de la meta
  assert.ok(css.includes('svg.kl-ring{width:76px;height:76px;transform:rotate(-90deg)') && css.includes('.kl-pressure .kl-ring{') && css.includes('.kl-pressure .kl-ring b{position:relative;z-index:1;font-size:23px;color:#1f1a14;transform:none}'), 'número del reloj torcido');
});


t('sin scroll jugando 2026-12-17: lección 100dvh, filas compactas, opciones visibles', () => {
  const juice = readFileSync(new URL('../site/lingo/juice.css', import.meta.url), 'utf8');
  assert.ok(juice.includes('html:has(.kl-lesson)') && juice.includes('100dvh') && juice.includes('overflow:hidden'), 'lección sin pantalla completa');
  assert.ok(juice.includes('.kl-lesson .kl-avg{display:flex') && juice.includes('.kl-lesson .kl-ring{width:42px'), 'presión/promedio no compactos');
  assert.ok(juice.includes('.kl-lesson .kl-options{flex:1 1 auto') && juice.includes('grid-auto-rows:1fr'), 'opciones no se reparten el alto');
  assert.ok(juice.includes('@media (max-height:720px)'), 'sin ajuste alto corto 375x667');
  assert.ok(!R.averageHTML(180).includes('Termina dentro'), 'nota promedio larga en pantalla de juego');
});

t('liga clasificación + recursos visuales 2026-12-17: escudo, copa, medallas, zonas, práctica declarada', () => {
  for (const [i, n] of ['BRONX','HARLEM','QUEENS','BROOKLYN','MANHATTAN'].entries())
    assert.ok(A.shieldSVG(i).includes('>' + n + '<'), 'escudo sin nombre completo ' + n);
  assert.ok(!A.shieldSVG(4).includes('>MANH<') && A.shieldSVG(4).includes('textLength'), 'escudo Manhattan cortado');
  assert.ok(A.trophySVG().includes('Copa') && A.medalSVG(1).includes('>1<') && A.chestRewardSVG().includes('Cofre'), 'copa/medalla/cofre');
  assert.ok(A.avatarHTML('Ashley Harlem', 1).includes('AH') && A.avatarHTML('Tú', 5, true).includes('is-me'), 'avatares con marco');
  const s = E.freshState(D('2026-12-17T12:00:00')); s.xpByWeek[E.weekKey(D('2026-12-17T12:00:00'))] = 120; s.streak = 6;
  const html = R.leaguesHTML(s, D('2026-12-17T12:00:00'));
  for (const x of ['Liga Bronx','Zona de ascenso','Zona de descenso','kl-podium','kl-ladder','Ascenso','+20 gemas','Rivales de práctica','TÚ','días']) assert.ok(html.includes(x), 'liga sin ' + x);
  const table = E.leagueTable(s, D('2026-12-17T12:00:00'));
  assert.ok(table.rows.filter(r => !r.me).every(r => r.practice && r.streak >= 1), 'rivales práctica con racha');
  assert.equal(table.rows.find(r => r.me).streak, 6, 'tu racha real en la tabla');
  const podium = R.podiumHTML(table.rows);
  assert.ok(podium.includes('<small>de ') && !podium.includes('…'), 'podio con nombre cortado');
  const juice2 = readFileSync(new URL('../site/lingo/juice.css', import.meta.url), 'utf8');
  assert.ok(juice2.includes('.kl-podium-name{display:grid') && juice2.includes('text-overflow:clip'), 'podio CSS sigue con ellipsis');
  assert.ok(html.includes('--kc-size:62px') && html.includes('kl-league-reward-row'), 'Kelffren héroe sin fila cofre separada');
});

console.log(`\nKeloLingo COMPLETO: ${n}/${n} pruebas PASS`);
